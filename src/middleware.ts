import { NextRequest, NextResponse } from 'next/server';

// Proteção opcional por IP do painel admin.
// Por padrão (sem ADMIN_ALLOWED_IPS definido) a rota responde normalmente e a
// proteção de acesso fica a cargo da autenticação por senha do admin.
// Se ADMIN_ALLOWED_IPS estiver definido com IP(s) público(s)/real(is), apenas
// esses IPs recebem resposta; qualquer outro recebe 404 (rota oculta).

function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '';
  const ip = forwarded.split(',')[0].trim();
  if (ip) return ip.replace(/^\[|\]$/g, '').replace(/^::ffff:/i, '');
  return '';
}

function normalize(value: string): string {
  const clean = value.replace(/^\[|\]$/g, '').replace(/^::ffff:/i, '');
  return clean === '::1' ? '127.0.0.1' : clean;
}

function adminAllowed(req: NextRequest): boolean {
  const raw = (process.env.ADMIN_ALLOWED_IPS || '').trim();
  // Sem configuração explícita: não restringe por IP (admin protegido por senha).
  if (!raw) return true;

  const allowed = raw.split(',').map((s) => normalize(s.trim())).filter(Boolean);
  if (allowed.length === 0) return true;

  // O default antigo (apenas loopback) não faz sentido em deploy público e
  // mascarava o /admin com 404. Tratar como "não configurado" para manter a
  // proteção por senha sem travar o acesso por IP acidental.
  const onlyLoopback = allowed.every((ip) => ip === '127.0.0.1');
  if (onlyLoopback) return true;

  const ip = clientIp(req);
  if (!ip) return false;
  return allowed.includes(normalize(ip));
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAdminArea = pathname === '/admin' || pathname.startsWith('/api/admin');

  if (isAdminArea && !adminAllowed(req)) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
    }
    return new NextResponse('Not Found', { status: 404, headers: { 'content-type': 'text/plain' } });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/api/admin/:path*'],
};
