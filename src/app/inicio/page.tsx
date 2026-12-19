"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Tv, Radio } from "lucide-react";
import { HeroBanner, HeroItem } from "@/components/media/HeroBanner";
import { CarouselItem, MediaCarousel } from "@/components/media/MediaCarousel";
import { MediaCard } from "@/components/media/MediaCard";
import { RowSkeleton, HeroSkeleton } from "@/components/media/Skeletons";
import { useHistory } from "@/hooks/useHistory";
import { usePlayerSettings } from "@/hooks/usePlayerSettings";
import { imgUrl } from "@/lib/utils";
import { isAdultText, isAdultChannel } from "@/lib/adult";
import { TmdbDetails, Channel, SportEvent, CalendarItem } from "@/types";

type CardItem = { id: string; title: string; image?: string; rating?: number; year?: string; href: string; badge?: string; kind: "filme" | "serie" | "anime" | "dorama" };

function mapDetail(d: TmdbDetails, kind: "filme" | "serie" | "anime" | "dorama"): CardItem {
  const title = d.title || d.name || "Sem título";
  const year = (d.release_date || d.first_air_date || "").slice(0, 4);
  return { id: String(d.id), title, kind, image: imgUrl(d.poster_path, "w500") || undefined, rating: d.vote_average, year, href: `/${kind === "filme" ? "filmes" : kind === "serie" ? "series" : kind === "anime" ? "animes" : "doramas"}/${d.id}`, badge: kind.toUpperCase() };
}

async function enrich(kind: "filme" | "serie" | "anime" | "dorama", ids: string[], take = 14): Promise<CardItem[]> {
  const pick = ids.slice(0, take);
  const results = await Promise.allSettled(pick.map(async (id) => {
    const r = await fetch(`/api/tmdb/details?kind=${kind}&id=${encodeURIComponent(id)}`, { cache: "no-store" });
    const j = await r.json();
    if (j?.ok && j.data) return mapDetail(j.data as TmdbDetails, kind);
    const label = kind === "filme" ? "Filme" : kind === "serie" ? "Série" : kind === "anime" ? "Anime" : "Dorama";
    const baseHref = (x: string) => `/${kind === "filme" ? "filmes" : kind === "serie" ? "series" : kind === "anime" ? "animes" : "doramas"}/${x}`;
    return { id, title: `${label} #${id}`, kind, href: baseHref(id), badge: kind.toUpperCase() } as CardItem;
  }));
  return results.map((r, i) => (r.status === "fulfilled" ? r.value : { id: pick[i], kind, title: `${kind === "filme" ? "Filme" : kind === "serie" ? "Série" : kind === "anime" ? "Anime" : "Dorama"} #${pick[i]}`, href: `/${kind === "filme" ? "filmes" : kind === "serie" ? "series" : kind === "anime" ? "animes" : "doramas"}/${pick[i]}`, badge: kind.toUpperCase() }));
}

function SectionHead({ title, eyebrow, href }: { title: string; eyebrow: string; href?: string }) {
  return (
    <div className="container-app mb-4 flex items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="eyebrow mb-1.5 text-brand-light">{eyebrow}</p>
        <h2 className="section-title truncate">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="group inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-text-muted transition-colors hover:text-white">
          Ver tudo <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

type ContinueCard = { key: string; id: string; title: string; image?: string; href: string; kind: "filme" | "serie" | "anime" | "dorama"; progress?: number; subtitle?: string };

export default function InicioPage() {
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
  const [serverCards, setServerCards] = useState<ContinueCard[]>([]);
  const [lists, setLists] = useState<{ id: string; title: string; note: string; cards: CardItem[] }[]>([]);
  const [dubbedSet, setDubbedSet] = useState<Set<string>>(new Set());
  const hideAdult = settings.hideAdult;

  // Continuar assistindo vindo do servidor (funciona em qualquer aparelho).
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await fetch('/api/library/progress', { cache: 'no-store' });
        if (!r.ok) return;
        const j = await r.json();
        if (!alive || !j?.ok || !Array.isArray(j.data)) return;
        const baseHref = (k: string, id: string) => `/${k === 'filme' ? 'filmes' : k === 'serie' ? 'series' : k === 'anime' ? 'animes' : 'doramas'}/${id}`;
        const cards: ContinueCard[] = j.data
          .filter((e: { position: number; duration: number }) => !e.duration || e.position / e.duration < 0.95)
          .slice(0, 12)
          .map((e: { kind: 'filme' | 'serie' | 'anime' | 'dorama'; id: string; title?: string; poster?: string; season?: number; episode?: number; position: number; duration: number }) => {
            const pct = e.duration > 0 ? Math.min(99, Math.round((e.position / e.duration) * 100)) : 0;
            const qs = new URLSearchParams();
            if (e.season) { qs.set('s', String(e.season)); qs.set('e', String(e.episode || 1)); }
            qs.set('play', '1');
            return {
              key: `srv-${e.kind}-${e.id}`,
              id: e.id,
              title: e.title || `${e.kind === 'filme' ? 'Filme' : e.kind === 'serie' ? 'Série' : e.kind === 'anime' ? 'Anime' : 'Dorama'} #${e.id}`,
              image: e.poster ? imgUrl(e.poster, 'w500') || e.poster : undefined,
              href: `${baseHref(e.kind, e.id)}?${qs.toString()}`,
              kind: e.kind,
              progress: pct,
              subtitle: e.season ? `T${e.season} · E${e.episode || 1}` : undefined,
            };
          });
        if (alive) setServerCards(cards);
      } catch { /* sem conta: segue lista local */ }
    })();
    return () => { alive = false; };
  }, []);

  // Listas do editor, com curadoria escrita a mao.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await fetch('/api/curadoria');
        const j = await r.json();
        if (!alive || !j?.ok) return;
        if (Array.isArray(j.data?.dubbed)) {
          setDubbedSet(new Set(j.data.dubbed.map((d: { kind: string; id: string }) => `${d.kind}:${d.id}`)));
        }
        if (!Array.isArray(j.data?.lists)) return;
        const built = await Promise.all(
          j.data.lists.map(async (l: { id: string; title: string; note: string; items: { kind: 'filme' | 'serie' | 'anime' | 'dorama'; id: string }[] }) => {
            const cards = (await Promise.all(l.items.map(async (it) => {
              try {
                const res = await fetch(`/api/tmdb/details?kind=${it.kind}&id=${encodeURIComponent(it.id)}`, { cache: 'no-store' });
                const det = await res.json();
                if (!det?.ok || !det.data) return null;
                return mapDetail(det.data as TmdbDetails, it.kind);
              } catch { return null; }
            }))).filter(Boolean) as CardItem[];
            return { id: l.id, title: l.title, note: l.note, cards };
          })
        );
        if (alive) setLists(built.filter((l) => l.cards.length > 0));
      } catch { /* sem listas */ }
    })();
    return () => { alive = false; };
  }, []);

  const allContinue = [
    ...serverCards,
    ...continueCards.filter((c) => !serverCards.some((s) => s.kind === c.kind && s.id === c.id)),
  ];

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
    <div className="pb-16">
      {loading && !hero ? <HeroSkeleton /> : hero ? <HeroBanner item={hero} /> : null}

      <div className="relative z-10 pt-6">
        {allContinue.length > 0 && (
          <section className="section !pt-2">
            <SectionHead eyebrow="Sua conta" title="Continuar assistindo" />
            <MediaCarousel>
              {allContinue.map((h) => (
                <CarouselItem key={h.key}>
                  <MediaCard id={h.id} title={h.title} image={h.image} href={h.href} kind={h.kind} progress={h.progress} subtitle={h.subtitle} />
                </CarouselItem>
              ))}
            </MediaCarousel>
          </section>
        )}

        {lists.map((l) => (
          <section key={l.id} className="section !pt-2">
            <SectionHead eyebrow="Seleção Nyx" title={l.title} />
            {l.note && <p className="container-app -mt-2 mb-4 text-[13px] text-text-muted">{l.note}</p>}
            <MediaCarousel>
              {l.cards.map((m) => (
                <CarouselItem key={`${l.id}-${m.id}`}>
                  <MediaCard {...m} dubbed={dubbedSet.has(`${m.kind}:${m.id}`)} />
                </CarouselItem>
              ))}
            </MediaCarousel>
          </section>
        ))}

        <section className="section !pt-4">
          <SectionHead eyebrow="Catálogo" title="Filmes" href="/filmes" />
          {loading && movies.length === 0 ? <RowSkeleton /> : (
            <MediaCarousel>{movies.filter(m => !hideAdult || !isAdultText(m.title)).map(m => <CarouselItem key={m.id}><MediaCard {...m} kind="filme" /></CarouselItem>)}</MediaCarousel>
          )}
        </section>

        <section className="section">
          <SectionHead eyebrow="Catálogo" title="Séries" href="/series" />
          {loading && series.length === 0 ? <RowSkeleton /> : (
            <MediaCarousel>{series.filter(m => !hideAdult || !isAdultText(m.title)).map(m => <CarouselItem key={m.id}><MediaCard {...m} kind="serie" /></CarouselItem>)}</MediaCarousel>
          )}
        </section>

        <section className="section">
          <SectionHead eyebrow="Catálogo" title="Animes" href="/animes" />
          {loading && animes.length === 0 ? <RowSkeleton /> : (
            <MediaCarousel>{animes.filter(m => !hideAdult || !isAdultText(m.title)).map(m => <CarouselItem key={m.id}><MediaCard {...m} kind="anime" /></CarouselItem>)}</MediaCarousel>
          )}
        </section>

        <section className="section">
          <SectionHead eyebrow="Catálogo" title="Doramas" href="/doramas" />
          {loading && doramas.length === 0 ? <RowSkeleton /> : (
            <MediaCarousel>{doramas.filter(m => !hideAdult || !isAdultText(m.title)).map(m => <CarouselItem key={m.id}><MediaCard {...m} kind="dorama" /></CarouselItem>)}</MediaCarousel>
          )}
        </section>

        <section className="section">
          <SectionHead eyebrow="Ao vivo" title="Canais de TV" href="/canais" />
          {channels.length === 0 && !loading ? (
            <p className="container-app text-sm text-text-muted">Nenhum canal disponível no momento.</p>
          ) : (
            <MediaCarousel>
              {channels.filter((ch) => !hideAdult || !isAdultChannel(ch)).slice(0, 18).map((ch) => (
                <CarouselItem key={ch.id} className="w-[60vw] sm:w-[38vw] md:w-[29vw] lg:w-[21vw] xl:w-[17vw] max-w-[300px]">
                  <Link href={`/canais?canal=${encodeURIComponent(ch.id)}`} className="group block">
                    <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#10131a] ring-1 ring-white/[0.06] transition duration-300 group-hover:-translate-y-1 group-hover:ring-brand/45 group-hover:shadow-lift">
                      <div className="absolute inset-0 grid place-items-center p-6">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {ch.logo_url ? <img src={ch.logo_url} alt={ch.name} className="max-h-full max-w-full object-contain opacity-90 transition duration-300 group-hover:scale-105 group-hover:opacity-100" loading="lazy" /> : <Tv size={26} className="text-text-dim" />}
                      </div>
                      <span className="absolute left-2.5 top-2.5 rounded-md bg-black/60 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-white/85 ring-1 ring-white/10 backdrop-blur">Ao vivo</span>
                    </div>
                    <p className="mt-2.5 truncate font-display text-[13.5px] font-semibold text-white/95 group-hover:text-white">{ch.name}</p>
                    <p className="mt-0.5 truncate text-[11px] text-text-dim">{ch.category || "Canal ao vivo"}</p>
                  </Link>
                </CarouselItem>
              ))}
            </MediaCarousel>
          )}
        </section>

        <section className="section">
          <SectionHead eyebrow="Esportes" title="Eventos ao vivo" href="/eventos" />
          {events.length === 0 && !loading ? (
            <p className="container-app text-sm text-text-muted">Nenhum evento no momento.</p>
          ) : (
            <MediaCarousel>
              {events.slice(0, 12).map((ev, idx) => (
                <CarouselItem key={ev.id || idx} className="w-[68vw] sm:w-[44vw] md:w-[32vw] lg:w-[23vw] xl:w-[19vw] max-w-[340px]">
                  <Link href="/eventos" className="group block">
                    <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#10131a] ring-1 ring-white/[0.06] transition duration-300 group-hover:-translate-y-1 group-hover:ring-brand/45 group-hover:shadow-lift">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {ev.event_logo || ev.image || ev.thumbnail ? <img src={ev.event_logo || ev.image || ev.thumbnail} alt={ev.name} className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105" loading="lazy" /> : <div className="grid h-full w-full place-items-center text-text-dim"><Radio size={26} /></div>}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                      <span className="badge-live absolute left-2.5 top-2.5">AO VIVO</span>
                    </div>
                    <p className="mt-2.5 truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-light">{ev.sport || "Evento"}</p>
                    <h3 className="mt-0.5 font-display text-[13.5px] font-semibold leading-snug text-white/95 line-clamp-2">{ev.name || ev.title || "Evento esportivo"}</h3>
                  </Link>
                </CarouselItem>
              ))}
            </MediaCarousel>
          )}
        </section>

        <section className="section">
          <SectionHead eyebrow="Em breve" title="Próximos lançamentos" href="/calendario" />
          {calendar.length === 0 && !loading ? (
            <p className="container-app text-sm text-text-muted">Nenhum lançamento encontrado.</p>
          ) : (
            <div className="container-app grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 stagger">
              {calendar.slice(0, 9).map((item, idx) => {
                const title = item.title || item.name || "Lançamento";
                const kind = item.type === "movie" ? "filme" : "serie";
                const href = item.tmdb_id ? `/${kind === "filme" ? "filmes" : "series"}/${item.tmdb_id}` : "/calendario";
                return (
                  <Link key={`${item.tmdb_id}-${idx}`} href={href} className="surface group flex gap-4 p-3 hover:border-brand/40">
                    <div className="h-[84px] w-[56px] shrink-0 overflow-hidden rounded-lg bg-white/5 ring-1 ring-white/[0.06]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {item.poster ? <img src={imgUrl(item.poster, "w342") || item.poster} alt={title} className="h-full w-full object-cover" loading="lazy" /> : null}
                    </div>
                    <div className="min-w-0 py-0.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-light">{kind === "filme" ? "Filme" : "Série"}</p>
                      <h3 className="mt-0.5 truncate font-display text-[14px] font-semibold text-white">{title}</h3>
                      <p className="mt-0.5 truncate text-[11px] text-text-muted">
                        {item.season ? `T${item.season}` : ""}{item.number ? ` · E${item.number}` : ""}
                        {item.episode ? ` — ${item.episode}` : ""}
                      </p>
                      <p className="mt-1 text-[11px] text-text-dim">{item.air_date || item.date || ""}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
