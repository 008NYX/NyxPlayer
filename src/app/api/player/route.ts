import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { cookies } from 'next/headers';
import { canWatch, touchDevice } from '@/lib/accounts';
import { SESSION_COOKIE, verifySession } from '@/lib/session';
import { getSessionAccount } from '@/lib/authServer';
import { buildPlayerSources } from '@/services/content';

export const dynamic = 'force-dynamic';

const schema = z.object({
  kind: z.enum(['filme', 'serie']),
  id: z.string().min(1).max(20),
  season: z.number().int().min(0).max(200).optional(),
  episode: z.number().int().min(0).max(5000).optional(),
  options: z
    .object({
      noEpList: z.boolean().optional(),
      noLink: z.boolean().optional(),
      transparent: z.boolean().optional(),
      color: z.string().regex(/^[0-9a-fA-F]{0,6}$/).optional(),
    })
    .optional(),
});

// A URL do player só sai daqui com conta válida. Sem isso, nada de iframe.
export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (origin) {
    try {
      if (new URL(origin).host !== host) {
        return NextResponse.json({ ok: false, error: 'Origem não permitida' }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ ok: false, error: 'Origem não permitida' }, { status: 403 });
    }
  }

  const account = await getSessionAccount();
  if (!account) {
    return NextResponse.json({ ok: false, error: 'Entre na sua conta para assistir.' }, { status: 401 });
  }

  // Teste grátis vencido: o site continua aberto, o player não.
  if (!canWatch(account)) {
    return NextResponse.json(
      { ok: false, code: 'trial_expired', error: 'Seu teste grátis terminou.' },
      { status: 402, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Confere se esta tela continua conectada. Se o limite de telas foi usado por outra sessão, cai aqui.
  try {
    const session = await verifySession(cookies().get(SESSION_COOKIE)?.value);
    const stillConnected = session?.sid ? await touchDevice(account.id, session.sid) : false;
    if (!stillConnected) {
      return NextResponse.json(
        { ok: false, error: 'Esta tela foi desconectada. O limite de telas da conta foi atingido.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : '';
    if (/armazenamento|kv|persist|salvar/i.test(message)) {
      return NextResponse.json({ ok: false, error: message }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
    throw e;
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Pedido inválido.' }, { status: 400 });
  }

  const { kind, id, season, episode, options } = parsed.data;
  const sources = buildPlayerSources(kind, id, season, episode, options);
  return NextResponse.json(
    { ok: true, data: { url: sources[0].url, sources } },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
  );
}
