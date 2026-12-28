import type { SpellingChoice } from "./spelling-context";

// An alcoholic is a person. What people drink, order or sell is alcohol or an
// alcoholic drink. In a sentence about drinking, the learner has to choose.
const consumed =
  /\b(?:drink|drinks|drank|drinking|order|orders|ordered|ordering|buy|buys|bought|buying|sell|sells|sold|selling|serve|serves|served|serving|consume|consumes|consumed|consuming|bring|brings|brought|avoid|avoids|avoided) (?:(?:also|only|some|any|no|more|less|the|many|much|a lot of|too many|too much|strong|cheap|expensive) )*$/iu;
type Support = "fa" | "de" | "en";
const meaning = {
  drink: {
    fa: "نوشیدنی الکلی",
    en: "the drink",
    de: "das Getränk",
  },
  person: {
    fa: "کسانی که به الکل اعتیاد دارند",
    en: "people who are addicted to alcohol",
    de: "Menschen, die alkoholabhängig sind",
  },
} as const;
/** alcohol or alcoholics, when something is drunk, bought or served */
export function drinkOrPerson(
  token: string,
  word: string,
  before: string,
  support: Support,
): SpellingChoice | undefined {
  if (!/^alcoholics$/iu.test(word) || !consumed.test(before)) return;
  return {
    original: token,
    options: [
      { word: "alcohol", meaning: meaning.drink[support] },
      { word: "alcoholics", meaning: meaning.person[support] },
    ],
  };
}
/** "They drink alcoholics": the word is spelled right and names people. */
export const drinksPeople = (text: string) =>
  [...text.matchAll(/(?<!\p{L})alcoholics(?!\p{L})/giu)].some((m) =>
    consumed.test(text.slice(0, m.index)),
  );
