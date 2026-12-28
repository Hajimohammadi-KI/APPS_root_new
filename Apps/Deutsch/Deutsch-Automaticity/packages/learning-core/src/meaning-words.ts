import { englishReading, undouble } from "./english-verb-table";
import { germanVerbForms } from "./german-verb-table";
import { knownWord } from "./local-writing";

export { englishVerb } from "./english-verb-table";

// Word classes for the comparison of a draft with a suggested sentence.
// Closed lists only: the lists decide what a word means here.
type Language = "en" | "de";
export type MeaningKind =
  | "name"
  | "quantity"
  | "polarity"
  | "tense"
  | "mood"
  | "number"
  | "roles"
  | "person"
  | "relation"
  | "certainty"
  | "amount"
  | "time"
  | "preposition"
  | "content"
  // The change fits a word that is itself wrong.
  | "incomplete"
  // Another correction is just as likely: only the writer knows.
  | "unclear";

const table = (...lines: string[]) => {
  const map = new Map<string, string[]>();
  for (const line of lines) {
    const [key, words] = line.split(": ") as [string, string];
    for (const word of words.split(" "))
      map.set(word, [...(map.get(word) ?? []), key]);
  }
  return map;
};
// kind/value: words. Two words with a common value mean the same here.
const classes = {
  en: table(
    "polarity/no: not no never nobody nothing nowhere none neither nor without hardly barely scarcely",
    "relation/cause: because",
    "relation/result: so therefore thus hence consequently",
    "relation/contrast: but although though however whereas nevertheless despite",
    "relation/if: if",
    "relation/unless: unless",
    "relation/whether: whether if",
    "relation/before: before",
    "relation/after: after",
    "relation/until: until till",
    "relation/while: while during",
    "relation/when: when once",
    "relation/or: or",
    "certainty/can: can could",
    "certainty/may: may might",
    "certainty/must: must",
    "certainty/should: should ought shall",
    "certainty/will: will would shall",
    "certainty/perhaps: maybe perhaps possibly",
    "certainty/probably: probably likely",
    "certainty/surely: certainly definitely surely",
    "amount/all: all every each everyone everybody everything",
    "amount/some: some any someone somebody something anyone anybody anything",
    "amount/many: many much",
    "amount/few: few little less fewer",
    "amount/several: several",
    "amount/most: most",
    "amount/both: both",
    "amount/only: only",
    "amount/always: always",
    "amount/often: often frequently",
    "amount/usually: usually",
    "amount/sometimes: sometimes",
    "amount/rarely: rarely seldom",
    "time/yesterday: yesterday",
    "time/today: today",
    "time/tomorrow: tomorrow",
    "time/now: now",
    "time/ago: ago",
    "person/1: i me my mine myself",
    "person/we: we us our ours ourselves",
    "person/you: you your yours yourself yourselves",
    "person/he: he him his himself",
    "person/she: she her hers herself",
    "person/it: it its itself",
    "person/they: they them their theirs themselves",
  ),
  de: table(
    "polarity/no: nicht nichts nie niemals niemand niemanden niemandem nirgends nirgendwo weder ohne kaum kein keine keinen keinem keiner keines",
    "relation/cause: weil denn",
    "relation/result: deshalb deswegen darum daher folglich sodass",
    "relation/contrast: aber jedoch obwohl obgleich trotzdem dennoch sondern",
    "relation/if: wenn falls sofern",
    "relation/when: als wenn",
    "relation/whether: ob",
    "relation/before: bevor ehe",
    "relation/after: nachdem",
    "relation/until: bis",
    "relation/while: während",
    "relation/purpose: damit",
    "relation/or: oder",
    "certainty/können: könne kann kannst können könnt konnte konntest konnten konntet könnte könntest könnten könntet gekonnt",
    "certainty/müssen: müsse muss muß musst müssen müsst musste musstest mussten musstet müsste müsstest müssten müsstet gemusst",
    "certainty/sollen: solle soll sollst sollen sollt sollte solltest sollten solltet gesollt",
    "certainty/dürfen: dürfe darf darfst dürfen dürft durfte durftest durften durftet dürfte dürftest dürften dürftet gedurft",
    "certainty/wollen: wolle will willst wollen wollt wollte wolltest wollten wolltet gewollt",
    "certainty/mögen: mag magst mögen mögt mochte mochten möchte möchtest möchten möchtet gemocht",
    "certainty/perhaps: vielleicht möglicherweise eventuell",
    "certainty/probably: wahrscheinlich vermutlich wohl",
    "certainty/surely: sicher sicherlich bestimmt gewiss",
    "amount/all: alle allen aller alles allem jede jeder jedes jeden jedem",
    "amount/some: einige einigen einiger manche manchen mancher etwas",
    "amount/many: viel viele vielen vieler vieles vielem",
    "amount/few: wenig wenige wenigen weniger",
    "amount/several: mehrere mehreren mehrerer",
    "amount/both: beide beiden beider",
    "amount/only: nur",
    "amount/always: immer",
    "amount/often: oft häufig",
    "amount/sometimes: manchmal",
    "amount/rarely: selten",
    "time/yesterday: gestern",
    "time/today: heute",
    "time/tomorrow: morgen",
    "time/now: jetzt",
    "person/1: ich mich mir mein meine meinen meinem meiner meines",
    "person/du: du dich dir dein deine deinen deinem deiner deines",
    "person/he: er ihn ihm sein seine seinen seinem seiner seines",
    "person/it: es ihm sein seine seinen seinem seiner seines",
    "person/she: sie ihr ihre ihren ihrem ihrer ihres",
    "person/they: sie ihnen ihr ihre ihren ihrem ihrer ihres",
    "person/we: wir uns unser unsere unseren unserem unserer unseres",
    "person/euch: ihr euch euer eure euren eurem eurer eures",
  ),
} as const;
export const classOf = (language: Language, word: string) =>
  classes[language].get(word.toLowerCase()) ?? [];

const list = (words: string) => new Set(words.split(" "));
const small = {
  en: list(
    "a an the to of in on at by for from with about into onto over under up down out off as than that which who whom whose what how where why it there be is am are was were been being do does did have has had having and more very too also just 's 'd since",
  ),
  de: list(
    "der die das den dem des dessen deren denen ein eine einen einem einer eines zu zum zur im am ins ans beim vom an auf aus bei durch für gegen hinter in mit nach neben seit über um unter von vor zwischen wegen dass daß was wo wie da welche welcher welches welchen es sich bin bist ist sind seid war waren werden wird wurde wurden worden habe hast hat haben hatte hatten und auch mehr am so ge ab ein her hin los vor weg zurück darauf daran darüber davon dafür dazu dabei danach damit darin darum worauf woran worüber wovon wofür wozu",
  ),
} as const;
export const functional = (language: Language, word: string) =>
  small[language].has(word.toLowerCase());

/** Forms that always are the verb of an English clause. */
export const finiteEnglish =
  /^(?:is|are|was|were|has|have|had|will|would|can|could|may|might|must|should|do|does|did|not|'s)$/u;
const englishPrepositions = list(
  "in on at by for from with about into onto over under up down off to of through between among behind beside near against across along toward towards since",
);
const germanPrepositions = new Map<string, string>();
for (const w of "an auf aus bei durch für gegen hinter in mit nach neben seit über um unter von vor zwischen zu".split(
  " ",
))
  germanPrepositions.set(w, w);
for (const pair of "am:an ans:an im:in ins:in zum:zu zur:zu beim:bei vom:von aufs:auf darauf:auf daran:an darüber:über davon:von dafür:für dazu:zu dabei:bei danach:nach darin:in worauf:auf woran:an worüber:über wovon:von wofür:für wozu:zu".split(
  " ",
)) {
  const [w, base] = pair.split(":") as [string, string];
  germanPrepositions.set(w, base);
}
/** The preposition in this word, without its article: im, darin → in. */
export const preposition = (language: Language, word: string) => {
  const w = word.toLowerCase();
  return language === "de"
    ? germanPrepositions.get(w)
    : englishPrepositions.has(w)
      ? w
      : undefined;
};

const numbers = {
  en: new Map<string, string>(),
  de: new Map<string, string>(),
};
const count = (language: Language, words: string, first: number, step = 1) =>
  words
    .split(" ")
    .forEach((group, i) =>
      group
        .split("/")
        .forEach((w) => numbers[language].set(w, String(first + i * step))),
    );
count(
  "en",
  "two/twice three/third/thirds four/fourth five/fifth six/sixth seven/seventh eight/eighth nine/ninth ten/tenth/tens eleven/eleventh twelve/twelfth thirteen fourteen fifteen sixteen seventeen eighteen nineteen",
  2,
);
count(
  "en",
  "twenty/twenties thirty/thirties forty fifty sixty seventy eighty ninety",
  20,
  10,
);
count("en", "hundred/hundreds thousand/thousands", 100, 900);
count("en", "million/millions billion/billions", 1e6, 999e6);
count(
  "de",
  "zwei/zweite/zweiten/zweiter/zweites/zweitem/zweimal/zwo drei/dritte/dritten/dritter/drittes/dreimal vier/vierte/vierten/vierter/viertes fünf/fünfte/fünften/fünfter/fünftes sechs/sechste/sechsten/sechster sieben/siebte/siebten/siebter acht/achte/achten/achter neun/neunte/neunten/neunter zehn/zehnte/zehnten/zehnter elf/elfte/elften zwölf/zwölfte/zwölften dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn",
  2,
);
count(
  "de",
  "zwanzig/zwanzigste/zwanzigsten dreißig/dreißigste/dreißigsten vierzig fünfzig sechzig siebzig achtzig neunzig",
  20,
  10,
);
count("de", "hundert/hunderte tausend/tausende", 100, 900);
count("de", "million/millionen milliarde/milliarden", 1e6, 999e6);
for (const [language, days] of [
  [
    "en",
    "monday tuesday wednesday thursday friday saturday sunday january february april june july august september october november december",
  ],
  [
    "de",
    "montag dienstag mittwoch donnerstag freitag samstag sonntag januar februar märz april mai juni juli august september oktober november dezember",
  ],
] as const)
  for (const day of days.split(" ")) {
    numbers[language].set(day, day);
    numbers[language].set(day + "s", day);
  }
numbers.de.set("sonnabend", "samstag");
/** Digits, number words, weekdays and months. One is left out: ein, one. */
export function numberValue(language: Language, word: string) {
  const w = word.toLowerCase();
  if (/^\p{N}/u.test(w)) {
    const digits = /^\p{N}+(?:[.:,]\p{N}+)*/u.exec(w)![0];
    return digits.replace(/[:,]/gu, ".");
  }
  return numbers[language].get(w);
}

export const fold = (word: string) =>
  word
    .toLowerCase()
    .replace(/ß/gu, "ss")
    .replace(
      /[äöü]/gu,
      (c) => ({ ä: "a", ö: "o", ü: "u" })[c as "ä" | "ö" | "ü"],
    );
/** Letters to change, with two swapped neighbours counted once. */
export function letterDistance(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 3) return 9;
  let last: number[] = [];
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        row[j]! + 1,
        next[j - 1]! + 1,
        row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        next[j] = Math.min(next[j]!, last[j - 2]! + 1);
    }
    last = row;
    row = next;
  }
  return row[b.length]!;
}

function stems(language: Language, word: string) {
  const w = fold(word).replace(/'s?$/u, "");
  const out = new Set([w]);
  const add = (stem: string) => {
    if (stem.length > 1) for (const s of undouble(stem)) out.add(s);
  };
  if (language === "en") {
    for (const [end, put] of [
      [/(?:ies|ied|ier|iest|ily)$/u, "y"],
      [/s$/u, ""],
      [/es$/u, ""],
      [/ed$/u, ""],
      [/d$/u, ""],
      [/ing$/u, ""],
      [/ing$/u, "e"],
      [/er$/u, ""],
      [/r$/u, ""],
      [/est$/u, ""],
      [/st$/u, ""],
      [/ly$/u, ""],
      [/ly$/u, "le"],
      [/ves$/u, "f"],
      [/ves$/u, "fe"],
    ] as const)
      if (end.test(w)) add(w.replace(end, put));
    const plural = oddPlurals.get(w);
    if (plural) out.add(plural);
    return out;
  }
  // einreichen, einzureichen, eingereicht; machen, gemacht
  const inner =
    /^(ab|an|auf|aus|bei|ein|fest|fort|her|hin|los|mit|nach|statt|teil|vor|weg|weiter|wieder|zuruck|zusammen|zu)(?:ge|zu)(?=\p{L}{3})/u;
  for (const base of [
    w.replace(inner, "$1"),
    w.replace(/^ge(?=\p{L}{3})/u, ""),
    w.replace(/^(\p{L}{4,}en)zu(?=\p{L}{4})/u, "$1"),
    // bezweifeln, bezweifle
    w.replace(/e([lr])n$/u, "$1"),
  ])
    if (base !== w) {
      out.add(base);
      for (const s of germanStems(base)) out.add(s);
    }
  for (const s of germanStems(w)) out.add(s);
  return out;
}
const oddPlurals = new Map(
  "men:man women:woman children:child people:person feet:foot teeth:tooth mice:mouse hypotheses:hypothesis analyses:analysis crises:crisis criteria:criterion phenomena:phenomenon"
    .split(" ")
    .map((pair) => pair.split(":") as [string, string]),
);
function germanStems(w: string) {
  const out = new Set<string>();
  const add = (stem: string) => {
    if (stem.length > 1) for (const s of undouble(stem)) out.add(s);
  };
  for (const end of "e en er es em n s st t te ten tet test ere eren erer eres erem ste sten ster stes et est ern".split(
    " ",
  ))
    if (w.endsWith(end) && w.length - end.length > 2)
      add(w.slice(0, -end.length));
  return out;
}
/** Two forms of one word: go/went, Haus/Häuser, big/bigger. */
export function inflected(language: Language, a: string, b: string) {
  if (language === "en") {
    const x = englishReading(a),
      y = englishReading(b);
    if (x && y && x.verb === y.verb) return true;
  } else {
    const verbs = new Set(germanVerbForms(b).map((r) => r[0]));
    if (germanVerbForms(a).some((r) => verbs.has(r[0]))) return true;
    // schon, schön; zahlen, zählen: two words
    const known = (w: string) =>
      knownWord("de", w) || germanVerbForms(w).length > 0;
    if (
      a !== b &&
      fold(a) === fold(b) &&
      a.replace(/ß/gu, "ss") !== b.replace(/ß/gu, "ss") &&
      known(a) &&
      known(b)
    )
      return /^(?:mutter|bruder|vater|tochter|vogel|apfel|garten|laden|boden|ofen|mantel|nagel)/u.test(
        fold(a),
      );
  }
  const other = stems(language, b);
  return [...stems(language, a)].some((s) => other.has(s));
}
const families = [
  "good well better best",
  "bad badly worse worst",
  "person people",
  "this these",
  "that those",
  "much many more most",
  "gut besser beste besten bester bestes",
  "hoch hohe hohen hoher hohes hohem höher höchste höchsten",
  "nah näher nächste nächsten",
  "teuer teurer teure teuren teures teurem teuerste teuersten",
  "viel mehr meiste meisten",
  "gern gerne lieber liebsten",
].map((group) => new Set(group.split(" ")));
const endings = {
  en: /^(?:th|ment|tion|ion|ation|ness|al|ally|ful|fully|y|or|er|ity|ance|ence|able|ably|ous|ously|ic|ically|ist|ive|ively|ly)$/u,
  de: /^(?:ung|ungen|heit|keit|lich|liche[nmrs]?|ig|ige[nmrs]?|isch|ische[nmrs]?|er|erin|in|schaft|bar|sam|e|en|t|te)$/u,
} as const;
/** good/well, grow/growth, Freund/freundlich: one word family. */
export function sameFamily(language: Language, a: string, b: string) {
  if (families.some((f) => f.has(a) && f.has(b))) return true;
  const [short, long] = (
    a.length <= b.length ? [fold(a), fold(b)] : [fold(b), fold(a)]
  ) as [string, string];
  if (short.length < 4) return false;
  return [
    short,
    short.replace(/e$/u, ""),
    short.replace(/y$/u, "i"),
    short.replace(/e?n$/u, ""),
  ].some(
    (stem) =>
      stem.length > 2 &&
      long.startsWith(stem) &&
      endings[language].test(long.slice(stem.length)),
  );
}
