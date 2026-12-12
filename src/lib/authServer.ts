import { cookies } from 'next/headers';
import { canUseSite, canWatch, findById } from './accounts';
import { SESSION_COOKIE, verifySession } from './session';

// Confere a conta de novo a cada uso: conta desativada perde o acesso na hora.
// Conta de teste vencida continua com sessão: navega no site, mas o player fica bloqueado.
export async function getSessionAccount() {
  const session = await verifySession(cookies().get(SESSION_COOKIE)?.value);
  if (!session || session.role !== 'user') return null;
  const account = await findById(session.sub);
  if (!account || !canUseSite(account)) return null;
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
