"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { LifeBuoy, X, Send, Loader2, RefreshCw } from "lucide-react";
import { whatsappLink } from "@/config/site";

type ChatMsg = { role: "user" | "assistant"; content: string };

const GREETING: ChatMsg = {
  role: "assistant",
  content:
    "Olá! Sou o assistente do NyxPlayer. Posso ajudar com dúvidas sobre o site, aplicativos, perfis, planos, dublagem em português e problemas de reprodução. Não tenho acesso à sua conta e não faço alterações.",
};

const SUGGESTIONS = [
  "Como colocar dublagem em português?",
  "Como criar um perfil kids?",
  "Meu player não carrega",
  "Como assinar um plano?",
];

export function SupportWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([GREETING]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("nyx-support:open", onOpen);
    return () => window.removeEventListener("nyx-support:open", onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    restoreRef.current = current && current !== document.body ? current : triggerRef.current;
    const t = setTimeout(() => inputRef.current?.focus(), 80);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      const el = restoreRef.current;
      restoreRef.current = null;
      if (el && el.isConnected) el.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading, error, open]);

  async function request(history: ChatMsg[]) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      const json = await res.json().catch(() => null);
      if (res.status === 429) {
        setError("Muitas perguntas em pouco tempo. Aguarde alguns segundos e tente novamente.");
        return;
      }
      if (!res.ok || !json?.ok || typeof json?.data?.reply !== "string") {
        setError("Não consegui responder agora. Tente novamente ou fale com o suporte no WhatsApp.");
        return;
      }
      setMessages((prev) => [...prev, { role: "assistant", content: json.data.reply as string }]);
    } catch {
      setError("Falha de conexão. Verifique sua internet e tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  function send(text?: string) {
    const clean = (text ?? input).trim().slice(0, 600);
    if (!clean || loading) return;
    const next: ChatMsg[] = [...messages, { role: "user", content: clean }];
    setMessages(next);
    setInput("");
    void request(next.slice(-8));
  }

  function retry() {
    if (loading) return;
    const last = messages[messages.length - 1];
    if (!last || last.role !== "user") return;
    void request(messages.slice(-8));
  }

  function resetChat() {
    if (loading) return;
    setMessages([GREETING]);
    setError(null);
    setInput("");
  }

  if (pathname?.startsWith("/admin")) return null;

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-label="Suporte NyxPlayer"
          className="fixed bottom-24 right-4 z-[76] flex h-[min(560px,calc(100dvh-8rem))] w-[calc(100vw-2rem)] max-w-[370px] flex-col overflow-hidden rounded-[14px] border border-line bg-bg-card shadow-2xl sm:right-6"
        >
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand/15 text-brand-light">
                <LifeBuoy size={17} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-text">Suporte NyxPlayer</p>
                <p className="truncate text-[11px] text-text-dim">Assistente virtual · não altera sua conta</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={resetChat}
                disabled={loading}
                className="grid h-8 w-8 place-items-center rounded-lg text-text-muted transition-colors hover:bg-bg-hover hover:text-text disabled:opacity-50"
                aria-label="Nova conversa"
                title="Nova conversa"
              >
                <RefreshCw size={15} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-text-muted transition-colors hover:bg-bg-hover hover:text-text"
                aria-label="Fechar suporte"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-3.5 py-4">
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] whitespace-pre-wrap rounded-[12px] rounded-br-sm border border-brand/30 bg-brand/15 px-3 py-2 text-[13px] leading-relaxed text-text"
                      : "max-w-[90%] whitespace-pre-wrap rounded-[12px] rounded-bl-sm border border-line bg-bg-hover px-3 py-2 text-[13px] leading-relaxed text-text"
                  }
                >
                  {m.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-[12px] border border-line bg-bg-hover px-3 py-2 text-[13px] text-text-muted">
                  <Loader2 size={14} className="animate-spin" /> Pensando…
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-[12px] border border-amber-300/25 bg-amber-400/[0.08] p-3 text-[12.5px] leading-relaxed text-text">
                <p>{error}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={retry} disabled={loading} className="btn-ghost !h-8 !px-3 !text-xs">
                    Tentar novamente
                  </button>
                  <a
                    href={whatsappLink("Olá! Preciso de ajuda com o NyxPlayer.")}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="btn-ghost !h-8 !px-3 !text-xs"
                  >
                    WhatsApp
                  </a>
                </div>
              </div>
            )}

            {messages.length === 1 && !loading && !error && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" onClick={() => send(s)} className="chip !text-left !text-[11.5px]">
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="border-t border-line p-3">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={600}
                placeholder="Digite sua dúvida sobre o NyxPlayer…"
                className="input h-10 flex-1 !py-2 text-[13px]"
                aria-label="Mensagem para o suporte"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="btn-primary !h-10 !w-10 shrink-0 !p-0"
                aria-label="Enviar mensagem"
              >
                <Send size={16} />
              </button>
            </div>
            <p className="mt-2 text-[10.5px] leading-snug text-text-dim">
              Respostas geradas por IA. Só responde dúvidas do NyxPlayer e não altera nada na sua conta.
            </p>
          </form>
        </section>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Fechar suporte" : "Abrir suporte"}
        aria-expanded={open}
        className="fixed bottom-5 right-4 z-[76] inline-flex h-12 items-center gap-2 rounded-full border border-line bg-bg-card px-4 text-sm font-semibold text-text shadow-lg transition-colors hover:bg-bg-hover sm:right-6"
      >
        {open ? <X size={18} className="text-brand-light" /> : <LifeBuoy size={18} className="text-brand-light" />}
        <span>{open ? "Fechar" : "Suporte"}</span>
      </button>
    </>
  );
}
