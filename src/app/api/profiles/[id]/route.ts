import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { getSessionAccount } from '@/lib/authServer';
import { getActiveProfile } from '@/lib/kidsServer';
import { PROFILE_COOKIE, deleteProfile, updateProfile, toPublicProfile } from '@/lib/profiles';
import { isInternalError, logServerError, safeErrorMessage } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  name: z.string().trim().min(1, 'Informe um nome para o perfil.').max(20, 'O nome pode ter até 20 caracteres.').optional(),
  avatar: z.string().optional(),
  kind: z.enum(['adult', 'kids']).optional(),
  pin: z.string().nullable().optional(),
  currentPin: z.string().optional(),
});

async function requireAdultActive() {
  const active = await getActiveProfile();
  return Boolean(active && active.kind === 'adult');
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ ok: false, error: 'Entre na sua conta.' }, { status: 401 });
  if (!(await requireAdultActive())) {
    return NextResponse.json({ ok: false, error: 'Escolha um perfil adulto para gerenciar perfis.' }, { status: 403 });
  }
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message || 'Dados inválidos.' }, { status: 400 });
  }
  try {
    const profile = await updateProfile(account, id, parsed.data);
    return NextResponse.json({ ok: true, data: { profile: toPublicProfile(profile) } }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    const internal = isInternalError(e);
    if (internal) logServerError('profiles:patch', e);
    const message = safeErrorMessage(e, 'Não foi possível salvar o perfil agora.');
    const status = internal ? 503 : /senha/i.test(message) ? 403 : 400;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ ok: false, error: 'Entre na sua conta.' }, { status: 401 });
  if (!(await requireAdultActive())) {
    return NextResponse.json({ ok: false, error: 'Escolha um perfil adulto para gerenciar perfis.' }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const currentPin = body && typeof body.currentPin === 'string' ? body.currentPin : undefined;
  try {
    await deleteProfile(account, id, currentPin);
    if ((await cookies()).get(PROFILE_COOKIE)?.value === id) {
      const res = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
      res.cookies.set(PROFILE_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
      return res;
    }
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    const internal = isInternalError(e);
    if (internal) logServerError('profiles:delete', e);
    const message = safeErrorMessage(e, 'Não foi possível excluir o perfil agora.');
    const status = internal ? 503 : /senha/i.test(message) ? 403 : 400;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
