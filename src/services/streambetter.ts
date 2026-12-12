import { CalendarItem, Channel, ChannelCategory, Genre, MediaKind, SearchResult, SportEvent } from '@/types';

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

export function sbChannelUrl(id: string): string {
  return `${BASE}/canal/${encodeURIComponent(id)}`;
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

function fromGame(game: Json): SportEvent {
  const data = (game.data ?? {}) as Json;
  const timer = (data.timer ?? {}) as { start?: number };
  const teams = (data.teams ?? {}) as Json;
  const home = (teams.home ?? {}) as { name?: string };
  const away = (teams.away ?? {}) as { name?: string };
  const players = Array.isArray(game.players) ? (game.players as string[]) : [];
  const start = typeof timer.start === 'number' ? timer.start * 1000 : 0;
  const title = String(game.title ?? `${home.name ?? ''} x ${away.name ?? ''}`.trim());

  return {
    id: players[0]?.split('/').pop() || title,
    name: title,
    title,
    sport: typeof game.sport === 'string' ? game.sport : undefined,
    competition: typeof data.league === 'string' ? data.league : undefined,
    image: typeof game.image === 'string' ? game.image : undefined,
    event_logo: typeof game.image === 'string' ? game.image : undefined,
    status: start && start <= Date.now() ? 'Ao vivo' : undefined,
    date: start ? new Date(start).toISOString().slice(0, 10) : undefined,
    time: start ? new Date(start).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : undefined,
    play_event_url: players[0],
  };
}

export async function getEvents(params: { q?: string } = {}): Promise<SportEvent[]> {
  const [games, events] = await Promise.all([
    getJson<{ games?: Json[] }>('/api/games', {}, 120),
    getJson<{ events?: Json[] }>('/api/events', {}, 120),
  ]);

  const list: SportEvent[] = [
    ...(games?.games ?? []).map(fromGame),
    ...(events?.events ?? []).map(fromGame),
  ];

  if (!params.q) return list;
  const q = params.q.toLowerCase();
  return list.filter((e) => `${e.name ?? ''} ${e.competition ?? ''} ${e.sport ?? ''}`.toLowerCase().includes(q));
}

export async function getEventCategories(): Promise<{ id: string; name: string }[]> {
  const data = await getJson<{ sports?: { name?: string }[] }>('/api/games', {}, 300);
  return (data?.sports ?? []).map((s) => String(s.name ?? '')).filter(Boolean).map((name) => ({ id: name, name }));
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
  const [channels, events] = await Promise.all([getChannels({ q }), getEvents({ q })]);
  const total = channels.length + events.length;
  return {
    channels: channels.slice(0, limit),
    events: events.slice(0, limit),
    meta: { query: q, total_channels: channels.length, total_events: events.length, total_results: total },
  };
}

function xmltvDate(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())} +0000`;
}

export async function getGuide() {
  const [page1, page2, page3, epg] = await Promise.all([
    getJson<{ channels?: Json[] }>('/api/channels', { limit: 100, page: 1 }, 1800),
    getJson<{ channels?: Json[] }>('/api/channels', { limit: 100, page: 2 }, 1800),
    getJson<{ channels?: Json[] }>('/api/channels', { limit: 100, page: 3 }, 1800),
    getJson<{ channels?: Record<string, Json[]> }>('/api/epg', { channel: 'all' }, 1800),
  ]);

  const names = new Map<string, { name: string; icon?: string }>();
  const allChannels = [...(page1?.channels ?? []), ...(page2?.channels ?? []), ...(page3?.channels ?? [])];
  for (const c of allChannels) {
    names.set(String(c.id ?? ''), {
      name: String(c.name ?? c.id ?? ''),
      icon: typeof c.image === 'string' ? c.image : undefined,
    });
  }

  const map = epg?.channels ?? {};
  const pretty = (id: string) =>
    id.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());

  const channels = Object.keys(map).slice(0, 120).map((id) => ({
    id,
    name: names.get(id)?.name || pretty(id),
    icon: names.get(id)?.icon,
  }));

  const programmes: { channel: string; start: string; stop?: string; title: string; desc?: string; icon?: string }[] = [];
  for (const [channel, list] of Object.entries(map)) {
    for (const p of list ?? []) {
      const start = typeof p.startAt === 'number' ? p.startAt * 1000 : 0;
      const stop = typeof p.stopAt === 'number' ? p.stopAt * 1000 : 0;
      if (!start) continue;
      programmes.push({
        channel,
        start: xmltvDate(start),
        stop: stop ? xmltvDate(stop) : undefined,
        title: String(p.title ?? 'Programa'),
        desc: typeof p.description === 'string' ? p.description : undefined,
        icon: typeof p.image === 'string' ? p.image : undefined,
      });
    }
  }

  return {
    channels,
    programmes: programmes.slice(0, 4000),
    totalChannels: channels.length,
    totalProgrammes: programmes.length,
  };
}

export { BASE as STREAMBETTER_BASE };
