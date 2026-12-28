import { describe, expect, test } from "bun:test";
import { commonMisspellings } from "./common-misspellings";
import { buildCorrectionFeedback } from "./correction-feedback";
import { knownWord } from "./local-writing";

type Language = "en" | "de";
const review = (language: Language, response: string) =>
  buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage: "en",
  });
const repaired = (
  language: Language,
  pairs: readonly (readonly [string, string])[],
) => {
  for (const [wrong, right] of pairs) {
    const r = review(language, wrong);
    expect(r.correction ?? null, wrong).toBe(right);
    expect(r.verdict, wrong).toBe("not_assessed");
    expect(review(language, right).correction ?? null, right).toBeNull();
  }
};

describe("a misspelling with several possible meanings", () => {
  test("no word is put into the sentence when only the writer can decide", () => {
    for (const [language, text, wrong] of [
      ["en", "They signed two contrats last week.", "contrast"],
      ["en", "He was twinking until the morning.", "twinkling"],
      ["de", "Sie hat gestern die Aufgabe sicher genüzt.", "genügt"],
      ["de", "Ich moche alles lernen.", "mochte"],
      ["de", "Er redet über ander Themen.", "andre"],
      ["de", "Darf man daruf sehr stolz sein?", "drauf"],
    ] as const)
      expect(review(language, text).correction ?? "", text).not.toContain(
        wrong,
      );
  });

  test("the more common word wins over a rare one", () => {
    repaired("en", [
      ["We have too mutch work today.", "We have too much work today."],
      ["That will happend again.", "That will happen again."],
      ["It had happend before.", "It had happened before."],
    ]);
    repaired("de", [
      [
        "In Bezuf auf den Preis sind wir uns einig.",
        "In Bezug auf den Preis sind wir uns einig.",
      ],
      ["Wir geniesen die Ruhe.", "Wir genießen die Ruhe."],
    ]);
  });

  test("swapped letters and spellings that sound alike are still repaired", () => {
    repaired("en", [
      ["We attended two evening cources.", "We attended two evening courses."],
      ["My freind is here.", "My friend is here."],
      ["The water biols quickly.", "The water boils quickly."],
    ]);
    repaired("de", [
      ["Wir speilen heute im Garten.", "Wir spielen heute im Garten."],
      ["Ich möchte eien neue Lampe.", "Ich möchte eine neue Lampe."],
      ["Ich möchte das Paket schiken.", "Ich möchte das Paket schicken."],
    ]);
  });
});

test("a frequent misspelling never counts as a word of the language", () => {
  for (const language of ["en", "de"] as const)
    for (const [wrong, right] of commonMisspellings[language]) {
      expect(knownWord(language, wrong), wrong).toBeFalse();
      expect(knownWord(language, right.toLowerCase()), right).toBeTrue();
      const r = review(language, right);
      expect(r.correction ?? null, right).toBeNull();
    }
  repaired("en", [
    ["The accident occured at noon.", "The accident occurred at noon."],
    ["That was embarassing.", "That was embarrassing."],
    ["We waited untill noon.", "We waited until noon."],
    ["Evryone was there.", "Everyone was there."],
  ]);
  repaired("de", [
    ["Ich habe heute Geburstag.", "Ich habe heute Geburtstag."],
    ["Er kommt wahscheinlich morgen.", "Er kommt wahrscheinlich morgen."],
    ["Sie spricht gut Französich.", "Sie spricht gut Französisch."],
    ["Wir treffen uns jezt.", "Wir treffen uns jetzt."],
  ]);
});
