import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { canUseSite, findById, toPublic, touchDevice } from '@/lib/accounts';
import { SESSION_COOKIE, verifySession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await verifySession(cookies().get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.json({ ok: false, error: 'Não autenticado' }, { status: 401 });

  try {
    const account = await findById(session.sub);
    if (!account || !canUseSite(account)) {
      return NextResponse.json({ ok: false, error: 'Sessão inválida' }, { status: 401 });
    }

    const stillConnected = session.sid ? await touchDevice(account.id, session.sid) : false;
    if (!stillConnected) {
      return NextResponse.json({ ok: false, error: 'Esta tela foi desconectada.' }, { status: 401 });
    }

    return NextResponse.json({ ok: true, data: toPublic(await findById(account.id) || account) });
  } catch (e) {
    const message = e instanceof Error ? e.message : '';
    const isStorage = /armazenamento|kv|persist|salvar|mongodb|mongo|ECONN|ETIMEDOUT|ENOTFOUND|timeout|auth/i.test(message);
    if (isStorage) return NextResponse.json({ ok: false, error: message }, { status: 503 });
    return NextResponse.json({ ok: false, error: 'Não autenticado' }, { status: 401 });
  }
}
