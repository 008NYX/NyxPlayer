"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Play, Star, Calendar, Clock, Plus, Check, ChevronLeft, Clapperboard, CheckCircle2, Languages, Loader2, Server } from "lucide-react";
import { MediaPlayer } from "@/components/player/MediaPlayer";
import { useHistory } from "@/hooks/useHistory";
import { imgUrl, yearOf, formatRuntime, cn } from "@/lib/utils";
import { bingeServerById, bingeServerIdByName } from "@/lib/bingeServers";
import { probeBingeServer } from "@/lib/bingeProbe";
import type { MediaKind, TmdbDetail, TmdbSeasonDetail } from "@/types";

interface Props { kind: MediaKind; id: string; initial: TmdbDetail | null; authenticated: boolean; }
type DubbingOption = { id: number; name: string };
function kindLabel(kind: MediaKind) { return { filme: "Filme", serie: "Série", anime: "Anime", dorama: "Dorama" }[kind]; }
function playerType(kind: MediaKind) { return kind === "filme" ? "filme" : "serie" as const; }

export function DetailView({ kind, id, initial, authenticated }: Props) {
  const router = useRouter();
  const sp = useSearchParams();
  const urlSeason = Number(sp.get("s") || "1");
  const urlEpisode = Number(sp.get("e") || "1");
  const playerRef = useRef<HTMLDivElement>(null);
  const isSeries = kind !== "filme";
  const pagePath = `/${kind === "filme" ? "filmes" : kind === "serie" ? "series" : kind === "anime" ? "animes" : "doramas"}/${id}`;
  const [data, setData] = useState<TmdbDetail | null>(initial);
  const [seasonNum, setSeasonNum] = useState(urlSeason);
  const [episodeNum, setEpisodeNum] = useState(urlEpisode);
  const [seasonData, setSeasonData] = useState<TmdbSeasonDetail | null>(null);
  const [loadingSeason, setLoadingSeason] = useState(false);
  const [showPlayer, setShowPlayer] = useState(sp.get("play") === "1");
  const { add, has, toggle } = useHistory();

  // Biblioteca no servidor: episodios vistos e posicao salva.
  const [watchedKeys, setWatchedKeys] = useState<Set<string>>(new Set());
  const [isDubbed, setIsDubbed] = useState(false);
  const [savedPos, setSavedPos] = useState(0);
  const [dubbingLoading, setDubbingLoading] = useState(false);
  const [dubbingServer, setDubbingServer] = useState<DubbingOption | null>(null);
  const [dubbingError, setDubbingError] = useState<string | null>(null);
  const [playerServerId, setPlayerServerId] = useState<number | undefined>(undefined);
  const [dubbingFlow, setDubbingFlow] = useState(false);
  const activeServerRef = useRef<number | undefined>(undefined);
  const probeAbortRef = useRef<AbortController | null>(null);
  const findSeq = useRef(0);
  const confirmedRef = useRef("");
  const lastSave = useRef(0);
  const duration = useRef(0);

  useEffect(() => {
    if (!authenticated) return;
    let alive = true;
    (async () => {
      try {
        const [wRes, pRes, cRes] = await Promise.all([
          fetch('/api/library/watched', { cache: 'no-store' }),
          fetch('/api/library/progress', { cache: 'no-store' }),
          fetch('/api/curadoria'),
        ]);
        const [wJ, pJ, cJ] = await Promise.all([wRes.json(), pRes.json(), cRes.json()]);
        if (!alive) return;
        if (wJ?.ok && Array.isArray(wJ.data)) {
          setWatchedKeys(new Set(wJ.data.map((e: { kind: string; id: string; season?: number; episode?: number }) => `${e.kind}:${e.id}:${e.season || 0}:${e.episode || 0}`)));
        }
        if (pJ?.ok && Array.isArray(pJ.data)) {
          const mine = pJ.data.find((e: { kind: string; id: string }) => e.kind === kind && e.id === id);
          if (mine?.position) setSavedPos(Math.floor(mine.position));
        }
        if (cJ?.ok && Array.isArray(cJ.data?.dubbed)) {
          setIsDubbed(cJ.data.dubbed.some((d: { kind: string; id: string }) => d.kind === kind && String(d.id) === String(id)));
        }
      } catch { /* segue sem a biblioteca */ }
    })();
    return () => { alive = false; };
  }, [authenticated, kind, id]);

  // Salva a posicao no servidor no maximo a cada 15 s.
  const reportProgress = (position: number, dur: number) => {
    if (dur > 0) duration.current = dur;
    if (!position) return;
    if (dubbingFlow && position >= 15) {
      const activeServerId = activeServerRef.current || playerServerId || dubbingServer?.id;
      const confirmationKey = `${activeServerId || 0}:${seasonNum}:${episodeNum}`;
      if (activeServerId && confirmedRef.current !== confirmationKey) {
        confirmedRef.current = confirmationKey;
        void fetch('/api/player/dubbing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: playerType(kind), id, action: 'confirm', serverId: activeServerId }),
          keepalive: true,
        }).catch(() => {});
      }
    }
    const now = Date.now();
    if (now - lastSave.current < 15000) return;
    lastSave.current = now;
    fetch('/api/library/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind, id, title, poster: data?.poster_path || undefined,
        season: isSeries ? seasonNum : undefined,
        episode: isSeries ? episodeNum : undefined,
        position, duration: dur > 0 ? dur : duration.current,
      }),
      keepalive: true,
    }).catch(() => {});
  };

  async function markWatched(season?: number, episode?: number) {
    const key = `${kind}:${id}:${season || 0}:${episode || 0}`;
    setWatchedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
    await fetch('/api/library/watched', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, id, season, episode }),
    }).catch(() => {});
  }

  useEffect(() => { setSeasonNum(urlSeason); setEpisodeNum(urlEpisode); if (sp.get("play") === "1") setShowPlayer(true); }, [urlSeason, urlEpisode, sp]);

  useEffect(() => {
    findSeq.current += 1;
    probeAbortRef.current?.abort();
    probeAbortRef.current = null;
    setDubbingLoading(false);
    setDubbingServer(null);
    setDubbingError(null);
  }, [seasonNum, episodeNum]);

  useEffect(() => () => { probeAbortRef.current?.abort(); }, []);

  useEffect(() => {
    if (initial) return;
    (async () => {
      try { const r = await fetch(`/api/tmdb/details?kind=${kind}&id=${id}`, { cache: "no-store" }); const j = await r.json(); if (j?.ok) setData(j.data); }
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

  function goToLogin() {
    const target = new URLSearchParams();
    if (isSeries) { target.set("s", String(seasonNum)); target.set("e", String(episodeNum)); }
    const qs = target.toString();
    router.push(`/login?next=${encodeURIComponent(`${pagePath}${qs ? `?${qs}` : ""}`)}`);
  }

  function handleServerChange(name: string) {
    const serverId = bingeServerIdByName(name);
    if (serverId) activeServerRef.current = serverId;
  }

  async function findDubbing() {
    if (dubbingLoading) return;
    if (!authenticated) { goToLogin(); return; }
    const requestId = ++findSeq.current;
    probeAbortRef.current?.abort();
    const controller = new AbortController();
    probeAbortRef.current = controller;
    setDubbingLoading(true);
    setDubbingError(null);
    try {
      const res = await fetch('/api/player/dubbing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: playerType(kind), id, action: 'find' }),
        cache: 'no-store',
      });
      const json = await res.json().catch(() => null);
      if (requestId !== findSeq.current) return;
      if (res.status === 401) { goToLogin(); return; }
      if (!json?.ok) {
        setDubbingServer(null);
        setDubbingError(typeof json?.error === "string" ? json.error : "Não foi possível procurar a dublagem agora. Tente novamente.");
        return;
      }
      const server = json?.data?.server;
      if (!server?.id || !server?.name) {
        setDubbingServer(null);
        setDubbingError("Não foi possível procurar a dublagem agora. Tente novamente.");
        return;
      }
      let chosen = { id: Number(server.id), name: String(server.name) };
      const candidates: number[] = Array.isArray(json?.data?.candidates)
        ? json.data.candidates.filter((n: unknown): n is number => typeof n === 'number' && Number.isInteger(n))
        : [];
      const embedBase = typeof json?.data?.embedBase === 'string' ? json.data.embedBase : '';
      if (candidates.length && embedBase) {
        const available = await probeBingeServer({
          baseUrl: embedBase,
          kind: playerType(kind),
          id,
          season: isSeries ? seasonNum : undefined,
          episode: isSeries ? episodeNum : undefined,
          candidates,
          signal: controller.signal,
        });
        if (requestId !== findSeq.current || controller.signal.aborted) return;
        if (available && bingeServerById(available.id)) {
          chosen = { id: available.id, name: available.name };
        }
      }
      setDubbingServer(chosen);
    } catch {
      if (requestId === findSeq.current) {
        setDubbingServer(null);
        setDubbingError("Não foi possível procurar a dublagem agora. Tente novamente.");
      }
    } finally {
      if (probeAbortRef.current === controller) probeAbortRef.current = null;
      if (requestId === findSeq.current) setDubbingLoading(false);
    }
  }

  function play(s = seasonNum, e = episodeNum, dubbingServerId?: number) {
    // Sem conta: manda para o login e volta direto para este título já tocando.
    if (!authenticated) {
      const target = new URLSearchParams();
      if (isSeries) { target.set('s', String(s)); target.set('e', String(e)); }
      target.set('play', '1');
      router.push(`/login?next=${encodeURIComponent(`${pagePath}?${target.toString()}`)}`);
      return;
    }
    if (dubbingServerId) {
      setPlayerServerId(dubbingServerId);
      setDubbingFlow(true);
      activeServerRef.current = dubbingServerId;
      confirmedRef.current = "";
    } else {
      setPlayerServerId(undefined);
      setDubbingFlow(false);
    }
    setSeasonNum(s); setEpisodeNum(e); setShowPlayer(true);
    const qs = new URLSearchParams();
    if (isSeries) { qs.set("s", String(s)); qs.set("e", String(e)); }
    qs.set("play", "1");
    router.replace(`${pagePath}?${qs.toString()}`, { scroll: false });
    add({ id, kind, title, poster: data?.poster_path || undefined, backdrop: data?.backdrop_path || undefined, season: isSeries ? s : undefined, episode: isSeries ? e : undefined, progress: 0 });
    setTimeout(() => playerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  }

  function playDubbed() {
    if (!dubbingServer || dubbingLoading) return;
    play(seasonNum, episodeNum, dubbingServer.id);
  }

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative min-h-[58vh] md:min-h-[68vh] flex items-end overflow-hidden">
        <div className="absolute inset-0 bg-bg">
          {backdrop ? <Image src={backdrop} alt={title} fill priority unoptimized className="object-cover opacity-60" /> : <div className="absolute inset-0 bg-bg-soft" />}
          <div className="absolute inset-0 bg-gradient-to-r from-bg via-bg/80 to-bg/15" />
          <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/35 to-transparent" />
        </div>
        <div className="container-app relative pt-28 pb-10 md:pb-12">
          <Link href={`/${kind === "filme" ? "filmes" : kind === "serie" ? "series" : kind === "anime" ? "animes" : "doramas"}`} className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text mb-5 transition-colors">
            <ChevronLeft size={16} /> Voltar para {kindLabel(kind).toLowerCase()}s
          </Link>
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start">
            <div className="poster-frame hidden sm:block w-40 md:w-52 shrink-0 bg-bg-card">
              {poster ? <Image src={poster} alt={title} width={400} height={600} unoptimized className="w-full h-auto object-cover" /> : <div className="aspect-[2/3] grid place-items-center text-text-dim"><Clapperboard size={36} /></div>}
            </div>
            <div className="max-w-2xl">
              <p className="eyebrow mb-2.5 text-brand-light">{kindLabel(kind)}</p>
              <h1 className="font-display text-3xl font-extrabold leading-[1.04] tracking-[-0.035em] text-text sm:text-4xl md:text-5xl">{title}</h1>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-text-muted">
                {rating && <span className="inline-flex items-center gap-1 font-semibold text-amber-300"><Star size={13} className="fill-amber-300" /> {rating}</span>}
                {year && <span className="inline-flex items-center gap-1.5"><Calendar size={13} /> {year}</span>}
                {runtime && <span className="inline-flex items-center gap-1.5"><Clock size={13} /> {runtime}</span>}
                {isSeries && data?.number_of_seasons ? <span>{data.number_of_seasons} temporada{data.number_of_seasons > 1 ? "s" : ""}</span> : null}
              </div>
              {genres.length > 0 && <div className="flex flex-wrap gap-2 mt-4">{genres.map(g => <span key={g} className="rounded-lg border border-line bg-bg-card px-2.5 py-1 text-[11px] text-text-muted">{g}</span>)}</div>}
              {isDubbed && (
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-line bg-bg-card px-2.5 py-1 text-[12px] font-medium text-text-muted">
                  <Languages size={13} /> Dublado em português
                </div>
              )}
              {savedPos > 60 && (
                <p className="mt-3 text-[13px] text-text-muted">
                  Você parou em {Math.floor(savedPos / 60)}:{String(savedPos % 60).padStart(2, '0')}. O player continua daí.
                </p>
              )}
              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-text-muted">{overview}</p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button onClick={() => play()} className="btn-primary px-6 py-3 text-[15px]"><Play size={18} className="fill-current" /> {isSeries ? "Assistir agora" : "Assistir"}</button>
                <button
                  type="button"
                  onClick={findDubbing}
                  disabled={dubbingLoading}
                  className="btn-ghost disabled:opacity-60"
                >
                  {dubbingLoading ? <Loader2 size={17} className="animate-spin" /> : <Languages size={17} />}
                  {dubbingLoading ? "Procurando dublagem…" : "Achar dublagem em português"}
                </button>
                {authenticated && (
                  <button onClick={() => toggle({ id, kind, title, poster: data?.poster_path || undefined, backdrop: data?.backdrop_path || undefined })} className="btn-ghost">
                    {inList ? <><Check size={18} className="text-brand-light" /> Na minha lista</> : <><Plus size={18} /> Minha lista</>}
                  </button>
                )}
              </div>
              {(dubbingServer || dubbingError) && (
                <div className="mt-4 flex max-w-xl flex-wrap items-center gap-3 rounded-xl border border-line bg-bg-card px-4 py-3">
                  {dubbingServer ? (
                    <>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-dim">Dublagem em português</p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-text">
                          <Server size={14} className="text-brand-light" />
                          Servidor {dubbingServer.name}
                        </p>
                      </div>
                      <button type="button" onClick={playDubbed} className="btn-primary ml-auto px-4 py-2 text-sm">
                        <Play size={15} className="fill-current" /> Assistir dublado
                      </button>
                    </>
                  ) : (
                    <p className="text-[13px] text-text-muted">{dubbingError}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Player */}
      <section ref={playerRef} className="container-app py-8 md:py-10 scroll-mt-24">
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <p className="eyebrow mb-2 text-brand-light">Player</p>
            <h2 className="font-display text-xl font-bold tracking-[-0.025em] text-text md:text-2xl">{showPlayer ? (isSeries ? `T${seasonNum} · E${episodeNum}` : "Reproduzindo") : "Pronto para assistir"}</h2>
            <p className="text-sm text-text-muted mt-1">{isSeries ? "Selecione uma temporada e episódio abaixo." : "Toque em assistir para começar."}</p>
          </div>
        </div>
        {showPlayer ? (
          <MediaPlayer
            type={playerType(kind)}
            id={id}
            season={isSeries ? seasonNum : undefined}
            episode={isSeries ? episodeNum : undefined}
            title={title}
            serverId={playerServerId}
            onServerChange={handleServerChange}
            onProgress={reportProgress}
            onEnded={() => { void markWatched(isSeries ? seasonNum : undefined, isSeries ? episodeNum : undefined); }}
          />
        ) : (
          <div className="surface p-10 md:p-16 text-center">
            <div className="w-14 h-14 mx-auto rounded-full bg-brand/15 border border-brand/30 grid place-items-center mb-4">
              <Play size={24} className="text-brand-light fill-brand-light ml-0.5" />
            </div>
            <h3 className="text-text font-semibold text-lg">Comece a assistir</h3>
            <p className="text-text-muted text-sm mt-2 max-w-md mx-auto">Clique em &quot;Assistir&quot; para carregar o player com o conteúdo solicitado.</p>
            <button onClick={() => play()} className="btn-primary mt-6 mx-auto"><Play size={18} className="fill-current" /> Assistir</button>
          </div>
        )}
      </section>

      {/* Episodes */}
      {isSeries && (
        <section className="container-app pb-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <div>
              <p className="eyebrow mb-2 text-brand-light">Episódios</p>
              <h2 className="font-display text-xl font-bold tracking-[-0.025em] text-text md:text-2xl">Temporadas &amp; episódios</h2>
            </div>
            {seasons.length > 0 && (
              <div className="flex items-center gap-2">
                <label htmlFor="season" className="text-sm text-text-muted">Temporada</label>
                <select id="season" value={seasonNum} onChange={(e) => { const v = Number(e.target.value); setSeasonNum(v); setEpisodeNum(1); }} className="bg-bg-card border border-line rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-brand/60">
                  {seasons.map((s) => <option key={s.id} value={s.season_number}>{s.name || `Temporada ${s.season_number}`}</option>)}
                </select>
              </div>
            )}
          </div>

          {loadingSeason ? (
            <div className="grid gap-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-24 rounded-[14px] skeleton" />)}</div>
          ) : seasonData?.episodes?.length ? (
            <div className="grid gap-3">
              {seasonData.episodes.map((ep) => {
                const active = ep.episode_number === episodeNum && seasonNum === (seasonData.season_number || seasonNum);
                const seen = watchedKeys.has(`${kind}:${id}:${seasonNum}:${ep.episode_number}`);
                return (
                  <button key={ep.id} onClick={() => play(seasonNum, ep.episode_number)} className={cn("group flex gap-4 p-3 rounded-[14px] border text-left transition w-full", active ? "bg-brand/10 border-brand/40" : "bg-bg-card border-line hover:bg-bg-hover")}>
                    <div className="relative w-36 sm:w-44 aspect-video rounded-lg overflow-hidden bg-surface-2 shrink-0">
                      {ep.still_path ? <Image src={imgUrl(ep.still_path, "w500")!} alt={ep.name} fill unoptimized className="object-cover" /> : <div className="absolute inset-0 grid place-items-center text-text-dim"><Play size={20} /></div>}
                      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition grid place-items-center"><span className="w-10 h-10 rounded-full bg-black/70 ring-1 ring-white/25 grid place-items-center"><Play size={16} className="fill-white text-white ml-0.5" /></span></div>
                      <span className="absolute bottom-1.5 left-1.5 text-[10px] font-semibold bg-black/70 text-white px-1.5 py-0.5 rounded">E{ep.episode_number}</span>
                    </div>
                    <div className="min-w-0 py-1">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className={cn("font-semibold text-sm sm:text-base line-clamp-1", active ? "text-brand-light" : "text-text")}>{ep.episode_number}. {ep.name || `Episódio ${ep.episode_number}`}</h3>
                        {ep.runtime ? <span className="text-xs text-text-dim shrink-0">{ep.runtime} min</span> : null}
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        {seen && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-line bg-bg-hover px-2 py-0.5 text-[10px] font-semibold text-text-muted"><CheckCircle2 size={11} /> Visto</span>
                        )}
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(ev) => { ev.stopPropagation(); ev.preventDefault(); void markWatched(seasonNum, ep.episode_number); }}
                          onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.stopPropagation(); ev.preventDefault(); void markWatched(seasonNum, ep.episode_number); } }}
                          className="cursor-pointer rounded-md border border-line px-2 py-0.5 text-[10px] text-text-muted transition hover:bg-bg-hover hover:text-text"
                        >
                          {seen ? 'Desmarcar' : 'Já assisti'}
                        </span>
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
              <p className="text-sm text-text-dim mt-1">Você ainda pode assistir pelo player acima.</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
