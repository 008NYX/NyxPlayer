"use client";
import { useEffect, useRef, useState } from "react";
import { Search, X, Loader2, Radio, Trophy, Film } from "lucide-react";
import { useRouter } from "next/navigation";
import { Channel, SportEvent } from "@/types";
import { imgUrl } from "@/lib/utils";
import { usePlayerSettings } from "@/hooks/usePlayerSettings";
import { useProfile } from "@/components/profile/ProfileProvider";
import { isAdultText, isAdultChannel } from "@/lib/adult";

interface TitleHit { id: string; media_type: 'filme' | 'serie'; title: string; poster_path?: string | null; year?: string; vote_average?: number; adult?: boolean; }
interface Props { open: boolean; onClose: () => void; }

export function SearchDialog({ open, onClose }: Props) {
  const { settings } = usePlayerSettings();
  const { active } = useProfile();
  const isKids = active?.kind === 'kids';
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [titles, setTitles] = useState<TitleHit[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [events, setEvents] = useState<SportEvent[]>([]);
  const [touched, setTouched] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    document.body.style.overflow = 'hidden';
    return () => {
      clearTimeout(t);
      document.body.style.overflow = '';
      const el = restoreRef.current;
      restoreRef.current = null;
      if (el && el.isConnected) el.focus({ preventScroll: true });
    };
  }, [open]);
  useEffect(() => { const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey); }, [onClose]);

  useEffect(() => {
    if (!open) return;
    if (timer.current) clearTimeout(timer.current);
    if (!q.trim()) { setChannels([]); setEvents([]); setTitles([]); setTouched(false); setErr(null); return; }
    setLoading(true); setErr(null);
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/superflix/search?q=${encodeURIComponent(q.trim())}&limit=15`);
        const json = await res.json();
        if (!json.ok) throw new Error(json.error || 'Falha na busca');
        const hide = !!settings.hideAdult || isKids;
        const t = ((json.data?.titles || []) as TitleHit[]).filter((x) => !hide || (!x.adult && !isAdultText(x.title)));
        const c = isKids ? [] : ((json.data?.channels || []) as Channel[]).filter((x) => !hide || !isAdultChannel(x));
        setTitles(t);
        setChannels(c);
        setEvents(isKids ? [] : (json.data?.events || []));
        setTouched(true);
      } catch (e: unknown) {
        setErr(e instanceof Error ? e.message : 'Erro na busca'); setChannels([]); setEvents([]); setTitles([]);
      } finally { setLoading(false); }
    }, 350);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [q, open, settings.hideAdult, isKids]);

  const go = (href: string) => { onClose(); setQ(''); router.push(href); };
  const total = channels.length + events.length + titles.length;
  const chips: [string, string][] = isKids
    ? [['Filmes', '/filmes'], ['Séries', '/series'], ['Animes', '/animes']]
    : [['Filmes', '/filmes'], ['Séries', '/series'], ['Animes', '/animes'], ['Canais', '/canais']];

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Pesquisa">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative mx-auto mt-[6vh] w-[min(760px,92vw)] rounded-[14px] border border-line bg-bg-card shadow-2xl overflow-hidden animate-popIn">
        <div className="flex items-center gap-3 px-4 md:px-5 py-4 border-b border-line">
          <Search size={20} className="text-text-muted shrink-0" />
          <input ref={inputRef} value={q} onChange={e => setQ(e.target.value)} placeholder={isKids ? "Buscar filmes e séries para crianças..." : "Buscar filmes, séries, canais, eventos..."} className="flex-1 bg-transparent outline-none text-base text-text placeholder:text-text-muted/70" />
          {loading && <Loader2 size={18} className="animate-spin text-brand-light" />}
          {q && <button onClick={() => setQ('')} className="p-1 text-text-muted hover:text-text"><X size={18}/></button>}
          <button onClick={onClose} className="ml-1 text-xs text-text-muted border border-line rounded px-2 py-1 hidden sm:inline">ESC</button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3 md:p-4">
          {!q.trim() && (
            <div className="py-10 text-center text-text-muted">
              <Search size={28} className="mx-auto mb-3 opacity-40" />
              <p className="text-sm">
                {isKids
                  ? 'Pesquise por títulos infantis com classificação até 12 anos.'
                  : 'Pesquise por filmes, séries, canais ou eventos esportivos.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {chips.map(([l,h]) => (
                  <button key={h} onClick={() => go(h)} className="chip">{l}</button>
                ))}
              </div>
            </div>
          )}
          {err && <div className="py-10 text-center text-brand-light text-sm">{err}</div>}
          {q.trim() && touched && !loading && total === 0 && !err && (
            <div className="py-10 text-center text-text-muted">
              <p className="text-text font-medium">Nenhum resultado para &quot;{q}&quot;</p>
              <p className="text-sm mt-2">{isKids ? 'Tente outro termo ou explore uma das categorias.' : 'Tente outro termo ou explore as categorias.'}</p>
            </div>
          )}

          {titles.length > 0 && (
            <div className="mb-4">
              <p className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-text-muted flex items-center gap-2"><Film size={13}/> Filmes &amp; séries</p>
              <div className="space-y-1">
                {titles.map(t => {
                  const href = t.media_type === 'filme' ? `/filmes/${encodeURIComponent(t.id)}` : `/series/${encodeURIComponent(t.id)}`;
                  const poster = imgUrl(t.poster_path || undefined, 'w342');
                  return (
                    <button key={`${t.media_type}-${t.id}`} onClick={() => go(href)} className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-bg-hover transition text-left group">
                      <div className="w-10 h-14 rounded-md bg-surface-2 border border-line overflow-hidden shrink-0">
                        {poster ? <img src={poster} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-text-muted"><Film size={16}/></div>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-text truncate group-hover:text-brand-light transition-colors">{t.title}</p>
                        <p className="text-xs text-text-muted truncate">{t.media_type === 'filme' ? 'Filme' : 'Série'}{t.year ? ` · ${t.year}` : ''}</p>
                      </div>
                      {t.vote_average ? <span className="text-[11px] text-amber-300/90 shrink-0">★ {t.vote_average.toFixed(1)}</span> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!isKids && channels.length > 0 && (
            <div className="mb-4">
              <p className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-text-muted flex items-center gap-2"><Radio size={13}/> Canais</p>
              <div className="space-y-1">
                {channels.map(c => (
                  <button key={c.id} onClick={() => go(`/canais?canal=${encodeURIComponent(c.id)}`)} className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-bg-hover transition text-left group">
                    <div className="w-11 h-11 rounded-md bg-surface-2 border border-line flex items-center justify-center overflow-hidden shrink-0">
                      {c.logo_url ? <img src={c.logo_url} alt="" className="max-w-[80%] max-h-[80%] object-contain" /> : <Radio size={18} className="text-text-muted"/>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-text truncate group-hover:text-brand-light transition-colors">{c.name}</p>
                      <p className="text-xs text-text-muted truncate">{c.category || 'Canal ao vivo'}</p>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-text-muted">Ao vivo</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isKids && events.length > 0 && (
            <div>
              <p className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-text-muted flex items-center gap-2"><Trophy size={13}/> Eventos</p>
              <div className="space-y-1">
                {events.map((ev, index) => (
                  <button key={ev.id || index} onClick={() => ev.id && go(`/eventos?event=${encodeURIComponent(ev.id)}`)} className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-bg-hover transition text-left group">
                    <div className="w-11 h-11 rounded-md bg-surface-2 border border-line flex items-center justify-center overflow-hidden shrink-0">
                      {(ev.event_logo || ev.competition_logo) ? <img src={ev.event_logo || ev.competition_logo} alt="" className="max-w-[80%] max-h-[80%] object-contain" /> : <Trophy size={18} className="text-text-muted"/>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-text truncate group-hover:text-brand-light transition-colors">{ev.name}</p>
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
