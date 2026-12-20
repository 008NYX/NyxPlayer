import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ADMIN_COOKIE, SESSION_HOURS, isHttpsRequest, signSession } from '@/lib/session';
import { claimOrCheckOwner, clientIpFromHeaders, getAdminAccessState, isIpAllowed } from '@/lib/adminAccess';
import { rateLimitPersistent, resetRateLimitPersistent } from '@/lib/persistentRateLimit';

export const dynamic = 'force-dynamic';

const schema = z.object({
  password: z.string().min(1).max(200),
  // Identificador do dispositivo/navegador (gerado no client e enviado sempre).
  // Vincula a sessão admin a ESTE dispositivo para que a senha não "vaze" por cookie.
  deviceId: z.string().min(8).max(200).optional(),
});

function readEnvSecret(name: string): string | undefined {
  // Nunca ler NEXT_PUBLIC_*: variáveis públicas vão para o navegador.
  const raw = process.env[name];
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const unquoted = trimmed.replace(/^['"]|['"]$/g, '').trim();
  return unquoted || undefined;
}

// Comparação em tempo constante: não vaza o tamanho nem o prefixo da senha.
async function sameSecret(input: string, secret: string): Promise<boolean> {
  const enc = new TextEncoder();
  const a = await crypto.subtle.digest('SHA-256', enc.encode(input.normalize('NFKC').trim()));
  const b = await crypto.subtle.digest('SHA-256', enc.encode(secret.normalize('NFKC').trim()));
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export async function POST(req: NextRequest) {
  const secret = readEnvSecret('ADMIN_PASSWORD');
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: 'Senha de administração não está definida no servidor (ADMIN_PASSWORD). Peça ao dono do site para configurar.' },
      { status: 500 },
    );
  }

  const ip = clientIpFromHeaders(req.headers);
  try {
    const access = await getAdminAccessState();
    if (access.allowedIps.length > 0) {
      const blocked = ip ? !isIpAllowed(access, ip) : process.env.NODE_ENV === 'production';
      if (blocked) {
        return NextResponse.json(
          { ok: false, reason: 'IP_NOT_ALLOWED', error: 'Acesso ao painel não permitido a partir deste IP.' },
          { status: 403 },
        );
      }
    }
  } catch {
    // Sem armazenamento: segue para a checagem de senha/dispositivo.
  }

  const limitKey = `admin-login:${ip || 'desconhecido'}`;
  const limited = await rateLimitPersistent(limitKey, 10, 5 * 60_000);
  if (!limited.ok) {
    return NextResponse.json(
      { ok: false, error: `Muitas tentativas. Tente de novo em ${limited.retryAfter}s.` },
      { status: 429, headers: { 'Retry-After': String(limited.retryAfter) } },
    );
  }

  let body: unknown = null;
  try { body = await req.json(); } catch { body = null; }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message?.includes('8')
      ? 'Identificação do dispositivo ausente ou inválida. Recarregue a página e tente novamente.'
      : 'Senha inválida.';
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }

  const { password, deviceId = '' } = parsed.data;
  if (!(await sameSecret(password, secret))) {
    return NextResponse.json({ ok: false, error: 'Senha incorreta.' }, { status: 401 });
  }

  // Validação por DISPOSITIVO (não por IP): cada navegador/dispositivo precisa
  // ser autorizado individualmente. O primeiro dispositivo reivindica o posto de
  // owner quando não há nenhum configurado; os demais precisam ser autorizados.
  try {
    const res = await claimOrCheckOwner(deviceId);
    if (!res.deviceAllowed) {
      const state = res.state;
      return NextResponse.json(
        {
          ok: false,
          reason: 'DEVICE_NOT_ALLOWED',
          error: state.ownerDeviceId
            ? 'Este dispositivo não está autorizado a acessar o painel. Peça ao administrador para liberar este ID de dispositivo.'
            : 'Não foi possível confirmar este dispositivo. Recarregue a página e tente novamente.',
          yourDeviceId: deviceId || undefined,
        },
        { status: 403 },
      );
    }

    // Sessão vinculada ao dispositivo: o cookie só funciona neste dispositivo.
    await resetRateLimitPersistent(limitKey);
    const token = await signSession({ sub: 'admin', role: 'admin', deviceId, exp: Date.now() + SESSION_HOURS * 60 * 60 * 1000 });
    const response = NextResponse.json({
      ok: true,
      owner: res.owner,
      claimed: res.claimed,
      ...(res.persisted === false ? { warning: 'Autorização aplicada, mas não pôde ser salva no armazenamento do servidor (ambiente read-only). Para tornar permanente, defina ADMIN_OWNER_DEVICE_IDS no ambiente com este ID.' } : {}),
    });
    response.cookies.set(ADMIN_COOKIE, token, {
      httpOnly: true,
      secure: isHttpsRequest(req),
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_HOURS * 60 * 60,
    });
    return response;
  } catch (e) {
    console.error('[admin/login]', e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: 'Não foi possível validar o acesso agora. Tente novamente.' }, { status: 503 });
  }
}


