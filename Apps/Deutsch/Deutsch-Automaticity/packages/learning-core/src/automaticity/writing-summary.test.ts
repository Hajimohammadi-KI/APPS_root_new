import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "../correction-feedback";
import { writingSummary } from "./writing-summary";

// A narrowly supported change is not a verdict on any remaining words.
// Mark the actual proposal by position, never every occurrence of a word.
for (const [language, response, fragments] of [
  [
    "en",
    "She have a new bicycle, but the brakes doesn't work.",
    ["has", "don't"],
  ],
  [
    "de",
    "Die Ergebnisse der Studie zeigt, dass die Methode zuverlässig sind.",
    ["zeigen", "ist"],
  ],
  ["en", "The lights doesn’t work, but the door does.", ["don’t"]],
] as const) {
  test(
    "Draft spans are positioned in the suggestion / " +
      language +
      " " +
      response,
    () => {
      for (const supportLanguage of ["fa", "en", "de"] as const) {
        const report = buildCorrectionFeedback({
          language,
          response,
          verdict: "not_assessed",
          supportLanguage,
          openWriting: true,
        });
        const summary = writingSummary(report);
        expect(summary?.kind).toBe("partial");
        expect(summary?.label).toMatch(/دیگر|other|Weitere/i);
        expect(summary?.parts.map((p) => p.text).join("")).toBe(
          report.correction,
        );
        expect(summary?.parts.filter((p) => p.note).map((p) => p.text)).toEqual(
          [...fragments],
        );
        expect(report.response).toBe(response);
        expect(report.verdict).toBe("not_assessed");
      }
    },
  );
}
// Abstaining and asking a question about meaning are different outcomes.
test("no confident change is neither an approval nor a score", () => {
  for (const [language, response] of [
    ["en", "I received some useful advice from my colleagues yesterday."],
    ["de", "Ich habe gestern mit meinen Freunden gesprochen."],
  ] as const) {
    const lesson = buildCorrectionFeedback({
      language,
      response,
      verdict: "not_assessed",
      openWriting: true,
    });
    expect(writingSummary(lesson)?.kind).toBe("unverified");
    expect(writingSummary(lesson)?.parts).toEqual([]);
    expect(writingSummary({ ...lesson, verdict: "needs_repair" })).toBeNull();
    expect(writingSummary({ ...lesson, verdict: "pass" })).toBeNull();
    expect(writingSummary({ ...lesson, source: "human" })).toBeNull();
  }
  const time = buildCorrectionFeedback({
    language: "en",
    response: "If the train had left on time, we would arrived before dark.",
    verdict: "not_assessed",
    openWriting: true,
  });
  expect(time.draftHint).toBeTruthy();
  expect(writingSummary(time)).toBeNull();
});
// Keep punctuation and spacing byte-for-byte, including case-only or moved
// words. A long draft can exceed the alignment limit and still be readable.
test("presentation cannot drop text or call a deletion an insertion", () => {
  const base = buildCorrectionFeedback({
    language: "en",
    response: "She has has a pen.",
    verdict: "not_assessed",
    openWriting: true,
  });
  for (const [original, proposal] of [
    ["She has has a pen.", "She has a pen."],
    ["He reads a book.", "He reads  a book!"],
    ["first second.", "second first."],
    ["A ".repeat(201), "B ".repeat(201)],
  ] as const) {
    const data = writingSummary({
      ...base,
      source: "bounded",
      response: original,
      correction: proposal,
    });
    expect(data?.parts.map((p) => p.text).join("")).toBe(proposal);
    expect(data?.parts.every((p) => !p.note || p.text.length > 0)).toBe(true);
  }
});
