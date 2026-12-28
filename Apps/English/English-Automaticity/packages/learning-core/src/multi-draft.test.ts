// Regression examples are original. Each pair combines independent grammar
// findings made by separate reviewers in the same ungraded writing turn.
import { expect, test } from "bun:test";
import {
  buildCorrectionFeedback as review,
  renderCorrectionFeedback,
} from "./correction-feedback";
import { compatibleTutorEdits } from "./writing-conflicts";

const check = (
  language: "en" | "de",
  response: string,
  supportLanguage: "en" | "de" | "fa" = "en",
) =>
  review({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage,
  });

// Never reuse the first repair for a different occurrence, collapse line
// breaks, or treat a corrected paragraph as a single sentence for recall.
for (const [language, source, goal] of [
  [
    "en",
    "The model detect the conflict. She are here.",
    "The model detects the conflict. She is here.",
  ],
  [
    "en",
    "Can you explains the algorithm? My supervisor check the results.",
    "Can you explain the algorithm? My supervisor checks the results.",
  ],
  [
    "en",
    "My supervisor check the results.\r\nI cannot explains the algorithm.",
    "My supervisor checks the results.\r\nI cannot explain the algorithm.",
  ],
  [
    "en",
    "She explain the algorithm. We didn't knew the answer.",
    "She explains the algorithm. We didn't know the answer.",
  ],
  [
    "de",
    "Morgen ich kann die Ergebnisse präsentieren. Mein Betreuer prüfen die Ergebnisse.",
    "Morgen kann ich die Ergebnisse präsentieren. Mein Betreuer prüft die Ergebnisse.",
  ],
  [
    "de",
    "Ich erkläre der Algorithmus. Ich kann die Methode beschreibe.",
    "Ich erkläre den Algorithmus. Ich kann die Methode beschreiben.",
  ],
  [
    "de",
    "Mein Betreuer prüfen die Ergebnisse. Ich fahre mit mein Bruder nach Wien.",
    "Mein Betreuer prüft die Ergebnisse. Ich fahre mit meinem Bruder nach Wien.",
  ],
  [
    "en",
    "Can you sends me the results? Can you sends me the results?",
    "Can you send me the results? Can you send me the results?",
  ],
  [
    "de",
    "Ich muss die Graphen prüfe.\nIch muss den Wissensgraph erklären.",
    "Ich muss die Graphen prüfen.\nIch muss den Wissensgraphen erklären.",
  ],
  [
    "en",
    "I am looking forward to meet them. I cannot explains the algorithm. My supervisor check the results.",
    "I am looking forward to meeting them. I cannot explain the algorithm. My supervisor checks the results.",
  ],
] as const) {
  test("independent complete sentences / " + source, () => {
    for (const key of ["en", "de", "fa"] as const) {
      const f = check(language, source, key);
      expect(f.response).toBe(source);
      expect(f.verdict).toBe("not_assessed");
      expect(f.correction).toBe(goal);
      expect(f.points.length).toBeGreaterThanOrEqual(
        source.split(/(?<=[.!?])\s+/u).length,
      );
      expect(
        f.points.every(
          (p) =>
            p.explanation &&
            source.includes(p.original) &&
            goal.includes(p.corrected),
        ),
      ).toBe(true);
      expect(f.graphRelations).toBeUndefined();
      expect(renderCorrectionFeedback(f)).toContain("not_assessed");
      expect(check(language, goal, key).correction).toBeNull();
    }
    expect(compatibleTutorEdits(source, undefined, [], language, true)).toBe(
      false,
    );
  });
}

// A quotation or an unanalyzed fragment must never be treated as a second
// verified clause merely because the first clause can be parsed.
for (const [language, source] of [
  ["en", "She explain the algorithm. “He are here.”"],
  ["en", "The model detect the conflict. Dr. Green arrived."],
  ["en", "The model detect the conflict. The report in London."],
  ["de", "Ich erkläre der Algorithmus. „Ich prüfe das Modell.“"],
  ["de", "Mein Betreuer prüfen die Ergebnisse. Der Text von heute."],
  ["en", "My supervisor check the results. https://campus.test/"],
] as const)
  test("no invented rewrite / " + source, () =>
    expect(check(language, source).correction).toBeNull(),
  );

// Preserve independently parsed, unchanged middle or boundary sentences.
// An unknown fragment in the middle must still block a combined draft.
for (const [language, source, goal] of [
  [
    "en",
    "My supervisor check the results.  The model detects the conflict.\nWe didn't knew the answer.",
    "My supervisor checks the results.  The model detects the conflict.\nWe didn't know the answer.",
  ],
  [
    "de",
    "Ich erkläre der Algorithmus.\r\nMein Betreuer prüft die Ergebnisse. Ich fahre mit mein Bruder nach Wien.",
    "Ich erkläre den Algorithmus.\r\nMein Betreuer prüft die Ergebnisse. Ich fahre mit meinem Bruder nach Wien.",
  ],
  [
    "en",
    "I can explain the method. Can you explains the algorithm? My supervisor check the results.",
    "I can explain the method. Can you explain the algorithm? My supervisor checks the results.",
  ],
  [
    "de",
    "Morgen ich kann die Ergebnisse präsentieren. Mein Betreuer prüfen die Ergebnisse. Wir prüfen die Ergebnisse.",
    "Morgen kann ich die Ergebnisse präsentieren. Mein Betreuer prüft die Ergebnisse. Wir prüfen die Ergebnisse.",
  ],
] as const)
  test("unchanged sentence within a revision / " + source, () => {
    for (const support of ["fa", "en", "de"] as const) {
      const f = check(language, source, support);
      expect(f.correction).toBe(goal);
      expect(f.points.length).toBeGreaterThanOrEqual(2);
      expect(f.response).toBe(source);
      expect(f.verdict).toBe("not_assessed");
      expect(f.graphRelations).toBeUndefined();
      expect(check(language, goal, support).correction).toBeNull();
    }
  });

// A local parse does not validate the rest of a draft or certify correctness.
for (const [language, source] of [
  [
    "en",
    "My supervisor check the results. The report in London. We didn't knew the answer.",
  ],
  [
    "de",
    "Ich erkläre der Algorithmus. Der Text von heute. Ich fahre mit mein Bruder nach Wien.",
  ],
  ["en", "I can explain the method. The model detects the conflict."],
  ["de", "Mein Betreuer prüft die Ergebnisse. Wir prüfen die Ergebnisse."],
] as const)
  test("no speculative combination / " + source, () => {
    const f = check(language, source);
    expect(f.correction).toBeNull();
    expect(f.verdict).toBe("not_assessed");
  });
