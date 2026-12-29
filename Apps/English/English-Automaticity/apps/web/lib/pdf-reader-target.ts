// Oeffentliche Nutzer duerfen ohne explizite Konfiguration nie auf
// einen lokalen Entwicklungsserver umgeleitet werden.
const HOSTED_READER = "https://research-pdf-studio.vercel.app/";
const LOCAL_READER = "http://127.0.0.1:4332/";
export function localApp(origin?: string): boolean {
  try {
    const host = new URL(origin ?? "").hostname;
    return host === "localhost" || host.endsWith(".localhost") ||
      host.startsWith("127.") || host === "[::1]" || host === "0.0.0.0";
  } catch { return false; }
}
export function pdfReaderTarget(appOrigin?: string, configured = process.env.NEXT_PUBLIC_PDF_READER_URL): URL {
  const local = localApp(appOrigin);
  try {
    const target = new URL(configured?.trim() || (local ? LOCAL_READER : HOSTED_READER));
    if (target.username || target.password || !["http:", "https:"].includes(target.protocol) ||
        (!local && (target.protocol !== "https:" || localApp(target.origin))))
      return new URL(local ? LOCAL_READER : HOSTED_READER);
    return target;
  } catch { return new URL(local ? LOCAL_READER : HOSTED_READER); }
}

// Next kann die lokale Request-URL auf localhost normalisieren. Nur einen
// bestaetigten Loopback-Host gleicher Portnummer fuer den Rueckweg verwenden.
export function pdfReaderAppOrigin(request: Request): string {
  const incoming = new URL(request.url);
  if (!localApp(incoming.origin)) return incoming.origin;
  const host = request.headers.get("host");
  if (host && !/[\s\/@?#]/u.test(host)) {
    try {
      const candidate = new URL(incoming.protocol + "//" + host);
      if (localApp(candidate.origin) && candidate.port === incoming.port)
        return candidate.origin;
    } catch { /* Lokalen Standard beibehalten. */ }
  }
  return incoming.origin;
}
