import { storeRead, storeUpdate } from './store';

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

// Chave da biblioteca: cada perfil tem o próprio histórico. Sem perfil ativo,
// os dados ficam no nível da conta (formato antigo).
export function libraryOwnerKey(accountId: string, profileId?: string | null): string {
  return profileId ? `${accountId}:${profileId}` : accountId;
}

// Copia o histórico antigo da conta (sem perfil) para o primeiro perfil criado.
export async function migrateLibraryToProfile(accountId: string, profileId: string): Promise<void> {
  const target = libraryOwnerKey(accountId, profileId);
  await storeUpdate<ProgressMap | null>(PROGRESS_STORE, (raw) => {
    const map: ProgressMap = raw && typeof raw === 'object' ? { ...raw } : {};
    if (Array.isArray(map[accountId]) && map[accountId].length > 0 && !map[target]?.length) {
      map[target] = map[accountId];
    }
    return map;
  });
  await storeUpdate<WatchedMap | null>(WATCHED_STORE, (raw) => {
    const map: WatchedMap = raw && typeof raw === 'object' ? { ...raw } : {};
    if (Array.isArray(map[accountId]) && map[accountId].length > 0 && !map[target]?.length) {
      map[target] = map[accountId];
    }
    return map;
  });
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
  await storeUpdate<ProgressMap | null>(PROGRESS_STORE, (raw) => {
    const map: ProgressMap = raw && typeof raw === 'object' ? { ...raw } : {};
    const list = (map[accountId] || []).filter(
      (e) => !(e.kind === entry.kind && e.id === entry.id)
    );
    map[accountId] = [entry, ...list].slice(0, MAX_PROGRESS);
    return map;
  });
}

export async function removeProgress(accountId: string, kind: string, id: string): Promise<void> {
  await storeUpdate<ProgressMap | null>(PROGRESS_STORE, (raw) => {
    const map: ProgressMap = raw && typeof raw === 'object' ? { ...raw } : {};
    map[accountId] = (map[accountId] || []).filter((e) => !(e.kind === kind && e.id === id));
    return map;
  });
}

export async function readWatched(accountId: string): Promise<WatchedEntry[]> {
  const all = (await storeRead<WatchedMap>(WATCHED_STORE)) || {};
  const list = all[accountId];
  return Array.isArray(list) ? list : [];
}

export async function toggleWatched(accountId: string, entry: WatchedEntry): Promise<boolean> {
  let nowWatched = false;
  await storeUpdate<WatchedMap | null>(WATCHED_STORE, (raw) => {
    const map: WatchedMap = raw && typeof raw === 'object' ? { ...raw } : {};
    const list = map[accountId] || [];
    const key = episodeKey(entry.kind, entry.id, entry.season, entry.episode);
    const exists = list.some((e) => episodeKey(e.kind, e.id, e.season, e.episode) === key);
    nowWatched = !exists;
    map[accountId] = exists
      ? list.filter((e) => episodeKey(e.kind, e.id, e.season, e.episode) !== key)
      : [entry, ...list].slice(0, MAX_WATCHED);
    return map;
  });
  return nowWatched;
}
