// Fim do dia da data de expiração. Fica separado para o login e as rotas de admin usarem o mesmo cálculo.

export function accountExpiryEnd(expiresAt?: string): number {
  if (!expiresAt) return 0;
  const [y, m, d] = expiresAt.split('-').map(Number);
  if (!y || !m || !d) return 0;
  return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
}
