import { storeRead, storeWrite } from './store';

// Biblioteca do assinante: progresso de cada título e episódios já vistos.
// Guardado no MongoDB, separado por conta, para funcionar em qualquer aparelho.

export interface ProgressEntry {
  kind: 'filme' | 'serie' | 'anime' | 'dorama';
  id: string;
  title?: string;
  poster?: string;
  season?: number;
  episode?: number;
  position: number; // segundos
  duration: number; // segundos (0 quando o player não informa)
  updatedAt: number;
}

export interface WatchedEntry {
  kind: ProgressEntry['kind'];
  id: string;
  season?: number;
  episode?: number;
  watchedAt: number;
}

const PROGRESS_STORE = 'library_progress';
const WATCHED_STORE = 'library_watched';
const MAX_PROGRESS = 200;
const MAX_WATCHED = 2000;

// Chave: id da conta. Valor: lista daquela conta.
type ProgressMap = { [accountId: string]: ProgressEntry[] };
type WatchedMap = { [accountId: string]: WatchedEntry[] };

export function progressKey(kind: string, id: string): string {
  return `${kind}:${id}`;
}

export function episodeKey(kind: string, id: string, season?: number, episode?: number): string {
  return `${kind}:${id}:${season || 0}:${episode || 0}`;
}

export async function readProgress(accountId: string): Promise<ProgressEntry[]> {
  const all = (await storeRead<ProgressMap>(PROGRESS_STORE)) || {};
  const list = all[accountId];
  return Array.isArray(list) ? list : [];
}

export async function saveProgress(accountId: string, entry: ProgressEntry): Promise<void> {
  const all = (await storeRead<ProgressMap>(PROGRESS_STORE)) || {};
  const list = (all[accountId] || []).filter(
    (e) => !(e.kind === entry.kind && e.id === entry.id)
  );
  const next = [entry, ...list].slice(0, MAX_PROGRESS);
  all[accountId] = next;
  await storeWrite(PROGRESS_STORE, all);
}

export async function removeProgress(accountId: string, kind: string, id: string): Promise<void> {
  const all = (await storeRead<ProgressMap>(PROGRESS_STORE)) || {};
  all[accountId] = (all[accountId] || []).filter((e) => !(e.kind === kind && e.id === id));
  await storeWrite(PROGRESS_STORE, all);
}

export async function readWatched(accountId: string): Promise<WatchedEntry[]> {
  const all = (await storeRead<WatchedMap>(WATCHED_STORE)) || {};
  const list = all[accountId];
  return Array.isArray(list) ? list : [];
}

export async function toggleWatched(accountId: string, entry: WatchedEntry): Promise<boolean> {
  const all = (await storeRead<WatchedMap>(WATCHED_STORE)) || {};
  const list = all[accountId] || [];
  const key = episodeKey(entry.kind, entry.id, entry.season, entry.episode);
  const exists = list.some((e) => episodeKey(e.kind, e.id, e.season, e.episode) === key);
  const next = exists
    ? list.filter((e) => episodeKey(e.kind, e.id, e.season, e.episode) !== key)
    : [entry, ...list].slice(0, MAX_WATCHED);
  all[accountId] = next;
  await storeWrite(WATCHED_STORE, all);
  return !exists;
}
