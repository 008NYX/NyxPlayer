// APIPlayer.ru: player por embed, com IDs do TMDB (os mesmos IDs do catalogo SuperFlix).
// Docs: https://apiplayer.ru/#docs
// Rotas: /embed/movie/{tmdb} e /embed/tv/{tmdb}/{temporada}/{episodio}

const BASE = (process.env.APIPLAYER_BASE || 'https://apiplayer.ru').replace(/\/+$/, '');

export function buildApiPlayerUrl(
  kind: 'filme' | 'serie',
  id: string,
  season?: number,
  episode?: number,
  options?: { color?: string }
): string {
  const path =
    kind === 'filme'
      ? `/embed/movie/${encodeURIComponent(id)}`
      : `/embed/tv/${encodeURIComponent(id)}/${Math.max(1, season || 1)}/${Math.max(1, episode || 1)}`;

  const q = new URLSearchParams();
  // Sem autoplay: com autoplay o player se muta sozinho. Assim o video ja abre com som.
  q.set('autoplay', '0');
  // Volta exatamente de onde parou (o player guarda a posicao).
  q.set('resume', 'auto');
  // Legenda em portugues ligada por padrao (o player tambem traduz os botoes para PT).
  q.set('lang', 'pt');
  // Reaproveita a cor de destaque escolhida em Configuracoes.
  if (options?.color) q.set('color', options.color);

  return `${BASE}${path}?${q.toString()}`;
}
