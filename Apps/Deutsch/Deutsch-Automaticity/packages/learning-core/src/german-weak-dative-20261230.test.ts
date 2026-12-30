import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
// Reproduzierbare G01-Entwicklungsfälle: kein unabhängiges Lernerkorpus.
const nouns = [
  ["Kollege", "Kollegen"],
  ["Student", "Studenten"],
  ["Kunde", "Kunden"],
  ["Patient", "Patienten"],
  ["Junge", "Jungen"],
  ["Experte", "Experten"],
  ["Zeuge", "Zeugen"],
] as const;
for (const supportLanguage of ["de", "en", "fa"] as const) {
  for (const [noun, declined] of nouns) {
    for (const [before, after] of [
      ["Ich helfe", ""],
      ["Ich habe", " geholfen"],
      ["Wir haben gestern", " geholfen"],
    ] as const) {
      for (const [article, fixed] of [
        ["der", "dem"],
        ["dem", "dem"],
        ["ein", "einem"],
        ["einen", "einem"],
        ["meinen", "meinem"],
      ] as const) {
        const response = before + " " + article + " " + noun + after + ".";
        test(supportLanguage + " " + response, () => {
          const r = buildCorrectionFeedback({
            language: "de",
            response,
            openWriting: true,
            verdict: "not_assessed",
            supportLanguage,
          });
          expect(r.correction).toBe(
            before + " " + fixed + " " + declined + after + ".",
          );
          expect(r.verdict).toBe("not_assessed");
          expect(r.response).toBe(response);
        });
      }
      for (const article of ["den", "dem"]) {
        const response = before + " " + article + " " + declined + after + ".";
        test("correct unchanged " + supportLanguage + " " + response, () => {
          const r = buildCorrectionFeedback({
            language: "de",
            response,
            openWriting: true,
            verdict: "not_assessed",
            supportLanguage,
          });
          expect(r.correction).toBeNull();
          expect(r.verdict).toBe("not_assessed");
          expect(r.draftHint).toBeUndefined();
        });
      }
      const response = before + " den " + noun + after + ".";
      test("unresolved number " + supportLanguage + " " + response, () => {
        const r = buildCorrectionFeedback({
          language: "de",
          response,
          openWriting: true,
          verdict: "not_assessed",
          supportLanguage,
        });
        expect(r.correction).toBeNull();
        expect(r.verdict).toBe("not_assessed");
        expect(r.draftHint).toContain("dem " + declined);
        expect(r.draftHint).toContain("den " + declined);
      });
    }
  }
  for (const response of [
    "Ich teste weiter, weil ich den Fehler gefunden habe.",
    "Ich teste weiter, denn ich habe den Fehler gefunden.",
    "Es besteht die Möglichkeit, dass der Test heute fehlschlägt.",
    "Die Lehrerin hat den Schüler mit dem Fernglas gesehen.",
    "Der Kollege hat mir geholfen.",
    "Den Kollegen habe ich geholfen.",
    "Sie hilft dem Studenten und den Kollegen.",
    "Wir haben der Kollegin geholfen.",
    "Ich habe mit dem Kollegen gesprochen.",
    "Ich habe den Kollegen gesehen.",
  ]) {
    test("structural control " + supportLanguage + " " + response, () => {
      const r = buildCorrectionFeedback({
        language: "de",
        response,
        openWriting: true,
        verdict: "not_assessed",
        supportLanguage,
      });
      expect(r.correction).toBeNull();
      expect(r.verdict).toBe("not_assessed");
    });
  }
}
