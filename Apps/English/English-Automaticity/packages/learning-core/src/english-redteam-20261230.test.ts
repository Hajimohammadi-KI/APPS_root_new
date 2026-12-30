import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

// Eigene Red-Team-Satzpaare. Jede Korrektur ist unverbindliches Feedback;
// Original und unbewerteter Status bleiben in allen Sprachvarianten erhalten.
const pairs: [string, string][] = [
  [
    "My neighbours enjoys gardening and I has a balcony.",
    "My neighbours enjoy gardening and I have a balcony.",
  ],
  ["Our neighbors enjoys swimming.", "Our neighbors enjoy swimming."],
  [
    "Most of my colleagues has lunch at noon.",
    "Most of my colleagues have lunch at noon.",
  ],
  ["Both of my friends has a car.", "Both of my friends have a car."],
  [
    "There were much people in the hall.",
    "There were many people in the hall.",
  ],
  [
    "I bought two furniture from the shop.",
    "I bought two pieces of furniture from the shop.",
  ],
  [
    "We purchased three equipment for the lab.",
    "We purchased three pieces of equipment for the lab.",
  ],
  ["When I arrived she has left.", "When I arrived, she had left."],
  [
    "When I arrived, she has already left.",
    "When I arrived, she had already left.",
  ],
  [
    "I don't know how long has he been living here.",
    "I don't know how long he has been living here.",
  ],
  [
    "I wonder how long will he be waiting.",
    "I wonder how long he will be waiting.",
  ],
  [
    "The person who live next door is friendly.",
    "The person who lives next door is friendly.",
  ],
  [
    "The people who lives next door are friendly.",
    "The people who live next door are friendly.",
  ],
  [
    "The books that he reads is interesting.",
    "The books that he reads are interesting.",
  ],
  ["If I will see him, I will tell him.", "If I see him, I will tell him."],
  ["She is as tall like her brother.", "She is as tall as her brother."],
  ["This is the most easiest question.", "This is the easiest question."],
];
const controls = [
  ...new Set(pairs.map(([, expected]) => expected)),
  "The student like me struggles with math.",
  "The student likes me.",
  "My sister like yours can handle it.",
  "My sister, like yours, can handle it.",
  "My father believes that my sister like the others can handle it.",
  "My father believes that my sister, like the others, can handle it.",
  "My sister likes yours.",
  "My mother likes to read and sometimes plays tennis.",
  "There was much water in the hall.",
  "There were much worse accidents in town.",
  "I bought two furniture items from the shop.",
  "I bought two furniture and carpet sets from the shop.",
  "I bought two luggage tags from the shop.",
  "When I arrived, she had left.",
  "When I arrived, she has left three messages since then.",
  "I wonder whether he will be coming.",
  "If you will come with me, I will help you.",
  "If you will get the door, I will put down the bags.",
  "I wonder if I will see him.",
  "He looks like me.",
  "This is the most interesting question.",
];

for (const supportLanguage of ["en", "de", "fa"] as const) {
  function review(response: string) {
    return buildCorrectionFeedback({
      language: "en",
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage,
    });
  }
  for (const [draft, expected] of pairs) {
    test(supportLanguage + " repair: " + draft, () => {
      const report = review(draft);
      expect(report.correction).toBe(expected);
      expect(report.response).toBe(draft);
      expect(report.verdict).toBe("not_assessed");
      expect(report.points.length).toBeGreaterThan(0);
      expect(report.points.every((p) => p.explanation.length > 10)).toBe(true);
    });
  }
  for (const control of controls) {
    test(supportLanguage + " preserve: " + control, () => {
      const report = review(control);
      expect(report.correction).toBeNull();
      expect(report.response).toBe(control);
      expect(report.verdict).toBe("not_assessed");
      expect(report.points).toHaveLength(0);
    });
  }
}
