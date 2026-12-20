"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export interface ProfileInfo {
  id: string;
  name: string;
  avatar: string;
  kind: 'adult' | 'kids';
  hasPin: boolean;
  createdAt: string;
}

interface ProfileContextValue {
  ready: boolean;
  loggedIn: boolean;
  profiles: ProfileInfo[];
  active: ProfileInfo | null;
  limit: number;
  refresh: () => Promise<void>;
}

const DEFAULT_VALUE: ProfileContextValue = {
  ready: false,
  loggedIn: false,
  profiles: [],
  active: null,
  limit: 0,
  refresh: async () => {},
};

const ProfileContext = createContext<ProfileContextValue>(DEFAULT_VALUE);

export function useProfile() {
  return useContext(ProfileContext);
}

const PUBLIC_PATHS = ['/', '/login', '/perfis', '/termos', '/privacidade'];

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [state, setState] = useState<Omit<ProfileContextValue, 'refresh'>>({
    ready: false,
    loggedIn: false,
    profiles: [],
    active: null,
    limit: 0,
  });
  const aliveRef = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/profiles', { cache: 'no-store' });
      if (!aliveRef.current) return;
      if (res.status === 401) {
        setState({ ready: true, loggedIn: false, profiles: [], active: null, limit: 0 });
        return;
      }
      const json = await res.json().catch(() => null);
      if (!aliveRef.current) return;
      if (!json?.ok || !json.data) {
        setState((s) => ({ ...s, ready: true }));
        return;
      }
      const profiles = (json.data.profiles || []) as ProfileInfo[];
      const activeId = json.data.activeId as string | null;
      const active = profiles.find((p) => p.id === activeId) || null;
      setState({ ready: true, loggedIn: true, profiles, active, limit: Number(json.data.limit) || 0 });
    } catch {
      if (aliveRef.current) setState((s) => ({ ...s, ready: true }));
    }
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    void refresh();
    return () => { aliveRef.current = false; };
  }, [refresh, pathname]);

  // Perfil kids: tema infantil aplicado ao site inteiro via tokens (fora da tela de perfis).
  // Durante o kids o tema claro do usuário fica suspenso; ao sair, restaura a preferência.
  useEffect(() => {
    const root = document.documentElement;
    const kids = state.active?.kind === 'kids' && pathname !== '/perfis';
    root.classList.toggle('kids-mode', kids);
    if (kids) {
      root.classList.remove('light');
      root.classList.add('dark');
    } else {
      let theme = 'dark';
      try { theme = localStorage.getItem('nyx-theme') || 'dark'; } catch { theme = 'dark'; }
      root.classList.toggle('light', theme === 'light');
      root.classList.toggle('dark', theme !== 'light');
    }
    return () => { root.classList.remove('kids-mode'); };
  }, [state.active?.kind, state.ready, pathname]);

  // Conta logada sem perfil escolhido: manda para a tela de perfis.
  useEffect(() => {
    if (!state.ready || !state.loggedIn) return;
    if (PUBLIC_PATHS.includes(pathname)) return;
    if (state.profiles.length > 0 && !state.active) {
      const next = typeof window !== 'undefined' ? window.location.pathname + window.location.search : pathname;
      router.replace(`/perfis?next=${encodeURIComponent(next)}`);
    }
  }, [state.ready, state.loggedIn, state.profiles.length, state.active, pathname, router]);

  const value: ProfileContextValue = { ...state, refresh };
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}
