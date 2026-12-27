import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

// Check the complete, ungraded proposal shown in open practice. Each pair
// includes material that must survive a correction in a different clause.
const examples = [
  [
    "en",
    "She have a new bicycle, but the brakes doesn't work.",
    "She has a new bicycle, but the brakes don't work.",
  ],
  [
    "en",
    "The lights doesn’t work, but the door does.",
    "The lights don’t work, but the door does.",
  ],
  [
    "en",
    "The results does not support our hypothesis.",
    "The results do not support our hypothesis.",
  ],
  [
    "en",
    "Our findings does not explain the earlier figures.",
    "Our findings do not explain the earlier figures.",
  ],
  [
    "en",
    "The report don't mention the costs.",
    "The report doesn't mention the costs.",
  ],
  [
    "en",
    "I am agree with the manager, but I cannot to explain the delay.",
    "I agree with the manager, but I cannot explain the delay.",
  ],
  [
    "en",
    "We could not to predict the exact effect.",
    "We could not predict the exact effect.",
  ],
  [
    "en",
    "This finding cannot to explain the difference.",
    "This finding cannot explain the difference.",
  ],
  [
    "de",
    "Der Bericht, den die Mitglieder geschrieben haben, zeigen viele Probleme.",
    "Der Bericht, den die Mitglieder geschrieben haben, zeigt viele Probleme.",
  ],
  [
    "de",
    "Der Antrag, den die Behörde abgelehnt hat, enthalten mehrere Fehler.",
    "Der Antrag, den die Behörde abgelehnt hat, enthält mehrere Fehler.",
  ],
  [
    "de",
    "Die Ergebnisse der Studie zeigt, dass die Methode zuverlässig sind.",
    "Die Ergebnisse der Studie zeigen, dass die Methode zuverlässig ist.",
  ],
  [
    "de",
    "Es ist unklar, ob das Ergebnis noch gültig sind.",
    "Es ist unklar, ob das Ergebnis noch gültig ist.",
  ],
  [
    "de",
    "Wir sehen, dass die Folgen noch unklar ist.",
    "Wir sehen, dass die Folgen noch unklar sind.",
  ],
  [
    "de",
    "Sie betont, dass die Ergebnisse nicht zuverlässig ist.",
    "Sie betont, dass die Ergebnisse nicht zuverlässig sind.",
  ],
  [
    "de",
    "Der Bericht zeigt, dass die Annahme falsch waren.",
    "Der Bericht zeigt, dass die Annahme falsch war.",
  ],
  [
    "de",
    "Wir fragten, ob die Ergebnisse tatsächlich richtig war.",
    "Wir fragten, ob die Ergebnisse tatsächlich richtig waren.",
  ],
] as const;
for (const [language, response, expected] of examples) {
  test("Complete clause evidence / " + response, () => {
    for (const supportLanguage of ["fa", language] as const) {
      const report = buildCorrectionFeedback({
        language,
        supportLanguage,
        response,
        verdict: "not_assessed",
        openWriting: true,
      });
      expect(report.response).toBe(response);
      expect(report.verdict).toBe("not_assessed");
      expect(report.correction).toBe(expected);
      expect(report.source).toBe("bounded");
      expect(report.points.length).toBeGreaterThan(0);
    }
  });
  // Rechecking a proposed revision must leave it untouched.
  test("Do not change the revised text / " + expected, () => {
    const report = buildCorrectionFeedback({
      language,
      response: expected,
      verdict: "not_assessed",
      openWriting: true,
    });
    expect(report.correction).toBeNull();
    expect(report.verdict).toBe("not_assessed");
  });
}
// Ambiguous roles, reported speech and marked contrasts deliberately do not
// license a rewrite. In particular, keep the negation on its intended verb.
for (const [language, response] of [
  ["en", "The brakes work, but the engine doesn't."],
  ["en", "No one who checked the results does so today."],
  ["en", "The report and the proposal don't mention the figures."],
  ["en", "The latest news doesn't explain the change."],
  ["en", "She wonders whether the lights work."],
  ["en", "I cannot, to be honest, predict the outcome."],
  ["en", "We decided not to explain the findings."],
  ["en", "The sentence reads “The brakes doesn't work.”"],
  ["en", "They can choose not to work on Sundays."],
  ["en", "The results of the survey don't support our claim."],
  ["de", "Der Bericht, den sie prüfen, und der Antrag zeigen viele Probleme."],
  ["de", "Die Ergebnisse zeigt der Bericht erst später."],
  [
    "de",
    "Die Probleme, die der Ausschuss untersucht hat, zeigt der Bericht deutlich.",
  ],
  ["de", "Es ist unklar, ob die Ursache die hohen Kosten sind."],
  ["de", "Er betonte, dass die Ergebnisse unklar seien."],
  ["de", "Sie sagte, dass die Annahme richtig wäre."],
  ["de", "Wir wissen, dass die Methode und das Ergebnis wichtig sind."],
  ["de", "Die Studie zeigt, dass die Ergebnisse zuverlässig sein können."],
  ["de", "Es steht dort „Die Ergebnisse sind falsch.“"],
  ["de", "Der Bericht enthält viele Fehler, die wir erklären können."],
] as const) {
  test("Preserve scope and meaning / " + response, () => {
    const result = buildCorrectionFeedback({
      language,
      response,
      verdict: "not_assessed",
      openWriting: true,
    });
    expect(result.correction).toBeNull();
    expect(result.verdict).toBe("not_assessed");
  });
}
// Advice must never become an answer key in a closed item.
test("the open draft checks never supply an accepted answer", () => {
  for (const [language, response] of examples) {
    const report = buildCorrectionFeedback({
      language,
      response,
      verdict: "not_assessed",
      openWriting: false,
    });
    expect(report.correction).toBeNull();
    expect(report.verdict).toBe("not_assessed");
  }
});
