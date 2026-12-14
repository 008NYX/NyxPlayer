// Camada única de conteúdo. Troca o provedor com a variável CONTENT_PROVIDER:
//   CONTENT_PROVIDER=streambetter  -> StreamBetter
//   CONTENT_PROVIDER=superflix     -> SuperFlixAPI (padrão)

import * as sf from './superflix';
import * as sb from './streambetter';
import * as ap from './apiplayer';
import * as ba from './bingeapi';
import { parseXmltv } from '@/lib/xmltv';
import { CalendarItem, Channel, ChannelCategory, Genre, MediaKind, SearchResult, SportEvent } from '@/types';

export const PROVIDER: 'superflix' | 'streambetter' =
  (process.env.CONTENT_PROVIDER || 'superflix').toLowerCase() === 'streambetter' ? 'streambetter' : 'superflix';

export const isStreambetter = PROVIDER === 'streambetter';

// Player separado do catalogo: o catálogo segue no SuperFlix, mas o vídeo pode
// sair do APIPlayer. Troque com PLAYER_PROVIDER=apiplayer no ambiente.
// PLAYER_PROVIDER=bingeapi   -> BingeAPI (legenda PT-BR por padrao)
// PLAYER_PROVIDER=apiplayer  -> APIPlayer
// PLAYER_PROVIDER=superflix  -> player do SuperFlix
const PLAYER_ENV = (process.env.PLAYER_PROVIDER || 'apiplayer').toLowerCase();
export const PLAYER_PROVIDER: 'superflix' | 'apiplayer' | 'bingeapi' =
  PLAYER_ENV === 'superflix' ? 'superflix' : PLAYER_ENV === 'bingeapi' ? 'bingeapi' : 'apiplayer';

export interface GuideChannel { id: string; name: string; icon?: string }
export interface GuideProgramme { channel: string; start: string; stop?: string; title: string; desc?: string; category?: string; icon?: string }
export interface GuideData { channels: GuideChannel[]; programmes: GuideProgramme[]; totalChannels: number; totalProgrammes: number }

export async function getCatalog(kind: MediaKind, type: 'tmdb' | 'imdb' = 'tmdb'): Promise<string[]> {
  return isStreambetter ? sb.getCatalogIds(kind) : sf.getCatalog(kind, type);
}

export async function getByGenre(kind: MediaKind, genero: string, type: 'tmdb' | 'imdb' = 'tmdb'): Promise<string[]> {
  return isStreambetter ? sb.getCatalogIds(kind) : sf.getByGenre(kind, genero, type);
}

export async function getGenres(kind: MediaKind): Promise<Genre[]> {
  return isStreambetter ? sb.getGenres(kind) : sf.getGenres(kind);
}

export async function getChannels(params: { q?: string; genre?: string; limit?: number } = {}): Promise<Channel[]> {
  return isStreambetter ? sb.getChannels(params) : sf.getChannels(params);
}

export async function getChannelCategories(): Promise<ChannelCategory[]> {
  return isStreambetter ? sb.getChannelCategories() : sf.getChannelCategories();
}

export async function getEvents(params: { q?: string } = {}): Promise<SportEvent[]> {
  return isStreambetter ? sb.getEvents(params) : sf.getEvents(params);
}

export async function getEventCategories(): Promise<{ id: string; name: string }[]> {
  return isStreambetter ? sb.getEventCategories() : sf.getEventCategories();
}

export async function getCalendar(): Promise<CalendarItem[]> {
  return isStreambetter ? sb.getCalendar() : sf.getCalendar();
}

export async function search(q: string, limit = 20): Promise<SearchResult> {
  return isStreambetter ? sb.search(q, limit) : sf.search(q, limit);
}

export async function getGuide(): Promise<GuideData> {
  if (isStreambetter) return sb.getGuide();

  const base = process.env.SUPERFLIX_BASE || 'https://superflixapi.boats';
  const res = await fetch(`${base}/lista?category=guia`, {
    headers: { 'User-Agent': 'NyxPlayer/1.0', Accept: 'application/xml,text/xml,*/*' },
    next: { revalidate: 1800 },
  });
  if (!res.ok) throw new Error(`Guia indisponível (${res.status})`);

  const xml = await res.text();
  if (!xml.includes('<tv') && !xml.includes('<programme')) throw new Error('Resposta XMLTV inesperada');

  const parsed = parseXmltv(xml);
  const withProgrammes = new Set(parsed.programmes.map((p) => p.channel));
  const channels = parsed.channels.filter((c) => withProgrammes.has(c.id)).slice(0, 120);
  const allowed = new Set(channels.map((c) => c.id));
  const programmes = parsed.programmes.filter((p) => allowed.has(p.channel)).slice(0, 4000);

  return {
    channels,
    programmes,
    totalChannels: parsed.channels.length,
    totalProgrammes: parsed.programmes.length,
  };
}

export function buildPlayerUrl(
  kind: 'filme' | 'serie',
  id: string,
  season?: number,
  episode?: number,
  options?: { noEpList?: boolean; color?: string; noLink?: boolean; transparent?: boolean }
): string {
  return isStreambetter
    ? sb.buildSBPlayerUrl(kind, id, season, episode)
    : PLAYER_PROVIDER === 'bingeapi'
      ? ba.buildBingeApiUrl(kind, id, season, episode, options)
      : PLAYER_PROVIDER === 'apiplayer'
        ? ap.buildApiPlayerUrl(kind, id, season, episode, options)
        : sf.buildPlayerUrl(kind, id, season, episode, options);
}
