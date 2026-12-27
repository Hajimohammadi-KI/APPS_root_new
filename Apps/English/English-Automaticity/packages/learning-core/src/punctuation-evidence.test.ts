// A blank or a stale verb in a comma row is confusing, especially with
// a Persian guide. Every learner-facing example must quote real words.
import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

for (const [language, response] of [
  [
    "de",
    "Inwieweit die Maßnahmen tatsächlich wirksam ist lässt sich derzeit kaum beurteilen.",
  ],
  ["de", "Die Bedingungen unter denen wir arbeiten müssen ist schwierig."],
  [
    "de",
    "Hätte man rechtzeitig gehandelt hätte sich die Probleme lösen lassen.",
  ],
  ["de", "Die Frage ob die Maßnahmen wirksam sind bleiben offen."],
  [
    "de",
    "Die Annahme auf der sich das Modell stützt lässt sich durch die Daten nicht bestätigen.",
  ],
  ["de", "Die Kinder die in der Stadt lebt haben weniger Platz zum Spielen."],
  [
    "de",
    "Die Mittel die dem Projekt zur Verfügung steht reichen für eine umfassende Prüfung nicht aus.",
  ],
  [
    "de",
    "Die Tatsache das immer mehr Menschen im Ausland studieren zeigen wie wichtig Fremdsprachen sind.",
  ],
  ["de", "Ich möchte wissen wann beginnt der Kurs und wie viel kostet er."],
  ["de", "Ich denke dass es wichtig ist jeden Tag ein bisschen zu üben."],
  ["de", "Die Studien zeigt dass die Methode funktioniert."],
  ["de", "Der Sprecher erklärte er habe den Zug verpasst."],
  ["en", "When I arrived to the station the train had already left."],
  ["en", "If I would have more time I would spent it with my family."],
  [
    "en",
    "Although I agree with the author I do not think that his arguments is convincing.",
  ],
] as const)
  test("readable comma evidence / " + response, () => {
    for (const supportLanguage of ["fa", "en", "de"] as const) {
      const r = buildCorrectionFeedback({
        language,
        response,
        openWriting: true,
        verdict: "not_assessed",
        supportLanguage,
      });
      expect(r.correction).toContain(",");
      const punctuation = r.points.filter(
        (p) => p.corrected.includes(",") && !p.original.includes(","),
      );
      expect(punctuation.length).toBeGreaterThan(0);
      for (const p of punctuation) {
        expect(p.original).toMatch(/\p{L}/u);
        expect(p.corrected).toMatch(/\p{L}/u);
        expect(response).toContain(p.original);
        expect(r.correction).toContain(p.corrected);
        expect(p.explanation.trim()).toBeTruthy();
      }
    }
  });

// Amtliches Regelwerk §73 E4 and 2.5.6 allow a compound predicate
// reading. A comma in the other reading must be preserved too.
for (const response of [
  "Sie versucht die richtige Lösung zu finden.",
  "Sie versucht, die richtige Lösung zu finden.",
  "Wir versuchen die Tür zu öffnen.",
  "Er hat versucht die Kinder zu überzeugen.",
  "Der Schüler versucht sich besser zu konzentrieren.",
  "Sie verspricht sich mehr Zeit zu nehmen.",
  "Der Chef hat versprochen uns morgen zu helfen.",
  "Der Chef hat versprochen, uns morgen zu helfen.",
  "Man hat ihm erlaubt sich hier anzumelden.",
] as const)
  test("no forced German reading / " + response, () => {
    const f = buildCorrectionFeedback({
      language: "de",
      response,
      verdict: "not_assessed",
      openWriting: true,
      supportLanguage: "fa",
    });
    expect(f.correction).toBeNull();
    expect(f.points).toHaveLength(0);
    expect(f.verdict).toBe("not_assessed");
  });
