"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Play, Tv, Radio, CalendarDays, Clapperboard } from "lucide-react";
import { HeroBanner, HeroItem } from "@/components/media/HeroBanner";
import { CarouselItem, MediaCarousel } from "@/components/media/MediaCarousel";
import { MediaCard } from "@/components/media/MediaCard";
import { RowSkeleton, HeroSkeleton } from "@/components/media/Skeletons";
import { useHistory } from "@/hooks/useHistory";
import { usePlayerSettings } from "@/hooks/usePlayerSettings";
import { imgUrl } from "@/lib/utils";
import { isAdultText, isAdultChannel } from "@/lib/adult";
import { PROVIDERS } from "@/lib/providers";
import { TmdbDetails, Channel, SportEvent, CalendarItem } from "@/types";

type CardItem = { id: string; title: string; image?: string; rating?: number; year?: string; href: string; badge?: string };

function mapDetail(d: TmdbDetails, kind: "filme" | "serie" | "anime" | "dorama"): CardItem {
  const title = d.title || d.name || "Sem título";
  const year = (d.release_date || d.first_air_date || "").slice(0, 4);
  return { id: String(d.id), title, image: imgUrl(d.poster_path, "w500") || undefined, rating: d.vote_average, year, href: `/${kind === "filme" ? "filmes" : kind === "serie" ? "series" : kind === "anime" ? "animes" : "doramas"}/${d.id}`, badge: kind.toUpperCase() };
}

async function enrich(kind: "filme" | "serie" | "anime" | "dorama", ids: string[], take = 14): Promise<CardItem[]> {
  const pick = ids.slice(0, take);
  const results = await Promise.allSettled(pick.map(async (id) => {
    const r = await fetch(`/api/tmdb/details?kind=${kind}&id=${encodeURIComponent(id)}`, { cache: "no-store" });
    const j = await r.json();
    if (j?.ok && j.data) return mapDetail(j.data as TmdbDetails, kind);
    const label = kind === "filme" ? "Filme" : kind === "serie" ? "Série" : kind === "anime" ? "Anime" : "Dorama";
    const baseHref = (x: string) => `/${kind === "filme" ? "filmes" : kind === "serie" ? "series" : kind === "anime" ? "animes" : "doramas"}/${x}`;
    return { id, title: `${label} #${id}`, href: baseHref(id), badge: kind.toUpperCase() } as CardItem;
  }));
  return results.map((r, i) => (r.status === "fulfilled" ? r.value : { id: pick[i], title: `${kind === "filme" ? "Filme" : kind === "serie" ? "Série" : kind === "anime" ? "Anime" : "Dorama"} #${pick[i]}`, href: `/${kind === "filme" ? "filmes" : kind === "serie" ? "series" : kind === "anime" ? "animes" : "doramas"}/${pick[i]}`, badge: kind.toUpperCase() }));
}

function SectionHead({ title, href, icon }: { title: string; href?: string; icon?: React.ReactNode }) {
  return (
    <div className="container-app flex items-end justify-between mb-4">
      <h2 className="text-xl md:text-2xl font-extrabold tracking-tight flex items-center gap-2">{icon}{title}</h2>
      {href && <Link href={href} className="text-sm text-text-muted hover:text-white inline-flex items-center gap-1 transition">Ver tudo <ChevronRight size={16} /></Link>}
    </div>
  );
}

type ContinueCard = { key: string; id: string; title: string; image?: string; href: string; kind: "filme" | "serie" | "anime" | "dorama"; progress?: number; subtitle?: string };

export default function Home() {
  const { items: history } = useHistory();
  const { settings } = usePlayerSettings();
  const [hero, setHero] = useState<HeroItem | null>(null);
  const [movies, setMovies] = useState<CardItem[]>([]);
  const [series, setSeries] = useState<CardItem[]>([]);
  const [animes, setAnimes] = useState<CardItem[]>([]);
  const [doramas, setDoramas] = useState<CardItem[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [events, setEvents] = useState<SportEvent[]>([]);
  const [calendar, setCalendar] = useState<CalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [continueCards, setContinueCards] = useState<ContinueCard[]>([]);
  const [provider, setProvider] = useState<number | "">("");
  const [provKind, setProvKind] = useState<"movie" | "tv">("movie");
  const [provItems, setProvItems] = useState<(CardItem & { kind: "filme" | "serie" | "anime" | "dorama" })[]>([]);
  const [provLoading, setProvLoading] = useState(false);
  const hideAdult = settings.hideAdult;

  useEffect(() => {
    let alive = true;
    async function loadContinue() {
      const baseHref = (kind: string, id: string) => `/${kind === "filme" ? "filmes" : kind === "serie" ? "series" : kind === "anime" ? "animes" : "doramas"}/${id}`;
      const items = history.filter((h): h is typeof h & { kind: "filme" | "serie" | "anime" | "dorama" } => ["filme", "serie", "anime", "dorama"].includes(h.kind)).slice(0, 12);
      const base: ContinueCard[] = items.map((h) => {
        const rawImg = h.poster || h.backdrop;
        const hasTitle = !!h.title && !/^(Carregando|Filme #|Série #|Serie #|Anime #|Dorama #)/.test(h.title);
        const label = h.kind === "filme" ? "Filme" : h.kind === "serie" ? "Série" : h.kind === "anime" ? "Anime" : "Dorama";
        const title = hasTitle ? h.title : `${label} #${h.id}`;
        const image = rawImg ? (imgUrl(rawImg, "w500") || rawImg) : undefined;
        const href = h.href || baseHref(h.kind, h.id) + (h.season ? `?s=${h.season}&e=${h.episode || 1}&play=1` : "?play=1");
        return { key: `${h.kind}-${h.id}-${h.season || 0}-${h.episode || 0}`, id: h.id, title, image, href, kind: h.kind, progress: h.progress, subtitle: h.season ? `T${h.season} · E${h.episode || 1}` : undefined };
      });
      if (!alive) return;
      setContinueCards(base);
      const missing = base.filter((c) => !c.image || c.title.endsWith(`#${c.id}`));
      if (missing.length === 0) return;
      const enriched = await Promise.all(base.map(async (c) => {
        if (c.image && !c.title.endsWith(`#${c.id}`)) return c;
        try {
          const r = await fetch(`/api/tmdb/details?kind=${c.kind}&id=${encodeURIComponent(c.id)}`, { cache: "no-store" });
          const j = await r.json();
          if (!j?.ok || !j.data) return c;
          const d = j.data as TmdbDetails;
          const title = d.title || d.name || c.title;
          const rawImg = d.poster_path || d.backdrop_path || "";
          const image = imgUrl(rawImg, "w500") || c.image;
          const params = new URLSearchParams();
          if (title) params.set("title", title);
          if (rawImg) params.set("poster", rawImg);
          if (c.kind !== "filme" && c.subtitle) { const m = c.subtitle.match(/T(\d+) · E(\d+)/); if (m) { params.set("s", m[1]); params.set("e", m[2]); } }
          const href = `${baseHref(c.kind, c.id)}${params.toString() ? `?${params.toString()}` : ""}`;
          return { ...c, title, image, href };
        } catch { return c; }
      }));
      if (alive) setContinueCards(enriched);
    }
    void loadContinue();
    return () => { alive = false; };
  }, [history]);

  useEffect(() => {
    if (!provider) { setProvItems([]); return; }
    let alive = true;
    setProvLoading(true);
    fetch(`/api/tmdb/discover?provider=${encodeURIComponent(provider)}&kind=${provKind}&page=1`, { cache: "no-store" })
      .then(r => r.json())
      .then(j => {
        if (!alive) return;
        const list = Array.isArray(j?.data) ? j.data : [];
        const kind = (provKind === "movie" ? "filme" : "serie") as "filme" | "serie";
        const mapped = list
          .map((d: TmdbDetails) => ({ ...mapDetail(d, kind), kind }))
          .filter((c) => !hideAdult || !isAdultText(c.title));
        setProvItems(mapped);
      })
      .catch(() => { if (alive) setProvItems([]); })
      .finally(() => { if (alive) setProvLoading(false); });
    return () => { alive = false; };
  }, [provider, provKind, hideAdult]);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const [mRes, sRes, aRes, dRes, cRes, eRes, calRes] = await Promise.all([
          fetch("/api/superflix/catalog?category=filme&limit=18"),
          fetch("/api/superflix/catalog?category=serie&limit=14"),
          fetch("/api/superflix/catalog?category=anime&limit=14"),
          fetch("/api/superflix/catalog?category=dorama&limit=14"),
          fetch("/api/superflix/canais?limit=18"),
          fetch("/api/superflix/eventos?limit=8"),
          fetch("/api/superflix/calendario"),
        ]);
        const [mJ, sJ, aJ, dJ, cJ, eJ, calJ] = await Promise.all([mRes.json(), sRes.json(), aRes.json(), dRes.json(), cRes.json(), eRes.json(), calRes.json()]);
        const mIds: string[] = mJ.data || [];
        const sIds: string[] = sJ.data || [];
        const aIds: string[] = aJ.data || [];
        const dIds: string[] = dJ.data || [];

        const heroId = mIds[Math.floor(Math.random() * Math.min(12, mIds.length || 1))] || mIds[0];
        const [heroD, mCards, sCards, aCards, dCards] = await Promise.all([
          heroId ? fetch(`/api/tmdb/details?kind=filme&id=${heroId}`, { cache: "no-store" }).then(r => r.json()).catch(() => null) : null,
          enrich("filme", mIds, 14),
          enrich("serie", sIds, 14),
          enrich("anime", aIds, 14),
          enrich("dorama", dIds, 14),
        ]);
        if (!alive) return;
        if (heroD?.ok && heroD.data) {
          const d: TmdbDetails = heroD.data;
          setHero({ id: String(d.id), title: d.title || d.name || "Destaque", overview: d.overview, backdrop: imgUrl(d.backdrop_path, "original") || undefined, poster: imgUrl(d.poster_path, "w500") || undefined, rating: d.vote_average, year: (d.release_date || d.first_air_date || "").slice(0, 4), kind: "filme" });
        } else if (heroId) {
          setHero({ id: String(heroId), title: `Filme #${heroId}`, overview: "Explore este título no catálogo.", kind: "filme" });
        }
        setMovies(mCards); setSeries(sCards); setAnimes(aCards); setDoramas(dCards);
        setChannels(cJ.data || []);
        setEvents(eJ.data || []);
        setCalendar((calJ.data || []).slice(0, 12));
      } finally { if (alive) setLoading(false); }
    }
    load();
    return () => { alive = false; };
  }, []);

  return (
    <div className="pb-10">
      {loading && !hero ? <HeroSkeleton /> : hero ? <HeroBanner item={hero} /> : null}

      {continueCards.length > 0 && (
        <section className="py-6">
          <SectionHead title="Continuar assistindo" icon={<Play size={20} className="text-brand" />} />
          <MediaCarousel>
            {continueCards.map((h) => (
              <CarouselItem key={h.key}>
                <MediaCard id={h.id} title={h.title} image={h.image} href={h.href} kind={h.kind} progress={h.progress} subtitle={h.subtitle} />
              </CarouselItem>
            ))}
          </MediaCarousel>
        </section>
      )}

      <section className="py-8">
        <div className="container-app mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-xl md:text-2xl font-extrabold tracking-tight flex items-center gap-2"><Clapperboard size={20} className="text-brand" />Explorar por provedor</h2>
            <p className="text-sm text-text-muted mt-1">Escolha um serviço para ver apenas títulos disponíveis nele.</p>
          </div>
          {provider && (
            <div className="flex items-center gap-2 bg-white/5 border border-line rounded-lg p-1 w-fit">
              <button onClick={() => setProvKind("movie")} className={`px-3 py-1.5 text-xs font-semibold rounded-md transition ${provKind === "movie" ? "bg-brand text-white" : "text-text-muted hover:text-white"}`}>Filmes</button>
              <button onClick={() => setProvKind("tv")} className={`px-3 py-1.5 text-xs font-semibold rounded-md transition ${provKind === "tv" ? "bg-brand text-white" : "text-text-muted hover:text-white"}`}>Séries</button>
            </div>
          )}
        </div>
        <div className="container-app">
          <div className="flex flex-wrap gap-3">
            {PROVIDERS.map((p) => {
              const active = provider === p.id;
              return (
                <button key={p.id} onClick={() => setProvider(active ? "" : p.id)}
                  className={`group flex items-center gap-3 px-4 py-3 rounded-xl border transition min-w-[150px] ${active ? "bg-brand/15 border-brand/60 text-white shadow-[0_0_0_1px_rgba(229,9,20,0.25)]" : "bg-white/[0.03] border-line text-text-muted hover:text-white hover:border-white/20 hover:bg-white/[0.06]"}`}>
                  <span className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-black tracking-tight ${active ? "bg-brand text-white" : "bg-white/8 text-white/90"}`}>{p.short}</span>
                  <span className="text-sm font-semibold">{p.name}</span>
                </button>
              );
            })}
          </div>
          {provider && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-text-muted">{provLoading ? "Carregando títulos..." : `${provItems.length} títulos encontrados`}{provider ? ` em ${PROVIDERS.find(p=>p.id===provider)?.name}` : ""}</p>
                <button onClick={() => setProvider("")} className="text-xs text-text-muted hover:text-white underline underline-offset-2">Limpar filtro</button>
              </div>
              {provLoading ? <RowSkeleton /> : provItems.length > 0 ? (
                <MediaCarousel>
                  {provItems.map((m) => (
                    <CarouselItem key={`prov-${m.id}`} className="basis-[42%] sm:basis-[28%] md:basis-[22%] lg:basis-[16%] xl:basis-[14%]">
                      <MediaCard {...m} />
                    </CarouselItem>
                  ))}
                </MediaCarousel>
              ) : (
                <div className="surface p-6 text-center text-text-muted text-sm">Nenhum título encontrado para este provedor no momento.</div>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="py-6">
        <SectionHead title="Filmes em destaque" href="/filmes" icon={<span className="w-1.5 h-6 bg-brand rounded-full inline-block" />} />
        {loading && movies.length === 0 ? <RowSkeleton /> : (
          <MediaCarousel>{movies.filter(m => !hideAdult || !isAdultText(m.title)).map(m => <CarouselItem key={m.id}><MediaCard {...m} kind="filme" /></CarouselItem>)}</MediaCarousel>
        )}
      </section>

      <section className="py-6 bg-surface/30 border-y border-line/60">
        <SectionHead title="Séries em destaque" href="/series" icon={<span className="w-1.5 h-6 bg-sky-400 rounded-full inline-block" />} />
        {loading && series.length === 0 ? <RowSkeleton /> : (
          <MediaCarousel>{series.filter(m => !hideAdult || !isAdultText(m.title)).map(m => <CarouselItem key={m.id}><MediaCard {...m} kind="serie" /></CarouselItem>)}</MediaCarousel>
        )}
      </section>

      <section className="py-6">
        <SectionHead title="Animes em destaque" href="/animes" icon={<span className="w-1.5 h-6 bg-pink-400 rounded-full inline-block" />} />
        {loading && animes.length === 0 ? <RowSkeleton /> : (
          <MediaCarousel>{animes.filter(m => !hideAdult || !isAdultText(m.title)).map(m => <CarouselItem key={m.id}><MediaCard {...m} kind="anime" /></CarouselItem>)}</MediaCarousel>
        )}
      </section>

      <section className="py-6">
        <SectionHead title="Doramas em destaque" href="/doramas" icon={<span className="w-1.5 h-6 bg-amber-400 rounded-full inline-block" />} />
        {loading && doramas.length === 0 ? <RowSkeleton /> : (
          <MediaCarousel>{doramas.filter(m => !hideAdult || !isAdultText(m.title)).map(m => <CarouselItem key={m.id}><MediaCard {...m} kind="dorama" /></CarouselItem>)}</MediaCarousel>
        )}
      </section>

      <section className="py-8">
        <SectionHead title="Canais ao vivo" href="/canais" icon={<Tv size={20} className="text-brand" />} />
        <div className="container-app grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {channels.filter((ch) => !hideAdult || !isAdultChannel(ch)).slice(0, 12).map((ch) => (
            <Link key={ch.id} href={`/canais?canal=${encodeURIComponent(ch.id)}`} className="surface group p-4 flex flex-col items-center gap-3 hover:border-brand/40 transition">
              <div className="w-full aspect-video rounded-lg bg-black/40 border border-line/60 flex items-center justify-center overflow-hidden p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {ch.logo_url ? <img src={ch.logo_url} alt={ch.name} className="max-w-full max-h-full object-contain opacity-90 group-hover:opacity-100 transition" loading="lazy" /> : <Tv className="text-text-muted" />}
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold truncate w-full">{ch.name}</p>
                <p className="text-[11px] text-text-muted truncate">{ch.category || "Ao vivo"}</p>
              </div>
            </Link>
          ))}
          {channels.length === 0 && !loading && <p className="text-text-muted col-span-full">Nenhum canal disponível no momento.</p>}
        </div>
      </section>

      <section className="py-8 bg-surface/30 border-y border-line/60">
        <SectionHead title="Eventos esportivos" href="/eventos" icon={<Radio size={20} className="text-rose-400" />} />
        <div className="container-app grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {events.slice(0, 8).map((ev, idx) => (
            <Link key={ev.id || idx} href="/eventos" className="surface group overflow-hidden hover:border-brand/40 transition">
              <div className="aspect-[16/9] bg-black/40 relative overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {ev.event_logo || ev.image || ev.thumbnail ? <img src={ev.event_logo || ev.image || ev.thumbnail} alt={ev.name} className="w-full h-full object-cover opacity-90 group-hover:scale-[1.02] transition duration-500" loading="lazy" /> : <div className="w-full h-full flex items-center justify-center text-text-muted"><Radio size={28} /></div>}
                <div className="absolute top-2 left-2"><span className="badge-live">AO VIVO</span></div>
              </div>
              <div className="p-4">
                <p className="text-[11px] text-brand-light font-semibold uppercase tracking-wide truncate">{ev.sport || "Evento"}</p>
                <h3 className="font-semibold mt-1 line-clamp-2">{ev.name || ev.title || "Evento esportivo"}</h3>
                <p className="text-xs text-text-muted mt-2 line-clamp-1">{(() => { const c = ev.channels?.[0]; const name = c && typeof c === "object" ? (c as { name?: string }).name : typeof c === "string" ? c : ""; return name ? `Canal: ${name}` : "Transmissão disponível"; })()}</p>
              </div>
            </Link>
          ))}
          {events.length === 0 && !loading && <p className="text-text-muted col-span-full">Nenhum evento no momento.</p>}
        </div>
      </section>

      <section className="py-8">
        <SectionHead title="Calendário de lançamentos" href="/calendario" icon={<CalendarDays size={20} className="text-amber-300" />} />
        <div className="container-app grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {calendar.slice(0, 9).map((item, idx) => {
            const title = item.title || item.name || "Lançamento";
            const kind = item.type === "movie" ? "filme" : "serie";
            const href = item.tmdb_id ? `/${kind === "filme" ? "filmes" : "series"}/${item.tmdb_id}` : "/calendario";
            return (
              <Link key={`${item.tmdb_id}-${idx}`} href={href} className="surface p-4 flex gap-4 hover:border-brand/40 transition">
                <div className="w-14 h-20 rounded-md bg-white/5 border border-line overflow-hidden shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {item.poster ? <img src={imgUrl(item.poster, "w342") || item.poster} alt={title} className="w-full h-full object-cover" loading="lazy" /> : null}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-brand-light font-semibold uppercase tracking-wide">{kind === "filme" ? "Filme" : "Série"}</p>
                  <h3 className="font-semibold truncate">{title}</h3>
                  <p className="text-xs text-text-muted mt-1">
                    {item.season ? `T${item.season}` : ""}{item.number ? ` · E${item.number}` : ""}
                    {item.episode ? ` — ${item.episode}` : ""}
                  </p>
                  <p className="text-[11px] text-text-muted mt-2">{item.air_date || item.date || ""}</p>
                </div>
              </Link>
            );
          })}
          {calendar.length === 0 && !loading && <p className="text-text-muted col-span-full">Nenhum lançamento encontrado.</p>}
        </div>
      </section>
    </div>
  );
}
