"use client";
import { useCallback } from "react";
import { useLocalStorage } from "./useLocalStorage";
import { useProfile } from "@/components/profile/ProfileProvider";
import { HistoryItem } from "@/types";

const MAX = 60;

export function useHistory() {
  const { active, ready: profileReady } = useProfile();
  // Histórico separado por perfil.
  const key = profileReady ? `nyx:history:${active?.id || "conta"}` : null;
  const [items, setItems, ready] = useLocalStorage<HistoryItem[]>(key, []);

  const upsert = useCallback((entry: Omit<HistoryItem, 'watchedAt'>) => {
    setItems(prev => {
      const filtered = prev.filter(i => !(i.id === entry.id && i.kind === entry.kind));
      return [{ ...entry, watchedAt: Date.now() }, ...filtered].slice(0, MAX);
    });
  }, [setItems]);

  const remove = useCallback((id: string, kind: HistoryItem["kind"]) => {
    setItems(prev => prev.filter(i => !(i.id === id && i.kind === kind)));
  }, [setItems]);

  const clear = useCallback(() => setItems([]), [setItems]);

  const get = useCallback((id: string, kind: HistoryItem["kind"]) => items.find(i => i.id === id && i.kind === kind), [items]);
  const has = useCallback((id: string, kind: HistoryItem["kind"]) => items.some(i => i.id === id && i.kind === kind), [items]);
  const add = upsert;
  const toggle = useCallback((entry: Omit<HistoryItem, "watchedAt">) => {
    setItems((prev) => {
      const exists = prev.some((i) => i.id === entry.id && i.kind === entry.kind);
      if (exists) return prev.filter((i) => !(i.id === entry.id && i.kind === entry.kind));
      return [{ ...entry, watchedAt: Date.now() }, ...prev].slice(0, MAX);
    });
  }, [setItems]);

  return { items, upsert, add, remove, clear, get, has, toggle, ready };
}
