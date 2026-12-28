import { germanPlural, germanPluralDative } from "./german-noun-review";
import type { WritingIssue } from "./writing-rules";
import { anotherIssues, nameOrCount } from "./numbered-things";

// "drei Buch", "viele Freund", "two orange", "many book": a number above one
// needs the plural. Only nouns with a known plural count, and only where the
// noun ends its group: "two book shops" and "zwei Glas Wein" stay as they are.
type Support = "fa" | "de" | "en";
const reasons = {
  en: {
    en: (n: string) => `After ${n} this noun stands in the plural.`,
    de: (n: string) => `Nach ${n} steht dieses Nomen im Plural.`,
    fa: (n: string) => `بعد از ${n} این اسم جمع می‌آید.`,
  },
  de: {
    en: (n: string) => `After ${n} this noun stands in the plural.`,
    de: (n: string) => `Nach ${n} steht dieses Nomen im Plural.`,
    fa: (n: string) => `بعد از ${n} این اسم به شکل جمع می‌آید.`,
  },
  dative: {
    en: (n: string) =>
      `After ${n} this noun stands in the plural, here in the dative.`,
    de: (n: string) => `Nach ${n} steht dieses Nomen im Plural, hier im Dativ.`,
    fa: (n: string) =>
      `بعد از ${n} این اسم جمع است و اینجا در حالت داتیو می‌آید.`,
  },
};
/** Labels such as Zimmer drei or chapter two are no counts. */
const label =
  /(?:Zimmer|Seite|Kapitel|Nummer|Nr\.|Gleis|Linie|Klasse|Teil|Aufgabe|Übung|Raum|Haus|Level|Stufe|Platz|Tisch|number|chapter|page|room|level|part|unit|lesson|grade|line|class|table|step|type|section|bus|flight|platform|gate|group) $/iu;

// zwei Glas Wein, drei Mann, fünf Blatt: a measure keeps its singular.
const measure =
  /^(?:Mann|Glas|Bier|Kaffee|Tee|Saft|Wein|Fuß|Salat|Brot|Eis|Wasser|Sack|Satz|Stock|Schritt|Kuchen|Ei|Fisch|Käse|Suppe|Pizza|Ball|Bund|Prozent|Papier|Holz|Licht|Feuer)$/u;
// "viele Zeit" stands for viel Zeit, and "einige Zeit" is correct.
const mass =
  /^(?:Zeit|Freizeit|Arbeit|Hilfe|Miete|Freiheit|Angst|Freude|Geduld|Kraft|Energie|Liebe|Ruhe|Musik|Kleidung|Erfahrung|Information|Übung|Mühe|Erholung|Bewegung|Unterstützung|Werbung|Bildung|Ausbildung|Verantwortung|Aufmerksamkeit|Bedeutung|Entfernung|Aufregung|Schokolade|Milch|Butter|Luft|Sonne|Post|Medizin|Heimat|Gefahr|Kritik|Gewalt|Urlaub|Besuch|Kontakt|Unterricht|Streit|Raum|Platz|Rat|Erfolg|Einfluss|Druck|Wert|Sinn|Strom|Verkehr|Text|Zucker|Reis|Schnee|Regen|Wind|Sport|Spaß|Stress|Geld|Glück|Gemüse|Obst|Fleisch|Wetter|Interesse|Verständnis|Vertrauen|Training)$/u;
const modifier =
  /^(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|mein|meine|meinen|dein|deine|sein|seine|seinen|ihr|ihre|ihren|unser|unsere|unseren|eure|keine|keinen|diese|diesen|jede|jeden|viele|alle|andere|in|an|von|gegen|ohne|neben|wegen|zwischen|gerne|heute|alleine|bitte|habe|haben|hatte|werden|wollen|können|müssen|sollen|sehen|gehen)$/u;
const dative =
  /\b(?:mit|bei|von|aus|nach|zu|seit) (?:(?:de[nrm]|diesen|\p{Ll}{2,}en) )?$/iu;
const twoWay =
  /\b(?:in|an|auf|unter|über|hinter|neben|zwischen|vor) (?:\p{Ll}+ )?$/iu;

function german(text: string, support: Support) {
  const found: WritingIssue[] = [];
  // Match the quantity independently of case, then read the adjective and
  // noun strictly. On some engines /iu reads "Stunde lang" as an adjective
  // plus a noun. That drops the count and its explanation. Keep offsets in
  // the original text so repeated quantities stay attached to their nouns.
  for (const m of text.matchAll(
    /(?<![\p{L}\d.,:-])(?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|viele|einige|mehrere|[2-9]|[1-9]\d)(?= )/giu,
  )) {
    const number = m[0];
    const group = /^ ((?:\p{Ll}+en? )?)(\p{Lu}\p{Ll}+)(?![\p{L}-])/u.exec(
      text.slice(m.index + number.length),
    );
    if (!group) continue;
    const quality = group[1]!;
    const noun = group[2]!;
    const end = m.index + number.length + group[0].length;
    const before = text.slice(0, m.index);
    const after = text.slice(end);
    if (!quality && nameOrCount("de", before + number + " ", noun)) continue;
    if (measure.test(noun) || label.test(before) || /^ \p{Lu}/u.test(after))
      continue;
    if (mass.test(noun) && !/^(?:zwei|drei|vier|fünf|sechs)$/iu.test(number))
      continue;
    // "Der drei Bus fährt": der dritte Bus. After an article only a plural
    // verb shows that several are meant.
    if (
      /(?:^|\s)(?:der|die|das|dem|den|des|mein|meine|dein|deine|sein|seine|ihr|ihre|unser|unsere) $/iu.test(
        before,
      ) &&
      !/^ (?:sind|waren|haben|hatten|werden|wurden|\p{Ll}{2,}en)(?![\p{L}])/u.test(
        after,
      )
    )
      continue;
    const added = quality.trim();
    if (modifier.test(added)) continue;
    // mehrere neue Bücher, but mit mehreren neuen Büchern
    if (added && /n$/u.test(added) !== dative.test(before)) continue;
    const plural = germanPlural(noun);
    if (!plural || plural === noun) continue;
    const given = germanPluralDative(plural);
    const isDative = dative.test(before);
    if (!isDative && twoWay.test(before) && given !== plural) continue;
    const start = end - noun.length;
    found.push({
      start,
      end,
      original: noun,
      replacement: isDative ? given : plural,
      ruleId: "numberPluralDe",
      message: (isDative && given !== plural ? reasons.dative : reasons.de)[
        support
      ](number.toLowerCase()),
    });
  }
  return found;
}

const things = new Map<string, string>();
for (const word of "book apple banana egg friend brother sister cousin uncle aunt cat dog bird horse animal car bike train plane house flat apartment room chair table bed lamp pen pencil bag phone computer job question answer mistake error problem idea reason word sentence text language country day week month year hour minute lesson course exercise picture photo film movie song game shop store restaurant hotel ticket letter email message shirt shoe sock hat jacket flower tree cup bottle key window door teacher student doctor neighbour neighbor colleague boy girl son daughter parent orange tomato potato box watch class bus glass sandwich city family party baby story hobby library activity university company person child man woman tooth foot knife".split(
  " ",
))
  things.set(
    word,
    {
      person: "people",
      child: "children",
      man: "men",
      woman: "women",
      tooth: "teeth",
      foot: "feet",
      knife: "knives",
      tomato: "tomatoes",
      potato: "potatoes",
    }[word] ??
      (/(?:s|x|ch|sh)$/u.test(word)
        ? word + "es"
        : /[^aeiou]y$/u.test(word)
          ? word.slice(0, -1) + "ies"
          : word + "s"),
  );
const quality =
  "(?:big|small|new|old|good|bad|young|nice|different|beautiful|little|red|blue|green|black|white|important|interesting|difficult|easy|short|long|expensive|cheap)";

function english(text: string, support: Support) {
  const found: WritingIssue[] = [];
  for (const m of text.matchAll(
    new RegExp(
      "(?<![\\p{L}\\d.,:'’-])(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|many|several|[2-9]|[1-9]\\d) (?:" +
        quality +
        " )?([a-z]+)(?![\\p{L}'’-])",
      "giu",
    ),
  )) {
    const [whole, number, noun] = m as unknown as [string, string, string];
    const plural = things.get(noun);
    const before = text.slice(0, m.index);
    const after = text.slice(m.index + whole.length);
    if (!plural || label.test(before)) continue;
    if (
      nameOrCount(
        "en",
        text.slice(0, m.index + whole.length - noun.length),
        noun,
      )
    )
      continue;
    const ends = /^\s*(?:$|[.,;:!?)])/u.test(after);
    // "Several question whether …": a verb. After has, with or for it is a noun.
    if (
      /^(?:question|answer|watch|phone|text|email|book|picture|film|shop|store|box|dress|bus|party|exercise|reason|train|mistake|word|cup|bottle)$/u.test(
        noun,
      ) &&
      !/(?:^|\s)(?:has|have|had|is|are|was|were|be|get|gets|got|buy|buys|bought|read|reads|see|sees|saw|need|needs|want|wants|wrote|write|writes|take|takes|took|make|makes|made|know|knows|knew|ask|asks|asked|find|found|give|gave|gives|with|for|of|in|on|at|from|to|about|by|love|like|likes|loves|visit|visited|open|opened|lost|sell|sold|clean|use|used|own|owns|bring|brought) (?:(?:only|just|about|over|too|so|not|me|him|her|us|them|you|the|these|those|my|his|their|our|your) )?$/iu.test(
        before,
      )
    )
      continue;
    // "two orange and three blue shirts", "two watch the door"
    if (
      /^(?:orange|watch|answer|question|text|email|phone)$/u.test(noun) &&
      !ends
    )
      continue;
    // The day, the week and the year also measure: a two week course.
    if (
      !ends &&
      !/^ (?:and|or|but|because|so|in|on|at|for|from|with|to|that|who|which|are|were|have|yesterday|today|ago|later|every|now|there|here|when|near|about)\b/u.test(
        after,
      )
    )
      continue;
    if (
      /\b(?:a|an|the|this|that|his|her|my|our|their|your|its)$/iu.test(
        before.trimEnd(),
      ) &&
      /^(?:day|week|month|year|hour|minute|person|man|door|room)$/u.test(
        noun,
      ) &&
      !ends
    )
      continue;
    const start = m.index + whole.length - noun.length;
    found.push({
      start,
      end: start + noun.length,
      original: noun,
      replacement: plural,
      ruleId: "numberPluralEn",
      message: reasons.en[support](number.toLowerCase()),
    });
  }
  return found;
}

/** The plural of an everyday English noun that can be counted. */
export const pluralThing = (noun: string) => things.get(noun);

export const countedNouns = (
  text: string,
  language: "en" | "de",
  support: Support,
): WritingIssue[] =>
  text.length > 2400
    ? []
    : language === "de"
      ? german(text, support)
      : [
          ...english(text, support),
          ...anotherIssues(text, (noun) => things.has(noun), support),
        ];
