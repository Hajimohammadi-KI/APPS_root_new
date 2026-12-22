import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const sheet = (name: string) =>
  readFileSync(
    resolve(import.meta.dir, "../shared/language-home", name),
    "utf8",
  );
const coach = sheet("adaptive-coach.css");
const daily = sheet("daily-coach.css");

test("W04 timing and focus labels provide full touch targets around small checkboxes", () => {
  for (const selector of [".ac-actions label", ".ac-foot label"]) {
    const rule = coach.split(selector)[1]?.split("}")[0];
    expect(rule).toContain("min-height: 44px");
  }
});

test("W04 manual minutes keep space for four digits and a touch-sized input", () => {
  const field = coach
    .split('.ac-minutes input[type="number"]')[1]
    ?.split("}")[0];
  expect(field).toContain("min-height: 44px");
  expect(field).toContain("font-size: max(16px, 1rem)");
  expect(field).toContain("flex-shrink: 0");
});

test("W04 short landscape screens can scroll beyond the connector list and history", () => {
  const lists = daily.split(".dc-history {").at(-1)?.split("}")[0];
  const connectors = daily.split('.dc-index[data-expanded="true"] {').slice(1);
  expect(lists).toContain("50svh");
  expect(connectors.length).toBeGreaterThan(0);
  for (const rule of connectors) {
    expect(rule.split("}")[0]).toContain("50svh");
    expect(rule.split("}")[0]).not.toContain("overscroll-behavior: contain");
  }
});
