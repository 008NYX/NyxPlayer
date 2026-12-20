"use client";
import { useCallback, useEffect, useState } from "react";

// Guarda o valor no aparelho. Quando a chave muda (troca de perfil), lê o valor
// da nova chave antes de gravar, para não misturar dados entre perfis.
export function useLocalStorage<T>(key: string | null, initial: T) {
  const [initialValue] = useState(initial);
  const [stored, setStored] = useState<{ key: string; value: T } | null>(null);

  useEffect(() => {
    if (!key) return;
    let value = initialValue;
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) value = JSON.parse(raw) as T;
    } catch { /* ignore */ }
    setStored({ key, value });
  }, [key, initialValue]);

  useEffect(() => {
    if (!key || !stored || stored.key !== key) return;
    try { localStorage.setItem(key, JSON.stringify(stored.value)); } catch { /* ignore */ }
  }, [key, stored]);

  const setValue = useCallback((updater: T | ((prev: T) => T)) => {
    if (!key) return;
    setStored((prev) => {
      const current = prev && prev.key === key ? prev.value : initialValue;
      const value = typeof updater === "function" ? (updater as (p: T) => T)(current) : updater;
      return { key, value };
    });
  }, [key, initialValue]);

  const ready = !!key && stored !== null && stored.key === key;
  const value = ready ? stored!.value : initialValue;
  return [value, setValue, ready] as const;
}
