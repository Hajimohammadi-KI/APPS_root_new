import { beforeEach, expect, test } from "bun:test";
import { clientKey, rateLimit, resetRateLimits } from "./rate-limit";

const rule = { scope: "test", limit: 3, windowMs: 60_000 };
const from = (ip: string) =>
  new Request("http://127.0.0.1:3210/api/ai", {
    headers: { "x-forwarded-for": ip },
  });

beforeEach(() => resetRateLimits());

test("erlaubt Anfragen bis zum Limit und antwortet danach mit 429", () => {
  const now = 1_000_000;
  expect(rateLimit(from("1.1.1.1"), rule, now)).toBeNull();
  expect(rateLimit(from("1.1.1.1"), rule, now + 1)).toBeNull();
  expect(rateLimit(from("1.1.1.1"), rule, now + 2)).toBeNull();
  const blocked = rateLimit(from("1.1.1.1"), rule, now + 3);
  expect(blocked?.status).toBe(429);
  expect(Number(blocked?.headers.get("Retry-After"))).toBeGreaterThan(0);
});

test("zählt Clients und Bereiche getrennt und setzt nach dem Fenster zurück", () => {
  const now = 1_000_000;
  for (let i = 0; i < 3; i += 1) rateLimit(from("1.1.1.1"), rule, now);
  expect(rateLimit(from("2.2.2.2"), rule, now)).toBeNull();
  expect(
    rateLimit(from("1.1.1.1"), { ...rule, scope: "other" }, now),
  ).toBeNull();
  expect(rateLimit(from("1.1.1.1"), rule, now)?.status).toBe(429);
  expect(rateLimit(from("1.1.1.1"), rule, now + rule.windowMs)).toBeNull();
});

test("leitet den Client-Schlüssel aus der ersten weitergeleiteten Adresse ab", () => {
  expect(clientKey(from(" 9.9.9.9 , 10.0.0.1"))).toBe("9.9.9.9");
  expect(
    clientKey(
      new Request("http://127.0.0.1/", { headers: { "x-real-ip": "8.8.8.8" } }),
    ),
  ).toBe("8.8.8.8");
  expect(clientKey(new Request("http://127.0.0.1/"))).toBe("local");
});

test("new client keys cannot exceed capacity or evict live counters", () => {
  const now = 1_000_000;
  const once = { ...rule, limit: 1 };
  const makeKey = (i: number) => "synthetic-client-" + i;
  for (let i = 0; i < 10_000; i++) {
    if (rateLimit(from(makeKey(i)), once, now) !== null)
      throw Error("capacity refused a valid key");
  }
  const rejected = rateLimit(from(makeKey(10_000)), once, now + 1);
  expect(rejected?.status).toBe(429);
  expect(Number(rejected?.headers.get("Retry-After"))).toBeGreaterThan(0);
  expect(rateLimit(from(makeKey(0)), once, now + 2)?.status).toBe(429);
  expect(
    rateLimit(from(makeKey(10_000)), once, now + rule.windowMs),
  ).toBeNull();
});
