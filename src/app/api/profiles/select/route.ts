import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionAccount } from '@/lib/authServer';
import { PROFILE_COOKIE, ensureProfiles, toPublicProfile, verifyPin } from '@/lib/profiles';
import { isHttpsRequest } from '@/lib/session';
import { rateLimitPersistent, resetRateLimitPersistent } from '@/lib/persistentRateLimit';
import { logServerError } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

const schema = z.object({
  profileId: z.string().min(1),
  pin: z.string().optional(),
});

// Entra em um perfil. Perfil privado exige a senha de 4 a 6 números.
export async function POST(req: NextRequest) {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ ok: false, error: 'Entre na sua conta.' }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'Dados inválidos.' }, { status: 400 });
  try {
    const list = await ensureProfiles(account);
    const profile = list.find((p) => p.id === parsed.data.profileId);
    if (!profile) return NextResponse.json({ ok: false, error: 'Perfil não encontrado.' }, { status: 404 });
    if (profile.pinHash) {
      if (!parsed.data.pin) {
        return NextResponse.json(
          { ok: false, code: 'pin_required', error: 'Este perfil é privado. Digite a senha.' },
          { status: 403 }
        );
      }
      // Limita tentativas de senha do perfil para evitar adivinhação.
      const rateKey = `profile-pin:${account.id}`;
      const limited = await rateLimitPersistent(rateKey, 10, 5 * 60_000);
      if (!limited.ok) {
        return NextResponse.json(
          { ok: false, code: 'pin_limited', error: `Muitas tentativas. Tente de novo em ${limited.retryAfter}s.` },
          { status: 429, headers: { 'Retry-After': String(limited.retryAfter) } }
        );
      }
      const ok = await verifyPin(profile, parsed.data.pin);
      if (!ok) {
        return NextResponse.json({ ok: false, code: 'pin_invalid', error: 'Senha do perfil incorreta.' }, { status: 403 });
      }
      await resetRateLimitPersistent(rateKey);
    }
    const res = NextResponse.json({ ok: true, data: { profile: toPublicProfile(profile) } }, { headers: { 'Cache-Control': 'no-store' } });
    res.cookies.set(PROFILE_COOKIE, profile.id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttpsRequest(req),
      path: '/',
      // Fica salvo no aparelho por 1 ano: o app abre direto no perfil escolhido.
      maxAge: 60 * 60 * 24 * 365,
    });
    return res;
  } catch (e) {
    logServerError('profiles:select', e);
    return NextResponse.json({ ok: false, error: 'Não foi possível entrar no perfil agora.' }, { status: 503 });
  }
}
