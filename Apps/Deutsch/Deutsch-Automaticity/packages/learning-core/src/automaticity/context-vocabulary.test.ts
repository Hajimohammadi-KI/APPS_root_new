import { expect, test } from "bun:test";
import {
  contextualWords,
  vocabularyEntry,
  vocabularyQuestion,
} from "./context-vocabulary";
import { receptiveOutcome } from "./receptive-practice";

test("a lesson word leads to a contextual meaning check and keeps incorrect meanings incorrect", () => {
  const entry = vocabularyEntry("corroborate", "en")!;
  expect(entry.collocation).toContain("corroborate");
  const q = vocabularyQuestion(
    entry,
    "c2-multisource",
    "/integrated-skills?unit=c2-multisource",
    "fa",
  );
  expect(q.id).toContain("vocabulary");
  expect(q.prompt).toContain(entry.collocation);
  expect(q.revision).toBe(`${entry.collocation}\n${entry.example}`);
  for (const option of q.options)
    expect(receptiveOutcome(q, option.id)).toBe(
      option.id === q.correctId ? "correct" : "try_again",
    );
});
test("unknown words never acquire invented meanings and source matching respects word boundaries", () => {
  expect(vocabularyEntry("madeupword", "en")).toBeNull();
  expect(
    contextualWords("The claim needs independent evidence.", "en").map(
      (e) => e.word,
    ),
  ).toContain("evidence");
  expect(contextualWords("reclaimed", "en").map((e) => e.word)).not.toContain(
    "claim",
  );
  expect(
    contextualWords("Die Bibliothek ist geöffnet.", "de").length,
  ).toBeGreaterThan(0);
});
test("authored vocabulary checks have one unique correct option in each support language", () => {
  for (const language of ["en", "de"] as const)
    for (const entry of contextualWords("", language, true)) {
      for (const support of ["fa", "en", "de"] as const) {
        const q = vocabularyQuestion(entry, "source", "/progress", support);
        expect(q.options).toHaveLength(3);
        expect(new Set(q.options.map((o) => o.label)).size).toBe(3);
        expect(q.options.filter((o) => o.id === q.correctId)).toHaveLength(1);
      }
    }
});

test("expanded contextual vocabulary preserves the option identity of earlier learner choices", () => {
  for (const language of ["en", "de"] as const)
    expect(contextualWords("", language, true).length).toBeGreaterThanOrEqual(
      30,
    );
  const english = vocabularyQuestion(
    vocabularyEntry("retention", "en")!,
    "legacy",
    "/progress",
    "en",
  );
  expect(english.options.map((option) => option.label)).toEqual([
    "free to be used or able to meet",
    "keeping something for a period of time",
    "a restriction on what a result can establish",
  ]);
  const german = vocabularyQuestion(
    vocabularyEntry("Aussage", "de")!,
    "legacy",
    "/progress",
    "de",
  );
  expect(german.options.map((option) => option.label)).toEqual([
    "ein vereinbarter Zeitpunkt für ein Treffen",
    "etwas, das jemand behauptet oder mitteilt",
    "eine zeitlich begrenzte Erprobung",
  ]);
});
