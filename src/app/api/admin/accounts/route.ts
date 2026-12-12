import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdmin } from '@/lib/adminGuard';
import { createAccount, listAccounts } from '@/lib/accounts';

export const dynamic = 'force-dynamic';

const schema = z.object({
  username: z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9._-]+$/, 'Use letras, números, ponto, hífen ou underline.'),
  password: z.string().min(6).max(128),
  expiresAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data inválida.'),
  screens: z.number().int().min(1).max(10).optional(),
});

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: 'Acesso negado' }, { status: 401 });
  }
  const accounts = await listAccounts();
  const data = accounts.map((a) => {
    const expired = new Date(a.expiresAt).getTime() <= Date.now();
    const now = Date.now();
    const windowMs = 2 * 60 * 1000;
    const devices = (a.devices || []).filter((d) => now - d.lastSeen <= windowMs);
    const trial = Boolean(a.trial);
    const trialEndMs = a.trialEndsAt ? Date.parse(a.trialEndsAt) : NaN;
    const trialActive = trial && Number.isFinite(trialEndMs) && trialEndMs > now;
    const trialExpired = trial && (!Number.isFinite(trialEndMs) || trialEndMs <= now);
    const endsAt = trial && Number.isFinite(trialEndMs) ? a.trialEndsAt! : a.expiresAt;
    return {
      id: a.id,
      username: a.username,
      expiresAt: a.expiresAt,
      createdAt: a.createdAt,
      disabled: a.disabled,
      expired,
      screens: Math.max(1, a.screens || 1),
      onlineScreens: devices.length,
      trial,
      trialEndsAt: a.trialEndsAt || null,
      trialExpired,
      endsAt,
      active: !a.disabled && (trial ? trialActive : !expired),
    };
  });
  return NextResponse.json({ ok: true, data });
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: 'Acesso negado' }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || 'Dados inválidos.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
  try {
    const account = await createAccount(parsed.data);
    return NextResponse.json({ ok: true, data: { id: account.id, username: account.username, expiresAt: account.expiresAt } });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Não foi possível criar a conta.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
