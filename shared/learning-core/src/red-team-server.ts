import { get, head, put, BlobPreconditionFailedError } from "@vercel/blob";
import { resolveProgressEtag } from "./progress-server";
import {
  protectStaffRequest,
  staffConfigFromEnvironment,
} from "./staff-access-server";
import {
  redTeamIssues,
  workflowStatuses,
  type WorkflowStatus,
} from "./red-team-registry";

const statusPath = "language-qa/red-team-v1/status.json";
const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  Vary: "Cookie",
};
const respond = (value: unknown, status = 200) =>
  Response.json(value, { status, headers });
const error = (code: string, status: number) =>
  respond({ error: code }, status);
type StatusDocument = {
  schemaVersion: 1;
  statuses: Record<string, WorkflowStatus>;
};
export interface RedTeamStore {
  read(): Promise<{ document: StatusDocument; etag: string } | null>;
  write(document: StatusDocument, etag: string | null): Promise<void>;
}
export class RedTeamConflictError extends Error {}
type Options = {
  store?: RedTeamStore | null;
  authorize?: (request: Request) => Promise<Response | null>;
};
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const validStatus = (v: unknown): v is WorkflowStatus =>
  workflowStatuses.some((s) => s === v);
const validEtag = (v: unknown): v is string | null =>
  v === null ||
  (typeof v === "string" &&
    /^[\x21-\x7e]{1,256}$/u.test(v) &&
    !v.startsWith("W/"));
const exactKeys = (v: Record<string, unknown>, keys: string[]) =>
  Object.keys(v).length === keys.length &&
  keys.every((k) => Object.hasOwn(v, k));
function validateDocument(v: unknown): StatusDocument {
  if (
    !record(v) ||
    !exactKeys(v, ["schemaVersion", "statuses"]) ||
    v.schemaVersion !== 1 ||
    !record(v.statuses) ||
    Object.keys(v.statuses).length > 200 ||
    !Object.entries(v.statuses).every(
      ([id, status]) =>
        redTeamIssues.some((issue) => issue.id === id) && validStatus(status),
    )
  )
    throw Error("invalid_storage");
  return {
    schemaVersion: 1,
    statuses: v.statuses as Record<string, WorkflowStatus>,
  };
}
async function bounded(
  stream: ReadableStream<Uint8Array>,
  limit: number,
): Promise<string> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const item = await reader.read();
      if (item.done) break;
      size += item.value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw Error("too_large");
      }
      chunks.push(item.value);
    }
    return Buffer.concat(chunks).toString("utf8");
  } finally {
    reader.releaseLock();
  }
}
function defaultStore(): RedTeamStore | null {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return null;
  return {
    async read() {
      const value = await get(statusPath, {
        access: "private",
        token,
        useCache: false,
      });
      if (!value) return null;
      if (value.statusCode !== 200 || !value.stream)
        throw Error("storage_unavailable");
      const document = validateDocument(
        JSON.parse(await bounded(value.stream, 32768)),
      );
      const transfer = value.blob.etag;
      const authoritative = transfer.startsWith("W/")
        ? await head(statusPath, { token })
        : null;
      const etag = resolveProgressEtag(transfer, authoritative?.etag);
      if (!validEtag(etag) || etag === null) throw Error("invalid_etag");
      return { document, etag };
    },
    async write(document, etag) {
      // CAS verhindert das Überschreiben des Bearbeitungsstands einer zweiten Sitzung.
      try {
        await put(statusPath, JSON.stringify(validateDocument(document)), {
          access: "private",
          token,
          addRandomSuffix: false,
          contentType: "application/json",
          cacheControlMaxAge: 0,
          allowOverwrite: etag !== null,
          ...(etag === null ? {} : { ifMatch: etag }),
        });
      } catch (e) {
        if (
          e instanceof BlobPreconditionFailedError ||
          (e instanceof Error && /already exists/iu.test(e.message))
        )
          throw new RedTeamConflictError();
        throw e;
      }
    },
  };
}
const sameOrigin = (r: Request) =>
  r.headers.get("origin") === new URL(r.url).origin &&
  !["cross-site", "same-site"].includes(r.headers.get("sec-fetch-site") ?? "");
async function snapshot(store: RedTeamStore) {
  const current = await store.read();
  if (current && (!validEtag(current.etag) || current.etag === null))
    throw Error("invalid_etag");
  const document = current
    ? validateDocument(current.document)
    : { schemaVersion: 1 as const, statuses: {} };
  return { document, etag: current?.etag ?? null };
}
export async function redTeamResponse(
  request: Request,
  options: Options = {},
): Promise<Response> {
  // Auch direkte API-Aufrufe werden unabhängig vom Proxy geprüft.
  if (new URL(request.url).pathname !== "/api/red-team")
    return error("not_found", 404);
  const authorize =
    options.authorize ??
    ((r) => protectStaffRequest(r, staffConfigFromEnvironment()));
  try {
    const denied = await authorize(request);
    if (denied) return denied;
  } catch {
    return error("staff_storage_unavailable", 503);
  }
  if (!["GET", "POST"].includes(request.method))
    return error("method_not_allowed", 405);
  if (
    ["cross-site", "same-site"].includes(
      request.headers.get("sec-fetch-site") ?? "",
    )
  )
    return error("forbidden_origin", 403);
  if (request.method === "POST" && !sameOrigin(request))
    return error("forbidden_origin", 403);
  const store = options.store === undefined ? defaultStore() : options.store;
  if (!store) return error("storage_unavailable", 503);
  let update:
    { id: string; status: WorkflowStatus; etag: string | null } | undefined;
  if (request.method === "POST") {
    const length = request.headers.get("content-length");
    if (length !== null && (!/^\d+$/.test(length) || Number(length) > 4096))
      return error("invalid_request", 400);
    if (
      !request.body ||
      request.headers.get("content-type")?.split(";")[0]?.trim() !==
        "application/json"
    )
      return error("invalid_request", 400);
    try {
      const v: unknown = JSON.parse(await bounded(request.body, 4096));
      if (
        !record(v) ||
        !exactKeys(v, ["id", "status", "etag"]) ||
        typeof v.id !== "string" ||
        !redTeamIssues.some((i) => i.id === v.id) ||
        !validStatus(v.status) ||
        !validEtag(v.etag)
      )
        return error("invalid_request", 400);
      update = { id: v.id, status: v.status, etag: v.etag };
    } catch {
      return error("invalid_request", 400);
    }
  }
  try {
    let current = await snapshot(store);
    if (update) {
      if (update.etag !== current.etag) return error("conflict", 409);
      await store.write(
        {
          schemaVersion: 1,
          statuses: {
            ...current.document.statuses,
            [update.id]: update.status,
          },
        },
        current.etag,
      );
      current = await snapshot(store);
    }
    // Manueller Workflow und unveränderliche Testevidenz bleiben getrennt.
    return respond({
      items: redTeamIssues.map((issue) => ({
        ...issue,
        workflowStatus: current.document.statuses[issue.id] ?? "open",
      })),
      etag: current.etag,
    });
  } catch (e) {
    return e instanceof RedTeamConflictError
      ? error("conflict", 409)
      : error("storage_unavailable", 503);
  }
}
