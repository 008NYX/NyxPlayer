import { createAccount, findByUsername, listAccounts, deleteAccount, verifyPassword, registerDevice, canWatch } from '../src/lib/accounts';
import { storeInfo, _resetMongoForTests } from '../src/lib/store';
import fs from 'fs';
import path from 'path';

function loadEnv(file: string) {
  try {
    const raw = fs.readFileSync(path.resolve(file), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      let v = m[2];
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      if (!(m[1] in process.env)) process.env[m[1]] = v;
    }
  } catch {}
}

async function main() {
  loadEnv('.env.local');
  const info = storeInfo();
  console.log('STORE_INFO', { configured: info.configured, reason: info.reason, dir: info.dir });
  if (!info.configured) {
    console.log('SKIP: MONGODB_URI não configurada; teste de integração ignorado.');
    return;
  }
  const tag = `_test_${Date.now()}`;
  const acc = await createAccount({ username: tag, password: 'test12345', expiresAt: '2099-12-31', screens: 1 });
  console.log('CREATE_OK', acc.username === tag);
  const found = await findByUsername(tag);
  console.log('FOUND', !!found);
  if (!found) throw new Error('conta criada não encontrada');
  const okPw = await verifyPassword(found, 'test12345');
  console.log('PASSWORD_OK', okPw);
  const listed = await listAccounts();
  console.log('LIST_HAS', listed.some((a) => a.username === tag));
  const dev = await registerDevice(found.id, 'dev-test-1');
  console.log('DEVICE_OK', !!dev?.id);
  const can = canWatch({ ...found, devices: [dev] });
  console.log('CAN_WATCH', can === true);
  const del = await deleteAccount(acc.id);
  console.log('DELETED', del);
  const gone = await findByUsername(tag);
  console.log('GONE', !gone);

  // failure mode: missing URI should produce actionable error
  const saved = process.env.MONGODB_URI;
  delete process.env.MONGODB_URI;
  await _resetMongoForTests();
  let missingErr = '';
  try {
    await createAccount({ username: tag + 'b', password: 'test12345', expiresAt: '2099-12-31', screens: 1 });
  } catch (e) {
    missingErr = e instanceof Error ? e.message : String(e);
  }
  console.log('MISSING_URI_ACTIONABLE', /MONGODB_URI/.test(missingErr));
  if (saved) process.env.MONGODB_URI = saved;
  await _resetMongoForTests();
  console.log('OK');
}

main().catch((e) => { console.error('FAIL', e); process.exit(1); });
