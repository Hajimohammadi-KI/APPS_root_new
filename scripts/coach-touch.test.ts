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

// The question and response must remain reachable above the timer on narrow screens.
test("W04 mobile focus has a reversible preference and a reachable exercise", () => {
  const ui = sheet("adaptive-coach.tsx");
  expect(ui.includes("data-focus-toggle")).toBe(true);
  expect(ui.includes("matchMedia")).toBe(true);
  expect(ui.includes("coachSentence(response.text)")).toBe(true);
  expect(
    coach
      .replace(/\s+/gu, " ")
      .includes('.ac-panel[data-quiet="true"] .session-head'),
  ).toBe(true);
});

// Compact mode must not remove settings or the legacy plans on a learner's phone.
test("W04 mobile focus keeps settings and other plans available", () => {
  expect(coach.includes(".ac-panel ~ *")).toBe(false);
  expect(coach.includes(".dc-heading button")).toBe(false);
});

// A bounded suggestion can equal the bank answer, so both comparison panels must disappear during recall.
test("W04 private recall hides the answer and original conversation text", () => {
  expect(coach.includes(":has([data-writing-recall])")).toBe(true);
  expect(coach.includes("[data-free-review]")).toBe(true);
});
