import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

// Unabhängig formulierte Red-Team-Regressionen; freie Texte bleiben unbenotet.
const edits = [
  ["Ich helfe einem alte Mann.", "Ich helfe einem alten Mann."],
  ["Ich danke dem nette Verkäufer.", "Ich danke dem netten Verkäufer."],
  ["Ich helfe einer junge Frau.", "Ich helfe einer jungen Frau."],
  ["Ich danke dem freundliche Arzt.", "Ich danke dem freundlichen Arzt."],
  ["Er gibt der Kind ein Buch.", "Er gibt dem Kind ein Buch."],
  ["Sie schenkt das Mädchen ein Foto.", "Sie schenkt dem Mädchen ein Foto."],
  ["Ich habe den Mann gestern sehen.", "Ich habe den Mann gestern gesehen."],
  [
    "Ich habe heute den alten Mann sehen.",
    "Ich habe heute den alten Mann gesehen.",
  ],
  ["Ich habe das Buch sehen.", "Ich habe das Buch gesehen."],
] as const;

const controls = [
  "Ich helfe einem alten Mann.",
  "Ich danke dem netten Verkäufer.",
  "Ich helfe einer jungen Frau.",
  "Ich danke dem freundlichen Arzt.",
  "Ich helfe einem alte Menschen pflegen.",
  "Ich helfe einem alte Menschen zu pflegen.",
  "Er gibt dem Kind ein Buch.",
  "Sie schenkt dem Mädchen ein Foto.",
  "Er gibt den Kindern ein Buch.",
  "Sie schenkt den Mädchen ein Foto.",
  "Sie schenkt die Mädchen ein Foto.",
  "Sie schenkt der mädchen ein Foto.",
  "Ich habe den Mann gestern gesehen.",
  "Ich habe den Mann laufen sehen.",
  "Ich habe den Mann tanzen sehen.",
  "Ich habe die Kinder im Garten spielen sehen.",
  "Ich habe den Mann arbeiten sehen.",
  "Ich freue mich auf dem Fest über den Kuchen.",
  "Wir freuen uns auf dem Fest über die Musik.",
  "Ich freue mich auf der Reise über jeden Sonnentag.",
  "Ich freue mich auf dem Konzert über die Musik.",
  "Ich freue mich auf das Fest.",
  "Ich freue mich über den Kuchen.",
  "Wir freuen uns auf die Reise.",
  "Der Chef erklärt dem Mitarbeiter die neue Regel.",
  "Der Chef erklärt den Mitarbeitern die neue Regel.",
] as const;

for (const supportLanguage of ["de", "en", "fa"] as const) {
  function review(response: string) {
    return buildCorrectionFeedback({
      language: "de",
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage,
    });
  }
  for (const [response, corrected] of edits) {
    test(supportLanguage + " – " + response, () => {
      const result = review(response);
      expect(result.correction).toBe(corrected);
      expect(result.response).toBe(response);
      expect(result.verdict).toBe("not_assessed");
      expect(result.points.length).toBeGreaterThan(0);
    });
  }
  for (const response of controls) {
    test(supportLanguage + " – unverändert: " + response, () => {
      const result = review(response);
      expect(result.correction).toBeNull();
      expect(result.response).toBe(response);
      expect(result.verdict).toBe("not_assessed");
    });
  }
  for (const response of [
    "Der Chef erklärt den Mitarbeiter die neue Regel.",
    "Ich erkläre den Mitarbeiter die Regel.",
  ]) {
    test(supportLanguage + " – Numerus klären: " + response, () => {
      const result = review(response);
      expect(result.correction).toBeNull();
      expect(result.verdict).toBe("not_assessed");
      expect(result.usageNote?.kind).toBe("clarify");
      expect(result.usageNote?.example).toContain("dem Mitarbeiter");
      expect(result.usageNote?.example).toContain("den Mitarbeitern");
    });
  }
}
