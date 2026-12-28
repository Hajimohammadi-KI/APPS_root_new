import type { Edit, Sentence } from "./meaning-diff";
import { has, lower, type Pair } from "./meaning-clause";
import { ruler } from "./meaning-tense";
import {
  classOf,
  functional,
  numberValue,
  preposition,
  type MeaningKind,
} from "./meaning-words";
import { nounGender, onlyPlural } from "./german-noun-review";
import {
  clauseRange,
  feminineNoun,
  keepsForm,
  personNoun,
  pluralNoun,
  possibleSubjects,
} from "./german-subjects";
import { germanVerbForms } from "./german-verb-table";
import { isGermanNoun, knownWord } from "./local-writing";

// Corrections of German sentences that stop half-way, and corrections that
// decide something which only the writer can know.
/** Prepositions that a German verb takes. */
export const government: readonly (readonly [RegExp, string])[] = (
  [
    ["interessier", "für"],
    ["freu", "auf über"],
    ["wart", "auf"],
    ["denk|dach", "an über"],
    ["erinner", "an"],
    ["glaub", "an"],
    ["k[uü]mmer", "um"],
    ["be(?:werb|wirb|worben)", "um bei"],
    ["hoff", "auf"],
    ["acht", "auf"],
    ["antwort", "auf"],
    ["verlieb", "in"],
    ["träum", "von"],
    ["h(?:ä|i)ng", "von"],
    ["teil(?:nehm|genommen|nimm)", "an"],
    ["telefonier", "mit"],
    ["spr(?:e|i|a|o)ch", "mit über von"],
    ["besteh|bestand", "aus auf"],
    ["sorg", "für um"],
    ["dank", "für"],
    ["entschuldig", "für bei"],
    ["stolz", "auf"],
    ["zufrieden", "mit"],
    ["verheiratet", "mit"],
    ["frag", "nach"],
    ["bitt|bat|gebeten", "um"],
    ["h(?:e|i|a|o)lf|geholfen", "bei mit"],
    ["beginn|begann|begonnen", "mit um am an in im bei nach vor"],
    ["red", "mit über von"],
    ["erzähl", "von über"],
    ["gratulier", "zu"],
    ["entscheid|entschied", "für gegen"],
    ["gehör", "zu"],
    ["beschäftig", "mit"],
    ["such", "nach in bei auf"],
  ] as const
).map(([verb, words]) => [new RegExp(`^(?:${verb})`, "u"), words] as const);

/** Prepositions that learners put after these verbs by mistake. */
const mixed: readonly (readonly [RegExp, RegExp])[] = [
  [/^(?:denk|dach)/u, /^(?:mit|für|bei)$/u],
  [/^träum/u, /^(?:für|mit|auf)$/u],
  [/^(?:ge)?frag/u, /^(?:für|auf|bei)$/u],
  [/^(?:bitt|bat|gebeten)/u, /^(?:bei|für|nach)$/u],
  [/^(?:ge)?freu/u, /^(?:mit|für|an)$/u],
  [/^(?:ge)?wart/u, /^(?:für|an)$/u],
  [/^(?:helf|hilf|half|geholfen)/u, /^für$/u],
  [/^interessier/u, /^(?:an|auf|in|über)$/u],
  [/^erinner/u, /^(?:auf|über|von|für)$/u],
  [/^teil(?:$|nehm|nimm|genommen)/u, /^(?:für|bei|mit|zu)$/u],
  [/^(?:beginn|begann|begonnen)/u, /^für$/u],
  [/^(?:ge)?red/u, /^(?:für|auf)$/u],
];

const contraction = /^(?:am|im|ans|ins|zum|zur|beim|vom)$/u;
const objectCase =
  /^(?:den|einen|(?:k|m|d|s)einen|ihren|unseren|diesen|mich|dich|ihn)$/u;
const subjectCase = /^(?:der|ein|(?:k|m|d|s)ein|ihr|unser|dieser|ich|du|er)$/u;
const dative = /(?:em|er|en|ihm|ihnen|mir|dir|uns|euch)$/u;
function half({ a, b }: Pair, { at, to, from, into }: Edit) {
  const x = from.toLowerCase(),
    y = into.toLowerCase();
  const previous = lower(b, to - 1),
    next = lower(b, to + 1);
  const [start, end] = clauseRange(b.words, b.stops, to);
  const clause = b.words.slice(start, end + 1).map((w) => w.toLowerCase());
  // am zehn Uhr, an zehn Uhr: um is missing.
  if (contraction.test(x) && !contraction.test(y) && numberValue("de", next))
    return true;
  const article =
    /^(?:de[rmns]|das|die|(?:(?:k|m|d|s)?ein|ihr|unser|eur|dies|jed|welch)(?:e[mnrs]?)?)$/u;
  const isArticle = article.test(x) && article.test(y);
  if (isArticle) {
    // denkt mit ihre Familie: the case follows a wrong preposition.
    const p = preposition("de", previous);
    if (
      p &&
      b.words
        .slice(start, end + 1)
        .some(
          (w) =>
            /^\p{Ll}/u.test(w) &&
            mixed.some(([verb, wrong]) => verb.test(w) && wrong.test(p)),
        )
    )
      return true;
    // Ich helfe diesen Kind, dieses Kind: helfen takes the dative.
    if (
      !p &&
      !dative.test(y) &&
      clause.some((w) =>
        /^(?:helf|hilf|half|geholfen|dank|gefäll|gefall|gefiel|gehör|folg|antwort|gratulier|schmeck|vertrau)/u.test(
          w,
        ),
      ) &&
      clause.some((w) => /^(?:ich|du|er|sie|es|wir|ihr|man)$/u.test(w))
    )
      return true;
  }
  // Ich kaufe einen neuer Mantel, ein neuer Mantel: ich is the subject.
  if (
    objectCase.test(x) &&
    subjectCase.test(y) &&
    // ein Brot: only the gender was wrong.
    (!/ein$|^(?:ihr|unser)$/u.test(y) ||
      /^\p{Ll}+er$/u.test(b.words[to + 1] ?? "")) &&
    !preposition("de", previous) &&
    clause.some(
      (w, i) => i + start !== to && /^(?:ich|du|er|wir|man)$/u.test(w),
    ) &&
    !clause.some(
      (w) =>
        /^(?:als|wie)$/u.test(w) ||
        germanVerbForms(w).some((r) =>
          /^(?:sein|werden|bleiben|heißen)$/u.test(r[0]),
        ),
    )
  )
    return true;
  // Er interessiert ihm, ihn: sich is missing.
  if (
    /^(?:ihm|ihn|ihr|sie|mir|dir)$/u.test(x) &&
    /^(?:ihn|ihm|sie|ihr|mich|dich)$/u.test(y) &&
    clause.some((w) =>
      /^(?:interessier|erinner|freu|konzentrier|beeil|bewerb|bewirb|erhol|entschuldig|verspät)/u.test(
        w,
      ),
    ) &&
    clause.some((w) => /^(?:er|sie|es|man)$/u.test(w) || at > 0)
  )
    return true;
  return false;
}

const noun = (w: string | undefined) => /^\p{Lu}\p{Ll}/u.test(w ?? "");
const genitiveArticle =
  /^(?:des|(?:(?:k|m|d|s)?ein|ihr|unser|eur|dies|jen|jed|welch)es)$/u;
/** A genitive needs a noun, a preposition or a verb that takes it. */
function freeGenitive(b: Sentence, to: number) {
  const [start, end] = clauseRange(b.words, b.stops, to);
  let i = to;
  while (i > start && !genitiveArticle.test(lower(b, i)) && i > to - 4) i--;
  if (!genitiveArticle.test(lower(b, i))) return false;
  // eines Tages
  if (
    /^(?:Tages|Abends|Morgens|Nachts|Mal(?:e?s)?)$/u.test(b.words[i + 1] ?? "")
  )
    return false;
  // jedes Kind, dieses Buch: not a genitive
  let last = i + 1;
  while (last < b.words.length - 1 && !noun(b.words[last])) last++;
  if (
    !/s$/u.test(b.words[last] ?? "") ||
    (/^(?:dies|jed|jen|welch|kein|mein|dein|sein|ihr|unser|eur)es$/u.test(
      lower(b, i),
    ) &&
      !/(?:e?s)$/u.test(b.words[last]!))
  )
    return false;
  if (nounGender(b.words[last]!)) return false;
  const before = b.words[i - 1];
  if (i > start && noun(before)) return false;
  if (
    /^(?:wegen|trotz|während|statt|anstatt|innerhalb|außerhalb|oberhalb|unterhalb|aufgrund|anhand|mithilfe|mittels|infolge|hinsichtlich|bezüglich|angesichts|seitens|zugunsten|jenseits|diesseits|laut|dank|einschließlich|und|oder|sowie|als|wie|eine[rs]?|keine[rs]?|jede[rs]?|viele|einige|manche|alle|ende|anfang|mitte)$/u.test(
      (before ?? "").toLowerCase(),
    )
  )
    return false;
  return !b.words
    .slice(start, end + 1)
    .some((w) =>
      /^(?:bedarf|bedurft|bedürf|bedien|gedenk|gedacht|bewusst|würdig|schuldig|sicher|mächtig|erinner|enthalt|enthielt|annahm|annimm|angenommen|rühm|freu|beschuldig|verdächtig|angeklagt)/u.test(
        w.toLowerCase(),
      ),
    );
}
/** einer Fall, einen Regeln: article and noun cannot stand together. */
function clash(article: string, word: string) {
  const w = article.toLowerCase();
  if (onlyPlural(word))
    return /^(?:ein(?:e[mnrs]?)?|des|dem|das)$/u.test(w) && !/n$/u.test(word)
      ? true
      : /^ein(?:e[mnrs]?)?$/u.test(w);
  const gender = nounGender(word);
  if (!gender) return false;
  const stem = /^(?:(?:k|m|d|s)?ein|ihr|unser|eur)(e[mnrs]?)?$/u.exec(w);
  const ending = stem
    ? (stem[1] ?? "")
    : /^(?:der|dies(?:er)|jed(?:er)|welch(?:er))$/u.test(w)
      ? "der"
      : undefined;
  if (ending === undefined)
    return (
      (/^(?:dem|des|diesem|jedem)$/u.test(w) && gender === "f") ||
      (/^(?:den|diesen|jeden)$/u.test(w) && gender !== "m") ||
      (/^(?:das|dieses|jedes)$/u.test(w) && gender !== "n") ||
      (/^(?:die|diese|jede)$/u.test(w) && gender !== "f")
    );
  switch (ending) {
    case "":
      return gender === "f";
    case "der":
      return gender === "n";
    case "e":
    case "er":
      return gender !== "f";
    case "en":
      return gender !== "m";
    default:
      return gender === "f";
  }
}
const articleWord =
  /^(?:de[rmns]|das|die|(?:(?:k|m|d|s)?ein|ihr|unser|eur|dies|jed|welch)(?:e[mnrs]?)?)$/u;

export function germanRecheck(pair: Pair, edit: Edit): MeaningKind | undefined {
  const { a, b } = pair;
  const { at, to, from, into } = edit;
  if (from && half(pair, edit)) return "incomplete";
  if (!from) return;
  const x = from.toLowerCase(),
    y = into.toLowerCase();
  const previous = lower(b, to - 1),
    next = b.words[to + 1] ?? "";
  const [start, end] = clauseRange(b.words, b.stops, to);
  const others = b.words
    .slice(start, end + 1)
    .filter((_, i) => i + start !== to);
  const P = germanVerbForms(x),
    Q = germanVerbForms(y);
  const is = (list: typeof P, form: string) => list.some((r) => r[1] === form);

  // nach eines Landes, ihres Lebens teilen
  if (freeGenitive(b, to) && !freeGenitive(a, at)) return "incomplete";
  // im Prüfung, in Prüfung: the article is still missing.
  if (
    contraction.test(x) &&
    y === preposition("de", x) &&
    noun(next) &&
    isGermanNoun(next) &&
    !pluralNoun(next) &&
    !onlyPlural(next) &&
    !/^(?:deutsch|englisch|französisch|spanisch|persisch|zukunft|afrika|europa|asien|amerika|japan|china|kontakt|gefahr|ordnung|urlaub|haft|bezug|arbeit|schule|haus|hause|wasser|geld|zeit)$/iu.test(
      next,
    ) &&
    (nounGender(next) || /(?:ung|heit|keit|schaft|stadt|tät|ion)$/u.test(next))
  )
    return "incomplete";
  // ein Paar Fächer: a few
  if (/^paar$/iu.test(next) && /^ein/u.test(x)) return "incomplete";
  if (articleWord.test(x) && articleWord.test(y)) {
    // von ein Universität Studium: the last noun decides.
    if (
      noun(next) &&
      noun(b.words[to + 2]) &&
      !b.stops.has(to + 2) &&
      !knownWord("de", next + (b.words[to + 2] ?? "").toLowerCase()) &&
      isGermanNoun(b.words[to + 2]!)
    )
      return "incomplete";
    // des Preise: des Preises or der Preise?
    if (
      /^(?:des|dem|das|ein|einem|eines|einen)$/u.test(x) &&
      /^(?:der|die|den)$/u.test(y) &&
      onlyPlural(next) &&
      !others.some((w) => germanVerbForms(w).some((r) => r[2] === "many"))
    )
      return "unclear";
    // Erfahrungen der wirkliche Welt
    if (
      x === "der" &&
      y === "die" &&
      to > start &&
      noun(b.words[to - 1]) &&
      !noun(next)
    )
      return "incomplete";
  }
  // The noun group of the suggestion has to hold together.
  if (articleWord.test(x) || /^\p{Ll}{3,}(?:e|er|en|em|es)$/u.test(into)) {
    let first = to;
    while (
      first > start &&
      !articleWord.test(lower(b, first)) &&
      /^\p{Ll}+(?:e|er|en|em|es)$/u.test(b.words[first]!)
    )
      first--;
    let last = Math.max(to, first) + 1;
    while (last < end && /^\p{Ll}+(?:e|er|en|em|es)$/u.test(b.words[last]!))
      last++;
    if (
      articleWord.test(lower(b, first)) &&
      last <= end &&
      noun(b.words[last]) &&
      last - first < 4 &&
      !noun(b.words[last + 1]) &&
      !(first > 0 && b.stops.has(first) && !b.starts.has(first)) &&
      clash(b.words[first]!, b.words[last]!)
    )
      return "incomplete";
  }
  // muss viel Zahlen: much to pay, not many numbers
  if (
    /^(?:viel|wenig)$/u.test(x) &&
    /^(?:viele|wenige)$/u.test(y) &&
    germanVerbForms(next).some((r) => r[1] === "infinitive") &&
    others.some((w) => ruler.test(w))
  )
    return "content";
  // Liebe Grüßen, Liebe Grüßt
  if (
    noun(from) &&
    !a.starts.has(at) &&
    noun(into) &&
    Q.length &&
    !isGermanNoun(into) &&
    // drei Angeboten: the dative of the plural
    into !== from + "n" &&
    !is(Q, "infinitive")
  )
    return "content";
  // zu kümmerten, muss gewartet
  if (previous === "zu" && Q.length && !is(Q, "infinitive") && !noun(into))
    return "incomplete";
  // ist … entscheiden, ich … müssen
  if (P.length && Q.length && !is(Q, "participle") && !noun(into)) {
    const ruled = others.some((w) =>
      germanVerbForms(w).some((r) =>
        /^(?:können|müssen|dürfen|sollen|wollen|mögen|werden|lassen|haben)$/u.test(
          r[0],
        ),
      ),
    );
    if (
      is(Q, "infinitive") &&
      !ruled &&
      previous !== "zu" &&
      // heißen Tee
      !noun(next) &&
      others.some((w) => /^(?:ist|sind|war|waren|ich|du|er|man)$/iu.test(w)) &&
      !others.some((w) => /^(?:wir|sie)$/iu.test(w))
    )
      return "incomplete";
  }
  // könnte … einverstanden sein, aber auch finden es
  if (is(P, "infinitive") && Q.length && !is(Q, "infinitive") && start > 0) {
    const earlier = a.words.slice(0, at);
    if (
      earlier.some((w) =>
        germanVerbForms(w).some((r) =>
          /^(?:können|müssen|dürfen|sollen|wollen|mögen|werden)$/u.test(r[0]),
        ),
      ) &&
      a.words
        .slice(Math.max(0, at - 3), at)
        .some((w) => /^(?:und|oder|aber|auch)$/iu.test(w)) &&
      !possibleSubjects(b.words, b.stops, b.starts, to).some(
        (r) => r.sure && r.at < to,
      )
    )
      return "incomplete";
  }
  // besoffen, bekannt geworden: a state, nobody did it
  if (
    x === "geworden" &&
    y === "worden" &&
    /^(?:be(?:kannt|soffen|trunken|rühmt|wusst|liebt|sorgt)|ver(?:rückt|liebt|legen|traut|wirrt)|er(?:wachsen|fahren)|ge(?:sund|wohnt|spannt))$/u.test(
      previous,
    )
  )
    return "incomplete";
  if (
    x === "geworden" &&
    y === "worden" &&
    !germanVerbForms(previous).some((r) => r[1] === "participle") &&
    // gesperrt, wahrgenommen; not besoffen, bekannt
    !/(?:iert$|ge\p{L}{3,}(?:t|en)$)/u.test(previous)
  )
    return "incomplete";
  // dass Schlecht und Gut stammt
  if (x === "dass" && y === "das") {
    // das Foto, das …; but das Gefühl, dass …
    const thing = a.words[at - 1];
    if (
      a.stops.has(at) &&
      noun(thing) &&
      (nounGender(thing!) === "n" ||
        (!nounGender(thing!) &&
          /^(?:das|dieses|jedes)$/u.test(lower(a, at - 2)))) &&
      !/^(?:Gefühl|Problem|Argument|Risiko|Glück|Ziel|Versprechen|Wissen|Zeichen|Ergebnis|Wunder|Bewusstsein|Verständnis|Geständnis|Gerücht|Vertrauen|Recht|Pech|Prinzip|Fazit|Verdienst|Anzeichen|Indiz)$/u.test(
        thing!,
      )
    )
      return;
    return germanVerbForms(next).some((r) => r[2]) ||
      nounGender(next) === "n" ||
      /^(?:Ausland|Leben|Wetter|Essen|Kind|Wort)$/u.test(next) ||
      (/^\p{Ll}+e$/u.test(next) && noun(b.words[to + 2]))
      ? undefined
      : "incomplete";
  }
  // größe Firma, Größe Firma
  if (
    /^\p{Ll}/u.test(from) &&
    noun(into) &&
    noun(next) &&
    !b.stops.has(to + 1) &&
    /e[mnrs]?$/u.test(x)
  )
    return "incomplete";
  // Daniela hast do Sate: hast speaks to Daniela.
  if (
    P.length &&
    P.every((r) => r[2] === "du") &&
    Q.length &&
    !Q.some((r) => r[2] === "du") &&
    // Kannst du mir helfen
    !(is(Q, "infinitive") && others.some((w) => ruler.test(w))) &&
    !others.some((w) => /^(?:er|sie|es|man|ich|wir)$/iu.test(w)) &&
    (has(a, /^(?:du|dir|dich|dein\p{L}*)$/iu) ||
      /[.!?]\s*(?:Ruf|Komm|Sag|Geh|Schreib|Gib|Mach|Bring|Hilf|Nimm|Sei)(?!\p{L})/u.test(
        a.text,
      ))
  )
    return "unclear";
  // hat das Baby gekommen: ist gekommen, or hat bekommen?
  if (
    P.some((r) => r[0] === "haben") &&
    Q.some((r) => r[0] === "sein") &&
    has(b, /^gekommen$/iu, start, end + 1) &&
    others.some(
      (w, i) =>
        noun(w) &&
        !preposition("de", others[i - 1] ?? "") &&
        !preposition("de", others[i - 2] ?? "") &&
        i > to - start &&
        /^(?:das|den|einen|ein|des)$/iu.test(others[i - 1] ?? ""),
    )
  )
    return "unclear";
  return thingOrThings(pair, edit) ? "unclear" : undefined;
}
/** Die Tür sind offen: Die Tür ist or Die Türen sind? */
function thingOrThings({ a }: Pair, { at, from, into }: Edit) {
  if (
    !/^(?:sind|waren|wurden|werden)$/iu.test(from) ||
    !/^(?:ist|war|wurde|wird)$/iu.test(into)
  )
    return false;
  // die Tür sind, die Konsequenz schwer sind
  const word = [at - 1, at - 2].find(
    (i) => noun(a.words[i]) && !a.stops.has(i + 1),
  );
  if (word === undefined || word < 1) return false;
  // auf die Preise: not the subject
  if (preposition("de", lower(a, word - 2))) return false;
  const name = a.words[word]!;
  return (
    /^(?:die|diese|meine|deine|seine|ihre|unsere|eure|keine)$/iu.test(
      a.words[word - 1]!,
    ) &&
    feminineNoun(name) &&
    !personNoun(name) &&
    !/^(?:Familie|Polizei|Regierung|Firma|Gruppe|Klasse|Mehrheit|Zahl|Anzahl|Bevölkerung|Jugend|Presse|Menge|Hälfte|Mannschaft|Gesellschaft|Welt|Umwelt|Musik|Gesundheit|Kriminalität)$/u.test(
      name,
    )
  );
}
/** kein heiß, kein Heiß: a capital letter makes no noun. */
export function emptyCapital(b: Sentence, { to, from, into }: Edit) {
  return (
    /^\p{Ll}/u.test(from) &&
    /^\p{Lu}/u.test(into) &&
    !b.starts.has(to) &&
    !b.stops.has(to) &&
    !isGermanNoun(into) &&
    knownWord("de", from) &&
    !/^(?:etwas|nichts|viele?|einige|manche|alle|wenige?|alles|das|dem|im|am|beim|zum|vom|ein|auf|der|die|den|des|sie|ihnen)$/u.test(
      lower(b, to - 1),
    ) &&
    !/^(?:sie|ihnen|ihr(?:e[mnrs]?)?)$/iu.test(into) &&
    !/(?:ung|heit|keit|schaft|ion|tät|chen|lein|er|en)$/u.test(into)
  );
}
/** Hier ist deine Schlüssel; Die Tür sind offen: one or several? */
export function openCount(
  a: Sentence,
  b: Sentence,
  { at, to }: Edit,
  many: boolean,
) {
  const either = /^(?:die|diese|meine|deine|seine|ihre|unsere|eure|keine)$/iu;
  const after = a.words[at + 2];
  if (either.test(a.words[at + 1] ?? "") && after && keepsForm(after))
    return true;
  if (many) return false;
  // Die Kind spielen, Die Tür sind: article and verb say several.
  const first = possibleSubjects(b.words, b.stops, b.starts, to)[0];
  if (!first || first.at >= to) return false;
  const start = a.words.findIndex(
    (w, i) => i < at && either.test(w) && at - i <= 3,
  );
  // Die Tür sind: a feminine noun may stand for one.
  return start >= 0 && start === at - 2 && !feminineNoun(a.words[at - 1] ?? "");
}
