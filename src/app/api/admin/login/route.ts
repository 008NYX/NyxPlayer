import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { z } from 'zod';
import { ADMIN_COOKIE, assertSessionSecret, sessionCookieOptions, signSession } from '@/lib/session';
import { claimOrCheckOwner, clientIpFromHeaders, getAdminAccessState, isIpAllowed } from '@/lib/adminAccess';

export const dynamic = 'force-dynamic';

const schema = z.object({
  password: z.string().min(1),
  deviceId: z.string().max(128).optional(),
});

function readEnvSecret(name: string): string {
  const raw = (process.env[name] || '').trim();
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

  // Senha exata (tolerando espaço extra acidental de copy/paste nas pontas).
  const passwordOk = sameSecret(parsed.data.password, expected) || sameSecret(parsed.data.password.trim(), expected);
  if (!passwordOk) {
    return NextResponse.json({ ok: false, error: 'Senha do administrador incorreta.' }, { status: 401 });
  }

  const deviceId = (parsed.data.deviceId || '').trim();
  const ip = clientIpFromHeaders(req.headers);

  // Primeiro login bem-sucedido reivindica o admin. Depois disso, só
  // dispositivos/IPs autorizados entram (a senha sozinha não basta).
  // Em serverless sem FS persistente, configure ADMIN_OWNER_DEVICE_ID no ambiente.
  const state = await getAdminAccessState();
  if (!state.ownerDeviceId) {
    if (!deviceId) {
      return NextResponse.json({ ok: false, code: 'DEVICE_REQUIRED', error: 'Não foi possível identificar este dispositivo. Recarregue a página e tente novamente.' }, { status: 400 });
    }
    const claimed = await claimOrCheckOwner(deviceId);
    if (!claimed.owner) {
      return NextResponse.json({ ok: false, code: 'NOT_AUTHORIZED', error: 'Acesso não autorizado.' }, { status: 403 });
    }
    if (!claimed.persisted) {
      console.warn('[admin] Owner claim não foi persistido (FS indisponível). Configure ADMIN_OWNER_DEVICE_ID no ambiente para fixar o acesso.');
    }
  } else {
    const access = await claimOrCheckOwner(deviceId); // apenas checa (considera env + arquivo)
    const ipAllowed = isIpAllowed(access.state, ip);
    if (!access.deviceAllowed && !ipAllowed) {
      return NextResponse.json({ ok: false, code: 'NOT_AUTHORIZED', error: 'Acesso não autorizado.' }, { status: 403 });
    }
  }

  const maxAge = 8 * 3600;
  const token = await signSession({ sub: 'admin', role: 'admin', exp: Date.now() + maxAge * 1000 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, token, sessionCookieOptions(maxAge, isHttps(req)));
  return res;
}
