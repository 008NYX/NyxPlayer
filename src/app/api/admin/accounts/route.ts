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
  try {
  const accounts = await listAccounts();
  const data = accounts.map((a) => {
    const now = Date.now();
    const parseEnd = (v?: string | null) => {
      if (!v) return NaN;
      if (/^\d{4}-\d{2}-\d{2}$/.test(v)) { const [y,m,d]=v.split('-').map(Number); return new Date(y,(m||1)-1,d||1,23,59,59,999).getTime(); }
      const t = Date.parse(v); return Number.isFinite(t) ? t : NaN;
    };
    const expiresMs = parseEnd(a.expiresAt);
    const expired = !Number.isFinite(expiresMs) || expiresMs <= now;
    const trial = Boolean(a.trial);
    const trialEndMs = parseEnd(a.trialEndsAt || null);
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
      onlineScreens: a.devicesCount || 0,
      trial,
      trialEndsAt: a.trialEndsAt || null,
      trialExpired,
      endsAt,
      profileLimit: a.profileLimit ?? null,
      active: !a.disabled && (trial ? trialActive : !expired),
    };
  });
  return NextResponse.json({ ok: true, data });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Não foi possível carregar as contas.';
    const isStorage = /armazenamento|MONGODB_URI|MongoDB|persistir|mongodb|mongo|conex|timeout|ECONN|ETIMEDOUT|ENOTFOUND|ECONNREFUSED|auth|servidor|banco/i.test(message);
    return NextResponse.json({ ok: false, error: message }, { status: isStorage ? 503 : 500 });
  }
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
    const isStorage = /armazenamento|MONGODB_URI|MongoDB|persistir|mongodb|mongo|conex|timeout|ECONN|ETIMEDOUT|ENOTFOUND|ECONNREFUSED|auth|servidor|banco/i.test(message);
    return NextResponse.json({ ok: false, error: message }, { status: isStorage ? 503 : 400 });
  }
}
