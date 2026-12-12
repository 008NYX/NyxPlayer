import { NextRequest, NextResponse } from 'next/server';

// O /admin deve ser acessível publicamente (sem gate por IP) e protegido pela
// autenticação por senha (ADMIN_PASSWORD) + sessão em cookie. Nenhuma restrição
// por IP aqui — a autorização de dispositivos/IPs é gerenciada pelo admin.
export function middleware(_req: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/api/admin/:path*'],
};
