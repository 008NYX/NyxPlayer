import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { canWatch } from '@/lib/accounts';
import { getSessionAccount } from '@/lib/authServer';
import { isKidsSafe } from '@/lib/kids';
import { isKidsSession } from '@/lib/kidsServer';
import { getDetails } from '@/services/tmdb';
import { logServerError } from '@/lib/apiError';
import { clientIp, rateLimit } from '@/lib/rateLimit';
import { bingeServerById, dubbingCandidateIds } from '@/lib/bingeServers';
import { findDubbingServer, saveDubbingServer } from '@/lib/dubbing';
import { BINGEAPI_BASE } from '@/services/bingeapi';

export const dynamic = 'force-dynamic';

const schema = z.object({
  kind: z.enum(['filme', 'serie']),
  id: z.string().min(1).max(20),
  action: z.enum(['find', 'confirm']).optional(),
  serverId: z.number().int().min(1).max(999).optional(),
});

const NO_STORE = { 'Cache-Control': 'private, no-store' } as const;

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
    logServerError('player/dubbing', e);
    return NextResponse.json(
      { ok: false, error: 'Não foi possível procurar a dublagem agora. Tente novamente.' },
      { status: 503, headers: NO_STORE }
    );
  }
  if (!account) {
    return NextResponse.json(
      { ok: false, error: 'Entre na sua conta para procurar dublagem.' },
      { status: 401, headers: NO_STORE }
    );
  }
  if (!canWatch(account)) {
    return NextResponse.json(
      { ok: false, code: 'trial_expired', error: 'Seu teste grátis terminou.' },
      { status: 402, headers: NO_STORE }
    );
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Pedido inválido.' }, { status: 400, headers: NO_STORE });
  }

  const { kind, id, action = 'find', serverId } = parsed.data;

  if (await isKidsSession()) {
    const details = await getDetails(kind, id).catch(() => null);
    if (!isKidsSafe(details, kind)) {
      return NextResponse.json(
        { ok: false, code: 'KIDS_BLOCKED', error: 'Este título não está disponível no perfil Kids.' },
        { status: 403, headers: NO_STORE }
      );
    }
  }

  const limited = rateLimit(`dubbing:${account.id}:${clientIp(req)}`, 40, 60_000);
  if (!limited.ok) {
    return NextResponse.json(
      { ok: false, error: 'Muitas tentativas. Aguarde um pouco e tente novamente.' },
      { status: 429, headers: { ...NO_STORE, 'Retry-After': String(limited.retryAfter) } }
    );
  }

  try {
    if (action === 'confirm') {
      if (!serverId || !bingeServerById(serverId)) {
        return NextResponse.json({ ok: false, error: 'Servidor inválido.' }, { status: 400, headers: NO_STORE });
      }
      const saved = await saveDubbingServer(kind, id, serverId);
      return NextResponse.json({ ok: true, saved }, { headers: NO_STORE });
    }

    const result = await findDubbingServer(kind, id);
    return NextResponse.json(
      {
        ok: true,
        data: {
          server: { id: result.server.id, name: result.server.name },
          candidates: dubbingCandidateIds(result.server.id),
          embedBase: BINGEAPI_BASE,
        },
      },
      { headers: NO_STORE }
    );
  } catch (e: unknown) {
    logServerError('player/dubbing', e);
    return NextResponse.json(
      { ok: false, error: 'Não foi possível procurar a dublagem agora. Tente novamente.' },
      { status: 502, headers: NO_STORE }
    );
  }
}
