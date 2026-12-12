import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { z } from 'zod';
import { ADMIN_COOKIE, sessionCookieOptions, signSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

const schema = z.object({ password: z.string().min(1) });

function sameSecret(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Informe a senha do administrador.' }, { status: 400 });
  }

  const expected = process.env.ADMIN_PASSWORD || '';
  if (!expected) {
    return NextResponse.json(
      { ok: false, error: 'ADMIN_PASSWORD não está definida. Crie o arquivo .env.local e reinicie o servidor.' },
      { status: 500 }
    );
  }
  if (!sameSecret(parsed.data.password, expected)) {
    return NextResponse.json({ ok: false, error: 'Senha do administrador incorreta.' }, { status: 401 });
  }

  const maxAge = 8 * 3600;
  const token = await signSession({ sub: 'admin', role: 'admin', exp: Date.now() + maxAge * 1000 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, token, sessionCookieOptions(maxAge, new URL(req.url).protocol === 'https:'));
  return res;
}
