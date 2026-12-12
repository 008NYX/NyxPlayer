import { cookies, headers } from 'next/headers';
import { ADMIN_COOKIE, verifySession } from './session';
import { getAdminAccessState, isDeviceAllowed } from './adminAccess';

export async function isAdmin(): Promise<boolean> {
  const session = await verifySession(cookies().get(ADMIN_COOKIE)?.value);
  if (session?.role !== 'admin') return false;

  const deviceId = (session.deviceId || '').trim();
  if (!deviceId) return false; // sessão antiga/sem vínculo de dispositivo => força re-login

  // O cliente admin envia o ID do dispositivo em toda requisição.
  // Exigir correspondência bloqueia sessão/cookie copiado para outro dispositivo.
  const headerDevice = (headers().get('x-admin-device') || '').trim();
  if (!headerDevice || headerDevice !== deviceId) return false;

  // Confirma que o dispositivo ainda está autorizado (owner/allowlist).
  const state = await getAdminAccessState();

  // Bootstrap em ambiente sem persistência (FS read-only) e sem owner definido:
  // o login por senha já validou a identidade; permitir a sessão para não trancar
  // o admin legítimo. Assim que um owner estiver configurado (arquivo ou env),
  // a validação por dispositivo passa a ser estrita.
  if (!state.ownerDeviceId && state.allowedDevices.length === 0) return true;

  return isDeviceAllowed(state, deviceId);
}
