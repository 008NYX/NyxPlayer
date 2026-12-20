import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdmin } from '@/lib/adminGuard';
import { deleteAccount, updateAccount, toPublic } from '@/lib/accounts';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres.').max(100).optional(),
  expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe a data no formato AAAA-MM-DD.').optional(),
  disabled: z.boolean().optional(),
  screens: z.number().int().min(1).max(10).optional(),
  profileLimit: z.number().int().min(1).max(10).nullable().optional(),
  clearDevices: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: 'Acesso negado' }, { status: 401 });
  }
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message || 'Dados inválidos.' }, { status: 400 });
  }
  try {
    const account = await updateAccount(id, parsed.data);
    if (!account) return NextResponse.json({ ok: false, error: 'Conta não encontrada.' }, { status: 404 });
    return NextResponse.json({ ok: true, data: toPublic(account) });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Não foi possível atualizar a conta.';
    const isStorage = /armazenamento|MONGODB_URI|MongoDB|persistir|mongodb|mongo|conex|timeout|ECONN|ETIMEDOUT|ENOTFOUND|ECONNREFUSED|auth|servidor|banco/i.test(message);
    return NextResponse.json({ ok: false, error: message }, { status: isStorage ? 503 : 400 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: 'Acesso negado' }, { status: 401 });
  }
  try {
    const removed = await deleteAccount(id);
    if (!removed) return NextResponse.json({ ok: false, error: 'Conta não encontrada.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Não foi possível remover a conta.';
    const isStorage = /armazenamento|MONGODB_URI|MongoDB|persistir|mongodb|mongo|conex|timeout|ECONN|ETIMEDOUT|ENOTFOUND|ECONNREFUSED|auth|servidor|banco/i.test(message);
    return NextResponse.json({ ok: false, error: message }, { status: isStorage ? 503 : 400 });
  }
}
