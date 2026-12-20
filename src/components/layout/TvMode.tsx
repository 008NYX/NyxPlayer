"use client";
import { useEffect } from "react";
import { isTvAppUserAgent } from "@/lib/tvApp";

// Navegação por setas, para usar na TV com o controle remoto.
// Move o foco para o elemento mais próximo na direção da seta.
function focusable(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => {
    if (el.offsetParent === null) return false;
    const r = el.getBoundingClientRect();
    return r.width > 8 && r.height > 8;
  });
}

function move(dir: "up" | "down" | "left" | "right") {
  const items = focusable();
  if (items.length === 0) return;
  const current = document.activeElement as HTMLElement | null;
  const from = current && items.includes(current) ? current.getBoundingClientRect() : null;

  // Sem foco: começa no primeiro item visível.
  if (!from) {
    const first = items.find((el) => el.getBoundingClientRect().top > 0);
    (first || items[0]).focus();
    return;
  }

  const cx = from.left + from.width / 2;
  const cy = from.top + from.height / 2;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of items) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const dx = x - cx;
    const dy = y - cy;

    const inDirection =
      (dir === "right" && dx > 8) ||
      (dir === "left" && dx < -8) ||
      (dir === "down" && dy > 8) ||
      (dir === "up" && dy < -8);
    if (!inDirection) continue;

    // Penaliza o desvio no eixo secundário: prefere o item mais alinhado.
    const along = dir === "left" || dir === "right" ? Math.abs(dx) : Math.abs(dy);
    const across = dir === "left" || dir === "right" ? Math.abs(dy) : Math.abs(dx);
    const score = along + across * 2.2;
    if (score < bestScore) { bestScore = score; best = el; }
  }

  if (best) {
    best.focus({ preventScroll: false });
    best.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }
}

export function TvMode() {
  useEffect(() => {
    // No app de TV os campos de texto usam o teclado próprio do app:
    // com o teclado fechado, as setas precisam navegar a partir do campo.
    const tvApp = isTvAppUserAgent();
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      // Não atrapalha quem está digitando nem quando há menu/dialogo aberto por teclado.
      if (!tvApp && (tag === "input" || tag === "textarea" || tag === "select")) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;

      const map: Record<string, "up" | "down" | "left" | "right"> = {
        ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
      };
      const dir = map[e.key];
      if (!dir) return;
      e.preventDefault();
      move(dir);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return null;
}
