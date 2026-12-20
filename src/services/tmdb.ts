import { TmdbDetails, TmdbSeason } from '@/types';
import { KIDS_MAX_AGE, isKidsSafe, isKidsSafeListItem } from '@/lib/kids';

const TMDB = 'https://api.themoviedb.org/3';
// A chave vem somente do ambiente (TMDB_API_KEY no .env.local / deploy).
const KEY = process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || process.env.TMDB_KEY || '';

function hasKey() { return Boolean(KEY); }

async function tmdb<T>(path: string, params: Record<string, string> = {}, revalidate = 3600): Promise<T | null> {
  if (!hasKey()) return null;
  const url = new URL(`${TMDB}${path}`);
  url.searchParams.set('api_key', KEY!);
  url.searchParams.set('language', 'pt-BR');
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  try {
    const res = await fetch(url.toString(), { next: { revalidate } });
    if (!res.ok) return null;
    return res.json() as Promise<T>;
  } catch { return null; }
}

export type TmdbKind = 'movie' | 'tv';

export function kindToTmdb(kind: string): TmdbKind {
  return kind === 'filme' ? 'movie' : 'tv';
}

export async function getDetails(kind: string, id: string): Promise<TmdbDetails | null> {
  const t = kindToTmdb(kind);
  return tmdb<TmdbDetails>(`/${t}/${encodeURIComponent(id)}`, { append_to_response: 'credits,release_dates,content_ratings' }, 3600);
}

export async function getSeason(tvId: string, season: number): Promise<TmdbSeason | null> {
  return tmdb<TmdbSeason>(`/tv/${encodeURIComponent(tvId)}/season/${season}`, {}, 3600);
}

export async function getTrending(kind: string): Promise<TmdbDetails[]> {
  const t = kindToTmdb(kind);
  const data = await tmdb<{ results: TmdbDetails[] }>(`/trending/${t}/week`, {}, 1800);
  return data?.results || [];
}

// Em alta na semana ou no dia, misturando filmes e séries.
export async function getTrendingAll(window: 'day' | 'week' = 'week'): Promise<(TmdbDetails & { media_type?: string })[]> {
  const data = await tmdb<{ results: (TmdbDetails & { media_type?: string })[] }>(`/trending/all/${window}`, {}, 1800);
  return (data?.results || []).filter((r) => r.media_type === 'movie' || r.media_type === 'tv');
}

export async function getPopular(kind: string, page = 1): Promise<TmdbDetails[]> {
  const t = kindToTmdb(kind);
  const data = await tmdb<{ results: TmdbDetails[] }>(`/${t}/popular`, { page: String(page) }, 1800);
  return data?.results || [];
}

export async function getTopRated(kind: string): Promise<TmdbDetails[]> {
  const t = kindToTmdb(kind);
  const data = await tmdb<{ results: TmdbDetails[] }>(`/${t}/top_rated`, {}, 3600);
  return data?.results || [];
}

export async function searchMulti(query: string): Promise<(TmdbDetails & { media_type?: string })[]> {
  const data = await tmdb<{ results: (TmdbDetails & { media_type?: string })[] }>('/search/multi', { query, include_adult: 'false' }, 600);
  return (data?.results || []).filter((r) => r.media_type === 'movie' || r.media_type === 'tv');
}

export async function discoverByProvider(kind: string, providerId: number, page = 1): Promise<TmdbDetails[]> {
  const t = kindToTmdb(kind);
  const data = await tmdb<{ results: TmdbDetails[] }>(`/discover/${t}`, {
    with_watch_providers: String(providerId),
    watch_region: 'BR',
    with_watch_monetization_types: 'flatrate|ads|free',
    sort_by: 'popularity.desc',
    include_adult: 'false',
    page: String(page),
  }, 1800);
  return data?.results || [];
}

// Catálogo infantil: classificação brasileira até 12 anos + gêneros infantis/familiares.
export async function discoverKids(kind: 'filme' | 'serie' | 'anime' | 'dorama', opts: { genre?: string; page?: number } = {}): Promise<{ items: TmdbDetails[]; totalPages: number }> {
  const isMovie = kind === 'filme';
  const t: TmdbKind = isMovie ? 'movie' : 'tv';
  const page = Math.min(20, Math.max(1, Math.floor(opts.page || 1)));
  const genre = /^\d{1,6}$/.test(opts.genre || '') ? opts.genre! : '';

  const params: Record<string, string> = {
    certification_country: 'BR',
    'certification.lte': String(KIDS_MAX_AGE),
    include_adult: 'false',
    sort_by: 'popularity.desc',
    page: String(page),
  };

  if (isMovie) {
    params.with_genres = genre ? `16|10751,${genre}` : '16|10751';
    params['vote_count.gte'] = '30';
  } else {
    params['vote_count.gte'] = '10';
    if (kind === 'anime') {
      params.with_genres = genre ? `16|10762,${genre}` : '16|10762';
      params.with_original_language = 'ja';
    } else if (kind === 'dorama') {
      params.with_genres = genre ? `10762,${genre}` : '10762';
      params.with_original_language = 'ko|zh|th|ja';
      params.without_genres = '16';
    } else {
      params.with_genres = genre ? `16|10751|10762,${genre}` : '16|10751|10762';
    }
  }

  const data = await tmdb<{ results?: TmdbDetails[]; total_pages?: number }>(`/discover/${t}`, params, 1800);
  const candidates = (data?.results || []).filter((r) => isKidsSafeListItem(r));
  // Confere a classificação completa de cada título antes de listar no perfil kids.
  const items: TmdbDetails[] = [];
  const CHUNK = 6;
  for (let i = 0; i < candidates.length; i += CHUNK) {
    const chunk = candidates.slice(i, i + CHUNK);
    const checked = await Promise.all(chunk.map(async (it) => {
      const details = await getDetails(kind, String(it.id)).catch(() => null);
      return isKidsSafe(details, kind) ? it : null;
    }));
    for (const it of checked) if (it) items.push(it);
  }
  return { items, totalPages: Math.min(20, Math.max(1, data?.total_pages || 1)) };
}

export type KidsHomeItem = TmdbDetails & { kind: 'filme' | 'serie' };
export interface KidsHomeCategory {
  id: string; title: string; eyebrow: string; href?: string; items: KidsHomeItem[];
}

function toKidsItems(list: TmdbDetails[], kind: 'filme' | 'serie'): KidsHomeItem[] {
  const seen = new Set<number>();
  const out: KidsHomeItem[] = [];
  for (const d of list) {
    if (!d || !d.id || !d.poster_path) continue;
    if (!(d.title || d.name)) continue;
    if (seen.has(d.id)) continue;
    seen.add(d.id);
    out.push({ ...d, kind });
    if (out.length >= 18) break;
  }
  return out;
}

// Vitrine da home infantil: só títulos kids com classificação até 12 anos.
export async function getKidsHome(): Promise<KidsHomeCategory[]> {
  const [movies, animation, series, animes] = await Promise.all([
    discoverKids('filme'),
    discoverKids('filme', { genre: '16' }),
    discoverKids('serie'),
    discoverKids('anime'),
  ]);
  const data: KidsHomeCategory[] = [
    { id: 'kids-filmes', title: 'Filmes para crianças', eyebrow: 'Kids', href: '/filmes', items: toKidsItems(movies.items, 'filme') },
    { id: 'kids-animacao', title: 'Animação', eyebrow: 'Kids', href: '/filmes', items: toKidsItems(animation.items, 'filme') },
    { id: 'kids-series', title: 'Séries para crianças', eyebrow: 'Kids', href: '/series', items: toKidsItems(series.items, 'serie') },
    { id: 'kids-animes', title: 'Animes para crianças', eyebrow: 'Kids', href: '/animes', items: toKidsItems(animes.items, 'serie') },
  ];
  return data.filter((c) => c.items.length > 0);
}

// Batch-resolve IDs to details (limited concurrency)
export async function resolveIds(kind: string, ids: string[], limit = 20): Promise<TmdbDetails[]> {
  const slice = ids.slice(0, limit);
  const results = await Promise.all(slice.map(id => getDetails(kind, id)));
  return results.filter(Boolean) as TmdbDetails[];
}

export function hasTmdbKey() { return hasKey(); }
