"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DetailView } from "./DetailView";
import { HeroSkeleton } from "./Skeletons";
import { KidsBlocked } from "@/components/profile/KidsBlocked";
import { MediaKind, TmdbDetails } from "@/types";

type Meta = { title?: string; poster?: string; backdrop?: string; overview?: string };

export function DetailPageLoader({ kind, id, authenticated = false }: { kind: MediaKind; id: string; authenticated?: boolean }) {
  const sp = useSearchParams();
  const urlTitle = sp.get("title") || undefined;
  const urlPoster = sp.get("poster") || undefined;

  const [details, setDetails] = useState<TmdbDetails | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setBlocked(false);
    setDetails(null);
    setMeta(null);
    fetch(`/api/tmdb/details?kind=${kind}&id=${encodeURIComponent(id)}`, { cache: "no-store" })
      .then(async (r) => ({ status: r.status, j: await r.json().catch(() => null) }))
      .then(({ status, j }) => {
        if (!alive) return;
        if (status === 403 && j?.code === "KIDS_BLOCKED") { setBlocked(true); return; }
        if (j?.ok && j.data && j.source !== "fallback") setDetails(j.data as TmdbDetails);
        else if (j?.ok && j.data && (j.data.poster_path || j.data.backdrop_path || j.data.overview)) setDetails(j.data as TmdbDetails);
      })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [kind, id]);

  // Fallback metadata (calendario/superflix) when TMDB is unavailable
  useEffect(() => {
    if (details || blocked) return;
    let alive = true;
    fetch(`/api/superflix/calendario`)
      .then(r => r.json())
      .then(j => {
        if (!alive || !j?.ok || !Array.isArray(j.data)) return;
        const found = (j.data as Record<string, unknown>[]).find((it) => String(it.tmdb_id ?? it.id ?? "") === String(id));
        if (found) setMeta({
          title: typeof found.title === "string" ? found.title : typeof found.name === "string" ? found.name : undefined,
          poster: typeof found.poster === "string" ? found.poster : typeof found.poster_path === "string" ? found.poster_path : typeof found.image === "string" ? found.image : undefined,
          backdrop: typeof found.backdrop === "string" ? found.backdrop : typeof found.backdrop_path === "string" ? found.backdrop_path : undefined,
          overview: typeof found.overview === "string" ? found.overview : typeof found.description === "string" ? found.description : undefined,
        });
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [details, id, blocked]);

  if (loading) return <HeroSkeleton />;

  if (blocked) {
    return (
      <KidsBlocked
        title="Título indisponível no perfil Kids"
        text="Este título não tem classificação indicativa até 12 anos ou não faz parte da seleção infantil."
      />
    );
  }

  const fallbackTitle = meta?.title || urlTitle;
  const fallbackPoster = meta?.poster || urlPoster;
  const fallback: TmdbDetails = {
    id: Number(id) || 0,
    title: kind === "filme" ? (fallbackTitle || `Filme #${id}`) : undefined,
    name: kind !== "filme" ? (fallbackTitle || `Título #${id}`) : undefined,
    overview: meta?.overview || "Detalhes adicionais indisponíveis no momento (configure TMDB_API_KEY para sinopse, elenco e imagens). Você ainda pode reproduzir este título pelo player abaixo.",
    genres: [],
    poster_path: fallbackPoster || undefined,
    backdrop_path: meta?.backdrop || undefined,
  };

  return <DetailView kind={kind} id={id} initial={details || fallback} authenticated={authenticated} />;
}
