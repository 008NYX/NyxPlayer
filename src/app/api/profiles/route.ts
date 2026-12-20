import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionAccount } from '@/lib/authServer';
import { getActiveProfileId } from '@/lib/authServer';
import { createProfile, ensureProfiles, profileLimit, readProfiles, toPublicProfile } from '@/lib/profiles';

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
    const message = e instanceof Error ? e.message : 'Não foi possível carregar os perfis.';
    return NextResponse.json({ ok: false, error: message }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ ok: false, error: 'Entre na sua conta.' }, { status: 401 });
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
    const message = e instanceof Error ? e.message : 'Não foi possível criar o perfil.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
