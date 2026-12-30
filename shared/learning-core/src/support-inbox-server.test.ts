import { test, expect } from "bun:test";
import {
  supportInboxResponse,
  supportInboxReviewResponse,
  readSupportSummary,
  type SupportStore,
} from "./support-inbox-server";
const id = "13ee534a-1300-4bdb-bc21-3f93bd689a81";
const token = Buffer.alloc(32, 4).toString("base64url");
const png =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a2ZkAAAAASUVORK5CYII=";
const attachment = { mime: "image/png", base64: png };
const create = {
  action: "create",
  id,
  token,
  category: "bug",
  message: "Synthetic only",
  page: "/support",
  release: "2026.12.29.17",
  consent: true,
  attachment,
};
const req = (v?: unknown, review = false, origin = "https://example.test") =>
  new Request(
    "https://example.test/api/support-inbox" + (review ? "/review" : ""),
    v === undefined
      ? {}
      : {
          method: "POST",
          headers: { "content-type": "application/json", origin },
          body: JSON.stringify(v),
        },
  );
function mock() {
  const values = new Map<string, any>();
  const markers: unknown[] = [];
  let writes = 0;
  const store: SupportStore = {
    async read(path) {
      return values.get(path) ?? null;
    },
    async write(path, ticket, etag) {
      if ((values.get(path)?.etag ?? null) !== etag)
        throw new Error("conflict");
      const next = "etag-" + ++writes;
      values.set(path, { ticket, etag: next });
      return next;
    },
    async remove(path, etag) {
      if (values.get(path)?.etag !== etag) throw new Error("conflict");
      values.delete(path);
    },
    async list(prefix) {
      return { paths: [...values.keys()].filter((k) => k.startsWith(prefix)) };
    },
  };
  return {
    values,
    markers,
    opts: {
      store,
      enabled: true,
      limit: () => true,
      authorize: async () => null,
      notify: (meta: unknown) => markers.push(meta),
    },
  };
}
test("consent, idempotency, private namespace, marker and receipt", async () => {
  const m = mock();
  const response = await supportInboxResponse(req(create), "de", m.opts);
  expect(response.status).toBe(201);
  expect(await response.json()).toMatchObject({ id, token });
  expect(m.values.size).toBe(1);
  const [path, record] = [...m.values.entries()][0];
  expect(path).toBe("language-support/inbox-v1/de/" + id + ".json");
  expect(JSON.stringify(record)).not.toContain(token);
  expect(m.markers).toEqual([{ id, lang: "de", category: "bug" }]);
  expect((await supportInboxResponse(req(create), "de", m.opts)).status).toBe(
    200,
  );
  expect(m.markers).toHaveLength(1);
  expect(
    (
      await supportInboxResponse(
        req({ ...create, message: "changed" }),
        "de",
        m.opts,
      )
    ).status,
  ).toBe(409);
  expect(
    (
      await supportInboxResponse(
        req({ action: "status", id, token }),
        "en",
        m.opts,
      )
    ).status,
  ).toBe(404);
  const wrong = await supportInboxResponse(
    req({
      action: "status",
      id,
      token: Buffer.alloc(32, 8).toString("base64url"),
    }),
    "de",
    m.opts,
  );
  expect(wrong.status).toBe(404);
  const result = await (
    await supportInboxResponse(
      req({ action: "status", id, token }),
      "de",
      m.opts,
    )
  ).json();
  expect(result).not.toHaveProperty("attachment");
  expect(result).not.toHaveProperty("tokenHash");
});
test("owner list, detail, update and learner withdrawal", async () => {
  const m = mock();
  await supportInboxResponse(req(create), "en", m.opts);
  const denied = await supportInboxReviewResponse(req(undefined, true), "en", {
    ...m.opts,
    authorize: async () => new Response(null, { status: 403 }),
  });
  expect(denied.status).toBe(403);
  const list = await (
    await supportInboxReviewResponse(req(undefined, true), "en", m.opts)
  ).json();
  expect(list.items).toHaveLength(1);
  expect(JSON.stringify(list)).not.toContain(png);
  expect(JSON.stringify(list)).not.toContain("Synthetic");
  const detail = await (
    await supportInboxReviewResponse(
      req({ action: "detail", id }, true),
      "en",
      m.opts,
    )
  ).json();
  expect(detail.attachment).toEqual(attachment);
  expect(detail).not.toHaveProperty("tokenHash");
  expect(
    (
      await supportInboxReviewResponse(
        req(
          {
            action: "update",
            id,
            status: "resolved",
            reply: "Fixed",
            etag: "bad",
          },
          true,
        ),
        "en",
        m.opts,
      )
    ).status,
  ).toBe(409);
  expect(
    (
      await supportInboxReviewResponse(
        req(
          {
            action: "update",
            id,
            status: "resolved",
            reply: "Fixed",
            etag: detail.etag,
          },
          true,
        ),
        "en",
        m.opts,
      )
    ).status,
  ).toBe(200);
  const learner = await (
    await supportInboxResponse(
      req({ action: "status", id, token }),
      "en",
      m.opts,
    )
  ).json();
  expect(learner).toMatchObject({ status: "resolved", reply: "Fixed" });
  expect(
    (
      await supportInboxResponse(
        req({ action: "withdraw", id, token }),
        "en",
        m.opts,
      )
    ).status,
  ).toBe(200);
  expect(m.values.size).toBe(0);
  expect(
    (
      await supportInboxResponse(
        req({ action: "status", id, token }),
        "en",
        m.opts,
      )
    ).status,
  ).toBe(404);
});
test("invalid inputs, unsupported format, origin, disabled and rate limit", async () => {
  const m = mock();
  for (const changes of [
    { consent: false },
    { id: "../bad" },
    { token: "secret" },
    { page: "/support?email=x" },
    { category: "wrong" },
    { message: " ", attachment: undefined },
    { attachment: { mime: "image/svg+xml", base64: png } },
    { attachment: { mime: "image/png", base64: "aaaa" } },
    { attachment: { mime: "image/png", base64: png + "A" } },
    { attachment: { mime: "image/png", base64: "A".repeat(2800000) } },
    { email: "private@example.test" },
  ]) {
    expect(
      (await supportInboxResponse(req({ ...create, ...changes }), "en", m.opts))
        .status,
    ).toBe(400);
  }
  expect(
    (
      await supportInboxResponse(
        req(create, false, "https://other.test"),
        "en",
        m.opts,
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await supportInboxResponse(req(create), "en", {
        ...m.opts,
        enabled: false,
      })
    ).status,
  ).toBe(503);
  expect(
    await (
      await supportInboxResponse(req(), "en", { ...m.opts, enabled: false })
    ).json(),
  ).toEqual({ available: false });
  expect(
    (
      await supportInboxResponse(req(create), "en", {
        ...m.opts,
        limit: () => false,
      })
    ).status,
  ).toBe(429);
  expect(m.values.size).toBe(0);
  expect(m.markers).toHaveLength(0);
});
test("attachment-only and text-only reports", async () => {
  const m = mock();
  expect(
    (await supportInboxResponse(req({ ...create, message: "" }), "en", m.opts))
      .status,
  ).toBe(201);
  expect(
    (
      await supportInboxResponse(
        req({ ...create, attachment: undefined }),
        "de",
        m.opts,
      )
    ).status,
  ).toBe(201);
});
test("storage failure never creates marker", async () => {
  const m = mock();
  m.opts.store.write = async () => {
    throw new Error("private content");
  };
  const failed = await supportInboxResponse(req(create), "en", m.opts);
  expect(failed.status).toBe(503);
  expect(m.markers).toHaveLength(0);
  expect(await failed.json()).toEqual({ error: "storage" });
});

test("Die private Liste liest nur die begrenzte Metadatenzeile", async () => {
  const summary = {
    id,
    category: "bug",
    createdAt: "2026-12-29T00:00:00.000Z",
    status: "new",
  };
  const e = new TextEncoder();
  let pulls = 0;
  let canceled = false;
  const stream = new ReadableStream<Uint8Array>(
    {
      pull(c) {
        pulls++;
        if (pulls === 1) c.enqueue(e.encode(JSON.stringify(summary) + "\n"));
        else c.enqueue(e.encode("synthetic-large-payload"));
      },
      cancel() {
        canceled = true;
      },
    },
    { highWaterMark: 0 },
  );
  expect(await readSupportSummary(stream)).toEqual(summary);
  expect(pulls).toBe(1);
  expect(canceled).toBe(true);
});

test("Empfang aus: bestehende Quittung bleibt lesbar und widerrufbar", async () => {
  const m = mock();
  await supportInboxResponse(req(create), "en", m.opts);
  const opts = { ...m.opts, enabled: false };
  expect((await supportInboxResponse(req(create), "en", opts)).status).toBe(
    503,
  );
  expect(
    (
      await supportInboxResponse(
        req({ action: "status", id, token }),
        "en",
        opts,
      )
    ).status,
  ).toBe(200);
  expect(
    (
      await supportInboxResponse(
        req({ action: "withdraw", id, token }),
        "en",
        opts,
      )
    ).status,
  ).toBe(200);
  expect(m.values.size).toBe(0);
});

test("availability and request admission are bounded before storage/body processing", async () => {
  const m = mock();
  const actions: string[] = [];
  const opts = {
    ...m.opts,
    limit: (_r: Request, action: string) => {
      actions.push(action);
      return false;
    },
  };
  expect((await supportInboxResponse(req(), "en", opts)).status).toBe(429);
  const r = req(create);
  expect((await supportInboxResponse(r, "en", opts)).status).toBe(429);
  expect(r.bodyUsed).toBe(false);
  expect(actions).toEqual(["availability", "request"]);
  expect(m.values.size).toBe(0);
});

test("capacity inspection and write do not race in one instance", async () => {
  const m = mock();
  let unblock!: () => void, entered!: () => void;
  const waiting = new Promise<void>((r) => {
    unblock = r;
  });
  const firstInList = new Promise<void>((r) => {
    entered = r;
  });
  m.opts.store.list = async () => {
    entered();
    await waiting;
    return { paths: Array.from({ length: 199 }, (_, i) => "synthetic-" + i) };
  };
  const first = supportInboxResponse(req(create), "en", m.opts);
  await firstInList;
  try {
    const second = await supportInboxResponse(
      req({ ...create, id: "13ee534a-1300-4bdb-bc21-3f93bd689a82" }),
      "en",
      m.opts,
    );
    expect(second.status).toBe(503);
  } finally {
    unblock();
  }
  expect((await first).status).toBe(201);
  expect(m.values.size).toBe(1);
  m.opts.store.list = async () => ({
    paths: Array.from({ length: 200 }, (_, i) => "synthetic-" + i),
  });
  expect(
    (
      await supportInboxResponse(
        req({ ...create, id: "13ee534a-1300-4bdb-bc21-3f93bd689a82" }),
        "en",
        m.opts,
      )
    ).status,
  ).toBe(503);
  expect(m.values.size).toBe(1);
});

test("review metadata stays projected and malformed list paths are ignored", async () => {
  const m = mock();
  const prefix = "language-support/inbox-v1/en/";
  const summary = {
    id,
    category: "bug" as const,
    status: "new" as const,
    createdAt: "2026-12-29T22:00:00Z",
  };
  let reads = 0;
  m.opts.store.list = async () => ({
    paths: [prefix + id + ".json", prefix + id + ".oops"],
  });
  m.opts.store.readSummary = async () => {
    reads++;
    return {
      ...summary,
      message: "hidden synthetic text",
      tokenHash: "hidden synthetic hash",
    };
  };
  const response = await supportInboxReviewResponse(
    req(undefined, true),
    "en",
    m.opts,
  );
  expect(await response.json()).toEqual({
    items: [summary],
    capacity: {
      count: 1,
      limit: 200,
      warning: false,
      full: false,
      complete: true,
    },
  });
  expect(reads).toBe(1);
  const invalid = new Request(
    "https://example.test/api/support-inbox/review?cursor=a&cursor=b",
  );
  expect((await supportInboxReviewResponse(invalid, "en", m.opts)).status).toBe(
    400,
  );
  expect(
    (
      await supportInboxReviewResponse(req(undefined, true), "en", {
        ...m.opts,
        authorize: async () => {
          throw Error("synthetic private failure");
        },
      })
    ).status,
  ).toBe(503);
});

test("owner capacity snapshot counts only valid distinct IDs; unauthorized request never lists", async () => {
  const m = mock();
  let lists = 0,
    fullReads = 0;
  const prefix = "language-support/inbox-v1/en/";
  const ids = Array.from(
    { length: 200 },
    (_, i) => "13ee534a-1300-4bdb-bc21-" + i.toString(16).padStart(12, "0"),
  );
  let total = 160;
  m.opts.store.list = async (p, limit, cursor) => {
    lists++;
    expect(p).toEqual(prefix);
    if (limit === 20) return { paths: [] };
    if (cursor === "end")
      return { paths: [prefix + ids[199] + ".json", prefix + "invalid.json"] };
    return {
      paths: [
        ...ids
          .slice(0, Math.min(total, 199))
          .map((id) => prefix + id + ".json"),
        prefix + "invalid.json",
      ],
      ...(total === 200 ? { cursor: "end" } : {}),
    };
  };
  m.opts.store.read = async () => {
    fullReads++;
    throw Error("not permitted");
  };
  const denied = await supportInboxReviewResponse(req(undefined, true), "en", {
    ...m.opts,
    authorize: async () => new Response(null, { status: 401 }),
  });
  expect(denied.status).toBe(401);
  expect(lists).toBe(0);
  for (const count of [160, 200]) {
    total = count;
    const value = await (
      await supportInboxReviewResponse(req(undefined, true), "en", m.opts)
    ).json();
    expect(value).toEqual({
      items: [],
      capacity: {
        count,
        limit: 200,
        warning: true,
        full: count === 200,
        complete: true,
      },
    });
  }
  expect(fullReads).toBe(0);
});

// Der Produktionspfad reserviert atomar vor dem Schreiben; die interne
// Reservierungs-ID erscheint weder in der Quittung noch in der Eigentümeransicht.
test("reserved capacity is released only after confirmed authenticated deletion", async () => {
  const m = mock();
  const reserve = "13ee534a-1300-4bdb-bc21-3f93bd689a99";
  const active = new Map<string, string>();
  m.opts.store.reserveCapacity = async (_lang, id) => {
    if (active.has(id)) return { status: "pending" };
    active.set(id, reserve);
    return { status: "reserved", reservation: reserve };
  };
  m.opts.store.releaseCapacity = async (_lang, id, generation) => {
    expect(m.values.size).toBe(0);
    expect(generation).toBe(reserve);
    active.delete(id);
    return true;
  };
  m.opts.store.capacityUsage = async () => active.size;
  const created = await supportInboxResponse(req(create), "en", m.opts);
  expect(created.status).toBe(201);
  expect(await created.text()).not.toContain(reserve);
  const detail = await supportInboxReviewResponse(
    req({ action: "detail", id }, true),
    "en",
    m.opts,
  );
  expect(detail.status).toBe(200);
  expect(await detail.text()).not.toContain(reserve);
  const withdrawn = await supportInboxResponse(
    req({ action: "withdraw", id, token }),
    "en",
    m.opts,
  );
  expect(withdrawn.status).toBe(200);
  expect(active.size).toBe(0);
});
