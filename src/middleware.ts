import { NextRequest, NextResponse } from 'next/server';
import { rateLimit, clientIp } from '@/lib/rateLimit';

// Proteções aplicadas antes de qualquer rota de API:
// 1. Métodos permitidos.
// 2. Bloqueio de CSRF: pedido que muda dados só vem do próprio site.
// 3. Limite de tamanho do corpo (evita payload gigante).
// 4. Limite de requisições por IP (evita varredura e força bruta).
// 5. Limite rígido nas rotas de login.

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const MUTATING = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);
const MAX_BODY_BYTES = 200 * 1024;
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_MINUTE = 240;
const LOGIN_WINDOW_MS = 5 * 60_000;
const MAX_LOGINS_PER_WINDOW = 10;

function json(status: number, error: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error, ...extra }, { status, headers: { 'Cache-Control': 'no-store' } });
}

function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true; // pedidos sem Origin (curl, app nativo) seguem para as rotas
  try {
    const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(',')[0].trim();
    const originHost = new URL(origin).host;
    return Boolean(host) && originHost === host;
  } catch {
    return false;
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Rotas de página continuam livres (o Next trata o resto).
  if (!pathname.startsWith('/api/')) return NextResponse.next();

  if (!SAFE_METHODS.has(req.method) && !MUTATING.has(req.method)) {
    return json(405, 'Método não permitido.');
  }

  if (MUTATING.has(req.method) && !sameOrigin(req)) {
    return json(403, 'Origem não permitida.');
  }

  const length = Number(req.headers.get('content-length') || '0');
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) {
    return json(413, 'Pedido grande demais.');
  }

  const ip = clientIp(req);

  if (pathname === '/api/auth/login' || pathname === '/api/admin/login') {
    const limited = rateLimit(`login:${ip}`, MAX_LOGINS_PER_WINDOW, LOGIN_WINDOW_MS);
    if (!limited.ok) {
      return NextResponse.json(
        { ok: false, error: `Muitas tentativas. Tente de novo em ${limited.retryAfter}s.` },
        { status: 429, headers: { 'Retry-After': String(limited.retryAfter), 'Cache-Control': 'no-store' } }
      );
    }
  }

  const flood = rateLimit(`api:${ip}`, MAX_REQUESTS_PER_MINUTE, WINDOW_MS);
  if (!flood.ok) {
    return NextResponse.json(
      { ok: false, error: 'Muitos pedidos. Aguarde um instante.' },
      { status: 429, headers: { 'Retry-After': String(flood.retryAfter), 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*'],
};
