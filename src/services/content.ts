// Camada única de conteúdo. Troca o provedor com a variável CONTENT_PROVIDER:
//   CONTENT_PROVIDER=streambetter  -> StreamBetter
//   CONTENT_PROVIDER=superflix     -> SuperFlixAPI (padrão)

import * as sf from './superflix';
import * as sb from './streambetter';
import * as ba from './bingeapi';
import * as vf from './vidfast';
import * as cn from './canais';
import { CalendarItem, Channel, ChannelCategory, Genre, MediaKind, SearchResult, SportEvent } from '@/types';

export const PROVIDER: 'superflix' | 'streambetter' =
  (process.env.CONTENT_PROVIDER || 'superflix').toLowerCase() === 'streambetter' ? 'streambetter' : 'superflix';

export const isStreambetter = PROVIDER === 'streambetter';

// Players do catálogo: BingeAPI (padrão, sem anúncios e com legenda PT-BR)
// e VidFast como reserva (legenda em português e troca de servidor no player).
// O Peachify saiu: peachify.pro responde 404 em todas as rotas.
export const PLAYER_PROVIDER = 'bingeapi' as const;

export async function getCatalog(kind: MediaKind, type: 'tmdb' | 'imdb' = 'tmdb'): Promise<string[]> {
  return isStreambetter ? sb.getCatalogIds(kind) : sf.getCatalog(kind, type);
}

export async function getByGenre(kind: MediaKind, genero: string, type: 'tmdb' | 'imdb' = 'tmdb'): Promise<string[]> {
  return isStreambetter ? sb.getCatalogIds(kind) : sf.getByGenre(kind, genero, type);
}

export async function getGenres(kind: MediaKind): Promise<Genre[]> {
  return isStreambetter ? sb.getGenres(kind) : sf.getGenres(kind);
}

// Canais ao vivo vêm do player rdcanais.pro, não do SuperFlix/Rei dos Embeds.
export async function getChannels(params: { q?: string; genre?: string; limit?: number } = {}): Promise<Channel[]> {
  return cn.getChannels(params);
}

export async function getChannelCategories(): Promise<ChannelCategory[]> {
  return cn.getChannelCategories();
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
  const base = isStreambetter ? await sb.search(q, limit) : await sf.search(q, limit);
  const channels = await getChannels({ q }).catch(() => base.channels);
  return { ...base, channels: channels.slice(0, limit) };
}

export interface PlayerSource {
  id: 'vidfast' | 'bingeapi' | 'superflix' | 'streambetter';
  label: string;
  url: string;
}

// Lista de players permitidos, na ordem de preferência.
export function buildPlayerSources(
  kind: 'filme' | 'serie',
  id: string,
  season?: number,
  episode?: number,
  options?: { noEpList?: boolean; color?: string; noLink?: boolean; transparent?: boolean }
): PlayerSource[] {
  const sources: PlayerSource[] = [];
  // Binge primeiro: sem anúncios, legenda PT-BR e servidor Regulus (dublado).
  sources.push({
    id: 'bingeapi',
    label: 'Binge',
    url: ba.buildBingeApiUrl(kind, id, season, episode, options),
  });
  // VidFast como reserva manual: legenda em português e menu de servidores.
  sources.push({
    id: 'vidfast',
    label: 'VidFast',
    url: vf.buildVidFastUrl(kind, id, season, episode, options),
  });
  return sources;
}

export function buildPlayerUrl(
  kind: 'filme' | 'serie',
  id: string,
  season?: number,
  episode?: number,
  options?: { noEpList?: boolean; color?: string; noLink?: boolean; transparent?: boolean }
): string {
  return buildPlayerSources(kind, id, season, episode, options)[0].url;
}
