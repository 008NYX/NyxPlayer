import { dubbed } from '@/config/curation';
import { bingeServerById, type BingeServer } from './bingeServers';
import { storeRead, storeUpdate } from './store';

// Preferência de servidor de dublagem por título. O BingeAPI não expõe um campo
// público de idioma de áudio; a escolha combina curadoria, preferência salva e
// a ordem de servidores multi-áudio.
const STORE = 'dubbing_preferences';
const MAX_ENTRIES = 5000;

interface DubbingPreference {
  serverId: number;
  updatedAt: number;
}

type DubbingMap = Record<string, DubbingPreference>;

export interface DubbingResult {
  server: BingeServer;
}

function dubbingKey(kind: string, id: string): string {
  return `${kind}:${id}`;
}

function defaultServer(): BingeServer {
  const envFirst = Number((process.env.BINGEAPI_SERVERS || '').split(',')[0]?.trim());
  const fromEnv = Number.isInteger(envFirst) ? bingeServerById(envFirst) : null;
  return fromEnv || bingeServerById(95)!;
}

function isCuratedDubbed(kind: string, id: string): boolean {
  return dubbed.some((item) => {
    if (String(item.id) !== String(id)) return false;
    if (item.kind === kind) return true;
    return kind === 'serie' && (item.kind === 'anime' || item.kind === 'dorama');
  });
}

async function readPreferences(): Promise<DubbingMap> {
  try {
    const raw = await storeRead<DubbingMap>(STORE);
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

export async function findDubbingServer(kind: string, id: string): Promise<DubbingResult> {
  const map = await readPreferences();
  const saved = map[dubbingKey(kind, id)];
  const savedServer = saved ? bingeServerById(saved.serverId) : null;
  if (savedServer) return { server: savedServer };

  if (isCuratedDubbed(kind, id)) return { server: bingeServerById(95)! };
  return { server: defaultServer() };
}

export async function saveDubbingServer(kind: string, id: string, serverId: number): Promise<boolean> {
  const server = bingeServerById(serverId);
  if (!server) return false;
  try {
    await storeUpdate<DubbingMap | null>(STORE, (raw) => {
      const map: DubbingMap = raw && typeof raw === 'object' ? { ...raw } : {};
      map[dubbingKey(kind, id)] = { serverId: server.id, updatedAt: Date.now() };
      const keys = Object.keys(map);
      if (keys.length > MAX_ENTRIES) {
        keys.sort((a, b) => map[b].updatedAt - map[a].updatedAt);
        for (const key of keys.slice(MAX_ENTRIES)) delete map[key];
      }
      return map;
    });
    return true;
  } catch {
    return false;
  }
}
