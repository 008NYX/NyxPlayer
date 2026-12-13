import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createTrialAccount } from '@/lib/accounts';
import { isAdmin } from '@/lib/adminGuard';

export const dynamic = 'force-dynamic';

const schema = z.object({
  username: z
    .string({ required_error: 'Informe o usuário.' })
    .trim()
    .min(3, 'Usuário deve ter pelo menos 3 caracteres.')
    .max(32, 'Usuário deve ter no máximo 32 caracteres.')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Use letras, números, ponto, hífen ou underline.'),
  hours: z.coerce.number().int().min(1).max(720),
  screens: z.coerce.number().int().min(1).max(5).optional(),
});

// Cria conta de teste grátis com duração em horas e senha aleatória.
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Informe o usuário e as horas (1 a 720).' },
      { status: 400 }
    );
  }

  const { username, hours, screens = 1 } = parsed.data;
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
