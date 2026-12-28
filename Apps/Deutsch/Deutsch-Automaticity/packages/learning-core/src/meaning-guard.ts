import { conjunctionMoved, differences, splitSentence } from "./meaning-diff";
import type { Edit, Sentence } from "./meaning-diff";
import { has, lower, ownClause, type Pair } from "./meaning-clause";
import { isName, names, places } from "./meaning-names";
import { numberChange, uncountable } from "./meaning-number";
import { emptyCapital, government } from "./german-recheck";
import { recheck } from "./meaning-recheck";
import {
  englishRoles,
  germanRoles,
  pronounSwap,
  tradedPlaces,
} from "./meaning-roles";
import { perfectHelper, verbChange } from "./meaning-tense";
import {
  classOf,
  englishVerb,
  finiteEnglish,
  fold,
  functional,
  inflected,
  letterDistance,
  numberValue,
  preposition,
  sameFamily,
  type MeaningKind,
} from "./meaning-words";
import { intendedParticiple } from "./german-participles";
import { clauseRange, possibleSubjects } from "./german-subjects";
import { germanVerbForms } from "./german-verb-table";
import { adjacentSwap } from "./spelling-swaps";
import { isGermanNoun, knownWord, listedWord, wordLink } from "./local-writing";

// Compare a draft with a suggested sentence and name each change of meaning
// that nothing in the draft calls for. The check works with closed word
// classes: names, numbers, negation, modals, connectives, persons, verb
// forms and determiners. It can withhold a suggestion. It never accepts an
// answer, never grades and never writes a sentence.
type Language = "en" | "de";
export type { MeaningKind };
export interface MeaningChange {
  readonly kind: MeaningKind;
  readonly from: string;
  readonly to: string;
}
/** Changes of meaning that the draft itself does not justify. */
export function meaningChanges(
  language: Language,
  draft: string,
  suggestion: string,
): MeaningChange[] {
  const a = splitSentence(language, draft),
    b = splitSentence(language, suggestion);
  if (a.words.length > 400 || b.words.length > 400) return [];
  const { edits, moved, cased, origin } = differences(language, a, b);
  if (!edits.length && !moved.length && !cased.length) return [];
  const pair: Pair = { language, a, b, edits, origin };
  const out: MeaningChange[] = [];
  for (const edit of edits) {
    const kind = changed(pair, edit) ?? recheck(pair, edit);
    if (kind) out.push({ kind, from: edit.from, to: edit.into });
  }
  if (language === "de")
    for (const { at, to, from, into } of cased)
      if (emptyCapital(b, { at, to, from, into }))
        out.push({ kind: "incomplete", from, to: into });
      else if (
        /^(?:sie|ihnen|ihr(?:e[nmrs]?)?)$/iu.test(from) &&
        !a.starts.has(at) &&
        !formal.test(a.text.slice(1))
      )
        out.push({ kind: "person", from, to: into });
  const roles =
    pronounSwap(language, edits) ??
    (language === "de" ? germanRoles(pair) : englishRoles(pair, edits));
  if (roles) out.push({ kind: "roles", from: roles.from, to: roles.into });
  const order = tradedPlaces(pair);
  if (order) out.push({ kind: "roles", from: order[0], to: order[1] });
  const link = conjunctionMoved(language, a, b);
  if (link) out.push({ kind: "relation", from: link, to: link });
  return out;
}

/** The draft speaks to someone politely. */
const formal =
  /(?:^|[^.!?]\s)(?:Sie|Ihnen|Ihre?[nmrs]?)(?![\p{L}])|(?:^|\s)(?:Herrn?|Frau|geehrter?|[Bb]itte)(?![\p{L}])/u;
function changed(pair: Pair, edit: Edit): MeaningKind | undefined {
  const { language, a, b } = pair;
  const { at, to, from, into } = edit;
  const x = from.toLowerCase(),
    y = into.toLowerCase();
  const near =
    !!x && !!y && letterDistance(fold(x), fold(y)) <= (x.length > 5 ? 2 : 1);
  const real = (w: string) =>
    knownWord(language, w) ||
    (language === "de" && germanVerbForms(w).length > 0);
  // moring looks like a form of a word, but only morning is one; miene
  // without a capital is no noun.
  const strange =
    language === "en"
      ? !listedWord("en", from) && listedWord("en", into)
      : /^\p{Ll}/u.test(from) &&
        isGermanNoun(from) &&
        !germanVerbForms(from).length;
  const typo = near && (!real(from) || strange);
  // very very, viel viel: the writer says it twice on purpose.
  if (!into && (lower(a, at - 1) === x || lower(a, at + 1) === x))
    return /^(?:very|really|so|sehr|viel|ganz|ja|nein|no|yes)$/u.test(x)
      ? "content"
      : undefined;

  // Names, digits and number words
  const nx = numberValue(language, x),
    ny = numberValue(language, y);
  if ((nx || ny) && nx !== ny && !(typo && !nx))
    return (x === "three" || y === "three") && confused(pair, edit)
      ? undefined
      : "quantity";
  if (nx && nx === ny) return;
  if (from && into && confused(pair, edit)) return;
  // Swapped letters: Pleaes, Geramn
  if (
    x &&
    y &&
    x !== y &&
    !knownWord(language, from) &&
    [...x].sort().join("") === [...y].sort().join("") &&
    (!isName(language, a, at) ||
      ny ||
      classOf(language, y).length ||
      functional(language, y) ||
      /^(?:english|german|french|spanish|persian|please)$/u.test(y))
  )
    return;
  if (from && isName(language, a, at)) {
    const same =
      into &&
      (fold(from) === fold(into) ||
        fold(from) + "s" === fold(into).replace(/'/gu, "") ||
        fold(into) + "s" === fold(from).replace(/'/gu, ""));
    // Lodnon, Berin: one slip away from a well-known place. Marta is no
    // slip for Maria.
    const slip =
      names.test(y) &&
      !names.test(x) &&
      !real(from) &&
      (adjacentSwap(x, y) || (near && places.test(y)));
    return same || slip ? undefined : "name";
  }
  if (into && !from && isName(language, b, to)) return "name";

  // unhappy, useless, unmöglich
  const opposite = (long: string, short: string) =>
    /^(?:un|in|im|ir|dis)/u.test(long) &&
    knownWord(language, short) &&
    long.replace(/^(?:un|in|im|ir|dis)/u, "") === short;
  if (
    x &&
    y &&
    (opposite(x, y) ||
      opposite(y, x) ||
      (/less$/u.test(x) !== /less$/u.test(y) &&
        x.replace(/(?:less|ful)$/u, "") === y.replace(/(?:less|ful)$/u, "")) ||
      (/los(?:e[mnrs]?)?$/u.test(x) !== /los(?:e[mnrs]?)?$/u.test(y) &&
        sameFamily(language, x, y)))
  )
    return "polarity";

  // Closed classes: negation, connectives, modals, amounts, persons, time
  // sein: the verb, not the possessive
  if (
    language === "de" &&
    (x === "sein" || y === "sein") &&
    from &&
    into &&
    inflected("de", x, y) &&
    germanVerbForms(x).length &&
    germanVerbForms(y).length
  )
    return verbChange(pair, edit);
  const cx = classOf(language, x),
    cy = classOf(language, y);
  if (cx.length || cy.length) {
    if (cx.some((v) => cy.includes(v))) return verbChange(pair, edit);
    if (typo || (!from && confused(pair, edit))) return;
    const kind = (cx[0] ?? cy[0])!.split("/")[0] as MeaningKind;
    if (expected(pair, edit, kind)) return;
    return kind;
  }

  if (!from || !into) {
    const word = x || y;
    if (functional(language, word) || joined(pair, edit)) return;
    // two informations, two pieces of information
    if (
      language === "en" &&
      !from &&
      /^(?:pieces?|bits?|items?)$/u.test(y) &&
      lower(b, to + 1) === "of" &&
      uncountable.test(lower(b, to + 2))
    )
      return;
    return "content";
  }
  if (typo) return;
  if (articleChange(pair, edit)) return "content";
  if (preposition(language, x) && preposition(language, y))
    return governed(pair, edit) ? undefined : "preposition";
  if (functional(language, x) && functional(language, y))
    return verbChange(pair, edit);
  if (!inflected(language, x, y)) {
    if (
      language === "de" &&
      intendedParticiple(x, pair.a.words.slice(0, edit.at).join(" ") + " ")
        ?.right === y
    )
      return;
    if (sameFamily(language, x, y) || joined(pair, edit)) return;
    // An unknown word and its close neighbour: a misspelling.
    if (
      !knownWord(language, from) &&
      letterDistance(fold(x), fold(y)) <= Math.max(2, x.length / 3)
    )
      return;
    if (perfectHelper(pair, edit)) return;
    return "content";
  }
  return (
    verbChange(pair, edit) ?? (numberChange(pair, edit) ? "number" : undefined)
  );
}

const separable =
  /^(?:ab|an|auf|aus|bei|ein|fest|fort|her|hin|los|mit|nach|statt|teil|um|vor|weg|weiter|wieder|zurück|zusammen|zu)$/u;
/** every day / everyday, zu Hause / zuhause: the same letters. */
function joined({ language, a, b }: Pair, { at, to, from, into }: Edit) {
  const letters = (words: readonly string[]) =>
    fold(words.join("")).replace(/[-']/gu, "");
  const around = (s: Sentence, i: number) =>
    [
      s.words.slice(Math.max(0, i - 1), i + 1),
      s.words.slice(i, i + 2),
      s.words.slice(Math.max(0, i - 1), i + 2),
    ]
      .filter((group) => group.length > 1)
      .map(letters)
      .filter((w) => w.length > 3);
  const one = (s: Sentence, group: string) =>
    s.words.some((w) => letters([w]) === group);
  if (language === "de") {
    // fährt … ab, abfährt; findet … statt, stattfindet
    const x = from.toLowerCase(),
      y = into.toLowerCase();
    const parts = (s: Sentence, whole: string, rest: string) =>
      s.words.some((p) => {
        const l = p.toLowerCase();
        return (
          separable.test(l) &&
          whole.startsWith(l) &&
          whole.length > l.length + 2 &&
          (!rest || inflected("de", whole.slice(l.length), rest))
        );
      });
    if (x && y && (parts(a, y, x) || parts(b, x, y))) return true;
    if (
      !y &&
      separable.test(x) &&
      b.words.some((w) => parts(a, w.toLowerCase(), ""))
    )
      return true;
    if (
      !x &&
      separable.test(y) &&
      a.words.some((w) => parts(b, w.toLowerCase(), ""))
    )
      return true;
  }
  return (
    (!!from && around(a, at).some((g) => one(b, g))) ||
    (!!into && around(b, to).some((g) => one(a, g)))
  );
}

/** Words that are mixed up in writing. The place in the clause proves it. */
function confused({ language, a, b }: Pair, { at, to, from, into }: Edit) {
  const x = from.toLowerCase(),
    y = into.toLowerCase();
  const next = lower(b, to + 1),
    previous = lower(b, to - 1);
  if (language === "en") {
    const verbNext = finiteEnglish.test(next);
    const verb = /^(?:not|never|always|also|only|just|even)$/u.test(next)
      ? lower(b, to + 2)
      : next;
    switch (x + ">" + y) {
      // could of been, you cold help, I very like, I have 25 years old
      case "of>have":
        return [previous, lower(b, to - 2)].some((w) =>
          /^(?:could|should|would|might|must|may)(?:n't)?$/u.test(w),
        );
      case "cold>could":
        return (
          !!englishVerb(verb)?.has("base") &&
          /^(?:i|you|he|she|it|we|they|that|who|and)$/u.test(previous)
        );
      case "very>really":
        return !!englishVerb(next)?.has("base");
      case "have>am":
      case "have>are":
      case "has>is":
        return has(b, /^old$/iu, to + 1, to + 5);
      case "told>said":
        return next === "that";
      case "there>three":
      case "thee>three":
        return /[^s]s$/u.test(next) && !verbNext;
      case "i>is":
        return (
          from === "i" &&
          !!previous &&
          !functional("en", previous) &&
          !classOf("en", previous).length &&
          !englishVerb(next)?.has("past")
        );
      // Prices raised from 10 to 15: nobody raised anything.
      case "raise>rise":
      case "raises>rises":
      case "raised>rose":
      case "raised>risen":
      case "raising>rising":
        return (
          !next ||
          b.stops.has(to + 1) ||
          !!preposition("en", next) ||
          /ly$/u.test(next)
        );
      case "their>there":
      case "they>there":
        return /^(?:is|are|was|were|will|has|have)$/u.test(next);
      case "there>their":
      case "it>its":
      case "you>your":
      case "he>his":
      case "she>her":
      case "they>their":
      case "we>our":
      case "i>my":
      case "me>my":
        return !verbNext && !!next && !englishVerb(next)?.has("past");
      case "its>it":
      case "your>you":
      case "their>they":
      case "his>he":
      case "our>we":
      case "my>i":
        return verbNext;
      case "three>there":
        return /^(?:is|are|was|were)$/u.test(next);
      case "for>to":
        return !!englishVerb(next)?.has("base");
      case "to>in":
      case "to>for":
      case "to>of":
      case "to>from":
      case "to>at":
      case "to>on":
        // succeed to persuade, succeed in persuading
        return (
          !!englishVerb(next)?.has("ing") &&
          !englishVerb(lower(a, at + 1))?.has("ing")
        );
      case "when>than":
      case "than>when":
        return has(b, /^(?:hardly|scarcely|barely|sooner)$/iu, 0, to);
      case "then>than":
        return has(b, /(?:er|more|less|other|rather|worse)$/iu, to - 4, to);
      case "than>then":
        return !has(b, /(?:er|more|less|other|rather|worse)$/iu, to - 4, to);
      case "no>know":
      case "now>know":
        return /^(?:i|you|we|they|to|not|don't)$/u.test(previous);
      default:
        return false;
    }
  }
  switch (x + ">" + y) {
    case "das>dass":
    case "dass>das":
    case "seid>seit":
    case "seit>seid":
      return true;
    case "wen>wenn":
    case "den>denn":
      return b.stops.has(to) || to === 0 || b.starts.has(to);
    case "man>mann":
      return (
        /^(?:der|den|dem|ein|einen|einem|mein|meinen)$/u.test(previous) ||
        knownWord("de", previous)
      );
    case "ihn>in":
      return /^(?:der|die|das|den|dem|ein\w*|\p{L}*(?:schule|stadt))$/u.test(
        next,
      );
    default:
  }
  // ein nicht Problem, nicht ein Buch: kein
  if (/^ein/u.test(x) && /^kein/u.test(y))
    return has(a, /^nicht$/iu, at - 3, at + 4);
  // sich belongs to its subject: Ich freue sich, Er freut mich
  const reflexive = /^(?:sich|mich|dich|uns|euch|mir|dir)$/u;
  if (reflexive.test(y) && (!x || reflexive.test(x))) {
    const owner: Record<string, RegExp> = {
      mich: /^ich$/iu,
      mir: /^ich$/iu,
      dich: /^du$/iu,
      dir: /^du$/iu,
      uns: /^wir$/iu,
      euch: /^ihr$/iu,
      sich: /^(?:er|sie|es|man|\p{Lu}\p{L}+)$/u,
    };
    const [start, end] = clauseRange(b.words, b.stops, to);
    // für mich, mit dir: another person, not the subject
    if (
      x &&
      (preposition("de", previous) || !has(b, reflexiveVerb, start, end + 1))
    )
      return false;
    return has(b, owner[y]!, start, end + 1);
  }
  return false;
}
/** Verbs that take sich, mich, dich … for their own subject. */
const reflexiveVerb =
  /^(?:\p{L}{2,4}ge|ge)?(?:freu|interessier|erinner|beeil|konzentrier|erhol|entschuldig|entscheid|entschied|verspät|bewerb|bewirb|bewarb|beworben|beschwer|bedank|irr|schäm|verlieb|verlauf|verlief|wunder|ärger|fühl|gewöhn|kümmer|unterhalt|unterhält|unterhielt|treff|triff|traf|getroffen|vorbereit|vorgestellt|vorstell|stell|anmeld|angemeldet|meld|setz|leg|wasch|wäsch|dusch|rasier|zieh|zog|anzieh|angezogen|umzieh|umgezogen|ausruh|ausgeruht|ruh|langweil|befind|befand|beschäftig|informier|leist|merk|überleg|wünsch|bemüh|benehm|benimm|benahm|trenn|verabred|verabschied|veränder|änder|verletz)/iu;

/** A change of a closed class that the grammar of the draft asks for. */
function expected(pair: Pair, edit: Edit, kind: MeaningKind) {
  const { language, a, b } = pair;
  const x = edit.from.toLowerCase(),
    y = edit.into.toLowerCase();
  const { at, to } = edit;
  if (kind === "polarity") {
    // I don't know nothing: one of two negations in a clause may go.
    if (
      /^(?:without|ohne|hardly|barely|scarcely|kaum|neither|nor|weder)$/u.test(
        x,
      )
    )
      return false;
    if (
      !x ||
      (y &&
        !/^(?:any\p{L}*|ever|either|an?|etwas|jemand\p{L}*|je|ein\p{L}*)$/u.test(
          y,
        ))
    )
      return false;
    const [start, end] = ownClause(language, a, at);
    // nothing to gain by pretending it does not exist: two statements
    const verbs = (i: number) =>
      a.words
        .slice(Math.min(i, at) + 1, Math.max(i, at))
        .filter((w) => language === "en" && englishVerb(w.toLowerCase()))
        .length;
    return a.words
      .slice(start, end + 1)
      .some(
        (w, i) =>
          i + start !== at &&
          verbs(i + start) < 2 &&
          !/^(?:without|ohne)$/iu.test(w) &&
          classOf(language, w).includes("polarity/no"),
      );
  }
  // Although …, but …; Obwohl …, aber …
  if (/^(?:but|so|therefore|aber|deshalb|deswegen)$/u.test(x) && !y)
    return has(
      a,
      /^(?:although|though|because|since|if|when|obwohl|weil|wenn)$/iu,
      0,
      at,
    );
  // sie könne … nicht beurteilen kann: the second modal may go.
  if (kind === "certainty" && x && !y)
    if (
      a.words.some(
        (w, i) =>
          i !== at &&
          classOf(language, w).some((v) => classOf(language, x).includes(v)),
      )
    )
      return true;
  if (language === "en") {
    // an advice, some advice
    if (/^an?$/u.test(x) && y === "some") return true;
    // Is raining, It is raining
    if (!x && y === "it")
      return (
        finiteEnglish.test(lower(b, to + 1)) &&
        (to === 0 ||
          b.stops.has(to) ||
          /^(?:because|if|when|that)$/u.test(lower(b, to - 1)))
      );
    // My brother he works, What I need it is
    if (kind === "person" && !y)
      return (
        at > 1 &&
        !a.stops.has(at) &&
        !classOf("en", lower(a, at - 1)).length &&
        !functional("en", lower(a, at - 1)) &&
        (finiteEnglish.test(lower(a, at + 1)) ||
          !!englishVerb(lower(a, at + 1)))
      );
    // If I would have time, If I had time; I spent it, I would spend it
    if (/^(?:would|will)$/u.test(x || y) && !(x && y)) {
      const s = x ? a : b,
        i = x ? at : to;
      if (x)
        return has(a, /^(?:if|when|wish|until|before|after|as)$/iu, i - 5, i);
      return y === "would"
        ? has(s, /^(?:if|unless)$/iu)
        : has(
            s,
            /^(?:tomorrow|next|soon|later|tonight|if|when|future|promise)$/iu,
          );
    }
    if (kind === "time") return false;
    return false;
  }
  // Regnet heute, Es regnet heute
  if (!x && y === "es") {
    const [start, end] = clauseRange(b.words, b.stops, to);
    const less = (set: ReadonlySet<number>) =>
      new Set([...set].map((i) => (i > to ? i - 1 : i)));
    return !possibleSubjects(
      b.words.filter((_, i) => i !== to),
      less(b.stops),
      less(b.starts),
      Math.min(end - 1, Math.max(start, to)),
    ).length;
  }
  return false;
}

const place =
  /^(?:neben|unter|hinter|vor|zwischen|über|durch|gegen|ohne|under|behind|near|through|across|along|between|among|beside|against|over|down|up|off|out)$/u;
/** depends of, depends on: the head decides, not the learner's meaning. */
function governed({ language, b }: Pair, { to, from, into }: Edit) {
  const x = from.toLowerCase(),
    y = into.toLowerCase();
  if (preposition(language, x) === preposition(language, y)) return true;
  // differ to, differ from: this verb has no other direction.
  if (
    y === "from" &&
    !englishVerb(lower(b, to + 1))?.has("base") &&
    /^(?:differ(?:s|ed|ing|ent)?|(?:suffer|refrain|prevent|benefit)(?:s|ed|ing)?|deriv(?:e[sd]?|ing)|stem(?:s|med|ming)?)$/u.test(
      lower(b, to - 1),
    )
  )
    return true;
  // from Bath, to Bath: the writer's direction
  const direction =
    language === "en"
      ? /^(?:from|to)$/u
      : /^(?:aus|von|vom|nach|zu|zum|zur|in|im|ins)$/u;
  if (
    direction.test(x) &&
    direction.test(y) &&
    !(language === "de" && /^(?:von|vom)$/u.test(y))
  )
    return false;
  const stronger = (left: string, right: string, other: string) =>
    wordLink(language, left, right) >= 5 &&
    wordLink(language, left, right) - wordLink(language, left, other) >= 4;
  // under the table, on the table: both are possible.
  const free = place.test(x) || place.test(y);
  if (!free && [1, 2].some((back) => stronger(lower(b, to - back), y, x)))
    return true;
  const next = lower(b, to + 1);
  if (
    !free &&
    wordLink(language, y, next) >= 5 &&
    wordLink(language, x, next) === 0 &&
    (numberValue(language, next) ||
      /^(?:weekend|weekends|night|noon|midnight|wochenende|wochenenden|abend|morgen|vormittag|nachmittag|mittag|nacht|tag|anfang|ende|frühling|sommer|herbst|winter|jahr|monat|woche)$/u.test(
        next,
      ))
  )
    return true;
  if (language === "en")
    // since five years
    return (
      x === "since" &&
      y === "for" &&
      has(
        b,
        /^(?:years?|months?|weeks?|days?|hours?|minutes?|long|ages)$/iu,
        to + 1,
        to + 5,
      )
    );
  const [start, end] = clauseRange(b.words, b.stops, to);
  return b.words
    .slice(start, end + 1)
    .some((w) =>
      government.some(
        ([verb, words]) =>
          verb.test(w.toLowerCase()) &&
          words.split(" ").includes(preposition("de", y) ?? y) &&
          !words.split(" ").includes(preposition("de", x) ?? x),
      ),
    );
}

/**
 * Ich finde das Verschwendung: das stands alone, the noun has no article.
 * an sms, an mba: the letters are read one by one.
 */
function articleChange({ language, a, b }: Pair, { at, to, from, into }: Edit) {
  const x = from.toLowerCase(),
    y = into.toLowerCase();
  if (language === "en")
    return (
      /^an?$/u.test(x) &&
      /^an?$/u.test(y) &&
      (/^(?:[bcdfghjklmnpqrstvwxz]{2,4}|\p{Lu}{2,})s?$/u.test(
        b.words[to + 1] ?? "",
      ) ||
        (/^[fhlmnrsx]\p{L}{1,3}$/u.test(b.words[to + 1] ?? "") &&
          !knownWord("en", b.words[to + 1]!)))
    );
  // Stein um Stein, Wohnung für Wohnung: the noun has no article.
  if (
    a.words[at + 1] === a.words[at + 3] &&
    /^(?:für|um|an|nach|neben|über|auf)$/u.test(lower(a, at + 2))
  )
    return true;
  // Das kostet einen Überwindung: einen is the person.
  if (x === "einen" && y === "eine" && has(a, /^(?:ge)?kostet(?:e|en)?$/iu))
    return true;
  return (
    x === "das" &&
    y === "die" &&
    /^\p{Lu}/u.test(a.words[at + 1] ?? "") &&
    germanVerbForms(lower(a, at - 1)).some((r) =>
      /^(?:finden|nennen|bedeuten|kosten|heißen|bringen|sein|machen|haben|geben)$/u.test(
        r[0],
      ),
    )
  );
}
