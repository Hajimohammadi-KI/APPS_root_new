import { test, expect } from "bun:test";
import { writingPilotPage, writingPilotResponse } from "./writing-pilot-server";
import { localPreview, pipeAddress } from "./writing-pilot-local";
import {
  staffConfigFromEnvironment,
  staffSessionResponse,
} from "./staff-access-server";

// These secrets are fictional. No test should contact an account store or an inference port.
const host = "127.0.0.1:3202";
const base = "http://" + host;
const env = {
  HOSTNAME: "127.0.0.1",
  PORT: "3202",
  LANGUAGE_WRITING_KEY: "a".repeat(64),
  LANGUAGE_WRITING_TEACHER: "example-local-teacher-credential",
};
function submit(
  payload: unknown,
  headers: Record<string, string> = {},
  url = base,
) {
  return new Request(url + "/api/writing-pilot", {
    method: "POST",
    headers: {
      host,
      origin: base,
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
      ...headers,
    },
    body: JSON.stringify(payload),
  });
}
// A standalone, non-cacheable page avoids inheriting language tools, sync and
// third-party requests from a learner's existing course or grammar screen.
test("the writing page is loopback-only, protected, and loads no outside content", async () => {
  const page = (h = host) =>
    new Request(base + "/writing", { headers: { host: h } });
  expect((await writingPilotPage(page(), "en", false, {})).status).toBe(404);
  expect(
    (await writingPilotPage(page("example.net"), "en", false, env)).status,
  ).toBe(404);
  expect((await writingPilotPage(page(), "en", true, env)).status).toBe(403);
  const response = await writingPilotPage(page(), "en", false, env);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(response.headers.get("content-security-policy")).toContain(
    "connect-src 'self'",
  );
  const html = await response.text();
  expect(html).toContain("/learning-core/writing-pilot.js");
  expect(html).not.toMatch(
    /https?:|<iframe|unsafe-inline|example-local-teacher|learner-profile/iu,
  );
});
test("pilot activation requires a deliberately isolated loopback preview", () => {
  expect(localPreview("en", env)).toBeTrue();
  for (const patch of [
    { VERCEL: "1" },
    { BLOB_READ_WRITE_TOKEN: "secret" },
    { PORT: "3210" },
    { HOSTNAME: "0.0.0.0" },
    { LANGUAGE_WRITING_TEACHER: "" },
    { LANGUAGE_WRITING_KEY: "short" },
  ])
    expect(localPreview("en", { ...env, ...patch })).toBeFalse();
  expect(localPreview("de", env)).toBeFalse();
  expect(pipeAddress(env.LANGUAGE_WRITING_KEY)).not.toContain(
    env.LANGUAGE_WRITING_KEY,
  );
});
test("no contact from a public origin, a different port, an oversized request or a learner claiming staff", async () => {
  const seen: unknown[] = [];
  const post = (req: Request) =>
    writingPilotResponse(req, "en", env, async (e) => {
      seen.push(e);
      return { status: 200, body: { available: true } };
    });
  for (const headers of [
    { origin: "https://outside.invalid" },
    { origin: "http://127.0.0.1:3210" },
    { host: "localhost:3202" },
    { "sec-fetch-site": "cross-site" },
    { "content-type": "text/plain" },
    { "x-forwarded-host": "outside.invalid" },
  ])
    expect(
      (await post(submit({ action: "availability" }, headers))).status,
    ).toBe(403);
  expect(
    (await post(submit({ action: "request", text: "x".repeat(15000) }))).status,
  ).toBe(413);
  for (const action of ["queue", "reveal", "decide"])
    expect(
      (
        await post(
          submit(
            { action, teacher: true },
            { cookie: "language-staff-session=forged" },
          ),
        )
      ).status,
    ).toBe(403);
  expect(seen).toHaveLength(0);
  const response = await post(submit({ action: "availability" }));
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(seen).toEqual([
    { language: "en", teacher: false, command: { action: "availability" } },
  ]);
  expect(
    (await writingPilotResponse(submit({ action: "availability" }), "en", {}))
      .status,
  ).toBe(404);
});
// A test-only, read-only teacher identity must use the normal signed HttpOnly
// cookie. It must not enable an owner, a setup path or a production fallback.
test("only the signed local teacher session can open the private review queue", async () => {
  const config = staffConfigFromEnvironment(env);
  expect(config.developerPassword).toBeUndefined();
  expect(config.setupSecret).toBeUndefined();
  const login = await staffSessionResponse(
    submit({ role: "teacher", password: env.LANGUAGE_WRITING_TEACHER }),
    config,
  );
  expect(login.status).toBe(200);
  expect(login.headers.get("set-cookie")).toContain("HttpOnly");
  const cookie = login.headers.get("set-cookie")!.split(";")[0]!;
  const response = await writingPilotResponse(
    submit({ action: "queue" }, { cookie }),
    "en",
    env,
    async (envelope) => {
      expect(envelope.teacher).toBeTrue();
      return { status: 200, body: { rows: [] } };
    },
  );
  expect(response.status).toBe(200);
  expect(
    (
      await writingPilotResponse(
        submit({ action: "queue" }, { cookie }),
        "de",
        { ...env, PORT: "3210" },
      )
    ).status,
  ).not.toBe(200);
  expect(
    (
      await writingPilotResponse(
        submit({ action: "queue" }, { cookie }),
        "en",
        { ...env, LANGUAGE_WRITING_KEY: "b".repeat(64) },
      )
    ).status,
  ).toBe(403);
  const down = await writingPilotResponse(
    submit({ action: "status" }),
    "en",
    env,
    async () => {
      throw Error("private path");
    },
  );
  expect(down.status).toBe(503);
  expect(await down.text()).not.toContain("private");
});
