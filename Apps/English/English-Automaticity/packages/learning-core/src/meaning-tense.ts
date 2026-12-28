import type { Edit, Sentence } from "./meaning-diff";
import {
  bareVerb,
  has,
  helper,
  lower,
  ownClause,
  pastNearby,
  timeFrame,
  type Pair,
} from "./meaning-clause";
import { englishForms } from "./english-verb-table";
import { letterDistance, type MeaningKind } from "./meaning-words";
import { clauseRange, possibleSubjects } from "./german-subjects";
import { germanVerbForms, type GermanForm } from "./german-verb-table";

// Another tense or mood is another statement, unless the draft itself
// speaks about the past or about something unreal.
const pastSign = {
  en: /\b(?:yesterday|ago|last (?:night|weekend|week|month|year|summer|winter|spring|autumn|monday|tuesday|wednesday|thursday|friday|saturday|sunday|time)|(?:in|between|from|by|until|during|before|after) (?:the year )?(?:1[89]|20[01])\d|when (?:i|he|she|we|they|you) (?:was|were)|as a child|once upon)\b/iu,
  de: /(?:^|\s)(?:gestern|vorgestern|letzte[nrs]?|vorige[nrs]?|vergangene[nrs]?|damals|früher|vor (?:\p{L}+ ){1,2}(?:jahren?|monat(?:en)?|wochen?|tagen?|stunden?)|(?:1[89]|20)\d\d)(?=\s|[,.!?]|$)/iu,
} as const;
const open =
  /^(?:hätte|wäre|würde|könnte|müsste|dürfte|sollte|möchte|käme|ginge|gäbe|bliebe|ließe|fände|wüsste)/iu;
const rulers = new Set(
  "können müssen dürfen sollen wollen mögen werden lassen gehen helfen hören sehen lernen bleiben".split(
    " ",
  ),
);
/** muss, wird, zu: an infinitive follows. */
export const ruler = {
  test: (w: string) =>
    /^(?:zu|bitte)$/iu.test(w) ||
    germanVerbForms(w).some((r) => rulers.has(r[0])),
};

/** der (weit) verbreiteten Annahme: an adjective between article and noun */
export const attribute = (s: Sentence, i: number) => {
  const article =
    /^(?:de[rmns]|die|das|(?:(?:k|m|d|s)?ein|ihr|unser|eur|dies|jed|welch|all|viel)(?:e[mnrs]?)?)$/u;
  return (
    /^\p{Lu}/u.test(s.words[i + 1] ?? "") &&
    !s.stops.has(i + 1) &&
    (article.test(lower(s, i - 1)) ||
      (/^(?:weit|sehr|zu|so|neu|frisch|kurz|lange|gut|schlecht|oft|immer|bereits|zuvor|kürzlich|wiederholt|stark|nicht|noch|\p{Ll}{3,}(?:ig|lich|isch))$/u.test(
        s.words[i - 1] ?? "",
      ) &&
        !s.stops.has(i) &&
        article.test(lower(s, i - 2))))
  );
};
/** A different tense or mood that no other word of the draft supports. */
export function verbChange(pair: Pair, edit: Edit): MeaningKind | undefined {
  if (!edit.from || !edit.into) return;
  return pair.language === "en"
    ? englishTense(pair, edit)
    : germanTense(pair, edit);
}
/** Not until then did we realise: the new do carries the tense. */
export const supported = (edits: readonly Edit[], place: number) =>
  edits.some((e) =>
    e.into && !e.from
      ? /^(?:do|does|did)$/iu.test(e.into) && e.to < place
      : !e.into && /^(?:do|does|did|is|are|am|was|were)$/iu.test(e.from),
  );
function englishTense({ a, b, edits }: Pair, { at, to, from, into }: Edit) {
  const x = from.toLowerCase(),
    y = into.toLowerCase();
  const modal = (w: string) =>
    /^(?:can|may|will|shall)$/u.test(w)
      ? "real"
      : /^(?:could|might|would|should)$/u.test(w)
        ? "open"
        : undefined;
  if (modal(x) && modal(y))
    return modal(x) !== modal(y) &&
      !(modal(y) === "open" && pastSign.en.test(a.text))
      ? "mood"
      : undefined;
  const [first, second] = englishForms(x, y);
  const p = first?.forms,
    q = second?.forms;
  if (!p || !q || [...p].some((form) => q.has(form))) return;
  // vital that she know: a wish, not a fact
  if (
    p.has("base") &&
    q.has("present") &&
    has(
      a,
      /^(?:vital|important|essential|necessary|crucial|recommend(?:s|ed)?|suggest(?:s|ed)?|insist(?:s|ed)?|demand(?:s|ed)?|require(?:s|d)?|request(?:s|ed)?|propose(?:s|d)?)$/iu,
      at - 7,
      at,
    ) &&
    has(a, /^that$/iu, at - 5, at)
  )
    return "mood" as const;
  const now = (f: ReadonlySet<string>) => f.has("base") || f.has("present");
  // you have ever made, you have ever makes
  const h = helper(a, at),
    k = helper(b, to);
  if (
    h === k &&
    ((/^(?:have|has|had|having)$/u.test(h) &&
      p.has("participle") &&
      !q.has("participle")) ||
      (/^(?:is|are|was|were|be|been)$/u.test(h) &&
        (p.has("participle") || p.has("ing")) &&
        !q.has("participle") &&
        !q.has("ing")) ||
      // will go, will went
      (bareVerb.test(h) &&
        p.has("base") &&
        !q.has("base") &&
        !(h === "to" && q.has("ing"))))
  )
    return "tense" as const;
  if (k && (h || !q.has("past"))) return;
  if (supported(edits, to)) return;
  if (now(p) && q.has("past") && !now(q)) {
    // works here since 2020, has worked here since 2020
    if (/^(?:have|has)$/u.test(k) && has(b, /^(?:since|for)$/iu, to)) return;
    const [start] = ownClause("en", a, at);
    const frame = timeFrame("en", a, at)
      .map((i) => a.words[i])
      .join(" ");
    return pastSign.en.test(frame) ||
      pastNearby("en", a, at) ||
      has(a, /^(?:wish|wishes)$/iu, start - 3, at) ||
      // If I have time, I would come; as if he knows it
      (/^(?:if|though)$/u.test(lower(a, start)) &&
        has(a, /^(?:would|could|might|as)$/iu))
      ? undefined
      : ("tense" as const);
  }
  if (p.has("past") && !now(p) && now(q) && !q.has("past")) return "tense";
  return;
}
function germanTense({ a, b }: Pair, { at, to, from, into }: Edit) {
  const P = germanVerbForms(from),
    Q = germanVerbForms(into);
  if (!P.length || !Q.length || attribute(a, at)) return;
  // bei kleinen Betreiben: a noun
  if (/^\p{Lu}/u.test(from) && !a.starts.has(at)) return;
  // Sie bliebt: only ihr has this form, so the letters are mixed up.
  if (
    P.every((r) => r[2] === "ihr") &&
    !has(a, /^ihr$/iu) &&
    letterDistance(from.toLowerCase(), into.toLowerCase()) < 2
  )
    return;
  const forms = (list: typeof P) => new Set<GermanForm>(list.map((r) => r[1]));
  const p = forms(P),
    q = forms(Q);
  const [start, end] = clauseRange(b.words, b.stops, to);
  const others = b.words
    .slice(start, end + 1)
    .filter((_, i) => i + start !== to);
  // Ich tanzen? Niemals! The infinitive names the idea.
  if (
    p.has("infinitive") &&
    at > 0 &&
    at <= 2 &&
    a.stops.has(at + 1) &&
    /^[^.!?]*\?/u.test(a.text)
  )
    return "mood" as const;
  // muss … prüfen, würde … schwimmen
  const ruled = others.some((w) => ruler.test(w));
  if (q.has("infinitive") && ruled) return;
  // wolle … haben, wolle … hatten
  if (p.has("infinitive") && ruled && !q.has("participle") && !p.has("past"))
    if (!q.has("present")) return "tense" as const;
  // hat … gesagt, ist … worden
  if (
    q.has("participle") &&
    others.some((w) =>
      germanVerbForms(w).some((r) =>
        ["haben", "sein", "werden"].includes(r[0]),
      ),
    )
  )
    return;
  if ([...p].some((f) => q.has(f) && f !== "infinitive")) return;
  const rest = a.words.filter((_, i) => i !== at);
  // Wenn ich Zeit hätte, komme ich: one half is unreal already.
  const unreal =
    /(?:^|\s)als (?:ob|wenn)(?=\s)/iu.test(a.text) ||
    (rest.some((w) => open.test(w)) &&
      !/\?\s*$/u.test(a.text) &&
      !/^(?:wie|was|wer|wen|wem|wo|wohin|woher|wann|warum|ob|dass|bis|de[rnm]|die|das|dessen|deren|denen)$/iu.test(
        b.words[start] ?? "",
      ) &&
      (/(?:^|\s)(?:wenn|falls|sonst)(?=\s)/iu.test(a.text) ||
        open.test(a.words[0]!) ||
        open.test(b.words[0]!)));
  if (q.has("hypothetical") && !q.has("past"))
    return unreal ? undefined : ("mood" as const);
  if (p.has("hypothetical") && !p.has("past")) return "mood" as const;
  if (p.has("reported") !== q.has("reported") && (p.size === 1 || q.size === 1))
    if (p.has("reported") ? p.size === 1 : q.size === 1) return "mood" as const;
  if (p.has("present") && q.has("past")) {
    // hat gemacht, hatte gemacht: both speak about the past.
    if (
      P.some((r) => /^(?:haben|sein)$/u.test(r[0])) &&
      others.some((w) => /^\p{Ll}/u.test(w) && participle.test(w)) &&
      !/(?:^|\s)(?:nachdem|bevor|ehe|vorher|zuvor)(?=\s)/iu.test(a.text)
    )
      return "tense" as const;
    const frame = timeFrame("de", a, at)
      .map((i) => a.words[i])
      .join(" ");
    const [first, last] = ownClause("de", a, at);
    const own = a.words.slice(first, last + 1).join(" ");
    if (
      /(?:^|\s)(?:jetzt|heute|nun|noch|inzwischen|morgen)(?=\s|$)/iu.test(own)
    )
      return "tense" as const;
    // Als ich klein war: a clause of time, not größer als er, insofern … als
    const when =
      /(?:^|[,.!?]\s*|\s)als (?:ich|er|sie|wir|es|du|ihr|man|mein|meine|der|die|das)\s/iu.test(
        a.text.replace(
          /(?:er|mehr|weniger|anders|sowohl|umso \p{L}+),? als/giu,
          "",
        ),
      ) && !has(a, /^(?:insofern|weniger|mehr|vielmehr|eher|umso)$/iu);
    return pastSign.de.test(frame) || when || pastNearby("de", a, at)
      ? undefined
      : ("tense" as const);
  }
  if (p.has("past") && q.has("present")) return "tense" as const;
  return;
}
const participle =
  /^(?:\p{L}*ge\p{L}{2,}(?:t|en)|\p{L}+iert|(?:be|ver|er|ent|zer|miss|über|unter|hinter|wider)\p{L}{3,}(?:t|en)|passiert|worden)$/u;
const moving =
  /(?:gegangen|kommen|gefahren|geflogen|gelaufen|gereist|gestiegen|gefallen|geblieben|passiert|gescheitert|geworden|gewesen|geschlafen|gestanden|gewacht|gezogen|gestorben|geschehen|verschwunden|erschienen|begegnet|gelungen|gewachsen|gekehrt|gewandert|geschwommen|gerannt|gesprungen|getreten|gefolgt|entstanden|gelandet)$/u;
/** hat gegangen, ist gegangen; habe angekommen, sei angekommen */
export function perfectHelper({ language, a }: Pair, { at, from, into }: Edit) {
  if (language !== "de") return false;
  const P = germanVerbForms(from).filter((r) => /^(?:haben|sein)$/u.test(r[0])),
    Q = germanVerbForms(into).filter((r) => /^(?:haben|sein)$/u.test(r[0]));
  if (!P.some((p) => Q.some((q) => p[1] === q[1] && p[2] === q[2])))
    return false;
  const [start, end] = clauseRange(a.words, a.stops, at);
  const done = a.words.slice(start, end + 1).filter((w) => participle.test(w));
  // Das Tor ist geöffnet, Er hat geöffnet: a state is no action.
  return P[0]![0] === "haben"
    ? done.some((w) => moving.test(w))
    : done.some((w) => !moving.test(w)) &&
        (has(a, /^(?:sich|mich|dich)$/iu, start, end + 1) ||
          possibleSubjects(a.words, a.stops, a.starts, at)[0]?.animate ===
            true);
}
