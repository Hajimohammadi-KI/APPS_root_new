import { createHash } from "node:crypto";
import {
  BlobNotFoundError,
  BlobPreconditionFailedError,
  del,
  get,
  head,
  put,
} from "@vercel/blob";

type Language = "en" | "de";
type Snapshot = { payload: string; etag: string };
type Action =
  | { action: "read" }
  | { action: "create"; payload: string }
  | ({ action: "write" } & Snapshot)
  | { action: "delete"; etag: string };

export interface ProgressStore {
  read(path: string, signal?: AbortSignal): Promise<Snapshot | null>;
  put(path: string, payload: string, etag: string | null): Promise<string>;
  remove(path: string, etag: string): Promise<void>;
}
export class ProgressConflict extends Error {}

const maxPayload = 2_500_000;
const maxRequest = maxPayload + 1024;
const strongTag = (tag: unknown): tag is string =>
  typeof tag === "string" && /^"[a-zA-Z0-9._:+/-]{1,160}"$/u.test(tag);

/** When the transfer was compressed, verify the origin version before using its ETag. */
export function resolveProgressEtag(transfer: string, origin?: string): string {
  if (strongTag(transfer)) return transfer;
  if (strongTag(origin) && transfer === "W/" + origin) return origin;
  throw new ProgressConflict();
}

class SizeLimit extends Error {}
async function boundedText(stream: ReadableStream<Uint8Array>, limit: number) {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) {
        await reader.cancel();
        throw new SizeLimit();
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

// A slow origin read can outlive the browser's 20 s deadline. Only reads
// can be retried safely. Keep the second attempt independent of the first.
class ReadTimeout extends Error {}
async function readOnce(store: ProgressStore, path: string, timeout: number) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new ReadTimeout());
      controller.abort();
    }, timeout);
  });
  try {
    return await Promise.race([store.read(path, controller.signal), deadline]);
  } finally {
    clearTimeout(timer);
  }
}
async function readSnapshot(
  store: ProgressStore,
  path: string,
  timeout: number,
) {
  try {
    return await readOnce(store, path, timeout);
  } catch (error) {
    if (!(error instanceof ReadTimeout)) throw error;
    return readOnce(store, path, timeout);
  }
}

function blobStore(): ProgressStore | null {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return null;
  return {
    async read(path, signal) {
      const result = await get(path, {
        access: "private",
        token,
        useCache: false,
        ...(signal ? { abortSignal: signal } : {}),
      });
      if (!result) return null;
      if (result.statusCode !== 200 || !result.stream) throw new Error();
      const payload = await boundedText(result.stream, maxPayload);
      const transfer = result.blob.etag;
      const metadata = transfer.startsWith("W/")
        ? await head(path, {
            token,
            ...(signal ? { abortSignal: signal } : {}),
          })
        : null;
      return { payload, etag: resolveProgressEtag(transfer, metadata?.etag) };
    },
    async put(path, payload, etag) {
      const version = await put(path, payload, {
        access: "private",
        token,
        addRandomSuffix: false,
        contentType: "application/octet-stream",
        cacheControlMaxAge: 0,
        ...(etag === null
          ? { allowOverwrite: false }
          : { allowOverwrite: true, ifMatch: etag }),
      });
      return version.etag;
    },
    async remove(path, etag) {
      await del(path, { token, ifMatch: etag });
    },
  };
}

function isPayload(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= 39 &&
    value.length <= maxPayload &&
    Buffer.from(value, "base64url").toString("base64url") === value
  );
}

async function parseAction(request: Request): Promise<Action | null> {
  if (Number(request.headers.get("content-length")) > maxRequest)
    throw new SizeLimit();
  if (!request.body) return null;
  const value: unknown = JSON.parse(
    await boundedText(request.body, maxRequest),
  );
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const { action, etag, payload } = record;
  const fields = Object.keys(record).length;
  if (action === "read" && fields === 1) return { action };
  if (action === "delete" && fields === 2 && strongTag(etag))
    return { action, etag };
  if (typeof payload === "string" && payload.length > maxPayload)
    throw new SizeLimit();
  if (!isPayload(payload)) return null;
  if (action === "create" && fields === 2) return { action, payload };
  if (action === "write" && fields === 3 && strongTag(etag))
    return { action, payload, etag };
  return null;
}

const domains = {
  en: "https://english-automaticity-learn.vercel.app",
  de: "https://deutsch-automaticity-learn.vercel.app",
};
function allowedOrigin(request: Request, language: Language) {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  const host = request.headers.get("host") ?? url.host;
  const secure =
    url.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";
  const target = (secure ? "https://" : "http://") + host;
  if (target === domains[language]) {
    const desktop =
      language === "en" ? "http://127.0.0.1:3202" : "http://127.0.0.1:3210";
    if (origin === target || origin === desktop) return origin;
  }
  if (
    process.env.VERCEL !== "1" &&
    /^http:\/\/(?:127\.0\.0\.1|localhost):[0-9]{1,5}$/u.test(target) &&
    origin === target
  )
    return origin;
  return null;
}

// Bound both the number of buckets and the work per instance, including
// requests using an endless sequence of different pairing capabilities.
type Bucket = { requests: number; creates: number; bytes: number };
const buckets = new Map<string, Bucket>();
let minute = -1;
function throttled(request: Request, now: number, action?: Action) {
  const slot = Math.floor(now / 60_000);
  if (slot !== minute) {
    minute = slot;
    buckets.clear();
  }
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const key = createHash("sha256").update(ip).digest("hex");
  for (const id of ["all", key]) {
    if (!buckets.has(id) && buckets.size >= 1000) return true;
    const bucket = buckets.get(id) ?? { requests: 0, creates: 0, bytes: 0 };
    buckets.set(id, bucket);
    if (!action) bucket.requests++;
    if (action?.action === "create") bucket.creates++;
    if (action && "payload" in action) bucket.bytes += action.payload.length;
    const scale = id === "all" ? 20 : 1;
    if (
      bucket.requests > 120 * scale ||
      bucket.creates > 6 * scale ||
      bucket.bytes > 32_000_000 * scale
    )
      return true;
  }
  return false;
}

/** Pairing uses a derived random bearer capability. Never accept a caller's path,
 * learner ID, or storage URL. The decryption key stays on paired devices. */
export async function progressResponse(
  request: Request,
  language: Language,
  store: ProgressStore | null = blobStore(),
  now = Date.now(),
  readTimeout = 6500,
): Promise<Response> {
  const origin = allowedOrigin(request, language);
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    Vary: "Origin",
    "X-Progress-Sync": "1.1",
    "X-Content-Type-Options": "nosniff",
  });
  const fail = (status: number) =>
    Response.json({ error: status }, { status, headers });
  if (!origin) return fail(403);
  headers.set("Access-Control-Allow-Origin", origin);
  if (request.method === "OPTIONS") {
    if (request.headers.get("access-control-request-method") !== "POST")
      return fail(405);
    headers.set("Access-Control-Allow-Methods", "POST");
    headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
    headers.set("Access-Control-Max-Age", "600");
    return new Response(null, { status: 204, headers });
  }
  if (request.method !== "POST") return fail(405);
  if (throttled(request, now)) return fail(429);
  const token = /^Bearer ([a-zA-Z0-9_-]{43})$/u.exec(
    request.headers.get("authorization") ?? "",
  )?.[1];
  if (!token || Buffer.from(token, "base64url").toString("base64url") !== token)
    return fail(401);
  if (
    request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !==
    "application/json"
  )
    return fail(415);
  let data: Action | null;
  try {
    data = await parseAction(request);
  } catch (error) {
    return fail(error instanceof SizeLimit ? 413 : 400);
  }
  if (!data) return fail(400);
  if (throttled(request, now, data)) return fail(429);
  if (!store) return fail(503);
  const id = createHash("sha256").update(token).digest("hex");
  const path = `learning-sync/v1/${language}/${id}.bin`;
  try {
    if (data.action === "read") {
      const value = await readSnapshot(store, path, readTimeout);
      if (!value) return fail(404);
      if (!isPayload(value.payload) || !strongTag(value.etag)) return fail(503);
      return Response.json(
        { payload: value.payload, etag: value.etag },
        { headers },
      );
    }
    if (data.action === "delete") {
      await store.remove(path, data.etag);
      return Response.json({ deleted: true }, { headers });
    }
    const etag = await store.put(
      path,
      data.payload,
      data.action === "create" ? null : data.etag,
    );
    if (!strongTag(etag)) return fail(503);
    return Response.json({ etag }, { headers });
  } catch (error) {
    if (
      error instanceof ProgressConflict ||
      error instanceof BlobPreconditionFailedError ||
      (error instanceof Error && /already exists/iu.test(error.message))
    )
      return fail(409);
    if (error instanceof BlobNotFoundError) return fail(404);
    return fail(503);
  }
}
