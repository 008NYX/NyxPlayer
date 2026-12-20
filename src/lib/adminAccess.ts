import { storeRead, storeUpdate, storeInfo } from './store';

const STORE_NAME = 'admin-access';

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

// IPs permitidos via ambiente (ADMIN_ALLOWED_IPS), separados por vírgula.
function envAllowedIps(): string[] {
  const raw = (process.env.ADMIN_ALLOWED_IPS || '').trim();
  if (!raw) return [];
  return [...new Set(raw.split(',').map((s) => normalizeIp(s)).filter(Boolean))];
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

function normalizeState(parsed: Partial<AdminAccessState> | null | undefined): AdminAccessState {
  const p = parsed && typeof parsed === 'object' ? parsed : {};
  return {
    ownerDeviceId: typeof p.ownerDeviceId === 'string' && p.ownerDeviceId ? p.ownerDeviceId : null,
    allowedDevices: Array.isArray(p.allowedDevices)
      ? p.allowedDevices
          .map((e) => ({ value: cleanId((e as AccessEntry).value), label: (e as AccessEntry).label, addedAt: (e as AccessEntry).addedAt || new Date().toISOString() }))
          .filter((e) => e.value)
      : [],
    allowedIps: Array.isArray(p.allowedIps)
      ? p.allowedIps
          .map((e) => ({ value: normalizeIp(String((e as AccessEntry).value || '')), label: (e as AccessEntry).label, addedAt: (e as AccessEntry).addedAt || new Date().toISOString() }))
          .filter((e) => e.value)
      : [],
  };
}

async function readState(): Promise<AdminAccessState> {
  try {
    const parsed = await storeRead<Partial<AdminAccessState>>(STORE_NAME, empty());
    return normalizeState(parsed);
  } catch (e) {
    console.error('[adminAccess] leitura do store falhou (usando env/fallback):', e instanceof Error ? e.message : e);
    return empty();
  }
}

// Atualização atômica do estado de acesso no store.
async function mutateState<T>(fn: (state: AdminAccessState) => { state: AdminAccessState; result: T }): Promise<T> {
  let out!: T;
  await storeUpdate<Partial<AdminAccessState> | null>(STORE_NAME, (raw) => {
    const { state, result } = fn(normalizeState(raw));
    out = result;
    return state;
  });
  return out;
}

function storageReason(): string {
  const info = storeInfo();
  return info.reason || info.lastError || 'armazenamento indisponível';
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
  const allowedIps = [...fileState.allowedIps];
  for (const ip of envAllowedIps()) {
    if (!allowedIps.some((e) => normalizeIp(e.value) === ip)) {
      allowedIps.push({ value: ip, label: 'Permitido (env)', addedAt: new Date().toISOString() });
    }
  }
  return { ownerDeviceId, allowedDevices, allowedIps };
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
  const envOwners = envOwnerIds();

  // Owner definido por env: determinístico (não depende do store).
  if (envOwners.length > 0) {
    const state = mergedState(await readState());
    const owner = id ? envOwners.includes(id) : false;
    return { state, owner, claimed: false, deviceAllowed: owner || isDeviceAllowed(state, id), persisted: true };
  }

  let claimedOwner: string | null = null;
  let alreadyOwner = false;
  try {
    await mutateState((fileState) => {
      if (fileState.ownerDeviceId) {
        alreadyOwner = fileState.ownerDeviceId === id;
        return { state: fileState, result: null };
      }
      if (!id) return { state: fileState, result: null };
      // Primeiro claim: senha já foi validada pelo chamador.
      claimedOwner = id;
      const allowedDevices = fileState.allowedDevices.some((d) => d.value === id)
        ? fileState.allowedDevices
        : [{ value: id, label: 'Administrador (owner)', addedAt: new Date().toISOString() }, ...fileState.allowedDevices];
      return { state: { ownerDeviceId: id, allowedDevices, allowedIps: fileState.allowedIps }, result: null };
    });
  } catch {
    // Sem persistência: aceita o claim apenas nesta requisição se não há owner configurado
    // (a senha foi validada pelo chamador).
    const state = mergedState(await readState());
    if (!id || state.ownerDeviceId) {
      const owner = Boolean(id && state.ownerDeviceId === id);
      return { state, owner, claimed: false, deviceAllowed: isDeviceAllowed(state, id), persisted: false };
    }
    const next: AdminAccessState = {
      ...state,
      ownerDeviceId: id,
      allowedDevices: state.allowedDevices.some((d) => d.value === id)
        ? state.allowedDevices
        : [{ value: id, label: 'Administrador (owner)', addedAt: new Date().toISOString() }, ...state.allowedDevices],
    };
    return { state: next, owner: true, claimed: true, deviceAllowed: true, persisted: false };
  }

  const state = mergedState(await readState());
  if (claimedOwner) {
    return { state, owner: true, claimed: true, deviceAllowed: true, persisted: true };
  }
  return { state, owner: alreadyOwner, claimed: false, deviceAllowed: isDeviceAllowed(state, id), persisted: true };
}

export async function authorizeDevice(deviceId: string, label?: string): Promise<AdminAccessState> {
  const id = cleanId(deviceId);
  if (!id) throw new Error('ID de dispositivo inválido.');
  try {
    await mutateState((state) => {
      if (state.allowedDevices.some((d) => d.value === id)) return { state, result: null };
      return {
        state: { ...state, allowedDevices: [...state.allowedDevices, { value: id, label: label?.trim().slice(0, 60) || undefined, addedAt: new Date().toISOString() }] },
        result: null,
      };
    });
  } catch (e) {
    if (e instanceof Error && /armazenamento/i.test(e.message)) {
      throw new Error(`Não foi possível salvar a autorização (${storageReason()}). Configure ADMIN_ALLOWED_DEVICE_IDS no ambiente ou um armazenamento persistente.`);
    }
    throw e;
  }
  return mergedState(await readState());
}

export async function revokeDevice(deviceId: string): Promise<AdminAccessState> {
  const id = cleanId(deviceId);
  try {
    await mutateState((state) => {
      if (id && (state.ownerDeviceId === id || envOwnerIds().includes(id))) {
        throw new Error('O dispositivo owner não pode ser removido.');
      }
      return { state: { ...state, allowedDevices: state.allowedDevices.filter((d) => d.value !== id) }, result: null };
    });
  } catch (e) {
    if (e instanceof Error && /armazenamento/i.test(e.message)) {
      throw new Error(`Não foi possível salvar (${storageReason()}).`);
    }
    throw e;
  }
  return mergedState(await readState());
}

export async function authorizeIp(ip: string, label?: string): Promise<AdminAccessState> {
  const n = normalizeIp(ip);
  if (!n) throw new Error('IP inválido.');
  try {
    await mutateState((state) => {
      if (state.allowedIps.some((e) => normalizeIp(e.value) === n)) return { state, result: null };
      return {
        state: { ...state, allowedIps: [...state.allowedIps, { value: n, label: label?.trim().slice(0, 60) || undefined, addedAt: new Date().toISOString() }] },
        result: null,
      };
    });
  } catch (e) {
    if (e instanceof Error && /armazenamento/i.test(e.message)) {
      throw new Error('Não foi possível salvar a autorização (armazenamento indisponível).');
    }
    throw e;
  }
  return mergedState(await readState());
}

export async function revokeIp(ip: string): Promise<AdminAccessState> {
  const n = normalizeIp(ip);
  try {
    await mutateState((state) => ({
      state: { ...state, allowedIps: state.allowedIps.filter((e) => normalizeIp(e.value) !== n) },
      result: null,
    }));
  } catch (e) {
    if (e instanceof Error && /armazenamento/i.test(e.message)) {
      throw new Error(`Não foi possível salvar (${storageReason()}).`);
    }
    throw e;
  }
  return mergedState(await readState());
}

export function clientIpFromHeaders(h: { get(name: string): string | null }): string {
  // x-real-ip primeiro (definido pela Vercel e não controlável pelo cliente).
  const real = (h.get('x-real-ip') || '').trim();
  const forwarded = h.get('x-forwarded-for') || '';
  const ip = real || forwarded.split(',')[0].trim();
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
