import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { randomInt } from 'crypto';
import { createTrialAccount } from '@/lib/accounts';
import { isAdmin } from '@/lib/adminGuard';

export const dynamic = 'force-dynamic';

const schema = z.object({
  hours: z.coerce.number().int().min(1).max(720),
  screens: z.coerce.number().int().min(1).max(5).optional(),
});

function makeUsername(): string {
  const n = randomInt(100000, 999999);
  return `teste_${n}`;
}

// Cria conta de teste grátis com duração em horas e senha aleatória.
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Informe as horas (1 a 720) e as telas.' }, { status: 400 });
  }

  const { hours, screens = 1 } = parsed.data;
  const username = makeUsername();
  try {
    const { account, password } = await createTrialAccount({ username, hours, screens });
    return NextResponse.json({
      ok: true,
      data: {
        username: account.username,
        password,
        hours,
        screens: account.screens,
        expiresAt: account.expiresAt,
        trialEndsAt: account.trialEndsAt,
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Não foi possível criar a conta de teste.';
    const isStorage = /armazenamento|MONGODB_URI|MongoDB|persistir|mongodb|mongo|conex|timeout|ECONN|ETIMEDOUT|ENOTFOUND|ECONNREFUSED|auth|servidor|banco/i.test(message);
    return NextResponse.json({ ok: false, error: message }, { status: isStorage ? 503 : 400 });
  }
}
