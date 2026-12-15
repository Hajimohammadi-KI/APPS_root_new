const LANGUAGE_APP_ORIGINS = [
  "https://english-grammar-automaticity-pwa.vercel.app",
  "https://deutschflow-grammar.vercel.app",
];

/** Only explicitly configured origins may exchange reader data with an iframe host. */
export function trustedReaderOrigins(readerOrigin: string, configuredOrigins = ""): string[] {
  const origins = new Set<string>();
  for (const value of [readerOrigin, ...LANGUAGE_APP_ORIGINS, ...configuredOrigins.split(",")]) {
    try {
      const url = new URL(value.trim());
      if (
        ["http:", "https:"].includes(url.protocol) &&
        !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash
      ) origins.add(url.origin);
    } catch {
      // Empty or malformed entries must never widen the trust boundary.
    }
  }
  return [...origins];
}
