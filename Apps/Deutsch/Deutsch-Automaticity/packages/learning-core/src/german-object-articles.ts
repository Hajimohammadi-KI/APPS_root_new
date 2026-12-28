import { weakMasculine } from "./everyday-nouns";
import { nounGender, onlyPlural } from "./german-noun-review";
import { genderOfNoun, onlyNumber } from "./german-noun-group";
import { germanPerson } from "./everyday-nouns";
import { personWord } from "./german-subjects";
import { germanVerbForms } from "./german-verb-table";
import type { WritingIssue } from "./writing-rules";

// "Wir nehmen der Bus", "Mein Vater kauft ein Tisch": the clause already has
// its subject and a verb that takes a direct object. A masculine noun behind
// them is that object, and its article ends in -en.
type Support = "fa" | "de" | "en";
const transitive = new Set(
  "kaufen nehmen trinken essen lesen finden sehen suchen brauchen haben besuchen kennen schreiben machen mieten bestellen reservieren buchen hören öffnen schließen tragen verkaufen verlieren vergessen benutzen bekommen lieben mögen bezahlen reparieren putzen waschen backen kochen treffen fragen planen bringen holen schicken schenken fotografieren malen bauen verstehen heiraten verpassen erreichen parken gewinnen anrufen abholen einladen mitbringen einkaufen".split(
    " ",
  ),
);
const modal = /^(?:können|müssen|wollen|sollen|dürfen|mögen|werden|möchten)$/u;
const nominative =
  /^(?:der|dieser|jeder|ein|kein|mein|dein|sein|unser|euer|ihr)$/u;
const pronoun = /^(?:ich|du|er|wir|man|sie)$/iu;
// "Sie trifft ein Ball" and "Meine Mutter erreicht der Brief nicht" are fine:
// sie and meine Mutter look the same as an object. There only what a thing
// cannot do leaves one reading.
const personal =
  /^(?:kaufen|trinken|essen|lesen|schreiben|backen|kochen|brauchen|haben|mieten|bestellen|suchen|besuchen|kennen|hören|verkaufen|verlieren|vergessen|benutzen|bezahlen|reparieren|putzen|öffnen|schließen|verpassen|planen|bauen|malen|buchen|reservieren)$/u;
const ownable =
  /^(?:haben|kaufen|lesen|schreiben|mieten|bestellen|kochen|backen)$/u;
const acts =
  /^(?:Hund|Kater|Vogel|Hase|Löwe|Bär|Tiger|Fisch|Bus|Zug|Verlag|Laden|Betrieb|Staat|Park|Computer|Verein|Club|Zoo)$/u;
const clauseStart =
  /^(?:weil|dass|wenn|ob|obwohl|bevor|nachdem|falls|sobald)$/iu;
// Words that may stand between the verb and its object.
const between =
  /^(?:mir|dir|ihm|ihr|uns|euch|ihnen|sich|mich|heute|morgen|gestern|jetzt|dann|oft|immer|manchmal|gern|gerne|auch|noch|schon|leider|vielleicht|nur|bald|später|danach|am|im|um|jeden|jede|einen|eine|das|die|den|viel|sehr|hier|dort|wieder|zuerst|zusammen|bitte|also|aber|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Tag|Abend|Morgen|Wochenende)$/u;
/** The article changes, and the adjective behind it with it. */
const adjectiveNote = {
  fa: (to: string, form: string) =>
    `پس از ${to} در آکوزاتیو مذکر، صفت پایانهٔ -en می‌گیرد: ${form}.`,
  en: (to: string, form: string) =>
    `After ${to} in the masculine accusative the adjective ends in -en: ${form}.`,
  de: (to: string, form: string) =>
    `Nach ${to} im maskulinen Akkusativ endet das Adjektiv auf -en: ${form}.`,
};
const messages = {
  fa: (n: string, to: string) =>
    `${n} اسم مذکر و مفعول مستقیم این جمله است؛ پس در حالت آکوزاتیو ${to} می‌آید.`,
  de: (n: string, to: string) =>
    `${n} ist maskulin und hier das direkte Objekt. Im Akkusativ heißt es ${to}.`,
  en: (n: string, to: string) =>
    `${n} is masculine and the direct object here. The accusative form is ${to}.`,
};
type Token = { w: string; at: number };

const joins = /^(?:und|oder)$/u;
/** und ein Freund hilft mir; not: und zwei Stühle, und eine Katze kaufen */
function opensClause(words: readonly Token[], from: number) {
  const right = words.slice(from);
  const closing = germanVerbForms(right.at(-1)?.w ?? "").some(
    (r) => r[1] === "infinitive" || r[1] === "participle",
  );
  return (
    pronoun.test(right[0]?.w ?? "") ||
    right.some(
      (t, i) =>
        /^\p{Ll}/u.test(t.w) &&
        !(closing && i === right.length - 1) &&
        germanVerbForms(t.w).some(
          (r) => r[1] !== "infinitive" && r[1] !== "participle",
        ),
    )
  );
}

/** The verb behind a clause: the finite one, or what a helper waits for. */
function meaning(clause: readonly Token[], finite: number, last: boolean) {
  const forms = germanVerbForms(clause[finite]!.w).filter(
    (r) => r[1] !== "infinitive" && r[1] !== "participle",
  );
  const verb = forms[0]?.[0];
  if (!verb) return;
  // weil ich ein Hund habe: the clause ends with this verb.
  const end = clause.at(last ? -2 : -1)!.w;
  const closing = germanVerbForms(end);
  if (modal.test(verb)) {
    const infinitive = closing.find((r) => r[1] === "infinitive");
    return (
      infinitive?.[0] ??
      (/^möcht/u.test(clause[finite]!.w) ? "haben" : undefined)
    );
  }
  if (verb === "haben") {
    const participle = closing.find((r) => r[1] === "participle");
    if (participle && end !== clause[finite]!.w) return participle[0];
  }
  return verb;
}

export function germanObjectArticles(
  text: string,
  support: Support,
): WritingIssue[] {
  const found: WritingIssue[] = [];
  if (text.length > 2400) return found;
  for (const part of text.matchAll(/[^.!?,;:\n\r"„“»«()]+/gu)) {
    const all: Token[] = [...part[0].matchAll(/[\p{L}\p{M}-]+/gu)].map((m) => ({
      w: m[0],
      at: part.index + m.index,
    }));
    if (all.length < 3 || all.length > 24) continue;
    const lead = /^(?:und|aber|denn|oder)$/iu.test(all[0]!.w) ? 1 : 0;
    // One clause at a time: stop where und opens a second one, but read
    // "ein Tisch und zwei Stühle" to its end.
    const rest = all.slice(lead);
    const stop = rest.findIndex(
      (t, i) =>
        i > 0 &&
        (/^(?:aber|denn|sondern|als|wie)$/u.test(t.w) ||
          (/^(?:und|oder)$/u.test(t.w) && opensClause(rest, i + 1))),
    );
    const clause = stop < 0 ? rest : rest.slice(0, stop);
    if (clause.length < 3) continue;
    const dependent = clauseStart.test(clause[0]?.w ?? "");
    let subject: { next: number; sure: boolean } | undefined;
    let finite = -1;
    const verbAt = (i: number) =>
      !!clause[i] &&
      /^\p{L}\p{Ll}*$/u.test(clause[i]!.w) &&
      germanVerbForms(clause[i]!.w.toLowerCase()).some(
        (r) => r[1] === "present" || r[1] === "past" || r[1] === "hypothetical",
      );
    if (dependent) {
      if (!pronoun.test(clause[1]?.w ?? "")) continue;
      subject = { next: 2, sure: true };
      finite = clause.length - 1;
      if (!verbAt(finite)) continue;
    } else {
      // Ich kaufe …, Kaufst du …, Heute kaufe ich …, Mein Vater kauft …
      const at = pronoun.test(clause[0]!.w)
        ? 0
        : clause.findIndex((t, i) => i > 0 && i < 4 && pronoun.test(t.w));
      if (at === 0 && verbAt(1)) {
        subject = { next: 2, sure: true };
        finite = 1;
      } else if (at > 0 && verbAt(at - 1)) {
        subject = { next: at + 1, sure: true };
        finite = at - 1;
      } else if (at < 0) {
        const noun = clause[1]?.w ?? "";
        const first = clause[0]!.w.toLowerCase();
        if (
          /^(?:der|die|das|(?:mein|dein|sein|ihr|unser|eur)e?|euer)$/u.test(
            first,
          ) &&
          germanPerson.test(noun) &&
          (nounGender(noun) || onlyPlural(noun)) &&
          verbAt(2)
        ) {
          subject = {
            next: 3,
            sure:
              /^(?:der|mein|dein|sein|ihr|unser|euer)$/u.test(first) &&
              nounGender(noun) === "m",
          };
          finite = 2;
        }
      }
    }
    if (!subject) continue;
    const verb = meaning(clause, finite, dependent);
    if (!verb || !transitive.has(verb)) continue;
    const open =
      !subject.sure ||
      clause.some((t, i) => i < subject.next && /^sie$/iu.test(t.w));
    if (open && !personal.test(verb)) continue;
    for (let i = subject.next; i < clause.length - 1; i++) {
      const article = clause[i]!.w;
      if (!nominative.test(article)) {
        if (between.test(article)) continue;
        break;
      }
      // am, im and jeden open their own small group, which ends in a noun.
      if (/^(?:am|im|um)$/u.test(clause[i - 1]!.w)) break;
      const adjective =
        /^\p{Ll}+(?:er|e)$/u.test(clause[i + 1]!.w) &&
        /^\p{Lu}/u.test(clause[i + 2]?.w ?? "")
          ? clause[i + 1]!
          : undefined;
      const head = clause[i + (adjective ? 2 : 1)]!;
      if (
        !/^\p{Lu}\p{Ll}/u.test(head.w) ||
        nounGender(head.w) !== "m" ||
        weakMasculine.test(head.w) ||
        /^(?:Junge|Kunde|Kollege|Nachbar|Gedanke|Buchstabe)$/u.test(head.w)
      )
        break;
      // "Meine Mutter besucht der Arzt": the second person may be the subject.
      if (open && personWord(head.w)) break;
      if (open && acts.test(head.w) && !ownable.test(verb)) break;
      const after = clause[i + (adjective ? 3 : 2)]?.w;
      // "ein Tisch kostet viel" starts something new.
      if (
        !dependent &&
        after &&
        verbAt(i + (adjective ? 3 : 2)) &&
        germanVerbForms(after).every(
          (r) => r[1] !== "infinitive" && r[1] !== "participle",
        )
      )
        break;
      if (/^\p{Lu}/u.test(after ?? "") && !joins.test(after ?? "")) break;
      const to = /^(?:der|dieser|jeder)$/u.test(article)
        ? article.slice(0, -1) + "n"
        : (article === "euer" ? "eur" : article) + "en";
      const message = messages[support](head.w, to);
      const put = (t: Token, replacement: string, note = message) =>
        found.push({
          start: t.at,
          end: t.at + t.w.length,
          original: t.w,
          replacement,
          ruleId: "objectArticle",
          message: note,
        });
      put(clause[i]!, to);
      if (adjective) {
        const form = adjective.w.replace(/e?r?$/u, "") + "en";
        put(adjective, form, adjectiveNote[support](to, form));
      }
      // einen Tisch und ein Stuhl
      if (!joins.test(after ?? "")) break;
      i += adjective ? 3 : 2;
    }
  }
  // A coordinated second verb can share an explicit first-person subject.
  // Read only a complete short direct object at the very end, so an overt
  // second subject or an infinitive group cannot be mistaken for an object.
  for (const match of text.matchAll(
    /(?:^|[.!?]\s+)(Ich|Wir) [^,.!?;:]{1,140}? und (\p{Ll}+) (?:(?:heute|gestern|morgen|gern|gerne|oft|auch|noch|jeden Tag|jeden Morgen|jeden Abend) ){0,3}(ein|kein|mein|dein|sein|unser) (\p{Lu}\p{Ll}+)(?=[.!?]|$)/dgu,
  )) {
    const [, subject, verb, article, noun] = match;
    const readings = germanVerbForms(verb!);
    if (
      !readings.some(
        ([lemma, tense, number]) =>
          transitive.has(lemma) &&
          tense === "present" &&
          (subject === "Ich"
            ? number === "one" && /e$/u.test(verb!)
            : number === "many"),
      )
    )
      continue;
    if (
      genderOfNoun(noun!) !== "m" ||
      onlyNumber(noun!) === "many" ||
      weakMasculine.test(noun!)
    )
      continue;
    const [start, end] = match.indices![3]!;
    if (found.some((issue) => issue.start === start)) continue;
    const replacement = article! + "en";
    found.push({
      start,
      end,
      original: article!,
      replacement,
      ruleId: "objectArticle",
      message: messages[support](noun!, replacement),
    });
  }
  return found;
}
