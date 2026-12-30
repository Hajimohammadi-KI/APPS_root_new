// Oeffentliche Nutzer duerfen ohne explizite Konfiguration nie auf
// einen lokalen Entwicklungsserver umgeleitet werden.
const HOSTED_READER = "https://research-pdf-studio.vercel.app/";
const LOCAL_READER = "http://127.0.0.1:4332/";
export function localApp(origin?: string): boolean {
  try {
    const host = new URL(origin ?? "").hostname;
    return (
      host === "localhost" ||
      host.endsWith(".localhost") ||
      /^127(?:\.\d{1,3}){3}$/u.test(host) ||
      host === "[::1]" ||
      host === "0.0.0.0"
    );
  } catch {
    return false;
  }
}
export function pdfReaderTarget(
  appOrigin?: string,
  configured = process.env.NEXT_PUBLIC_PDF_READER_URL,
): URL {
  const local = localApp(appOrigin);
  try {
    const target = new URL(
      configured?.trim() || (local ? LOCAL_READER : HOSTED_READER),
    );
    if (
      target.username ||
      target.password ||
      !["http:", "https:"].includes(target.protocol) ||
      (!local && (target.protocol !== "https:" || localApp(target.origin)))
    )
      return new URL(local ? LOCAL_READER : HOSTED_READER);
    return target;
  } catch {
    return new URL(local ? LOCAL_READER : HOSTED_READER);
  }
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
    } catch {
      /* Lokalen Standard beibehalten. */
    }
  }
  return incoming.origin;
}

const DRIVE_ID = /^[a-zA-Z0-9_-]{10,200}$/u;
const RETURN_KEYS = new Set([
  "topic",
  "level",
  "unit",
  "exercise",
  "activity",
  "from",
  "lang",
]);
const HANDOFF_KEYS = [
  "name",
  "focus",
  "context",
  "topic",
  "from",
  "activity",
] as const;
const RETURN_ANCHORS = new Set([
  "notebook",
  "notizbuch",
  "practice",
  "grammar",
  "grammatik",
  "lesson",
  "resources",
]);

// Nur oeffentliche, nicht signierte PDF-Links an den Reader weitergeben.
// Bei Query-Parametern nicht raten oder den Link kaputt kuerzen: Der Nutzer
// kann die Originalquelle weiterhin direkt oeffnen.
export function safePdfSource(
  value: string,
  appOrigin?: string,
  readerOrigin?: string,
): string | null {
  if (value.length > 2000) return null;
  try {
    const url = new URL(value);
    const local = localApp(appOrigin) && localApp(readerOrigin);
    if (
      url.username ||
      url.password ||
      (url.protocol !== "https:" &&
        !(local && url.protocol === "http:" && localApp(url.origin))) ||
      (!local && localApp(url.origin)) ||
      url.search ||
      url.hash
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}

export function safeDriveId(value: string): string | null {
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.hash ||
      !["drive.google.com", "docs.google.com"].includes(url.hostname)
    )
      return null;
    // Diese Parameter sind reine Link-/Anzeigeoptionen. Ein resourcekey,
    // Signatur- oder sonstiger Zugriffstoken bleibt beim Originallink.
    for (const [k, v] of url.searchParams) {
      if (
        !(k === "id" && DRIVE_ID.test(v)) &&
        !(k === "usp" && ["sharing", "drive_link", "share_link"].includes(v)) &&
        !(k === "export" && ["view", "download"].includes(v))
      )
        return null;
    }
    const id =
      url.pathname.match(/\/file\/d\/([^/]+)/u)?.[1] ||
      url.searchParams.get("id");
    return id && DRIVE_ID.test(id) ? id : null;
  } catch {
    return null;
  }
}

// Rueckweg auf die eigene App beschraenken und unbekannte Query-Felder
// nicht ueber die Origin-Grenze transportieren.
export function safePdfReturn(value: string | null, origin: string): string {
  const home = new URL("/", origin);
  try {
    const url = new URL(value || "/", origin);
    if (url.origin !== origin || url.username || url.password) return home.href;
    const keys = [...url.searchParams.keys()];
    for (const key of keys) {
      if (
        !RETURN_KEYS.has(key) ||
        url.searchParams.getAll(key).length !== 1 ||
        (url.searchParams.get(key)?.length ?? 0) > 160
      )
        url.searchParams.delete(key);
    }
    if (url.hash && !RETURN_ANCHORS.has(url.hash.slice(1))) url.hash = "";
    return url.href;
  } catch {
    return home.href;
  }
}

// Geschlossene Parameterliste statt ungefilterter URL-Weitergabe.
export function copyPdfHandoff(
  incoming: URL,
  target: URL,
  origin: string,
): void {
  // Zielkonfiguration darf ebenfalls keine zusaetzlichen Query-Daten mitgeben.
  target.search = "";
  target.hash = "";
  const id = incoming.searchParams.get("driveId");
  const source = incoming.searchParams.get("sourceUrl");
  if (id && DRIVE_ID.test(id)) target.searchParams.set("driveId", id);
  else if (source) {
    const safe = safePdfSource(source, origin, target.origin);
    if (safe) target.searchParams.set("sourceUrl", safe);
    else {
      const drive = safeDriveId(source);
      if (drive) target.searchParams.set("driveId", drive);
    }
  }
  for (const key of HANDOFF_KEYS) {
    const value = incoming.searchParams.get(key);
    if (value && value.length <= 600) target.searchParams.set(key, value);
  }
  // Ein Original-Link ist nur fuer die lokale Leser-Integration erforderlich.
  if (
    localApp(origin) &&
    localApp(target.origin) &&
    target.searchParams.has("sourceUrl")
  ) {
    const original = incoming.searchParams.get("originalSourceUrl");
    if (
      original &&
      (safeDriveId(original) || safePdfSource(original, origin, target.origin))
    )
      target.searchParams.set("originalSourceUrl", original);
  }
}
