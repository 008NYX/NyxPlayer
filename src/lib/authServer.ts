import { cookies } from 'next/headers';
import { canUseSite, canWatch, findById, isDeviceActive, touchDevice } from './accounts';
import { SESSION_COOKIE, verifySession } from './session';
import { PROFILE_COOKIE, readProfiles } from './profiles';

const TOUCH_INTERVAL_MS = 60 * 60 * 1000;

// Confere a conta de novo a cada uso: conta desativada perde o acesso na hora.
// Conta de teste vencida continua com sessão: navega no site, mas o player fica bloqueado.
// A sessão só vale enquanto o dispositivo (sid) ocupar uma vaga ativa da conta:
// quando outra tela toma a vaga, esta sessão é desconectada.
export async function getSessionAccount() {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session || session.role !== 'user') return null;
  if (!session.sid || !session.sid.trim()) return null;
  const account = await findById(session.sub);
  if (!account || !canUseSite(account)) return null;
  if (!isDeviceActive(account, session.sid)) return null;

  const device = account.devices.find((d) => d.id === session.sid);
  if (device && Date.now() - (device.lastSeen || 0) > TOUCH_INTERVAL_MS) {
    touchDevice(account.id, session.sid).catch(() => {});
  }
  return account;
}

export async function hasValidSession(): Promise<boolean> {
  return Boolean(await getSessionAccount());
}

// O player só libera para conta dentro do prazo. Teste vencido conta como bloqueado.
export async function canWatchNow(): Promise<boolean> {
  const account = await getSessionAccount();
  return Boolean(account && canWatch(account));
}

// Perfil ativo desta sessão: o cookie só vale se o perfil existir na conta.
export async function getActiveProfileId(accountId: string): Promise<string | null> {
  const id = (await cookies()).get(PROFILE_COOKIE)?.value;
  if (!id) return null;
  try {
    const list = await readProfiles(accountId);
    return list.some((p) => p.id === id) ? id : null;
  } catch {
    return null;
  }
}
