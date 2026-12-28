import { germanPerson, weakMasculine } from "./everyday-nouns";
import {
  germanPlural,
  nounGender,
  onlyPlural,
  samePlural,
} from "./german-noun-review";
import { germanVerbForms } from "./german-verb-table";
import type { WritingIssue } from "./writing-rules";

// "Mein Schwester arbeitet hier", "Das Kinder spielen im Garten": the noun
// stands right before its verb at the start of the sentence, so it is the
// subject. An article that fits this noun in no case at all can then only
// become the nominative form. Every other article may be another case.
type Support = "fa" | "de" | "en";
type Kind = "m" | "f" | "n" | "p";
const strong: Record<Kind, string> = { m: "er", f: "e", n: "es", p: "e" };
const definite: Record<Kind, string> = {
  m: "der",
  f: "die",
  n: "das",
  p: "die",
};
const nominative = (article: string, kind: Kind): string | undefined => {
  if (/^(?:der|die|das)$/u.test(article)) return definite[kind];
  const pointing = /^(dies|jed)(?:er|e|es)$/u.exec(article)?.[1];
  if (pointing)
    return pointing === "jed" && kind === "p"
      ? undefined
      : pointing + strong[kind];
  const own =
    /^(ein|kein|mein|dein|sein|ihr|unser)e?$/u.exec(article)?.[1] ??
    (/^eue?re?$/u.test(article) ? "euer" : undefined);
  if (!own || (own === "ein" && kind === "p")) return;
  const long = own === "euer" ? "eure" : own + "e";
  return kind === "f" || kind === "p" ? long : own;
};
/** Forms that exist for this noun in some case: der Frau, den Kinder(n). */
const possible = (article: string, kind: Kind) =>
  article === nominative(article, kind) ||
  (kind === "f" && /^(?:der|dieser|jeder)$/u.test(article)) ||
  (kind === "p" && /^(?:der|dieser)$/u.test(article));

// "Dem Kind gefällt das", "Dem Kind ist kalt": these start with a dative.
const dativeVerb =
  /^(?:gefallen|gehören|fehlen|helfen|schmecken|passen|danken|antworten|folgen|gratulieren|schaden|vertrauen|begegnen|gelingen|passieren|geschehen|reichen|glauben|nützen|drohen|genügen|gedenken|bedürfen)$/u;
const feeling =
  /^(?:sehr |so |zu |immer |oft |heute |nicht )?(?:kalt|warm|heiß|schlecht|übel|langweilig|schwindlig|schwindelig|wichtig|egal|klar|bewusst|recht|peinlich|möglich|bekannt)\b/u;
const animal = /^(?:Hund|Kater|Vogel|Hase|Löwe|Bär|Tiger|Fisch)$/u;
const wants =
  /^(?:haben|kaufen|mögen|lieben|brauchen|bekommen|wollen|möchten)$/u;
// "Dem Kind schenkt die Oma ein Buch": somebody else may be giving.
const gives =
  /^(?:geben|schenken|bringen|schicken|sagen|zeigen|erzählen|erklären|kaufen|leihen|schreiben|bleiben|tun|kochen|machen|holen|lesen)$/u;
// der Leiter and die Leiter are different things.
const twoGenders =
  /^(?:Teil|See|Band|Leiter|Steuer|Tor|Gehalt|Verdienst|Kunde|Erbe|Messer|Schild|Kiefer|Mark|Bund|Moment|Bauer|Flur|Junge|Militär|Pack|Weise|Filter|Joghurt|Virus|Laptop|Blog|Meter|Liter|Cola|E-Mail|Event|Service|Match|Prospekt|Download|Paar|Heide|Golf|Otter|Hut|Tau|Reis)$/u;

const names: Record<Kind, readonly [fa: string, de: string, en: string]> = {
  m: ["مذکر", "maskulin", "masculine"],
  f: ["مؤنث", "feminin", "feminine"],
  n: ["خنثی", "neutral", "neuter"],
  p: ["جمع", "Plural", "plural"],
};
function explain(noun: string, kind: Kind, to: string, support: Support) {
  const [fa, de, en] = names[kind];
  if (support === "fa")
    return kind === "p"
      ? `${noun} اینجا جمع و فاعل جمله است؛ پس ${to} می‌آید.`
      : `${noun} ${fa} و فاعل جمله است؛ پس در حالت نومیناتیو ${to} می‌آید.`;
  if (support === "de")
    return kind === "p"
      ? `${noun} steht im Plural und ist das Subjekt. Deshalb heißt es ${to}.`
      : `${noun} ist ${de} und das Subjekt. Im Nominativ heißt es deshalb ${to}.`;
  return kind === "p"
    ? `${noun} is plural and the subject here, so the form is ${to}.`
    : `${noun} is ${en} and the subject here. The nominative form is ${to}.`;
}

const several = {
  fa: (a: string, v: string, n: string, to: string) =>
    `«${a}» و «${v}» هر دو جمع‌اند؛ پس اسم هم جمع می‌شود: ${n}، ${to}.`,
  de: (a: string, v: string, n: string, to: string) =>
    `„${a}“ und „${v}“ stehen im Plural. Der Plural von ${n} heißt ${to}.`,
  en: (a: string, v: string, n: string, to: string) =>
    `“${a}” and “${v}” are plural here. The plural of ${n} is ${to}.`,
};

export function germanSubjectArticles(
  text: string,
  support: Support,
): WritingIssue[] {
  if (text.length > 2400) return [];
  const result: WritingIssue[] = [];
  for (const m of text.matchAll(
    /(?<=^\s*|[.!?]\s+)(\p{Lu}\p{Ll}+) (?:(\p{Ll}{2,}?)(e|er|es|en) )?(\p{Lu}\p{Ll}+) (\p{Ll}+)(?= |[.!?]|$)([^.!?\n]*)/gu,
  )) {
    const [, typed, stem, ending, noun, verb, rest] = m as unknown as [
      string,
      string,
      string | undefined,
      string | undefined,
      string,
      string,
      string,
    ];
    const article = typed.toLowerCase();
    const after = rest.trimStart();
    if (twoGenders.test(noun)) continue;
    const readings = germanVerbForms(verb).filter(
      (r) => r[1] !== "participle" && r[1] !== "infinitive",
    );
    if (!readings.length) continue;
    const many = readings.every((r) => r[2] === "many");
    const one = readings.some((r) => r[2] === "one") && !many;
    // Du, ich and wir make the first noun an object.
    if (/^(?:ich|du|er|sie|es|wir|ihr|man|Sie)\b/u.test(after)) continue;
    if (readings.some((r) => dativeVerb.test(r[0]))) continue;
    if (readings.some((r) => gives.test(r[0]))) {
      const [one, two] = after.split(" ") as [string?, string?];
      if (
        // a name, or a person with an article that may be the nominative
        (/^\p{Lu}/u.test(one ?? "") &&
          !nounGender(one!) &&
          !onlyPlural(one!)) ||
        (/^(?:der|die|das|eine?|(?:mein|dein|sein|ihr|unser)e?)$/u.test(
          one ?? "",
        ) &&
          germanPerson.test(two ?? ""))
      )
        continue;
    }
    if (
      /^(?:ist|war|wird|wurde|bleibt|sind|waren)$/u.test(verb) &&
      feeling.test(after)
    )
      continue;
    // "Der Kind gibt der Vater das Buch": another subject follows.
    if (
      /(?:^| )(?:der|ein|kein|mein|dein|sein|ihr|unser|dieser|jeder) (?:\p{Ll}+er? )?\p{Lu}/u.test(
        after,
      )
    ) {
      const next =
        /(?:^| )(der|ein|kein|mein|dein|sein|ihr|unser|dieser|jeder) (?:\p{Ll}+er? )?(\p{Lu}[\p{L}-]+)/u.exec(
          after,
        );
      // "Mein Schwester hat ein Kuchen gebacken": a cake bakes nobody, so
      // only its own ending is missing.
      if (
        next &&
        nounGender(next[2]!) !== "n" &&
        nounGender(next[2]!) !== "f" &&
        !(
          germanPerson.test(noun) &&
          !germanPerson.test(next[2]!) &&
          (!animal.test(next[2]!) || readings.some((r) => wants.test(r[0])))
        )
      )
        continue;
    }
    const gender =
      nounGender(noun) ?? (weakMasculine.test(noun) ? "m" : undefined);
    const plural = onlyPlural(noun);
    let kind: Kind;
    if (plural) {
      // "Das Kinder erziehen macht Freude" is about an activity.
      if (
        !many ||
        article === "ihr" ||
        !after ||
        after
          .split(" ")
          .some((w) =>
            germanVerbForms(w).some(
              (r) => r[1] === "present" || r[1] === "past",
            ),
          )
      )
        continue;
      kind = "p";
    } else if (
      many &&
      !stem &&
      (gender === "m" || gender === "n") &&
      /^(?:die|diese|(?:kein|mein|dein|sein|ihr|unser|eur)e)$/u.test(article) &&
      !samePlural(noun)
    ) {
      // "Die Haus sind alt": die and sind both name several houses, only the
      // noun does not.
      const target = weakMasculine.test(noun)
        ? noun.replace(/(?<!e)$/u, "e") + "n"
        : germanPlural(noun);
      const at = m.index + typed.length + 1;
      if (target && target !== noun)
        result.push({
          start: at,
          end: at + noun.length,
          original: noun,
          replacement: target,
          ruleId: "subjectPlural",
          message: several[support](typed, verb, noun, target),
        });
      continue;
    } else if (gender) {
      if (!one) continue;
      // Die Lehrer kommt: der Lehrer kommt or die Lehrer kommen.
      if (
        samePlural(noun) &&
        /^(?:die|diese|(?:kein|mein|dein|sein|ihr|unser|eur)e)$/u.test(article)
      )
        continue;
      kind = gender;
    } else continue;
    const next = nominative(article, kind);
    if (!next || next === article || possible(article, kind)) continue;
    const put = (at: number, original: string, replacement: string) =>
      result.push({
        start: at,
        end: at + original.length,
        original,
        replacement,
        ruleId: "subjectArticle",
        message: explain(noun, kind, next, support),
      });
    if (stem) {
      const weak = /^(?:der|die|das|dies|jed)/u.test(next);
      const own =
        weak || kind === "p" ? (kind === "p" ? "en" : "e") : strong[kind];
      // laute, saubere: an adjective whose stem changes is left alone.
      if (/(?:el|er)$/u.test(stem) && stem.length < 5) continue;
      put(m.index, typed, next[0]!.toUpperCase() + next.slice(1));
      if (own !== ending)
        put(m.index + typed.length + 1, stem + ending, stem + own);
      continue;
    }
    put(m.index, typed, next[0]!.toUpperCase() + next.slice(1));
  }
  return result;
}
