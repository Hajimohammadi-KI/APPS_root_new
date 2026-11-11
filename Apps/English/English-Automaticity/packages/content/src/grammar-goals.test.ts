import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { grammarUnits, getGrammarLessonGuide } from "./index";

test("every English library goal names the authored communicative action rather than reciting a topic", () => {
  for (const unit of grammarUnits) {
    const goal = Reflect.get(unit, "canDoGoal");
    expect(goal).toBe(`Lesson goal: ${getGrammarLessonGuide(unit).canDo}`);
    expect(goal).not.toBe(unit.transferTest);
  }
  const first = grammarUnits.find(
    (unit) => unit.title === "Verb be: am/is/are",
  )!;
  expect(Reflect.get(first, "canDoGoal")).toContain(
    "identify and describe people, places, feelings and situations",
  );
});

test("the English browser uses display-only goals without replacing historical transfer definitions", () => {
  const page = readFileSync(
    new URL(
      "../../../apps/web/public/replacements/en/grammar.html",
      import.meta.url,
    ),
    "utf8",
  );
  expect(page.includes('$("#canDoGoal").textContent = unit.canDoGoal')).toBe(
    true,
  );
  expect(page.includes('$("#canDoGoal").textContent = unit.transferTest')).toBe(
    false,
  );
  for (const unit of grammarUnits)
    expect(unit.transferTest.length).toBeGreaterThan(0);
});
