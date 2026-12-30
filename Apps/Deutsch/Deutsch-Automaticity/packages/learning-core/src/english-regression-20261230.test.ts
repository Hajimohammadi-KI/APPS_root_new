import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

// Eigene Satzpaare, nicht aus einem Korpus. Fehlerkorrektur im offenen
// Text darf niemals eine Bewertung oder eine Änderung des Originals sein.
const cases: [string, string][] = [
  [
    "Yesterday they welcame the visitors.",
    "Yesterday they welcomed the visitors.",
  ],
  ["Last week we welcame the guests.", "Last week we welcomed the guests."],
  [
    "They welcame our neighbours yesterday.",
    "They welcomed our neighbours yesterday.",
  ],
  [
    "My aunt like dogs and she have three.",
    "My aunt likes dogs and she has three.",
  ],
  [
    "My cousin enjoy music and he have a guitar.",
    "My cousin enjoys music and he has a guitar.",
  ],
  [
    "My sister walk to school and she have a bike.",
    "My sister walks to school and she has a bike.",
  ],
  ["I was child when my uncle die.", "I was a child when my uncle died."],
  [
    "I was a teenager when my parents move to London.",
    "I was a teenager when my parents moved to London.",
  ],
  [
    "We were young when our teacher retire.",
    "We were young when our teacher retired.",
  ],
];
const controls = [
  ...cases.map(([, expected]) => expected),
  "Tomorrow we welcome the guests.",
  "We always welcome new visitors.",
  "I remember the welcome yesterday.",
  "My parents and I have two dogs.",
  "My teacher knows my brother and I have a dog.",
  "My aunt likes dogs and they like her.",
  "My brother likes me and I like him.",
  "I was a child when my uncle died.",
  "I was young when I moved to Paris.",
  "My sister was a child when I was born.",
  "I am young when I play with the children.",
];
for (const supportLanguage of ["en", "de", "fa"] as const) {
  const review = (response: string) =>
    buildCorrectionFeedback({
      language: "en",
      response,
      openWriting: true,
      supportLanguage,
      verdict: "not_assessed",
    });
  for (const [draft, expected] of cases) {
    test(`${supportLanguage}: repair ${draft}`, () => {
      const report = review(draft);
      expect(report.correction).toBe(expected);
      expect(report.verdict).toBe("not_assessed");
      expect(report.response).toBe(draft);
      expect(report.points.length).toBeGreaterThan(0);
    });
  }
  for (const correct of controls) {
    test(`${supportLanguage}: preserve ${correct}`, () => {
      const report = review(correct);
      expect(report.correction).toBeNull();
      expect(report.verdict).toBe("not_assessed");
      expect(report.response).toBe(correct);
      expect(report.points).toHaveLength(0);
    });
  }
}
