import { expect, test } from "bun:test";
import {
  contentSecurityPolicy,
  securityHeaders,
  localWorkerContentSecurityPolicy,
} from "../../security-headers";

test("local transcription worker can compile its model but cannot connect to another origin", () => {
  const csp = localWorkerContentSecurityPolicy(true);
  expect(csp).toContain("'wasm-unsafe-eval'");
  expect(csp).toContain("connect-src 'self'");
  expect(csp).not.toContain("connect-src 'self' https:");
  expect(csp).not.toContain("'unsafe-eval'");
});

test("Die Produktionsrichtlinie blockiert Einbettung, Plugins und eval, lokale Dienste bleiben erreichbar", () => {
  const csp = contentSecurityPolicy(true);
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).not.toContain("unsafe-eval");
  expect(csp).toContain("connect-src 'self' https: http://127.0.0.1:*");
  expect(csp).toContain("media-src 'self' blob:");
  expect(contentSecurityPolicy(false)).toContain("'unsafe-eval'");
});

test("Jede Antwort trägt die Schutz-Header", () => {
  const keys = securityHeaders(true).map((header) => header.key);
  expect(keys).toEqual([
    "Content-Security-Policy",
    "X-Frame-Options",
    "X-Content-Type-Options",
    "Referrer-Policy",
    "Permissions-Policy",
  ]);
  const permissions = securityHeaders(true).find(
    (header) => header.key === "Permissions-Policy",
  );
  expect(permissions?.value).toContain("microphone=(self)");
});

test("only the two dedicated local worker routes opt in to same-origin WASM", async () => {
  const config = (await import("../../next.config")).default;
  const headers = await config.headers!();
  for (const source of [
    "/learning-core/local-pronunciation-worker.js",
    "/local-transcription/worker.js",
  ]) {
    const route = headers.find((entry) => entry.source === source);
    expect(
      route?.headers.find((item) => item.key === "Content-Security-Policy")
        ?.value,
    ).toBe(localWorkerContentSecurityPolicy());
  }
});
