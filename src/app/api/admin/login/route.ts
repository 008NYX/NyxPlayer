import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { z } from 'zod';
import { ADMIN_COOKIE, assertSessionSecret, sessionCookieOptions, signSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

const schema = z.object({ password: z.string().min(1) });

function readEnvSecret(name: string): string {
  const raw = (process.env[name] || '').trim();
  // Remove aspas acidentais (ex.: valor colado como "senha" no painel do deploy).
  const unquoted =
    (raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))
      ? raw.slice(1, -1)
      : raw;
  return unquoted.trim();
}

function sameSecret(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function isHttps(req: NextRequest): boolean {
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  if (proto) return proto === 'https';
  return new URL(req.url).protocol === 'https:';
}

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Informe a senha do administrador.' }, { status: 400 });
  }

  const expected = readEnvSecret('ADMIN_PASSWORD');
  if (!expected) {
    return NextResponse.json(
      { ok: false, error: 'ADMIN_PASSWORD não está definida no ambiente do servidor. Configure-a nas variáveis de ambiente do deploy e publique novamente.' },
      { status: 500 }
    );
  }

  try {
    assertSessionSecret();
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Configuração de sessão inválida.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }

  // Aceita a senha exatamente como configurada; também tolera espaço extra colado no form.
  if (!sameSecret(parsed.data.password, expected) && !sameSecret(parsed.data.password.trim(), expected)) {
    return NextResponse.json({ ok: false, error: 'Senha do administrador incorreta.' }, { status: 401 });
  }

  const maxAge = 8 * 3600;
  const token = await signSession({ sub: 'admin', role: 'admin', exp: Date.now() + maxAge * 1000 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, token, sessionCookieOptions(maxAge, isHttps(req)));
  return res;
}
