import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdmin } from '@/lib/adminGuard';
import { authorizeDevice, authorizeIp, getAdminAccessState, publicAccessState, revokeDevice, revokeIp } from '@/lib/adminAccess';

export const dynamic = 'force-dynamic';

const addSchema = z.object({
  type: z.enum(['device', 'ip']),
  value: z.string().min(1).max(128),
  label: z.string().max(60).optional(),
});

const removeSchema = z.object({
  type: z.enum(['device', 'ip']),
  value: z.string().min(1).max(128),
});

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: 'Acesso negado' }, { status: 401 });
  }
  const state = await getAdminAccessState();
  return NextResponse.json({ ok: true, data: publicAccessState(state) });
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: 'Acesso negado' }, { status: 401 });
  }
  const parsed = addSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Dados inválidos.' }, { status: 400 });
  }
  try {
    const state = parsed.data.type === 'device'
      ? await authorizeDevice(parsed.data.value, parsed.data.label)
      : await authorizeIp(parsed.data.value, parsed.data.label);
    return NextResponse.json({ ok: true, data: publicAccessState(state) });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Não foi possível salvar.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: 'Acesso negado' }, { status: 401 });
  }
  const parsed = removeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Dados inválidos.' }, { status: 400 });
  }
  try {
    const state = parsed.data.type === 'device'
      ? await revokeDevice(parsed.data.value)
      : await revokeIp(parsed.data.value);
    return NextResponse.json({ ok: true, data: publicAccessState(state) });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Não foi possível remover.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
