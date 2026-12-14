// Limite simples de tentativas, em memória do processo.

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { ok: true, retryAfter: 0 };
}

export function resetRateLimit(key: string): void {
  buckets.delete(key);
}

// IP do visitante atrás da Vercel. Usa apenas o primeiro valor do cabeçalho.
export function clientIp(req: { headers: { get(name: string): string | null } }): string {
  const raw =
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for') ||
    '';
  const ip = raw.split(',')[0].trim();
  return ip || 'desconhecido';
}
