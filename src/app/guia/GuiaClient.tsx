"use client";
import { useEffect, useMemo, useState } from "react";
import { Tv, Clock, Search, CalendarClock } from "lucide-react";
import { cn } from "@/lib/utils";

interface Prog { channel: string; title: string; desc?: string; start?: string; stop?: string; category?: string; icon?: string; }
interface Channel { id: string; name: string; icon?: string; }

function parseXmltvDate(s?: string): Date | null {
  if (!s) return null;
  // formats: 20260411120000 +0000 or 20260411120000
  const m = s.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s*([+-]\d{4})?/);
  if (!m) return null;
  const [, y, mo, d, h, mi, sec, tz] = m;
  const iso = `${y}-${mo}-${d}T${h}:${mi}:${sec}${tz ? tz.slice(0,3)+":"+tz.slice(3) : "Z"}`;
  const dt = new Date(iso);
  return isNaN(dt.getTime()) ? null : dt;
}

function fmtTime(s?: string) {
  const d = parseXmltvDate(s);
  if (!d) return "--:--";
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function isNow(p: Prog, now: Date) {
  const a = parseXmltvDate(p.start);
  const b = parseXmltvDate(p.stop);
  if (!a || !b) return false;
  return now >= a && now <= b;
}

export function GuiaClient() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [programmes, setProgrammes] = useState<Prog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string>("");
  const [q, setQ] = useState("");
  const [now, setNow] = useState(new Date());

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);

  useEffect(() => {
    fetch("/api/superflix/guia")
      .then(r=>r.json()).then(j => {
        if (!j.ok) throw new Error(j.error);
        setChannels(j.data.channels || []);
        setProgrammes(j.data.programmes || []);
        const first = (j.data.channels || [])[0]?.id;
        if (first) setSelected(first);
      })
      .catch(() => setError("Não foi possível carregar o guia de programação. O XMLTV pode estar indisponível no momento."))
      .finally(()=>setLoading(false));
  }, []);

  const filteredChannels = useMemo(() => {
    if (!q.trim()) return channels;
    const s = q.toLowerCase();
    return channels.filter(c => c.name.toLowerCase().includes(s) || c.id.toLowerCase().includes(s));
  }, [channels, q]);

  const currentProgs = useMemo(() => {
    const list = programmes.filter(p => p.channel === selected);
    // sort by start
    return list.sort((a,b) => (parseXmltvDate(a.start)?.getTime()||0) - (parseXmltvDate(b.start)?.getTime()||0));
  }, [programmes, selected]);

  const current = currentProgs.find(p => isNow(p, now));
  const selectedChannel = channels.find(c => c.id === selected);

  return (
    <div className="pt-24 pb-12 container-app">
      <div className="mb-6">
        <p className="text-brand-light text-sm font-semibold tracking-wider uppercase mb-2 flex items-center gap-2"><CalendarClock size={16}/>Programação de TV</p>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Guia de programação</h1>
        <p className="text-text-muted mt-2 max-w-2xl">Veja o que está passando e o que vem a seguir nos canais. Dados XMLTV atualizados pela SuperFlix.</p>
      </div>

      {error && <div className="bg-red-950/30 border border-red-500/20 text-red-200 rounded-xl p-4 mb-6">{error}</div>}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
          <div className="h-[500px] skeleton rounded-2xl" />
          <div className="h-[500px] skeleton rounded-2xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
          <div className="bg-surface-1/60 border border-white/5 rounded-2xl overflow-hidden flex flex-col min-h-[420px]">
            <div className="p-4 border-b border-white/5">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar canal..." className="w-full bg-surface-2 border border-white/10 rounded-lg pl-9 pr-3 py-2.5 text-sm outline-none focus:border-brand/60" />
              </div>
            </div>
            <div className="overflow-y-auto max-h-[600px] divide-y divide-white/[0.04]">
              {filteredChannels.length === 0 && <p className="p-5 text-sm text-text-muted">Nenhum canal no guia.</p>}
              {filteredChannels.map(c => {
                const nowProg = programmes.find(p => p.channel === c.id && isNow(p, now));
                return (
                  <button key={c.id} onClick={()=>setSelected(c.id)} className={cn("w-full text-left p-3 px-4 hover:bg-white/[0.04] transition flex items-center gap-3", selected === c.id && "bg-brand/10 border-l-2 border-brand")}>
                    <div className="w-10 h-10 rounded-lg bg-black/40 flex items-center justify-center overflow-hidden flex-shrink-0">
                      {c.icon ? <img src={c.icon} alt="" className="max-w-full max-h-full object-contain" /> : <Tv size={16} className="text-text-muted"/>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{c.name}</p>
                      <p className="text-[11px] text-text-muted truncate">{nowProg ? `Agora: ${nowProg.title}` : "Programação indisponível"}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-surface-1/40 border border-white/5 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-white/5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-black/40 flex items-center justify-center overflow-hidden">
                {selectedChannel?.icon ? <img src={selectedChannel.icon} alt="" className="max-w-full max-h-full object-contain" /> : <Tv className="text-text-muted"/>}
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-lg truncate">{selectedChannel?.name || "Selecione um canal"}</h2>
                <p className="text-xs text-text-muted flex items-center gap-2">
                  <span className="inline-flex items-center gap-1"><Clock size={12}/>{now.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}</span>
                  {current && <span className="text-emerald-400">· No ar agora: {current.title}</span>}
                </p>
              </div>
            </div>
            <div className="max-h-[600px] overflow-y-auto divide-y divide-white/[0.04]">
              {currentProgs.length === 0 && <p className="p-8 text-center text-text-muted">Nenhuma programação encontrada para este canal.</p>}
              {currentProgs.map((p, i) => {
                const active = isNow(p, now);
                const past = parseXmltvDate(p.stop) ? (parseXmltvDate(p.stop) as Date) < now : false;
                return (
                  <div key={i} className={cn("p-4 px-5 flex gap-4", active && "bg-brand/10 border-l-2 border-brand", past && "opacity-55")}>
                    <div className="w-28 flex-shrink-0">
                      <p className={cn("text-sm font-semibold", active ? "text-brand-light" : "text-white/90")}>{fmtTime(p.start)}</p>
                      <p className="text-[11px] text-text-muted">{fmtTime(p.stop)}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className={cn("font-medium text-sm", active && "text-white")}>{p.title || "Programa"}</p>
                        {active && <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-bold uppercase tracking-wider">Ao vivo</span>}
                      </div>
                      {p.desc && <p className="text-xs text-text-muted mt-1 line-clamp-2">{p.desc}</p>}
                      {p.category && <p className="text-[11px] text-text-muted/70 mt-1">{p.category}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
