import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdmin } from '@/lib/adminGuard';
import { createAccount, listAccounts, toPublic } from '@/lib/accounts';

export const dynamic = 'force-dynamic';

const createSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Use pelo menos 3 caracteres.')
    .max(32, 'Use no máximo 32 caracteres.')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Use apenas letras, números, ponto, hífen ou sublinhado.'),
  password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres.').max(100),
  expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe a data no formato AAAA-MM-DD.'),
  screens: z.number().int().min(1).max(10).optional(),
});

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: 'Acesso negado' }, { status: 401 });
  }
  const accounts = await listAccounts();
  return NextResponse.json({ ok: true, data: accounts.map(toPublic) });
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: 'Acesso negado' }, { status: 401 });
  }

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message || 'Dados inválidos.' }, { status: 400 });
  }

  try {
    const account = await createAccount(parsed.data);
    return NextResponse.json({ ok: true, data: toPublic(account) });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Não foi possível criar a conta.';
    return NextResponse.json({ ok: false, error: message }, { status: 409 });
  }
}
