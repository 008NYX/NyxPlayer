// VidFast: player por embed, com IDs do TMDB ou IMDb.
// Docs: https://vidfast.pro
// Rotas: /movie/{id} e /tv/{id}/{temporada}/{episodio} no dominio vidfast.vc.
// Legenda em portugues ligada pela URL (sub=pt). O audio dublado depende do
// servidor: o player lista os servidores e o usuario troca no menu Servers.

const BASE = (process.env.VIDFAST_BASE || 'https://vidfast.vc').replace(/\/+$/, '');

export function buildVidFastUrl(
  kind: 'filme' | 'serie',
  id: string,
  season?: number,
  episode?: number,
  options?: { color?: string }
): string {
  const path =
    kind === 'filme'
      ? `/movie/${encodeURIComponent(id)}`
      : `/tv/${encodeURIComponent(id)}/${Math.max(1, season || 1)}/${Math.max(1, episode || 1)}`;

  const q = new URLSearchParams();
  // Sem autoplay: o video espera o clique, ja com som.
  q.set('autoPlay', 'false');
  // Legenda em portugues por padrao.
  q.set('sub', 'pt');
  // Cor de destaque escolhida em Configuracoes (hex sem #).
  if (options?.color) q.set('theme', options.color.replace('#', ''));
  // Sem botao de transmissao.
  q.set('chromecast', 'false');

  return `${BASE}${path}?${q.toString()}`;
}

export { BASE as VIDFAST_BASE };
