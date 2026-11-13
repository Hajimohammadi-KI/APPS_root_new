import { expect, test } from "bun:test";
import {
  pronunciationPracticePlan,
  canKeepSpeechTake,
  canCompareSpeechTakes,
} from "./speech";

test("pronunciation coaching targets each level without inventing an acoustic diagnosis", () => {
  for (const language of ["en", "de"] as const) {
    const goals = new Set<string>();
    for (const level of ["A1", "A2", "B1", "B2", "C1", "C2"]) {
      const plan = pronunciationPracticePlan(language, level, "thin", language);
      goals.add(plan.goal);
      expect(plan.level).toBe(level);
      expect(plan.steps).toHaveLength(3);
      expect(plan.selfCheck.length).toBeGreaterThan(20);
      expect(plan.pronunciationScore).toBeNull();
      expect(plan.source).toBe("practice-guide");
      expect(plan.focus).toBe("thin");
    }
    expect(goals.size).toBe(6);
  }
});

test("known contrasts have concrete articulatory instructions in all support languages", () => {
  const english = pronunciationPracticePlan("en", "A1", "THIN, tin!", "en");
  expect(english.soundAdvice[0]?.words).toEqual(["thin", "tin"]);
  expect(english.soundAdvice[0]?.advice).toMatch(
    /tongue.*teeth|teeth.*tongue/i,
  );
  const german = pronunciationPracticePlan("de", "C2", "schön", "fa");
  expect(german.soundAdvice[0]?.words).toEqual(["schön", "schon"]);
  expect(german.soundAdvice[0]?.advice).toContain("لب");
  expect(german.selfCheck).toContain("معنی");
  expect(
    pronunciationPracticePlan("de", "B1", "bieten", "de").soundAdvice[0]
      ?.advice,
  ).toContain("Länge");
});

test("unknown words get a listening exercise rather than guessed IPA or a mismatch diagnosis", () => {
  const plan = pronunciationPracticePlan("en", "B2", "Xanthe", "fa");
  expect(plan.soundAdvice).toEqual([]);
  expect(plan.focus).toBe("Xanthe");
  expect(plan.pronunciationScore).toBeNull();
  expect(plan.steps.join(" ")).toContain("ضبط");
  const empty = pronunciationPracticePlan("de", "invalid", "  ", "en");
  expect(empty.level).toBe("A1");
  expect(empty.focus).toBe("");
  expect(empty.soundAdvice).toEqual([]);
  expect(
    pronunciationPracticePlan("en", "A1", "x".repeat(1000), "en").focus.length,
  ).toBeLessThanOrEqual(500);
});

test("all existing pronunciation practice contrasts have actionable coaching", () => {
  const words = {
    en: [
      "thin",
      "think",
      "wet",
      "west",
      "ship",
      "cat",
      "full",
      "fan",
      "light",
      "pat",
    ],
    de: [
      "schön",
      "fühlen",
      "drücken",
      "ich",
      "bieten",
      "leben",
      "füllen",
      "müssen",
    ],
  } as const;
  for (const language of ["en", "de"] as const) {
    for (const word of words[language]) {
      for (const support of ["en", "de", "fa"] as const) {
        const plan = pronunciationPracticePlan(language, "B2", word, support);
        expect(plan.soundAdvice[0]?.advice.length).toBeGreaterThan(30);
      }
    }
  }
});

test("only bounded audio can be held for explicit local comparison", () => {
  expect(canKeepSpeechTake(null)).toBe(false);
  expect(canKeepSpeechTake(new Blob([], { type: "audio/webm" }))).toBe(false);
  expect(canKeepSpeechTake(new Blob(["<html>"], { type: "text/html" }))).toBe(
    false,
  );
  expect(
    canKeepSpeechTake(
      new Blob(["x".repeat(12_000_001)], { type: "audio/wav" }),
    ),
  ).toBe(false);
  expect(
    canKeepSpeechTake(
      new Blob(["test recording"], { type: "audio/webm;codecs=opus" }),
    ),
  ).toBe(true);
});

test("a comparison needs a new recording and the exact same intended words and level", () => {
  const a = new Blob(["first"], { type: "audio/webm" });
  const b = new Blob(["second"], { type: "audio/webm" });
  const first = { blob: a, context: '["en","B2","thin",""]' };
  expect(
    canCompareSpeechTakes(first, { blob: b, context: first.context }, false),
  ).toBe(true);
  expect(
    canCompareSpeechTakes(first, { blob: a, context: first.context }, false),
  ).toBe(false);
  expect(
    canCompareSpeechTakes(
      first,
      { blob: b, context: '["en","C2","thin",""]' },
      false,
    ),
  ).toBe(false);
  expect(
    canCompareSpeechTakes(first, { blob: b, context: first.context }, true),
  ).toBe(false);
  expect(
    canCompareSpeechTakes(null, { blob: b, context: first.context }, false),
  ).toBe(false);
  expect(canCompareSpeechTakes(first, null, false)).toBe(false);
});
