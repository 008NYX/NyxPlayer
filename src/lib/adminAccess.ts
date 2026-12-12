import { promises as fs } from 'fs';
import path from 'path';

const DEFAULT_DIR = process.env.NYX_DATA_DIR || path.join(process.cwd(), '.data');
const TMP_DIR = path.join(process.env.TMPDIR || process.env.TEMP || '/tmp', 'nyxplayer-admin');

function normalizeIp(value: string): string {
  return value.trim().replace(/^\[|\]$/g, '').replace(/^::ffff:/i, '').toLowerCase();
}

function cleanId(value: unknown): string {
  if (typeof value !== 'string') return '';
  const v = value.trim();
  if (!v || v.length > 128) return '';
  return /^[a-zA-Z0-9._:-]+$/.test(v) ? v : '';
}

function parseListEnv(name: string): string[] {
  const raw = (process.env[name] || '').trim();
  if (!raw) return [];
  return raw.split(',').map((s) => cleanId(s)).filter(Boolean);
}

function envOwnerIds(): string[] {
  // Suporta ambos os nomes para conveniência de configuração.
  return [...new Set([...parseListEnv('ADMIN_OWNER_DEVICE_IDS'), ...parseListEnv('ADMIN_OWNER_DEVICE_ID'), ...parseListEnv('ADMIN_DEVICE_IDS')])];
}

function envAllowedDeviceIds(): string[] {
  return parseListEnv('ADMIN_ALLOWED_DEVICE_IDS');
}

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

async function pickDir(): Promise<string> {
  for (const dir of [DEFAULT_DIR, TMP_DIR]) {
    try {
      await fs.mkdir(dir, { recursive: true });
      const probe = path.join(dir, '.nyx-write-probe');
      await fs.writeFile(probe, '1', 'utf8');
      await fs.unlink(probe).catch(() => {});
      return dir;
    } catch {
      // tenta próximo (ex.: /var/task read-only em serverless)
    }
  }
  return DEFAULT_DIR;
}

let resolvedDir: string | null = null;
async function getDir(): Promise<string> {
  if (resolvedDir) return resolvedDir;
  resolvedDir = await pickDir();
  return resolvedDir;
}

async function filePath(): Promise<string> {
  return path.join(await getDir(), 'admin-access.json');
}

async function readState(): Promise<AdminAccessState> {
  try {
    const raw = await fs.readFile(await filePath(), 'utf8');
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

async function writeState(state: AdminAccessState): Promise<boolean> {
  try {
    const dir = await getDir();
    await fs.mkdir(dir, { recursive: true });
    const file = path.join(dir, 'admin-access.json');
    const tmp = file + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(state, null, 2), 'utf8');
    await fs.rename(tmp, file);
    return true;
  } catch {
    // Em ambientes serverless o FS pode ser efêmero/read-only; não derrubar o login.
    return false;
  }
}

function mergedState(fileState: AdminAccessState): AdminAccessState {
  const envOwners = envOwnerIds();
  const envAllowed = envAllowedDeviceIds();
  const ownerDeviceId = fileState.ownerDeviceId || envOwners[0] || null;
  const allowedDevices = [...fileState.allowedDevices];
  for (const id of [...envOwners, ...envAllowed]) {
    if (!allowedDevices.some((d) => d.value === id)) {
      allowedDevices.push({ value: id, label: envOwners.includes(id) ? 'Administrador (env)' : 'Autorizado (env)', addedAt: new Date().toISOString() });
    }
  }
  return { ownerDeviceId, allowedDevices, allowedIps: fileState.allowedIps };
}

export async function getAdminAccessState(): Promise<AdminAccessState> {
  return mergedState(await readState());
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

export async function claimOrCheckOwner(deviceId: string): Promise<{ state: AdminAccessState; owner: boolean; claimed: boolean; deviceAllowed: boolean; persisted: boolean }> {
  const id = cleanId(deviceId);
  const fileState = await readState();
  const state = mergedState(fileState);

  // Owner definido por env: determinístico (não depende de FS).
  const envOwners = envOwnerIds();
  if (envOwners.length > 0) {
    const owner = id ? envOwners.includes(id) : false;
    return { state, owner, claimed: false, deviceAllowed: owner || isDeviceAllowed(state, id), persisted: true };
  }

  if (!fileState.ownerDeviceId) {
    if (!id) return { state, owner: false, claimed: false, deviceAllowed: false, persisted: false };
    // Primeiro claim: senha já foi validada pelo chamador.
    fileState.ownerDeviceId = id;
    if (!fileState.allowedDevices.some((d) => d.value === id)) {
      fileState.allowedDevices.unshift({ value: id, label: 'Administrador (owner)', addedAt: new Date().toISOString() });
    }
    const persisted = await writeState(fileState);
    const confirmed = mergedState(persisted ? await readState() : fileState);
    // Mesmo sem persistência (serverless read-only), o claim é aceito nesta requisição
    // porque a senha foi validada e não havia owner configurado.
    const owner = confirmed.ownerDeviceId === id || !fileState.ownerDeviceId ? true : confirmed.ownerDeviceId === id;
    return { state: confirmed, owner: true, claimed: true, deviceAllowed: true, persisted };
  }

  const owner = state.ownerDeviceId === id;
  const deviceAllowed = isDeviceAllowed(state, id);
  return { state, owner, claimed: false, deviceAllowed, persisted: true };
}

export async function authorizeDevice(deviceId: string, label?: string): Promise<AdminAccessState> {
  const id = cleanId(deviceId);
  if (!id) throw new Error('ID de dispositivo inválido.');
  const state = await readState();
  if (!state.allowedDevices.some((d) => d.value === id)) {
    state.allowedDevices.push({ value: id, label: label?.trim().slice(0, 60) || undefined, addedAt: new Date().toISOString() });
    const ok = await writeState(state);
    if (!ok) throw new Error('Não foi possível salvar a autorização (armazenamento indisponível). Configure ADMIN_ALLOWED_DEVICE_IDS no ambiente.');
  }
  return mergedState(await readState());
}

export async function revokeDevice(deviceId: string): Promise<AdminAccessState> {
  const id = cleanId(deviceId);
  const state = await readState();
  if (id && (state.ownerDeviceId === id || envOwnerIds().includes(id))) throw new Error('O dispositivo owner não pode ser removido.');
  const next = { ...state, allowedDevices: state.allowedDevices.filter((d) => d.value !== id) };
  const ok = await writeState(next);
  if (!ok) throw new Error('Não foi possível salvar (armazenamento indisponível).');
  return mergedState(await readState());
}

export async function authorizeIp(ip: string, label?: string): Promise<AdminAccessState> {
  const n = normalizeIp(ip);
  if (!n) throw new Error('IP inválido.');
  const state = await readState();
  if (!state.allowedIps.some((e) => normalizeIp(e.value) === n)) {
    state.allowedIps.push({ value: n, label: label?.trim().slice(0, 60) || undefined, addedAt: new Date().toISOString() });
    const ok = await writeState(state);
    if (!ok) throw new Error('Não foi possível salvar a autorização (armazenamento indisponível).');
  }
  return mergedState(await readState());
}

export async function revokeIp(ip: string): Promise<AdminAccessState> {
  const n = normalizeIp(ip);
  const state = await readState();
  const next = { ...state, allowedIps: state.allowedIps.filter((e) => normalizeIp(e.value) !== n) };
  const ok = await writeState(next);
  if (!ok) throw new Error('Não foi possível salvar (armazenamento indisponível).');
  return mergedState(await readState());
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
