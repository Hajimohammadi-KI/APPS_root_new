import { expect, test } from "bun:test";
import { coachBank } from "./coach-bank";

const german = coachBank.filter((task) => task.language === "de");
const normalize = (text: string) =>
  text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

// Each follow-up needs a new context for the same skill, including placement-only targets.
test("W32 German has two short, independent prompts in each of four checks per coach skill", async () => {
  const { personalDE } = await import("./personal-items-de");
  expect(new Set(Object.keys(personalDE))).toEqual(
    new Set(german.map((task) => task.skill)),
  );
  const frames = new Set<string>();
  const completions = new Set(
    german.flatMap((task) =>
      [
        task.answer,
        task.wrong,
        ...(task.variants ?? []),
        task.vocabulary.example,
      ].map(normalize),
    ),
  );
  for (const [skill, items] of Object.entries(personalDE)) {
    expect(items, skill).toHaveLength(8);
    for (const { frame, answers, cue } of items) {
      expect(frame.split("___"), frame).toHaveLength(2);
      expect(frame.length, frame).toBeLessThan(95);
      expect(frames.has(normalize(frame)), frame).toBe(false);
      frames.add(normalize(frame));
      expect(answers.length, frame).toBeGreaterThan(0);
      for (const answer of answers) {
        expect(answer.trim(), frame).toBe(answer);
        expect(normalize(answer), frame).not.toBe("");
        expect(answer.split(" ").length, frame).toBeLessThanOrEqual(6);
        // Avoid giving away the solution in the cue, even with other separators.
        expect(" " + normalize(cue ?? "") + " ", frame).not.toContain(
          " " + normalize(answer) + " ",
        );
        const full = normalize(frame.replace("___", answer));
        expect(completions.has(full), frame).toBe(false);
        completions.add(full);
      }
    }
  }
});

// Spot-check the actual construction, rather than merely counting the prompts.
test("W32 German requires verb position, inflection and nested clauses across all phases", async () => {
  const { personalDE } = await import("./personal-items-de");
  for (const item of personalDE.order) {
    for (const answer of item.answers)
      expect(answer, item.frame).toMatch(/^\p{L}+ (?:ich|wir|du)$/u);
  }
  for (const item of personalDE.nominal) {
    for (const answer of item.answers)
      expect(answer, item.frame).toMatch(/^mehrerer \p{L}+er$/u);
  }
  for (const item of personalDE.embedding) {
    for (const answer of item.answers)
      expect(answer, item.frame).toMatch(/^\p{L}+ (?:kann|muss|darf|soll)$/u);
  }
});

// Keep unambiguous standard alternatives when the prompt does not restrict register.
test("W32 German accepts the formal relative and established collocations", async () => {
  const { personalDE } = await import("./personal-items-de");
  expect(personalDE.relative[0].answers).toEqual(["den", "welchen"]);
  expect(personalDE.wording[0].answers).toEqual(["trifft", "fällt"]);
  expect(personalDE.wording[5].answers).toEqual(["ergreift", "trifft"]);
  // Different determiner endings prevent replaying a single memorized answer on all dates.
  const articles = personalDE.article.filter((_, n) => n % 2 === 0);
  expect(
    new Set(articles.map((item) => item.answers[0])).size,
  ).toBeGreaterThanOrEqual(3);
});
