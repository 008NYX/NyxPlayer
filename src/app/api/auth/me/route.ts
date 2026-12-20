import { NextResponse } from 'next/server';
import { toPublic } from '@/lib/accounts';
import { getSessionAccount } from '@/lib/authServer';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const account = await getSessionAccount();
    if (!account) {
      return NextResponse.json({ ok: false, error: 'Não autenticado' }, { status: 401 });
    }
    return NextResponse.json({ ok: true, data: toPublic(account) });
  } catch (e) {
    const message = e instanceof Error ? e.message : '';
    const isStorage = /armazenamento|kv|persist|salvar|mongodb|mongo|ECONN|ETIMEDOUT|ENOTFOUND|timeout|auth/i.test(message);
    if (isStorage) return NextResponse.json({ ok: false, error: message }, { status: 503 });
    return NextResponse.json({ ok: false, error: 'Não autenticado' }, { status: 401 });
  }
}
