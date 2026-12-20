"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { isTvAppUserAgent } from "@/lib/tvApp";

// Navegação por setas para TV: move o foco espacialmente, mantém o item
// visível (respeitando o cabeçalho fixo) e prende o foco em diálogos abertos.
type Dir = "up" | "down" | "left" | "right";
type Kind = "content" | "header" | "floating";
type Item = { el: HTMLElement; rect: DOMRect; kind: Kind; clips: HTMLElement[] };

const SELECTOR = 'a[href], button, input, select, textarea, [tabindex]';
const EDGE = 8;

function isVisible(el: HTMLElement): boolean {
  if (el.tabIndex < 0) return false;
  if ((el as HTMLButtonElement).disabled) return false;
  if (el.getAttribute("aria-disabled") === "true") return false;
  if (el.closest('[aria-hidden="true"], [inert]')) return false;
  const cs = window.getComputedStyle(el);
  if (cs.display === "none" || cs.visibility === "hidden" || cs.visibility === "collapse") return false;
  if (Number.parseFloat(cs.opacity) === 0 || cs.pointerEvents === "none") return false;
  const r = el.getBoundingClientRect();
  return r.width > 8 && r.height > 8;
}

function openDialog(): HTMLElement | null {
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')).filter((el) => {
    if (el.getAttribute("aria-label") === "Teclado do aplicativo") return false;
    const cs = window.getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    const r = el.getBoundingClientRect();
    return r.width > 8 && r.height > 8;
  });
  if (dialogs.length === 0) return null;
  let best = dialogs[0];
  let bestZ = -Infinity;
  for (const d of dialogs) {
    const z = Number.parseInt(window.getComputedStyle(d).zIndex, 10);
    const score = Number.isFinite(z) ? z : 0;
    if (score >= bestZ) {
      bestZ = score;
      best = d;
    }
  }
  return best;
}

function kindOf(el: HTMLElement, scoped: boolean): Kind {
  if (scoped) return "content";
  const header = el.closest("header");
  if (header) {
    const pos = window.getComputedStyle(header).position;
    if (pos === "fixed" || pos === "sticky") return "header";
  }
  let node: HTMLElement | null = el;
  while (node && node !== document.body && node !== document.documentElement) {
    const pos = window.getComputedStyle(node).position;
    if (pos === "fixed" || pos === "sticky") return "floating";
    node = node.parentElement;
  }
  return "content";
}

function clipBoxes(el: HTMLElement): HTMLElement[] {
  const boxes: HTMLElement[] = [];
  for (let node = el.parentElement; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    const cs = window.getComputedStyle(node);
    const clips = /(auto|scroll|hidden|clip)/.test(cs.overflowX) || /(auto|scroll|hidden|clip)/.test(cs.overflowY);
    if (clips) boxes.push(node);
  }
  return boxes;
}

function collect(scope: ParentNode, scoped: boolean): Item[] {
  const items: Item[] = [];
  for (const el of Array.from(scope.querySelectorAll<HTMLElement>(SELECTOR))) {
    if (!isVisible(el)) continue;
    items.push({ el, rect: el.getBoundingClientRect(), kind: kindOf(el, scoped), clips: clipBoxes(el) });
  }
  return items;
}

function topSafe(): number {
  const header = document.querySelector("header");
  if (!header) return 16;
  const cs = window.getComputedStyle(header);
  if (cs.position !== "fixed" && cs.position !== "sticky") return 16;
  const r = header.getBoundingClientRect();
  if (r.height < 8 || r.height > 240) return 16;
  return Math.max(16, Math.round(r.bottom) + 16);
}

function inViewport(rect: DOMRect): boolean {
  const top = topSafe();
  return rect.bottom > top && rect.top < window.innerHeight - 8 && rect.right > 8 && rect.left < window.innerWidth - 8;
}

function itemVisibleInClips(item: Item): boolean {
  const cx = item.rect.left + item.rect.width / 2;
  const cy = item.rect.top + item.rect.height / 2;
  for (const box of item.clips) {
    const br = box.getBoundingClientRect();
    if (cx < br.left || cx > br.right || cy < br.top || cy > br.bottom) return false;
  }
  return true;
}

function clipAllows(from: Item, to: Item): boolean {
  const cx = to.rect.left + to.rect.width / 2;
  const cy = to.rect.top + to.rect.height / 2;
  for (const box of to.clips) {
    const br = box.getBoundingClientRect();
    if (cx >= br.left && cx <= br.right && cy >= br.top && cy <= br.bottom) continue;
    if (box.contains(from.el)) continue;
    return false;
  }
  return true;
}

function pickBest(from: Item, pool: Item[], dir: Dir, relaxed = false): Item | null {
  const cx = from.rect.left + from.rect.width / 2;
  const cy = from.rect.top + from.rect.height / 2;
  let best: Item | null = null;
  let bestScore = Infinity;
  const horizontal = dir === "left" || dir === "right";

  for (const item of pool) {
    if (item.el === from.el) continue;
    if (!clipAllows(from, item)) continue;
    const r = item.rect;
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const dx = x - cx;
    const dy = y - cy;
    const inDirection =
      (dir === "right" && dx > EDGE) ||
      (dir === "left" && dx < -EDGE) ||
      (dir === "down" && dy > EDGE) ||
      (dir === "up" && dy < -EDGE);
    if (!inDirection) continue;

    const along = horizontal ? Math.abs(dx) : Math.abs(dy);
    const across = horizontal ? Math.abs(dy) : Math.abs(dx);
    if (!relaxed) {
      if (horizontal) {
        const overlap = Math.min(from.rect.bottom, r.bottom) - Math.max(from.rect.top, r.top);
        if (overlap < -12) continue;
      } else {
        const maxAcross = Math.max(along * 2.8, 140);
        if (across > maxAcross) continue;
      }
    }
    const score = along + across * 2.4;
    if (score < bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return best;
}

function fixedFallbackAllowed(from: Item, to: Item, dir: Dir): boolean {
  if (dir === "up" || dir === "down") return true;
  const overlap = Math.min(from.rect.bottom, to.rect.bottom) - Math.max(from.rect.top, to.rect.top);
  if (overlap >= -24) return true;
  const fy = from.rect.top + from.rect.height / 2;
  const ty = to.rect.top + to.rect.height / 2;
  return Math.abs(ty - fy) <= 72;
}

function hasFixedPosition(el: HTMLElement): boolean {
  let node: HTMLElement | null = el;
  while (node && node !== document.body && node !== document.documentElement) {
    const pos = window.getComputedStyle(node).position;
    if (pos === "fixed" || pos === "sticky") return true;
    node = node.parentElement;
  }
  return false;
}

function scrollIntoViewInstant(el: HTMLElement) {
  const ancestors: HTMLElement[] = [];
  for (let node = el.parentElement; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    const cs = window.getComputedStyle(node);
    const oy = /(auto|scroll)/.test(cs.overflowY);
    const ox = /(auto|scroll)/.test(cs.overflowX);
    if ((oy && node.scrollHeight > node.clientHeight + 1) || (ox && node.scrollWidth > node.clientWidth + 1)) {
      ancestors.push(node);
    }
  }

  for (const box of ancestors) {
    const cs = window.getComputedStyle(box);
    const prev = box.style.scrollBehavior;
    box.style.scrollBehavior = "auto";
    try {
      if (/(auto|scroll)/.test(cs.overflowX) && box.scrollWidth > box.clientWidth + 1) {
        const br = box.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const pad = 24;
        const left = br.left + pad;
        const right = br.right - pad;
        if (r.width <= right - left) {
          if (r.left < left) box.scrollLeft += r.left - left;
          else if (r.right > right) box.scrollLeft += r.right - right;
        } else if (r.left < br.left) {
          box.scrollLeft += r.left - br.left;
        }
      }
      if (/(auto|scroll)/.test(cs.overflowY) && box.scrollHeight > box.clientHeight + 1) {
        const br = box.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const pad = 16;
        const top = br.top + pad;
        const bottom = br.bottom - pad;
        if (r.height <= bottom - top) {
          if (r.top < top) box.scrollTop += r.top - top;
          else if (r.bottom > bottom) box.scrollTop += r.bottom - bottom;
        } else if (r.top < br.top) {
          box.scrollTop += r.top - br.top;
        }
      }
    } finally {
      box.style.scrollBehavior = prev;
    }
  }

  if (hasFixedPosition(el)) return;

  const safeTop = topSafe();
  const safeBottom = window.innerHeight - 16;
  const r = el.getBoundingClientRect();
  let delta = 0;
  if (r.height >= safeBottom - safeTop) {
    if (r.top < safeTop || r.bottom > safeBottom) delta = r.top - safeTop;
  } else if (r.top < safeTop) {
    delta = r.top - safeTop;
  } else if (r.bottom > safeBottom) {
    delta = r.bottom - safeBottom;
  }
  if (delta !== 0) {
    const root = document.documentElement;
    const prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    try {
      window.scrollBy(0, delta);
    } finally {
      root.style.scrollBehavior = prev;
    }
  }
}

function move(dir: Dir) {
  const dialog = openDialog();
  const scoped = dialog !== null;
  const scope: ParentNode = dialog ?? document;
  const items = collect(scope, scoped);
  if (items.length === 0) return;

  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const current = active ? items.find((i) => i.el === active) ?? null : null;

  if (!current) {
    const content = items.filter((i) => i.kind === "content");
    const header = items.filter((i) => i.kind === "header");
    let target: Item | undefined;
    if (dir === "up" && header.length > 0) {
      target = header.find((i) => inViewport(i.rect) && itemVisibleInClips(i)) ?? header[0];
    } else {
      const pool = content.length > 0 ? content : items;
      const visible = pool.filter((i) => inViewport(i.rect) && itemVisibleInClips(i));
      const candidates = visible.length > 0 ? visible : pool;
      const isText = (i: Item) => i.el.tagName === "INPUT" || i.el.tagName === "TEXTAREA";
      target = candidates.find((i) => !isText(i)) ?? candidates[0];
    }
    if (!target) return;
    target.el.focus({ preventScroll: true });
    scrollIntoViewInstant(target.el);
    return;
  }

  let target: Item | null = null;
  const vertical = dir === "down" || dir === "up";
  if (current.kind === "header") {
    const same = items.filter((i) => i.kind === "header");
    target = pickBest(current, same, dir);
    if (!target && vertical) target = pickBest(current, same, dir, true);
    if (!target && dir === "down") {
      const content = items.filter((i) => i.kind === "content");
      target = pickBest(current, content, dir) ?? pickBest(current, content, dir, true);
    }
  } else if (current.kind === "floating") {
    const chrome = items.filter((i) => i.kind !== "content");
    target = pickBest(current, chrome, dir);
    if (!target && vertical) target = pickBest(current, chrome, dir, true);
    if (!target) {
      const content = items.filter((i) => i.kind === "content");
      target = pickBest(current, content, dir) ?? (vertical ? pickBest(current, content, dir, true) : null);
    }
  } else {
    const content = items.filter((i) => i.kind === "content");
    target = pickBest(current, content, dir);
    if (!target && vertical) target = pickBest(current, content, dir, true);
    if (!target) {
      const chrome = items.filter((i) => i.kind !== "content" && fixedFallbackAllowed(current, i, dir));
      target = pickBest(current, chrome, dir) ?? (vertical ? pickBest(current, chrome, dir, true) : null);
    }
  }

  if (!target) return;
  target.el.focus({ preventScroll: true });
  scrollIntoViewInstant(target.el);
}

export function TvMode() {
  const pathname = usePathname();

  useEffect(() => {
    if (!isTvAppUserAgent()) return;
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const map: Record<string, Dir> = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
      };
      const dir = map[e.key];
      if (!dir) return;
      e.preventDefault();
      move(dir);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pathname]);

  return null;
}
