import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
import { examSittingContext, intendedParticiple } from "./german-participles";

// Eigene Entwicklungsbeispiele, kein externes Lernerkorpus. Die freie
// Rückmeldung darf weder den Text noch den Bewertungsstatus überschreiben.
const examDrafts = [
  "Die Klausuren sollen morgen gesitzt werden.",
  "Ich habe die schriftliche Prüfung gesitzt.",
  "Prüfungen sollen noch gesitzt werden.",
  "Das Examen wurde gestern gesitzt.",
];
const repairs = [
  [
    "Ich habe gestern gelernt und habe ich geschlafen.",
    "Ich habe gestern gelernt und ich habe geschlafen.",
  ],
  [
    "Wir sind nach Hause gegangen und haben wir dort gegessen.",
    "Wir sind nach Hause gegangen und wir haben dort gegessen.",
  ],
  [
    "Du hast gearbeitet und hast du gelesen.",
    "Du hast gearbeitet und du hast gelesen.",
  ],
  [
    "Er hat gewartet und hat er später geschrieben.",
    "Er hat gewartet und er hat später geschrieben.",
  ],
  [
    "Wir haben ein inhaltliches Theme für unseren Aufsatz gewählt.",
    "Wir haben ein inhaltliches Thema für unseren Aufsatz gewählt.",
  ],
  [
    "In der Prüfung habe ich lange gesitzt.",
    "In der Prüfung habe ich lange gesessen.",
  ],
  [
    "Nach der Prüfung muss dort gesitzt werden.",
    "Nach der Prüfung muss dort gesessen werden.",
  ],
  ["Ich habe dem Studenten geholfen.", null],
  ["Ich habe der Student geholfen.", "Ich habe dem Studenten geholfen."],
] as const;
const controls = [
  "Ich habe gelernt und danach habe ich geschlafen.",
  "Ich habe gelernt und ich habe danach geschlafen.",
  "Ich habe gelernt und danach geschlafen.",
  "Habe ich genug gearbeitet und habe ich gut geschlafen?",
  "Am Abend habe ich gelernt und habe ich geschlafen.",
  "Wenn ich gelernt habe, habe ich geschlafen und habe ich geträumt, dann erinnere ich mich daran.",
  "Ich habe ein interessantes Theme auf meiner Website installiert.",
  "Wir haben ein neues Theme installiert.",
  "Das Theme für die Website gefällt mir.",
  "Die Prüfungen sollen morgen abgelegt werden.",
  "Die Prüfung wurde geschrieben.",
  "Im Wartezimmer habe ich zwei Stunden gesessen.",
];
for (const supportLanguage of ["de", "en", "fa"] as const) {
  const review = (response: string) => {
    const result = buildCorrectionFeedback({
      language: "de",
      response,
      supportLanguage,
      openWriting: true,
      verdict: "not_assessed",
    });
    expect(result.verdict).toBe("not_assessed");
    expect(result.response).toBe(response);
    return result;
  };
  for (const response of examDrafts)
    test(`${supportLanguage} exam ${response}`, () => {
      const result = review(response);
      expect(examSittingContext(response)).toBe(true);
      expect(result.correction).toBeNull();
      expect(result.spellingRevision ?? null).toBeNull();
      expect(result.draftHint).toContain("abgelegt");
      expect(result.draftHint).toContain("geschrieben");
      expect(result.points).toHaveLength(0);
    });
  for (const response of [
    "Wir suchen ein interessantes Theme.",
    "Ich beschreibe ein interessantes Theme für meinen Vortrag.",
  ])
    test(`${supportLanguage} Theme ${response}`, () => {
      const result = review(response);
      expect(result.correction).toBeNull();
      expect(result.draftHint).toContain("Thema");
      expect(result.draftHint).toContain("Theme");
    });
  for (const [response, expected] of repairs)
    test(`${supportLanguage} repair ${response}`, () => {
      const result = review(response);
      expect(result.correction).toBe(expected);
      if (expected) expect(review(expected).correction).toBeNull();
    });
  for (const response of controls)
    test(`${supportLanguage} control ${response}`, () => {
      const result = review(response);
      expect(result.correction).toBeNull();
      expect(result.spellingRevision ?? null).toBeNull();
      expect(result.draftHint).toBeUndefined();
      expect(result.points).toHaveLength(0);
    });
}

test("Partizip: eindeutiger Prüfungskontext und tatsächliches Sitzen", () => {
  expect(
    intendedParticiple("gesitzt", "Die Klausuren sollen morgen ", " werden"),
  ).toBeNull();
  expect(
    intendedParticiple("gesitzt", "In der Prüfung habe ich lange ", "")?.right,
  ).toBe("gesessen");
});
