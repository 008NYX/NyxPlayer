"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Film, Loader2, RotateCw, Tv, X } from "lucide-react";
import { MediaCard } from "@/components/media/MediaCard";
import { CardSkeleton } from "@/components/media/Skeletons";
import { isAdultText } from "@/lib/adult";
import type { WatchProvider } from "@/lib/providers";
import { TmdbDetails } from "@/types";

type Kind = "movie" | "tv";

const INITIAL_PAGES = [1, 2, 3];
const MAX_PAGE = 20;

interface ProviderCatalogProps {
  provider: WatchProvider;
  hideAdult: boolean;
  onClose: () => void;
}

export function ProviderCatalog({ provider, hideAdult, onClose }: ProviderCatalogProps) {
  const [kind, setKind] = useState<Kind>("movie");
  const [items, setItems] = useState<TmdbDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [done, setDone] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const seenRef = useRef<Set<string>>(new Set());
  const nextPageRef = useRef(INITIAL_PAGES.length + 1);
  const doneRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const genRef = useRef(0);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  useEffect(() => {
    const gen = ++genRef.current;
    let alive = true;
    scrollRef.current?.scrollTo({ top: 0 });
    seenRef.current = new Set();
    nextPageRef.current = INITIAL_PAGES.length + 1;
    doneRef.current = false;
    loadingMoreRef.current = false;
    setItems([]);
    setLoading(true);
    setError(null);
    setDone(false);
    setLoadingMore(false);
    setLoadMoreError(null);

    (async () => {
      try {
        const results = await Promise.all(
          INITIAL_PAGES.map(async (page) => {
            const r = await fetch(`/api/tmdb/discover?provider=${provider.id}&kind=${kind}&page=${page}`, { cache: "no-store" });
            const j = await r.json().catch(() => null);
            if (!r.ok || !j?.ok) throw new Error(j?.error || "Não foi possível carregar os títulos.");
            return (Array.isArray(j.data) ? j.data : []) as TmdbDetails[];
          })
        );
        if (!alive || gen !== genRef.current) return;
        const merged: TmdbDetails[] = [];
        for (const list of results) {
          for (const item of list) {
            const key = String(item.id);
            if (seenRef.current.has(key)) continue;
            seenRef.current.add(key);
            merged.push(item);
          }
        }
        setItems(merged);
        const last = results[results.length - 1] || [];
        if (last.length < 20) {
          doneRef.current = true;
          setDone(true);
        }
      } catch (e) {
        if (alive && gen === genRef.current) {
          setError(e instanceof Error ? e.message : "Não foi possível carregar os títulos.");
        }
      } finally {
        if (alive && gen === genRef.current) setLoading(false);
      }
    })();

    return () => { alive = false; };
  }, [provider.id, kind, retryKey]);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || doneRef.current) return;
    const page = nextPageRef.current;
    if (page > MAX_PAGE) {
      doneRef.current = true;
      setDone(true);
      return;
    }
    const gen = genRef.current;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const r = await fetch(`/api/tmdb/discover?provider=${provider.id}&kind=${kind}&page=${page}`, { cache: "no-store" });
      const j = await r.json().catch(() => null);
      if (gen !== genRef.current) return;
      if (!r.ok || !j?.ok) throw new Error(j?.error || "Não foi possível carregar mais títulos.");
      const list = (Array.isArray(j.data) ? j.data : []) as TmdbDetails[];
      const fresh = list.filter((item) => {
        const key = String(item.id);
        if (seenRef.current.has(key)) return false;
        seenRef.current.add(key);
        return true;
      });
      if (fresh.length > 0) setItems((prev) => [...prev, ...fresh]);
      nextPageRef.current = page + 1;
      if (list.length < 20 || page >= MAX_PAGE) {
        doneRef.current = true;
        setDone(true);
      }
    } catch (e) {
      if (gen === genRef.current) {
        setLoadMoreError(e instanceof Error ? e.message : "Falha ao carregar mais títulos.");
      }
    } finally {
      if (gen === genRef.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [provider.id, kind]);

  useEffect(() => {
    if (loading || error || done || loadMoreError) return;
    const root = scrollRef.current;
    const target = sentinelRef.current;
    if (!root || !target) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore();
      },
      { root, rootMargin: "600px 0px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [loading, error, done, loadMoreError, loadingMore, loadMore]);

  const visible = useMemo(
    () => items.filter((item) => !hideAdult || !isAdultText(item.title || item.name || "")),
    [items, hideAdult]
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center sm:p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="provider-catalog-title"
    >
      <button
        type="button"
        aria-label="Fechar catálogo"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/75 backdrop-blur-sm"
      />
      <div className="relative z-10 flex h-full w-full flex-col overflow-hidden border border-line bg-bg shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-6xl sm:rounded-[18px]">
        <div className="shrink-0 border-b border-line px-5 py-4 sm:px-7 sm:py-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="inline-flex h-12 min-w-[5.5rem] shrink-0 items-center justify-center rounded-[10px] border border-white/10 px-3.5"
                style={{ backgroundColor: provider.color }}
              >
                <img
                  src={provider.logo}
                  alt=""
                  className="h-9 w-auto max-w-[92px] object-contain"
                  style={{ filter: "brightness(0) invert(1)", transform: provider.logoScale ? `scale(${provider.logoScale})` : undefined }}
                />
              </span>
              <div className="min-w-0">
                <p className="eyebrow text-brand-light">Catálogo do serviço</p>
                <h2 id="provider-catalog-title" className="truncate font-display text-xl font-bold text-text sm:text-2xl">
                  {provider.name}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-bg-card text-text-muted transition-colors hover:bg-bg-hover hover:text-text"
            >
              <X size={17} />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex w-fit items-center gap-1 rounded-[10px] border border-line bg-bg-card p-1">
              <button
                type="button"
                onClick={() => setKind("movie")}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  kind === "movie" ? "bg-brand text-brand-contrast" : "text-text-muted hover:text-text"
                }`}
              >
                <Film size={13} /> Filmes
              </button>
              <button
                type="button"
                onClick={() => setKind("tv")}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  kind === "tv" ? "bg-brand text-brand-contrast" : "text-text-muted hover:text-text"
                }`}
              >
                <Tv size={13} /> Séries
              </button>
            </div>
            <p className="text-xs text-text-muted">
              {loading && items.length === 0
                ? "Carregando..."
                : `${visible.length} título${visible.length === 1 ? "" : "s"} em ${provider.name}`}
            </p>
          </div>
        </div>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7 sm:pb-8">
          {error ? (
            <div className="surface p-8 text-center text-rose-300">
              <AlertCircle className="mx-auto mb-2" size={22} />
              <p className="font-medium">{error}</p>
              <p className="mt-1 text-sm text-text-muted">Tente novamente ou escolha outro serviço.</p>
              <button
                type="button"
                onClick={() => setRetryKey((k) => k + 1)}
                className="btn-ghost mt-5 px-5"
              >
                <RotateCw size={14} /> Tentar novamente
              </button>
            </div>
          ) : loading && items.length === 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 md:gap-5 lg:grid-cols-5 xl:grid-cols-6">
              {Array.from({ length: 18 }).map((_, i) => <CardSkeleton key={i} />)}
            </div>
          ) : visible.length === 0 ? (
            <div className="surface p-10 text-center text-text-muted">
              <p className="font-medium text-text">Nenhum título encontrado</p>
              <p className="mt-2 text-sm">
                Este serviço não tem resultados para {kind === "movie" ? "filmes" : "séries"} no momento.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 md:gap-5 lg:grid-cols-5 xl:grid-cols-6">
                {visible.map((item) => (
                  <MediaCard
                    key={`${item.id}-${kind}`}
                    id={String(item.id)}
                    kind={kind === "movie" ? "filme" : "serie"}
                    title={item.title || item.name || `Título ${item.id}`}
                    poster={item.poster_path}
                    year={(item.release_date || item.first_air_date || "").slice(0, 4)}
                    rating={item.vote_average}
                  />
                ))}
              </div>

              <div ref={sentinelRef} aria-hidden="true" className="h-6" />

              {loadingMore && (
                <div className="flex items-center justify-center gap-2 py-4 text-xs text-text-muted">
                  <Loader2 size={15} className="animate-spin" /> Carregando mais títulos...
                </div>
              )}

              {loadMoreError && (
                <div className="flex flex-col items-center gap-2 py-4 text-center text-xs text-text-muted">
                  <p className="text-rose-300">{loadMoreError}</p>
                  <button type="button" onClick={() => { setLoadMoreError(null); void loadMore(); }} className="btn-ghost px-4 py-1.5 text-xs">
                    <RotateCw size={13} /> Tentar novamente
                  </button>
                </div>
              )}

              {done && !loadingMore && (
                <p className="py-6 text-center text-xs text-text-muted">Você chegou ao fim da lista.</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
