import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
import { reviewDeliveryAgreement } from "./delivery-agreement";

// Neue Satzrahmen und saubere Gegensätze prüfen dieselbe lokale Abhängigkeit.
const repairs = [
  [
    "en",
    "The parcel that Yasmin sent last week have not arrived yet. I will call you on Monday.",
    "The parcel that Yasmin sent last week has not arrived yet. I will call you on Monday.",
  ],
  [
    "en",
    "These letters which she posted yesterday has finally arrived.",
    "These letters which she posted yesterday have finally arrived.",
  ],
  [
    "en",
    "My package that he ordered on Tuesday have already arrived.",
    "My package that he ordered on Tuesday has already arrived.",
  ],
  [
    "en",
    "I didn't realised that Amira had lend the bicycle to Jo rather than to me.",
    "I didn't realise that Amira had lent the bicycle to Jo rather than to me.",
  ],
  [
    "en",
    "They have already lend their camera to us.",
    "They have already lent their camera to us.",
  ],
  [
    "de",
    "Die Jacke, die Farid bestellt hat, sind noch nicht angekommen. Deshalb rufe ich morgen an.",
    "Die Jacke, die Farid bestellt hat, ist noch nicht angekommen. Deshalb rufe ich morgen an.",
  ],
  [
    "de",
    "Die Briefe, die ich gestern verschickt habe, ist heute angekommen.",
    "Die Briefe, die ich gestern verschickt habe, sind heute angekommen.",
  ],
  [
    "de",
    "Das Paket, das wir gestern bestellt haben, sind noch nicht eingetroffen.",
    "Das Paket, das wir gestern bestellt haben, ist noch nicht eingetroffen.",
  ],
  [
    "de",
    "Der Brief, den sie am Montag geschickt hat, sind schon angekommen.",
    "Der Brief, den sie am Montag geschickt hat, ist schon angekommen.",
  ],
] as const;
for (const [language, response, wanted] of repairs) {
  for (const supportLanguage of ["en", "de", "fa"] as const) {
    test(supportLanguage + " | " + response, () => {
      const result = buildCorrectionFeedback({
        language,
        response,
        openWriting: true,
        verdict: "not_assessed",
        supportLanguage,
      });
      expect(result.response).toBe(response);
      expect(result.verdict).toBe("not_assessed");
      expect(result.correction).toBe(wanted);
    });
  }
}
const controls = [
  ...repairs.map(([language, , response]) => [language, response] as const),
  ["en", "The parcel that Yasmin sent last week and the letter have arrived."],
  ["en", "The parcels that Mary and Jo sent last week have arrived."],
  [
    "en",
    "The order that he sent last week, and another that she posted yesterday, have arrived.",
  ],
  ["en", "The team which requested the parcels has arrived."],
  ["en", "Please lend the bike to me."],
  ["en", "I have to lend the bike to my friend."],
  ["en", "They have lend-lease equipment to distribute."],
  ["en", "I have the right to lend the book to him."],
  [
    "de",
    "Die Jacke, die sie gestern bestellt hat, und die Schuhe sind schon angekommen.",
  ],
  [
    "de",
    "Die Jacken, die sie gestern bestellt hat, sind noch nicht angekommen.",
  ],
  ["de", "Das Paket, das wir bestellt haben, ist gestern angekommen."],
  ["de", "Der Brief, den du gestern geschickt hast, ist angekommen."],
  ["de", "Die Lieferung, die gestern angekommen ist, wurde geöffnet."],
] as const;
for (const [language, response] of controls) {
  for (const supportLanguage of ["en", "de", "fa"] as const)
    test("Kontrolle " + supportLanguage + " " + response, () => {
      const result = buildCorrectionFeedback({
        language,
        response,
        openWriting: true,
        verdict: "not_assessed",
        supportLanguage,
      });
      expect(result.response).toBe(response);
      expect(result.verdict).toBe("not_assessed");
      expect(result.correction).toBeNull();
    });
}
// Bei einer widersprüchlichen Artikel-/Pronomenform darf nur diese neue
// Regel schweigen; andere, unabhängige Hinweise bleiben zulässig.
for (const [language, sentence] of [
  ["en", "These parcel that Yasmin sent last week has arrived"],
  ["en", "This parcels that Yasmin sent last week have arrived"],
  ["de", "Das Jacken, die Farid bestellt hat, ist angekommen"],
  ["de", "Der Brief, die Farid bestellt hat, sind angekommen"],
  ["de", "Die Jacke, die Farid bestellt hat, und die Schuhe ist angekommen"],
] as const)
  test("Mehrdeutig " + sentence, () => {
    const hints: unknown[] = [];
    reviewDeliveryAgreement(sentence, language, (...args) => hints.push(args));
    expect(hints).toEqual([]);
  });
