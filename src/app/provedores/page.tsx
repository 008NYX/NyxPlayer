"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Layers, Film, Tv, Loader2, AlertCircle, ChevronDown, Play } from "lucide-react";
import { PROVIDERS } from "@/lib/providers";
import { MediaCard } from "@/components/media/MediaCard";
import { CardSkeleton } from "@/components/media/Skeletons";
import { usePlayerSettings } from "@/hooks/usePlayerSettings";
import { isAdultText } from "@/lib/adult";
import { TmdbDetails } from "@/types";

type Kind = "movie" | "tv";

export default function ProvedoresPage() {
  const { settings } = usePlayerSettings();
  const [providerId, setProviderId] = useState<number>(PROVIDERS[0].id);
  const [kind, setKind] = useState<Kind>("movie");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<TmdbDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const provider = useMemo(() => PROVIDERS.find((p) => p.id === providerId) || PROVIDERS[0], [providerId]);

  useEffect(() => {
    setPage(1);
  }, [providerId, kind]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);

    fetch(`/api/tmdb/discover?provider=${providerId}&kind=${kind}&page=${page}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!alive) return;
        if (!json.ok) throw new Error(json.error || "Não foi possível carregar.");
        const list = (Array.isArray(json.data) ? json.data : []) as TmdbDetails[];
        setItems((prev) => {
          const base = page === 1 ? [] : prev;
          const seen = new Set(base.map((x) => String(x.id)));
          return [...base, ...list.filter((x) => !seen.has(String(x.id)))];
        });
      })
      .catch((e: unknown) => {
        if (!alive) return;
        setError(e instanceof Error ? e.message : "Falha ao carregar os títulos.");
        if (page === 1) setItems([]);
      })
      .finally(() => { if (alive) setLoading(false); });

    return () => { alive = false; };
  }, [providerId, kind, page]);

  const visible = useMemo(
    () => items.filter((item) => !settings.hideAdult || (!isAdultText(item.title || item.name || ""))),
    [items, settings.hideAdult]
  );

  return (
    <div className="pt-24 pb-16 container-app">
      <div className="mb-8">
        <p className="text-brand-light text-xs font-semibold uppercase tracking-[0.22em] mb-2 flex items-center gap-2">
          <Layers size={14} /> Catálogo por serviço
        </p>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Provedores</h1>
        <p className="text-text-muted mt-2 max-w-2xl">Escolha um serviço para ver só os títulos disponíveis nele.</p>
      </div>

      <div role="tablist" aria-label="Provedores" className="flex flex-wrap gap-2 mb-5">
        {PROVIDERS.map((p) => {
          const active = p.id === providerId;
          return (
            <button
              key={p.id}
              role="tab"
              aria-selected={active}
              onClick={() => setProviderId(p.id)}
              className={`group inline-flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-semibold border transition-all duration-300 ${
                active ? "text-white border-transparent shadow-lift" : "text-text-muted border-line bg-white/[0.03] hover:text-white hover:border-white/20"
              }`}
              style={active ? { backgroundColor: `${p.color}26`, borderColor: p.color, boxShadow: `0 10px 30px -14px ${p.color}` } : undefined}
            >
              <span
                className="w-7 h-7 rounded-lg grid place-items-center text-[11px] font-black"
                style={{ backgroundColor: active ? p.color : "rgba(255,255,255,0.07)", color: active ? "#fff" : undefined }}
              >
                {p.short}
              </span>
              {p.name}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-1 bg-white/5 border border-line rounded-xl p-1 w-fit">
          <button
            onClick={() => setKind("movie")}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition ${kind === "movie" ? "bg-brand text-white" : "text-text-muted hover:text-white"}`}
          >
            <Film size={13} /> Filmes
          </button>
          <button
            onClick={() => setKind("tv")}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition ${kind === "tv" ? "bg-brand text-white" : "text-text-muted hover:text-white"}`}
          >
            <Tv size={13} /> Séries
          </button>
        </div>
        <p className="text-xs text-text-muted">
          {loading && items.length === 0 ? "Carregando..." : `${visible.length} título${visible.length === 1 ? "" : "s"} em ${provider.name}`}
        </p>
      </div>

      {error && (
        <div className="surface p-6 text-center text-rose-200 mb-6">
          <AlertCircle className="mx-auto mb-2" size={22} />
          <p className="font-medium">{error}</p>
          <p className="text-sm text-text-muted mt-1">Tente outro serviço ou volte mais tarde.</p>
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5 stagger">
          {Array.from({ length: 18 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : visible.length === 0 ? (
        <div className="surface p-10 text-center text-text-muted">
          <p className="text-white font-medium">Nenhum título encontrado</p>
          <p className="text-sm mt-2">Este serviço não tem resultados para {kind === "movie" ? "filmes" : "séries"} no momento.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5 stagger">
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

          <div className="mt-10 flex flex-col items-center gap-3">
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={loading || page >= 10}
              className="btn btn-ghost px-6"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <ChevronDown size={16} />}
              {loading ? "Carregando..." : page >= 10 ? "Fim da lista" : "Carregar mais"}
            </button>
            <Link href="/filmes" className="text-xs text-text-muted hover:text-white inline-flex items-center gap-1.5">
              <Play size={12} /> Ver catálogo completo
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
