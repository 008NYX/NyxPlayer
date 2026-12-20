"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Radio, Search, ExternalLink, Play, Trophy, Clock, X } from "lucide-react";
import { SportEvent } from "@/types";
import { cn } from "@/lib/utils";
import { useProfile } from "@/components/profile/ProfileProvider";
import { KidsBlocked } from "@/components/profile/KidsBlocked";
import { PLAYER_SANDBOX, PLAYER_SANDBOX_OFF } from "@/lib/playerSandbox";

function normalize(ev: Record<string, unknown>): SportEvent {
  const s = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);
  const name = s(ev.title) || s(ev.name) || s(ev.event) || s(ev.match) || "Evento";
  const play = s(ev.play_event_direct_url) || s(ev.play_event_url) || s(ev.playUrl) || s(ev.player_url) || s(ev.embed_url);
  const page = s(ev.page_url) || s(ev.pageUrl) || s(ev.url);
  const channelsRaw = ev.channels ?? ev.canais ?? ev.channel_list;
  const channels = Array.isArray(channelsRaw) ? channelsRaw.map((c) => String(c)) : undefined;
  return {
    id: s(ev.id) || s(ev.event_id) || s(ev.slug),
    name,
    title: name,
    image: s(ev.image) || s(ev.poster) || s(ev.thumb) || s(ev.banner) || s(ev.event_logo),
    logo: s(ev.logo) || s(ev.event_logo),
    event_logo: s(ev.event_logo),
    competition_logo: s(ev.competition_logo),
    sport: s(ev.sport) || s(ev.modality) || s(ev.modalidade) || s(ev.category),
    competition: s(ev.competition) || s(ev.league) || s(ev.tournament) || s(ev.campeonato),
    league: s(ev.league),
    status: s(ev.status) || s(ev.state),
    time: s(ev.time) || s(ev.hour) || s(ev.hora) || s(ev.start_time),
    date: s(ev.date) || s(ev.day) || s(ev.data),
    category: s(ev.category),
    page_url: page,
    play_event_url: play,
    channels,
  };
}

export function EventosClient() {
  const sp = useSearchParams();
  const { active, ready: profileReady } = useProfile();
  const isKids = profileReady && active?.kind === "kids";
  const wanted = sp.get("event") || "";
  const [events, setEvents] = useState<SportEvent[]>([]);
  const [cats, setCats] = useState<{ id: string; name: string }[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [player, setPlayer] = useState<SportEvent | null>(null);

  useEffect(() => {
    if (!profileReady || isKids) return;
    fetch("/api/superflix/eventos?categories=1")
      .then((r) => r.json())
      .then((j) => {
        const arr = Array.isArray(j.data) ? (j.data as Array<Record<string, unknown>>) : [];
        setCats(arr.map((c) => ({ id: String(c.id || c.slug || c.name || ""), name: String(c.name || c.title || c.id || "") })));
      })
      .catch(() => {});
  }, [profileReady, isKids]);

  useEffect(() => {
    if (!profileReady) return;
    if (isKids) { setEvents([]); setLoading(false); setError(null); return; }
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    fetch(`/api/superflix/eventos?${p.toString()}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((j) => {
        if (!j.ok) throw new Error(j.error);
        const raw = Array.isArray(j.data) ? (j.data as Array<Record<string, unknown>>) : [];
        setEvents(raw.map(normalize));
      })
      .catch((e: unknown) => {
        if (e instanceof Error && e.name === "AbortError") return;
        setError("Não foi possível carregar os eventos.");
      })
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [q, profileReady, isKids]);

  useEffect(() => {
    if (!wanted || !events.length || player) return;
    const found = events.find((e) => e.id === wanted);
    if (found) setPlayer(found);
  }, [wanted, events, player]);

  const filtered = useMemo(() => {
    if (!cat) return events;
    const c = cat.toLowerCase();
    return events.filter((e) => (e.sport || e.category || "").toLowerCase().includes(c) || (e.category || "") === cat);
  }, [events, cat]);

  const sports = useMemo(() => {
    const s = new Set<string>();
    events.forEach((e) => { const v = e.sport || e.category; if (v) s.add(v); });
    return Array.from(s);
  }, [events]);

  if (profileReady && isKids) {
    return (
      <KidsBlocked
        title="Eventos indisponíveis no perfil Kids"
        text="Os eventos esportivos não fazem parte da seleção infantil. Explore filmes, séries e animes com classificação até 12 anos."
      />
    );
  }

  return (
    <div className="pt-24 pb-12 container-app">
      <div className="mb-6">
        <p className="eyebrow text-brand-light mb-2 flex items-center gap-2"><Radio size={14} />Ao vivo &amp; agenda</p>
        <h1 className="page-title">Eventos esportivos</h1>
        <p className="page-sub mt-2 max-w-2xl">Acompanhe os eventos esportivos disponíveis. Use a busca para encontrar times ou competições.</p>
      </div>

      {player && (
        <div className="mb-8 surface overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-line">
            <div className="min-w-0">
              <p className="font-bold text-text truncate">{player.name || player.title}</p>
              <p className="text-xs text-text-muted">{player.competition || player.sport || "Evento"}</p>
            </div>
            <button onClick={() => setPlayer(null)} className="btn-icon" aria-label="Fechar player"><X size={18} /></button>
          </div>
          <div className="aspect-video bg-black">
            {player.play_event_url ? (
              <iframe
                src={player.play_event_url}
                className="w-full h-full"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                sandbox={PLAYER_SANDBOX_OFF ? undefined : PLAYER_SANDBOX}
                referrerPolicy="origin"
                title={player.name || "Evento"}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-text-muted">URL de reprodução indisponível para este evento.</div>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dim" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar time, competição..." className="input pl-9 pr-9 py-2.5" />
          {q && <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"><X size={14} /></button>}
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <button onClick={() => setCat("")} className={cn("chip whitespace-nowrap", !cat && "chip-active")}>Todos</button>
          {(cats.length ? cats.map((c) => c.name) : sports).map((name) => (
            <button key={name} onClick={() => setCat(cat === name ? "" : name)} className={cn("chip whitespace-nowrap", cat === name && "chip-active")}>{name}</button>
          ))}
        </div>
      </div>

      {error && <div className="surface border-rose-500/25 bg-rose-500/10 text-rose-200 rounded-xl p-4 mb-6">{error}</div>}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-44 skeleton rounded-[14px]" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="surface p-10 text-center">
          <Radio size={40} className="mx-auto text-text-dim mb-4" />
          <h2 className="font-bold text-lg text-text">Nenhum evento encontrado</h2>
          <p className="text-text-muted text-sm mt-2 max-w-md mx-auto">Não há eventos disponíveis no momento ou a busca não retornou resultados. Tente outro termo ou volte mais tarde.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ev, i) => (
            <div key={ev.id || i} className="bg-bg-card border border-line hover:border-brand/50 rounded-[14px] overflow-hidden transition-colors group">
              <div className="p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-bg-hover px-2 py-1 text-[11px] text-text-muted"><Trophy size={12} />{ev.sport || ev.category || "Esporte"}</span>
                  {ev.status && <span className={cn("text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md", /live|ao vivo|andamento/i.test(ev.status) ? "bg-brand/15 text-brand-light border border-brand/30" : "bg-bg-hover text-text-muted border border-line")}>{ev.status}</span>}
                </div>
                <div className="flex items-center gap-3 mb-3">
                  {ev.competition_logo && <img src={ev.competition_logo} alt="" className="w-8 h-8 object-contain" />}
                  <div className="min-w-0">
                    <p className="font-bold text-text leading-snug line-clamp-2 group-hover:text-brand-light transition-colors">{ev.name || ev.title}</p>
                    <p className="text-xs text-text-muted mt-1 truncate">{ev.competition || ev.league || "Competição não informada"}</p>
                  </div>
                </div>
                {(ev.time || ev.date) && (
                  <p className="text-xs text-text-muted flex items-center gap-1.5 mb-4"><Clock size={13} /> {ev.time || ""}{ev.time && ev.date ? " · " : ""}{ev.date || ""}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  {ev.play_event_url && (
                    <button onClick={() => setPlayer(ev)} className="btn-primary text-xs py-2 px-3"><Play size={14} fill="currentColor" /> Assistir</button>
                  )}
                  {ev.page_url && (
                    <a href={ev.page_url} target="_blank" rel="noreferrer" className="btn-ghost text-xs py-2 px-3"><ExternalLink size={14} /> Página do evento</a>
                  )}
                  {!ev.play_event_url && !ev.page_url && (
                    <Link href="/login" className="btn-ghost text-xs py-2 px-3"><Play size={14} /> Entrar para assistir</Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
