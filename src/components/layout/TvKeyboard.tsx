"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { isTvAppUserAgent } from "@/lib/tvApp";
import { cn } from "@/lib/utils";

type Mode = "abc" | "num";
type LetterCase = "lower" | "upper";
type KeyAction = "space" | "backspace" | "clear" | "close" | "mode" | "case";
type KeyDef = { label: string; value?: string; action?: KeyAction; wide?: boolean; hint?: string };

const TEXT_TYPES = new Set(["text", "search", "email", "password", "tel", "url", "number"]);

function chars(list: string): KeyDef[] {
  return Array.from(list).map((ch) => ({ label: ch, value: ch }));
}

function letterKeys(list: string, letterCase: LetterCase): KeyDef[] {
  return chars(letterCase === "upper" ? list.toUpperCase() : list.toLowerCase());
}

function abcRows(letterCase: LetterCase): KeyDef[][] {
  const toggle = letterCase === "lower" ? "Aa" : "aA";
  return [
    letterKeys("qwertyuiop", letterCase),
    letterKeys("asdfghjklç", letterCase),
    letterKeys("zxcvbnmáéí", letterCase),
    [...letterKeys("óúãõâêôà", letterCase), { label: "⌫", action: "backspace", hint: "Apagar" }],
    [
      { label: "123", action: "mode", value: "num" },
      { label: toggle, action: "case", hint: "Alternar maiúsculas e minúsculas" },
      { label: "Espaço", action: "space", wide: true },
      { label: "Limpar", action: "clear" },
      { label: "Fechar", action: "close" },
    ],
  ];
}

const NUM_ROWS: KeyDef[][] = [
  chars("1234567890"),
  chars("-_.:;!?@#,"),
  chars("()[]{}/\\&*"),
  chars("+=%$\"'~^`"),
  [
    { label: "ABC", action: "mode", value: "abc" },
    { label: "Aa", action: "case", hint: "Alternar maiúsculas e minúsculas" },
    { label: "Espaço", action: "space", wide: true },
    { label: "Limpar", action: "clear" },
    { label: "Fechar", action: "close" },
  ],
];

function rowsFor(mode: Mode, letterCase: LetterCase): KeyDef[][] {
  return mode === "num" ? NUM_ROWS : abcRows(letterCase);
}

const hardened = new WeakSet<Element>();

function isTextControl(el: Element | null): el is HTMLInputElement | HTMLTextAreaElement {
  if (el instanceof HTMLTextAreaElement) return !el.disabled && (!el.readOnly || hardened.has(el));
  if (el instanceof HTMLInputElement) {
    if (el.disabled) return false;
    if (el.readOnly && !hardened.has(el)) return false;
    return TEXT_TYPES.has((el.type || "text").toLowerCase());
  }
  return false;
}

function harden(el: Element) {
  if (!isTextControl(el) || hardened.has(el)) return;
  hardened.add(el);
  el.readOnly = true;
  el.setAttribute("inputmode", "none");
}

function previewFor(el: HTMLInputElement | HTMLTextAreaElement, value: string): string {
  if (el instanceof HTMLInputElement && el.type === "password") return "•".repeat(Array.from(value).length);
  return value;
}

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export function TvKeyboard() {
  const pathname = usePathname();
  const tv = typeof navigator !== "undefined" && isTvAppUserAgent();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("abc");
  const [letterCase, setLetterCase] = useState<LetterCase>("lower");
  const [sel, setSel] = useState({ r: 0, c: 0 });
  const [preview, setPreview] = useState("");
  const [placeholder, setPlaceholder] = useState("Digite aqui");

  const openRef = useRef(false);
  const modeRef = useRef<Mode>("abc");
  const letterCaseRef = useRef<LetterCase>("lower");
  const selRef = useRef({ r: 0, c: 0 });
  const targetRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  const closeKeyboard = useCallback((blurTarget: boolean) => {
    openRef.current = false;
    setOpen(false);
    const el = targetRef.current;
    targetRef.current = null;
    if (blurTarget && el && document.activeElement === el) el.blur();
  }, []);

  const openFor = useCallback((el: HTMLInputElement | HTMLTextAreaElement) => {
    if (openRef.current && targetRef.current === el) return;
    harden(el);
    targetRef.current = el;
    const numeric = el instanceof HTMLInputElement && (el.type === "number" || el.inputMode === "numeric");
    const nextMode: Mode = numeric ? "num" : "abc";
    modeRef.current = nextMode;
    setMode(nextMode);
    letterCaseRef.current = "lower";
    setLetterCase("lower");
    selRef.current = { r: 0, c: 0 };
    setSel({ r: 0, c: 0 });
    setPreview(previewFor(el, el.value));
    setPlaceholder(el.getAttribute("placeholder") || "Digite aqui");
    openRef.current = true;
    setOpen(true);
  }, []);

  const applyKey = useCallback((key: KeyDef) => {
    if (key.action === "close") {
      closeKeyboard(false);
      return;
    }
    if (key.action === "mode") {
      const next: Mode = key.value === "num" ? "num" : "abc";
      modeRef.current = next;
      setMode(next);
      selRef.current = { r: 0, c: 0 };
      setSel({ r: 0, c: 0 });
      return;
    }
    if (key.action === "case") {
      const next: LetterCase = letterCaseRef.current === "lower" ? "upper" : "lower";
      letterCaseRef.current = next;
      setLetterCase(next);
      return;
    }
    const target = targetRef.current;
    if (!target || !document.contains(target)) {
      closeKeyboard(false);
      return;
    }
    const current = target.value;
    let nextValue = current;
    if (key.action === "space") nextValue = current + " ";
    else if (key.action === "backspace") nextValue = Array.from(current).slice(0, -1).join("");
    else if (key.action === "clear") nextValue = "";
    else if (key.value) nextValue = current + key.value;
    if (nextValue === current) return;
    if (target.maxLength > 0 && nextValue.length > target.maxLength) return;
    setNativeValue(target, nextValue);
    setPreview(previewFor(target, nextValue));
  }, [closeKeyboard]);

  const moveSelection = useCallback((dir: "up" | "down" | "left" | "right") => {
    const rows = rowsFor(modeRef.current, letterCaseRef.current);
    const prev = selRef.current;
    const row = rows[Math.min(prev.r, rows.length - 1)] || rows[0];
    const col = Math.min(prev.c, row.length - 1);
    let next = prev;
    if (dir === "left") next = { r: prev.r, c: (col - 1 + row.length) % row.length };
    else if (dir === "right") next = { r: prev.r, c: (col + 1) % row.length };
    else {
      const nr = dir === "up" ? (prev.r - 1 + rows.length) % rows.length : (prev.r + 1) % rows.length;
      next = { r: nr, c: Math.min(prev.c, rows[nr].length - 1) };
    }
    selRef.current = next;
    setSel(next);
  }, []);

  const pressSelected = useCallback(() => {
    const rows = rowsFor(modeRef.current, letterCaseRef.current);
    const key = rows[selRef.current.r]?.[selRef.current.c];
    if (key) applyKey(key);
  }, [applyKey]);

  useEffect(() => {
    if (tv) return;
    openRef.current = false;
    targetRef.current = null;
    setOpen(false);
  }, [tv, pathname]);

  useEffect(() => {
    if (!tv) return;
    const scan = (root: Document | Element) => {
      if (root instanceof Element && root.matches("input, textarea")) harden(root);
      root.querySelectorAll?.("input, textarea").forEach(harden);
    };
    const onFocusIn = (e: FocusEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      if (isTextControl(el)) openFor(el);
    };
    const onClick = (e: MouseEvent) => {
      if (openRef.current) return;
      const el = e.target instanceof Element ? e.target : null;
      if (isTextControl(el)) openFor(el);
    };
    const onFocusOut = () => {
      window.setTimeout(() => {
        if (!openRef.current) return;
        const target = targetRef.current;
        const active = document.activeElement;
        if (target && active === target) return;
        if (overlayRef.current && active instanceof Node && overlayRef.current.contains(active)) return;
        closeKeyboard(false);
      }, 0);
    };
    scan(document);
    const openInitial = () => {
      const active = document.activeElement instanceof Element ? document.activeElement : null;
      if (isTextControl(active)) openFor(active);
    };
    openInitial();
    const initialRaf = requestAnimationFrame(openInitial);
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of Array.from(mutation.addedNodes)) {
          if (node instanceof Element) scan(node);
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    document.addEventListener("click", onClick, true);
    return () => {
      cancelAnimationFrame(initialRaf);
      observer.disconnect();
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("click", onClick, true);
    };
  }, [tv, openFor, closeKeyboard]);

  useEffect(() => {
    if (!tv) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const isOk = e.key === "Enter" || e.key === " " || e.keyCode === 13 || e.keyCode === 23;
      if (!openRef.current) {
        const active = document.activeElement instanceof Element ? document.activeElement : null;
        if (isOk && isTextControl(active)) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          openFor(active);
        }
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        moveSelection(e.key === "ArrowLeft" ? "left" : e.key === "ArrowRight" ? "right" : e.key === "ArrowUp" ? "up" : "down");
        return;
      }
      if (isOk) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        pressSelected();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        closeKeyboard(false);
        return;
      }
      if (e.key === "Backspace") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        applyKey({ label: "⌫", action: "backspace" });
        return;
      }
      if (e.key.length === 1) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        applyKey({ label: e.key, value: e.key });
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [tv, openFor, closeKeyboard, moveSelection, pressSelected, applyKey]);

  useEffect(() => {
    if (!tv) return;
    const win = window as unknown as { __nyxOnBack?: () => boolean };
    win.__nyxOnBack = () => {
      if (openRef.current) {
        closeKeyboard(false);
        return true;
      }
      const dialog = document.querySelector('[role="dialog"][aria-label="Pesquisa"]');
      if (dialog) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        return true;
      }
      const support = document.querySelector('[role="dialog"][aria-label="Suporte NyxPlayer"]');
      if (support) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        return true;
      }
      return false;
    };
    return () => {
      if (win.__nyxOnBack) delete win.__nyxOnBack;
    };
  }, [tv, closeKeyboard]);

  if (!tv || !open) return null;

  const rows = rowsFor(mode, letterCase);
  const refocus = () => {
    const target = targetRef.current;
    if (target && document.contains(target) && document.activeElement !== target) {
      target.focus({ preventScroll: true });
    }
  };

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-label="Teclado do aplicativo"
      className="fixed inset-x-0 bottom-0 z-[95] flex justify-center px-3 pb-3 sm:px-5 sm:pb-5"
    >
      <div className="w-full max-w-[760px] rounded-[14px] border border-line-strong bg-bg-card p-3 shadow-2xl sm:p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-2">
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-text-dim">{placeholder}</p>
            <p className={cn("truncate text-sm", preview ? "text-text" : "text-text-dim")}>
              {preview || "Digite usando o controle"}
            </p>
          </div>
          <p className="hidden shrink-0 text-right text-[11px] leading-tight text-text-muted sm:block">
            Setas: mover
            <br />
            OK: digitar
          </p>
        </div>
        <div className="space-y-1.5">
          {rows.map((row, r) => (
            <div key={r} className="flex gap-1.5">
              {row.map((key, c) => {
                const selected = sel.r === r && sel.c === c;
                return (
                  <button
                    key={`${r}-${c}-${key.label}`}
                    type="button"
                    tabIndex={-1}
                    aria-label={key.hint || key.label}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      applyKey(key);
                      refocus();
                    }}
                    className={cn(
                      "h-11 min-w-0 flex-1 rounded-lg border text-sm font-semibold transition-colors duration-75",
                      key.wide && "flex-[1.8]",
                      selected
                        ? "border-brand bg-brand text-brand-contrast"
                        : "border-line bg-bg-hover text-text hover:border-line-strong"
                    )}
                  >
                    {key.label}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
