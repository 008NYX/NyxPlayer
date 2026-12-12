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
};

function mongoUri(): string {
  return (process.env.MONGODB_URI || '').trim();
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

function redactErr(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  // Never leak credentials.
  const uri = mongoUri();
  if (uri && msg.includes(uri)) return msg.split(uri).join('[MONGODB_URI]');
  return msg.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, 'mongodb://[redacted]');
}

async function getCollection(): Promise<Collection<StoreDoc>> {
  const uri = mongoUri();
  if (!uri) {
    throw new Error('[store] MONGODB_URI não configurada. Defina a variável de ambiente MONGODB_URI (string de conexão do MongoDB) para persistir os dados.');
  }
  if (!g.__nyxMongoPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    });
    g.__nyxMongoClient = client;
    g.__nyxMongoPromise = client.connect().catch((err) => {
      // Allow retry on next call.
      g.__nyxMongoPromise = undefined;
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
    console.error(`[store] falha ao ler "${name}" do MongoDB: ${redactErr(err)}`);
    if (fallback !== undefined) return fallback;
    return null;
  }
}

export async function storeWrite(name: string, value: unknown): Promise<boolean> {
  const uri = mongoUri();
  if (!uri) {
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
    return true;
  } catch (err) {
    console.error(`[store] falha ao gravar "${name}" no MongoDB: ${redactErr(err)}`);
    return false;
  }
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
    reason: configured ? null : 'MONGODB_URI não configurada.',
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

