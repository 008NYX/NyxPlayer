"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Tv, Baby } from "lucide-react";
import { HeroBanner, HeroItem } from "@/components/media/HeroBanner";
import { CarouselItem, MediaCarousel } from "@/components/media/MediaCarousel";
import { MediaCard } from "@/components/media/MediaCard";
import { RowSkeleton, HeroSkeleton } from "@/components/media/Skeletons";
import { useHistory } from "@/hooks/useHistory";
import { usePlayerSettings } from "@/hooks/usePlayerSettings";
import { useProfile } from "@/components/profile/ProfileProvider";
import { imgUrl } from "@/lib/utils";
import { isAdultText, isAdultChannel } from "@/lib/adult";
import { PROVIDERS } from "@/lib/providers";
import type { WatchProvider } from "@/lib/providers";
import { ProviderCatalog } from "@/components/home/ProviderCatalog";
import { TmdbDetails, Channel, CalendarItem } from "@/types";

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
        <Link href={href} className="group inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-text-muted transition-colors hover:text-text">
          Ver tudo <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

type ContinueCard = { key: string; id: string; title: string; image?: string; href: string; kind: "filme" | "serie" | "anime" | "dorama"; progress?: number; subtitle?: string };

type RawHomeCat = { id: string; title: string; eyebrow: string; href?: string; items: (TmdbDetails & { kind: "filme" | "serie" })[] };

export default function InicioPage() {
  const { items: history } = useHistory();
  const { settings } = usePlayerSettings();
  const { active: activeProfile, ready: profileReady, loggedIn } = useProfile();
  const isKids = activeProfile?.kind === "kids";
  const profileKey = profileReady ? (activeProfile?.id || "anon") : "";
  const [hero, setHero] = useState<HeroItem | null>(null);
  const [movies, setMovies] = useState<CardItem[]>([]);
  const [series, setSeries] = useState<CardItem[]>([]);
  const [animes, setAnimes] = useState<CardItem[]>([]);
  const [doramas, setDoramas] = useState<CardItem[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [calendar, setCalendar] = useState<CalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [continueCards, setContinueCards] = useState<ContinueCard[]>([]);
  const [serverCards, setServerCards] = useState<ContinueCard[]>([]);
  const [lists, setLists] = useState<{ id: string; title: string; note: string; cards: CardItem[] }[]>([]);
  const [homeCats, setHomeCats] = useState<{ id: string; title: string; eyebrow: string; href?: string; cards: CardItem[] }[]>([]);
  const [dubbedSet, setDubbedSet] = useState<Set<string>>(new Set());
  const [providerOpen, setProviderOpen] = useState<WatchProvider | null>(null);
  const closeProvider = useCallback(() => setProviderOpen(null), []);
  const hideAdult = settings.hideAdult;

  useEffect(() => {
    if (!profileReady || !loggedIn || isKids) setProviderOpen(null);
  }, [profileReady, loggedIn, isKids]);

  // Continuar assistindo vindo do servidor (funciona em qualquer aparelho).
  useEffect(() => {
    if (!profileReady) return;
    let alive = true;
    setServerCards([]);
    (async () => {
      try {
        const r = await fetch('/api/library/progress', { cache: 'no-store' });
        if (!r.ok) return;
        const j = await r.json();
        if (!alive || !j?.ok || !Array.isArray(j.data)) return;
        const baseHref = (k: string, id: string) => `/${k === 'filme' ? 'filmes' : k === 'serie' ? 'series' : k === 'anime' ? 'animes' : 'doramas'}/${id}`;
        const raw = (j.data as { kind: 'filme' | 'serie' | 'anime' | 'dorama'; id: string; title?: string; poster?: string; season?: number; episode?: number; position: number; duration: number }[])
          .filter((e) => !e.duration || e.position / e.duration < 0.95)
          .slice(0, 12);
        if (isKids) {
          // Perfil kids: só mostra o que o servidor confirmar como conteúdo até 12 anos.
          const checked = await Promise.all(raw.map(async (e) => {
            try {
              const res = await fetch(`/api/tmdb/details?kind=${e.kind}&id=${encodeURIComponent(e.id)}`, { cache: 'no-store' });
              if (!res.ok) return null;
              const det = await res.json();
              if (!det?.ok || !det.data) return null;
              const d = det.data as TmdbDetails;
              const pct = e.duration > 0 ? Math.min(99, Math.round((e.position / e.duration) * 100)) : 0;
              const qs = new URLSearchParams();
              if (e.season) { qs.set('s', String(e.season)); qs.set('e', String(e.episode || 1)); }
              qs.set('play', '1');
              return {
                key: `srv-${e.kind}-${e.id}`,
                id: e.id,
                title: d.title || d.name || e.title || `Título #${e.id}`,
                image: imgUrl(d.poster_path || d.backdrop_path, 'w500') || (e.poster ? imgUrl(e.poster, 'w500') || e.poster : undefined),
                href: `${baseHref(e.kind, e.id)}?${qs.toString()}`,
                kind: e.kind,
                progress: pct,
                subtitle: e.season ? `T${e.season} · E${e.episode || 1}` : undefined,
              } as ContinueCard;
            } catch { return null; }
          }));
          if (alive) setServerCards(checked.filter((c): c is ContinueCard => c !== null));
          return;
        }
        const cards: ContinueCard[] = raw.map((e) => {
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
  }, [profileReady, profileKey, isKids]);

  // Listas do editor, com curadoria escrita a mão (não entram no perfil kids).
  useEffect(() => {
    if (!profileReady || isKids) { setLists([]); setDubbedSet(new Set()); return; }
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
  }, [profileReady, profileKey, isKids]);

  const allContinue = [
    ...serverCards,
    ...continueCards.filter((c) => !serverCards.some((s) => s.kind === c.kind && s.id === c.id)),
  ];

  useEffect(() => {
    if (!profileReady) return;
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

      if (isKids) {
        // Perfil kids: histórico só aparece depois de confirmado como conteúdo até 12 anos.
        const checked = await Promise.all(base.map(async (c) => {
          try {
            const r = await fetch(`/api/tmdb/details?kind=${c.kind}&id=${encodeURIComponent(c.id)}`, { cache: "no-store" });
            if (!r.ok) return null;
            const j = await r.json();
            if (!j?.ok || !j.data) return null;
            const d = j.data as TmdbDetails;
            const title = d.title || d.name || c.title;
            const rawImg = d.poster_path || d.backdrop_path || "";
            const image = imgUrl(rawImg, "w500") || c.image;
            const params = new URLSearchParams();
            if (title) params.set("title", title);
            if (rawImg) params.set("poster", rawImg);
            if (c.kind !== "filme" && c.subtitle) { const m = c.subtitle.match(/T(\d+) · E(\d+)/); if (m) { params.set("s", m[1]); params.set("e", m[2]); } }
            if (!params.has('play')) {
              const hadPlay = c.href.includes('play=1');
              if (hadPlay) params.set('play', '1');
            }
            const href = `${baseHref(c.kind, c.id)}${params.toString() ? `?${params.toString()}` : ""}`;
            return { ...c, title, image, href };
          } catch { return null; }
        }));
        if (alive) setContinueCards(checked.filter((c): c is NonNullable<typeof c> => c !== null));
        return;
      }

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
  }, [history, profileReady, profileKey, isKids]);

  useEffect(() => {
    if (!profileReady) return;
    let alive = true;
    setLoading(true);
    setHero(null); setMovies([]); setSeries([]); setAnimes([]); setDoramas([]);
    setChannels([]); setCalendar([]); setHomeCats([]);

    async function loadKids() {
      try {
        const hRes = await fetch("/api/kids/home", { cache: "no-store" });
        const hJ = await hRes.json().catch(() => null);
        if (!alive) return;
        const rawCats = (hJ?.ok === true && hJ?.kids === true && Array.isArray(hJ.data) ? hJ.data : []) as RawHomeCat[];
        const cats = rawCats
          .map((cat) => ({
            id: cat.id, title: cat.title, eyebrow: cat.eyebrow, href: cat.href,
            cards: (cat.items || []).map((it) => mapDetail(it, it.kind)),
          }))
          .filter((cat) => cat.cards.length > 0);
        setHomeCats(cats);

        // Destaque: primeiro título kids com imagem e sinopse.
        let pick: (TmdbDetails & { kind: "filme" | "serie" }) | undefined;
        for (const cat of rawCats) {
          pick = (cat.items || []).find((it) => (it.backdrop_path || it.poster_path) && it.overview)
            || (cat.items || []).find((it) => it.poster_path);
          if (pick) break;
        }
        if (pick) {
          setHero({
            id: String(pick.id),
            title: pick.title || pick.name || "Destaque",
            overview: pick.overview,
            backdrop: imgUrl(pick.backdrop_path, "original") || undefined,
            poster: imgUrl(pick.poster_path, "w500") || undefined,
            rating: pick.vote_average,
            year: (pick.release_date || pick.first_air_date || "").slice(0, 4),
            kind: pick.kind,
          });
        }
      } finally { if (alive) setLoading(false); }
    }

    async function loadAdult() {
      try {
        const [mRes, sRes, aRes, dRes, cRes, calRes, hRes] = await Promise.all([
          fetch("/api/superflix/catalog?category=filme&limit=18"),
          fetch("/api/superflix/catalog?category=serie&limit=14"),
          fetch("/api/superflix/catalog?category=anime&limit=14"),
          fetch("/api/superflix/catalog?category=dorama&limit=14"),
          fetch("/api/superflix/canais?limit=18"),
          fetch("/api/superflix/calendario"),
          fetch("/api/tmdb/home"),
        ]);
        const [mJ, sJ, aJ, dJ, cJ, calJ, hJ] = await Promise.all([mRes.json(), sRes.json(), aRes.json(), dRes.json(), cRes.json(), calRes.json(), hRes.json().catch(() => null)]);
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
        if (hJ?.ok && Array.isArray(hJ.data)) {
          const cats = (hJ.data as { id: string; title: string; eyebrow: string; href?: string; items: (TmdbDetails & { kind: "filme" | "serie" })[] }[])
            .map((cat) => ({
              id: cat.id, title: cat.title, eyebrow: cat.eyebrow, href: cat.href,
              cards: (cat.items || []).map((it) => mapDetail(it, it.kind)),
            }))
            .filter((cat) => cat.cards.length > 0);
          setHomeCats(cats);
        }
        setChannels(cJ.data || []);
        setCalendar((calJ.data || []).slice(0, 12));
      } finally { if (alive) setLoading(false); }
    }

    void (isKids ? loadKids() : loadAdult());
    return () => { alive = false; };
  }, [profileReady, profileKey, isKids]);

  return (
    <div className="pb-16">
      {loading && !hero ? <HeroSkeleton /> : hero ? <HeroBanner item={hero} /> : null}

      <div className="relative z-10 pt-6">
        {isKids && (
          <div className="container-app mb-2">
            <div className="flex items-center gap-2.5 rounded-[14px] border border-brand/30 bg-brand/10 px-4 py-2.5 text-[13px] text-text">
              <Baby size={16} className="shrink-0 text-brand-light" />
              <span>Perfil infantil: mostrando apenas conteúdo infantil e familiar, com classificação até 12 anos.</span>
            </div>
          </div>
        )}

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

        {profileReady && loggedIn && !isKids && (
          <section className="section !pt-2">
            <SectionHead eyebrow="Streamings" title="Explore por serviço" />
            <MediaCarousel>
              {PROVIDERS.map((p) => (
                <CarouselItem key={p.id}>
                  <button
                    type="button"
                    onClick={() => setProviderOpen(p)}
                    className="group block h-full w-full text-left"
                  >
                    <div className="flex aspect-video flex-col justify-between rounded-[14px] border border-line bg-bg-card p-3.5 transition-colors duration-200 group-hover:border-brand/60 group-hover:bg-bg-hover">
                      <span
                        className="inline-flex h-11 w-fit min-w-14 items-center justify-center rounded-[10px] border border-white/10 px-3"
                        style={{ backgroundColor: p.color }}
                      >
                        <img
                          src={p.logo}
                          alt=""
                          className="h-8 w-auto max-w-[88px] object-contain"
                          style={{ filter: "brightness(0) invert(1)", transform: p.logoScale ? `scale(${p.logoScale})` : undefined }}
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-[13.5px] font-semibold text-text">{p.name}</p>
                        <p className="mt-0.5 text-[11px] text-text-dim">Abrir catálogo</p>
                      </div>
                    </div>
                  </button>
                </CarouselItem>
              ))}
            </MediaCarousel>
          </section>
        )}

        {providerOpen && profileReady && loggedIn && !isKids && (
          <ProviderCatalog
            key={providerOpen.id}
            provider={providerOpen}
            hideAdult={hideAdult}
            onClose={closeProvider}
          />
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

        {homeCats.map((c) => {
          const cards = c.cards.filter((m) => !hideAdult || !isAdultText(m.title));
          if (cards.length === 0) return null;
          return (
            <section key={c.id} className="section !pt-2">
              <SectionHead eyebrow={c.eyebrow} title={c.title} href={c.href} />
              <MediaCarousel>
                {cards.map((m) => (
                  <CarouselItem key={`${c.id}-${m.kind}-${m.id}`}>
                    <MediaCard {...m} dubbed={dubbedSet.has(`${m.kind}:${m.id}`)} />
                  </CarouselItem>
                ))}
              </MediaCarousel>
            </section>
          );
        })}

        {!isKids && (<>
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
                      <div className="relative aspect-video overflow-hidden rounded-[14px] border border-line bg-surface-2 transition-colors duration-200 group-hover:border-brand/60">
                        <div className="absolute inset-0 grid place-items-center p-6">
                          { }
                          {ch.logo_url ? <img src={ch.logo_url} alt={ch.name} className="max-h-full max-w-full object-contain opacity-90 transition duration-300 group-hover:scale-105 group-hover:opacity-100" loading="lazy" /> : <Tv size={26} className="text-text-dim" />}
                        </div>
                        <span className="absolute left-2.5 top-2.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-white/90">Ao vivo</span>
                      </div>
                      <p className="mt-2.5 truncate font-display text-[13.5px] font-semibold text-text">{ch.name}</p>
                      <p className="mt-0.5 truncate text-[11px] text-text-dim">{ch.category || "Canal ao vivo"}</p>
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
              <div className="container-app grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {calendar.slice(0, 9).map((item, idx) => {
                  const title = item.title || item.name || "Lançamento";
                  const kind = item.type === "movie" ? "filme" : "serie";
                  const href = item.tmdb_id ? `/${kind === "filme" ? "filmes" : "series"}/${item.tmdb_id}` : "/calendario";
                  return (
                    <Link key={`${item.tmdb_id}-${idx}`} href={href} className="surface group flex gap-4 p-3 hover:border-brand/50">
                      <div className="h-[84px] w-[56px] shrink-0 overflow-hidden rounded-lg bg-surface-2 border border-line">
                        { }
                        {item.poster ? <img src={imgUrl(item.poster, "w342") || item.poster} alt={title} className="h-full w-full object-cover" loading="lazy" /> : null}
                      </div>
                      <div className="min-w-0 py-0.5">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-light">{kind === "filme" ? "Filme" : "Série"}</p>
                        <h3 className="mt-0.5 truncate font-display text-[14px] font-semibold text-text">{title}</h3>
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
        </>)}
      </div>
    </div>
  );
}
