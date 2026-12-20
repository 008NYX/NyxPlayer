import { CalendarItem, Channel, ChannelCategory, Genre, MediaKind, SearchResult } from '@/types';

const BASE = (process.env.STREAMBETTER_BASE || 'https://streambetter.me').replace(/\/+$/, '');

type Params = Record<string, string | number | undefined | null>;
type Json = Record<string, unknown>;

async function getJson<T>(path: string, params: Params = {}, revalidate = 300): Promise<T | null> {
  const url = new URL(`${BASE}${path}`);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  });
  try {
    const res = await fetch(url.toString(), {
      next: { revalidate },
      headers: { 'User-Agent': 'NyxPlayer/1.0', Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

// URL do embed. O StreamBetter usa /filme/{tmdb_id} e /serie/{tmdb_id}/{temporada}/{episodio}.
export function buildSBPlayerUrl(kind: 'filme' | 'serie', id: string, season?: number, episode?: number): string {
  const tmdb = encodeURIComponent(id);
  if (kind === 'filme') return `${BASE}/filme/${tmdb}`;
  return `${BASE}/serie/${tmdb}/${season ?? 1}/${episode ?? 1}`;
}

const CATALOG: Record<MediaKind, { path: string; type?: string }> = {
  filme: { path: '/api/titles', type: 'movie' },
  serie: { path: '/api/titles', type: 'tv' },
  anime: { path: '/api/animes' },
  dorama: { path: '/api/doramas' },
};

function idsOf(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => String((item as { tmdb_id?: number | string })?.tmdb_id ?? ''))
    .filter(Boolean);
}

export async function getCatalogIds(kind: MediaKind, limit = 60): Promise<string[]> {
  const cfg = CATALOG[kind];
  const data = await getJson<{ titles?: unknown[] }>(cfg.path, { type: cfg.type, limit }, 600);
  return idsOf(data?.titles);
}

// O StreamBetter não expõe gêneros. As abas de gênero ficam vazias.
export async function getGenres(_kind: MediaKind): Promise<Genre[]> {
  return [];
}

export async function getChannels(params: { q?: string; genre?: string; limit?: number } = {}): Promise<Channel[]> {
  const data = await getJson<{ channels?: Json[] }>('/api/channels', { limit: params.limit ?? 100 }, 300);
  let list: Channel[] = (data?.channels ?? []).map((c) => ({
    id: String(c.id ?? ''),
    name: String(c.name ?? c.id ?? 'Canal'),
    logo_url: typeof c.image === 'string' ? c.image : undefined,
    category: typeof c.category === 'string' ? c.category : undefined,
    embed_url: `${BASE}/canal/${encodeURIComponent(String(c.id ?? ''))}`,
  }));

  if (params.q) {
    const q = params.q.toLowerCase();
    list = list.filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q));
  }
  if (params.genre) {
    const g = params.genre.toLowerCase();
    list = list.filter((c) => (c.category || '').toLowerCase().includes(g));
  }
  return list;
}

export async function getChannelCategories(): Promise<ChannelCategory[]> {
  const data = await getJson<{ categories?: Json[] }>('/api/channels', { limit: 1 }, 3600);
  return (data?.categories ?? [])
    .map((c) => String(c.name ?? ''))
    .filter(Boolean)
    .map((name) => ({ id: name, name }));
}

export async function getCalendar(): Promise<CalendarItem[]> {
  const data = await getJson<{ releases?: Json[] }>('/api/calendario', { limit: 100 }, 300);
  return (data?.releases ?? []).map((r) => ({
    title: String(r.release_title ?? r.episode_title ?? 'Lançamento'),
    tmdb_id: typeof r.tmdb_id === 'number' ? r.tmdb_id : undefined,
    poster: typeof r.poster_path === 'string' ? r.poster_path : undefined,
    air_date: typeof r.air_date === 'string' ? r.air_date : undefined,
    date: typeof r.air_date === 'string' ? r.air_date : undefined,
    season: typeof r.season_number === 'number' ? r.season_number : undefined,
    number: typeof r.episode_number === 'number' ? r.episode_number : undefined,
    episode: typeof r.episode_title === 'string' ? r.episode_title : undefined,
    // 1 = filme, 2 = série (o calendário da interface usa estes números)
    type: r.kind === 'movie' ? 1 : 2,
  }));
}

export async function search(q: string, limit = 20): Promise<SearchResult> {
  const channels = await getChannels({ q });
  return {
    channels: channels.slice(0, limit),
    meta: { query: q, total_channels: channels.length, total_results: channels.length },
  };
}

export { BASE as STREAMBETTER_BASE };
