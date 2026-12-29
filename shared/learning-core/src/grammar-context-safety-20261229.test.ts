import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

// Vergleichsfaelle des Grammatikzweigs und unabhaengige, neue Kontrollsaetze.
// Bei vier unterschiedlichen Sollwerten ist die konservative oder kontextuell
// eindeutige Lesart der bisherigen Version absichtlich erhalten.
const cases = [
  [
    "de",
    "Ich habe die letzte vier Jahren in Köln gewohnt.",
    "Ich habe die letzten vier Jahre in Köln gewohnt.",
  ],
  ["de", "Das Haus hat zwei oder drei Stock.", null],
  ["de", "Ich suche eine neun Wohnung.", null],
  [
    "de",
    "Es gibt auch eine andere Typ von Menschen.",
    "Es gibt auch einen anderen Typ von Menschen.",
  ],
  ["de", "Ich habe gemerkt, dass ich mein Traum Beruf ist.", null],
  [
    "de",
    "Ich passe auf das Kind auf, und hat mein Mann das Essen gekocht.",
    null,
  ],
  [
    "de",
    "Damit man über Filme reden kann, und seine Bücher liest, muss man viel lernen.",
    null,
  ],
  [
    "de",
    "Er wohnt seit neun Monate in Dresden.",
    "Er wohnt seit neun Monaten in Dresden.",
  ],
  [
    "de",
    "Es ist klar, dass einen anderen Menschen zu töten ein Mord ist.",
    null,
  ],
  ["en", "They closed all sites that people use to organize a party.", null],
  [
    "de",
    "Ich gebe dir Geld, um du nach Berlin fahren kannst.",
    "Ich gebe dir Geld, damit du nach Berlin fahren kannst.",
  ],
  [
    "de",
    "Ich denke, dass er gern kommen wurde.",
    "Ich denke, dass er gern kommen würde.",
  ],
  ["de", "Ich weiß, dass das Haus gebaut wurde.", null],
  ["de", "München ist einer schöne Stadt.", "München ist eine schöne Stadt."],
  ["de", "Das ist einer alten Frau passiert.", null],
  [
    "de",
    "Es wäre schön, wenn ich nach die Schweiz als Au-pair gehe.",
    "Es wäre schön, wenn ich in die Schweiz als Au-pair gehe.",
  ],
  [
    "de",
    "Er kommt nicht, weil sein Bruder hat gespielt im Garten.",
    "Er kommt nicht, weil sein Bruder im Garten gespielt hat.",
  ],
  [
    "de",
    "Man sagt, dass man soll lernen nur für die Prüfung.",
    "Man sagt, dass man nur für die Prüfung lernen soll.",
  ],
  [
    "de",
    "Das System ist in vielen Ländern eingefuhrt.",
    "Das System ist in vielen Ländern eingeführt.",
  ],
  ["en", "He is 18 years old student.", "He is an 18-year-old student."],
  ["en", "I am 28 years old and I live here.", null],
  [
    "en",
    "The letters on the card are slightly rised.",
    "The letters on the card are slightly raised.",
  ],
  [
    "en",
    "The bus is used by childrens like me.",
    "The bus is used by children like me.",
  ],
  ["en", "The childrens room is upstairs.", "The children's room is upstairs."],
  ["en", "My trip was in August of two thousand and eleven year.", null],
  ["en", "When I see him, I ask him how do you do.", null],
  ["de", "Morgen fahre ich weg und Kätze bleiben im Haus.", null],
  ["de", "Mein Hund brauchts dreimal am Tag Futter.", null],
  ["de", "Du brauchts Geld.", "Du brauchst Geld."],
  [
    "de",
    "Ich bin freundlich und neugierieg.",
    "Ich bin freundlich und neugierig.",
  ],
  ["de", "Die Bedeutung des Themes ist klar.", null],
  ["de", "Ein Sportler muss psysisch stark sein.", "asks"],
  [
    "en",
    "The thief was scaping from the police.",
    "The thief was escaping from the police.",
  ],
  [
    "en",
    "He was scaping the paint off the wall.",
    "He was scraping the paint off the wall.",
  ],
  [
    "en",
    "I had the priviledge of meeting her.",
    "I had the privilege of meeting her.",
  ],
  ["en", "He gave the book to sukh.", null],
  [
    "en",
    "Envide your friends to the party.",
    "Invite your friends to the party.",
  ],
  ["en", "There are many factores in this area.", "asks"],
  ["en", "I go to school evryday.", "I go to school every day."],
  ["en", "It was part of my evryday life.", "It was part of my everyday life."],
  ["de", "Damit man gesund bleibt, und seine Bücher liest", null],
  ["de", "Ich habe meine Kinder und hat mein Mann einen Hund", null],
  ["de", "Damit man Deutsch lernt, und viele Texte schreibt.", null],
  ["de", "Damit er gesund bleibt, und seine Freunde trifft.", null],
  ["de", "Ich gehe arbeiten und ist mein Vater zu Hause.", null],
  ["de", "Wir haben unsere Kinder und hat unser Nachbar ein Auto.", null],
  ["de", "Ich habe meine Tochter und meinen Mann besucht.", null],
  ["de", "Ich habe die Kinder und mein Mann hat einen Hund.", null],
  [
    "de",
    "Ich gehe zur Arbeit und kaufe jeden Morgen ein Kaffee.",
    "Ich gehe zur Arbeit und kaufe jeden Morgen einen Kaffee.",
  ],
  [
    "de",
    "Die Ergebnisse der Studie zeigt, dass die Maßnahme nicht gewirkt haben.",
    "Die Ergebnisse der Studie zeigen, dass die Maßnahme nicht gewirkt hat.",
  ],
  [
    "de",
    "Angesichts die steigenden Kosten müssen das Unternehmen seine Strategie ändern.",
    "Angesichts der steigenden Kosten muss das Unternehmen seine Strategie ändern.",
  ],
  ["de", "Der Untersuchung liegt eine anonyme Umfrage zugrunde.", null],
  ["de", "Tom haben gestern fünf Kinder eingeladen.", null],
  ["en", "He is 80 year old man.", "He is an 80-year-old man."],
  ["en", "He is 110 year old man.", "He is a 110-year-old man."],
  ["en", "She is 18 years old.", null],
  ["en", "I have an 18 years old student.", "I have an 18-year-old student."],
  ["en", "Nobody but my parents has a key.", null],
  ["de", "Er brauchts jeden Tag.", null],
  ["de", "Sie ist neugierieg.", "Sie ist neugierig."],
] as const;
for (const [language, response, wanted] of cases) {
  test("Kontextschutz: " + response, () => {
    for (const supportLanguage of ["en", "de", "fa"] as const) {
      const result = buildCorrectionFeedback({
        language,
        response,
        openWriting: true,
        verdict: "not_assessed",
        supportLanguage,
      });
      const outcome = result.spellingChoice
        ? "asks"
        : (result.correction ?? null);
      expect(outcome).toBe(wanted);
      expect(result.response).toBe(response);
      expect(result.verdict).toBe("not_assessed");
      if (wanted === "asks")
        expect(result.spellingChoice?.options.length).toBeGreaterThan(1);
    }
  });
}
