import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

// Check the displayed, ungraded proposal. A learner's original words, line
// breaks, tense, modality and certainty must survive the entire rendering path.
function review(
  language: "en" | "de",
  response: string,
  supportLanguage: "en" | "de" | "fa" = "fa",
) {
  return buildCorrectionFeedback({
    language,
    response,
    supportLanguage,
    openWriting: true,
    verdict: "not_assessed",
  });
}
const errors = [
  ["en", "Our neighbour, who keeps two dogs, live next door.", "live", "lives"],
  ["en", "My neighbor, who works at home, live in Berlin.", "live", "lives"],
  [
    "en",
    "The guideline is much more simpler to follow than the old version.",
    "more simpler",
    "simpler",
  ],
  [
    "en",
    "The signal is more subtler than most readers realise.",
    "more subtler",
    "subtler",
  ],
  [
    "en",
    "The estimates are less predictable then we expected.",
    "then",
    "than",
  ],
  [
    "en",
    "Readers offered three alternative interpretation of the results.",
    "interpretation",
    "interpretations",
  ],
  [
    "en",
    "Neither the first proposal nor the final report contain any figures.",
    "contain",
    "contains",
  ],
  [
    "en",
    "The difference between what was promised and what could be provided were significant.",
    "were",
    "was",
  ],
  [
    "en",
    "We revised the article. Its main findings was clear from the start.",
    "was clear",
    "were clear",
  ],
  [
    "en",
    "We are working in Hamburg since 2020.",
    "are working",
    "have been working",
  ],
  // A named month must end the time expression. A causal since-clause stays put.
  [
    "en",
    "She is working in Bremen since March, and she still travels on weekends.",
    "is working",
    "has been working",
  ],
  [
    "en",
    "The chair insisted on to cover the costs personally.",
    "to cover",
    "covering",
  ],
  [
    "en",
    "The members objected to be bound by the new terms.",
    "to be",
    "to being",
  ],
  [
    "en",
    "Only after the meeting they realized that the figures were wrong.",
    "they realized",
    "did they realize",
  ],
  // Respect British spelling in the verb which follows the inserted auxiliary.
  [
    "en",
    "Only after the interview she realised why we had waited.",
    "she realised",
    "did she realise",
  ],
  [
    "en",
    "The evidence, however incomplete, should not be took out of context.",
    "took",
    "taken",
  ],
  ["en", "The conclusion cannot be drew from a single case.", "drew", "drawn"],
  [
    "de",
    "Die Einwände, die wir in dem Bericht erwähnten, ist nicht ausgeräumt.",
    "ist",
    "sind",
  ],
  [
    "de",
    "Die jüngst eingereichten Unterlagen wird einzeln geprüft.",
    "wird",
    "werden",
  ],
  [
    "de",
    "Der Einfluss der Änderungen sind damit keineswegs bewiesen.",
    "sind",
    "ist",
  ],
  [
    "de",
    "Ungeachtet der finanziell Schwierigkeiten wollte sie bleiben.",
    "finanziell",
    "finanziellen",
  ],
  [
    "de",
    "Ich habe meinen Vater geholfen, den Brief zu verstehen.",
    "meinen",
    "meinem",
  ],
  [
    "de",
    "Die Forscher widersprachen den Bericht der Kommission.",
    "den Bericht",
    "dem Bericht",
  ],
  [
    "de",
    "Wir hätten die Prüfung rechtzeitig bestehen gekonnt.",
    "gekonnt",
    "können",
  ],
  [
    "de",
    "Sie erklärt die Dokumente seien schon gestern eingetroffen.",
    "erklärt",
    "erklärt,",
  ],
  [
    "de",
    "Hätten wir früher reagiert, wäre sich die Situation anders entwickelt.",
    "wäre",
    "hätte",
  ],
  [
    "de",
    "Die Bedeutung der Regelung, dessen Inhalt noch unklar ist, blieb umstritten.",
    "dessen",
    "deren",
  ],
] as const;
for (const [language, source, from, to] of errors) {
  // The corrected version must also be a fixed point in each support language.
  test("R35 bounded clause: " + source, () => {
    const expected = source.replace(from, to);
    for (const support of ["fa", "en", "de"] as const) {
      const out = review(language, source, support);
      expect(out.response).toBe(source);
      expect(out.verdict).toBe("not_assessed");
      expect(out.correction).toBe(expected);
      expect(review(language, expected, support).correction).toBeNull();
    }
  });
}

// Cover near misses with genuinely different readings, including compound
// modifiers, a second subject, singular vs plural and a bare modal participle.
const unchanged = {
  en: [
    "Only after the report we submitted was approved did prices fall.",
    "Only after the meeting did we realize how difficult it was.",
    "The only reason we insisted on was safety.",
    "The house we insisted on to protect our savings was much cheaper.",
    "The issue we objected to was resolved.",
    "They objected to be heard above the crowd.",
    "The thing I objected to being asked about is confidential.",
    "I am working in Berlin since my team needs me there.",
    "Since July is a quiet month, I am working in the garden.",
    "Neither the new report nor its two supplements contain a single chart.",
    "Neither the chair nor the members have enough votes.",
    "The distinction between two positions and their consequences was disputed.",
    "Our neighbours, who live upstairs, have a cat.",
    "The live broadcast was a success.",
    "My new neighbour and I live next door to a school.",
    "We saw three report for work.",
    "Three report on education, and two report on transport.",
    "Their three interpretation guides are still in print.",
    "The results were less predictable then than they are today.",
    "It was less predictable then, the team said.",
    "The claim cannot be true.",
    "They repeated “the items cannot be took” as an example.",
    "I wish its published estimates were accurate.",
  ],
  de: [
    "Die Ergebnisse hat die Forscherin bereits einzeln geprüft.",
    "Die Einwände sind der Grund für den Aufschub.",
    "Die Ursache sind steigende Kosten.",
    "Die Unterlagen wird der Ausschuss morgen prüfen.",
    "Er hat seinen Bruder gebeten, mir zu helfen.",
    "Sie hat den Nachbarn geholfen.",
    // Nachbar is a weak noun. Replacing just seinen would leave an
    // incomplete correction, so defer this construction to the teacher.
    "Er hat seinen Nachbar geholfen.",
    "Wir widersprachen den Vorschlägen des Teams.",
    "Sie widersprachen den Berichten.",
    "Die Kollegin hat den ganzen Tag geholfen.",
    "Ich hätte das damals auch gekonnt.",
    "Sie hat es gut gekonnt.",
    "Er behauptet die Führung in der Tabelle.",
    "Sie erklärt die Unterlagen und die Ergebnisse.",
    "Die Analyse des Berichts, dessen Inhalt unbekannt ist, fehlt.",
    "Die Bedeutung der Regelung, deren Inhalt klar ist, steht fest.",
    "Hätte man ihn gefragt, wäre er früher gekommen.",
    "Wäre sich das Team der Lage bewusst, könnte es reagieren.",
    "Ungeachtet der rechtlich bindenden Regeln blieb sie dabei.",
    "Er schrieb „Die Ergebnisse ist klar“ an die Tafel.",
  ],
} as const;
for (const lang of ["en", "de"] as const)
  for (const source of unchanged[lang]) {
    test("R35 keeps meaning: " + source, () => {
      const out = review(lang, source);
      expect(out.correction).toBeNull();
      expect(out.response).toBe(source);
      expect(out.verdict).toBe("not_assessed");
    });
  }
