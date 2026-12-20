export type MediaKind = 'filme' | 'serie' | 'anime' | 'dorama';

export interface CatalogItem {
  id: string;
  kind: MediaKind;
  title?: string;
  poster?: string;
  backdrop?: string;
  rating?: number;
  year?: string;
  overview?: string;
  genres?: string[];
}

export interface Genre {
  id: number | string;
  name: string;
  slug: string;
  items_count?: number;
  contents_url?: string;
}

export interface Channel {
  id: string;
  name: string;
  description?: string;
  logo_url?: string;
  embed_url?: string;
  category?: string;
  is_active?: boolean;
}

export interface ChannelCategory { id: string; name: string; }

export interface SportEvent {
  id?: string;
  name?: string;
  title?: string;
  sport?: string;
  category?: string;
  league?: string;
  competition?: string;
  time?: string;
  date?: string;
  start_time?: string;
  status?: string;
  image?: string;
  thumbnail?: string;
  logo?: string;
  event_logo?: string;
  competition_logo?: string;
  channels?: Channel[] | string[];
  page_url?: string;
  play_event_url?: string;
  visual_model?: string;
  [key: string]: unknown;
}

export interface CalendarItem {
  title: string;
  name?: string;
  episode?: string;
  season?: number;
  number?: number;
  air_date?: string;
  date?: string;
  type?: number | string; // 2=serie,3=anime,4=dorama (observed)
  tmdb_id?: string | number;
  imdb_id?: string;
  poster?: string;
  backdrop?: string;
  status?: string;
}

export interface SearchResult {
  channels: Channel[];
  events: SportEvent[];
  meta?: { query: string; total_channels: number; total_events: number; total_results: number };
}

export interface HistoryItem {
  key?: string; // kind:id:s:e
  kind: MediaKind | 'canal' | 'evento';
  id: string;
  title: string;
  poster?: string;
  image?: string;
  backdrop?: string;
  href?: string;
  season?: number;
  episode?: number;
  progress?: number; // 0-100
  progressLabel?: string;
  watchedAt: number;
  playerUrl?: string;
  extra?: Record<string, string | number>;
}

export interface PlayerOptions {
  noEpList?: boolean;
  color?: string; // hex without #
  noLink?: boolean;
  transparent?: boolean;
}

export interface TmdbDetails {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string;
  backdrop_path?: string;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  runtime?: number;
  episode_run_time?: number[];
  number_of_seasons?: number;
  genres?: { id: number; name: string }[];
  credits?: { cast: { id: number; name: string; character?: string; profile_path?: string }[] };
  seasons?: { id?: number; season_number: number; name: string; episode_count: number; poster_path?: string }[];
  adult?: boolean;
  genre_ids?: number[];
  release_dates?: {
    results?: { iso_3166_1: string; release_dates?: { certification?: string }[] }[];
  };
  content_ratings?: {
    results?: { iso_3166_1: string; rating?: string }[];
  };
}

export interface TmdbSeason {
  season_number: number;
  episodes: { id?: number; episode_number: number; name: string; overview?: string; still_path?: string; air_date?: string; runtime?: number }[];
}

export type TmdbDetail = TmdbDetails;
export type TmdbSeasonDetail = TmdbSeason;
