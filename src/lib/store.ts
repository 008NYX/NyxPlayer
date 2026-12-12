import { promises as fs } from 'fs';
import path from 'path';

type JsonValue = unknown;

function dataDir(): string {
  return (process.env.NYX_DATA_DIR || '').trim() || 'D:\\StorageNyxPlayer';
}

const LEGACY_DIRS = [
  path.join(process.cwd(), '.data'),
  path.join(process.env.TMPDIR || process.env.TEMP || '/tmp', 'nyxplayer-data'),
];

const queues = new Map<string, Promise<void>>();
const dirReadySet = new Set<string>();
const dirEnsuredMap = new Map<string, Promise<string>>();

function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = queues.get(key) || Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const next = prev.catch(() => {}).then(() => gate);
  queues.set(key, next);
  return prev.catch(() => {}).then(fn).finally(() => { release(); if (queues.get(key) === next) queues.delete(key); });
}

async function ensureDir(dir: string): Promise<string> {
  if (dirReadySet.has(dir)) return dir;
  const existing = dirEnsuredMap.get(dir);
  if (existing) return existing;
  const p = (async () => {
    try {
      await fs.mkdir(dir, { recursive: true });
      // valida acesso de escrita real (não finge persistência)
      const probe = path.join(dir, '.nyx-write-probe');
      await fs.writeFile(probe, 'ok', 'utf8');
      await fs.unlink(probe).catch(() => {});
      dirReadySet.add(dir);
      return dir;
    } catch (err) {
      dirEnsuredMap.delete(dir);
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`[store] Não foi possível acessar o diretório de dados "${dir}": ${msg}. Configure NYX_DATA_DIR para um caminho gravável.`);
    }
  })();
  dirEnsuredMap.set(dir, p);
  return p;
}

function fileFor(dir: string, name: string): string {
  const safe = name.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 120) || 'data';
  return path.join(dir, `${safe}.json`);
}

async function readJsonFile(file: string): Promise<JsonValue | null | 'MISSING' | 'CORRUPT'> {
  try {
    const raw = await fs.readFile(file, 'utf8');
    if (!raw.trim()) return null;
    try { return JSON.parse(raw) as JsonValue; } catch { return 'CORRUPT'; }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') return 'MISSING';
    throw err;
  }
}

async function atomicWrite(file: string, value: JsonValue): Promise<void> {
  const dir = path.dirname(file);
  await ensureDir(dir);
  const tmp = file + `.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const data = JSON.stringify(value, null, 2);
  try {
    await fs.writeFile(tmp, data, 'utf8');
    await fs.rename(tmp, file); // atômico no mesmo volume
  } catch (err) {
    await fs.unlink(tmp).catch(() => {});
    throw err;
  }
}

async function migrateLegacy(name: string, target: string): Promise<JsonValue | null> {
  // Tenta legados (.data do projeto, depois /tmp) — só migra se o destino ainda não existe.
  for (const legacyDir of LEGACY_DIRS) {
    const legacyFile = fileFor(legacyDir, name);
    if (path.resolve(legacyFile) === path.resolve(target)) continue;
    const data = await readJsonFile(legacyFile);
    if (data === 'MISSING' || data === 'CORRUPT' || data == null) continue;
    // grava no destino (não remove a origem até que o destino esteja confirmado)
    await atomicWrite(target, data);
    const verify = await readJsonFile(target);
    if (verify !== 'MISSING' && verify !== 'CORRUPT' && verify != null) {
      console.warn(`[store] migrado "${name}" de ${legacyFile} -> ${target} (origem preservada)`);
      return verify;
    }
  }
  return null;
}

export async function storeRead<T>(name: string): Promise<T | null>;
export async function storeRead<T>(name: string, fallback: T): Promise<T>;
export async function storeRead<T>(name: string, fallback?: T): Promise<T | null> {
  const dir = dataDir();
  const file = fileFor(dir, name);
  return withLock(file, async () => {
    await ensureDir(dir);
    const data = await readJsonFile(file);
    if (data === 'CORRUPT') {
      // não sobrescreve dado corrompido: tenta backup; se não houver, erro explícito
      const bak = await readJsonFile(file + '.bak');
      if (bak !== 'MISSING' && bak !== 'CORRUPT' && bak != null) {
        console.error(`[store] "${name}" corrompido, usando backup (.bak)`);
        return bak as T;
      }
      throw new Error(`[store] Arquivo de dados corrompido: ${file}. O arquivo não foi alterado; restaure a partir de backup.`);
    }
    if (data === 'MISSING') {
      try {
        const migrated = await migrateLegacy(name, file);
        if (migrated != null) return migrated as T;
      } catch (err) {
        console.error(`[store] falha ao migrar legado "${name}":`, err);
        // segue para fallback: não finge nem apaga nada
      }
      return (fallback ?? null) as T | null;
    }
    return (data == null ? (fallback ?? null) : data) as T | null;
  });
}

export async function storeWrite(name: string, value: JsonValue): Promise<boolean> {
  const dir = dataDir();
  const file = fileFor(dir, name);
  try {
    await withLock(file, async () => {
      await ensureDir(dir);
      // mantém um backup do último estado válido (best-effort, não destrutivo)
      try {
        const prev = await fs.readFile(file, 'utf8');
        if (prev && prev.trim()) await fs.writeFile(file + '.bak', prev, 'utf8');
      } catch { /* sem estado anterior */ }
      await atomicWrite(file, value);
    });
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[store] falha ao gravar "${name}" em ${file}: ${msg}`);
    return false;
  }
}

export function storeInfo() {
  const dir = dataDir();
  return { mode: 'file' as const, dir, kvConfigured: false, ephemeral: false, persistent: true, reason: null as string | null };
}
