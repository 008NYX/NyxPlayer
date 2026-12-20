import { NextResponse } from 'next/server';
import { toPublic } from '@/lib/accounts';
import { getSessionAccount } from '@/lib/authServer';
import { isInternalError, logServerError } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const account = await getSessionAccount();
    if (!account) {
      return NextResponse.json({ ok: false, error: 'Não autenticado' }, { status: 401 });
    }
    return NextResponse.json({ ok: true, data: toPublic(account) });
  } catch (e) {
    if (isInternalError(e)) {
      logServerError('auth/me', e);
      return NextResponse.json({ ok: false, error: 'Serviço temporariamente indisponível. Tente novamente.' }, { status: 503 });
    }
    return NextResponse.json({ ok: false, error: 'Não autenticado' }, { status: 401 });
  }
}
