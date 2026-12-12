import { cookies } from 'next/headers';
import { ADMIN_COOKIE, verifySession } from './session';

export async function isAdmin(): Promise<boolean> {
  const session = await verifySession(cookies().get(ADMIN_COOKIE)?.value);
  return session?.role === 'admin';
}
