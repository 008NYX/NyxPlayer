import { cookies } from 'next/headers';
import { getSessionAccount } from './authServer';
import { PROFILE_COOKIE, Profile, readProfiles } from './profiles';
import { SESSION_COOKIE, verifySession } from './session';

// Perfil ativo da sessão atual (ou null se sem sessão / cookie inválido).
export async function getActiveProfile(): Promise<Profile | null> {
  try {
    const account = await getSessionAccount();
    if (!account) return null;
    const id = (await cookies()).get(PROFILE_COOKIE)?.value;
    if (!id) return null;
    const list = await readProfiles(account.id);
    return list.find((p) => p.id === id) || null;
  } catch {
    return null;
  }
}

// Perfil infantil ativo: usado para bloquear conteúdo adulto no servidor.
// Sessão logada sem perfil válido também conta como kids (fail-closed): apagar o
// cookie de perfil não pode liberar catálogo/player adulto.
export async function isKidsSession(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const session = await verifySession(cookieStore.get(SESSION_COOKIE)?.value);
    if (!session || session.role !== 'user') return false; // visitante anônimo: catálogo público
    const account = await getSessionAccount();
    if (!account) return false;
    const id = cookieStore.get(PROFILE_COOKIE)?.value;
    if (!id) return true;
    const list = await readProfiles(account.id);
    const profile = list.find((p) => p.id === id);
    return !profile || profile.kind === 'kids';
  } catch {
    return true;
  }
}
