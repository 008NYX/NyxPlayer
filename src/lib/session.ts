// Sessão assinada com HMAC-SHA256 (Web Crypto). Funciona no Node e no middleware (Edge).

const enc = new TextEncoder();
const dec = new TextDecoder();

const DEV_SECRET = 'nyxplayer-dev-secret-change-me';

function readSecretEnv(): string {
  const raw = (process.env.AUTH_SECRET || '').trim();
  const unquoted =
    (raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))
      ? raw.slice(1, -1)
      : raw;
  return unquoted.trim();
}

const SECRET = readSecretEnv();

export const SESSION_COOKIE = 'nyx_session';
export const ADMIN_COOKIE = 'nyx_admin';
export const SESSION_HOURS = 12;

export type Role = 'user' | 'admin';

export interface SessionPayload {
  sub: string;
  role: Role;
  exp: number;
  sid?: string; // identifica a tela desta sessão (contas)
  deviceId?: string; // identifica o dispositivo do admin (vincula a sessão ao dispositivo)
}

function sessionSecret(): string {
  if (SECRET) return SECRET;
  // Em produção, nunca usar segredo previsível.
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET não está definida no ambiente do servidor. Configure-a nas variáveis de ambiente do deploy e publique novamente.');
  }
  return DEV_SECRET;
}

export function assertSessionSecret(): void {
  // Lança com mensagem clara quando a configuração de produção é insegura/ausente.
  void sessionSecret();
}

function toB64Url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64Url(value: string): Uint8Array<ArrayBuffer> {
  const p = value.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(p + '='.repeat((4 - (p.length % 4)) % 4));
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function getKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    enc.encode(sessionSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signSession(payload: SessionPayload): Promise<string> {
  const body = toB64Url(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign('HMAC', await getKey(), enc.encode(body));
  return `${body}.${toB64Url(new Uint8Array(sig))}`;
}

export async function verifySession(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  try {
    const ok = await crypto.subtle.verify('HMAC', await getKey(), fromB64Url(sig), enc.encode(body));
    if (!ok) return null;
    const payload = JSON.parse(dec.decode(fromB64Url(body))) as SessionPayload;
    if (payload.exp < Date.now()) return null;
    if (payload.role !== 'user' && payload.role !== 'admin') return null;
    if (typeof payload.sub !== 'string' || !payload.sub) return null;
    return payload;
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAgeSeconds: number, secure = false) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

// Detecta HTTPS atrás de proxy (Vercel) antes de olhar a URL interna.
export function isHttpsRequest(req: {
  headers: { get(name: string): string | null };
  nextUrl?: { protocol?: string };
}): boolean {
  const proto = req.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim().toLowerCase() === 'https';
  return req.nextUrl?.protocol === 'https:';
}
