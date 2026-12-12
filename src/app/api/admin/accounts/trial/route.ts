import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdmin } from '@/lib/adminGuard';
import { createTrialAccount, toPublic } from '@/lib/accounts';

export const dynamic = 'force-dynamic';

const schema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Use pelo menos 3 caracteres.')
    .max(32, 'Use no máximo 32 caracteres.')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Use apenas letras, números, ponto, hífen ou sublinhado.'),
  hours: z.coerce.number().int().min(1, 'Use pelo menos 1 hora.').max(720, 'Use no máximo 720 horas.'),
});

// Cria conta de teste grátis com duração em horas e senha aleatória.
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: 'Acesso negado' }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message || 'Dados inválidos.' }, { status: 400 });
  }

  try {
    const { account, password } = await createTrialAccount(parsed.data);
    return NextResponse.json({ ok: true, data: { account: toPublic(account), password } });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Não foi possível criar a conta de teste.';
    return NextResponse.json({ ok: false, error: message }, { status: 409 });
  }
}
