import { bingeServerById, bingeServerIdByName, type BingeServer } from './bingeServers';

interface ProbeOptions {
  baseUrl: string;
  kind: 'filme' | 'serie';
  id: string;
  season?: number;
  episode?: number;
  candidates: number[];
  timeoutMs?: number;
  signal?: AbortSignal;
}

// Testa, no proprio navegador do usuario, qual servidor o BingeAPI escolhe
// para o titulo usando apenas os eventos publicos do player (postMessage).
export function probeBingeServer({
  baseUrl,
  kind,
  id,
  season,
  episode,
  candidates,
  timeoutMs = 12000,
  signal,
}: ProbeOptions): Promise<BingeServer | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return Promise.resolve(null);
  if (!candidates.length) return Promise.resolve(null);
  if (signal?.aborted) return Promise.resolve(null);

  const path =
    kind === 'filme'
      ? `/embed/movie/${encodeURIComponent(id)}`
      : `/embed/tv/${encodeURIComponent(id)}/${Math.max(1, season || 1)}/${Math.max(1, episode || 1)}`;
  const params = new URLSearchParams();
  params.set('autoplay', '0');
  params.set('servers', candidates.join(','));
  params.set('resume', '0');

  return new Promise((resolve) => {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.setAttribute('tabindex', '-1');
    iframe.title = 'Verificando servidor disponível';
    iframe.style.cssText =
      'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;border:0;';
    let settled = false;
    let timer = 0;
    let serverTimer = 0;
    let current: BingeServer | null = null;

    function onMessage(e: MessageEvent) {
      if (e.source !== iframe.contentWindow) return;
      const data = e.data as { source?: string; event?: string; info?: unknown } | null;
      if (!data || data.source !== 'bingeapi_player') return;

      if (data.event === 'serverchange' && typeof data.info === 'string') {
        const serverId = bingeServerIdByName(data.info);
        const server = serverId ? bingeServerById(serverId) : null;
        if (server) {
          current = server;
          window.clearTimeout(serverTimer);
          serverTimer = window.setTimeout(() => finish(current), 1200);
        }
        return;
      }

      if (data.event === 'error' && !settled) {
        const info = typeof data.info === 'string' ? data.info : '';
        if (current && /failed/i.test(info)) {
          current = null;
          window.clearTimeout(serverTimer);
          return;
        }
        finish(null);
      }
    }

    function onAbort() {
      finish(null);
    }

    function cleanup() {
      window.clearTimeout(timer);
      window.clearTimeout(serverTimer);
      window.removeEventListener('message', onMessage);
      signal?.removeEventListener('abort', onAbort);
      iframe.src = 'about:blank';
      iframe.remove();
    }

    function finish(server: BingeServer | null) {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(server);
    }

    window.addEventListener('message', onMessage);
    signal?.addEventListener('abort', onAbort, { once: true });
    timer = window.setTimeout(() => finish(null), timeoutMs);

    iframe.src = `${baseUrl.replace(/\/+$/, '')}${path}?${params.toString()}`;
    document.body.appendChild(iframe);
  });
}
