import { afterEach, expect, test } from "bun:test";
import { watchStaffSession, staffRoleAllowed } from "./staff-session-client";

const original = new Map<string, PropertyDescriptor | undefined>();
let stop: (() => void) | undefined;
function put(key: string, value: unknown) {
  if (!original.has(key))
    original.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  Object.defineProperty(globalThis, key, {
    value,
    configurable: true,
    writable: true,
  });
}
afterEach(() => {
  stop?.();
  stop = undefined;
  for (const [key, value] of original) {
    if (value) Object.defineProperty(globalThis, key, value);
    else Reflect.deleteProperty(globalThis, key);
  }
  original.clear();
});
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
function setup(initial: { role: string | null; expiresAt?: number }) {
  const target = new EventTarget();
  const body = { style: { visibility: "" }, inert: false };
  let session = initial;
  put("window", {
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
  });
  put("document", { body });
  put("fetch", async () => Response.json(session));
  return {
    target,
    body,
    update: (value: typeof initial) => {
      session = value;
    },
  };
}
test("logout in another tab revokes an already-open professional workspace", async () => {
  const { target } = setup({ role: "developer" });
  const reasons: string[] = [];
  stop = watchStaffSession(
    "/staff/developer",
    () => {},
    (reason) => reasons.push(reason),
  );
  await settle();
  target.dispatchEvent(new Event("language-staff-logout"));
  expect(reasons).toContain("logout");
});
test("returning to a professional tab rechecks cookie authorization", async () => {
  const { target, body, update } = setup({ role: "teacher" });
  const reasons: string[] = [];
  stop = watchStaffSession(
    "/staff/settings",
    () => {},
    (reason) => reasons.push(reason),
  );
  await settle();
  update({ role: null });
  target.dispatchEvent(new Event("focus"));
  expect(body.style.visibility).toBe("hidden");
  await settle();
  expect(reasons).toContain("expired");
});
test("session expiry closes access without requiring navigation", async () => {
  setup({ role: "developer", expiresAt: Date.now() + 20 });
  const reasons: string[] = [];
  stop = watchStaffSession(
    "/staff/developer",
    () => {},
    (reason) => reasons.push(reason),
  );
  await new Promise((resolve) => setTimeout(resolve, 40));
  expect(reasons).toContain("expired");
  expect(staffRoleAllowed("/staff/developer", "teacher")).toBe(false);
});

test("an earlier pending verification cannot restore a role after logout", async () => {
  const { target, body } = setup({ role: "developer" });
  let respond: (value: Response) => void = () => {};
  put(
    "fetch",
    () =>
      new Promise<Response>((resolve) => {
        respond = resolve;
      }),
  );
  const events: string[] = [];
  stop = watchStaffSession(
    "/staff/developer",
    (data) => events.push(`verified:${data.role}`),
    (reason) => events.push(`invalid:${reason}`),
  );
  target.dispatchEvent(new Event("language-staff-logout"));
  respond(Response.json({ role: "developer" }));
  await settle();
  expect(events).toEqual(["invalid:logout"]);
  expect(body.style.visibility).toBe("hidden");
});

test("verified server metadata determines account ownership and first setup availability", async () => {
  setup({ role: null });
  put("fetch", async () =>
    Response.json({
      role: null,
      email: "ignored@example.org",
      isOwner: true,
      configured: false,
      setupAvailable: true,
    }),
  );
  const values: unknown[] = [];
  stop = watchStaffSession(
    "/staff",
    (data) => values.push(data),
    () => {},
  );
  await settle();
  expect(values[0]).toEqual({
    role: null,
    email: null,
    isOwner: false,
    configured: false,
    setupAvailable: true,
  });
});

test("the server's legacy roles permit setup only when server allows migration, without granting ownership", async () => {
  setup({ role: null });
  put("fetch", async () =>
    Response.json({
      role: null,
      configured: true,
      setupAvailable: true,
      legacyRoles: ["developer", "teacher", "owner"],
      isOwner: true,
    }),
  );
  const values: unknown[] = [];
  stop = watchStaffSession(
    "/staff",
    (data) => values.push(data),
    () => {},
  );
  await settle();
  expect(values[0]).toMatchObject({
    role: null,
    configured: true,
    setupAvailable: true,
    legacyRoles: ["teacher", "developer"],
    isOwner: false,
  });
});

test("owner setup is hidden after account creation or when a role is signed in", async () => {
  const cases = [
    { role: null, configured: true, setupAvailable: true, legacyRoles: [] },
    {
      role: "developer",
      configured: true,
      setupAvailable: true,
      legacyRoles: ["developer"],
    },
    {
      role: null,
      configured: true,
      setupAvailable: false,
      legacyRoles: ["teacher", "developer"],
    },
  ];
  for (const value of cases) {
    setup({ role: null });
    put("fetch", async () => Response.json(value));
    const received: Array<{ setupAvailable: boolean }> = [];
    stop = watchStaffSession(
      "/staff",
      (data) => received.push(data),
      () => {},
    );
    await settle();
    expect(received[0]?.setupAvailable).toBe(false);
    stop();
    stop = undefined;
  }
});
test("temporary credential shows the password-change gate only on the portal", async () => {
  setup({
    role: "teacher",
    configured: true,
    email: "teacher@example.test",
    passwordChangeRequired: true,
  });
  const verified: unknown[] = [];
  stop = watchStaffSession(
    "/staff",
    (data) => verified.push(data),
    () => {},
  );
  await settle();
  expect(verified[0]).toMatchObject({
    role: "teacher",
    passwordChangeRequired: true,
  });
  stop();
  const invalid: string[] = [];
  stop = watchStaffSession(
    "/staff/progress",
    () => {},
    (reason) => invalid.push(reason),
  );
  await settle();
  expect(invalid).toContain("expired");
});
