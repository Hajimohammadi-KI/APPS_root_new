import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

// N01 bis N03: unabhängige synthetische Minimalpaare, keine Korpusdaten.
// Weder Original noch der unbewertete Status dürfen sich ändern.
const errors: [string, string][] = [
  ["He insisted to pay for dinner.", "He insisted on paying for dinner."],
  ["She insists to leave early.", "She insists on leaving early."],
  [
    "They insisted to cancel the trip.",
    "They insisted on cancelling the trip.",
  ],
  [
    "The guide insisted to check every ticket.",
    "The guide insisted on checking every ticket.",
  ],
  ["He insisted to be heard.", "He insisted on being heard."],
  ["He prevented me to leave.", "He prevented me from leaving."],
  [
    "They prevented the children to swim.",
    "They prevented the children from swimming.",
  ],
  [
    "The weather prevented us to reach the station.",
    "The weather prevented us from reaching the station.",
  ],
  ["All the students has finished.", "All the students have finished."],
  ["The two boxes is heavy.", "The two boxes are heavy."],
  ["All students has finished.", "All students have finished."],
  ["Both the children is hungry.", "Both the children are hungry."],
  ["Three boxes was empty.", "Three boxes were empty."],
  [
    "My two friends has already arrived.",
    "My two friends have already arrived.",
  ],
  [
    "The 12 students has submitted their reports.",
    "The 12 students have submitted their reports.",
  ],
];

const controls = [
  ...errors.map(([, expected]) => expected),
  "He insisted to me that it was true.",
  "He insisted in writing that the contract was valid.",
  "He insisted at the meeting that we vote.",
  "She insisted by phone that we leave.",
  "He insisted on pay.",
  "She insisted that I pay for dinner.",
  "He insisted on my taking the train.",
  "The house we insisted on to protect our savings was much cheaper.",
  "She prevented us leaving.",
  "They allowed me to leave.",
  "They enabled me to leave.",
  "She told me to leave.",
  "They prevented the accident.",
  "The student has finished.",
  "The box is heavy.",
  "All the news is good.",
  "Two years is enough.",
  "Two hundred dollars is a lot.",
  "All the furniture is heavy.",
  "The Two Boxes is a painting.",
  "Both of the students have finished.",
];

for (const supportLanguage of ["en", "de", "fa"] as const) {
  const review = (response: string) =>
    buildCorrectionFeedback({
      language: "en",
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage,
    });
  for (const [draft, expected] of errors) {
    test(supportLanguage + " N01-N03 repair: " + draft, () => {
      const report = review(draft);
      expect(report.correction).toBe(expected);
      expect(report.response).toBe(draft);
      expect(report.verdict).toBe("not_assessed");
      expect(report.points.length).toBeGreaterThan(0);
      expect(report.points.every((p) => p.explanation.length > 10)).toBe(true);
    });
  }
  for (const text of controls) {
    test(supportLanguage + " N01-N03 preserve: " + text, () => {
      const report = review(text);
      expect(report.correction).toBeNull();
      expect(report.response).toBe(text);
      expect(report.verdict).toBe("not_assessed");
      expect(report.points).toHaveLength(0);
    });
  }
}
