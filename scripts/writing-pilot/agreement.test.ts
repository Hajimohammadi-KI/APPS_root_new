import { expect, test } from "bun:test";
import { decidePair } from "./guard";

// Stress agreement even in the worst case, where both models and the reviewing
// vote favour the very same unnecessary change. This is a gate test, not inference.
function allowed(language: "en" | "de", text: string, proposal: string) {
  const answer = { action: "edit", replacement: proposal };
  return decidePair(language, text, answer, answer, { decision: "accept" })
    .eligible;
}
test("even a unanimous vote cannot turn supported agreement into an error", () => {
  for (const [language, text, from, to] of [
    [
      "en",
      "I recommend that the report remain confidential.",
      "remain",
      "remains",
    ],
    ["en", "The committee are divided on this issue.", "are", "is"],
    [
      "en",
      "The data are incomplete, but the analysis is still sound.",
      "are",
      "is",
    ],
    [
      "en",
      "The price of the shares has doubled, but the dividends have fallen.",
      "has",
      "have",
    ],
    [
      "en",
      "The papers that the student was reading were written in 1999.",
      "was",
      "were",
    ],
    ["en", "Only two of the results were significant.", "were", "was"],
    [
      "en",
      "It is essential that the results remain confidential.",
      "remain",
      "remains",
    ],
    [
      "en",
      "The only member of the team who knows the answer is away.",
      "is away",
      "are away",
    ],
    [
      "en",
      "The quality of the reports and the consistency of the evidence are related.",
      "are",
      "is",
    ],
    [
      "de",
      "Die Daten, die das Institut gestern veröffentlicht hat, sind noch unvollständig.",
      "hat,",
      "haben,",
    ],
    [
      "de",
      "Die Ergebnisse der Untersuchung sind noch nicht bekannt.",
      "sind",
      "ist",
    ],
    [
      "de",
      "Die Frage, ob die Ergebnisse stimmen, bleibt offen.",
      "bleibt",
      "bleiben",
    ],
    [
      "de",
      "Die Frau, die gestern mit ihren Kindern kam, war müde.",
      "war",
      "waren",
    ],
    [
      "de",
      "Bei der Sitzung haben Sie die Ergebnisse vorgestellt.",
      "haben",
      "hat",
    ],
    ["de", "Ich denke, dass Sie in dieser Frage recht haben.", "haben", "hat"],
    [
      "de",
      "Die Ergebnisse der Studie hat die Vorsitzende persönlich geprüft.",
      "hat",
      "haben",
    ],
    ["de", "Die Ursache der Probleme sind die hohen Kosten.", "sind", "ist"],
  ] as const) {
    const target = text.replace(from, to);
    expect(target).not.toBe(text);
    expect(allowed(language, text, target), text).toBeFalse();
  }
});

// An independently supported inflection may reach a teacher. Returning false
// for every proposal, or testing the two strings in reverse, must fail.
test("only the supported direction can reach the teacher as a suggestion", () => {
  for (const [lang, text, from, to] of [
    [
      "en",
      "The results of the investigation was announced on Friday.",
      "was",
      "were",
    ],
    [
      "en",
      "The question of whether the figures are reliable remain open.",
      "remain",
      "remains",
    ],
    [
      "en",
      "The effect of the changes that were introduced last June are still unclear.",
      "are",
      "is",
    ],
    [
      "de",
      "Die Ergebnisse der Studie ist noch nicht veröffentlicht worden.",
      "ist",
      "sind",
    ],
    [
      "de",
      "Die Annahme, dass er die Berichte gelesen habe, bleiben unbewiesen.",
      "bleiben",
      "bleibt",
    ],
    ["de", "Die Folgen der Entscheidung war zunächst unklar.", "war", "waren"],
  ] as const) {
    const corrected = text.replace(" " + from + " ", " " + to + " ");
    expect(allowed(lang, text, corrected), text).toBeTrue();
    expect(allowed(lang, corrected, text), corrected).toBeFalse();
  }
});
