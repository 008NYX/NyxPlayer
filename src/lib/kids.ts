import type { MediaKind, TmdbDetails } from '@/types';

// Limite de classificação etária para perfis kids.
export const KIDS_MAX_AGE = 12;

// Gêneros TMDB que nunca entram no catálogo infantil, mesmo com classificação baixa.
const BLOCKED_GENRES = new Set<number>([27, 53, 80, 10752, 10763, 10764, 10766, 10767, 10768]);

// Gêneros que confirmam conteúdo infantil/familiar.
const KIDS_GENRES_IDS = new Set<number>([16, 10751, 10762]);
// Sem selo Infantil, o título precisa ser bem leve (classificação até 10 anos).
const STRICT_MAX_AGE = 10;

// Títulos adultos que podem ter classificação 12 no Brasil mas não são conteúdo kids.
const ADULT_TITLE_PATTERN = /(simpsons|bob'?s burgers|family guy|rick and morty|south park|futurama|american dad|bojack horseman|big mouth|disenchantment|paradise pd|brickleberry|farzar|inside job|f is for family|tuca (?:&|and) bertie|hazbin hotel|helluva boss|robot chicken|aqua teen|mr\.? pickles|superjail|metalocalypse|beavis and butt-?head|clone high|human resources|smiling friends|santa inc|petey|common side effects|krapopolis|duncanville|central park|the great north|housebroken|royal crackers|velma|harley quinn|creature commandos|invincible|castlevania|arcane|cyberpunk|blue eye samurai|the boys|euphoria|regular show|apenas um show)/i;

export function isBlockedKidsTitle(title?: string | null): boolean {
  return !!title && ADULT_TITLE_PATTERN.test(title);
}

const BR_AGES: Record<string, number> = {
  L: 0, LIVRE: 0, '0': 0, '10': 10, '12': 12, '14': 14, '16': 16, '18': 18,
};
const US_MOVIE_AGES: Record<string, number> = {
  G: 0, PG: 10, 'PG-13': 13, R: 17, 'NC-17': 18,
};
const US_TV_AGES: Record<string, number> = {
  'TV-Y': 0, 'TV-Y7': 7, 'TV-G': 0, 'TV-PG': 10, 'TV-14': 14, 'TV-MA': 17,
};

// Gêneros disponíveis nos filtros do catálogo infantil (ids do TMDB).
export const KIDS_GENRES: Record<MediaKind, { id: string; name: string }[]> = {
  filme: [
    { id: '16', name: 'Animação' },
    { id: '10751', name: 'Família' },
    { id: '12', name: 'Aventura' },
    { id: '35', name: 'Comédia' },
    { id: '14', name: 'Fantasia' },
  ],
  serie: [
    { id: '16', name: 'Animação' },
    { id: '10762', name: 'Infantil' },
    { id: '10759', name: 'Aventura' },
    { id: '35', name: 'Comédia' },
  ],
  anime: [
    { id: '16', name: 'Animação' },
    { id: '10759', name: 'Aventura' },
    { id: '35', name: 'Comédia' },
  ],
  dorama: [
    { id: '10762', name: 'Infantil' },
    { id: '16', name: 'Animação' },
    { id: '35', name: 'Comédia' },
  ],
};

function maxAgeFrom(values: string[], table: Record<string, number>): number | null {
  let best: number | null = null;
  for (const raw of values) {
    const key = String(raw || '').trim().toUpperCase();
    if (!key) continue;
    const age = table[key];
    if (typeof age === 'number' && (best === null || age > best)) best = age;
  }
  return best;
}

// Idade mínima recomendada a partir do TMDB. Cruza todas as classificações BR e EUA
// (usando a mais restritiva) para não deixar passar títulos com classificação duplicada.
export function kidsAgeRating(details: TmdbDetails, kind: MediaKind | 'movie' | 'tv'): number | null {
  if (!details || details.adult) return 999;
  const isMovie = kind === 'filme' || kind === 'movie';

  let brAge: number | null = null;
  let usAge: number | null = null;
  if (isMovie) {
    const groups = details.release_dates?.results || [];
    const br = groups.filter((g) => g.iso_3166_1 === 'BR');
    const us = groups.filter((g) => g.iso_3166_1 === 'US');
    brAge = maxAgeFrom(br.flatMap((g) => (g.release_dates || []).map((r) => r.certification || '')), BR_AGES);
    usAge = maxAgeFrom(us.flatMap((g) => (g.release_dates || []).map((r) => r.certification || '')), US_MOVIE_AGES);
  } else {
    const ratings = details.content_ratings?.results || [];
    brAge = maxAgeFrom(ratings.filter((r) => r.iso_3166_1 === 'BR').map((r) => r.rating || ''), BR_AGES);
    usAge = maxAgeFrom(ratings.filter((r) => r.iso_3166_1 === 'US').map((r) => r.rating || ''), US_TV_AGES);
  }
  if (brAge === null) return usAge;
  if (usAge === null) return brAge;
  return Math.max(brAge, usAge);
}

// Só libera no perfil kids o que tem classificação confirmada até 12 anos,
// gênero infantil/familiar e nenhum gênero bloqueado. Sem classificação => bloqueado.
export function isKidsSafe(details: TmdbDetails | null | undefined, kind: MediaKind | 'movie' | 'tv'): boolean {
  if (!details || details.adult) return false;
  if (isBlockedKidsTitle(details.title || details.name)) return false;
  const age = kidsAgeRating(details, kind);
  if (age === null || age > KIDS_MAX_AGE) return false;
  const genreIds = (details.genres || []).map((g) => g.id);
  if (genreIds.some((id) => BLOCKED_GENRES.has(id))) return false;
  // Selo Infantil (Kids) garante classificação até 12 anos.
  if (genreIds.includes(10762)) return true;
  const isMovie = kind === 'filme' || kind === 'movie';
  // Em séries, o gênero Família do TMDB é pouco confiável (sitcoms adultas);
  // fora a animação, só entra com selo Infantil.
  if (!isMovie && !genreIds.includes(16)) return false;
  // Família ou Animação sem selo infantil só entra se for bem leve (até 10 anos).
  const familyOrAnimation = genreIds.includes(10751) || genreIds.includes(16);
  return familyOrAnimation && age <= STRICT_MAX_AGE;
}

// Filtra resultados de listas do TMDB (que trazem genre_ids em vez de genres).
export function isKidsSafeListItem(item: Pick<TmdbDetails, 'adult' | 'genre_ids' | 'title' | 'name'> | null | undefined): boolean {
  if (!item || item.adult) return false;
  if (isBlockedKidsTitle(item.title || item.name)) return false;
  const ids = item.genre_ids || [];
  if (ids.some((id) => BLOCKED_GENRES.has(id))) return false;
  return ids.some((id) => KIDS_GENRES_IDS.has(id));
}
