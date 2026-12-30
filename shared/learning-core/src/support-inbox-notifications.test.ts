import { test, expect } from "bun:test";
import {
  supportInboxNotificationsResponse,
  type SupportStore,
} from "./support-inbox-server";
const id = "13ee534a-1300-4bdb-bc21-3f93bd689a81";
const key = Buffer.alloc(32, 23).toString("base64url");
const wrong = Buffer.alloc(32, 24).toString("base64url");
const data = {
  id,
  category: "bug" as const,
  status: "new" as const,
  createdAt: "2026-12-29T23:00:00.000Z",
};
function mock() {
  let lists = 0,
    summaries = 0;
  const privateValues = {
    ...data,
    message: "hidden-message",
    reply: "hidden-reply",
    attachment: { base64: "hidden-image" },
    tokenHash: "hidden-hash",
  };
  const store: SupportStore = {
    async read() {
      throw Error("full_read_forbidden");
    },
    async readSummary() {
      summaries++;
      return privateValues;
    },
    async write() {
      throw Error("write_forbidden");
    },
    async remove() {
      throw Error("delete_forbidden");
    },
    async list(prefix, limit, cursor) {
      expect(prefix).toEqual("language-support/inbox-v1/de/");
      expect(limit).toEqual(20);
      expect(cursor).toEqual("abc");
      lists++;
      return {
        paths: [
          prefix + id + ".json",
          "language-support/inbox-v1/en/" + id + ".json",
          prefix + "invalid.json",
        ],
        cursor: "next",
      };
    },
  };
  return {
    opts: { store, enabled: true, notifySecret: key, limit: () => true },
    get lists() {
      return lists;
    },
    get summaries() {
      return summaries;
    },
  };
}
function call(secret?: string, query = "?cursor=abc", method = "GET") {
  return new Request(
    "https://example.test/api/support-inbox/notifications" + query,
    { method, headers: secret ? { Authorization: "Bearer " + secret } : {} },
  );
}
test("restricted metadata projection and pagination, no full reads", async () => {
  const m = mock();
  const response = await supportInboxNotificationsResponse(
    call(key),
    "de",
    m.opts,
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(response.headers.get("vary")).toEqual("Authorization");
  expect(await response.json()).toEqual({ items: [data], cursor: "next" });
  expect(m.lists).toBe(1);
  expect(m.summaries).toBe(1);
});
test("no anonymous, query token, invalid secret or wrong credentials", async () => {
  const m = mock();
  for (const request of [
    call(),
    call(wrong),
    call("bad"),
    call(undefined, "?token=" + key),
  ]) {
    expect(
      (await supportInboxNotificationsResponse(request, "de", m.opts)).status,
    ).toBe(401);
  }
  expect(
    (
      await supportInboxNotificationsResponse(call(key), "de", {
        ...m.opts,
        notifySecret: "",
      })
    ).status,
  ).toBe(401);
  expect(
    (
      await supportInboxNotificationsResponse(
        call(key, "?token=" + key),
        "de",
        m.opts,
      )
    ).status,
  ).toBe(400);
  expect(
    (
      await supportInboxNotificationsResponse(
        call(key, "?cursor=a&cursor=b"),
        "de",
        m.opts,
      )
    ).status,
  ).toBe(400);
  expect(m.lists).toBe(0);
});
test("disabled, rate-limited, unsupported methods and read-only summary requirement", async () => {
  const m = mock();
  expect(
    (
      await supportInboxNotificationsResponse(call(key), "de", {
        ...m.opts,
        enabled: false,
      })
    ).status,
  ).toBe(503);
  expect(
    (
      await supportInboxNotificationsResponse(call(key), "de", {
        ...m.opts,
        store: null,
      })
    ).status,
  ).toBe(503);
  const { readSummary: _, ...withoutSummary } = m.opts.store;
  expect(
    (
      await supportInboxNotificationsResponse(call(key), "de", {
        ...m.opts,
        store: withoutSummary,
      })
    ).status,
  ).toBe(503);
  expect(
    (
      await supportInboxNotificationsResponse(call(key), "de", {
        ...m.opts,
        limit: () => false,
      })
    ).status,
  ).toBe(429);
  expect(
    (
      await supportInboxNotificationsResponse(
        call(key, "", "POST"),
        "de",
        m.opts,
      )
    ).status,
  ).toBe(405);
  expect(m.lists).toBe(0);
});
