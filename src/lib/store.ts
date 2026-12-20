import { MongoClient, type Collection } from 'mongodb';
import { promises as fs } from 'fs';
import path from 'path';

type JsonValue = unknown;

type StoreDoc = {
  name: string;
  value: JsonValue;
  updatedAt: Date;
};

const STORE_COLLECTION = 'store';
const DEFAULT_DB = 'nyxplayer';

// Legacy local locations (read-only migration source; never written to).
const LEGACY_DIRS = [
  (process.env.NYX_DATA_DIR || '').trim() || 'D:\\StorageNyxPlayer',
  path.join(process.cwd(), '.data'),
];

const g = globalThis as unknown as {
  __nyxMongoClient?: MongoClient;
  __nyxMongoPromise?: Promise<MongoClient>;
  __nyxMongoUri?: string;
  __nyxStoreLastError?: string | null;
  __nyxStoreLocks?: Map<string, Promise<unknown>>;
};

function mongoUri(): string {
  const raw = (process.env.MONGODB_URI || process.env.MONGO_URL || process.env.MONGODB_URL || process.env.DATABASE_URL_MONGO || '').trim();
  // Tolerate accidental wrapping quotes or a full "MONGODB_URI=..." paste.
  let v = raw.replace(/^[`"']+|[`"']+$/g, '').trim();
  const m = v.match(/^(?:MONGODB_URI|MONGO_URL|MONGODB_URL|DATABASE_URL_MONGO)\s*=\s*(.+)$/i);
  if (m) v = m[1].trim().replace(/^[`"']+|[`"']+$/g, '').trim();
  return v;
}

function setLastError(err: unknown): string {
  const safe = redactErr(err);
  g.__nyxStoreLastError = safe;
  return safe;
}

function clearLastError() {
  g.__nyxStoreLastError = null;
}

function mongoDbName(): string {
  const explicit = (process.env.MONGODB_DB || '').trim();
  if (explicit) return explicit;
  // Try to extract db name from URI path (mongodb+srv://.../dbname?...)
  const uri = mongoUri();
  try {
    const m = uri.match(/^[a-z]+:\/\/[^/]+\/([^?]*)/i);
    const db = m?.[1]?.trim();
    if (db) return db;
  } catch { /* ignore */ }
  return DEFAULT_DB;
}

function isTlsRejected(msg: string): boolean {
  return /SSL alert number 80|tlsv1 alert internal error|ssl3_read_bytes/i.test(msg);
}

const TLS_HINT =
  'A conexão TLS com o MongoDB Atlas foi recusada. O motivo mais comum é o IP de saída não estar na lista de acesso do Atlas. No painel do Atlas, abra Security > Network Access e adicione 0.0.0.0/0 (Allow Access from Anywhere). Os IPs da Vercel mudam a cada execução, então não dá para liberar um IP fixo.';

function redactErr(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  // Never leak credentials.
  const uri = mongoUri();
  const safe = uri && msg.includes(uri) ? msg.split(uri).join('[MONGODB_URI]') : msg.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, 'mongodb://[redacted]');
  if (isTlsRejected(safe)) return `${TLS_HINT} Detalhe técnico: ${safe.trim()}`;
  return safe;
}

async function resetClient(): Promise<void> {
  const p = g.__nyxMongoPromise;
  const c = g.__nyxMongoClient;
  g.__nyxMongoPromise = undefined;
  g.__nyxMongoClient = undefined;
  g.__nyxMongoUri = undefined;
  try { await p?.then((cl) => cl.close()).catch(() => {}); } catch {}
  try { await c?.close().catch(() => {}); } catch {}
}

async function getCollection(): Promise<Collection<StoreDoc>> {
  const uri = mongoUri();
  if (!uri) {
    throw new Error('MONGODB_URI não configurada no ambiente de execução. Defina MONGODB_URI (connection string MongoDB) e faça redeploy/restart para aplicar.');
  }
  if (!/^mongodb(\+srv)?:\/\//i.test(uri)) {
    throw new Error('MONGODB_URI inválida: o valor precisa ser uma connection string começando com "mongodb://" ou "mongodb+srv://". Verifique se o valor colado na Vercel está completo (sem aspas extras/espaço).');
  }
  // If URI changed (e.g. env rotated), reset cached client.
  if (g.__nyxMongoPromise && g.__nyxMongoUri && g.__nyxMongoUri !== uri) {
    await resetClient();
  }
  if (!g.__nyxMongoPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
      socketTimeoutMS: 20000,
      family: 4,
    });
    g.__nyxMongoClient = client;
    g.__nyxMongoUri = uri;
    g.__nyxMongoPromise = client.connect().then((c) => { clearLastError(); return c; }).catch((err) => {
      // Allow retry on next call.
      g.__nyxMongoPromise = undefined;
      g.__nyxMongoClient = undefined;
      g.__nyxMongoUri = undefined;
      try { client.close().catch(() => {}); } catch { /* ignore */ }
      throw err;
    });
  }
  const client = await g.__nyxMongoPromise;
  return client.db(mongoDbName()).collection<StoreDoc>(STORE_COLLECTION);
}

async function readLegacyFile<T>(name: string): Promise<T | null> {
  for (const dir of LEGACY_DIRS) {
    const file = path.join(dir, `${name}.json`);
    try {
      const raw = await fs.readFile(file, 'utf8');
      if (!raw.trim()) continue;
      return JSON.parse(raw) as T;
    } catch {
      // try backup
      try {
        const raw = await fs.readFile(file + '.bak', 'utf8');
        if (!raw.trim()) continue;
        return JSON.parse(raw) as T;
      } catch { /* next */ }
    }
  }
  return null;
}

export async function storeRead<T>(name: string, fallback: T): Promise<T>;
export async function storeRead<T>(name: string): Promise<T | null>;
export async function storeRead<T>(name: string, fallback?: T): Promise<T | null> {
  try {
    const col = await getCollection();
    const doc = await col.findOne({ name }, { projection: { value: 1, _id: 0 } });
    if (doc && Object.prototype.hasOwnProperty.call(doc, 'value')) return (doc as StoreDoc).value as T;

    // Migração única (best-effort): importa legado local apenas quando o Mongo está acessível e o doc não existe.
    const legacy = await readLegacyFile<T>(name);
    if (legacy !== null) {
      try {
        await col.updateOne(
          { name },
          { $setOnInsert: { name, value: legacy as JsonValue, updatedAt: new Date() } },
          { upsert: true },
        );
        const after = await col.findOne({ name }, { projection: { value: 1, _id: 0 } });
        if (after && Object.prototype.hasOwnProperty.call(after, 'value')) {
          console.info(`[store] migrado "${name}" do armazenamento local legado para o MongoDB (origem preservada)`);
          return (after as StoreDoc).value as T;
        }
      } catch (migErr) {
        console.error(`[store] falha ao migrar "${name}" para o MongoDB: ${redactErr(migErr)}`);
        // Não alterna silenciosamente: mantém ausência (chamador trata).
      }
    }
    return fallback ?? null;
  } catch (err) {
    const safe = setLastError(err);
    console.error(`[store] falha ao ler "${name}" do MongoDB: ${safe}`);
    // Reseta o cliente para permitir retry (evita ficar preso num cliente quebrado).
    await resetClient().catch(() => {});
    throw new Error(`Falha ao acessar armazenamento (MongoDB): ${safe}`);
  }
}

export async function storeWrite(name: string, value: unknown): Promise<boolean> {
  const uri = mongoUri();
  if (!uri) {
    setLastError('MONGODB_URI não configurada no ambiente de execução (defina MONGODB_URI e faça redeploy/restart).');
    console.error('[store] escrita bloqueada: MONGODB_URI não configurada.');
    return false;
  }
  try {
    const col = await getCollection();
    await col.updateOne(
      { name },
      { $set: { name, value: value as JsonValue, updatedAt: new Date() } },
      { upsert: true },
    );
    clearLastError();
    return true;
  } catch (err) {
    const safe = setLastError(err);
    console.error(`[store] falha ao gravar "${name}" no MongoDB: ${safe}`);
    await resetClient().catch(() => {});
    return false;
  }
}

// Serializa as escritas de um mesmo nome dentro do processo (evita corrida entre requisições).
function withStoreLock<T>(name: string, fn: () => Promise<T>): Promise<T> {
  const locks = (g.__nyxStoreLocks ||= new Map<string, Promise<unknown>>());
  const previous = locks.get(name) || Promise.resolve();
  const run = previous.catch(() => {}).then(fn);
  const tail = run.then(() => {}, () => {});
  locks.set(name, tail);
  tail.finally(() => { if (locks.get(name) === tail) locks.delete(name); });
  return run;
}

// Lê-modifica-escreve com compare-and-swap em `updatedAt`. Em caso de escrita concorrente
// (outra instância do servidor), relê o documento e reaplica a atualização.
// Erros lançados pelo updater são propagados sem embrulhar (são erros de regra de negócio).
export async function storeUpdate<T>(name: string, updater: (current: T | null) => T | Promise<T>): Promise<T> {
  return withStoreLock(name, async () => {
    const uri = mongoUri();
    if (!uri) {
      const reason = 'MONGODB_URI não configurada no ambiente de execução. Defina MONGODB_URI (connection string MongoDB) e faça redeploy/restart para aplicar.';
      setLastError(reason);
      throw new Error(`Falha ao acessar armazenamento (MongoDB): ${reason}`);
    }
    let updaterError: unknown;
    try {
      const col = await getCollection();
      for (let attempt = 0; attempt < 6; attempt++) {
        const doc = await col.findOne({ name });
        let current: T | null = null;
        let migratedFromLegacy = false;
        if (doc && Object.prototype.hasOwnProperty.call(doc, 'value')) {
          current = (doc as StoreDoc).value as T;
        } else if (!doc) {
          const legacy = await readLegacyFile<T>(name);
          if (legacy !== null) { current = legacy; migratedFromLegacy = true; }
        }

        let next: T;
        try {
          next = await updater(current);
        } catch (e) {
          updaterError = e === undefined ? new Error('Erro ao aplicar atualização.') : e;
          throw e;
        }

        const now = new Date();
        if (doc) {
          const res = await col.updateOne(
            { name, updatedAt: (doc as StoreDoc).updatedAt },
            { $set: { name, value: next as JsonValue, updatedAt: now } },
          );
          if (res.matchedCount === 1) { clearLastError(); return next; }
        } else {
          try {
            await col.insertOne({ name, value: next as JsonValue, updatedAt: now });
          } catch (insErr) {
            if ((insErr as { code?: number }).code === 11000) continue;
            throw insErr;
          }
          if (migratedFromLegacy) {
            console.info(`[store] migrado "${name}" do armazenamento local legado para o MongoDB (origem preservada)`);
          }
          clearLastError();
          return next;
        }
      }
      throw new Error('conflito de escrita concorrente após várias tentativas');
    } catch (err) {
      if (updaterError !== undefined && err === updaterError) throw err;
      const safe = setLastError(err);
      console.error(`[store] falha ao atualizar "${name}" no MongoDB: ${safe}`);
      await resetClient().catch(() => {});
      throw new Error(`Falha ao acessar armazenamento (MongoDB): ${safe}`);
    }
  });
}

export function storeInfo() {
  const uri = mongoUri();
  const configured = Boolean(uri);
  const db = configured ? mongoDbName() : null;
  return {
    mode: 'mongodb' as const,
    dir: db ? `mongodb:${db}/${STORE_COLLECTION}` : null,
    kvConfigured: false,
    ephemeral: false,
    persistent: configured,
    configured,
    reason: configured ? null : 'MONGODB_URI não configurada no ambiente de execução (defina MONGODB_URI e faça redeploy/restart).',
    lastError: (g.__nyxStoreLastError || null) as string | null,
  };
}

// Test-only helper: resets the cached client so a new URI/env is picked up.
export async function _resetMongoForTests(): Promise<void> {
  const p = g.__nyxMongoPromise;
  g.__nyxMongoPromise = undefined;
  const c = g.__nyxMongoClient;
  g.__nyxMongoClient = undefined;
  try { await p?.then((cl) => cl.close()).catch(() => {}); } catch { /* ignore */ }
  try { await c?.close().catch(() => {}); } catch { /* ignore */ }
}

