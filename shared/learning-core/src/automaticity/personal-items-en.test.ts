import { expect, test } from "bun:test";
import { coachBank } from "./coach-bank";
import { personalEN } from "./personal-items-en";

const english = coachBank.filter((task) => task.language === "en");
const normalized = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, " ")
    .trim();

// A placement-specific lesson must have the same four opportunities as a core lesson.
test("W32 English supplies two held-out completions per phase for every coached skill", () => {
  const skills = [...new Set(english.map((task) => task.skill))].sort();
  expect(Object.keys(personalEN).sort()).toEqual(skills);
  const prompts = new Set<string>();
  for (const [skill, items] of Object.entries(personalEN)) {
    expect(items, skill).toHaveLength(8);
    for (const item of items) {
      expect(item.frame.split("___"), skill).toHaveLength(2);
      expect(item.frame, skill).not.toContain("____");
      expect(item.frame.length, skill).toBeLessThanOrEqual(110);
      expect(prompts.has(normalized(item.frame)), item.frame).toBe(false);
      prompts.add(normalized(item.frame));
      expect(item.answers.length, item.frame).toBeGreaterThan(0);
      if (item.cue !== undefined)
        expect(item.cue.trim(), item.frame).not.toBe("");
    }
  }
});

// An answer shown in a lesson or copied verbatim from the cue is not fresh retrieval.
test("W32 English keeps complete solutions distinct from lesson text and hints", () => {
  const used = new Set(
    english
      .flatMap((task) => [
        task.answer,
        task.wrong,
        ...(task.variants ?? []),
        task.vocabulary.example,
      ])
      .map(normalized),
  );
  for (const items of Object.values(personalEN)) {
    for (const { frame, answers, cue } of items) {
      for (const answer of answers) {
        expect(answer, frame).toMatch(/^[a-zA-Z]+(?:['’ -][a-zA-Z]+)*$/u);
        expect(answer.split(" ").length, frame).toBeLessThanOrEqual(7);
        const solution = normalized(frame.replace("___", answer));
        expect(used.has(solution), solution).toBe(false);
        used.add(solution);
        // Even punctuation between words must not conceal a complete answer in the cue.
        const phrase = " " + normalized(answer) + " ";
        const cueWords = " " + normalized(cue ?? "") + " ";
        expect(cueWords, frame).not.toContain(phrase);
      }
    }
  }
});

// Check which grammatical structure earns credit, even in the final transfer pair.
test("W32 English preserves inversion, preposition and tense requirements in every pair", () => {
  for (const [skill, pattern] of [
    ["negative", /^(?:has|have) (?:I|she|he|we|they) \w+$/u],
    ["counterfactual", /^Had (?:I|she|he|we|they) \w+$/u],
    ["connector", /^(?:can|did) (?:I|you|we|the team) \w+$/u],
    ["reported", /^(?:I|she|he|we|they) had \w+$/u],
    ["partitive", /^\w+ of which$/u],
    ["separable", /^\w+ (?:it|them) \w+$/u],
    ["embedding", /^(?:will|would) \w+$/u],
  ] as const) {
    for (const item of personalEN[skill]!)
      for (const answer of item.answers)
        expect(answer, item.frame).toMatch(pattern);
  }
  for (let offset = 0; offset < 8; offset += 2) {
    const choices = personalEN
      .quantity!.slice(offset, offset + 2)
      .map((item) => item.answers[0]!.split(" ")[0]);
    expect(choices.sort()).toEqual(["many", "much"]);
  }
});
