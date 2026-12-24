import type { SpellingChoice } from "./spelling-context";
import type { WritingLanguage } from "./local-writing-model";

// Neither the timestamp of this exercise nor a spelling error elsewhere
// tells us which tense, object or place the writer actually means.
type Gloss = readonly [word: string, fa: string, en: string, de: string];
type Contrast = readonly [context: RegExp, first: Gloss, second: Gloss];
const contrasts: Record<WritingLanguage, ReadonlyMap<string, Contrast>> = {
  en: new Map<string, Contrast>([
    [
      "Ledes",
      [
        /\b(?:live|lives|lived|living|work|works|worked|working|stay|stays|stayed) in #(?:$| (?:since|for|near|with)\b)/u,
        [
          "Ledes",
          "اگر املای نام محل درست است",
          "keep the place name as written",
          "Ortsname wie geschrieben",
        ],
        [
          "Leeds",
          "اگر منظورت شهر لیدز است",
          "the city of Leeds",
          "die Stadt Leeds",
        ],
      ],
    ],
    [
      "Prais",
      [
        /\b(?:live|lives|lived|living|work|works|worked|working|stay|stays|stayed) in #(?:$| (?:since|for|near|with)\b)/u,
        [
          "Prais",
          "اگر املای نام محل درست است",
          "keep the place name as written",
          "Ortsname wie geschrieben",
        ],
        [
          "Paris",
          "اگر منظورت شهر پاریس است",
          "the city of Paris",
          "die Stadt Paris",
        ],
      ],
    ],
    [
      "tried",
      [
        /\b(?:although|though|even if|even though) (?:she|he|i|they|we|you) (?:was|were) #\s*,/u,
        [
          "tried",
          "اگر منظور محاکمه شدن است",
          "put on trial",
          "vor Gericht gestellt",
        ],
        ["tired", "اگر منظور خسته بودن است", "feeling tired", "müde"],
      ],
    ],
    [
      "hose",
      [
        /\b(?:get|have|got|had) (?:a|the|my|our|your|their) # (?:painted|cleaned|repaired|replaced)\b/u,
        ["hose", "اگر منظورت شلنگ است", "a flexible tube", "Schlauch"],
        ["house", "اگر منظورت خانه است", "a building", "Haus"],
      ],
    ],
    [
      "frms",
      [
        /\b(?:parallel|different|similar|competing|separate|various|other|new|several|two) #$/u,
        [
          "forms",
          "شکل‌ها یا فرم‌ها",
          "shapes or documents",
          "Formen oder Formulare",
        ],
        ["firms", "شرکت‌ها", "businesses", "Firmen"],
      ],
    ],
  ]),
  de: new Map<string, Contrast>([
    [
      "blieben",
      [
        /^(?!.*\b(?:gestern|damals|früher|letzte[nrs]?|damalig\p{L}*|seinerzeit)\b).*# (?:\p{L}+ ){0,3}(?:fragen|punkte|probleme) (?:offen|ungeklärt|ungelöst)$|^(?:die |mehrere |einige )?(?:fragen|punkte|probleme) # (?:offen|ungeklärt|ungelöst)$/u,
        [
          "blieben",
          "در گذشته بی‌پاسخ ماندند",
          "remained unresolved in the past",
          "Vergangenheit",
        ],
        [
          "bleiben",
          "هنوز بی‌پاسخ می‌مانند",
          "remain unresolved now",
          "Gegenwart",
        ],
      ],
    ],
    [
      "Order",
      [
        /\b(?:nehme|nimmst|nimmt|nehmen|nahm|nahmen|hole|holt|holen|brauche|brauchen) diese #$/u,
        ["Order", "یک دستور یا سفارش", "an order", "Auftrag oder Anweisung"],
        [
          "Ordner",
          "چند پوشه یا زونکن",
          "several folders",
          "mehrere Aktenordner",
        ],
      ],
    ],
    [
      "keinen",
      [
        /\bin einem # (?:haus|zimmer|dorf|hotel|büro|garten|laden|ort|park)\b/u,
        ["kleinen", "اگر منظورت کوچک بودن است", "small", "geringe Größe"],
        ["keinem", "اگر منظورت نفی است", "no such place", "Verneinung"],
      ],
    ],
  ]),
};

export function hasContrast(lang: WritingLanguage, token: string) {
  return contrasts[lang].has(token);
}

// Only consider these contrasts in a draft with independent repairs.
// The choice stays separate from scored edits, even for an existing word.
export function contrastInContext(
  lang: WritingLanguage,
  token: string,
  before: string,
  after: string,
  support: WritingLanguage | "fa",
): SpellingChoice | undefined {
  const pair = contrasts[lang].get(token);
  if (!pair) return;
  const left = before.split(/[.!?:;\n]/u).at(-1)!;
  const right = after.split(/[.!?:;\n]/u)[0]!;
  const slot = (left + "#" + right).trim().toLowerCase().replace(/\s+/gu, " ");
  if (!pair[0].test(slot)) return;
  return {
    original: token,
    options: [pair[1], pair[2]].map((row) => ({
      word: row[0],
      meaning: row[support === "fa" ? 1 : support === "en" ? 2 : 3],
    })),
  };
}

// Offsets may have moved during repairs. Locate one whole occurrence in
// the final text or fall back to word-level hints. No cross product for
// repeated words or multiple ambiguities.
export function sentenceReadings(
  choice: SpellingChoice,
  text: string,
): SpellingChoice {
  if (text.length > 420 || choice.options.length !== 2) return choice;
  const matches = Array.from(text.matchAll(/\p{L}+(?:['’\-]\p{L}+)*/gu)).filter(
    (m) => m[0] === choice.original,
  );
  if (matches.length !== 1) return choice;
  const start = matches[0]!.index!;
  const prefix = text.slice(0, start);
  const suffix = text.slice(start + choice.original.length);
  if (choice.original === "keinen" && !prefix.endsWith("einem ")) return choice;
  return {
    ...choice,
    options: choice.options.map((o) => ({
      ...o,
      sentence:
        (choice.original === "keinen" && o.word === "keinem"
          ? prefix.slice(0, -"einem ".length)
          : prefix) +
        o.word +
        suffix,
    })),
  };
}
