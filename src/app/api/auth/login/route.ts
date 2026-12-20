import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { accountEndsAt, findByUsername, isExpired, isTrialExpired, registerDevice, screensOf, verifyPassword } from '@/lib/accounts';
import { SESSION_COOKIE, SESSION_HOURS, isHttpsRequest, sessionCookieOptions, signSession } from '@/lib/session';
import { rateLimitPersistent, resetRateLimitPersistent } from '@/lib/persistentRateLimit';

export const dynamic = 'force-dynamic';

const schema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Informe usuário e senha.' }, { status: 400 });
  }

  const ip = (req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'local').split(',')[0].trim();
  const limitKey = `login:${ip}:${parsed.data.username.toLowerCase()}`;
  const limited = await rateLimitPersistent(limitKey, 8, 5 * 60_000);
  if (!limited.ok) {
    return NextResponse.json(
      { ok: false, error: `Muitas tentativas. Tente de novo em ${limited.retryAfter}s.` },
      { status: 429, headers: { 'Retry-After': String(limited.retryAfter) } }
    );
  }

  try {
    const account = await findByUsername(parsed.data.username);
    const valid = account ? await verifyPassword(account, parsed.data.password) : false;
    if (!account || !valid) {
      return NextResponse.json({ ok: false, error: 'Usuário ou senha inválidos.' }, { status: 401 });
    }
    await resetRateLimitPersistent(limitKey);
    if (account.disabled) {
      return NextResponse.json({ ok: false, error: 'Esta conta está desativada.' }, { status: 403 });
    }
    // Conta de teste vencida ainda entra: ela vê o site, mas o player mostra o aviso do teste.
    const trialOver = isTrialExpired(account);
    if (isExpired(account) && !account.trial) {
      return NextResponse.json({ ok: false, error: 'Esta conta expirou.' }, { status: 403 });
    }

    const limit = trialOver
      ? Date.now() + SESSION_HOURS * 3600_000
      : Math.min(Date.now() + SESSION_HOURS * 3600_000, accountEndsAt(account) || Infinity);
    const maxAge = Math.max(60, Math.floor((limit - Date.now()) / 1000));

    // Cada login ocupa uma tela. No limite, a tela mais antiga é desconectada.
    const deviceId = randomUUID();
    await registerDevice(account.id, deviceId);

    const token = await signSession({ sub: account.id, role: 'user', sid: deviceId, exp: Date.now() + maxAge * 1000 });

    const res = NextResponse.json({
      ok: true,
      data: {
        username: account.username,
        expiresAt: account.expiresAt,
        screens: screensOf(account),
        trial: Boolean(account.trial),
        trialEnded: trialOver,
      },
    });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(maxAge, isHttpsRequest(req)));
    return res;
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Não foi possível entrar no momento.';
    const isStorage = /armazenamento|kv|persist|salvar|mongodb|mongo|ECONN|ETIMEDOUT|ENOTFOUND|timeout|auth/i.test(message);
    return NextResponse.json({ ok: false, error: isStorage ? message : 'Não foi possível entrar no momento.' }, { status: 503 });
  }
}
