// Peachify: player por embed, com IDs do TMDB.
// Docs: https://peachify.pro
// Rotas: /embed/movie/{tmdb} e /embed/tv/{tmdb}/{temporada}/{episodio}
// Diferenca para o BingeAPI: o audio e a legenda em portugues sao escolhidos
// direto pela URL (dub=Portuguese, sub=Portuguese), com reserva automatica
// quando o servidor nao tem a faixa.

const BASE = (process.env.PEACHIFY_BASE || 'https://peachify.pro').replace(/\/+$/, '');

export function buildPeachifyUrl(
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
  // Audio e legenda em portugues por padrao.
  q.set('dub', 'Portuguese');
  q.set('sub', 'Portuguese');
  // Sem autoplay: o video espera o clique, ja com som.
  q.set('autoPlay', 'false');
  // Cor de destaque escolhida em Configuracoes.
  if (options?.color) q.set('accent', options.color);
  // Limpa a interface: sem botao de transmissao e sem miniatura.
  q.set('cast', 'hide');
  q.set('pip', 'hide');

  return `${BASE}${path}?${q.toString()}`;
}

export { BASE as PEACHIFY_BASE };
