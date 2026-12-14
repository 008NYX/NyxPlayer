"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { MediaCard } from "@/components/media/MediaCard";
import { CardSkeleton } from "@/components/media/Skeletons";
import { Genre, MediaKind, TmdbDetails } from "@/types";
import { Search, SlidersHorizontal, ChevronDown, X } from "lucide-react";
import { usePlayerSettings } from "@/hooks/usePlayerSettings";
import { isAdultText } from "@/lib/adult";

const PAGE = 24;

export function CatalogPage({ kind, title, subtitle }: { kind: MediaKind; title: string; subtitle: string }) {
  const { settings } = usePlayerSettings();
  const [genres, setGenres] = useState<Genre[]>([]);
  const [genre, setGenre] = useState<string>("");
  const [ids, setIds] = useState<string[]>([]);
  const [loadingIds, setLoadingIds] = useState(true);
  const [details, setDetails] = useState<Record<string, TmdbDetails | 'loading' | 'err'>>({});
  const [visible, setVisible] = useState(PAGE);
  const [q, setQ] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [dubbed, setDubbed] = useState<Set<string>>(new Set());
  const [onlyDubbed, setOnlyDubbed] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [year, setYear] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  // Titulos com dublagem em portugues, marcados na curadoria do site.
  useEffect(() => {
    fetch('/api/curadoria')
      .then((r) => r.json())
      .then((j) => {
        if (!j?.ok || !Array.isArray(j.data?.dubbed)) return;
        setDubbed(new Set(j.data.dubbed.map((d: { kind: string; id: string }) => `${d.kind}:${d.id}`)));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch(`/api/superflix/genres?category=${kind}`).then(r => r.json()).then(j => { if (j.ok) setGenres(j.data || []); }).catch(() => {});
  }, [kind]);

  useEffect(() => {
    setLoadingIds(true); setErr(null); setVisible(PAGE); setDetails({});
    const url = `/api/superflix/catalog?category=${kind}${genre ? `&genero=${encodeURIComponent(genre)}` : ''}`;
    fetch(url).then(r => r.json()).then(j => {
      if (!j.ok) throw new Error(j.error);
      const list = (Array.isArray(j.data) ? j.data : []).map((x: unknown) => String(x));
      const seen = new Set<string>(); const uniq: string[] = [];
      for (const id of list) { if (id && !seen.has(id)) { seen.add(id); uniq.push(id); } }
      setIds(uniq);
    }).catch(e => { setErr(e.message || 'Erro ao carregar catálogo'); setIds([]); })
      .finally(() => setLoadingIds(false));
  }, [kind, genre]);

  const years = useMemo(() => {
    const set = new Set<string>();
    Object.values(details).forEach((d) => {
      if (d && typeof d === 'object') {
        const y = (d.release_date || d.first_air_date || '').slice(0, 4);
        if (y) set.add(y);
      }
    });
    return [...set].sort((a, b) => Number(b) - Number(a)).slice(0, 40);
  }, [details]);

  const filtered = useMemo(() => {
    const hideAdult = !!settings.hideAdult;
    const s = q.trim().toLowerCase();
    return ids.filter((id) => {
      if (onlyDubbed && !dubbed.has(`${kind}:${id}`)) return false;
      const d = details[id];
      const det = d && typeof d === 'object' ? d : null;
      if (hideAdult) {
        if (det && ((det as any).adult || isAdultText(det.title || det.name || ''))) return false;
      }
      if (det) {
        if (minRating > 0 && (det.vote_average || 0) < minRating) return false;
        if (year && (det.release_date || det.first_air_date || '').slice(0, 4) !== year) return false;
      } else if (minRating > 0 || year) {
        return false; // ainda sem dados: espera o detalhe chegar
      }
      if (!s) return true;
      if (det) return (det.title || det.name || '').toLowerCase().includes(s) || id.includes(s);
      return id.includes(s);
    });
  }, [ids, q, details, settings.hideAdult, onlyDubbed, dubbed, minRating, year, kind]);

  const slice = filtered.slice(0, visible);

  useEffect(() => {
    if (abortRef.current) abortRef.current.abort();
    const ctrl = new AbortController(); abortRef.current = ctrl;
    const missing = slice.filter(id => !details[id]);
    if (missing.length === 0) return;
    setDetails(prev => { const n = { ...prev }; missing.forEach(id => { if (!n[id]) n[id] = 'loading'; }); return n; });
    let i = 0;
    const run = async () => {
      const batch = missing.slice(i, i + 6);
      if (batch.length === 0 || ctrl.signal.aborted) return;
      await Promise.all(batch.map(async (id) => {
        try {
          const r = await fetch(`/api/tmdb/details?kind=${kind}&id=${encodeURIComponent(id)}`, { signal: ctrl.signal, cache: 'no-store' });
          const j = await r.json();
          setDetails(prev => ({ ...prev, [id]: j.ok && j.data ? j.data : 'err' }));
        } catch (e: unknown) {
          if (e instanceof Error && e.name === 'AbortError') return;
          setDetails(prev => ({ ...prev, [id]: 'err' }));
        }
      }));
      i += 6;
      if (i < missing.length && !ctrl.signal.aborted) { setTimeout(run, 250); }
    };
    run();
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slice.map(x=>x).join(','), kind]);

  return (
    <div className="container-app pt-28 pb-20">
      <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow mb-3 text-brand-light"><span className="h-px w-8 bg-brand-gradient" />Catálogo</p>
          <h1 className="font-display text-4xl font-extrabold tracking-[-0.035em] text-white md:text-5xl">{title}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-text-muted">{subtitle}</p>
        </div>
        <div className="flex w-full items-center gap-2 md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-dim" />
            <input value={q} onChange={e => { setQ(e.target.value); setVisible(PAGE); }} placeholder="Filtrar por nome…" className="h-11 w-full rounded-xl border border-white/[0.08] bg-white/[0.04] pl-10 pr-3 text-sm text-white placeholder:text-text-dim outline-none transition focus:border-brand/50 focus:bg-white/[0.06]" />
          </div>
        </div>
      </div>

      <div className="mb-8 rounded-[20px] border border-white/[0.07] bg-bg-card/50 p-3 backdrop-blur-xl md:p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 text-sm text-white">
            <SlidersHorizontal size={15} className="text-brand-light" />
            <span className="font-medium">Filtros</span>
            <span className="text-xs text-text-muted">({filtered.length} resultado{filtered.length !== 1 ? 's' : ''})</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {genre && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand/15 text-brand-light border border-brand/30 px-2.5 py-1 text-[11px]">
                Gênero: {genres.find(g => g.slug === genre)?.name || genre}
                <button onClick={() => { setGenre(''); setVisible(PAGE); }} className="hover:text-white" aria-label="Limpar gênero"><X size={12} /></button>
              </span>
            )}
            {q.trim() && (
              <button onClick={() => { setQ(''); setVisible(PAGE); }} className="text-xs text-text-muted hover:text-white underline underline-offset-2">Limpar busca</button>
            )}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
          <button
            onClick={() => { setOnlyDubbed((v) => !v); setVisible(PAGE); }}
            className={onlyDubbed ? 'chip chip-active' : 'chip'}
            title="Só títulos com áudio em português"
          >
            Só dublados
          </button>
          <select
            value={minRating}
            onChange={(e) => { setMinRating(Number(e.target.value)); setVisible(PAGE); }}
            className="h-9 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 text-xs text-white outline-none focus:border-brand/50"
            aria-label="Nota mínima"
          >
            <option value={0}>Qualquer nota</option>
            <option value={6}>Nota 6+</option>
            <option value={7}>Nota 7+</option>
            <option value={8}>Nota 8+</option>
          </select>
          <select
            value={year}
            onChange={(e) => { setYear(e.target.value); setVisible(PAGE); }}
            className="h-9 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 text-xs text-white outline-none focus:border-brand/50"
            aria-label="Ano"
          >
            <option value="">Qualquer ano</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <button onClick={() => { setGenre(''); setVisible(PAGE); }} className={genre === '' ? 'chip chip-active' : 'chip'}>Todos</button>
          {genres.map(g => (
            <button key={g.id} onClick={() => { setGenre(g.slug); setVisible(PAGE); }} className={genre === g.slug ? 'chip chip-active' : 'chip'} title={`${g.items_count ?? ''} títulos`}>
              {g.name}
            </button>
          ))}
        </div>
      </div>

      {err && (
        <div className="surface p-6 text-center text-rose-200 mb-6">
          <p className="font-medium">Não foi possível carregar o catálogo.</p>
          <p className="text-sm text-text-muted mt-1">{err}</p>
          <button onClick={() => setGenre(g => g)} className="btn btn-ghost mt-4" >Tentar novamente</button>
        </div>
      )}

      {loadingIds ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
          {Array.from({ length: 18 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <>
          <div className="mb-5 flex items-center justify-between gap-3">
            <p className="text-xs text-text-muted">{filtered.length} título{filtered.length !== 1 ? 's' : ''}{genre ? ` em "${genres.find(g=>g.slug===genre)?.name || genre}"` : ''}</p>
            <span className="hidden text-[11px] text-text-dim sm:inline">Ordenado por relevância</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
            {slice.map(id => {
              const d = details[id];
              const det = d && typeof d === 'object' ? d : null;
              const loading = d === 'loading' || !d;
              const fallbackTitle = kind === 'filme' ? `Filme ${id}` : kind === 'serie' ? `Série ${id}` : kind === 'anime' ? `Anime ${id}` : `Dorama ${id}`;
              return (
                <MediaCard
                  key={id}
                  id={id}
                  kind={kind}
                  dubbed={dubbed.has(`${kind}:${id}`)}
                  title={det ? (det.title || det.name || fallbackTitle) : (d === 'err' ? fallbackTitle : 'Carregando...')}
                  poster={det?.poster_path || det?.backdrop_path || undefined}
                  year={det ? (det.release_date || det.first_air_date || '').slice(0, 4) : undefined}
                  rating={det?.vote_average}
                  loading={loading}
                />
              );
            })}
          </div>
          {visible < filtered.length && (
            <div className="mt-10 flex justify-center">
              <button onClick={() => setVisible(v => v + PAGE)} className="btn btn-ghost px-6">
                Carregar mais <ChevronDown size={16} />
              </button>
            </div>
          )}
          {!loadingIds && filtered.length === 0 && !err && (
            <div className="py-20 text-center text-text-muted">
              <p className="text-white font-medium">Nenhum título encontrado</p>
              <p className="text-sm mt-2">Tente outro gênero ou limpe o filtro.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
