// Contas guardadas em um arquivo JSON local (.data/accounts.json).
// Nada sai da máquina: não há banco externo nem serviço de terceiros.

import { promises as fs } from 'fs';
import path from 'path';
import { randomUUID, randomBytes, scrypt, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { accountExpiryEnd } from './accountExpiry';

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

const DEFAULT_DIR = process.env.NYX_DATA_DIR || path.join(process.cwd(), '.data');
const TMP_DIR = path.join(process.env.TMPDIR || process.env.TEMP || '/tmp', 'nyxplayer-data');
const DIR_CANDIDATES = [DEFAULT_DIR, TMP_DIR];
let resolvedDir: string | null = null;

async function ensureWritableDir(dir: string): Promise<boolean> {
  try {
    await fs.mkdir(dir, { recursive: true });
    const probe = path.join(dir, `.nyx-accounts-${Date.now()}-${randomBytes(4).toString('hex')}.tmp`);
    await fs.writeFile(probe, '1', 'utf8');
    await fs.unlink(probe).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

async function getDataDir(): Promise<string> {
  if (resolvedDir) return resolvedDir;
  // Tenta o diretório padrão e, se não for gravável (ex.: /var/task em serverless), cai para /tmp.
  for (const dir of DIR_CANDIDATES) {
    if (await ensureWritableDir(dir)) {
      resolvedDir = dir;
      return dir;
    }
  }
  // Último recurso: /tmp (pode falhar, mas evita assumir /var/task como gravável).
  resolvedDir = TMP_DIR;
  return TMP_DIR;
}

async function filePath(): Promise<string> {
  return path.join(await getDataDir(), 'accounts.json');
}

export interface Device {
  id: string;
  lastSeen: number;
}

export interface Account {
  id: string;
  username: string;
  passwordHash: string;
  expiresAt: string; // YYYY-MM-DD
  createdAt: string;
  disabled?: boolean;
  screens?: number; // quantas telas ao mesmo tempo
  devices?: Device[];
  trial?: boolean; // conta de teste grátis
  trialEndsAt?: string; // fim do teste, em ISO 8601 (com hora)
}

export interface PublicAccount {
  id: string;
  username: string;
  expiresAt: string;
  createdAt: string;
  disabled: boolean;
  expired: boolean;
  screens: number;
  onlineScreens: number;
  trial: boolean;
  trialEndsAt: string | null;
  trialExpired: boolean;
  endsAt: string | null;
}

// Uma tela fica ocupada por 30 minutos depois do último uso.
const DEVICE_TTL = 30 * 60_000;

export function screensOf(account: Account): number {
  const value = Number(account.screens ?? 1);
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(10, Math.floor(value)));
}

function activeDevices(account: Account, now = Date.now()): Device[] {
  return (account.devices || []).filter((d) => now - d.lastSeen < DEVICE_TTL);
}

async function readAll(): Promise<Account[]> {
  try {
    const raw = await fs.readFile(await filePath(), 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeAll(list: Account[]): Promise<void> {
  const dir = await getDataDir();
  await fs.mkdir(dir, { recursive: true });
  const file = path.join(dir, 'accounts.json');
  const tmp = path.join(dir, `.accounts-${Date.now()}-${randomBytes(4).toString('hex')}.tmp`);
  await fs.writeFile(tmp, JSON.stringify(list, null, 2), 'utf8');
  await fs.rename(tmp, file);
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, saltHex, hashHex] = stored.split('$');
  if (alg !== 'scrypt' || !saltHex || !hashHex) return false;
  const derived = await scryptAsync(password, Buffer.from(saltHex, 'hex'), 64);
  const expected = Buffer.from(hashHex, 'hex');
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

// Fim do teste grátis, em milissegundos.
export function trialEndMs(account: Account): number {
  if (!account.trialEndsAt) return 0;
  const ms = Date.parse(account.trialEndsAt);
  return Number.isFinite(ms) ? ms : 0;
}

// A conta vale até o fim do dia escolhido. O teste grátis acaba na hora marcada.
export function accountEndsAt(account: Account): number {
  const dayEnd = accountExpiryEnd(account.expiresAt);
  const trial = account.trial ? trialEndMs(account) : 0;
  if (dayEnd && trial) return Math.min(dayEnd, trial);
  return dayEnd || trial;
}

export function isExpired(account: Account): boolean {
  const end = accountEndsAt(account);
  return end > 0 && end < Date.now();
}

export function isTrialExpired(account: Account): boolean {
  if (!account.trial) return false;
  const end = trialEndMs(account) || accountExpiryEnd(account.expiresAt);
  return end > 0 && end < Date.now();
}

// Conta expirada de teste continua navegando no site, mas sem player.
export function canUseSite(account: Account): boolean {
  return !account.disabled && (!isExpired(account) || Boolean(account.trial));
}

// Só conta dentro do prazo assiste.
export function canWatch(account: Account): boolean {
  return !account.disabled && !isExpired(account);
}

export function toPublic(account: Account): PublicAccount {
  return {
    id: account.id,
    username: account.username,
    expiresAt: account.expiresAt,
    createdAt: account.createdAt,
    disabled: Boolean(account.disabled),
    expired: isExpired(account),
    screens: screensOf(account),
    onlineScreens: activeDevices(account).length,
    trial: Boolean(account.trial),
    trialEndsAt: account.trialEndsAt ?? null,
    trialExpired: isTrialExpired(account),
    endsAt: accountEndsAt(account) ? new Date(accountEndsAt(account)).toISOString() : null,
  };
}

// Registra a tela que acabou de entrar. No limite, a tela mais antiga é desconectada.
export async function registerDevice(accountId: string, deviceId: string): Promise<number> {
  const list = await readAll();
  const index = list.findIndex((a) => a.id === accountId);
  if (index === -1) return 0;
  const account = list[index];
  const limit = screensOf(account);
  const now = Date.now();

  let devices = activeDevices(account, now).filter((d) => d.id !== deviceId);
  if (devices.length >= limit) {
    devices = devices.sort((a, b) => a.lastSeen - b.lastSeen).slice(devices.length - limit + 1);
  }
  devices.push({ id: deviceId, lastSeen: now });

  list[index] = { ...account, devices };
  await writeAll(list);
  return limit;
}

// Renova a tela. Devolve false quando ela foi desconectada por outra sessão.
export async function touchDevice(accountId: string, deviceId: string): Promise<boolean> {
  const list = await readAll();
  const index = list.findIndex((a) => a.id === accountId);
  if (index === -1) return false;
  const account = list[index];
  const now = Date.now();
  const devices = activeDevices(account, now);
  const found = devices.find((d) => d.id === deviceId);

  if (!found) {
    if (devices.length !== (account.devices || []).length) {
      list[index] = { ...account, devices };
      await writeAll(list);
    }
    return false;
  }

  found.lastSeen = now;
  list[index] = { ...account, devices };
  await writeAll(list);
  return true;
}

export async function clearDevices(accountId: string): Promise<void> {
  const list = await readAll();
  const index = list.findIndex((a) => a.id === accountId);
  if (index === -1) return;
  list[index] = { ...list[index], devices: [] };
  await writeAll(list);
}

export async function listAccounts(): Promise<Account[]> {
  const list = await readAll();
  return list.sort((a, b) => a.username.localeCompare(b.username));
}

export async function findByUsername(username: string): Promise<Account | null> {
  const target = normalizeUsername(username);
  const list = await readAll();
  return list.find((a) => normalizeUsername(a.username) === target) || null;
}

export async function findById(id: string): Promise<Account | null> {
  const list = await readAll();
  return list.find((a) => a.id === id) || null;
}

const PASSWORD_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

// Senha aleatória, sem letras e números que se confundem (l, 1, o, 0).
export function generatePassword(length = 8): string {
  const bytes = randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) out += PASSWORD_ALPHABET[bytes[i] % PASSWORD_ALPHABET.length];
  return out;
}

export async function createAccount(input: {
  username: string;
  password: string;
  expiresAt: string;
  screens?: number;
  trialEndsAt?: string;
}): Promise<Account> {
  const list = await readAll();
  const username = normalizeUsername(input.username);
  if (list.some((a) => normalizeUsername(a.username) === username)) {
    throw new Error('Este usuário já existe.');
  }
  const account: Account = {
    id: randomUUID(),
    username,
    passwordHash: await hashPassword(input.password),
    expiresAt: input.expiresAt,
    createdAt: new Date().toISOString(),
    screens: Math.max(1, Math.min(10, Math.floor(input.screens ?? 1))),
    devices: [],
    ...(input.trialEndsAt ? { trial: true, trialEndsAt: input.trialEndsAt } : {}),
  };
  list.push(account);
  await writeAll(list);
  return account;
}

// Conta de teste grátis: senha gerada aqui e devolvida uma única vez ao administrador.
export async function createTrialAccount(input: {
  username: string;
  hours: number;
  screens?: number;
}): Promise<{ account: Account; password: string }> {
  const hours = Math.max(1, Math.min(720, Math.floor(input.hours)));
  const password = generatePassword();
  const endsAt = new Date(Date.now() + hours * 3600_000).toISOString();
  const account = await createAccount({
    username: input.username,
    password,
    expiresAt: endsAt.slice(0, 10),
    screens: input.screens ?? 1,
    trialEndsAt: endsAt,
  });
  return { account, password };
}

export async function updateAccount(
  id: string,
  patch: { password?: string; expiresAt?: string; disabled?: boolean; screens?: number; clearDevices?: boolean }
): Promise<Account | null> {
  const list = await readAll();
  const index = list.findIndex((a) => a.id === id);
  if (index === -1) return null;
  const account = list[index];
  if (patch.password) account.passwordHash = await hashPassword(patch.password);
  if (patch.expiresAt) account.expiresAt = patch.expiresAt;
  if (typeof patch.disabled === 'boolean') account.disabled = patch.disabled;
  if (typeof patch.screens === 'number') {
    account.screens = Math.max(1, Math.min(10, Math.floor(patch.screens)));
    // Reduzir o limite precisa desconectar as telas excedentes na hora.
    const limit = account.screens;
    const devices = activeDevices(account).sort((a, b) => b.lastSeen - a.lastSeen).slice(0, limit);
    account.devices = devices;
  }
  if (patch.clearDevices) account.devices = [];
  list[index] = account;
  await writeAll(list);
  return account;
}

export async function deleteAccount(id: string): Promise<boolean> {
  const list = await readAll();
  const next = list.filter((a) => a.id !== id);
  if (next.length === list.length) return false;
  await writeAll(next);
  return true;
}
