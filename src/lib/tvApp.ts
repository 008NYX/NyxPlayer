export function isTvAppUserAgent(ua?: string): boolean {
  const value = ua ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  return /NyxPlayerTV/i.test(value);
}
