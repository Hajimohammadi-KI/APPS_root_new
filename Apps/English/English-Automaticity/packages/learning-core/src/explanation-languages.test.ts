import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

// Whoever chooses German or English as the help language must not find the
// reason in the other one.
const reasons = (
  language: "en" | "de",
  response: string,
  supportLanguage: "fa" | "en" | "de",
) =>
  buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage,
  }).points.map((p) => p.explanation);
const persian = /\p{Script=Arabic}/u;
const german =
  /[äöüß]|(?:^|[\s„(])(?:der|die|das|den|dem|steht|hier|nach|mit|ist|und|wird|vor|im|nicht)(?=[\s,.“)])/iu;
const english =
  /(?:^|[\s(])(?:the|this|use|with|and|after|before|needs|takes|goes|write)(?=[\s,.)])/iu;

test("every reason comes in the chosen help language", () => {
  for (const [language, draft] of [
    ["en", "There are a book on the table."],
    ["en", "She can to come today."],
    ["en", "This books are new."],
    ["en", "He is taller then me."],
    ["en", "I am a English teacher."],
    ["en", "She enjoys to read."],
    ["en", "I am agree with you."],
    ["en", "I was born on monday."],
    ["de", "Heute wir haben Zeit."],
    ["de", "Ich glaube dass er kommt."],
    ["de", "Der Buch ist neu."],
    ["de", "Er gebst mir das Buch."],
    ["de", "Ich kaufe ein Tisch."],
    ["de", "Der Kurs beginnt im neun Uhr."],
    ["de", "Ich weiß, dass du bist krank."],
    ["de", "Wir sind sicher, aber ist sie müde."],
  ] as const) {
    const [fa, en, de] = (["fa", "en", "de"] as const).map((h) =>
      reasons(language, draft, h),
    ) as [string[], string[], string[]];
    if (!fa.length) continue;
    expect(en, draft).toHaveLength(fa.length);
    expect(de, draft).toHaveLength(fa.length);
    for (const text of fa) expect(text, draft).toMatch(persian);
    for (const text of en) {
      expect(text, draft).toMatch(english);
      expect(text, draft).not.toMatch(persian);
    }
    for (const text of de) {
      expect(text, draft).toMatch(german);
      expect(text, draft).not.toMatch(persian);
    }
  }
});

test("a missing comma is a matter of punctuation, not of grammar", () => {
  for (const [help, name] of [
    ["fa", "نشانه‌گذاری"],
    ["en", "Punctuation"],
    ["de", "Zeichensetzung"],
  ] as const) {
    const f = buildCorrectionFeedback({
      language: "en",
      response: "When we came home we were tired.",
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage: help,
    });
    expect(f.correction).toBe("When we came home, we were tired.");
    expect(f.points.map((p) => p.category)).toEqual([name]);
  }
  const advice = buildCorrectionFeedback({
    language: "en",
    response: "In my opinion it is the best way.",
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage: "en",
  });
  expect(advice.points.map((p) => p.kind)).toEqual(["style"]);
});
