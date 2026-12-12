import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}
async function rejects(fn: () => Promise<unknown>, pattern: RegExp, msg: string) {
  let threw: any = null;
  try { await fn(); } catch (e) { threw = e; }
  if (!threw) throw new Error(msg + ' (expected rejection)');
  assert(pattern.test(String(threw?.message || threw)), msg + ` (got: ${threw?.message || threw})`);
}



async function main() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'nyx-store-'));
  const dir = path.join(root, 'data');
  for (const k of ['NEXT_PUBLIC_SUPABASE_URL','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','UPSTASH_REDIS_REST_URL','KV_REST_API_URL']) delete (process.env as any)[k];

  process.env.NYX_DATA_DIR = dir;
  const store = await import('../src/lib/store');
  const info = store.storeInfo();
  assert(info.mode === 'file', 'mode file');
  assert(info.persistent === true, 'persistent');
  assert(path.resolve(info.dir) === path.resolve(dir), 'dir matches');
  assert(info.ephemeral === false, 'not ephemeral');

  // 1) cria dir e persiste
  const w1 = await store.storeWrite('accounts', [{ id: 'a1', username: 'u1' }]);
  assert(w1 === true, 'write ok');
  const r1 = await store.storeRead<any[]>('accounts');
  assert(Array.isArray(r1) && r1[0].id === 'a1', 'read back');

  // 2) "reinicialização": nova instância de módulo lê o mesmo arquivo
  process.env.NYX_DATA_DIR = dir; // mesma origem (simula reinício lógico)
  const r2 = await store.storeRead<any[]>('accounts');
  assert(Array.isArray(r2) && r2[0].id === 'a1', 'persist after restart');

  // 3) ausente => null/fallback
  assert(await store.storeRead<any[]>('nope') === null, 'missing null');
  const fb = await store.storeRead<any[]>('nope2', []);
  assert(Array.isArray(fb) && fb.length === 0, 'missing fallback');

  // 4) gravação atômica: json válido e sem tmp sobrando
  await store.storeWrite('atomic', { n: 1 });
  const files = await fs.readdir(dir);
  assert(files.includes('atomic.json'), 'atomic file exists');
  assert(!files.some((f: string) => f.includes('.tmp-')), 'no tmp leftovers');
  JSON.parse(await fs.readFile(path.join(dir, 'atomic.json'), 'utf8'));

  // 5) concorrência: várias escritas paralelas não corrompem
  await Promise.all(Array.from({length: 15}, (_, i) => store.storeWrite('conc', { i, t: Date.now() })));
  const conc = await store.storeRead<any>('conc');
  assert(conc && typeof conc.i === 'number', 'concurrent result readable');
  JSON.parse(await fs.readFile(path.join(dir, 'conc.json'), 'utf8'));

  // 6) corrupção: erro explícito e arquivo original preservado
  await fs.writeFile(path.join(dir, 'broken.json'), '{broken', 'utf8');
  await rejects(() => store.storeRead('broken'), /corrompido|não foi alterado|JSON/i, 'corrupt throws');
  assert(await fs.readFile(path.join(dir, 'broken.json'), 'utf8') === '{broken', 'corrupt preserved');

  // 7) backup recupera quando principal corrompido
  await fs.writeFile(path.join(dir, 'recover.json'), '{bad', 'utf8');
  await fs.writeFile(path.join(dir, 'recover.json.bak'), JSON.stringify({ ok: true }), 'utf8');
  const rec = await store.storeRead<any>('recover');
  assert(rec && rec.ok === true, 'recovered from bak');
  assert(await fs.readFile(path.join(dir, 'recover.json'), 'utf8') === '{bad', 'original corrupt kept');

  // 8) migração de legado do projeto (.data) sem remover origem
  const legacyDir = path.join(process.cwd(), '.data');
  await fs.mkdir(legacyDir, { recursive: true });
  const migName = '__test_mig_' + Date.now();
  const legacyFile = path.join(legacyDir, migName + '.json');
  const legacyPayload = { migrated: true, v: 7 };
  await fs.writeFile(legacyFile, JSON.stringify(legacyPayload), 'utf8');
  process.env.NYX_DATA_DIR = path.join(root, 'data2');
  const migrated = await store.storeRead<any>(migName);
  assert(migrated && migrated.migrated === true && migrated.v === 7, 'migrated value');
  // origem preservada
  const legacyStill = JSON.parse(await fs.readFile(legacyFile, 'utf8'));
  assert(legacyStill.v === 7, 'legacy preserved');
  // destino gravado
  const targetCopy = JSON.parse(await fs.readFile(path.join(root, 'data2', migName + '.json'), 'utf8'));
  assert(targetCopy.v === 7, 'migrated copy written');
  // cleanup legacy test artifact
  await fs.unlink(legacyFile).catch(() => {});

  // 9) não sobrescreve destino existente com legado
  const migName2 = '__test_mig2_' + Date.now();
  const legacyFile2 = path.join(legacyDir, migName2 + '.json');
  await fs.writeFile(legacyFile2, JSON.stringify({ from: 'legacy' }), 'utf8');
  const dir3 = path.join(root, 'data3');
  await fs.mkdir(dir3, { recursive: true });
  await fs.writeFile(path.join(dir3, migName2 + '.json'), JSON.stringify({ from: 'target' }), 'utf8');
  process.env.NYX_DATA_DIR = dir3;
  const kept = await store.storeRead<any>(migName2);
  assert(kept && kept.from === 'target', 'target not overwritten by legacy');
  await fs.unlink(legacyFile2).catch(() => {});

  // 10) caminho inacessível => erro explícito (não finge persistência)
  const badDir = 'Z:\\__nyx_no_drive__\\data';
  process.env.NYX_DATA_DIR = badDir;
  await rejects(() => store.storeRead('x'), /Não foi possível acessar|NYX_DATA_DIR|ENOENT|acess|EPERM|EACCES/i, 'read inaccessible throws');
  const badWrite = await store.storeWrite('x', { a: 1 });
  assert(badWrite === false, 'write inaccessible returns false');

  console.log('ALL STORE TESTS PASSED');
}

main().catch((e) => { console.error(e); process.exit(1); });

