"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Maximize, RefreshCw } from "lucide-react";
import { buildPlayerUrl } from "@/services/superflix";
import { PlayerOptions } from "@/types";
import { cn } from "@/lib/utils";

interface Props {
  type: 'filme' | 'serie' | 'canal' | 'evento';
  id?: string;
  season?: number;
  episode?: number;
  playerUrl?: string; // when API provides direct URL (events/canais)
  title?: string;
  options?: PlayerOptions;
  className?: string;
  onLoad?: () => void;
}

export function MediaPlayer({ type, id, season, episode, playerUrl, title, options, className, onLoad }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [key, setKey] = useState(0);
  const frameRef = useRef<HTMLIFrameElement>(null);

  const src = useMemo(() => {
    if (playerUrl) return playerUrl;
    if (!id) return '';
    if (type === 'canal') return `https://superflixapi.boats/canal/${encodeURIComponent(id)}`;
    if (type === 'evento') return playerUrl || '';
    return buildPlayerUrl(type, id, season, episode, options);
  }, [type, id, season, episode, playerUrl, options]);

  useEffect(() => { setLoading(true); setError(false); }, [src, key]);

  const reload = () => { setError(false); setLoading(true); setKey(k => k + 1); };
  const fullscreen = () => {
    const el = frameRef.current;
    if (!el) return;
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    // fallback: open in new tab
  };

  if (!src) {
    return (
      <div className={cn("player-wrap flex items-center justify-center text-text-muted", className)}>
        <div className="text-center p-6"><AlertTriangle className="mx-auto mb-2 text-brand-light" /><p>Fonte de reprodução indisponível.</p></div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="player-wrap group">
        {loading && !error && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#050608]">
            <div className="w-14 h-14 rounded-full border-2 border-white/10 border-t-brand flex items-center justify-center animate-spin"><span className="sr-only">Carregando</span></div>
            <p className="text-sm text-text-muted">Carregando player{title ? `: ${title}` : '...'}</p>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[#050608] p-6 text-center">
            <AlertTriangle size={32} className="text-brand-light" />
            <div>
              <p className="text-white font-medium">Não foi possível carregar o player</p>
              <p className="text-sm text-text-muted mt-1">Verifique a conexão ou tente novamente. O conteúdo é fornecido pela SuperFlixAPI.</p>
            </div>
            <button onClick={reload} className="btn-ghost"><RefreshCw size={16}/> Tentar novamente</button>
          </div>
        )}
        <iframe
          key={key}
          ref={frameRef}
          src={src}
          title={title || 'Player'}
          allow="autoplay *; encrypted-media *; picture-in-picture *; fullscreen *; clipboard-write *; accelerometer *; gyroscope *; web-share *"
          allowFullScreen
          sandbox="allow-scripts allow-same-origin allow-forms allow-presentation allow-fullscreen allow-encrypted-media"
          referrerPolicy="origin"
          onLoad={() => { setLoading(false); onLoad?.(); }}
          onError={() => { setLoading(false); setError(true); }}
          className={cn("transition-opacity duration-300", loading ? "opacity-0" : "opacity-100")}
        />
      </div>
      <div className="flex items-center justify-between gap-3 text-xs text-text-muted">
        <p className="truncate">Reprodução via SuperFlixAPI {season && episode ? `· T${season} E${episode}` : ''}</p>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={reload} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded hover:bg-white/5 hover:text-white transition"><RefreshCw size={13}/> Recarregar</button>
          <button onClick={fullscreen} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded hover:bg-white/5 hover:text-white transition"><Maximize size={13}/> Tela cheia</button>
        </div>
      </div>
    </div>
  );
}
