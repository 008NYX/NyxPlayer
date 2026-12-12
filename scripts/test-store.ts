import { storeRead, storeWrite, storeInfo, _resetMongoForTests } from '../src/lib/store';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

async function main() {
  // Carrega .env.local se existir (Node 20+)
  try { (process as any).loadEnvFile?.('.env.local'); } catch { /* ignore */ }

  const info = storeInfo();
  console.log('storeInfo:', { mode: info.mode, configured: info.configured, persistent: info.persistent, dir: info.dir });

  if (!process.env.MONGODB_URI) {
    console.log('SKIP: MONGODB_URI não configurado (teste de persistência Mongo requer env). Build/typecheck validam o código.');
    return;
  }

  assert(info.mode === 'mongodb', 'mode deve ser mongodb');
  assert(info.configured === true, 'configurado');
  assert(info.persistent === true, 'persistente');

  const name = `__test_store_${Date.now()}`;
  // missing -> null
  const missing = await storeRead(name);
  assert(missing === null, 'missing deve ser null');

  // write + read
  const w1 = await storeWrite(name, { n: 1, nested: { ok: true } });
  assert(w1 === true, 'write deve retornar true');
  const r1 = await storeRead<typeof w1 extends true ? { n: number; nested: { ok: boolean } } : never>(name);
  assert((r1 as any)?.n === 1 && (r1 as any)?.nested?.ok === true, 'read deve retornar o valor gravado');

  // overwrite
  await storeWrite(name, { n: 2 });
  const r2 = await storeRead<any>(name);
  assert(r2?.n === 2, 'overwrite deve persistir');

  // concurrent writes (last wins per key, but none should throw / all resolve)
  const N = 8;
  await Promise.all(Array.from({ length: N }, (_, i) => storeWrite(name, { n: 100 + i })));
  const r3 = await storeRead<any>(name);
  assert(typeof r3?.n === 'number' && r3.n >= 100 && r3.n < 100 + N, 'valor após concorrência deve ser um dos escritos');

  // cleanup
  const { MongoClient } = await import('mongodb');
  const c = new MongoClient(process.env.MONGODB_URI!);
  await c.connect();
  const db = process.env.MONGODB_DB || 'nyxplayer';
  await c.db(db).collection('store').deleteOne({ name });
  await c.close();
  await _resetMongoForTests();

  console.log('ALL STORE (Mongo) TESTS PASSED');
}

main().catch((e) => { console.error(e); process.exit(1); });
