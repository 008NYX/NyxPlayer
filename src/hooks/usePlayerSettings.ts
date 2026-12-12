"use client";
import { useLocalStorage } from "./useLocalStorage";
import { PlayerOptions } from "@/types";

export interface AppSettings {
  player: PlayerOptions;
  autoplay: boolean;
}

const DEFAULT: AppSettings = { player: { noEpList: false, noLink: false, transparent: false, color: '' }, autoplay: true };

export function usePlayerSettings() {
  const [settings, setSettings, ready] = useLocalStorage<AppSettings>("nyx:settings", DEFAULT);
  const patch = (partial: Partial<AppSettings>) => setSettings(s => ({ ...s, ...partial }));
  const patchPlayer = (partial: Partial<PlayerOptions>) => setSettings(s => ({ ...s, player: { ...s.player, ...partial } }));
  const reset = () => setSettings(DEFAULT);
  return { settings, setSettings, patch, patchPlayer, reset, ready };
}
