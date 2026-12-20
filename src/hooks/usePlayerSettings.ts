"use client";
import { useLocalStorage } from "./useLocalStorage";
import { useProfile } from "@/components/profile/ProfileProvider";
import { PlayerOptions } from "@/types";

export interface AppSettings {
  player: PlayerOptions;
  autoplay: boolean;
  hideAdult: boolean;
}

const DEFAULT: AppSettings = { player: { noEpList: false, noLink: false, transparent: false, color: '' }, autoplay: true, hideAdult: false };

export function usePlayerSettings() {
  const { active, ready: profileReady } = useProfile();
  // Preferências separadas por perfil.
  const key = profileReady ? `nyx:settings:${active?.id || "conta"}` : null;
  const [settings, setSettings, ready] = useLocalStorage<AppSettings>(key, { ...DEFAULT });
  // merge with defaults so new fields exist for old stored settings
  const merged: AppSettings = { ...DEFAULT, ...settings, player: { ...DEFAULT.player, ...(settings?.player || {}) } };
  // Perfil kids nunca mostra conteúdo adulto.
  if (active?.kind === 'kids') merged.hideAdult = true;
  const patch = (partial: Partial<AppSettings>) => setSettings(s => ({ ...DEFAULT, ...s, ...partial }));
  const patchPlayer = (partial: Partial<PlayerOptions>) => setSettings(s => ({ ...DEFAULT, ...s, player: { ...DEFAULT.player, ...(s?.player || {}), ...partial } }));
  const reset = () => setSettings(DEFAULT);
  return { settings: merged, setSettings, patch, patchPlayer, reset, ready };
}
