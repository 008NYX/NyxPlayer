"use client";
import { useLocalStorage } from "./useLocalStorage";
import { PlayerOptions } from "@/types";

export interface AppSettings {
  player: PlayerOptions;
  autoplay: boolean;
  hideAdult: boolean;
}

const DEFAULT: AppSettings = { player: { noEpList: false, noLink: false, transparent: false, color: '' }, autoplay: true, hideAdult: false };

export function usePlayerSettings() {
  const [settings, setSettings, ready] = useLocalStorage<AppSettings>("nyx:settings", { ...DEFAULT });
  // merge with defaults so new fields exist for old stored settings
  const merged: AppSettings = { ...DEFAULT, ...settings, player: { ...DEFAULT.player, ...(settings?.player || {}) } };
  const patch = (partial: Partial<AppSettings>) => setSettings(s => ({ ...DEFAULT, ...s, ...partial }));
  const patchPlayer = (partial: Partial<PlayerOptions>) => setSettings(s => ({ ...DEFAULT, ...s, player: { ...DEFAULT.player, ...(s?.player || {}), ...partial } }));
  const reset = () => setSettings(DEFAULT);
  return { settings: merged, setSettings, patch, patchPlayer, reset, ready };
}
