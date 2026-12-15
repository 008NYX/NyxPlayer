"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Tv, Search, X, Signal } from "lucide-react";
import { Channel, ChannelCategory } from "@/types";
import { cn } from "@/lib/utils";
import { usePlayerSettings } from "@/hooks/usePlayerSettings";
import { isAdultChannel } from "@/lib/adult";
import { PLAYER_SANDBOX, PLAYER_SANDBOX_OFF } from "@/lib/playerSandbox";

function CanaisInner() {
  const { settings } = usePlayerSettings();
  const sp = useSearchParams();
  const router = useRouter();
  const initial = sp.get("canal") || "";
  const [channels, setChannels] = useState<Channel[]>([]);
  const [cats, setCats] = useState<ChannelCategory[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [selected, setSelected] = useState<Channel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { fetch("/api/superflix/canais?categories=1").then(r=>r.json()).then(j=>setCats(j.data||[])).catch(()=>{}); }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true); setError(null);
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (cat) p.set("genre", cat);
    fetch(`/api/superflix/canais?${p.toString()}`, { signal: ctrl.signal })
      .then(r=>r.json()).then(j => { if (!j.ok) throw new Error(j.error); setChannels(j.data || []); })
      .catch(e => { if (e.name !== "AbortError") setError("Não foi possível carregar os canais."); })
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [q, cat]);

  const filtered = useMemo(() => {
    const base = settings.hideAdult ? channels.filter((c) => !isAdultChannel(c)) : channels;
    return base;
  }, [channels, settings.hideAdult]);

  useEffect(() => {
    if (!filtered.length) { setSelected(null); return; }
    const target = initial || selected?.id;
    if (target) { const f = filtered.find(c => c.id === target); if (f) { setSelected(f); return; } }
    if (!selected || !filtered.some(c => c.id === selected.id)) setSelected(filtered[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, initial]);

  function pick(c: Channel) {
    setSelected(c);
    const p = new URLSearchParams(sp.toString());
    p.set("canal", c.id);
    router.replace(`/canais?${p.toString()}`, { scroll: false });
  }

  return (
    <div className="pt-24 pb-12 container-app">
      <div className="mb-6">
        <p className="text-brand-light text-sm font-semibold tracking-wider uppercase mb-2 flex items-center gap-2"><Tv size={16}/>TV ao vivo</p>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Canais</h1>
        <p className="text-text-muted mt-2 max-w-2xl">Assista canais ao vivo. Use a busca ou filtre por categoria.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-6">
        {/* Player */}
        <div>
          <div className="bg-black rounded-2xl overflow-hidden border border-white/5 shadow-2xl">
            <div className="aspect-video bg-black relative">
              {selected?.embed_url ? (
                <iframe
                  key={selected.id}
                  src={selected.embed_url}
                  className="w-full h-full"
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  sandbox={PLAYER_SANDBOX_OFF ? undefined : PLAYER_SANDBOX}
                  referrerPolicy="origin"
                  title={selected.name}
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-text-muted gap-3 p-6 text-center">
                  <Tv size={44} className="opacity-40" />
                  {selected ? (
                    <>
                      <p>Entre na sua conta para assistir este canal</p>
                      <Link href="/login" className="btn-primary mt-1">Fazer login</Link>
                    </>
                  ) : (
                    <p>Selecione um canal para assistir</p>
                  )}
                </div>
              )}
            </div>
            <div className="p-4 flex items-center gap-4 border-t border-white/5 bg-surface-2/50">
              {selected?.logo_url ? <img src={selected.logo_url} alt="" className="h-10 w-16 object-contain bg-black/40 rounded" /> : <div className="h-10 w-16 bg-surface-3 rounded flex items-center justify-center"><Tv size={18} className="text-text-muted"/></div>}
              <div className="min-w-0 flex-1">
                <p className="font-bold truncate">{selected?.name || "Nenhum canal selecionado"}</p>
                <p className="text-xs text-text-muted flex items-center gap-2">{selected?.category || "—"} {selected && <span className="inline-flex items-center gap-1 text-emerald-400"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"/>Ao vivo</span>}</p>
              </div>
            </div>
          </div>
          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
        </div>

        {/* List */}
        <div className="bg-surface-1/60 border border-white/5 rounded-2xl overflow-hidden flex flex-col min-h-[420px]">
          <div className="p-4 border-b border-white/5 space-y-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar canal..." className="w-full bg-surface-2 border border-white/10 rounded-lg pl-9 pr-9 py-2.5 text-sm outline-none focus:border-brand/60" />
              {q && <button onClick={()=>setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-white"><X size={14}/></button>}
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              <button onClick={()=>setCat("")} className={cn("chip border whitespace-nowrap", !cat ? "bg-brand text-white border-brand" : "bg-white/5 text-text-muted border-white/10 hover:text-white")}>Todos</button>
              {cats.map(c => (
                <button key={c.id} onClick={()=>setCat(c.id === cat ? "" : c.id)} className={cn("chip border whitespace-nowrap", cat === c.id ? "bg-brand text-white border-brand" : "bg-white/5 text-text-muted border-white/10 hover:text-white")}>{c.name}</button>
              ))}
            </div>
          </div>
          <div className="overflow-y-auto max-h-[560px] divide-y divide-white/[0.04]">
            {loading && Array.from({length:8}).map((_,i)=><div key={i} className="p-4 flex gap-3 items-center"><div className="w-12 h-8 skeleton rounded"/><div className="flex-1"><div className="h-3 w-2/3 skeleton rounded"/></div></div>)}
            {!loading && filtered.length === 0 && <p className="p-6 text-sm text-text-muted text-center">Nenhum canal encontrado.</p>}
            {filtered.map(c => (
              <button key={c.id} onClick={()=>pick(c)} className={cn("w-full text-left p-3 px-4 flex items-center gap-3 hover:bg-white/[0.04] transition", selected?.id === c.id && "bg-brand/10 border-l-2 border-brand")}>
                <div className="w-12 h-8 bg-black/40 rounded flex items-center justify-center overflow-hidden flex-shrink-0">
                  {c.logo_url ? <img src={c.logo_url} alt="" className="max-w-full max-h-full object-contain" /> : <Tv size={14} className="text-text-muted"/>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{c.name}</p>
                  <p className="text-[11px] text-text-muted truncate">{c.category || "Ao vivo"}</p>
                </div>
                {selected?.id === c.id && <Signal size={14} className="text-brand-light flex-shrink-0" />}
              </button>
            ))}
          </div>
          <div className="p-3 border-t border-white/5 text-[11px] text-text-muted text-center">{filtered.length} canal(is)</div>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<div className="pt-28 container-app text-text-muted">Carregando canais...</div>}><CanaisInner /></Suspense>;
}
