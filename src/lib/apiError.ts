// Mensagens de erro internas (MongoDB, provedores, rede) nunca vão para o navegador.
const INTERNAL_ERROR =
  /armazenamento|mongodb|mongo|MONGODB_URI|ECONN|ETIMEDOUT|ENOTFOUND|ECONNREFUSED|socket|timeout|SuperFlixAPI|Calend|Canais indispon|fetch failed|persist/i;

export function isInternalError(e: unknown): boolean {
  const message = e instanceof Error ? e.message : String(e ?? '');
  return INTERNAL_ERROR.test(message);
}

export function safeErrorMessage(e: unknown, fallback: string): string {
  if (isInternalError(e)) return fallback;
  const message = e instanceof Error ? e.message : '';
  return message || fallback;
}

export function logServerError(scope: string, e: unknown): void {
  console.error(`[${scope}]`, e instanceof Error ? e.message : e);
}
