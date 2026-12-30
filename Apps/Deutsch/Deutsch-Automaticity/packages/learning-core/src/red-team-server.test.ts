import { expect, test } from "bun:test";
import {
  createStaffSession,
  protectStaffRequest,
  staffSessionResponse,
  type StaffConfig,
} from "./staff-access-server";
import {
  createStaffAccount,
  type StaffAccountDocument,
  type StaffAccountStore,
} from "./staff-account-store";
import {
  redTeamResponse,
  RedTeamConflictError,
  type RedTeamStore,
} from "./red-team-server";
import { redTeamIssues, type RedTeamSnapshot } from "./red-team-registry";
const now = 1800000000000;
const origin = "https://app.test";
const request = (
  path = "/api/red-team",
  body?: unknown,
  cookie?: string,
  otherOrigin = origin,
) =>
  new Request(origin + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      origin: otherOrigin,
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
function fixtureStore() {
  let current: Awaited<ReturnType<RedTeamStore["read"]>> = null;
  let writes = 0;
  const store: RedTeamStore = {
    async read() {
      return structuredClone(current);
    },
    async write(document, etag) {
      if (etag !== (current?.etag ?? null)) throw new RedTeamConflictError();
      current = { document: structuredClone(document), etag: String(++writes) };
    },
  };
  return { store, writes: () => writes };
}
const allow = async () => null;
test("owner only, guarded page and direct API", async () => {
  const accounts = await Promise.all([
    createStaffAccount(
      {
        email: "owner@example.test",
        password: "synthetic-test-password-12345",
        role: "developer",
        isOwner: true,
      },
      now,
    ),
    createStaffAccount(
      {
        email: "developer@example.test",
        password: "synthetic-test-password-12345",
        role: "developer",
      },
      now,
    ),
    createStaffAccount(
      {
        email: "teacher@example.test",
        password: "synthetic-test-password-12345",
        role: "teacher",
      },
      now,
    ),
  ]);
  const document: StaffAccountDocument = { schemaVersion: 1, accounts };
  const store: StaffAccountStore = {
    async read() {
      return { document, etag: "1" };
    },
    async write() {
      throw Error("unexpected");
    },
  };
  const config: StaffConfig = {
    sessionSecret: "test-only-session-secret-private-redteam-1234",
    store,
  };
  const authorize = (r: Request) => protectStaffRequest(r, config, now);
  const { store: qa, writes } = fixtureStore();
  for (const path of [
    "/staff/developer/red-team",
    "/staff/developer/red-team/nested",
    "/api/red-team",
  ]) {
    const guest = await authorize(request(path));
    expect(guest?.status).toBe(path.startsWith("/api") ? 401 : 307);
    for (const [index, account] of accounts.entries()) {
      const cookie =
        "language-staff-session=" + createStaffSession(account, config, now);
      const denied = await authorize(request(path, undefined, cookie));
      if (index === 0) expect(denied).toBeNull();
      else expect(denied?.status).toBe(path.startsWith("/api") ? 403 : 307);
      if (path === "/api/red-team") {
        const response = await redTeamResponse(
          request(path, undefined, cookie),
          { authorize, store: qa },
        );
        expect(response.status).toBe(index === 0 ? 200 : 403);
        if (index !== 0) expect(await response.text()).not.toContain("E01");
      }
    }
  }
  for (const [index, account] of accounts.entries()) {
    const result = await staffSessionResponse(
      request("/api/staff-session", {
        email: account.email,
        password: "synthetic-test-password-12345",
        returnTo: "/staff/developer/red-team",
      }),
      config,
      now,
    );
    expect(result.status).toBe(200);
    expect((await result.json()).redirectTo).toBe(
      index === 0 ? "/staff/developer/red-team" : "/staff",
    );
  }
  expect(writes()).toBe(0);
});
test("Red Team registry retains all twenty-nine unique records with likelihood and suggestions", () => {
  expect(redTeamIssues.length).toBe(29);
  expect(new Set(redTeamIssues.map((issue) => issue.id)).size).toBe(29);
  for (const issue of redTeamIssues) {
    expect(issue.likelihood).toBeTruthy();
    expect(issue.suggestion).toBeTruthy();
    expect(issue.likelihoodFa).toBeTruthy();
    expect(issue.suggestionFa).toBeTruthy();
  }
});
test("manual status persists and cannot change evidence; conflicts do not overwrite", async () => {
  const { store, writes } = fixtureStore();
  const opt = { store, authorize: allow };
  const first = await redTeamResponse(request(), opt);
  expect(first.headers.get("cache-control")).toContain("no-store");
  const initial = await first.json();
  expect(initial.items.length).toBe(redTeamIssues.length);
  expect(initial.items[0].workflowStatus).toBe("open");
  const update = { id: initial.items[0].id, status: "resolved", etag: null };
  const saved = await redTeamResponse(request("/api/red-team", update), opt);
  expect(saved.status).toBe(200);
  const data = await saved.json();
  expect(data.items[0].workflowStatus).toBe("resolved");
  expect(data.items[0].evidenceKind).toBe(initial.items[0].evidenceKind);
  expect(
    (await redTeamResponse(request("/api/red-team", update), opt)).status,
  ).toBe(409);
  expect(writes()).toBe(1);
  const later = await redTeamResponse(request(), opt);
  expect((await later.json()).items[0].workflowStatus).toBe("resolved");
});
test("strict request validation and fail-closed storage", async () => {
  const { store, writes } = fixtureStore();
  const options = { store, authorize: allow };
  for (const body of [
    {
      id: "E01",
      status: "resolved",
      etag: null,
      evidenceKind: "live_verified",
    },
    { id: "bad", status: "resolved", etag: null },
    { id: "E01", status: "unknown", etag: null },
    { id: "E01", status: "open", etag: "W/abc" },
    { id: "E01", status: "open", etag: "a".repeat(4097) },
  ])
    expect(
      (await redTeamResponse(request("/api/red-team", body), options)).status,
    ).toBe(400);
  expect(
    (
      await redTeamResponse(
        request(
          "/api/red-team",
          { id: "E01", status: "resolved", etag: null },
          undefined,
          "https://other.test",
        ),
        options,
      )
    ).status,
  ).toBe(403);
  expect(
    (await redTeamResponse(request(), { authorize: allow, store: null }))
      .status,
  ).toBe(503);
  const broken: RedTeamStore = {
    async read() {
      throw Error("storage");
    },
    async write() {
      throw Error("storage");
    },
  };
  expect(
    (await redTeamResponse(request(), { authorize: allow, store: broken }))
      .status,
  ).toBe(503);
  expect(writes()).toBe(0);
});
test("CAS race returns conflict without treating update as saved", async () => {
  const racing: RedTeamStore = {
    async read() {
      return null;
    },
    async write() {
      throw new RedTeamConflictError();
    },
  };
  const result = await redTeamResponse(
    request("/api/red-team", { id: "E01", status: "in_progress", etag: null }),
    { authorize: allow, store: racing },
  );
  expect(result.status).toBe(409);
});

test("new N namespace persists, unknown N ID rejected", async () => {
  const { store } = fixtureStore();
  const options = { store, authorize: allow };
  const saved = await redTeamResponse(
    request("/api/red-team", { id: "N01", status: "in_progress", etag: null }),
    options,
  );
  expect(saved.status).toBe(200);
  const fresh = await redTeamResponse(request(), options);
  const body = (await fresh.json()) as RedTeamSnapshot;
  expect(body.items.find((i) => i.id === "N01")?.workflowStatus).toBe(
    "in_progress",
  );
  expect(body.items.find((i) => i.id === "E08")?.evidenceKind).toBe(
    "live_verified",
  );
  expect(
    (
      await redTeamResponse(
        request("/api/red-team", {
          id: "N99",
          status: "open",
          etag: body.etag,
        }),
        options,
      )
    ).status,
  ).toBe(400);
});
