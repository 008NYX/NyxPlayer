import { storeUpdate } from './store';
import { rateLimit, resetRateLimit } from './rateLimit';

// Limite de tentativas compartilhado entre instâncias (MongoDB).
// Se o armazenamento falhar, cai para o limite em memória do processo.

const STORE_NAME = 'rate_limits';
const MAX_BUCKETS = 5000;

interface Bucket {
  count: number;
  resetAt: number;
}

type BucketMap = Record<string, Bucket>;

function isBucketMap(raw: unknown): raw is BucketMap {
  return !!raw && typeof raw === 'object' && !Array.isArray(raw);
}

export async function rateLimitPersistent(
  key: string,
  limit: number,
  windowMs: number
): Promise<{ ok: boolean; retryAfter: number }> {
  try {
    let result: { ok: boolean; retryAfter: number } = { ok: true, retryAfter: 0 };
    await storeUpdate<BucketMap | null>(STORE_NAME, (raw) => {
      const now = Date.now();
      const map: BucketMap = isBucketMap(raw) ? { ...raw } : {};
      for (const k of Object.keys(map)) {
        const b = map[k];
        if (!b || typeof b.resetAt !== 'number' || b.resetAt < now) delete map[k];
      }
      const bucket = map[key];
      if (!bucket) {
        map[key] = { count: 1, resetAt: now + windowMs };
        result = { ok: true, retryAfter: 0 };
      } else if (bucket.count >= limit) {
        result = { ok: false, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
      } else {
        map[key] = { count: bucket.count + 1, resetAt: bucket.resetAt };
        result = { ok: true, retryAfter: 0 };
      }
      const keys = Object.keys(map);
      if (keys.length > MAX_BUCKETS) {
        keys.sort((a, b) => map[a].resetAt - map[b].resetAt);
        for (const k of keys.slice(0, keys.length - MAX_BUCKETS)) delete map[k];
      }
      return map;
    });
    return result;
  } catch (e) {
    console.error('[rateLimitPersistent] armazenamento indisponível; usando memória:', e instanceof Error ? e.message : e);
    return rateLimit(key, limit, windowMs);
  }
}

export async function resetRateLimitPersistent(key: string): Promise<void> {
  resetRateLimit(key);
  try {
    await storeUpdate<BucketMap | null>(STORE_NAME, (raw) => {
      const map: BucketMap = isBucketMap(raw) ? { ...raw } : {};
      delete map[key];
      return map;
    });
  } catch {
    // Falha ao limpar o bucket persistente não deve impedir o login.
  }
}
