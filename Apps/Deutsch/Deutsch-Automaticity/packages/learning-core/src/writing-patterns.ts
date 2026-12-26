import type { WritingIssue } from "./writing-rules";
import { everydayEnglish, everydayGerman } from "./everyday-patterns";

export type Rule = readonly [
  RegExp,
  string,
  string,
  (word: string, match: RegExpMatchArray) => string | undefined,
];
const form = (forms: Readonly<Record<string, string>>) => (word: string) =>
  Object.hasOwn(forms, word) ? forms[word] : undefined;
const participles: Readonly<Record<string, string>> = {
  went: "gone",
  took: "taken",
  wrote: "written",
  came: "come",
  gave: "given",
  chose: "chosen",
  began: "begun",
  did: "done",
  drove: "driven",
  ate: "eaten",
  knew: "known",
  drank: "drunk",
};
// Use one finite lexicon for incomplete drafts and for exact corrections.
export const modalBases = {
  en: new Map(
    Object.entries({
      finds: "find",
      checks: "check",
      explains: "explain",
      searches: "search",
    }),
  ),
  de: new Map(
    Object.entries({
      sucht: "suchen",
      findet: "finden",
      macht: "machen",
      prüft: "prüfen",
      erklärt: "erklären",
    }),
  ),
};
const english: Rule[] = [
  // A pronoun and an actual modal distinguish the verb from nouns like "can checks".
  [
    /^(?:(?:Then|Now|Today) (?:I|we|you|he|she|they|it)|I|We|You|He|She|They|It) (?:can|could|must|should|will|would|may|might) (?:not )?([a-z]+)(?= |$)/u,
    "EN_MODAL_BASE",
    "Use the base form of the verb after a modal.",
    (word) => modalBases.en.get(word),
  ],
  [
    /^(?:I|We|They|You) (goes|comes|works|speaks|wants|plays|lives|needs|enjoys|likes|studies|watches|teaches|learns|writes|drinks|eats|tries|takes|sleeps|knows|makes|looks|uses|runs|thinks|believes)(?= |$)/u,
    "EN_BASE_AGREEMENT",
    "With I, we, they or you, use the base form in the simple present.",
    (word) =>
      /ies$/u.test(word)
        ? word.slice(0, -3) + "y"
        : /(?:go|ch)es$/u.test(word)
          ? word.slice(0, -2)
          : word.slice(0, -1),
  ],
  [
    /^I (is|are)(?= |$)/u,
    "EN_BE_AGREEMENT",
    "In the present, use am with I.",
    () => "am",
  ],
  [
    /^(?:He|She|It) (are|am)(?= |$)/u,
    "EN_BE_AGREEMENT",
    "In the present, use is with a third-person singular subject.",
    () => "is",
  ],
  [
    /^(?:They|We|You) (is|am|was)(?= |$)/u,
    "EN_BE_AGREEMENT",
    "Use are in the present and were in the past with this subject.",
    (word) => (word === "was" ? "were" : "are"),
  ],
  [
    /^(?:(?:I|We|They|You) have|(?:He|She|It) has) (?:already |never |just |not )?(went|took|wrote|came|gave|chose|began|did|drove|ate|knew|drank)(?= |$)/u,
    "EN_PRESENT_PERFECT",
    "Use the past participle after have or has in the present perfect.",
    (word) => participles[word],
  ],
  [
    /^I (am agree)(?= with | that | on |$)/u,
    "EN_AGREE",
    "Agree is a verb and follows the subject directly.",
    () => "agree",
  ],
  // Limit agreement to plain, sentence-initial declaratives. A subordinate
  // subject may legitimately have the base form ("I insist that she go").
  // In "she need only ask" and "it need not follow", modal need
  // has neither third-person -s nor a following to-infinitive.
  [
    /^(?:He|She|It) (go|work|live|want|like|speak|study|play|need(?! (?:not|never|only|hardly|scarcely|merely|just|no longer|neither)\b)|know|eat|drink|watch|enjoy|learn|come|take|write|drive|teach|walk|sleep|try|make|understand|seem|prefer|visit|run|use|travel|depend|look|start|finish|say|think|believe)(?= |$)/u,
    "EN_PRESENT_S",
    "With he, she or it in a simple present statement, add -s or -es to the verb.",
    (word) =>
      word === "go" || /(?:ch|sh)$/u.test(word)
        ? word + "es"
        : /[^aeiou]y$/u.test(word)
          ? word.slice(0, -1) + "ies"
          : word + "s",
  ],
  [
    /^(?:He|She|It) (do not|don['’]t) (?=[a-z])/u,
    "EN_DO_AGREEMENT",
    "With he, she or it, use does not and a base verb.",
    (word) => word.replace("do", "does"),
  ],
  [
    /^(?:I|He|She|It|We|You|They) (?:can|could|will|would|must|should|might|may) (?:not )?(speaks|goes|went|comes|plays|eats|drinks|knows|likes|takes|tries|has|does|lives|drives|writes|studies|makes|needs|wants|learns|works|sleeps|understands)(?= |$)/u,
    "EN_MODAL_BASE",
    "After a modal verb, use the base form without a third-person ending.",
    form({
      speaks: "speak",
      goes: "go",
      went: "go",
      comes: "come",
      plays: "play",
      eats: "eat",
      drinks: "drink",
      knows: "know",
      likes: "like",
      takes: "take",
      tries: "try",
      has: "have",
      does: "do",
      lives: "live",
      drives: "drive",
      writes: "write",
      studies: "study",
      makes: "make",
      needs: "need",
      wants: "want",
      learns: "learn",
      works: "work",
      sleeps: "sleep",
      understands: "understand",
    }),
  ],
  [
    /^(?:(?:I|We|They|You) look|(?:He|She) looks|(?:I am|I'm|We are|We're|They are|He is|She is) looking) forward to (hear|meet|see|receive|discuss|visit|work|speak|learn|read|join|attend|welcome|talk)(?= |$)/u,
    "EN_FORWARD_TO",
    "In look forward to, to is a preposition. A following verb takes the -ing form.",
    (word) => (word === "see" ? word : word.replace(/e$/u, "")) + "ing",
  ],
  [
    /^(Despite of) (?=the |a |an |this |these |our |my |his |her |their |its |being |having )/u,
    "EN_DESPITE",
    "Use despite directly before the noun phrase, or use in spite of.",
    () => "Despite",
  ],
  [
    /^Had (?:I|we|they|you|she|he) (knew|went|took|wrote|saw|came|gave|chose|forgot|spoke|began|did|drove|ate)(?= |,)(?=[^,]*, (?:I|we|they|you|he|she|it) (?:would|might|could) (?:not )?have )/u,
    "EN_INVERTED_IF",
    "In an inverted past condition, place the past participle after had and the subject.",
    form({
      knew: "known",
      went: "gone",
      took: "taken",
      wrote: "written",
      saw: "seen",
      came: "come",
      gave: "given",
      chose: "chosen",
      forgot: "forgotten",
      spoke: "spoken",
      began: "begun",
      did: "done",
      drove: "driven",
      ate: "eaten",
    }),
  ],
];
const german: Rule[] = [
  // A final finite verb is only replaceable inside this complete, single-clause
  // modal frame. Do not infer the actor or rewrite a nested relative clause.
  [
    /^(?:(?:Dann|Jetzt|Heute|Morgen|Danach|Deshalb) (?:(?:kann|muss|will|darf|soll|möchte) (?:ich|er|sie|es)|(?:können|müssen|wollen|dürfen|sollen|möchten) (?:wir|sie|Sie)|(?:kannst|musst|willst|darfst|sollst|möchtest) du)|(?:Ich|Er|Sie|Es) (?:kann|muss|will|darf|soll|möchte)|(?:Wir|Sie) (?:können|müssen|wollen|dürfen|sollen|möchten)|Du (?:kannst|musst|willst|darfst|sollst|möchtest)) (?:jetzt |noch |heute |nicht )?(?:(?:den Fehler|eine Lösung|die Lösung|das Problem|die Kante|das Ergebnis|die Daten|den Text|die Aufgabe|das Modell|es|das) )?(?:noch einmal |genauer )?([a-zäöüß]+)$/u,
    "DE_MODAL_BASE",
    "Nach dem Modalverb steht das Vollverb hier im Infinitiv am Satzende.",
    (word) => modalBases.de.get(word),
  ],
  [
    /^Wir (bin|bist|ist|seid|hat|hast|habe|habt|geht|kommt|wohnt|arbeitet|lernt|macht|spielt)(?= |$)/u,
    "DE_PERSON",
    "Mit wir steht das Verb in der ersten Person Plural.",
    form({
      bin: "sind",
      bist: "sind",
      ist: "sind",
      seid: "sind",
      hat: "haben",
      hast: "haben",
      habe: "haben",
      habt: "haben",
      geht: "gehen",
      kommt: "kommen",
      wohnt: "wohnen",
      arbeitet: "arbeiten",
      lernt: "lernen",
      macht: "machen",
      spielt: "spielen",
    }),
  ],
  [
    /^Du (bin|ist|sind|seid|hat|haben|habe|habt|geht|gehen|kommt|kommen|wohnt|wohnen|arbeitet|arbeiten|lernt|lernen|macht|machen|spielt|spielen)(?= |$)/u,
    "DE_PERSON",
    "Mit du steht das Verb in der zweiten Person Singular.",
    form({
      bin: "bist",
      ist: "bist",
      sind: "bist",
      seid: "bist",
      hat: "hast",
      haben: "hast",
      habe: "hast",
      habt: "hast",
      geht: "gehst",
      gehen: "gehst",
      kommt: "kommst",
      kommen: "kommst",
      wohnt: "wohnst",
      wohnen: "wohnst",
      arbeitet: "arbeitest",
      arbeiten: "arbeitest",
      lernt: "lernst",
      lernen: "lernst",
      macht: "machst",
      machen: "machst",
      spielt: "spielst",
      spielen: "spielst",
    }),
  ],
  [
    // Es can fill the first position before a plural subject ("Es kommen
    // zwei Gäste"). Only repair unambiguous singular contexts after Es.
    /^(?:Er|Es(?= (?:bin|bist|hast)\b| sind (?:sehr |zu |heute |schon |noch )?(?:kalt|warm|sonnig|spät|früh|heiß|dunkel|hell|windig|schön|wichtig|richtig|falsch)$)) (bin|bist|sind|hast|haben|gehen|kommen|wohnen|arbeiten|lernen|machen|spielen)(?= |$)/u,
    "DE_PERSON",
    "Mit er oder es steht das Verb in der dritten Person Singular.",
    form({
      bin: "ist",
      bist: "ist",
      sind: "ist",
      hast: "hat",
      haben: "hat",
      gehen: "geht",
      kommen: "kommt",
      wohnen: "wohnt",
      arbeiten: "arbeitet",
      lernen: "lernt",
      machen: "macht",
      spielen: "spielt",
    }),
  ],
  [
    /^Ich (bin) (?:gestern |heute |schon |gerade )?(?:einen Fehler gemacht|meine Hausaufgaben gemacht|Deutsch gelernt|das Buch gelesen|einen Brief geschrieben|einen Apfel gegessen|Kaffee getrunken)$/u,
    "DE_HAVE_PERFECT",
    "Dieses Verb mit direktem Objekt bildet das Perfekt mit haben.",
    () => "habe",
  ],
  [
    /^Ich (gehen|geht|kommen|kommt|machen|macht|lernen|lernt|arbeiten|arbeitet|wohnen|wohnt|spielen|spielt|brauchen|braucht|haben|hat|hast|sind|ist|bist|können|kannst|wollen|willst|müssen|musst)(?= |$)/u,
    "DE_ICH_FORM",
    "Im Hauptsatz muss die Verbform zum Subjekt ich passen.",
    form({
      gehen: "gehe",
      geht: "gehe",
      kommen: "komme",
      kommt: "komme",
      machen: "mache",
      macht: "mache",
      lernen: "lerne",
      lernt: "lerne",
      arbeiten: "arbeite",
      arbeitet: "arbeite",
      wohnen: "wohne",
      wohnt: "wohne",
      spielen: "spiele",
      spielt: "spiele",
      brauchen: "brauche",
      braucht: "brauche",
      haben: "habe",
      hat: "habe",
      hast: "habe",
      sind: "bin",
      ist: "bin",
      bist: "bin",
      können: "kann",
      kannst: "kann",
      wollen: "will",
      willst: "will",
      müssen: "muss",
      musst: "muss",
    }),
  ],
  [
    /^(?:Ich (?:möchte|habe|sehe|kaufe|brauche|suche|kenne)|Wir (?:möchten|haben|sehen|kaufen|brauchen|suchen|kennen)|(?:Er|Sie) (?:möchte|hat|sieht|kauft|braucht|sucht|kennt)) (ein|kein|mein|dein|sein|ihr) (?=(?:Hund|Mann|Freund|Bruder|Apfel|Stift|Tisch|Stuhl|Termin|Kurs|Arzt|Lehrer|Computer|Film|Kaffee|Zug|Pass|Garten|Job|Sohn|Schlüssel|Rucksack|Bleistift|Fehler)$)/u,
    "DE_OBJECT_ACC",
    "Das direkte Objekt steht hier im Akkusativ. Das maskuline Artikelwort endet im Singular auf -en.",
    (word) => word + "en",
  ],
  [
    /^Ich (?:kann|soll|darf|will|muss|möchte) (?:heute |gut |nicht |morgen )?(gehe|komme|lerne|spreche|mache|spiele|arbeite|lese|esse|trinke|bleibe|schreibe|schlafe|fahre)$/u,
    "DE_MODAL_BASE",
    "Nach dem Modalverb steht der Infinitiv am Satzende.",
    (word) => word + "n",
  ],
  [
    /(?:^|, )(?:dass|weil|obwohl|wenn) (?:wir|sie) ((?:sollten|können|müssen|wollen|sollen|dürfen|könnten|müssten) (?:jetzt |bald |unbedingt |gemeinsam |nicht |heute |morgen )?(?:handeln|helfen|bleiben|warten|reagieren|lernen|kommen|gehen|arbeiten|beginnen|entscheiden|zustimmen|eingreifen|umdenken|sparen|verhandeln|teilnehmen))$/u,
    "DE_MODAL_FINAL",
    "Im eingeleiteten Nebensatz steht das finite Modalverb hier nach dem Infinitiv.",
    (word) => word.slice(word.indexOf(" ") + 1) + " " + word.split(" ")[0],
  ],
  [
    /^(Hätte(?= (?:ich|er|sie) )|Hättest(?= du )|Hätten(?= (?:wir|sie|Sie) )) (?:ich|du|er|sie|wir|Sie) (?:doch |nur )?(?:früher |später |rechtzeitig |pünktlich |gestern )?(?:angekommen|gekommen|gegangen|geblieben|aufgestanden|abgereist|eingeschlafen|zurückgekehrt), (?:hätte|hättest|hätten|wäre|wären|wärst|würde|würden) /u,
    "DE_PAST_CONDITION",
    "Diese Verben bilden das Perfekt mit sein. In dieser irrealen Bedingung steht daher eine Form von wäre.",
    form({ Hätte: "Wäre", Hättest: "Wärst", Hätten: "Wären" }),
  ],
];

// Corrections never cross punctuation, line breaks or a quoted example.
// Capture group one always identifies exactly the characters being edited.
export function sentencePatterns(
  text: string,
  language: "en" | "de",
): WritingIssue[] {
  const result: WritingIssue[] = [];
  if (/["„“”«»‹›‘\x60]|(?:^|\s)['’]|['’](?:\s|$)/u.test(text)) return result;
  for (const sentence of text.matchAll(/(?:^|[.!?]\s+)([^.!?\n\r]+)/gu)) {
    const clause = sentence[1]!.trim();
    const start = sentence.index + sentence[0].indexOf(clause);
    for (const [pattern, ruleId, message, replace] of language === "en"
      ? [...english, ...everydayEnglish]
      : [...german, ...everydayGerman]) {
      const found = pattern.exec(clause);
      if (!found) continue;
      const original = found[1]!;
      const replacement = replace(original, found);
      if (!replacement || replacement === original) continue;
      const offset = start + found.index + found[0].lastIndexOf(original);
      result.push({
        start: offset,
        end: offset + original.length,
        original,
        replacement,
        message,
        ruleId,
      });
    }
  }
  return result;
}
