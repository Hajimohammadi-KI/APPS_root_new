import { createHash, timingSafeEqual } from "node:crypto";
import { get, put, del, list, head } from "@vercel/blob";
import { resolveProgressEtag } from "./progress-server";
import { capacityCoordinator, type CapacityResult } from "./support-capacity";
import {
  protectStaffRequest,
  staffConfigFromEnvironment,
} from "./staff-access-server";

type Lang = "en" | "de";
type Category = "bug" | "content" | "question" | "idea" | "other";
type Status = "new" | "in_progress" | "resolved";
type Attachment = { mime: "image/png" | "image/jpeg"; base64: string };
type Ticket = {
  id: string;
  lang: Lang;
  category: Category;
  page: string;
  release: string;
  message: string;
  attachment?: Attachment;
  tokenHash: string;
  capacityReservation?: string;
  status: Status;
  reply: string;
  createdAt: string;
  updatedAt: string;
};
type Item = { ticket: Ticket; etag: string };
type Summary = Pick<Ticket, "id" | "category" | "createdAt" | "status">;
export interface SupportStore {
  read(path: string): Promise<Item | null>;
  readSummary?(path: string): Promise<Summary | null>;
  write(path: string, ticket: Ticket, etag: string | null): Promise<string>;
  remove(path: string, etag: string): Promise<void>;
  list(
    prefix: string,
    limit: number,
    cursor?: string,
  ): Promise<{ paths: string[]; cursor?: string }>;
  reserveCapacity?(lang: Lang, id: string): Promise<CapacityResult>;
  releaseCapacity?(
    lang: Lang,
    id: string,
    reservation: string,
  ): Promise<boolean>;
  capacityUsage?(lang: Lang): Promise<number | null>;
}
type Options = {
  store?: SupportStore | null;
  enabled?: boolean;
  authorize?: (r: Request) => Promise<Response | null>;
  limit?: (r: Request, action: string) => boolean;
  notify?: (meta: { id: string; lang: Lang; category: Category }) => void;
  now?: () => Date;
};
const maxImage = 2 * 1024 * 1024;
const maxBody = Math.ceil(maxImage / 3) * 4 + 16_384;
const maxTickets = 200;
const categories: readonly string[] = [
  "bug",
  "content",
  "question",
  "idea",
  "other",
];
const statuses: readonly string[] = ["new", "in_progress", "resolved"];
const idPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  Vary: "Cookie",
};
const respond = (value: unknown, status = 200) =>
  Response.json(value, { status, headers });
const error = (code: string, status = 400) => respond({ error: code }, status);
const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const keys = (v: Record<string, unknown>, allowed: string[]) =>
  Object.keys(v).every((k) => allowed.includes(k));
const validId = (v: unknown): v is string =>
  typeof v === "string" && idPattern.test(v);
const validToken = (v: unknown): v is string =>
  typeof v === "string" &&
  tokenPattern.test(v) &&
  Buffer.from(v, "base64url").toString("base64url") === v;
const matches = (ticket: Ticket, token: string) =>
  /^[0-9a-f]{64}$/.test(ticket.tokenHash) &&
  timingSafeEqual(
    Buffer.from(ticket.tokenHash, "hex"),
    Buffer.from(hash(token), "hex"),
  );
const prefix = (lang: Lang) => "language-support/inbox-v1/" + lang + "/";
const pathFor = (lang: Lang, id: string) => prefix(lang) + id + ".json";
const textField = (v: unknown, max: number): v is string =>
  typeof v === "string" &&
  v.length <= max &&
  !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v);
const meaningful = (s: string) => /[^\p{White_Space}\p{Cf}]/u.test(s);

/** Anhaenge werden nur als Bilddaten akzeptiert; Metadatenfelder und aktive Formate sind verboten. */
function attachmentFrom(v: unknown): Attachment | null {
  if (
    !isObject(v) ||
    !keys(v, ["mime", "base64"]) ||
    (v.mime !== "image/png" && v.mime !== "image/jpeg") ||
    typeof v.base64 !== "string" ||
    !v.base64.length ||
    v.base64.length > Math.ceil(maxImage / 3) * 4 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(v.base64) ||
    v.base64.length % 4 !== 0
  )
    return null;
  const bytes = Buffer.from(v.base64, "base64");
  if (bytes.length > maxImage || bytes.toString("base64") !== v.base64)
    return null;
  const dimensions = (w: number, h: number) =>
    w > 0 && h > 0 && w <= 4096 && h <= 4096 && w * h <= 12_000_000;
  if (v.mime === "image/png") {
    if (
      bytes.length < 45 ||
      bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a"
    )
      return null;
    const allowed = new Set([
      "IHDR",
      "IDAT",
      "IEND",
      "PLTE",
      "tRNS",
      "sRGB",
      "gAMA",
      "cHRM",
      "pHYs",
      "sBIT",
    ]);
    let offset = 8,
      header = false,
      data = false,
      end = false;
    while (offset + 12 <= bytes.length) {
      const len = bytes.readUInt32BE(offset),
        type = bytes.toString("ascii", offset + 4, offset + 8);
      if (
        len > bytes.length - offset - 12 ||
        !allowed.has(type) ||
        (!header && type !== "IHDR")
      )
        return null;
      if (type === "IHDR") {
        if (
          header ||
          len !== 13 ||
          !dimensions(
            bytes.readUInt32BE(offset + 8),
            bytes.readUInt32BE(offset + 12),
          )
        )
          return null;
        header = true;
      }
      if (type === "IDAT") data = true;
      offset += len + 12;
      if (type === "IEND") {
        end = len === 0 && offset === bytes.length;
        break;
      }
    }
    if (!header || !data || !end) return null;
  } else {
    if (
      bytes.length < 12 ||
      bytes.readUInt16BE(0) !== 0xffd8 ||
      bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
    )
      return null;
    let offset = 2,
      frame = false,
      scans = false;
    while (offset < bytes.length - 2) {
      if (bytes[offset++] !== 0xff) return null;
      while (offset < bytes.length && bytes[offset] === 0xff) offset++;
      const mark = bytes[offset++] ?? -1;
      if (mark === 0xd9) return null;
      if (mark === 0 || offset + 2 > bytes.length) return null;
      const len = bytes.readUInt16BE(offset);
      if (len < 2 || offset + len > bytes.length - 2) return null;
      if (mark === 0xe0) {
        if (
          len !== 16 ||
          bytes.toString("ascii", offset + 2, offset + 7) !== "JFIF\0"
        )
          return null;
      } else if ((mark >= 0xe1 && mark <= 0xef) || mark === 0xfe) return null;
      if ([0xc0, 0xc1, 0xc2].includes(mark)) {
        if (
          len < 8 ||
          !dimensions(
            bytes.readUInt16BE(offset + 5),
            bytes.readUInt16BE(offset + 3),
          )
        )
          return null;
        frame = true;
      }
      offset += len;
      if (mark === 0xda) {
        scans = true;
        while (offset < bytes.length - 2) {
          if (
            bytes[offset] === 0xff &&
            bytes[offset + 1] !== 0 &&
            !(
              (bytes[offset + 1] ?? -1) >= 0xd0 &&
              (bytes[offset + 1] ?? -1) <= 0xd7
            )
          )
            break;
          offset += bytes[offset] === 0xff ? 2 : 1;
        }
      }
    }
    if (!frame || !scans || offset !== bytes.length - 2) return null;
  }
  return { mime: v.mime, base64: v.base64 };
}

/** Begrenzte Leseoperation, auch wenn Content-Length fehlt oder falsch ist. */
async function bounded(
  stream: ReadableStream<Uint8Array>,
  cap: number,
): Promise<string> {
  const reader = stream.getReader(),
    chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > cap) {
        void reader.cancel();
        throw new Error("size");
      }
      chunks.push(value);
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(
      Buffer.concat(chunks),
    );
  } finally {
    reader.releaseLock();
  }
}
async function body(request: Request) {
  if (
    !/^application\/json(?:\s*;|$)/i.test(
      request.headers.get("content-type") ?? "",
    )
  )
    return null;
  const len = request.headers.get("content-length");
  if (len && (!/^\d+$/.test(len) || Number(len) > maxBody)) return null;
  if (!request.body) return null;
  try {
    const v: unknown = JSON.parse(await bounded(request.body, maxBody));
    return isObject(v) ? v : null;
  } catch {
    return null;
  }
}
// Die erste Zeile enthält ausschließlich Metadaten. Die private Liste lädt
// kein Bild, keinen Text und keinen Quittungs-Hash vollständig herunter.
function summaryOf(ticket: Ticket): Summary {
  return {
    id: ticket.id,
    category: ticket.category,
    createdAt: ticket.createdAt,
    status: ticket.status,
  };
}
export async function readSupportSummary(
  stream: ReadableStream<Uint8Array>,
): Promise<Summary> {
  const reader = stream.getReader(),
    chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) throw Error("missing_summary");
      const end = value.indexOf(10);
      const part = end < 0 ? value : value.subarray(0, end);
      size += part.byteLength;
      if (size > 1024) throw Error("summary_size");
      chunks.push(part);
      if (end >= 0) {
        const raw: unknown = JSON.parse(
          new TextDecoder("utf-8", { fatal: true }).decode(
            Buffer.concat(chunks),
          ),
        );
        if (
          !isObject(raw) ||
          !keys(raw, ["id", "category", "createdAt", "status"]) ||
          !validId(raw.id) ||
          !categories.includes(raw.category as string) ||
          !statuses.includes(raw.status as string) ||
          typeof raw.createdAt !== "string" ||
          !Number.isFinite(Date.parse(raw.createdAt))
        )
          throw Error("invalid_summary");
        return raw as Summary;
      }
    }
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
function defaultStore(): SupportStore | null {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return null;
  // Separater privater Schlüssel, damit Listen/Benachrichtigungen weiterhin
  // ausschließlich die eigentlichen Berichte enthalten.
  const ledgerPath = (lang: Lang) =>
    "language-support/inbox-capacity-v1/" + lang + ".json";
  const coordinator = capacityCoordinator(
    {
      async read(lang) {
        const path = ledgerPath(lang);
        const result = await get(path, {
          access: "private",
          token,
          useCache: false,
        });
        if (!result) return null;
        if (result.statusCode !== 200 || !result.stream)
          throw Error("capacity_storage");
        const data: unknown = JSON.parse(await bounded(result.stream, 32_768));
        if (
          !isObject(data) ||
          data.schemaVersion !== 1 ||
          !Array.isArray(data.entries) ||
          data.entries.length > maxTickets ||
          !data.entries.every(
            (e) =>
              isObject(e) &&
              keys(e, ["id", "reservation"]) &&
              validId(e.id) &&
              (e.reservation === "legacy" || validId(e.reservation)),
          ) ||
          new Set(data.entries.map((e) => e.id)).size !== data.entries.length
        )
          throw Error("capacity_invalid");
        const transfer = result.blob.etag;
        const metadata = transfer.startsWith("W/")
          ? await head(path, { token })
          : null;
        return {
          entries: data.entries as { id: string; reservation: string }[],
          etag: resolveProgressEtag(transfer, metadata?.etag),
        };
      },
      async write(lang, entries, etag) {
        await put(
          ledgerPath(lang),
          JSON.stringify({ schemaVersion: 1, entries }),
          {
            access: "private",
            token,
            addRandomSuffix: false,
            contentType: "application/json",
            cacheControlMaxAge: 0,
            ...(etag === null
              ? { allowOverwrite: false }
              : { allowOverwrite: true, ifMatch: etag }),
          },
        );
      },
      async inventory(lang) {
        const result = await list({
          token,
          prefix: prefix(lang),
          limit: maxTickets,
        });
        const ids = result.blobs.map((b) =>
          b.pathname.slice(prefix(lang).length, -5),
        );
        if (
          result.blobs.some(
            (b) =>
              !b.pathname.startsWith(prefix(lang)) ||
              !b.pathname.endsWith(".json"),
          ) ||
          !ids.every(validId) ||
          new Set(ids).size !== ids.length
        )
          throw Error("capacity_invalid_inventory");
        return { ids, complete: !result.hasMore };
      },
    },
    maxTickets,
  );
  return {
    reserveCapacity: coordinator.reserve,
    releaseCapacity: coordinator.release,
    capacityUsage: coordinator.usage,
    async read(path) {
      const result = await get(path, {
        access: "private",
        token,
        useCache: false,
      });
      if (!result) return null;
      if (result.statusCode !== 200 || !result.stream)
        throw new Error("storage");
      const raw = await bounded(result.stream, maxBody);
      const split = raw.indexOf("\n");
      if (split < 0 || split > 1024) throw Error("invalid_record");
      const ticket = JSON.parse(raw.slice(split + 1)) as Ticket;
      if (JSON.stringify(summaryOf(ticket)) !== raw.slice(0, split))
        throw Error("invalid_record");
      const transfer = result.blob.etag;
      const metadata = transfer.startsWith("W/")
        ? await head(path, { token })
        : null;
      return { ticket, etag: resolveProgressEtag(transfer, metadata?.etag) };
    },
    async readSummary(path) {
      const result = await get(path, {
        access: "private",
        token,
        useCache: false,
      });
      if (!result) return null;
      if (result.statusCode !== 200 || !result.stream) throw Error("storage");
      return readSupportSummary(result.stream);
    },
    async write(path, ticket, etag) {
      const result = await put(
        path,
        JSON.stringify(summaryOf(ticket)) + "\n" + JSON.stringify(ticket),
        {
          access: "private",
          token,
          addRandomSuffix: false,
          contentType: "application/octet-stream",
          cacheControlMaxAge: 0,
          ...(etag === null
            ? { allowOverwrite: false }
            : { allowOverwrite: true, ifMatch: etag }),
        },
      );
      return result.etag;
    },
    async remove(path, etag) {
      await del(path, { token, ifMatch: etag });
    },
    async list(prefix, limit, cursor) {
      const result = await list({
        token,
        prefix,
        limit,
        ...(cursor ? { cursor } : {}),
      });
      return {
        paths: result.blobs.map((b) => b.pathname),
        ...(result.hasMore && result.cursor ? { cursor: result.cursor } : {}),
      };
    },
  };
}

const rates = new Map<string, { start: number; count: number }>();
function defaultLimit(request: Request, action: string): boolean {
  const now = Date.now(),
    period = 60 * 60 * 1000;
  for (const [k, v] of rates) if (now - v.start >= period) rates.delete(k);
  // Kein IP-Wert wird gespeichert oder ausgegeben; nur lokale gehashte Zaehler.
  const ip =
    request.headers.get("x-vercel-forwarded-for") ??
    request.headers.get("x-real-ip") ??
    "unknown";
  const perIp = hash(action + ":" + ip),
    global = "global:" + action;
  const needed = [perIp, global].filter((key) => !rates.has(key)).length;
  if (rates.size + needed > 4000) return false;
  const cap = action === "create" ? 6 : 120,
    globalCap = action === "create" ? 60 : 1000;
  for (const [key, max] of [
    [perIp, cap],
    [global, globalCap],
  ] as const) {
    const entry = rates.get(key);
    if (entry && entry.count >= max) return false;
  }
  for (const key of [perIp, global]) {
    const entry = rates.get(key) ?? { start: now, count: 0 };
    entry.count++;
    rates.set(key, entry);
  }
  return true;
}
function sameOrigin(r: Request) {
  const origin = r.headers.get("origin");
  return (
    origin === new URL(r.url).origin &&
    !["cross-site", "same-site"].includes(r.headers.get("sec-fetch-site") ?? "")
  );
}
function receipt(ticket: Ticket) {
  return {
    id: ticket.id,
    status: ticket.status,
    reply: ticket.reply,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  };
}
function detail(item: Item) {
  const {
    tokenHash: _,
    capacityReservation: _reservation,
    ...safe
  } = item.ticket;
  return { ...safe, etag: item.etag };
}
function createFields(
  v: Record<string, unknown>,
  lang: Lang,
  now: Date,
): Ticket | null {
  if (
    !keys(v, [
      "action",
      "id",
      "token",
      "category",
      "page",
      "release",
      "message",
      "attachment",
      "consent",
    ]) ||
    !validId(v.id) ||
    !validToken(v.token) ||
    !categories.includes(v.category as string) ||
    v.consent !== true ||
    !textField(v.message, 1500) ||
    typeof v.page !== "string" ||
    !/^\/[A-Za-z0-9/_.-]{0,159}$/.test(v.page) ||
    typeof v.release !== "string" ||
    !/^[A-Za-z0-9._-]{1,48}$/.test(v.release)
  )
    return null;
  const attachment =
    v.attachment === undefined ? undefined : attachmentFrom(v.attachment);
  if (attachment === null || (!meaningful(v.message) && !attachment))
    return null;
  return {
    id: v.id,
    lang,
    category: v.category as Category,
    page: v.page,
    release: v.release,
    message: v.message.trim(),
    ...(attachment ? { attachment } : {}),
    tokenHash: hash(v.token),
    status: "new",
    reply: "",
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}
function sameCreate(a: Ticket, b: Ticket) {
  return (
    a.id === b.id &&
    a.lang === b.lang &&
    a.tokenHash === b.tokenHash &&
    a.category === b.category &&
    a.page === b.page &&
    a.release === b.release &&
    a.message === b.message &&
    JSON.stringify(a.attachment) === JSON.stringify(b.attachment)
  );
}
function enabled(options: Options) {
  return (
    options.enabled ??
    /^(1|true)$/.test(process.env.LANGUAGE_SUPPORT_INBOX_ENABLED ?? "")
  );
}
// Selbst bei gesetztem Feature-Flag keine neuen Meldungen ohne aktives Eigentümerkonto.
async function receptionReady(options: Options): Promise<boolean> {
  if (!enabled(options)) return false;
  if (options.enabled !== undefined) return options.enabled;
  try {
    const state = await staffConfigFromEnvironment().store?.read();
    return !!state?.document.accounts.some(
      (account) =>
        account.isOwner && account.active && account.role === "developer",
    );
  } catch {
    return false;
  }
}

// Nur für injizierte Testadapter ohne Ledger. Der Produktionsadapter nutzt
// atomare Kapazitätsreservierungen über alle Serverless-Instanzen.
const capacityCheckActive = new Set<Lang>();

export async function supportInboxResponse(
  request: Request,
  lang: Lang,
  options: Options = {},
): Promise<Response> {
  const store = options.store === undefined ? defaultStore() : options.store;
  const limit = options.limit ?? defaultLimit;
  if (request.method === "GET") {
    if (!limit(request, "availability"))
      return respond({ available: false }, 429);
    return respond({ available: !!store && (await receptionReady(options)) });
  }
  if (request.method !== "POST") return error("method", 405);
  if (!sameOrigin(request)) return error("origin", 403);
  if (!store) return error("unavailable", 503);
  // Auch ungueltige oder grosse Anfragen muessen das Lesebudget verbrauchen.
  if (!limit(request, "request")) return error("rate_limit", 429);
  const v = await body(request);
  if (!v || typeof v.action !== "string") return error("invalid");
  if (!limit(request, v.action === "create" ? "create" : "learner"))
    return error("rate_limit", 429);
  try {
    if (v.action === "create") {
      if (!(await receptionReady(options))) return error("unavailable", 503);
      const ticket = createFields(
        v,
        lang,
        (options.now ?? (() => new Date()))(),
      );
      if (!ticket) return error("invalid");
      const path = pathFor(lang, ticket.id);
      const old = await store.read(path);
      if (old)
        return sameCreate(old.ticket, ticket)
          ? respond({
              id: ticket.id,
              token: v.token,
              status: old.ticket.status,
            })
          : error("conflict", 409);
      const localCapacity = !store.reserveCapacity;
      if (localCapacity && capacityCheckActive.has(lang))
        return error("storage", 503);
      if (localCapacity) capacityCheckActive.add(lang);
      try {
        if (store.reserveCapacity) {
          const result = await store.reserveCapacity(lang, ticket.id);
          if (result.status !== "reserved") {
            if (result.status === "pending") {
              const previous = await store.read(path);
              if (previous)
                return sameCreate(previous.ticket, ticket)
                  ? respond({
                      id: ticket.id,
                      token: v.token,
                      status: previous.ticket.status,
                    })
                  : error("conflict", 409);
            }
            return error(
              result.status === "full" ? "inbox_full" : "storage",
              503,
            );
          }
          ticket.capacityReservation = result.reservation;
        } else {
          const inventory = await store.list(prefix(lang), maxTickets);
          if (inventory.paths.length >= maxTickets || inventory.cursor)
            return error("inbox_full", 503);
        }
        try {
          await store.write(path, ticket, null);
        } catch {
          const previous = await store.read(path);
          if (previous && sameCreate(previous.ticket, ticket))
            return respond({
              id: ticket.id,
              token: v.token,
              status: previous.ticket.status,
            });
          return error(previous ? "conflict" : "storage", previous ? 409 : 503);
        }
        // Nur nach erfolgreicher Speicherung, ohne Text, Token, Screenshot oder IP.
        try {
          (
            options.notify ??
            ((m) =>
              console.info(
                "language-support-report-received-v1",
                JSON.stringify(m),
              ))
          )({ id: ticket.id, lang, category: ticket.category });
        } catch {
          /* Benachrichtigung ist optional. */
        }
        return respond(
          { id: ticket.id, token: v.token, status: ticket.status },
          201,
        );
      } finally {
        if (localCapacity) capacityCheckActive.delete(lang);
      }
    }
    if (
      !["status", "withdraw"].includes(v.action) ||
      !keys(v, ["action", "id", "token"]) ||
      !validId(v.id) ||
      !validToken(v.token)
    )
      return error("invalid");
    const path = pathFor(lang, v.id),
      item = await store.read(path);
    if (!item || !matches(item.ticket, v.token)) return error("not_found", 404);
    if (v.action === "withdraw") {
      await store.remove(path, item.etag);
      await releaseAfterDelete(store, lang, item.ticket);
      return respond({ withdrawn: true });
    }
    return respond(receipt(item.ticket));
  } catch {
    return error("storage", 503);
  }
}
// Das Löschen des Berichts ist endgültig; ein fehlgeschlagener Ledger-
// Abgleich darf nie eine weitere Reservierung ohne Nachweis freigeben.
async function releaseAfterDelete(
  store: SupportStore,
  lang: Lang,
  ticket: Ticket,
) {
  try {
    await store.releaseCapacity?.(
      lang,
      ticket.id,
      ticket.capacityReservation ?? "legacy",
    );
  } catch {
    /* Platz konservativ belegt lassen. */
  }
}
// Begrenzter, rein metadatenbasierter Bestands-Snapshot fuer den Besitzer.
// Bei mehr als fuenf Seiten oder wiederholtem Cursor nur Untergrenze anzeigen.
async function supportCapacity(store: SupportStore, lang: Lang) {
  const ids = new Set<string>(),
    cursors = new Set<string>();
  let cursor: string | undefined,
    complete = false;
  for (let page = 0; page < 5; page++) {
    const batch = await store.list(prefix(lang), maxTickets, cursor);
    for (const path of batch.paths.slice(0, maxTickets)) {
      if (!path.startsWith(prefix(lang)) || !path.endsWith(".json")) continue;
      const id = path.slice(prefix(lang).length, -5);
      if (validId(id)) ids.add(id);
    }
    if (!batch.cursor) {
      complete = batch.paths.length <= maxTickets;
      break;
    }
    if (cursors.has(batch.cursor)) break;
    cursors.add(batch.cursor);
    cursor = batch.cursor;
  }
  const count = ids.size;
  const reserved = await store.capacityUsage?.(lang);
  const occupied = Math.max(count, reserved ?? 0);
  return {
    count,
    limit: maxTickets,
    warning: occupied >= 160,
    full: occupied >= maxTickets,
    complete,
    ...(reserved != null ? { reserved } : {}),
  };
}

export async function supportInboxReviewResponse(
  request: Request,
  lang: Lang,
  options: Options = {},
): Promise<Response> {
  // Rollenpruefung vor jedem Speicherzugriff; nur das Besitzerkonto ist berechtigt.
  if (new URL(request.url).pathname !== "/api/support-inbox/review")
    return error("not_found", 404);
  let denied: Response | null;
  try {
    denied = await (
      options.authorize ??
      ((r) => protectStaffRequest(r, staffConfigFromEnvironment()))
    )(request);
  } catch {
    return error("unavailable", 503);
  }
  if (denied) return denied;
  if (!(options.limit ?? defaultLimit)(request, "review"))
    return error("rate_limit", 429);
  const store = options.store === undefined ? defaultStore() : options.store;
  if (!store) return error("unavailable", 503);
  if (request.method !== "GET" && request.method !== "POST")
    return error("method", 405);
  if (request.method === "POST" && !sameOrigin(request))
    return error("origin", 403);
  try {
    if (request.method === "GET") {
      const params = new URL(request.url).searchParams;
      const cursor = params.get("cursor") ?? undefined;
      if (
        [...params.keys()].some((key) => key !== "cursor") ||
        params.getAll("cursor").length > 1 ||
        (cursor && (cursor.length > 1024 || /[^A-Za-z0-9_+=/.-]/.test(cursor)))
      )
        return error("invalid");
      const batch = await store.list(prefix(lang), 20, cursor);
      const items = [];
      for (const path of batch.paths.slice(0, 20)) {
        if (
          !path.startsWith(prefix(lang)) ||
          !path.endsWith(".json") ||
          !validId(path.slice(prefix(lang).length, -5))
        )
          continue;
        const summary = store.readSummary
          ? await store.readSummary(path)
          : await store
              .read(path)
              .then((item) => (item ? summaryOf(item.ticket) : null));
        if (summary) {
          const id = path.slice(prefix(lang).length, -5);
          if (
            summary.id !== id ||
            !categories.includes(summary.category) ||
            !statuses.includes(summary.status) ||
            typeof summary.createdAt !== "string" ||
            !Number.isFinite(Date.parse(summary.createdAt))
          )
            return error("storage", 503);
          items.push({
            id,
            category: summary.category,
            createdAt: summary.createdAt,
            status: summary.status,
          });
        }
      }
      const capacity = cursor ? undefined : await supportCapacity(store, lang);
      return respond({
        items,
        cursor: batch.cursor,
        ...(capacity ? { capacity } : {}),
      });
    }
    const v = await body(request);
    if (
      !v ||
      !keys(v, ["action", "id", "status", "reply", "etag"]) ||
      !["detail", "update", "delete"].includes(v.action as string) ||
      !validId(v.id)
    )
      return error("invalid");
    const path = pathFor(lang, v.id),
      item = await store.read(path);
    if (!item) return error("not_found", 404);
    if (v.action === "detail") return respond(detail(item));
    if (typeof v.etag !== "string" || v.etag !== item.etag)
      return error("conflict", 409);
    if (v.action === "delete") {
      await store.remove(path, item.etag);
      await releaseAfterDelete(store, lang, item.ticket);
      return respond({ deleted: true });
    }
    if (!statuses.includes(v.status as string) || !textField(v.reply, 1500))
      return error("invalid");
    const ticket: Ticket = {
      ...item.ticket,
      status: v.status as Status,
      reply: v.reply.trim(),
      updatedAt: (options.now ?? (() => new Date()))().toISOString(),
    };
    const etag = await store.write(path, ticket, item.etag);
    return respond(detail({ ticket, etag }));
  } catch {
    return error("storage", 503);
  }
}

/** Nur Metadaten fuer die private Benachrichtigung; kein Lehrer-/Entwicklerzugang und keine Quittungsdaten. */
export async function supportInboxNotificationsResponse(
  request: Request,
  lang: Lang,
  options: Options & { notifySecret?: string } = {},
): Promise<Response> {
  const send = (value: unknown, status = 200) =>
    Response.json(value, {
      status,
      headers: { ...headers, Vary: "Authorization" },
    });
  const url = new URL(request.url);
  if (url.pathname !== "/api/support-inbox/notifications")
    return send({ error: "not_found" }, 404);
  if (request.method !== "GET") return send({ error: "method" }, 405);
  const secret =
    options.notifySecret ?? process.env.LANGUAGE_SUPPORT_NOTIFY_SECRET;
  const supplied = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(
    request.headers.get("authorization") ?? "",
  )?.[1];
  if (
    !validToken(secret) ||
    !validToken(supplied) ||
    !timingSafeEqual(
      Buffer.from(hash(secret), "hex"),
      Buffer.from(hash(supplied), "hex"),
    )
  ) {
    return send({ error: "unauthorized" }, 401);
  }
  if (!(options.limit ?? defaultLimit)(request, "support-notifications"))
    return send({ error: "rate_limit" }, 429);
  const store = options.store === undefined ? defaultStore() : options.store;
  if (!enabled(options) || !store?.readSummary)
    return send({ error: "unavailable" }, 503);
  // Kein Schluessel in der URL: nur ein begrenzter Paginierungs-Cursor ist erlaubt.
  const cursor = url.searchParams.get("cursor") ?? undefined;
  if (
    [...url.searchParams.keys()].some((key) => key !== "cursor") ||
    url.searchParams.getAll("cursor").length > 1 ||
    (cursor && (cursor.length > 1024 || /[^A-Za-z0-9_+=/.-]/.test(cursor)))
  ) {
    return send({ error: "invalid" }, 400);
  }
  try {
    const batch = await store.list(prefix(lang), 20, cursor);
    const items: Summary[] = [];
    for (const path of batch.paths.slice(0, 20)) {
      if (!path.startsWith(prefix(lang)) || !path.endsWith(".json")) continue;
      const id = path.slice(prefix(lang).length, -5);
      if (!validId(id)) continue;
      const summary = await store.readSummary(path);
      if (!summary) continue;
      // Explizite Projektion: auch bei fehlerhafter Speicherimplementierung keine Zusatzfelder.
      if (
        summary.id !== id ||
        !categories.includes(summary.category) ||
        !statuses.includes(summary.status) ||
        typeof summary.createdAt !== "string" ||
        !Number.isFinite(Date.parse(summary.createdAt))
      ) {
        return send({ error: "storage" }, 503);
      }
      items.push({
        id,
        category: summary.category,
        createdAt: summary.createdAt,
        status: summary.status,
      });
    }
    return send({ items, ...(batch.cursor ? { cursor: batch.cursor } : {}) });
  } catch {
    return send({ error: "storage" }, 503);
  }
}
