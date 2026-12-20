"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Search, X } from "lucide-react";
import { CalendarItem } from "@/types";
import { cn } from "@/lib/utils";
import { useProfile } from "@/components/profile/ProfileProvider";
import { KidsBlocked } from "@/components/profile/KidsBlocked";

function kindFromType(t?: number | string) {
  const n = typeof t === "string" ? Number(t) : t;
  if (n === 1) return { label: "Filme", href: "filmes" };
  if (n === 3) return { label: "Anime", href: "animes" };
  if (n === 4) return { label: "Dorama", href: "doramas" };
  return { label: "Série", href: "series" };
}

export function CalendarioClient() {
  const { active, ready: profileReady } = useProfile();
  const isKids = profileReady && active?.kind === "kids";
  const [items, setItems] = useState<CalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "filme" | "serie" | "anime">("all");

  useEffect(() => {
    if (!profileReady) return;
    if (isKids) { setItems([]); setLoading(false); setError(null); return; }
    fetch("/api/superflix/calendario")
      .then((r) => r.json())
      .then((j) => { if (!j.ok) throw new Error(j.error); setItems(Array.isArray(j.data) ? j.data : []); })
      .catch(() => setError("Não foi possível carregar o calendário."))
      .finally(() => setLoading(false));
  }, [profileReady, isKids]);

  const filtered = useMemo(() => {
    let list = items;
    if (q.trim()) {
      const s = q.toLowerCase();
      list = list.filter((i) => (i.title || "").toLowerCase().includes(s));
    }
    if (filter !== "all") {
      list = list.filter((i) => {
        const k = kindFromType(i.type);
        if (filter === "filme") return k.href === "filmes";
        if (filter === "anime") return k.href === "animes";
        return k.href === "series" || k.href === "doramas";
      });
    }
    return list;
  }, [items, q, filter]);

  const groups = useMemo(() => {
    const map = new Map<string, CalendarItem[]>();
    for (const it of filtered) {
      const d = it.air_date || "Sem data";
      if (!map.has(d)) map.set(d, []);
      map.get(d)!.push(it);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  if (profileReady && isKids) {
    return (
      <KidsBlocked
        title="Calendário indisponível no perfil Kids"
        text="O calendário geral de lançamentos não faz parte da seleção infantil. Explore os catálogos infantis de filmes, séries, animes e doramas."
      />
    );
  }

  return (
    <div className="pt-24 pb-12 container-app">
      <div className="mb-6">
        <p className="eyebrow text-brand-light mb-2 flex items-center gap-2"><CalendarDays size={14} />Programação</p>
        <h1 className="page-title">Calendário de lançamentos</h1>
        <p className="page-sub mt-2 max-w-2xl">Acompanhe episódios lançados recentemente e os próximos lançamentos.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dim" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar no calendário..." className="input pl-9 pr-9 py-2.5" />
          {q && <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"><X size={14} /></button>}
        </div>
        <div className="flex gap-2 flex-wrap">
          {([["all", "Todos"], ["serie", "Séries"], ["filme", "Filmes"], ["anime", "Animes"]] as const).map(([v, l]) => (
            <button key={v} onClick={() => setFilter(v)} className={cn("chip", filter === v && "chip-active")}>{l}</button>
          ))}
        </div>
      </div>

      {loading && <div className="grid gap-3">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-20 rounded-[14px] skeleton" />)}</div>}
      {error && <div className="surface p-6 text-rose-300">{error}</div>}
      {!loading && !error && groups.length === 0 && <div className="surface p-10 text-center text-text-muted">Nenhum lançamento encontrado.</div>}

      <div className="space-y-8">
        {groups.map(([date, list]) => (
          <section key={date}>
            <h2 className="text-sm font-semibold text-text-muted mb-3 sticky top-20 bg-bg/85 backdrop-blur inline-block px-2 py-1 rounded-md">{formatDate(date)}</h2>
            <div className="grid gap-3">
              {list.map((it, idx) => {
                const k = kindFromType(it.type);
                const poster = it.poster ? (it.poster.startsWith("http") ? it.poster : `https://image.tmdb.org/t/p/w185${it.poster}`) : null;
                const href = it.tmdb_id ? `/${k.href}/${it.tmdb_id}` : null;
                const inner = (
                  <div className="flex items-center gap-4 p-3 rounded-[14px] border border-line bg-bg-card hover:bg-bg-hover transition-colors">
                    <div className="w-12 h-16 rounded-md bg-surface-2 overflow-hidden shrink-0">
                      {poster ? <img src={poster} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full grid place-items-center text-text-dim text-xs">?</div>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-light">{k.label}</span>
                        {it.status && <span className="text-[10px] text-text-dim">· {it.status}</span>}
                      </div>
                      <p className="text-text font-medium truncate">{it.title}</p>
                      <p className="text-xs text-text-muted mt-0.5">
                        {it.season ? `T${it.season}` : ""}{it.number ? ` · E${it.number}` : ""}{it.episode ? ` — ${it.episode}` : ""}
                      </p>
                    </div>
                    {href && <span className="text-xs text-text-dim shrink-0">Ver →</span>}
                  </div>
                );
                return href ? <Link key={`${date}-${idx}-${it.tmdb_id}`} href={href}>{inner}</Link> : <div key={`${date}-${idx}`}>{inner}</div>;
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function formatDate(s: string) {
  if (s === "Sem data") return s;
  const d = new Date(s + "T00:00:00");
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}
