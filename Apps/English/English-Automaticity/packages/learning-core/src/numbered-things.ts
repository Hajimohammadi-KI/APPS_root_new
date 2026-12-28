import type { WritingIssue } from "./writing-rules";

// A number can count things or be the name of one thing: "in 5 classes" and
// "in class 5". A learner who writes "in 5 class" may mean either, so the
// plural is a guess. "other city" is open in the same way: another city or
// other cities.
type Support = "fa" | "de" | "en";

const oneByNumber = {
  en: /^(?:class|grade|year|floor|level|room|page|chapter|unit|lesson|step|stage|platform|gate|line|group|team|part|question|exercise|season|episode|row|lane|exit|zone|section|version|bus|flight)$/u,
  de: /^(?:Klasse|Stock|Stockwerk|Etage|Stufe|Zimmer|Raum|Seite|Kapitel|Lektion|Schritt|Gleis|Tor|Linie|Gruppe|Teil|Aufgabe|Übung|Staffel|Folge|Reihe|Spur|Ausfahrt|Zone|Abschnitt|Version|Bus|Semester|Woche|Runde|Platz)$/u,
};
const place = {
  en: /(?:^|\s)(?:in|on|at|from|to|of|until|since|by|into) (?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,3}) $/iu,
  de: /(?:^|\s)(?:in|im|ins|an|am|auf|aus|von|vom|bis|seit|zu|zum|ab) (?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|\d{1,3}) $/iu,
};
/** May this number be the name of one class, floor or page? */
export const nameOrCount = (
  language: "en" | "de",
  before: string,
  noun: string,
) => oneByNumber[language].test(noun) && place[language].test(before);

const severalOther =
  /(?:^|\s)(?:many|several|most|few|some|all|both|two|three|four|five|six|\d+|these|those|various|numerous) other $/iu;
const pluralAfter = /^ (?:(?:who|which|that) )?(?:are|were|have)(?!\p{L})/iu;
const singularAfter =
  /^ (?:(?:who|which|that) )?(?:is|was|has|does)(?!\p{L})/iu;
/** "other city" without a word that shows how many are meant. */
export const openOther = (before: string, after: string) =>
  /(?:^|\s)other (?:\p{Ll}+ )?$/iu.test(before) &&
  !severalOther.test(before) &&
  !pluralAfter.test(after);
const withArticle =
  /(?:^|[\s("'“‘[])(?:the|an|any|no|every|each|one|my|your|his|her|its|our|their|this|that|some|\p{L}+['’]s?) $/iu;

/** "or other city which is near": the verb shows that it is one city. */
export function anotherIssues(
  text: string,
  countable: (noun: string) => boolean,
  support: Support,
): WritingIssue[] {
  const found: WritingIssue[] = [];
  for (const m of text.matchAll(
    /(?<![\p{L}'’-])other (\p{Ll}+)(?![\p{L}'’-])/gu,
  )) {
    const before = text.slice(0, m.index);
    const after = text.slice(m.index + m[0].length);
    if (
      !countable(m[1]!) ||
      !singularAfter.test(after) ||
      withArticle.test(before) ||
      severalOther.test(before + "other ")
    )
      continue;
    found.push({
      start: m.index,
      end: m.index + 5,
      original: "other",
      replacement: "another",
      ruleId: "anotherEn",
      message: {
        fa: "فعل بعدی مفرد است، پس منظور یک چیز دیگر است. پیش از اسم مفرد another می‌آید و other پیش از اسم جمع: another city، other cities.",
        en: "The verb is singular, so you mean one more thing. Another goes with a singular noun and other with a plural: another city, other cities.",
        de: "Das Verb steht im Singular, also ist eine weitere Sache gemeint. Another steht vor einem Nomen im Singular, other vor dem Plural: another city, other cities.",
      }[support],
    });
  }
  return found;
}

/** The two readings, side by side, when only the writer can decide. */
export function numberQuestion(
  text: string,
  language: "en" | "de",
  countable: (noun: string) => string | undefined,
): { example: string; fa: string; en: string; de: string } | undefined {
  if (language === "en") {
    for (const m of text.matchAll(
      /(?<![\p{L}\d.,'’-])(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,3}) (\p{Ll}+)(?![\p{L}'’-])/giu,
    )) {
      const plural = countable(m[2]!);
      const before = text.slice(0, m.index) + m[1] + " ";
      if (!plural || !nameOrCount("en", before, m[2]!)) continue;
      const lead = /(\p{L}+) $/u
        .exec(text.slice(0, m.index))![1]!
        .toLowerCase();
      return {
        example: `${lead} ${m[2]} ${m[1]} · ${lead} ${m[1]} ${plural}`,
        fa: "عدد شمارهٔ آن است یا تعدادش؟ برای شماره، عدد بعد از اسم می‌آید. برای تعداد، اسم را جمع ببند.",
        en: "Does the number name one of them or count them? A number that names it follows the noun. After a number that counts, the noun is plural.",
        de: "Nennt die Zahl eine bestimmte Nummer oder zählt sie? Als Nummer steht sie hinter dem Nomen. Zählt sie, steht das Nomen im Plural.",
      };
    }
    for (const m of text.matchAll(
      /(?<![\p{L}'’-])other (\p{Ll}+)(?![\p{L}'’-])/gu,
    )) {
      const plural = countable(m[1]!);
      const before = text.slice(0, m.index);
      const after = text.slice(m.index + m[0].length);
      if (
        !plural ||
        withArticle.test(before) ||
        !/^(?:\s*[.,;!?]|$| (?:and|or|but|because|so|in|on|at|for|from|with|to|when|if|near)(?!\p{L}))/u.test(
          after,
        ) ||
        !openOther(before + "other ", after)
      )
        continue;
      return {
        example: `another ${m[1]} · other ${plural}`,
        fa: "یکی دیگر منظورت است یا چند تای دیگر؟ برای یکی another با اسم مفرد می‌آید. برای چند تا other با اسم جمع می‌آید.",
        en: "Do you mean one more or several? Another goes with a singular noun, other with a plural.",
        de: "Meinst du eine weitere Sache oder mehrere? Another steht vor dem Singular, other vor dem Plural.",
      };
    }
    return;
  }
  for (const m of text.matchAll(
    /(?<![\p{L}\d.,-])(zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|\d{1,3}) (\p{Lu}\p{Ll}+)(?![\p{L}-])/gu,
  )) {
    const plural = countable(m[2]!);
    if (
      !plural ||
      plural === m[2] ||
      !nameOrCount("de", text.slice(0, m.index) + m[1] + " ", m[2]!)
    )
      continue;
    return {
      example: `${m[2]} ${m[1]} · ${m[1]} ${plural}`,
      fa: "عدد شمارهٔ آن است یا تعدادش؟ برای شماره بنویس Klasse 5 یا in der 5. Klasse. برای تعداد، اسم را جمع ببند.",
      en: "Does the number name one of them or count them? For the number write Klasse 5 or in der 5. Klasse. To count, use the plural.",
      de: "Nennt die Zahl eine bestimmte Nummer oder zählt sie? Als Nummer heißt es Klasse 5 oder in der 5. Klasse. Zählt sie, steht das Nomen im Plural.",
    };
  }
  // "…, dass diese Aufgabe schwer sind": diese goes with one and with several.
  for (const m of text.matchAll(
    /(?:^|[.!?] |(?<![\p{L}-])(?:dass|weil|ob|wenn|obwohl|und|aber|denn) )([Dd]iese) (?:(\p{Ll}+)e )?(\p{Lu}\p{Ll}+) ((?:\p{Ll}+ ){0,5}?)(sind|waren|haben|hatten|werden|wurden|können|müssen)(?![\p{L}-])(?! (?:ich|wir|sie|ihr|die|alle|viele|einige|manche|meine|deine|seine|ihre|unsere|\p{Lu}))/gu,
  )) {
    const [, , adjective, noun, middle, verb] = m;
    const plural = countable(noun!);
    // "Diese Woche sind viele krank", "Diese Arbeit können nur Ärzte machen":
    // somebody else is the subject.
    const rest =
      middle + /^[^.!?,;:]*/u.exec(text.slice(m.index + m[0].length))![0];
    if (
      !plural ||
      plural === noun ||
      /^(?:Woche|Nacht|Stunde|Minute|Saison|Sekunde)$/u.test(noun!) ||
      // "Diese Arbeit muss heute erledigt werden": the clause has its verb.
      /(?:^| )(?:ist|war|wäre|hat|hatte|hätte|wird|wurde|würde|kann|konnte|könnte|muss|musste|müsste|soll|sollte|will|wollte|darf|durfte|dürfte|mag|möchte|braucht?e?|lässt|ließ|scheint|schien) /u.test(
        middle!,
      ) ||
      /\p{Lu}|(?:^| )(?:ich|wir|sie|ihr|die|alle|viele|einige|manche|wenige|mehrere|beide|andere|meine|deine|seine|ihre|unsere|zwei|drei|vier|fünf)(?![\p{L}])/u.test(
        rest,
      )
    )
      continue;
    const one = {
      sind: "ist",
      waren: "war",
      haben: "hat",
      hatten: "hatte",
      werden: "wird",
      wurden: "wurde",
      können: "kann",
      müssen: "muss",
    }[verb!];
    const [single, several] = adjective
      ? [adjective + "e ", adjective + "en "]
      : ["", ""];
    return {
      example: `diese ${single}${noun} ${one} · diese ${several}${plural} ${verb}`,
      fa: "یکی منظورت است یا چند تا؟ diese با مفرد مؤنث و با جمع می‌آید. اسم و فعل باید هر دو مفرد یا هر دو جمع باشند.",
      en: "Do you mean one or several? Diese goes with a feminine singular and with a plural. Noun and verb have to show the same number.",
      de: "Meinst du eine Sache oder mehrere? Diese steht vor dem femininen Singular und vor dem Plural. Nomen und Verb müssen dieselbe Zahl zeigen.",
    };
  }
}
