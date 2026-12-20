import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { getSessionAccount } from '@/lib/authServer';
import { PROFILE_COOKIE } from '@/lib/profiles';
import { deleteProfile, updateProfile, toPublicProfile } from '@/lib/profiles';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  name: z.string().trim().min(1, 'Informe um nome para o perfil.').max(20, 'O nome pode ter até 20 caracteres.').optional(),
  avatar: z.string().optional(),
  kind: z.enum(['adult', 'kids']).optional(),
  pin: z.string().nullable().optional(),
  currentPin: z.string().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ ok: false, error: 'Entre na sua conta.' }, { status: 401 });
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message || 'Dados inválidos.' }, { status: 400 });
  }
  try {
    const profile = await updateProfile(account, params.id, parsed.data);
    return NextResponse.json({ ok: true, data: { profile: toPublicProfile(profile) } }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Não foi possível salvar o perfil.';
    const status = /senha/i.test(message) ? 403 : 400;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ ok: false, error: 'Entre na sua conta.' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const currentPin = body && typeof body.currentPin === 'string' ? body.currentPin : undefined;
  try {
    await deleteProfile(account, params.id, currentPin);
    if (cookies().get(PROFILE_COOKIE)?.value === params.id) {
      const res = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
      res.cookies.set(PROFILE_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
      return res;
    }
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Não foi possível excluir o perfil.';
    const status = /senha/i.test(message) ? 403 : 400;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
