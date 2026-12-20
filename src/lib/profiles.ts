import { randomUUID, randomBytes, scrypt, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { storeRead, storeUpdate } from './store';
import { Account, screensOf } from './accounts';
import { migrateLibraryToProfile } from './library';
import { PRESET_AVATARS, DEFAULT_AVATAR } from './avatars';

export { PRESET_AVATARS, DEFAULT_AVATAR };

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;
const STORE = 'profiles';

export const PROFILE_COOKIE = 'nyx_profile';

export type ProfileKind = 'adult' | 'kids';

export interface Profile {
  id: string;
  name: string;
  avatar: string; // preset (/avatars/x.svg) ou data URL de imagem enviada
  kind: ProfileKind;
  pinHash?: string;
  createdAt: string;
}

export interface PublicProfile {
  id: string;
  name: string;
  avatar: string;
  kind: ProfileKind;
  hasPin: boolean;
  createdAt: string;
}

// Fotos de perfil prontas (arquivos em public/avatars). Veja src/lib/avatars.ts.

// Limite automático de perfis pelo plano. O plano é identificado pelo número
// de telas (1 tela = 3 perfis, 2 telas = 4 perfis, 3 ou mais telas = 5 perfis).
// Contas de teste têm direito a 2 perfis.
export function autoProfileLimit(account: Account): number {
  if (account.trial) return 2;
  const screens = screensOf(account);
  if (screens >= 3) return 5;
  if (screens === 2) return 4;
  return 3;
}

// Limite de perfis da conta: usa o valor definido no painel admin quando existe.
export function profileLimit(account: Account): number {
  if (typeof account.profileLimit === 'number' && account.profileLimit >= 1) {
    return Math.max(1, Math.min(10, Math.floor(account.profileLimit)));
  }
  return autoProfileLimit(account);
}

type ProfileMap = { [accountId: string]: Profile[] };

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

export function isValidAvatar(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (PRESET_AVATARS.includes(value)) return true;
  // Foto enviada pelo usuário: imagem pequena em base64 (o app redimensiona antes de enviar).
  return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value) && value.length <= 180_000;
}

export function isValidPin(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4,6}$/.test(value);
}

export function isValidProfileName(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const name = value.trim();
  return name.length >= 1 && name.length <= 20;
}

async function hashPin(pin: string): Promise<string> {
  const salt = randomBytes(16);
  const buf = await scryptAsync(pin, salt, 64);
  return `scrypt$${salt.toString('hex')}$${Buffer.from(buf).toString('hex')}`;
}

export async function verifyPin(profile: Profile, pin: string): Promise<boolean> {
  if (!profile.pinHash) return true;
  const parts = profile.pinHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const salt = Buffer.from(parts[1], 'hex');
  const expected = Buffer.from(parts[2], 'hex');
  if (!salt.length || !expected.length) return false;
  const buf = await scryptAsync(String(pin || ''), salt, expected.length);
  return timingSafeEqual(Buffer.from(buf), expected);
}

function normalizeProfile(raw: unknown): Profile | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id) return null;
  if (typeof raw.name !== 'string' || !raw.name.trim()) return null;
  const avatar = isValidAvatar(raw.avatar) ? raw.avatar : DEFAULT_AVATAR;
  const kind: ProfileKind = raw.kind === 'kids' ? 'kids' : 'adult';
  return {
    id: raw.id,
    name: raw.name.trim().slice(0, 20),
    avatar,
    kind,
    pinHash: typeof raw.pinHash === 'string' && raw.pinHash ? raw.pinHash : undefined,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  };
}

async function readMap(): Promise<ProfileMap> {
  const raw = await storeRead<unknown>(STORE);
  return isRecord(raw) ? (raw as ProfileMap) : {};
}

function parseProfiles(raw: unknown): Profile[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeProfile).filter((p): p is Profile => p !== null);
}

// Atualização atômica dos perfis de uma conta dentro do storeUpdate.
async function mutateProfiles<T>(
  accountId: string,
  fn: (list: Profile[]) => { list: Profile[]; result: T } | Promise<{ list: Profile[]; result: T }>
): Promise<T> {
  let out!: T;
  await storeUpdate<unknown>(STORE, async (raw) => {
    const map = isRecord(raw) ? (raw as ProfileMap) : {};
    const current = parseProfiles(map[accountId]);
    const { list, result } = await fn(current);
    out = result;
    return { ...map, [accountId]: list };
  });
  return out;
}

export function toPublicProfile(p: Profile): PublicProfile {
  return { id: p.id, name: p.name, avatar: p.avatar, kind: p.kind, hasPin: Boolean(p.pinHash), createdAt: p.createdAt };
}

export async function readProfiles(accountId: string): Promise<Profile[]> {
  const map = await readMap();
  return parseProfiles(map[accountId]);
}

// Garante pelo menos um perfil na conta (cria "Perfil 1" na primeira visita).
export async function ensureProfiles(account: Account): Promise<Profile[]> {
  let created = false;
  const list = await mutateProfiles<Profile[]>(account.id, (current) => {
    created = false;
    if (current.length > 0) return { list: current, result: current };
    created = true;
    const first: Profile = {
      id: randomUUID(),
      name: account.username.slice(0, 20),
      avatar: DEFAULT_AVATAR,
      kind: 'adult',
      createdAt: new Date().toISOString(),
    };
    return { list: [first], result: [first] };
  });
  if (created && list[0]) await migrateLibraryToProfile(account.id, list[0].id).catch(() => {});
  return list;
}

export async function createProfile(
  account: Account,
  input: { name: string; avatar?: string; kind?: ProfileKind; pin?: string }
): Promise<Profile> {
  if (!isValidProfileName(input.name)) throw new Error('Informe um nome de 1 a 20 caracteres.');
  const avatar = input.avatar === undefined ? DEFAULT_AVATAR : input.avatar;
  if (!isValidAvatar(avatar)) throw new Error('Imagem de perfil inválida. Use uma foto pronta ou envie uma imagem pequena.');
  const kind: ProfileKind = input.kind === 'kids' ? 'kids' : 'adult';
  if (input.pin !== undefined && input.pin !== '' && !isValidPin(input.pin)) {
    throw new Error('A senha do perfil deve ter de 4 a 6 números.');
  }
  const pinHash = input.pin ? await hashPin(input.pin) : undefined;
  const limit = profileLimit(account);
  await ensureProfiles(account);
  const profile: Profile = {
    id: randomUUID(),
    name: input.name.trim(),
    avatar,
    kind,
    pinHash,
    createdAt: new Date().toISOString(),
  };
  return mutateProfiles(account.id, (list) => {
    if (list.length >= limit) {
      throw new Error(`Limite de ${limit} perfis do seu plano atingido.`);
    }
    return { list: [...list, profile], result: profile };
  });
}

export async function updateProfile(
  account: Account,
  id: string,
  patch: { name?: string; avatar?: string; kind?: ProfileKind; pin?: string | null; currentPin?: string }
): Promise<Profile> {
  if (patch.name !== undefined && !isValidProfileName(patch.name)) throw new Error('Informe um nome de 1 a 20 caracteres.');
  if (patch.avatar !== undefined && !isValidAvatar(patch.avatar)) throw new Error('Imagem de perfil inválida.');
  if (patch.pin !== undefined && patch.pin !== null && patch.pin !== '' && !isValidPin(patch.pin)) {
    throw new Error('A senha do perfil deve ter de 4 a 6 números.');
  }
  const newPinHash = patch.pin && patch.pin !== '' ? await hashPin(patch.pin) : undefined;

  return mutateProfiles<Profile>(account.id, async (list) => {
    const index = list.findIndex((p) => p.id === id);
    if (index === -1) throw new Error('Perfil não encontrado.');
    const current = list[index];
    if (current.pinHash) {
      const ok = await verifyPin(current, patch.currentPin || '');
      if (!ok) throw new Error('Senha atual do perfil incorreta.');
    }
    const next: Profile = { ...current };
    if (patch.name !== undefined) next.name = patch.name.trim();
    if (patch.avatar !== undefined) next.avatar = patch.avatar;
    if (patch.kind !== undefined) {
      const nextKind: ProfileKind = patch.kind === 'kids' ? 'kids' : 'adult';
      if (current.kind === 'adult' && nextKind === 'kids' && !list.some((p) => p.id !== id && p.kind === 'adult')) {
        throw new Error('Mantenha pelo menos um perfil adulto na conta.');
      }
      next.kind = nextKind;
    }
    if (patch.pin === null || patch.pin === '') {
      next.pinHash = undefined;
    } else if (newPinHash !== undefined) {
      next.pinHash = newPinHash;
    }
    list[index] = next;
    return { list, result: next };
  });
}

export async function deleteProfile(account: Account, id: string, currentPin?: string): Promise<void> {
  await mutateProfiles<null>(account.id, async (list) => {
    const profile = list.find((p) => p.id === id);
    if (!profile) throw new Error('Perfil não encontrado.');
    if (list.length <= 1) throw new Error('Mantenha pelo menos um perfil na conta.');
    if (profile.kind === 'adult' && !list.some((p) => p.id !== id && p.kind === 'adult')) {
      throw new Error('Mantenha pelo menos um perfil adulto na conta.');
    }
    if (profile.pinHash) {
      const ok = await verifyPin(profile, currentPin || '');
      if (!ok) throw new Error('Senha do perfil incorreta.');
    }
    return { list: list.filter((p) => p.id !== id), result: null };
  });
}

export async function findProfile(accountId: string, id: string): Promise<Profile | null> {
  const list = await readProfiles(accountId);
  return list.find((p) => p.id === id) || null;
}
