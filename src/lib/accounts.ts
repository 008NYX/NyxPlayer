import { randomUUID, randomBytes, scrypt, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { storeRead, storeWrite, storeInfo } from './store';

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;
const STORE_NAME = 'accounts';
const DEVICE_WINDOW_MS = 1000 * 60 * 60 * 24 * 45; // 45 dias

export interface Device {
  id: string;
  lastSeen: number;
}

export interface Account {
  id: string;
  username: string;
  passwordHash: string;
  expiresAt: string; // YYYY-MM-DD or ISO
  createdAt: string;
  screens: number;
  devices: Device[];
  trial?: boolean;
  trialEndsAt?: string;
  notes?: string;
  disabled?: boolean;
}

export interface PublicAccount {
  id: string;
  username: string;
  expiresAt: string;
  createdAt: string;
  screens: number;
  devicesCount: number;
  trial?: boolean;
  trialEndsAt?: string;
  trialExpired?: boolean;
  endsAt?: string | null;
  notes?: string;
  disabled?: boolean;
}

function normUsername(value: string): string {
  return value.trim().toLowerCase();
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function normalizeAccount(raw: unknown): Account | null {
  if (!isRecord(raw)) return null;
  const id = typeof raw.id === 'string' ? raw.id : '';
  const username = typeof raw.username === 'string' ? raw.username : '';
  const passwordHash = typeof raw.passwordHash === 'string' ? raw.passwordHash : '';
  const expiresAt = typeof raw.expiresAt === 'string' ? raw.expiresAt : '';
  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();
  if (!id || !username || !passwordHash || !expiresAt) return null;
  const screensRaw = Number(raw.screens);
  const screens = Number.isFinite(screensRaw) ? Math.max(1, Math.min(10, Math.floor(screensRaw))) : 1;
  const devices = Array.isArray(raw.devices)
    ? raw.devices
        .map((d) => {
          if (!isRecord(d) || typeof d.id !== 'string' || !d.id) return null;
          const lastSeen = Number(d.lastSeen);
          return { id: d.id, lastSeen: Number.isFinite(lastSeen) ? lastSeen : Date.now() } as Device;
        })
        .filter((d): d is Device => d !== null)
    : [];
  return {
    id,
    username,
    passwordHash,
    expiresAt,
    createdAt,
    screens,
    devices,
    trial: raw.trial === true,
    trialEndsAt: typeof raw.trialEndsAt === 'string' ? raw.trialEndsAt : undefined,
    notes: typeof raw.notes === 'string' ? raw.notes : undefined,
    disabled: raw.disabled === true,
  };
}

async function readAll(): Promise<Account[]> {
  const raw = await storeRead<unknown>(STORE_NAME);
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeAccount).filter((a): a is Account => a !== null);
}

async function writeAll(list: Account[]): Promise<void> {
  const ok = await storeWrite(STORE_NAME, list);
  if (!ok) {
    const info = storeInfo();
    const reason = info.reason || info.lastError || 'motivo desconhecido';
    throw new Error(`Não foi possível salvar a conta no armazenamento (${reason}).`);
  }
}

function activeDevices(account: Account, now = Date.now()): Device[] {
  return (account.devices || []).filter(
    (d) => d && typeof d.id === 'string' && d.id && now - (d.lastSeen || 0) <= DEVICE_WINDOW_MS,
  );
}

export function screensOf(account: Account): number {
  return Math.max(1, Math.min(10, Math.floor(account.screens || 1)));
}

export function accountEndsAt(account: Account): number {
  const raw = account.expiresAt;
  if (!raw) return 0;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1, 23, 59, 59, 999).getTime();
  }
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : 0;
}

export function isExpired(account: Account): boolean {
  const end = accountEndsAt(account);
  return !end || end <= Date.now();
}

export function isTrialExpired(account: Account): boolean {
  if (!account.trial) return false;
  const raw = account.trialEndsAt || account.expiresAt;
  const t = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? accountEndsAt({ ...account, expiresAt: raw }) : Date.parse(raw);
  return !Number.isFinite(t) || t <= Date.now();
}

export function canUseSite(account: Account): boolean {
  if (account.disabled) return false;
  // Trial vencido: navega no site, mas o player fica bloqueado (canWatch).
  if (account.trial) return true;
  return !isExpired(account);
}

export function canWatch(account: Account): boolean {
  if (account.disabled) return false;
  if (isExpired(account)) return false;
  if (isTrialExpired(account)) return false;
  return true;
}

export function toPublic(account: Account): PublicAccount {
  const now = Date.now();
  return {
    id: account.id,
    username: account.username,
    expiresAt: account.expiresAt,
    createdAt: account.createdAt,
    screens: screensOf(account),
    devicesCount: activeDevices(account, now).length,
    trial: account.trial || false,
    trialEndsAt: account.trialEndsAt,
    trialExpired: account.trial ? isTrialExpired(account) : false,
    endsAt: account.trial ? account.trialEndsAt || account.expiresAt : account.expiresAt,
    notes: account.notes,
    disabled: account.disabled || false,
  };
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const buf = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${Buffer.from(buf).toString('hex')}`;
}

async function verifyPasswordHash(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const salt = Buffer.from(parts[1], 'hex');
  const expected = Buffer.from(parts[2], 'hex');
  if (!salt.length || !expected.length) return false;
  const buf = await scryptAsync(password, salt, expected.length);
  return timingSafeEqual(Buffer.from(buf), expected);
}

function normalizeExpiresAt(value: string): string {
  const raw = String(value || '').trim();
  if (!raw) throw new Error('Data de expiração inválida.');
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1, 23, 59, 59, 999);
    if (!Number.isFinite(dt.getTime())) throw new Error('Data de expiração inválida.');
    return raw; // mantém formato do admin/UI
  }
  const dt = new Date(raw);
  if (!Number.isFinite(dt.getTime())) throw new Error('Data de expiração inválida.');
  return dt.toISOString();
}

export async function createAccount(input: { username: string; password: string; expiresAt: string; screens?: number; notes?: string; trial?: boolean; trialEndsAt?: string }): Promise<Account> {
  const username = normUsername(input.username);
  if (username.length < 3) throw new Error('Usuário deve ter pelo menos 3 caracteres.');
  if (!/^[a-z0-9._-]+$/.test(username)) throw new Error('Usuário inválido (use letras, números, ponto, _ ou -).');
  if (String(input.password || '').length < 6) throw new Error('Senha deve ter pelo menos 6 caracteres.');
  const expiresAt = normalizeExpiresAt(input.expiresAt);
  const list = await readAll();
  if (list.some((a) => normUsername(a.username) === username)) throw new Error('Já existe uma conta com esse usuário.');
  const account: Account = {
    id: randomUUID(),
    username,
    passwordHash: await hashPassword(String(input.password)),
    expiresAt,
    createdAt: new Date().toISOString(),
    screens: Math.max(1, Math.min(10, Math.floor(input.screens || 1))),
    devices: [],
    trial: input.trial === true,
    trialEndsAt: input.trialEndsAt ? normalizeExpiresAt(input.trialEndsAt) : undefined,
    notes: input.notes?.trim() || undefined,
    disabled: false,
  };
  await writeAll([...list, account]);
  return account;
}

export async function createTrialAccount(input: { username: string; hours: number; screens?: number }): Promise<{ account: Account; password: string }> {
  const hours = Math.max(1, Math.min(720, Math.floor(input.hours || 1)));
  const screens = Math.max(1, Math.min(10, Math.floor(input.screens || 1)));
  const password = randomBytes(6).toString('base64url').slice(0, 10);
  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
  const list = await readAll();
  const username = normUsername(input.username);
  if (list.some((a) => normUsername(a.username) === username)) throw new Error('Já existe uma conta com esse usuário.');
  const account: Account = {
    id: randomUUID(),
    username,
    passwordHash: await hashPassword(password),
    expiresAt,
    createdAt: new Date().toISOString(),
    screens,
    devices: [],
    trial: true,
    trialEndsAt: expiresAt,
  };
  await writeAll([...list, account]);
  return { account, password };
}

export async function listAccounts(): Promise<PublicAccount[]> {
  const list = await readAll();
  return list
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map(toPublic);
}

export async function findByUsername(username: string): Promise<Account | null> {
  const list = await readAll();
  const u = normUsername(username);
  return list.find((a) => normUsername(a.username) === u) || null;
}

export async function findById(id: string): Promise<Account | null> {
  const list = await readAll();
  return list.find((a) => a.id === id) || null;
}

export async function verifyPassword(account: Account, password: string): Promise<boolean> {
  return verifyPasswordHash(String(password || ''), account.passwordHash);
}

export async function updateAccount(id: string, patch: Partial<Pick<Account, 'expiresAt' | 'screens' | 'notes' | 'disabled' | 'trial' | 'trialEndsAt'>> & { password?: string; username?: string }): Promise<Account | null> {
  const list = await readAll();
  const index = list.findIndex((a) => a.id === id);
  if (index === -1) return null;
  const current = list[index];
  const next: Account = { ...current };
  if (patch.username !== undefined) {
    const username = normUsername(patch.username);
    if (username.length < 3) throw new Error('Usuário deve ter pelo menos 3 caracteres.');
    if (!/^[a-z0-9._-]+$/.test(username)) throw new Error('Usuário inválido.');
    if (list.some((a) => a.id !== id && normUsername(a.username) === username)) throw new Error('Já existe uma conta com esse usuário.');
    next.username = username;
  }
  if (patch.password !== undefined && String(patch.password).length > 0) {
    if (String(patch.password).length < 6) throw new Error('Senha deve ter pelo menos 6 caracteres.');
    next.passwordHash = await hashPassword(String(patch.password));
  }
  if (patch.expiresAt !== undefined) next.expiresAt = normalizeExpiresAt(patch.expiresAt);
  if (patch.screens !== undefined) next.screens = Math.max(1, Math.min(10, Math.floor(Number(patch.screens) || 1)));
  if (patch.notes !== undefined) next.notes = String(patch.notes).trim() || undefined;
  if (patch.disabled !== undefined) next.disabled = !!patch.disabled;
  if (patch.trial !== undefined) next.trial = !!patch.trial;
  if (patch.trialEndsAt !== undefined) next.trialEndsAt = patch.trialEndsAt ? normalizeExpiresAt(patch.trialEndsAt) : undefined;
  list[index] = next;
  await writeAll(list);
  return next;
}

export async function deleteAccount(id: string): Promise<boolean> {
  const list = await readAll();
  const next = list.filter((a) => a.id !== id);
  if (next.length === list.length) return false;
  await writeAll(next);
  return true;
}

export async function registerDevice(accountId: string, deviceId: string): Promise<Device> {
  const list = await readAll();
  const index = list.findIndex((a) => a.id === accountId);
  if (index === -1) throw new Error('Conta não encontrada.');
  const account = list[index];
  const limit = screensOf(account);
  const now = Date.now();
  let devices = activeDevices(account, now).filter((d) => d.id !== deviceId);
  const device: Device = { id: deviceId, lastSeen: now };
  devices.push(device);
  if (devices.length > limit) {
    devices = devices.sort((a, b) => b.lastSeen - a.lastSeen).slice(0, limit);
  }
  list[index] = { ...account, devices };
  await writeAll(list);
  return device;
}

export async function touchDevice(accountId: string, deviceId: string): Promise<boolean> {
  const list = await readAll();
  const index = list.findIndex((a) => a.id === accountId);
  if (index === -1) return false;
  const account = list[index];
  const now = Date.now();
  const devices = activeDevices(account, now);
  const exists = devices.some((d) => d.id === deviceId);
  if (!exists) return false;
  list[index] = { ...account, devices: devices.map((d) => (d.id === deviceId ? { ...d, lastSeen: now } : d)) };
  await writeAll(list);
  return true;
}

export function accountStorageInfo() {
  return storeInfo();
}

