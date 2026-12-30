import { describe, expect, test } from "bun:test";
import {
  ProgressConflict,
  type ProgressStore,
  progressResponse,
  resolveProgressEtag,
} from "./progress-server";

const en = "https://english-automaticity-learn.vercel.app";
const de = "https://deutsch-automaticity-learn.vercel.app";
const auth = Buffer.alloc(32, 99).toString("base64url");
const cipher = Buffer.alloc(80, 14).toString("base64url");
const second = Buffer.alloc(80, 19).toString("base64url");
function req(
  data: unknown,
  opts: {
    host?: string;
    origin?: string;
    key?: string;
    method?: string;
    type?: string;
  } = {},
) {
  const origin = opts.origin ?? opts.host ?? en;
  return new Request((opts.host ?? en) + "/api/progress-sync", {
    method: opts.method ?? "POST",
    headers: {
      origin,
      authorization: "Bearer " + (opts.key ?? auth),
      "content-type": opts.type ?? "application/json",
      "access-control-request-method": "POST",
    },
    ...(opts.method === undefined
      ? { body: typeof data === "string" ? data : JSON.stringify(data) }
      : {}),
  });
}
function fixture() {
  const records = new Map<string, { payload: string; etag: string }>();
  let seq = 0;
  const store: ProgressStore = {
    async read(path) {
      return records.get(path) ?? null;
    },
    async put(path, payload, expected) {
      if ((records.get(path)?.etag ?? null) !== expected)
        throw new ProgressConflict();
      const etag = '"v' + ++seq + '"';
      records.set(path, { payload, etag });
      return etag;
    },
    async remove(path, expected) {
      if (records.get(path)?.etag !== expected) throw new ProgressConflict();
      records.delete(path);
    },
  };
  return { records, store };
}
describe("private progress route", () => {
  test("separates languages and capabilities, returns only the authenticated ciphertext", async () => {
    const { records, store } = fixture();
    const create = await progressResponse(
      req({ action: "create", payload: cipher }),
      "en",
      store,
    );
    expect(create.status).toBe(200);
    expect(await create.json()).toEqual({ etag: '"v1"' });
    const [key] = records.keys();
    expect(key).toMatch(/^learning-sync\/v1\/en\/[0-9a-f]{64}\.bin$/);
    expect(key).not.toContain(auth);
    expect(JSON.stringify([...records])).not.toContain(auth);
    const read = await progressResponse(req({ action: "read" }), "en", store);
    expect(read.headers.get("cache-control")).toContain("no-store");
    expect(await read.json()).toEqual({ etag: '"v1"', payload: cipher });
    for (const [language, opts] of [
      ["de", { host: de }],
      ["en", { key: Buffer.alloc(32, 4).toString("base64url") }],
    ] as const) {
      expect(
        (await progressResponse(req({ action: "read" }, opts), language, store))
          .status,
      ).toBe(404);
    }
  });
  test("conditional writes, stale deletion and stale write after deletion never replace data", async () => {
    const { records, store } = fixture();
    const post = (data: unknown) => progressResponse(req(data), "en", store);
    await post({ action: "create", payload: cipher });
    expect((await post({ action: "create", payload: second })).status).toBe(
      409,
    );
    const a = { action: "write", payload: second, etag: '"v1"' };
    expect(await (await post(a)).json()).toEqual({ etag: '"v2"' });
    expect((await post(a)).status).toBe(409);
    expect((await post({ action: "delete", etag: '"v1"' })).status).toBe(409);
    expect(await (await post({ action: "read" })).json()).toEqual({
      etag: '"v2"',
      payload: second,
    });
    expect(
      await (await post({ action: "delete", etag: '"v2"' })).json(),
    ).toEqual({ deleted: true });
    expect((await post({ ...a, etag: '"v2"' })).status).toBe(409);
    expect(records.size).toBe(0);
  });
  test("weak response ETags require matching authoritative metadata", () => {
    expect(resolveProgressEtag('"abc"')).toBe('"abc"');
    expect(resolveProgressEtag('W/"abc"', '"abc"')).toBe('"abc"');
    expect(() => resolveProgressEtag('W/"abc"', '"def"')).toThrow(
      ProgressConflict,
    );
    expect(() => resolveProgressEtag('W/"abc"')).toThrow(ProgressConflict);
  });
  test("only the correct app and matching desktop origin receive CORS permission", async () => {
    const { store } = fixture();
    for (const [lang, host, port] of [
      ["en", en, 3202],
      ["de", de, 3210],
    ] as const) {
      const origin = "http://127.0.0.1:" + port;
      const preflight = await progressResponse(
        req(null, { host, origin, method: "OPTIONS" }),
        lang,
        null,
      );
      expect(preflight.status).toBe(204);
      expect(preflight.headers.get("access-control-allow-origin")).toBe(origin);
      expect(
        preflight.headers.get("access-control-allow-headers")?.toLowerCase(),
      ).toContain("authorization");
      const post = await progressResponse(
        req({ action: "read" }, { host, origin }),
        lang,
        store,
      );
      expect(post.status).toBe(404);
      expect(post.headers.get("access-control-allow-origin")).toBe(origin);
      for (const bad of [
        "https://english-grammar-automaticity-pwa.vercel.app",
        "https://deutschflow-grammar.vercel.app",
        host + ".example.org",
        "null",
        host === en ? de : en,
        "http://127.0.0.1:3211",
        "http://127.0.0.1:" + (lang === "en" ? "3210" : "3202"),
      ]) {
        const blocked = await progressResponse(
          req({ action: "read" }, { origin: bad, host }),
          lang,
          store,
        );
        expect(blocked.status).toBe(403);
        expect(blocked.headers.get("access-control-allow-origin")).toBeNull();
      }
    }
    expect(
      (
        await progressResponse(
          req({ action: "read" }, { host: "http://localhost:3210" }),
          "de",
          store,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await progressResponse(
          req({ action: "read" }, { host: "https://another.example" }),
          "en",
          store,
        )
      ).status,
    ).toBe(403);
  });
  test("rejects malformed, oversized, unscoped, unversioned, or non-opaque data", async () => {
    const { records, store } = fixture();
    for (const data of [
      "{",
      null,
      ["read"],
      { action: "read", userId: "abc" },
      { action: "write", payload: cipher },
      { action: "write", etag: "*", payload: cipher },
      { action: "delete", etag: "" },
      { action: "create", payload: "raw plain text" },
      { action: "create", payload: cipher + "=" },
      { action: "create", payload: "abc" },
      { action: "create", payload: cipher, extra: true },
    ]) {
      expect((await progressResponse(req(data), "en", store)).status).toBe(400);
    }
    expect(
      (
        await progressResponse(
          req({ action: "create", payload: "a".repeat(2501500) }),
          "en",
          store,
        )
      ).status,
    ).toBe(413);
    expect(
      (
        await progressResponse(
          req({ action: "read" }, { type: "text/plain" }),
          "en",
          store,
        )
      ).status,
    ).toBe(415);
    expect(
      (
        await progressResponse(
          req({ action: "read" }, { key: "short" }),
          "en",
          store,
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await progressResponse(
          req({ action: "read" }, { method: "GET" }),
          "en",
          store,
        )
      ).status,
    ).toBe(405);
    expect(records.size).toBe(0);
  });
  test("fails closed on missing store, corrupted content and private storage failures", async () => {
    for (const store of [
      null,
      {
        ...fixture().store,
        async read() {
          throw Error(auth);
        },
      },
      {
        ...fixture().store,
        async read() {
          return { etag: '"v1"', payload: "invalid" };
        },
      },
    ]) {
      const response = await progressResponse(
        req({ action: "read" }),
        "en",
        store,
      );
      expect(response.status).toBe(503);
      expect(await response.text()).not.toContain(auth);
    }
  });
  test("creation has a per-instance limit and recovers after the minute", async () => {
    const { store } = fixture();
    const send = (n: number, now: number) =>
      progressResponse(
        req(
          { action: "create", payload: cipher },
          { host: de, key: Buffer.alloc(32, n).toString("base64url") },
        ),
        "de",
        store,
        now,
      );
    const requests = await Promise.all(
      Array.from({ length: 15 }, (_, i) => send(i, 500000)),
    );
    expect(requests.some((r) => r.status === 429)).toBe(true);
    expect((await send(28, 565000)).status).toBe(200);
  });
});

test("a stalled read is aborted and retried once within the client deadline", async () => {
  const { store } = fixture();
  let reads = 0,
    stopped = false;
  store.read = async (_path, signal) => {
    if (++reads === 1)
      return new Promise<null>((resolve) => {
        setTimeout(() => resolve(null), 125);
        signal?.addEventListener("abort", () => {
          stopped = true;
        });
      });
    return { etag: '"v1"', payload: cipher };
  };
  const res = await progressResponse(
    req({ action: "read" }),
    "en",
    store,
    Date.now(),
    10,
  );
  expect(res.status).toBe(200);
  expect(reads).toBe(2);
  expect(stopped).toBe(true);
  expect(await res.json()).toEqual({ etag: '"v1"', payload: cipher });
}, 500);
test("two stalled reads return 503 without creating a copy or assuming deletion", async () => {
  const { store } = fixture();
  let reads = 0;
  store.read = async () => {
    reads++;
    return new Promise<null>((resolve) => setTimeout(() => resolve(null), 125));
  };
  const res = await progressResponse(
    req({ action: "read" }),
    "en",
    store,
    Date.now(),
    10,
  );
  expect(res.status).toBe(503);
  expect(reads).toBe(2);
}, 500);
