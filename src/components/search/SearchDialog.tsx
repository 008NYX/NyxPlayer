"use client";
import { useEffect, useRef, useState } from "react";
import { Search, X, Loader2, Radio, Trophy } from "lucide-react";
import { useRouter } from "next/navigation";
import { Channel, SportEvent } from "@/types";

interface Props { open: boolean; onClose: () => void; }

export function SearchDialog({ open, onClose }: Props) {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [events, setEvents] = useState<SportEvent[]>([]);
  const [touched, setTouched] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { if (open) { setTimeout(() => inputRef.current?.focus(), 60); document.body.style.overflow='hidden'; } else { document.body.style.overflow=''; } return () => { document.body.style.overflow=''; }; }, [open]);
  useEffect(() => { const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey); }, [onClose]);

  useEffect(() => {
    if (!open) return;
    if (timer.current) clearTimeout(timer.current);
    if (!q.trim()) { setChannels([]); setEvents([]); setTouched(false); setErr(null); return; }
    setLoading(true); setErr(null);
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/superflix/search?q=${encodeURIComponent(q.trim())}&limit=15`);
        const json = await res.json();
        if (!json.ok) throw new Error(json.error || 'Falha na busca');
        setChannels(json.data?.channels || []);
        setEvents(json.data?.events || []);
        setTouched(true);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Erro na busca';
        setErr(msg); setChannels([]); setEvents([]);
      }
      finally { setLoading(false); }
    }, 350);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [q, open]);

  const go = (href: string) => { onClose(); setQ(''); router.push(href); };
  const total = channels.length + events.length;

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Pesquisa">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative mx-auto mt-[6vh] w-[min(760px,92vw)] rounded-2xl border border-white/10 bg-[#12141a] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 md:px-5 py-4 border-b border-white/5">
          <Search size={20} className="text-text-muted shrink-0" />
          <input ref={inputRef} value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar canais, eventos, times..." className="flex-1 bg-transparent outline-none text-base text-white placeholder:text-text-muted/70" />
          {loading && <Loader2 size={18} className="animate-spin text-brand-light" />}
          {q && <button onClick={() => setQ('')} className="p-1 text-text-muted hover:text-white"><X size={18}/></button>}
          <button onClick={onClose} className="ml-1 text-xs text-text-muted border border-white/10 rounded px-2 py-1 hidden sm:inline">ESC</button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3 md:p-4">
          {!q.trim() && (
            <div className="py-10 text-center text-text-muted">
              <Search size={28} className="mx-auto mb-3 opacity-40" />
              <p className="text-sm">Pesquise por canais ou eventos esportivos.</p>
              <p className="text-xs mt-2 text-text-muted/70">Dica: para filmes e séries, navegue pelas categorias ou use os filtros por gênero.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {[['Filmes','/filmes'],['Séries','/series'],['Animes','/animes'],['Canais','/canais']].map(([l,h]) => (
                  <button key={h} onClick={() => go(h)} className="chip">{l}</button>
                ))}
              </div>
            </div>
          )}
          {err && <div className="py-10 text-center text-rose-300 text-sm">{err}</div>}
          {q.trim() && touched && !loading && total === 0 && !err && (
            <div className="py-10 text-center text-text-muted">
              <p className="text-white font-medium">Nenhum resultado para &quot;{q}&quot;</p>
              <p className="text-sm mt-2">Tente outro termo ou explore as categorias.</p>
            </div>
          )}

          {channels.length > 0 && (
            <div className="mb-4">
              <p className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-text-muted flex items-center gap-2"><Radio size={13}/> Canais</p>
              <div className="space-y-1">
                {channels.map(c => (
                  <button key={c.id} onClick={() => go(`/canais/${encodeURIComponent(c.id)}`)} className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-white/5 transition text-left group">
                    <div className="w-11 h-11 rounded-md bg-white/5 border border-white/5 flex items-center justify-center overflow-hidden shrink-0">
                      {c.logo_url ? <img src={c.logo_url} alt="" className="max-w-[80%] max-h-[80%] object-contain" /> : <Radio size={18} className="text-text-muted"/>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-white truncate group-hover:text-brand-light transition-colors">{c.name}</p>
                      <p className="text-xs text-text-muted truncate">{c.category || 'Canal ao vivo'}</p>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-text-muted">Ao vivo</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {events.length > 0 && (
            <div>
              <p className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-text-muted flex items-center gap-2"><Trophy size={13}/> Eventos</p>
              <div className="space-y-1">
                {events.map(ev => (
                  <button key={ev.id || String(Math.random())} onClick={() => ev.id && go(`/eventos/${encodeURIComponent(ev.id)}`)} className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-white/5 transition text-left group">
                    <div className="w-11 h-11 rounded-md bg-white/5 border border-white/5 flex items-center justify-center overflow-hidden shrink-0">
                      {(ev.event_logo || ev.competition_logo) ? <img src={ev.event_logo || ev.competition_logo} alt="" className="max-w-[80%] max-h-[80%] object-contain" /> : <Trophy size={18} className="text-text-muted"/>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-white truncate group-hover:text-brand-light transition-colors">{ev.name}</p>
                      <p className="text-xs text-text-muted truncate">{[ev.competition, ev.sport, ev.status].filter(Boolean).join(' · ') || 'Evento esportivo'}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
