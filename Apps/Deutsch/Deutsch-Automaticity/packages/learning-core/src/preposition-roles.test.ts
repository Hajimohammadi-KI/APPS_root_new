import { test, expect } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
import { predictLocalEdits } from "./local-writing";
import { revisionIssues } from "./revision-patterns";
import { resolveWritingEdits } from "./writing-rules";
function review(language: "de" | "en", response: string) {
  return buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage: "fa",
  });
}
// A topic and a time can coexist. Neither the local predictor nor a second
// grammar rule should be able to override a protected adjunct.
for (const [language, statement, word, swap] of [
  ["de", "Ich interessiere mich an Wochenenden für Musik.", "an", "für"],
  ["de", "Er interessiert sich an freien Tagen für Geschichte.", "an", "für"],
  ["de", "Wir interessieren uns an Feiertagen für Sport.", "an", "für"],
  ["de", "Ich interessiere mich an der Uni für Statistik.", "an", "für"],
  [
    "de",
    "Sie interessiert sich an Montagen besonders für Technik.",
    "an",
    "für",
  ],
  [
    "de",
    "Ich interessiere mich an dieser Schule für das Angebot.",
    "an",
    "für",
  ],
  ["en", "I was afraid from dawn to dusk.", "from", "of"],
  ["en", "I was afraid from that point on.", "from", "of"],
  ["en", "I was afraid from the moment I saw the dog.", "from", "of"],
  ["en", "I was afraid from Monday until Friday.", "from", "of"],
  ["en", "I am proud from the bottom of my heart.", "from", "of"],
  ["en", "I was interested for a whole week.", "for", "in"],
  ["en", "I became interested on reading the report.", "on", "in"],
] as const) {
  test("R97 preserve the role of " + statement, () => {
    const start = statement.indexOf(" " + word + " ") + 1;
    expect(start).toBeGreaterThan(0);
    expect(review(language, statement).correction).toBeNull();
    expect(
      predictLocalEdits(statement, language, "fa")?.correction ?? null,
    ).toBeNull();
    expect(revisionIssues(statement, language, "fa")).toEqual([]);
    // Try the same bad substitution from two providers at different granularities.
    const proposal =
      statement.slice(0, start) + swap + statement.slice(start + word.length);
    const external = resolveWritingEdits(statement, [
      { start, end: start + word.length, replacement: swap },
      { start: 0, end: statement.length, replacement: proposal },
    ]);
    expect(external.groups[0]?.status).toBe("uncertain");
    expect(external.corrected).toBe(statement);
  });
}
for (const [language, statement, expected] of [
  ["de", "Ich interessiere mich an Musik.", "Ich interessiere mich für Musik."],
  [
    "de",
    "Er interessiert sich an moderne Kunst.",
    "Er interessiert sich für moderne Kunst.",
  ],
  ["en", "She is afraid from spiders.", "She is afraid of spiders."],
  ["en", "He was afraid from the dog.", "He was afraid of the dog."],
  ["en", "I am interested for the project.", "I am interested in the project."],
  [
    "de",
    "Ich interessiere mich an Wochenenden für Musik. Dann kann er sucht.",
    "Ich interessiere mich an Wochenenden für Musik. Dann kann er suchen.",
  ],
  [
    "en",
    "I was afraid from dawn to dusk. Then he can finds.",
    "I was afraid from dawn to dusk. Then he can find.",
  ],
] as const) {
  test("R97 keep independent corrections for " + statement, () => {
    const f = review(language, statement);
    expect(f.correction).toBe(expected);
    expect(f.verdict).toBe("not_assessed");
    expect(review(language, expected).correction).toBeNull();
  });
}

test("A provider cannot hide a change of time under a capitalization fix", () => {
  for (const [text, correction] of [
    [
      "ich interessiere mich an Wochenenden für Musik.",
      "Ich interessiere mich für Wochenenden für Musik.",
    ],
    ["i was afraid from dawn to dusk.", "I was afraid of dawn to dusk."],
  ] as const) {
    const check = (replacement: string) =>
      resolveWritingEdits(text, [{ start: 0, end: text.length, replacement }]);
    expect(check(correction).corrected).toBe(text);
    expect(check(correction).groups[0]?.status).toBe("uncertain");
    const capitalized = text[0]!.toUpperCase() + text.slice(1);
    expect(check(capitalized).corrected).toBe(capitalized);
  }
});
