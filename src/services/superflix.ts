import { CalendarItem, Channel, ChannelCategory, Genre, SearchResult, SportEvent, MediaKind } from '@/types';

const BASE = process.env.SUPERFLIX_BASE || process.env.NEXT_PUBLIC_SUPERFLIX_BASE || 'https://superflixapi.boats';

type Params = Record<string, string | number | undefined | null>;

function buildUrl(path: string, params: Params = {}) {
  const url = new URL(path.startsWith('http') ? path : `${BASE}${path.startsWith('/') ? '' : '/'}${path}`);
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v)); });
  return url.toString();
}

async function fetchJson<T>(url: string, revalidate = 300): Promise<T> {
  const isServer = typeof window === 'undefined';
  const res = await fetch(url, isServer ? { next: { revalidate } } : { cache: 'no-store' });
  if (!res.ok) throw new Error(`SuperFlixAPI ${res.status}: ${url}`);
  return res.json() as Promise<T>;
}

// Generic /lista
export async function lista<T = unknown>(params: Params, revalidate = 300): Promise<T> {
  const url = buildUrl('/lista', { format: 'json', ...params });
  return fetchJson<T>(url, revalidate);
}

// --- Catalogs (return array of IDs) ---
export async function getCatalog(kind: MediaKind, type: 'tmdb' | 'imdb' = 'tmdb'): Promise<string[]> {
  const categoryMap: Record<MediaKind, string> = { filme: 'filme', serie: 'serie', anime: 'animes', dorama: 'dorama' };
  const data = await lista<unknown>({ category: categoryMap[kind], type }, 600);
  if (Array.isArray(data)) return data.map(String);
  // some endpoints may wrap
  const any = data as { data?: unknown };
  if (Array.isArray(any?.data)) return any.data.map(String);
  return [];
}

// --- Genres ---
export async function getGenres(kind: MediaKind): Promise<Genre[]> {
  const categoryMap: Record<MediaKind, string> = { filme: 'filme', serie: 'serie', anime: 'anime', dorama: 'dorama' };
  const data = await lista<{ success?: boolean; data?: Genre[]; total?: number }>({ category: categoryMap[kind], type: 'generos' }, 3600);
  return Array.isArray(data?.data) ? data.data : [];
}

export async function getByGenre(kind: MediaKind, genero: string, type: 'tmdb' | 'imdb' = 'tmdb'): Promise<string[]> {
  const categoryMap: Record<MediaKind, string> = { filme: 'filme', serie: 'serie', anime: 'anime', dorama: 'dorama' };
  const data = await lista<unknown>({ category: categoryMap[kind], type, genero }, 600);
  if (Array.isArray(data)) return data.map(String);
  const obj = data as { data?: unknown };
  if (Array.isArray(obj?.data)) return (obj.data as unknown[]).map(String);
  return [];
}

// --- Search ---
export async function search(query: string, limit = 20): Promise<SearchResult> {
  const data = await lista<unknown>({ category: 'pesquisa', q: query, limit }, 60);
  const obj = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const nested = (obj.data && typeof obj.data === 'object' ? obj.data : {}) as Record<string, unknown>;
  const channels = Array.isArray(obj.channels) ? obj.channels : Array.isArray(nested.channels) ? nested.channels : [];
  const events = Array.isArray(obj.events) ? obj.events : Array.isArray(nested.events) ? nested.events : [];
  const meta = (obj.meta || nested.meta) as SearchResult['meta'];
  return { channels: channels as SearchResult['channels'], events: events as SearchResult['events'], meta };
}

// --- Channels ---
export async function getChannels(params: { q?: string; genre?: string; limit?: number } = {}): Promise<Channel[]> {
  const data = await lista<{ success?: boolean; data?: Channel[] }>({ category: 'canais', ...params }, 300);
  return Array.isArray(data?.data) ? data.data : [];
}

export async function getChannelCategories(): Promise<ChannelCategory[]> {
  const data = await lista<{ success?: boolean; data?: ChannelCategory[] }>({ category: 'channel_categories' }, 3600);
  return Array.isArray(data?.data) ? data.data : [];
}

// --- Events ---
export async function getEvents(params: { q?: string } = {}): Promise<SportEvent[]> {
  const data = await lista<{ success?: boolean; data?: SportEvent[] }>({ category: 'eventos', ...params }, 120);
  return Array.isArray(data?.data) ? data.data : [];
}

export async function getEventCategories(): Promise<{ id: string; name: string }[]> {
  const data = await lista<{ success?: boolean; data?: { id: string; name: string }[] }>({ category: 'event_categories' }, 3600);
  return Array.isArray(data?.data) ? data.data : [];
}

// --- Calendar ---
export async function getCalendar(): Promise<CalendarItem[]> {
  const url = buildUrl('/calendario.php');
  const res = await fetch(url, typeof window === 'undefined' ? { next: { revalidate: 300 } } : { cache: 'no-store' });
  if (!res.ok) throw new Error(`Calendario ${res.status}`);
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

// --- Guia XMLTV (raw text) ---
export function getGuiaUrl() { return buildUrl('/lista', { category: 'guia' }); }

// --- Player URL builders ---
export function buildPlayerUrl(kind: 'filme' | 'serie', id: string, season?: number, episode?: number, options?: { noEpList?: boolean; color?: string; noLink?: boolean; transparent?: boolean }) {
  let base = kind === 'filme'
    ? `${BASE}/filme/${encodeURIComponent(id)}`
    : `${BASE}/serie/${encodeURIComponent(id)}${season ? '/' + season : ''}${season && episode ? '/' + episode : ''}`;
  base = base.replace(/([^:]\/)\/+/g, '$1');
  const hashes: string[] = [];
  if (options?.noEpList) hashes.push('noEpList');
  if (options?.noLink) hashes.push('noLink');
  if (options?.transparent) hashes.push('transparent');
  if (options?.color) hashes.push(`color:${options.color.replace('#', '')}`);
  return hashes.length ? `${base}#${hashes.join('&')}` : base;
}

export { BASE as SUPERFLIX_BASE };
