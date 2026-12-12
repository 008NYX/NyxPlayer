import { TmdbDetails, TmdbSeason } from '@/types';

const TMDB = 'https://api.themoviedb.org/3';
// Fallback de leitura pública: permite capas/títulos/detalhes funcionarem out-of-the-box.
// Prefira definir TMDB_API_KEY no .env.local para produção/controle de cota.
const TMDB_PUBLIC_FALLBACK = '2dca580c2a14b55200e784d157207b4d';
const KEY = process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || process.env.TMDB_KEY || TMDB_PUBLIC_FALLBACK;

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
  return tmdb<TmdbDetails>(`/${t}/${encodeURIComponent(id)}`, { append_to_response: 'credits' }, 3600);
}

export async function getSeason(tvId: string, season: number): Promise<TmdbSeason | null> {
  return tmdb<TmdbSeason>(`/tv/${encodeURIComponent(tvId)}/season/${season}`, {}, 3600);
}

export async function getTrending(kind: string): Promise<TmdbDetails[]> {
  const t = kindToTmdb(kind);
  const data = await tmdb<{ results: TmdbDetails[] }>(`/trending/${t}/week`, {}, 1800);
  return data?.results || [];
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

// Batch-resolve IDs to details (limited concurrency)
export async function resolveIds(kind: string, ids: string[], limit = 20): Promise<TmdbDetails[]> {
  const slice = ids.slice(0, limit);
  const results = await Promise.all(slice.map(id => getDetails(kind, id)));
  return results.filter(Boolean) as TmdbDetails[];
}

export function hasTmdbKey() { return hasKey(); }
