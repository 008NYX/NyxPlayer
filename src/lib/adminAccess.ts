import { promises as fs } from 'fs';
import path from 'path';

const DATA_DIR = process.env.NYX_DATA_DIR || path.join(process.cwd(), '.data');
const FILE = path.join(DATA_DIR, 'admin-access.json');

export interface AccessEntry {
  value: string;
  label?: string;
  addedAt: string;
}

export interface AdminAccessState {
  ownerDeviceId: string | null;
  allowedDevices: AccessEntry[];
  allowedIps: AccessEntry[];
}

function empty(): AdminAccessState {
  return { ownerDeviceId: null, allowedDevices: [], allowedIps: [] };
}

function normalizeIp(value: string): string {
  return value.trim().replace(/^\[|\]$/g, '').replace(/^::ffff:/i, '').toLowerCase();
}

function cleanId(value: unknown): string {
  if (typeof value !== 'string') return '';
  // IDs de dispositivo são opacos (uuid/base64url). Limita tamanho/charset.
  const v = value.trim();
  if (!v || v.length > 128) return '';
  return /^[a-zA-Z0-9._:-]+$/.test(v) ? v : '';
}

async function readState(): Promise<AdminAccessState> {
  try {
    const raw = await fs.readFile(FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AdminAccessState>;
    return {
      ownerDeviceId: typeof parsed.ownerDeviceId === 'string' && parsed.ownerDeviceId ? parsed.ownerDeviceId : null,
      allowedDevices: Array.isArray(parsed.allowedDevices)
        ? parsed.allowedDevices
            .map((e) => ({ value: cleanId((e as AccessEntry).value), label: (e as AccessEntry).label, addedAt: (e as AccessEntry).addedAt || new Date().toISOString() }))
            .filter((e) => e.value)
        : [],
      allowedIps: Array.isArray(parsed.allowedIps)
        ? parsed.allowedIps
            .map((e) => ({ value: normalizeIp(String((e as AccessEntry).value || '')), label: (e as AccessEntry).label, addedAt: (e as AccessEntry).addedAt || new Date().toISOString() }))
            .filter((e) => e.value)
        : [],
    };
  } catch {
    return empty();
  }
}

async function writeState(state: AdminAccessState): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(state, null, 2), 'utf8');
  await fs.rename(tmp, FILE);
}

export async function getAdminAccessState(): Promise<AdminAccessState> {
  return readState();
}

export function isDeviceAllowed(state: AdminAccessState, deviceId: string): boolean {
  const id = cleanId(deviceId);
  if (!id) return false;
  if (state.ownerDeviceId && state.ownerDeviceId === id) return true;
  return state.allowedDevices.some((d) => d.value === id);
}

export function isIpAllowed(state: AdminAccessState, ip: string): boolean {
  const n = normalizeIp(ip);
  if (!n) return false;
  return state.allowedIps.some((e) => normalizeIp(e.value) === n);
}

/**
 * Primeiro claim atômico: só define o owner se ainda não existir.
 * Retorna o estado resultante e se ESTE device é o owner/autorizado.
 */
export async function claimOrCheckOwner(deviceId: string): Promise<{ state: AdminAccessState; owner: boolean; claimed: boolean; deviceAllowed: boolean }>{
  const id = cleanId(deviceId);
  const state = await readState();

  if (!state.ownerDeviceId) {
    if (!id) return { state, owner: false, claimed: false, deviceAllowed: false };
    // claim: primeiro autenticado com sucesso vira o admin autorizado
    state.ownerDeviceId = id;
    // garante que o owner também conste na allowlist de devices
    if (!state.allowedDevices.some((d) => d.value === id)) {
      state.allowedDevices.unshift({ value: id, label: 'Administrador (owner)', addedAt: new Date().toISOString() });
    }
    await writeState(state);
    // re-read para confirmar (mitiga corrida simples)
    const confirmed = await readState();
    const owner = confirmed.ownerDeviceId === id;
    return { state: confirmed, owner, claimed: owner, deviceAllowed: owner };
  }

  const owner = state.ownerDeviceId === id;
  const deviceAllowed = isDeviceAllowed(state, id);
  return { state, owner, claimed: false, deviceAllowed };
}

export async function authorizeDevice(deviceId: string, label?: string): Promise<AdminAccessState> {
  const id = cleanId(deviceId);
  if (!id) throw new Error('ID de dispositivo inválido.');
  const state = await readState();
  if (!state.allowedDevices.some((d) => d.value === id)) {
    state.allowedDevices.push({ value: id, label: label?.trim().slice(0, 60) || undefined, addedAt: new Date().toISOString() });
    await writeState(state);
  }
  return state;
}

export async function revokeDevice(deviceId: string): Promise<AdminAccessState> {
  const id = cleanId(deviceId);
  const state = await readState();
  if (id && state.ownerDeviceId === id) throw new Error('O dispositivo owner não pode ser removido.');
  state.allowedDevices = state.allowedDevices.filter((d) => d.value !== id);
  await writeState(state);
  return state;
}

export async function authorizeIp(ip: string, label?: string): Promise<AdminAccessState> {
  const n = normalizeIp(ip);
  if (!n) throw new Error('IP inválido.');
  const state = await readState();
  if (!state.allowedIps.some((e) => normalizeIp(e.value) === n)) {
    state.allowedIps.push({ value: n, label: label?.trim().slice(0, 60) || undefined, addedAt: new Date().toISOString() });
    await writeState(state);
  }
  return state;
}

export async function revokeIp(ip: string): Promise<AdminAccessState> {
  const n = normalizeIp(ip);
  const state = await readState();
  state.allowedIps = state.allowedIps.filter((e) => normalizeIp(e.value) !== n);
  await writeState(state);
  return state;
}

export function clientIpFromHeaders(h: Headers): string {
  const forwarded = h.get('x-forwarded-for') || h.get('x-real-ip') || '';
  const ip = forwarded.split(',')[0].trim();
  if (ip) return ip.replace(/^\[|\]$/g, '').replace(/^::ffff:/i, '');
  return '';
}

export function publicAccessState(state: AdminAccessState) {
  return {
    ownerConfigured: Boolean(state.ownerDeviceId),
    allowedDevices: state.allowedDevices.map((d) => ({ value: d.value, label: d.label || null, addedAt: d.addedAt })),
    allowedIps: state.allowedIps.map((d) => ({ value: d.value, label: d.label || null, addedAt: d.addedAt })),
  };
}
