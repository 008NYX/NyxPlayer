import { NextRequest, NextResponse } from 'next/server';

// O painel não aparece no site e só responde para os IPs da lista ADMIN_ALLOWED_IPS.
// Para qualquer outro endereço a resposta é 404, como se a rota não existisse.

function hostName(req: NextRequest): string {
  return (req.headers.get('host') || '').split(':')[0].toLowerCase();
}

// Sem proxy, o servidor não vê o IP do cliente. Nesse caso usamos o endereço pelo qual ele entrou.
function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '';
  const ip = forwarded.split(',')[0].trim();
  if (ip) return ip.replace(/^\[|\]$/g, '').replace(/^::ffff:/i, '');

  const host = hostName(req);
  if (host === 'localhost' || host === '::1' || host === '[::1]') return '127.0.0.1';
  return host.replace(/^\[|\]$/g, '');
}

function normalize(value: string): string {
  const clean = value.replace(/^\[|\]$/g, '').replace(/^::ffff:/i, '');
  return clean === '::1' ? '127.0.0.1' : clean;
}

function adminAllowed(req: NextRequest): boolean {
  const allowed = (process.env.ADMIN_ALLOWED_IPS || '127.0.0.1,::1')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const ip = clientIp(req);
  if (!ip) return false;
  return allowed.some((entry) => normalize(entry) === normalize(ip));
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
