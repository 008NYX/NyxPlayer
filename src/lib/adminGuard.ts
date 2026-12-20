import { cookies, headers } from 'next/headers';
import { ADMIN_COOKIE, verifySession } from './session';
import { clientIpFromHeaders, getAdminAccessState, isDeviceAllowed, isIpAllowed } from './adminAccess';

export async function isAdmin(): Promise<boolean> {
  const session = await verifySession((await cookies()).get(ADMIN_COOKIE)?.value);
  if (session?.role !== 'admin') return false;

  const deviceId = (session.deviceId || '').trim();
  if (!deviceId) return false; // sessão antiga/sem vínculo de dispositivo => força re-login

  // O cliente admin envia o ID do dispositivo em toda requisição.
  // Exigir correspondência bloqueia sessão/cookie copiado para outro dispositivo.
  const h = await headers();
  const headerDevice = (h.get('x-admin-device') || '').trim();
  if (!headerDevice || headerDevice !== deviceId) return false;

  // Confirma que o dispositivo ainda está autorizado (owner/allowlist).
  const state = await getAdminAccessState();

  // Lista de IPs configurada (env ou painel): restringe o painel a esses IPs.
  // Sem cabeçalho de IP é um acesso direto local (dev); em produção o proxy sempre informa.
  if (state.allowedIps.length > 0) {
    const ip = clientIpFromHeaders(h);
    if (ip ? !isIpAllowed(state, ip) : process.env.NODE_ENV === 'production') return false;
  }

  // Bootstrap em ambiente sem persistência (FS read-only) e sem owner definido:
  // o login por senha já validou a identidade; permitir a sessão para não trancar
  // o admin legítimo. Assim que um owner estiver configurado (arquivo ou env),
  // a validação por dispositivo passa a ser estrita.
  if (!state.ownerDeviceId && state.allowedDevices.length === 0) return true;

  return isDeviceAllowed(state, deviceId);
}
