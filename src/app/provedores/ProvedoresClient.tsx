"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Layers, Film, Tv, Loader2, AlertCircle, ChevronDown, Play } from "lucide-react";
import { PROVIDERS } from "@/lib/providers";
import { MediaCard } from "@/components/media/MediaCard";
import { CardSkeleton } from "@/components/media/Skeletons";
import { KidsBlocked } from "@/components/profile/KidsBlocked";
import { useProfile } from "@/components/profile/ProfileProvider";
import { usePlayerSettings } from "@/hooks/usePlayerSettings";
import { isAdultText } from "@/lib/adult";
import { TmdbDetails } from "@/types";

type Kind = "movie" | "tv";

export function ProvedoresClient() {
  const router = useRouter();
  const sp = useSearchParams();
  const { settings } = usePlayerSettings();
  const { active, ready: profileReady } = useProfile();
  const isKids = profileReady && active?.kind === "kids";
  const queryProvider = Number(sp.get("provider") || "0");
  const initialProvider = PROVIDERS.find((p) => p.id === queryProvider)?.id ?? PROVIDERS[0].id;
  const [providerId, setProviderId] = useState<number>(initialProvider);
  const [kind, setKind] = useState<Kind>("movie");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<TmdbDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fromUrl = PROVIDERS.find((p) => p.id === Number(sp.get("provider") || "0"));
    if (fromUrl && fromUrl.id !== providerId) {
      setProviderId(fromUrl.id);
    }
  }, [sp, providerId]);

  const provider = useMemo(() => PROVIDERS.find((p) => p.id === providerId) || PROVIDERS[0], [providerId]);

  function selectProvider(id: number) {
    setProviderId(id);
    router.replace(`/provedores?provider=${id}`, { scroll: false });
  }

  useEffect(() => {
    setPage(1);
  }, [providerId, kind]);

  useEffect(() => {
    if (!profileReady) return;
    if (isKids) { setItems([]); setLoading(false); setError(null); return; }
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
  }, [providerId, kind, page, profileReady, isKids]);

  const visible = useMemo(
    () => items.filter((item) => !settings.hideAdult || (!isAdultText(item.title || item.name || ""))),
    [items, settings.hideAdult]
  );

  if (profileReady && isKids) {
    return (
      <KidsBlocked
        title="Provedores indisponíveis no perfil Kids"
        text="A navegação por provedores não faz parte da seleção infantil. Use os catálogos de filmes, séries e animes."
      />
    );
  }

  return (
    <div className="pt-24 pb-16 container-app">
      <div className="mb-8">
        <p className="eyebrow text-brand-light mb-2 flex items-center gap-2">
          <Layers size={14} /> Catálogo por serviço
        </p>
        <h1 className="page-title">Provedores</h1>
        <p className="page-sub mt-2 max-w-2xl">Escolha um serviço para ver só os títulos disponíveis nele.</p>
      </div>

      <div role="tablist" aria-label="Provedores" className="flex flex-wrap gap-2 mb-5">
        {PROVIDERS.map((p) => {
          const active = p.id === providerId;
          return (
            <button
              key={p.id}
              role="tab"
              aria-selected={active}
              onClick={() => selectProvider(p.id)}
              className={`inline-flex items-center gap-2.5 rounded-[10px] px-3.5 py-2 text-sm font-medium border transition-colors ${
                active ? "border-brand/50 bg-brand/10 text-text" : "border-line bg-bg-card text-text-muted hover:bg-bg-hover hover:text-text"
              }`}
            >
              <span
                className="inline-flex h-6 min-w-6 px-1.5 items-center justify-center rounded-md text-[10px] font-black text-white"
                style={{ backgroundColor: p.color }}
              >
                {p.short}
              </span>
              {p.name}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-1 bg-bg-card border border-line rounded-[10px] p-1 w-fit">
          <button
            onClick={() => setKind("movie")}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${kind === "movie" ? "bg-brand text-bg" : "text-text-muted hover:text-text"}`}
          >
            <Film size={13} /> Filmes
          </button>
          <button
            onClick={() => setKind("tv")}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${kind === "tv" ? "bg-brand text-bg" : "text-text-muted hover:text-text"}`}
          >
            <Tv size={13} /> Séries
          </button>
        </div>
        <p className="text-xs text-text-muted">
          {loading && items.length === 0 ? "Carregando..." : `${visible.length} título${visible.length === 1 ? "" : "s"} em ${provider.name}`}
        </p>
      </div>

      {error && (
        <div className="surface p-6 text-center text-rose-300 mb-6">
          <AlertCircle className="mx-auto mb-2" size={22} />
          <p className="font-medium">{error}</p>
          <p className="text-sm text-text-muted mt-1">Tente outro serviço ou volte mais tarde.</p>
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
          {Array.from({ length: 18 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : visible.length === 0 ? (
        <div className="surface p-10 text-center text-text-muted">
          <p className="text-text font-medium">Nenhum título encontrado</p>
          <p className="text-sm mt-2">Este serviço não tem resultados para {kind === "movie" ? "filmes" : "séries"} no momento.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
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
              className="btn-ghost px-6"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <ChevronDown size={16} />}
              {loading ? "Carregando..." : page >= 10 ? "Fim da lista" : "Carregar mais"}
            </button>
            <Link href="/filmes" className="text-xs text-text-muted hover:text-text inline-flex items-center gap-1.5 transition-colors">
              <Play size={12} /> Ver catálogo completo
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
