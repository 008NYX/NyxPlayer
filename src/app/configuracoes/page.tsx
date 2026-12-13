"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Settings, Trash2, Moon, Sun, MonitorPlay, Palette, History, X, ShieldAlert, LogOut, UserCircle2, Zap, Gift } from "lucide-react";
import { whatsappLink } from "@/config/site";
import { isLite, toggleLite } from "@/lib/lite";
import { useRouter } from "next/navigation";
import { useHistory } from "@/hooks/useHistory";
import { usePlayerSettings } from "@/hooks/usePlayerSettings";
import { imgUrl } from "@/lib/utils";
import type { PlayerOptions } from "@/types";

export default function ConfigPage() {
  const { items, clear, remove } = useHistory();
  const { settings, patchPlayer, patch, reset } = usePlayerSettings();
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const [me, setMe] = useState<{
    username: string;
    expiresAt: string;
    trial?: boolean;
    trialExpired?: boolean;
    endsAt?: string | null;
  } | null>(null);
  const [lite, setLiteState] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => { setLiteState(isLite()); }, []);

  // Relógio do teste grátis: atualiza o tempo restante a cada 30 segundos.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => { if (j.ok) setMe(j.data); })
      .catch(() => {});
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  useEffect(() => { setMounted(true); const t = localStorage.getItem("nyx-theme"); setTheme(t === "light" ? "light" : "dark"); }, []);
  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle("light", theme === "light");
    localStorage.setItem("nyx-theme", theme);
  }, [theme, mounted]);

  function update<K extends keyof PlayerOptions>(k: K, v: PlayerOptions[K]) { patchPlayer({ [k]: v }); }
  const p = settings.player;

  const trialEndsMs = me?.endsAt ? new Date(me.endsAt).getTime() : NaN;
  const trialLeft = Number.isFinite(trialEndsMs) ? trialEndsMs - now : null;

  function remainingLabel(ms: number): string {
    if (ms <= 0) return "Seu teste grátis terminou.";
    const totalMinutes = Math.ceil(ms / 60000);
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;
    if (days > 0) return `Faltam ${days} dia${days > 1 ? "s" : ""} e ${hours}h de teste grátis.`;
    if (hours > 0) return `Faltam ${hours}h ${minutes}min de teste grátis.`;
    return `Faltam ${minutes}min de teste grátis.`;
  }

  return (
    <div className="pt-24 pb-12 container-app max-w-4xl">
      <p className="text-brand-light text-sm font-semibold tracking-wider uppercase mb-2 flex items-center gap-2"><Settings size={16} />Preferências</p>
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-2">Configurações</h1>
      <p className="text-text-muted mb-8">Personalize a aparência e o comportamento do player. Tudo é salvo neste dispositivo.</p>

      <div className="space-y-6">
        <section className="bg-surface-1/50 border border-white/5 rounded-2xl p-6">
          <h2 className="font-semibold text-lg flex items-center gap-2 mb-4"><UserCircle2 size={18} className="text-brand-light" />Sua conta</h2>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium flex items-center gap-2">
                {me ? me.username : "Nenhuma conta conectada"}
                {me?.trial && (
                  <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-300/25">Teste grátis</span>
                )}
              </p>
              <p className="text-xs text-text-muted mt-1">
                {!me
                  ? "Entre na sua conta para ver os dados do acesso."
                  : me.trial
                    ? trialLeft === null
                      ? "Teste grátis ativo."
                      : remainingLabel(trialLeft)
                    : me.expiresAt
                      ? `Acesso válido até ${me.expiresAt.split("T")[0].split("-").reverse().join("/")}.`
                      : "Sessão ativa neste navegador."}
              </p>
              {!me && (
                <Link href="/login" className="inline-flex mt-3 px-3 py-2 rounded-lg text-sm border border-white/10 text-text-muted hover:text-white hover:bg-white/5">Entrar na conta</Link>
              )}
            </div>
            <button onClick={logout} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-text-muted hover:text-white hover:bg-white/5 border border-white/10">
              <LogOut size={15} /> Sair da conta
            </button>
          </div>
        </section>

        {me?.trial && me.trialExpired && (
          <section className="bg-amber-400/[0.06] border border-amber-300/25 rounded-2xl p-6">
            <h2 className="font-semibold text-lg flex items-center gap-2 mb-2"><Gift size={18} className="text-amber-300" />Seu teste grátis terminou</h2>
            <p className="text-sm text-text-muted">
              Você continua com acesso ao site para explorar o catálogo. Para assistir, escolha um plano.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href="/#planos" className="btn-primary text-sm">Ver planos</a>
              <a
                href={whatsappLink("Olá! Meu teste grátis terminou e quero continuar assistindo.")}
                target="_blank"
                rel="noreferrer noopener"
                className="btn-ghost text-sm"
              >
                Falar no WhatsApp
              </a>
            </div>
          </section>
        )}

        <section className="bg-surface-1/50 border border-white/5 rounded-2xl p-6">
          <h2 className="font-semibold text-lg flex items-center gap-2 mb-4"><Zap size={18} className="text-brand-light" />Modo leve</h2>
          <p className="text-sm text-text-muted mb-4">Para TV box e aparelhos fracos. Desliga animações, desfoques e sombras, e baixa a qualidade das imagens.</p>
          <label className="flex items-center justify-between gap-4 py-2">
            <div>
              <p className="text-sm font-medium">Usar modo leve</p>
              <p className="text-xs text-text-muted">A página recarrega ao mudar. A escolha fica salva neste aparelho.</p>
            </div>
            <input type="checkbox" checked={lite} onChange={() => toggleLite()} className="w-5 h-5 accent-[#e50914]" />
          </label>
        </section>

        <section className="bg-surface-1/50 border border-white/5 rounded-2xl p-6">
          <h2 className="font-semibold text-lg flex items-center gap-2 mb-4"><Moon size={18} className="text-brand-light" />Aparência</h2>
          <p className="text-sm text-text-muted mb-4">Escolha o tema da interface.</p>
          <div className="flex gap-3">
            <button onClick={() => setTheme("dark")} className={`px-4 py-3 rounded-xl border text-sm flex items-center gap-2 ${theme === "dark" ? "border-brand bg-brand/10 text-white" : "border-white/10 text-text-muted hover:bg-white/5"}`}><Moon size={16} />Escuro</button>
            <button onClick={() => setTheme("light")} className={`px-4 py-3 rounded-xl border text-sm flex items-center gap-2 ${theme === "light" ? "border-brand bg-brand/10 text-white" : "border-white/10 text-text-muted hover:bg-white/5"}`}><Sun size={16} />Claro</button>
          </div>
        </section>

        <section className="bg-surface-1/50 border border-white/5 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 mb-1">
            <h2 className="font-semibold text-lg flex items-center gap-2"><MonitorPlay size={18} className="text-brand-light" />Player</h2>
            <button onClick={reset} className="text-xs text-text-muted hover:text-white underline">Restaurar padrão</button>
          </div>
          <p className="text-sm text-text-muted mb-5">Opções aplicadas aos embeds da SuperFlix (conforme documentação oficial).</p>
          <div className="space-y-4">
            <label className="flex items-center justify-between gap-4 py-2 border-b border-white/5">
              <div><p className="text-sm font-medium">Ocultar lista de episódios (#noEpList)</p><p className="text-xs text-text-muted">Remove a lista lateral dentro do player.</p></div>
              <input type="checkbox" checked={!!p.noEpList} onChange={e => update("noEpList", e.target.checked)} className="w-5 h-5 accent-[#e50914]" />
            </label>
            <label className="flex items-center justify-between gap-4 py-2 border-b border-white/5">
              <div><p className="text-sm font-medium">Ocultar botão de link (#noLink)</p><p className="text-xs text-text-muted">Remove o botão de link externo do player.</p></div>
              <input type="checkbox" checked={!!p.noLink} onChange={e => update("noLink", e.target.checked)} className="w-5 h-5 accent-[#e50914]" />
            </label>
            <label className="flex items-center justify-between gap-4 py-2 border-b border-white/5">
              <div><p className="text-sm font-medium">Fundo transparente (#transparent)</p><p className="text-xs text-text-muted">Útil para sobreposições; pode variar conforme o player.</p></div>
              <input type="checkbox" checked={!!p.transparent} onChange={e => update("transparent", e.target.checked)} className="w-5 h-5 accent-[#e50914]" />
            </label>
            <div className="py-2">
              <div className="flex items-center justify-between gap-4 mb-2">
                <div><p className="text-sm font-medium flex items-center gap-2"><Palette size={14} />Cor de destaque (#color)</p><p className="text-xs text-text-muted">Cor personalizada do player (sem #). Deixe vazio para padrão.</p></div>
                <input type="color" value={p.color ? `#${p.color}` : "#e50914"} onChange={e => update("color", e.target.value.replace("#", ""))} className="w-10 h-10 rounded border border-white/10 bg-transparent cursor-pointer" />
              </div>
              <div className="flex gap-2 items-center">
                <input value={p.color || ""} onChange={e => update("color", e.target.value.replace(/[^0-9a-fA-F]/g, "").slice(0, 6))} placeholder="ex: ff0000" className="bg-surface-2 border border-white/10 rounded-lg px-3 py-2 text-sm w-40 outline-none focus:border-brand/60 font-mono" />
                {p.color && <button onClick={() => update("color", "")} className="text-xs text-text-muted hover:text-white underline">Limpar</button>}
                <span className="text-xs text-text-muted ml-auto">Valor: {p.color || "padrão"}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-surface-1/50 border border-white/5 rounded-2xl p-6">
          <h2 className="font-semibold text-lg flex items-center gap-2 mb-4"><ShieldAlert size={18} className="text-brand-light" />Conteúdo adulto</h2>
          <p className="text-sm text-text-muted mb-4">Controle a exibição de conteúdos e canais marcados como adultos (+18).</p>
          <label className="flex items-center justify-between gap-4 py-2">
            <div>
              <p className="text-sm font-medium">Ocultar filmes e canais adultos</p>
              <p className="text-xs text-text-muted">Quando ativado, títulos/canais adultos são escondidos da página inicial, catálogos, busca e lista de canais. A preferência fica salva neste dispositivo.</p>
            </div>
            <input type="checkbox" checked={!!settings.hideAdult} onChange={e => patch({ hideAdult: e.target.checked })} className="w-5 h-5 accent-[#e50914]" />
          </label>
        </section>

        <section className="bg-surface-1/50 border border-white/5 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-semibold text-lg flex items-center gap-2"><History size={18} className="text-brand-light" />Histórico e continuar assistindo</h2>
              <p className="text-sm text-text-muted mt-1">Seus últimos conteúdos abertos neste dispositivo.</p>
            </div>
            {items.length > 0 && <button onClick={clear} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-300 hover:text-red-200 hover:bg-red-500/10"><Trash2 size={15} />Limpar tudo</button>}
          </div>
          {items.length === 0 ? (
            <p className="text-sm text-text-muted py-6 text-center border border-dashed border-white/10 rounded-xl">Nenhum item no histórico ainda. Quando você abrir um título, ele aparece aqui.</p>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {items.map((it) => {
                const href = it.kind === "filme" ? `/filmes/${it.id}` : it.kind === "serie" ? `/series/${it.id}?s=${it.season || 1}&e=${it.episode || 1}` : it.kind === "anime" ? `/animes/${it.id}?s=${it.season || 1}&e=${it.episode || 1}` : it.kind === "dorama" ? `/doramas/${it.id}?s=${it.season || 1}&e=${it.episode || 1}` : "#";
                const label = it.kind === "filme" ? "Filme" : `S${it.season ?? 1} · E${it.episode ?? 1}`;
                return (
                  <div key={`${it.kind}-${it.id}`} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] group">
                    <div className="w-12 h-16 rounded-md bg-surface-3 overflow-hidden flex-shrink-0">
                      {it.poster ? <img src={imgUrl(it.poster, "w342") || ""} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-text-muted text-xs">?</div>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link href={href} className="font-medium text-sm hover:text-brand-light line-clamp-1">{it.title}</Link>
                      <p className="text-xs text-text-muted">{label} · {new Date(it.watchedAt).toLocaleString("pt-BR")}</p>
                    </div>
                    <button onClick={() => remove(it.id, it.kind)} className="p-2 text-text-muted hover:text-white hover:bg-white/10 rounded-lg opacity-60 group-hover:opacity-100" aria-label="Remover"><X size={16} /></button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
