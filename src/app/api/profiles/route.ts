import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getActiveProfileId, getSessionAccount } from '@/lib/authServer';
import { getActiveProfile } from '@/lib/kidsServer';
import { createProfile, ensureProfiles, profileLimit, readProfiles, toPublicProfile } from '@/lib/profiles';
import { isInternalError, logServerError, safeErrorMessage } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

const createSchema = z.object({
  name: z.string().trim().min(1, 'Informe um nome para o perfil.').max(20, 'O nome pode ter até 20 caracteres.'),
  avatar: z.string().optional(),
  kind: z.enum(['adult', 'kids']).optional(),
  pin: z.string().optional(),
});

// Lista os perfis da conta e o perfil ativo neste aparelho.
export async function GET() {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ ok: false, error: 'Entre na sua conta.' }, { status: 401 });
  try {
    const list = await ensureProfiles(account);
    const activeId = await getActiveProfileId(account.id);
    return NextResponse.json(
      {
        ok: true,
        data: {
          profiles: list.map(toPublicProfile),
          activeId: activeId && list.some((p) => p.id === activeId) ? activeId : null,
          limit: profileLimit(account),
          username: account.username,
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (e) {
    logServerError('profiles:get', e);
    return NextResponse.json({ ok: false, error: 'Não foi possível carregar os perfis agora.' }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ ok: false, error: 'Entre na sua conta.' }, { status: 401 });
  // Só um perfil adulto ativo pode gerenciar/criar perfis (evita saída do modo kids).
  const active = await getActiveProfile();
  if (!active || active.kind !== 'adult') {
    return NextResponse.json({ ok: false, error: 'Escolha um perfil adulto para gerenciar perfis.' }, { status: 403 });
  }
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message || 'Dados inválidos.' }, { status: 400 });
  }
  try {
    const profile = await createProfile(account, parsed.data);
    const list = await readProfiles(account.id);
    return NextResponse.json(
      { ok: true, data: { profile: toPublicProfile(profile), limit: profileLimit(account), count: list.length } },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (e) {
    const internal = isInternalError(e);
    if (internal) logServerError('profiles:post', e);
    const message = safeErrorMessage(e, 'Não foi possível criar o perfil agora.');
    return NextResponse.json({ ok: false, error: message }, { status: internal ? 503 : 400 });
  }
}
