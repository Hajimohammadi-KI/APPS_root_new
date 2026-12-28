import { describe, expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
import { intendedParticiple } from "./german-participles";

const suggest = (language: "en" | "de", response: string) =>
  buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage: "en",
  }).correction ?? null;

describe("a suggestion is itself correct", () => {
  test("German participles", () => {
    for (const [wrong, right] of [
      ["Ich bin in die Schule gegangt.", "Ich bin in die Schule gegangen."],
      ["Ich habe ein Auto gekauf.", "Ich habe ein Auto gekauft."],
      ["Wir haben zwei Stunden gewarten.", "Wir haben zwei Stunden gewartet."],
      ["Du hast das Brot geschneidet.", "Du hast das Brot geschnitten."],
      ["Mia hat ihre Oma gebesucht.", "Mia hat ihre Oma besucht."],
      ["Wir haben lange getelefoniert.", "Wir haben lange telefoniert."],
      ["Sie hat die Tür geschließt.", "Sie hat die Tür geschlossen."],
      ["Der Ball ist ins Wasser gefallt.", "Der Ball ist ins Wasser gefallen."],
      [
        "Die Kinder sind im Auto eingeschlaft.",
        "Die Kinder sind im Auto eingeschlafen.",
      ],
      ["Wir sind um acht losgefahrt.", "Wir sind um acht losgefahren."],
    ] as const)
      expect(suggest("de", wrong)).toBe(right);
  });

  test("real German words are not taken for a participle", () => {
    for (const word of [
      "gehören",
      "gebrauchen",
      "gestehen",
      "gesteht",
      "gefriert",
      "gedenkt",
      "gelegen",
      "gelegt",
      "gestellt",
      "gewohnt",
      "gehalten",
      "gekauft",
      "gegangen",
      "besucht",
      "geschenk",
      "gesetz",
      "gehör",
      "geschient",
    ])
      expect(intendedParticiple(word)).toBeNull();
    for (const text of [
      "Das Buch soll meiner Schwester gehören.",
      "Er hat Angst und gesteht alles.",
      "Wir sind froh, wenn der See gefriert.",
      "Die Stadt ist am Fluss gelegen.",
    ])
      expect(suggest("de", text)).toBeNull();
  });

  test("a moved auxiliary keeps its capital", () => {
    expect(suggest("de", "Hast du spät angekommen?")).toBe(
      "Bist du spät angekommen?",
    );
    expect(suggest("de", "Hast du zum Arzt gegangen?")).toBe(
      "Bist du zum Arzt gegangen?",
    );
  });

  test("an before an uncountable noun becomes some, not a", () => {
    for (const [wrong, right] of [
      ["I have an homework tonight.", "I have some homework tonight."],
      ["There is an bread on the table.", "There is some bread on the table."],
      ["We still need an rice.", "We still need some rice."],
      ["He gave me an useful advice.", "He gave me some useful advice."],
      ["She gave me a useful advice.", "She gave me some useful advice."],
    ] as const)
      expect(suggest("en", wrong)).toBe(right);
    for (const text of [
      "I bought a bread knife.",
      "She has a homework club today.",
      "He runs a useful advice service.",
      "Can I have a milk, please?",
    ])
      expect(suggest("en", text)).toBeNull();
    // Only the article of a noun with one referent is open here.
    expect(suggest("en", "An moon looks big tonight.")).not.toBe(
      "A moon looks big tonight.",
    );
  });

  test("y turns into i before -er and -est", () => {
    expect(suggest("en", "The blue bag is the heavyest of all.")).toBe(
      "The blue bag is the heaviest of all.",
    );
    expect(suggest("en", "This box is heavyer than that bag.")).toBe(
      "This box is heavier than that bag.",
    );
  });

  test("no half correction when the noun or the preposition is wrong", () => {
    for (const text of [
      "Meine beiden Freund kommen heute.",
      "Wir nehmen für einem Kurs teil.",
      "Mia träumt für einer Reise.",
      "Ich frage für dem Preis.",
      "Er hilft mir für den Aufgaben.",
      "Der Kurs beginnt für einer Frage.",
      "Lena freut sich mit das Konzert.",
      "Nora denkt oft mit ihre Familie in Bremen.",
    ])
      expect(suggest("de", text)).toBeNull();
    // Tomorrow's concert is still to come, so preposition and case are certain.
    expect(suggest("de", "Lena freut sich mit das Konzert morgen.")).toBe(
      "Lena freut sich auf das Konzert morgen.",
    );
    // Article and verb both name several children: only the noun is wrong.
    expect(suggest("de", "Die Kind spielen im Hof.")).toBe(
      "Die Kinder spielen im Hof.",
    );
    // The case after a fitting preposition is still corrected.
    expect(suggest("de", "Ich spreche mit meine Lehrerin.")).toBe(
      "Ich spreche mit meiner Lehrerin.",
    );
    expect(suggest("de", "Das Geschenk ist für meinem Bruder.")).toBe(
      "Das Geschenk ist für meinen Bruder.",
    );
  });
});
