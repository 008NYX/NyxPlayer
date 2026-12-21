// BingeAPI: player por embed, com IDs do TMDB (os mesmos IDs do catalogo SuperFlix).
// Docs: https://bingeapi.com/docs/
// Rotas: /embed/movie/{tmdb} e /embed/tv/{tmdb}/{temporada}/{episodio}
// Diferenca para o APIPlayer: legenda em portugues (pt-BR) ligada por padrao,
// com busca automatica no OpenSubtitles quando o servidor nao tem a faixa.
// O player nao tem anuncios, nao abre pop-up e nao navega a pagina de fora.

import { bingeServerById, dubbingCandidateIds } from '@/lib/bingeServers';

export const BINGEAPI_BASE = (process.env.BINGEAPI_BASE || 'https://bingeapi.st').replace(/\/+$/, '');

// Servidor que traz o audio dublado em portugues. 95 = Regulus.
// Os outros servidores continuam como reserva, na ordem do player.
const DEFAULT_SERVERS = (process.env.BINGEAPI_SERVERS || '95').trim();

export function buildBingeApiUrl(
  kind: 'filme' | 'serie',
  id: string,
  season?: number,
  episode?: number,
  options?: { color?: string; serverId?: number }
): string {
  const path =
    kind === 'filme'
      ? `/embed/movie/${encodeURIComponent(id)}`
      : `/embed/tv/${encodeURIComponent(id)}/${Math.max(1, season || 1)}/${Math.max(1, episode || 1)}`;

  const q = new URLSearchParams();
  // Sem autoplay: o video espera o clique, mas ja com som (autoplay muta o player).
  q.set('autoplay', '0');
  // Servidor escolhido para dublagem vem primeiro; os multi-áudio ficam logo depois.
  if (options?.serverId && bingeServerById(options.serverId)) {
    q.set('servers', dubbingCandidateIds(options.serverId).join(','));
  } else if (DEFAULT_SERVERS) {
    // Regulus primeiro: e o servidor que tem audio em portugues.
    q.set('servers', DEFAULT_SERVERS);
  }
  // Retoma de onde parou no mesmo aparelho (padrao do player; aqui fica explicito).
  q.set('resume', 'auto');
  // Legenda em portugues do Brasil ligada por padrao.
  q.set('sub_lang', 'pob');
  // Se o servidor nao tiver legenda PT, busca as mais baixadas no OpenSubtitles.
  q.set('sub_os', '1');
  // Visual escuro e sem menu do botao direito.
  q.set('theme', 'dark');
  q.set('right_click', '0');
  // Reaproveita a cor de destaque escolhida em Configuracoes.
  if (options?.color) q.set('color', options.color);

  return `${BINGEAPI_BASE}${path}?${q.toString()}`;
}
