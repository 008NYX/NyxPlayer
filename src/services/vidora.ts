// Vidora: player por embed, com IDs do TMDB (os mesmos IDs do catalogo).
// Docs: https://vidora.ac/
// Rotas: /movie/{tmdb} e /tv/{tmdb}/{temporada}/{episodio}
// Funciona dentro do sandbox do NyxPlayer (nao abre pop-up nem redireciona).
// Tem menu de servidores e de audio. O servidor Lyra traz a faixa
// "Portuguese (BR)" dublada em varios titulos (ex.: Clube da Luta, Round 6, GoT).

const BASE = (process.env.VIDORA_BASE || 'https://vidora.ac').replace(/\/+$/, '');

export function buildVidoraUrl(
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
  q.set('autoplay', 'false');
  // Mostra o poster antes de dar play.
  q.set('poster', 'true');
  // Botao de proximo episodio nas series.
  if (kind === 'serie') q.set('nextbutton', 'true');
  // Cor de destaque escolhida em Configuracoes (hex sem #).
  const color = options?.color?.replace('#', '');
  if (color) {
    q.set('primaryColor', color);
    q.set('iconColor', color);
  }

  return `${BASE}${path}?${q.toString()}`;
}

export { BASE as VIDORA_BASE };
