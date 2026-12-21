"use client";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Maximize, RefreshCw, Lock, Sparkles, MessageCircle, Baby } from "lucide-react";
import Link from "next/link";
import { PlayerOptions } from "@/types";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/config/site";
import { PLAYER_SANDBOX, PLAYER_SANDBOX_OFF } from "@/lib/playerSandbox";

type PlayerSource = { id: string; label: string; url: string };

interface Props {
  type: 'filme' | 'serie' | 'canal';
  id?: string;
  season?: number;
  episode?: number;
  playerUrl?: string; // when API provides direct URL (canais)
  title?: string;
  options?: PlayerOptions;
  serverId?: number;
  className?: string;
  onLoad?: () => void;
  onServerChange?: (serverName: string) => void;
  // Chamado quando o player informa a posicao (segundos) e a duracao.
  onProgress?: (position: number, duration: number) => void;
  // Chamado quando o video termina.
  onEnded?: () => void;
}

export function MediaPlayer({ type, id, season = 1, episode = 1, playerUrl, title, options, serverId, className, onLoad, onServerChange, onProgress, onEnded }: Props) {
  const [src, setSrc] = useState("");
  const [sources, setSources] = useState<PlayerSource[]>([]);
  const [activeId, setActiveId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [trialEnded, setTrialEnded] = useState(false);
  const [kidsBlocked, setKidsBlocked] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const frameRef = useRef<HTMLIFrameElement>(null);

  // A URL do player vem do servidor e só com conta válida.
  useEffect(() => {
    let alive = true;

    if (type === 'canal') {
      setSrc(playerUrl || "");
      setLoading(false);
      return () => { alive = false; };
    }

    if (!id) {
      setLoading(false);
      return () => { alive = false; };
    }

    setLoading(true);
    setError(false);
    setNeedsAuth(false);
    setTrialEnded(false);
    setKidsBlocked(false);
    setSrc("");
    setSources([]);
    setActiveId("");

    fetch("/api/player", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: type, id, season, episode, options: { ...(options || {}), ...(serverId ? { serverId } : {}) } }),
      cache: "no-store",
    })
      .then(async (res) => ({ status: res.status, json: await res.json().catch(() => null) }))
      .then(({ status, json }) => {
        if (!alive) return;
        if (status === 401) { setNeedsAuth(true); setLoading(false); return; }
        if (status === 402 || json?.code === 'trial_expired') { setTrialEnded(true); setLoading(false); return; }
        if (status === 403 && json?.code === 'KIDS_BLOCKED') { setKidsBlocked(true); setLoading(false); return; }
        if (!json?.ok || !json?.data?.url) { setError(true); setLoading(false); return; }
        const list: PlayerSource[] = Array.isArray(json.data.sources) && json.data.sources.length
          ? (json.data.sources as PlayerSource[])
          : [{ id: 'default', label: 'Player', url: json.data.url as string }];
        setSources(list);
        setActiveId(list[0].id);
        setSrc(list[0].url);
      })
      .catch(() => {
        if (alive) { setError(true); setLoading(false); }
      });

    return () => { alive = false; };
  }, [type, id, season, episode, playerUrl, options, serverId, attempt]);

  // Os players avisam o tempo por postMessage. Assim guardamos o progresso
  // no servidor, e nao so no aparelho.
  useEffect(() => {
    if (!onProgress && !onEnded && !onServerChange) return;
    const last = { at: 0 };
    function onMessage(e: MessageEvent) {
      // Ignora mensagens de qualquer origem que não seja o iframe do player.
      if (e.source !== frameRef.current?.contentWindow) return;
      const data = e.data as {
        source?: string;
        type?: string;
        event?: string;
        info?: unknown;
        data?: { event?: string; currentTime?: number; duration?: number };
      } | null;
      if (!data) return;

      // BingeAPI
      if (data.source === 'bingeapi_player') {
        if (data.event === 'time' && typeof data.info === 'number') {
          const now = Date.now();
          if (now - last.at < 5000) return;
          last.at = now;
          onProgress?.(data.info, 0);
        }
        if (data.event === 'duration' && typeof data.info === 'number') {
          onProgress?.(0, data.info);
        }
        if (data.event === 'serverchange' && typeof data.info === 'string') {
          onServerChange?.(data.info);
        }
        if (data.event === 'ended') onEnded?.();
        return;
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onProgress, onEnded, onServerChange]);

  function reload() { setAttempt((n) => n + 1); }

  function pickSource(s: PlayerSource) {
    if (s.id === activeId) return;
    setActiveId(s.id);
    setSrc(s.url);
    setLoading(true);
    setError(false);
  }

  function fullscreen() {
    const el = frameRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else el.requestFullscreen?.().catch(() => {});
  }

  if (needsAuth) {
    return (
      <div className={cn("player-shell grid place-items-center bg-bg-card text-center p-8", className)}>
        <div>
          <div className="w-14 h-14 mx-auto rounded-full bg-brand/15 border border-brand/30 grid place-items-center mb-4">
            <Lock size={24} className="text-brand-light" />
          </div>
          <p className="text-text font-semibold">Entre na sua conta para assistir</p>
          <p className="text-sm text-text-muted mt-1 max-w-sm mx-auto">O player só libera para contas ativas criadas pelo administrador.</p>
          <Link href="/login" className="btn-primary mx-auto mt-5 inline-flex">Fazer login</Link>
        </div>
      </div>
    );
  }

  if (kidsBlocked) {
    return (
      <div className={cn("player-shell grid place-items-center bg-bg-card text-center p-8", className)}>
        <div>
          <div className="w-14 h-14 mx-auto rounded-full bg-brand/15 border border-brand/30 grid place-items-center mb-4">
            <Baby size={24} className="text-brand-light" />
          </div>
          <p className="text-text font-semibold">Indisponível no perfil Kids</p>
          <p className="text-sm text-text-muted mt-1.5 max-w-sm mx-auto">Este título não tem classificação até 12 anos. Troque para um perfil de adulto para assistir.</p>
          <Link href="/perfis" className="btn-primary mx-auto mt-5 inline-flex">Trocar de perfil</Link>
        </div>
      </div>
    );
  }

  if (trialEnded) {
    return (
      <div className={cn("player-shell grid place-items-center bg-bg-card text-center p-8", className)}>
        <div>
          <div className="w-14 h-14 mx-auto rounded-full bg-amber-400/10 border border-amber-300/25 grid place-items-center mb-4">
            <Sparkles size={22} className="text-amber-300" />
          </div>
          <p className="text-text font-semibold">Seu teste grátis terminou</p>
          <p className="text-sm text-text-muted mt-1.5 max-w-sm mx-auto">
            Continue explorando o site à vontade. Para voltar a assistir, é só escolher um plano. Leva um minuto.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <a
              href={whatsappLink('Olá! Meu teste grátis terminou e quero continuar assistindo.')}
              target="_blank"
              rel="noreferrer noopener"
              className="btn-primary"
            >
              <MessageCircle size={16} /> Continuar assistindo
            </a>
            <Link href="/#planos" className="btn-ghost">Ver planos</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="player-shell relative bg-black">
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 z-10">
            <div className="w-10 h-10 border-2 border-white/20 border-t-brand rounded-full animate-spin" />
            <span className="text-sm text-text-muted">Carregando player…</span>
          </div>
        )}
        {error && !loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 z-10 p-6 text-center">
            <AlertTriangle className="text-rose-400" size={28} />
            <p className="text-text font-medium">Não foi possível carregar o player.</p>
            <p className="text-sm text-text-muted max-w-md">A fonte pode estar indisponível no momento. Tente recarregar.</p>
            <button onClick={reload} className="btn-ghost mt-1"><RefreshCw size={16} /> Tentar novamente</button>
          </div>
        )}
        {src ? (
          <iframe
            key={`${src}-${attempt}`}
            ref={frameRef}
            src={src}
            title={title || 'Player'}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            sandbox={PLAYER_SANDBOX_OFF ? undefined : PLAYER_SANDBOX}
            referrerPolicy="origin"
            onLoad={() => { setLoading(false); onLoad?.(); }}
            onError={() => { setLoading(false); setError(true); }}
            className={cn("transition-opacity duration-300", loading ? "opacity-0" : "opacity-100")}
          />
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-3 text-xs text-text-muted">
        <p className="truncate">{type === 'serie' && season && episode ? `Temporada ${season} · Episódio ${episode}` : title || 'Reprodução'}</p>
        <div className="flex items-center gap-2 shrink-0">
          {sources.length > 1 && sources.map((s) => (
            <button
              key={s.id}
              onClick={() => pickSource(s)}
              className={cn(
                "px-2.5 py-1.5 rounded border transition",
                s.id === activeId
                  ? "border-brand/50 bg-brand/15 text-brand-light"
                  : "border-line hover:bg-bg-hover hover:text-text"
              )}
              title={`Assistir pelo player ${s.label}`}
            >
              {s.label}
            </button>
          ))}
          <button onClick={reload} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-line hover:bg-bg-hover hover:text-text transition"><RefreshCw size={13}/> Recarregar</button>
          <button onClick={fullscreen} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-line hover:bg-bg-hover hover:text-text transition"><Maximize size={13}/> Tela cheia</button>
        </div>
      </div>
    </div>
  );
}
