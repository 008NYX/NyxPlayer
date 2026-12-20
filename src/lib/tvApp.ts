const TV_TEST_KEY = "nyx-tv-test";

export function isTvTestMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const param = new URLSearchParams(window.location.search).get("tv");
    if (param === "1") {
      window.sessionStorage.setItem(TV_TEST_KEY, "1");
      return true;
    }
    if (param === "0") {
      window.sessionStorage.removeItem(TV_TEST_KEY);
      return false;
    }
    return window.sessionStorage.getItem(TV_TEST_KEY) === "1";
  } catch {
    return false;
  }
}

export function isTvAppUserAgent(ua?: string): boolean {
  if (!ua && isTvTestMode()) return true;
  const value = ua ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  return /NyxPlayerTV/i.test(value);
}
