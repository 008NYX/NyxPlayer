import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { canWatch } from '@/lib/accounts';
import { getSessionAccount } from '@/lib/authServer';
import { isKidsSafe } from '@/lib/kids';
import { isKidsSession } from '@/lib/kidsServer';
import { getDetails } from '@/services/tmdb';
import { buildPlayerSources } from '@/services/content';
import { logServerError } from '@/lib/apiError';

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
      serverId: z.number().int().min(1).max(999).optional(),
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

  let account;
  try {
    account = await getSessionAccount();
  } catch (e) {
    logServerError('player', e);
    return NextResponse.json({ ok: false, error: 'Não foi possível liberar o player agora. Tente novamente.' }, { status: 503 });
  }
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

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Pedido inválido.' }, { status: 400 });
  }

  const { kind, id, season, episode, options } = parsed.data;

  // Perfil kids: só libera playback de títulos confirmados até 12 anos.
  if (await isKidsSession()) {
    const details = await getDetails(kind, id).catch(() => null);
    if (!isKidsSafe(details, kind)) {
      return NextResponse.json(
        { ok: false, code: 'KIDS_BLOCKED', error: 'Este título não está disponível no perfil Kids.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      );
    }
  }

  const sources = buildPlayerSources(kind, id, season, episode, options);
  return NextResponse.json(
    { ok: true, data: { url: sources[0].url, sources } },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
  );
}
