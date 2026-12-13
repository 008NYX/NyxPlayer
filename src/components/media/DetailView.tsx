"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Play, Star, Calendar, Clock, Plus, Check, ChevronLeft, Clapperboard } from "lucide-react";
import { MediaPlayer } from "@/components/player/MediaPlayer";
import { useHistory } from "@/hooks/useHistory";
import { imgUrl, yearOf, formatRuntime, cn } from "@/lib/utils";
import type { MediaKind, TmdbDetail, TmdbSeasonDetail } from "@/types";

interface Props { kind: MediaKind; id: string; initial: TmdbDetail | null; authenticated: boolean; }
function kindLabel(kind: MediaKind) { return { filme: "Filme", serie: "Série", anime: "Anime", dorama: "Dorama" }[kind]; }
function playerType(kind: MediaKind) { return kind === "filme" ? "filme" : "serie" as const; }

export function DetailView({ kind, id, initial, authenticated }: Props) {
  const router = useRouter();
  const sp = useSearchParams();
  const urlSeason = Number(sp.get("s") || "1");
  const urlEpisode = Number(sp.get("e") || "1");
  const playerRef = useRef<HTMLDivElement>(null);
  const isSeries = kind !== "filme";
  const [data, setData] = useState<TmdbDetail | null>(initial);
  const [seasonNum, setSeasonNum] = useState(urlSeason);
  const [episodeNum, setEpisodeNum] = useState(urlEpisode);
  const [seasonData, setSeasonData] = useState<TmdbSeasonDetail | null>(null);
  const [loadingSeason, setLoadingSeason] = useState(false);
  const [showPlayer, setShowPlayer] = useState(sp.get("play") === "1");
  const { add, has, toggle } = useHistory();

  useEffect(() => { setSeasonNum(urlSeason); setEpisodeNum(urlEpisode); if (sp.get("play") === "1") setShowPlayer(true); }, [urlSeason, urlEpisode, sp]);

  useEffect(() => {
    if (initial) return;
    (async () => {
      try { const r = await fetch(`/api/tmdb/details?kind=${kind === "filme" ? "movie" : "tv"}&id=${id}`, { cache: "no-store" }); const j = await r.json(); if (j?.ok) setData(j.data); }
      catch { /* keep null */ }
    })();
  }, [id, kind, initial]);

  const seasons = useMemo(() => (data?.seasons || []).filter((s) => (s.season_number ?? 0) > 0), [data]);
  useEffect(() => { if (isSeries && seasons.length && !seasons.find(s => s.season_number === seasonNum)) setSeasonNum(seasons[0].season_number); }, [isSeries, seasons, seasonNum]);

  useEffect(() => {
    if (!isSeries || !id) return;
    let alive = true;
    (async () => {
      setLoadingSeason(true);
      try { const r = await fetch(`/api/tmdb/season?id=${id}&season=${seasonNum}`, { cache: "no-store" }); const j = await r.json(); if (alive && j?.ok) setSeasonData(j.data); }
      catch { if (alive) setSeasonData(null); }
      finally { if (alive) setLoadingSeason(false); }
    })();
    return () => { alive = false; };
  }, [id, isSeries, seasonNum]);

  const title = data?.title || data?.name || "Carregando...";
  const poster = imgUrl(data?.poster_path, "w500");
  const backdrop = imgUrl(data?.backdrop_path, "original");
  const year = yearOf(data?.release_date || data?.first_air_date);
  const rating = data?.vote_average ? data.vote_average.toFixed(1) : null;
  const genres = data?.genres?.map(g => g.name) || [];
  const overview = data?.overview || "Sinopse não disponível para este título no momento.";
  const runtime = formatRuntime(data?.runtime || (data?.episode_run_time?.[0] ?? 0));
  const inList = has(id, kind);

  function play(s = seasonNum, e = episodeNum) {
    if (!authenticated) { router.push('/login'); return; }
    setSeasonNum(s); setEpisodeNum(e); setShowPlayer(true);
    const qs = new URLSearchParams();
    if (isSeries) { qs.set("s", String(s)); qs.set("e", String(e)); }
    qs.set("play", "1");
    router.replace(`/${kind === "filme" ? "filmes" : kind === "serie" ? "series" : kind === "anime" ? "animes" : "doramas"}/${id}?${qs.toString()}`, { scroll: false });
    add({ id, kind, title, poster: data?.poster_path || undefined, backdrop: data?.backdrop_path || undefined, season: isSeries ? s : undefined, episode: isSeries ? e : undefined, progress: 0 });
    setTimeout(() => playerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  }

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative min-h-[68vh] md:min-h-[78vh] flex items-end overflow-hidden">
        <div className="absolute inset-0">
          {backdrop ? <Image src={backdrop} alt={title} fill priority unoptimized className="object-cover" /> : <div className="absolute inset-0 bg-bg-soft" />}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0b0d12] via-[#0b0d12]/75 to-[#0b0d12]/10" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d12] via-[#0b0d12]/20 to-transparent" />
        </div>
        <div className="container-app relative pt-28 pb-10 md:pb-14">
          <Link href={`/${kind === "filme" ? "filmes" : kind === "serie" ? "series" : kind === "anime" ? "animes" : "doramas"}`} className="inline-flex items-center gap-2 text-sm text-text-muted hover:text-white mb-5">
            <ChevronLeft size={16} /> Voltar para {kindLabel(kind).toLowerCase()}s
          </Link>
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start">
            <div className="poster-frame hidden sm:block w-40 md:w-52 shrink-0 bg-bg-card">
              {poster ? <Image src={poster} alt={title} width={400} height={600} unoptimized className="w-full h-auto object-cover" /> : <div className="aspect-[2/3] grid place-items-center text-text-dim"><Clapperboard size={36} /></div>}
            </div>
            <div className="max-w-2xl">
              <p className="eyebrow mb-3 text-brand-light"><span className="h-px w-8 bg-brand-gradient" />{kindLabel(kind)}</p>
              <h1 className="font-display text-3xl font-extrabold leading-[1.02] tracking-[-0.035em] text-white sm:text-4xl md:text-5xl">{title}</h1>
              <div className="mt-5 flex flex-wrap items-center gap-2.5 text-[13px] text-text-muted">
                {rating && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1.5 font-semibold text-amber-300 ring-1 ring-white/10"><Star size={13} className="fill-amber-300" /> {rating}</span>}
                {year && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1.5 ring-1 ring-white/10"><Calendar size={13} /> {year}</span>}
                {runtime && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1.5 ring-1 ring-white/10"><Clock size={13} /> {runtime}</span>}
                {isSeries && data?.number_of_seasons ? <span className="rounded-full bg-white/[0.06] px-3 py-1.5 ring-1 ring-white/10">{data.number_of_seasons} temporada{data.number_of_seasons > 1 ? "s" : ""}</span> : null}
              </div>
              {genres.length > 0 && <div className="flex flex-wrap gap-2 mt-4">{genres.map(g => <span key={g} className="chip !cursor-default">{g}</span>)}</div>}
              <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-[#cfd5df]">{overview}</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button onClick={() => play()} className="btn-primary px-6 py-3 text-[15px]"><Play size={18} className="fill-white" /> {authenticated ? (isSeries ? "Assistir agora" : "Assistir") : "Entrar para assistir"}</button>
                {authenticated && (
                  <button onClick={() => toggle({ id, kind, title, poster: data?.poster_path || undefined, backdrop: data?.backdrop_path || undefined })} className="btn-ghost">
                    {inList ? <><Check size={18} className="text-emerald-400" /> Na minha lista</> : <><Plus size={18} /> Minha lista</>}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Player */}
      <section ref={playerRef} className="container-app py-8 md:py-10 scroll-mt-24">
                  <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <p className="eyebrow mb-2 text-brand-light">Player</p>
            <h2 className="font-display text-xl font-bold tracking-[-0.025em] text-white md:text-2xl">{showPlayer ? (isSeries ? `T${seasonNum} · E${episodeNum}` : "Reproduzindo") : "Pronto para assistir"}</h2>
            <p className="text-sm text-text-muted mt-1">{isSeries ? "Selecione uma temporada e episódio abaixo." : "O player carrega a fonte oficial da SuperFlixAPI."}</p>
          </div>
        </div>
        {!authenticated ? (
          <div className="rounded-xl border border-line bg-bg-card/60 p-10 md:p-14 text-center">
            <div className="w-16 h-16 mx-auto rounded-full bg-brand/15 border border-brand/30 grid place-items-center mb-4">
              <Play size={26} className="text-brand-light fill-brand-light ml-1" />
            </div>
            <h3 className="text-white font-semibold text-lg">Entre para assistir</h3>
            <p className="text-text-muted text-sm mt-2 max-w-md mx-auto">O player é liberado apenas para contas ativas. Faça login para continuar.</p>
            <Link href="/login" className="btn-primary mt-6 mx-auto"><Play size={18} className="fill-white" /> Fazer login</Link>
          </div>
        ) : showPlayer ? (
          <MediaPlayer type={playerType(kind)} id={id} season={isSeries ? seasonNum : undefined} episode={isSeries ? episodeNum : undefined} title={title} />
        ) : (
          <div className="rounded-xl border border-line bg-bg-card/60 p-10 md:p-16 text-center">
            <div className="w-16 h-16 mx-auto rounded-full bg-brand/15 border border-brand/30 grid place-items-center mb-4">
              <Play size={28} className="text-brand-light fill-brand-light ml-1" />
            </div>
            <h3 className="text-white font-semibold text-lg">Comece a assistir</h3>
            <p className="text-text-muted text-sm mt-2 max-w-md mx-auto">Clique em &quot;Assistir&quot; para carregar o player com o conteúdo solicitado.</p>
            <button onClick={() => play()} className="btn-primary mt-6 mx-auto"><Play size={18} className="fill-white" /> Assistir</button>
          </div>
        )}
        <p className="text-[11px] text-text-dim mt-3">Player incorporado via {process.env.NEXT_PUBLIC_PLAYER_NAME || 'SuperFlixAPI'}. Disponibilidade e idioma dependem da fonte.</p>
      </section>

      {/* Episodes */}
      {isSeries && (
        <section className="container-app pb-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <div>
              <p className="eyebrow mb-2 text-brand-light">Episódios</p>
              <h2 className="font-display text-xl font-bold tracking-[-0.025em] text-white md:text-2xl">Temporadas &amp; episódios</h2>
            </div>
            {seasons.length > 0 && (
              <div className="flex items-center gap-2">
                <label htmlFor="season" className="text-sm text-text-muted">Temporada</label>
                <select id="season" value={seasonNum} onChange={(e) => { const v = Number(e.target.value); setSeasonNum(v); setEpisodeNum(1); }} className="bg-bg-card border border-line rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-brand/50">
                  {seasons.map((s) => <option key={s.id} value={s.season_number}>{s.name || `Temporada ${s.season_number}`}</option>)}
                </select>
              </div>
            )}
          </div>

          {loadingSeason ? (
            <div className="grid gap-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-24 rounded-xl skeleton" />)}</div>
          ) : seasonData?.episodes?.length ? (
            <div className="grid gap-3">
              {seasonData.episodes.map((ep) => {
                const active = ep.episode_number === episodeNum && seasonNum === (seasonData.season_number || seasonNum);
                return (
                  <button key={ep.id} onClick={() => play(seasonNum, ep.episode_number)} className={cn("group flex gap-4 p-3 rounded-xl border text-left transition w-full", active ? "bg-brand/10 border-brand/40" : "bg-bg-card/50 border-line hover:border-white/15 hover:bg-bg-card")}>
                    <div className="relative w-36 sm:w-44 aspect-video rounded-lg overflow-hidden bg-bg-soft shrink-0">
                      {ep.still_path ? <Image src={imgUrl(ep.still_path, "w500")!} alt={ep.name} fill unoptimized className="object-cover" /> : <div className="absolute inset-0 grid place-items-center text-text-dim"><Play size={20} /></div>}
                      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition grid place-items-center"><span className="w-10 h-10 rounded-full bg-brand/90 grid place-items-center"><Play size={16} className="fill-white text-white ml-0.5" /></span></div>
                      <span className="absolute bottom-1.5 left-1.5 text-[10px] font-semibold bg-black/70 text-white px-1.5 py-0.5 rounded">E{ep.episode_number}</span>
                    </div>
                    <div className="min-w-0 py-1">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className={cn("font-semibold text-sm sm:text-base line-clamp-1", active ? "text-brand-light" : "text-white")}>{ep.episode_number}. {ep.name || `Episódio ${ep.episode_number}`}</h3>
                        {ep.runtime ? <span className="text-xs text-text-dim shrink-0">{ep.runtime} min</span> : null}
                      </div>
                      <p className="text-xs sm:text-sm text-text-muted mt-1.5 line-clamp-2">{ep.overview || "Descrição indisponível para este episódio."}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="surface p-8 text-center text-text-muted">
              <p>Não foi possível carregar os episódios desta temporada pelo TMDB.</p>
              <p className="text-sm text-text-dim mt-1">Você ainda pode usar o player acima: o SuperFlixAPI disponibiliza o seletor interno de episódios.</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
