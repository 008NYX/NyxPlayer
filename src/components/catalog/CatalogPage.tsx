"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { MediaCard } from "@/components/media/MediaCard";
import { CardSkeleton } from "@/components/media/Skeletons";
import { Genre, MediaKind, TmdbDetails } from "@/types";
import { Search, SlidersHorizontal, ChevronDown, X } from "lucide-react";
import { usePlayerSettings } from "@/hooks/usePlayerSettings";
import { useProfile } from "@/components/profile/ProfileProvider";
import { isAdultText } from "@/lib/adult";
import { KIDS_GENRES } from "@/lib/kids";
import { KidsBlocked } from "@/components/profile/KidsBlocked";

const PAGE = 24;

export function CatalogPage({ kind, title, subtitle }: { kind: MediaKind; title: string; subtitle: string }) {
  const { settings } = usePlayerSettings();
  const { active, ready: profileReady } = useProfile();
  const isKids = active?.kind === "kids";
  const profileKey = profileReady ? (active?.id || "anon") : "";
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
  const [reloadKey, setReloadKey] = useState(0);
  const [kidsPage, setKidsPage] = useState(1);
  const [kidsTotalPages, setKidsTotalPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const activeGenres: Genre[] = useMemo(
    () => (isKids ? KIDS_GENRES[kind].map((g) => ({ id: g.id, name: g.name, slug: g.id })) : genres),
    [isKids, kind, genres]
  );

  // Ao trocar de aba ou de perfil, limpa filtros.
  useEffect(() => {
    setGenre("");
    setQ("");
    setMinRating(0);
    setYear("");
    setOnlyDubbed(false);
    setVisible(PAGE);
  }, [kind, profileKey]);

  // Titulos com dublagem em portugues, marcados na curadoria do site.
  useEffect(() => {
    if (!profileReady || isKids) { setDubbed(new Set()); return; }
    fetch('/api/curadoria')
      .then((r) => r.json())
      .then((j) => {
        if (!j?.ok || !Array.isArray(j.data?.dubbed)) return;
        setDubbed(new Set(j.data.dubbed.map((d: { kind: string; id: string }) => `${d.kind}:${d.id}`)));
      })
      .catch(() => {});
  }, [profileReady, profileKey, isKids]);

  useEffect(() => {
    if (!profileReady || isKids) { setGenres([]); return; }
    fetch(`/api/superflix/genres?kind=${kind}`).then(r => r.json()).then(j => { if (j.ok) setGenres(j.data || []); }).catch(() => {});
  }, [profileReady, profileKey, kind, isKids]);

  useEffect(() => {
    if (!profileReady) return;
    let alive = true;
    setLoadingIds(true); setErr(null); setVisible(PAGE);

    if (isKids && kind === 'dorama') {
      setDetails({}); setIds([]); setLoadingIds(false);
      return () => { alive = false; };
    }

    if (isKids) {
      setDetails({}); setIds([]); setKidsPage(1); setKidsTotalPages(1);
      const url = `/api/kids/catalog?kind=${kind}&page=1${genre ? `&genre=${encodeURIComponent(genre)}` : ''}`;
      fetch(url, { cache: 'no-store' })
        .then(r => r.json())
        .then(j => {
          if (!alive) return;
          if (!j?.ok) throw new Error(j?.error || 'Erro ao carregar o catálogo infantil');
          const map: Record<string, TmdbDetails> = {};
          const list: string[] = [];
          for (const d of (j.data || []) as TmdbDetails[]) {
            if (!d || !d.id) continue;
            const id = String(d.id);
            if (map[id]) continue;
            map[id] = d; list.push(id);
          }
          setDetails(map); setIds(list);
          setKidsPage(1);
          setKidsTotalPages(Number(j.totalPages) || 1);
        })
        .catch(e => { if (alive) { setErr(e instanceof Error ? e.message : 'Erro ao carregar o catálogo infantil'); setIds([]); setDetails({}); } })
        .finally(() => { if (alive) setLoadingIds(false); });
      return () => { alive = false; };
    }

    setDetails({});
    const url = `/api/superflix/catalog?category=${kind}${genre ? `&genero=${encodeURIComponent(genre)}` : ''}`;
    fetch(url).then(r => r.json()).then(j => {
      if (!alive) return;
      if (!j.ok) throw new Error(j.error);
      const list = (Array.isArray(j.data) ? j.data : []).map((x: unknown) => String(x));
      const seen = new Set<string>(); const uniq: string[] = [];
      for (const id of list) { if (id && !seen.has(id)) { seen.add(id); uniq.push(id); } }
      setIds(uniq);
    }).catch(e => { if (alive) { setErr(e instanceof Error ? e.message : 'Erro ao carregar catálogo'); setIds([]); } })
      .finally(() => { if (alive) setLoadingIds(false); });
    return () => { alive = false; };
  }, [profileReady, profileKey, kind, genre, reloadKey, isKids]);

  const kidsLoadMore = async () => {
    if (loadingMore) return;
    const next = kidsPage + 1;
    setLoadingMore(true);
    try {
      const url = `/api/kids/catalog?kind=${kind}&page=${next}${genre ? `&genre=${encodeURIComponent(genre)}` : ''}`;
      const r = await fetch(url, { cache: 'no-store' });
      const j = await r.json();
      if (!j?.ok) throw new Error(j?.error || 'Erro ao carregar mais títulos');
      const incoming = (j.data || []) as TmdbDetails[];
      setDetails(prev => {
        const n = { ...prev };
        for (const d of incoming) { if (d && d.id) n[String(d.id)] = d; }
        return n;
      });
      setIds(prev => {
        const seen = new Set(prev); const out = [...prev];
        for (const d of incoming) { const id = d?.id ? String(d.id) : ''; if (id && !seen.has(id)) { seen.add(id); out.push(id); } }
        return out;
      });
      setKidsPage(next);
      setKidsTotalPages(Number(j.totalPages) || next);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Erro ao carregar mais títulos');
    } finally {
      setLoadingMore(false);
    }
  };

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
    const hideAdult = !!settings.hideAdult || isKids;
    const s = q.trim().toLowerCase();
    return ids.filter((id) => {
      if (!isKids && onlyDubbed && !dubbed.has(`${kind}:${id}`)) return false;
      const d = details[id];
      const det = d && typeof d === 'object' ? d : null;
      if (hideAdult) {
        if (det && (det.adult || isAdultText(det.title || det.name || ''))) return false;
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
  }, [ids, q, details, settings.hideAdult, isKids, onlyDubbed, dubbed, minRating, year, kind]);

  const slice = isKids ? filtered : filtered.slice(0, visible);

  useEffect(() => {
    if (isKids) return; // no perfil kids os detalhes já vêm prontos na listagem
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
  }, [slice.map(x=>x).join(','), kind, isKids]);

  const pageSubtitle = isKids ? 'Somente conteúdo infantil e familiar, com classificação até 12 anos.' : subtitle;
  const hasMore = isKids ? kidsPage < kidsTotalPages : visible < filtered.length;
  const activeGenreName = activeGenres.find((g) => g.slug === genre)?.name || genre;

  if (isKids && kind === 'dorama') {
    return (
      <KidsBlocked
        title="Doramas indisponíveis no perfil Kids"
        text="Os doramas não fazem parte da seleção infantil. Explore filmes, séries e animes para crianças."
      />
    );
  }

  return (
    <div className="container-app pt-28 pb-20">
      <div className="mb-9 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow mb-2.5 text-brand-light">{isKids ? 'Catálogo infantil' : 'Catálogo'}</p>
          <h1 className="page-title">{title}</h1>
          <p className="page-sub mt-2.5">{pageSubtitle}</p>
        </div>
        <div className="flex w-full items-center gap-2 md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-dim" />
            <input value={q} onChange={e => { setQ(e.target.value); setVisible(PAGE); }} placeholder="Filtrar por nome…" className="input h-11 pl-10" />
          </div>
        </div>
      </div>

      <div className="surface mb-8 p-3 md:p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 text-sm text-text">
            <SlidersHorizontal size={15} className="text-brand-light" />
            <span className="font-medium">Filtros</span>
            <span className="text-xs text-text-muted">({filtered.length} resultado{filtered.length !== 1 ? 's' : ''})</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {genre && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-brand/15 text-brand-light border border-brand/30 px-2.5 py-1 text-[11px]">
                Gênero: {activeGenreName}
                <button onClick={() => { setGenre(''); setVisible(PAGE); }} className="hover:text-text" aria-label="Limpar gênero"><X size={12} /></button>
              </span>
            )}
            {q.trim() && (
              <button onClick={() => { setQ(''); setVisible(PAGE); }} className="text-xs text-text-muted hover:text-text underline underline-offset-2">Limpar busca</button>
            )}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          {!isKids && (
            <button
              onClick={() => { setOnlyDubbed((v) => !v); setVisible(PAGE); }}
              className={onlyDubbed ? 'chip chip-active' : 'chip'}
              title="Só títulos com áudio em português"
            >
              Só dublados
            </button>
          )}
          <select
            value={minRating}
            onChange={(e) => { setMinRating(Number(e.target.value)); setVisible(PAGE); }}
            className="h-9 rounded-lg border border-line bg-bg-card px-3 text-xs text-text outline-none focus:border-brand/60"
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
            className="h-9 rounded-lg border border-line bg-bg-card px-3 text-xs text-text outline-none focus:border-brand/60"
            aria-label="Ano"
          >
            <option value="">Qualquer ano</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <button onClick={() => { setGenre(''); setVisible(PAGE); }} className={genre === '' ? 'chip chip-active' : 'chip'}>Todos</button>
          {activeGenres.map(g => (
            <button key={g.id} onClick={() => { setGenre(g.slug); setVisible(PAGE); }} className={genre === g.slug ? 'chip chip-active' : 'chip'} title={`${g.items_count ?? ''} títulos`}>
              {g.name}
            </button>
          ))}
        </div>
      </div>

      {err && (
        <div className="surface p-6 text-center mb-6">
          <p className="font-medium text-text">Não foi possível carregar o catálogo.</p>
          <p className="text-sm text-text-muted mt-1">{err}</p>
          <button onClick={() => { setErr(null); setReloadKey(k => k + 1); }} className="btn-ghost mt-4">Tentar novamente</button>
        </div>
      )}

      {loadingIds ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
          {Array.from({ length: 18 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <>
          <div className="mb-5 flex items-center justify-between gap-3">
            <p className="text-xs text-text-muted">{filtered.length} título{filtered.length !== 1 ? 's' : ''}{genre ? ` em "${activeGenreName}"` : ''}</p>
            <span className="hidden text-[11px] text-text-dim sm:inline">{isKids ? 'Conteúdo infantil e familiar' : 'Ordenado por relevância'}</span>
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
                  dubbed={!isKids && dubbed.has(`${kind}:${id}`)}
                  title={det ? (det.title || det.name || fallbackTitle) : (d === 'err' ? fallbackTitle : 'Carregando...')}
                  poster={det?.poster_path || det?.backdrop_path || undefined}
                  year={det ? (det.release_date || det.first_air_date || '').slice(0, 4) : undefined}
                  rating={det?.vote_average}
                  loading={loading}
                />
              );
            })}
          </div>
          {hasMore && (
            <div className="mt-10 flex justify-center">
              {isKids ? (
                <button onClick={kidsLoadMore} disabled={loadingMore} className="btn-ghost px-6">
                  {loadingMore ? 'Carregando…' : 'Carregar mais'} <ChevronDown size={16} />
                </button>
              ) : (
                <button onClick={() => setVisible(v => v + PAGE)} className="btn-ghost px-6">
                  Carregar mais <ChevronDown size={16} />
                </button>
              )}
            </div>
          )}
          {!loadingIds && filtered.length === 0 && !err && (
            <div className="py-20 text-center text-text-muted">
              <p className="text-text font-medium">Nenhum título encontrado</p>
              <p className="text-sm mt-2">Tente outro gênero ou limpe o filtro.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
