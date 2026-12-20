import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySession } from '@/lib/session';
import { PROFILE_COOKIE } from '@/lib/profiles';
import { unregisterDevice } from '@/lib/accounts';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
    if (session?.role === 'user' && session.sid) {
      await unregisterDevice(session.sub, session.sid);
    }
  } catch {
    // Sair sempre limpa os cookies, mesmo se o armazenamento falhar.
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  // Ao sair da conta, o perfil ativo também é limpo (o próximo login escolhe o perfil).
  res.cookies.set(PROFILE_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return res;
}
