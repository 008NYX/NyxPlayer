import { cookies } from 'next/headers';
import { getSessionAccount } from './authServer';
import { PROFILE_COOKIE, Profile, readProfiles } from './profiles';

// Perfil ativo da sessão atual (ou null se sem sessão / cookie inválido).
export async function getActiveProfile(): Promise<Profile | null> {
  try {
    const account = await getSessionAccount();
    if (!account) return null;
    const id = cookies().get(PROFILE_COOKIE)?.value;
    if (!id) return null;
    const list = await readProfiles(account.id);
    return list.find((p) => p.id === id) || null;
  } catch {
    return null;
  }
}

// Perfil infantil ativo: usado para bloquear conteúdo adulto no servidor.
export async function isKidsSession(): Promise<boolean> {
  const profile = await getActiveProfile();
  return profile?.kind === 'kids';
}
