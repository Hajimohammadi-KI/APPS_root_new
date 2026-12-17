import type { CorrectionPoint } from "./correction-feedback";
import { spellingExplanation } from "./automaticity/spelling-feedback";
import { en } from "./local-writing-en";
import { de } from "./local-writing-de";
import { network } from "./local-writing-network";
import {
  lookup,
  confidence,
  signals,
  type Lexicon,
  type WritingLanguage,
  type EditType,
} from "./local-writing-model";

// Initialise one language on the first free response, never during a closed test.
const banks: Partial<Record<WritingLanguage, Lexicon>> = {};
type Kind = "spelling" | "case" | "perfect" | "preposition" | "article";
type Choice = { replacement: string; kind: Kind };
const perfect = new Map(
  Object.entries({
    went: "gone",
    wrote: "written",
    ate: "eaten",
    chose: "chosen",
    came: "come",
    drew: "drawn",
    took: "taken",
    broke: "broken",
    drove: "driven",
    began: "begun",
    gave: "given",
    flew: "flown",
    knew: "known",
    spoke: "spoken",
    stole: "stolen",
    drank: "drunk",
    sang: "sung",
    threw: "thrown",
    forgot: "forgotten",
    grew: "grown",
    fell: "fallen",
    swam: "swum",
    ran: "run",
    saw: "seen",
    wore: "worn",
    did: "done",
  }),
);
const governed = new Map(
  Object.entries({
    interested: ["on for", "in"],
    depends: ["of", "on"],
    depend: ["of", "on"],
    depending: ["of", "on"],
    afraid: ["from", "of"],
    responsible: ["of", "for"],
    proud: ["from", "of"],
    capable: ["for", "of"],
    rely: ["of", "on"],
  }),
);
function grammatical(
  lex: Lexicon,
  lang: WritingLanguage,
  before: string[],
  word: string,
  right: string,
  after: string,
): Choice | null {
  const left = before.at(-1) ?? "",
    next = right.toLowerCase(),
    prev = before.at(-2) ?? "";
  if (!left || !next || word !== word.toLowerCase()) return null;
  const score = (y: string) =>
    confidence(network, signals(lex, left, word, next, y, "grammar"));
  if (lang === "en") {
    if (
      word === "a" &&
      /^[aeio][a-z]+$/.test(right) &&
      !/^(?:one|once|euro|ewe|eu|uni|use)/.test(right) &&
      lex.association(lex.id("an"), lex.id(next)) >= 5 &&
      !lex.association(lex.id("a"), lex.id(next)) &&
      score("an") > 0.78
    )
      return { replacement: "an", kind: "article" };
    const p = perfect.get(word);
    if (
      p &&
      /^(?:has|had|have)$/.test(left) &&
      prev &&
      !/^(?:what|that|which|who|whom|we've)$/.test(prev) &&
      // Present-tense homographs (a saw, a fall, etc.) need independent evidence.
      !/^(?:saw|fell|wore|broke)$/.test(word) &&
      (score(p) > 0.65 ||
        lex.association(lex.id("have"), lex.id(p)) >= 5 ||
        (left === "have" &&
          /^(?:might|must|may|should|could|would)$/.test(prev) &&
          lex.frequency(lex.id(p)) >= 5))
    )
      return { replacement: p, kind: "perfect" };
    const [wrong, replacement] = governed.get(left) ?? [];
    if (
      wrong?.split(" ").includes(word) &&
      replacement &&
      !/^(?:with|on)$/.test(next) &&
      !(
        left === "interested" &&
        /^(?:behalf|account|monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/.test(
          next,
        )
      ) &&
      score(replacement) > 0.84
    )
      return { replacement, kind: "preposition" };
    if (
      left === "good" &&
      word === "in" &&
      next.endsWith("ing") &&
      score("at") > 0.91
    )
      return { replacement: "at", kind: "preposition" };
    return null;
  }
  if (
    /^(?:aus|bei|mit|nach|seit|von|zu|ohne|gegen|für|durch)$/u.test(left) &&
    /^[A-ZÄÖÜ]/u.test(right)
  ) {
    // A preposition can instead be part of an idiom, an infinitive, a
    // relative clause or a longer noun modifier. Do not infer gender there.
    if (
      prev === "," ||
      prev === "was" ||
      (left === "zu" && prev === "und") ||
      (left === "aus" && before[0] === "von") ||
      after === "-" ||
      /end(?:e|en|er|es|em)$/u.test(after)
    )
      return null;
    const observed = lex.gender(next);
    const gender =
      observed === "-" &&
      next.length >= 6 &&
      /(?:ung|heit|keit|schaft|tion)$/u.test(next)
        ? "f"
        : observed;
    const dat = /^(?:aus|bei|mit|nach|seit|von|zu)$/u.test(left);
    if (
      !(dat ? /^(?:die|das|ein|eine|einen)$/ : /^(?:dem|einem|einer)$/).test(
        word,
      )
    )
      return null;
    if (gender === "f" || gender === "n" || gender === "m") {
      const definite = word.startsWith("d");
      // Do not change a possible plural reading or a following genitive.
      if (word === "die" && gender !== "f" && /(?:en|er|el|s)$/.test(next))
        return null;
      const replacement = definite
        ? dat
          ? gender === "f"
            ? "der"
            : "dem"
          : gender === "f"
            ? "die"
            : gender === "m"
              ? "den"
              : "das"
        : dat
          ? gender === "f"
            ? "einer"
            : "einem"
          : gender === "f"
            ? "eine"
            : gender === "m"
              ? "einen"
              : "ein";
      if (word !== replacement && score(replacement) > 0.83)
        return { replacement, kind: "case" };
    }
  }
  if (
    word === "an" &&
    /^(?:interessiere|interessiert|interessieren|interessierst)$/u.test(prev) &&
    /^(mich|dich|sich|uns|euch)$/.test(left) &&
    lex.association(lex.id(left), lex.id("für")) >= 5 &&
    /^[A-ZÄÖÜ]/u.test(right)
  )
    return { replacement: "für", kind: "preposition" };
  return null;
}
function spell(
  lex: Lexicon,
  lang: WritingLanguage,
  left: string,
  token: string,
  right: string,
): Choice | null {
  const w = token.toLowerCase(),
    capital = w !== token;
  const discourse =
    lang === "en" &&
    capital &&
    (!left || /^[.!?]$/u.test(left)) &&
    right === ",";
  if (
    w.length < 5 ||
    w.length > 21 ||
    lex.protectedWord(w) ||
    (!left && !right) ||
    (capital &&
      (!/^[A-ZÄÖÜ][a-zäöüß]+$/u.test(token) ||
        /^(herr|frau|dr|liebe|lieber|hallo|heißt|mr|mrs|ms|miss|dear|hello)$/u.test(
          left,
        ))) ||
    (!discourse && /^(?:no|never|nicht|kein)/u.test(w))
  )
    return null;
  const choices = new Map<string, number>();

  // Two adjacent letter swaps can move a single letter two positions.
  // Restrict this wider search to a named language in a language-learning phrase.
  if (
    capital &&
    lang === "de" &&
    /^(?:lerne|lernst|lernt|lernen|spreche|spricht|sprechen|übe|üben)$/u.test(
      left,
    )
  ) {
    const names = [
      "Deutsch",
      "Englisch",
      "Französisch",
      "Spanisch",
      "Italienisch",
      "Persisch",
    ];
    for (let i = 1; i < w.length - 2; i++) {
      const a = w.slice(0, i),
        b = w.slice(i + 3),
        s = w.slice(i, i + 3);
      const name = names.find(
        (n) =>
          n.toLowerCase() === a + s[2] + s.slice(0, 2) + b ||
          n.toLowerCase() === a + s.slice(1) + s[0] + b,
      );
      if (name) return { replacement: name, kind: "spelling" };
    }
  }
  const tryWord = (y: string, t: EditType) => {
    if (
      lang === "de" &&
      (t === "substitute" ||
        t === "remove" ||
        (w.endsWith("le") && y.endsWith("el")) ||
        (w.endsWith("s") && y.endsWith("es") && t === "insert"))
    )
      return;
    // A clipped pronoun (sieht's), a contracted adjective (bessre) or
    // a plausible past-tense ending should not become a different form
    // just because that form is more frequent in the training texts.
    if (
      lang === "de" &&
      ((t === "transpose" &&
        w.endsWith("ts") &&
        y.endsWith("st") &&
        left !== "du" &&
        right !== "du") ||
        (t === "transpose" &&
          w.endsWith("re") &&
          y.endsWith("er") &&
          right &&
          lex.words[lex.id(right)]?.match(/^\p{Lu}/u)) ||
        (/ttzen$/u.test(w) &&
          (/tzen$/u.test(y) || (left !== "gestern" && /tzten$/u.test(y)))))
    )
      return;
    const id = lex.id(y);
    if (id < 0 || y.length < 5) return;
    let correct = lex.words[id]!;
    if (
      capital &&
      lang === "en" &&
      (t !== "transpose" ||
        (!/^(?:english|german|french|spanish|italian|germany|england|austria|britain|berlin|london|france)$/.test(
          y,
        ) &&
          (!!left || !/^(?:although|unless|because|despite)$/u.test(y))))
    )
      return;
    if (capital && !left && t === "transpose" && w.length >= 6 && correct === y)
      correct = y[0]!.toUpperCase() + y.slice(1);
    if ((correct !== y) !== capital) return;
    const a = lex.association(lex.id(left), id),
      b = lex.association(id, lex.id(right));
    // Substitutions can turn rare valid words into common ones. Require an
    // observed collocation and avoid changing a single vowel or regional spelling.
    if (
      (t === "substitute" && ((!a && !b) || w.length < 7)) ||
      (!a && !b && w.length < 6)
    )
      return;
    const value = confidence(network, signals(lex, left, w, right, y, t));
    // A single adjacent transposition of a long word is much more
    // distinctive than a substitution. Require a clear gap over any rival.
    if (lex.frequency(id) <= 2 && t !== "transpose") return;
    const prior =
      t === "transpose"
        ? w.length >= 7
          ? 0.66
          : w.length >= 6
            ? 0.49
            : 0.27
        : t === "double"
          ? 0.26
          : t === "substitute"
            ? -0.21
            : t === "insert" && w.length >= 8
              ? 0.34
              : 0;
    const suffix =
      lang === "de" &&
      capital &&
      t === "insert" &&
      /^(?:die|eine|der|einer|[a-zäöüß]{4,}e)$/u.test(left) &&
      y.endsWith("ung") &&
      w.length >= 8;
    const rank = value + prior + 0.028 * (a + b) + (suffix ? 0.28 : 0);
    if (rank > (choices.get(correct) ?? 0)) choices.set(correct, rank);
  };
  const letters =
    lang === "en"
      ? "abcdefghijklmnopqrstuvwxyz"
      : "abcdefghijklmnopqrstuvwxyzäöüß";
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i),
      b = w.slice(i + 1),
      c = w[i]!;
    if (b && b[0] !== c) {
      const swapped = a + b[0] + c + b.slice(1);
      if (
        discourse &&
        /^(?:however|nevertheless|furthermore|additionally|moreover|otherwise|therefore|despite|meanwhile|consequently|finally|unfortunately)$/u.test(
          swapped,
        )
      )
        return {
          replacement: swapped[0]!.toUpperCase() + swapped.slice(1),
          kind: "spelling",
        };
      tryWord(swapped, "transpose");
    }
    if (discourse) continue;
    if (b || w[i - 1] === c)
      tryWord(a + b, w[i - 1] === c ? "double" : "remove");
    for (const v of letters) {
      tryWord(a + v + c + b, "insert");
      if (
        v !== c &&
        b &&
        w.length >= 7 &&
        !(/[aeiouäöü]/u.test(v) && /[aeiouäöü]/u.test(c))
      )
        tryWord(a + v + b, "substitute");
    }
  }
  const [first, second] = [...choices].sort((a, b) => b[1] - a[1]);
  if (!first || first[1] < 0.69 || (second && first[1] - second[1] < 0.23))
    return null;
  return { replacement: first[0], kind: "spelling" };
}
function explain(
  kind: Kind,
  original: string,
  replacement: string,
  support: WritingLanguage | "fa",
) {
  if (kind === "spelling")
    return spellingExplanation(original, replacement, support);
  if (kind === "article")
    return support === "fa"
      ? "این واژه با صدای واکه شروع می‌شود. قبل از آن از an استفاده کن."
      : support === "de"
        ? "Vor einem Vokallaut steht an."
        : "Use an before a vowel sound.";
  if (kind === "perfect")
    return support === "fa"
      ? "بعد از فعل کمکی در زمان کامل، شکل سوم فعل را بررسی کن."
      : support === "de"
        ? "Prüfe das Partizip nach dem Hilfsverb."
        : "Check the past participle after the auxiliary.";
  if (kind === "case")
    return support === "fa"
      ? "حالت دستوری بعد از حرف اضافه و جنس اسم را با حرف تعریف پیشنهادی مقایسه کن."
      : support === "de"
        ? "Vergleiche den Kasus nach der Präposition und das Genus des Nomens."
        : "Check the case after the preposition and the gender of the noun.";
  return support === "fa"
    ? "این ترکیب معمولاً با حرف اضافهٔ پیشنهادی می‌آید. مطمئن شو معنای موردنظرت حفظ شده است."
    : support === "de"
      ? "Diese Verbindung steht meist mit der vorgeschlagenen Präposition. Prüfe die Bedeutung."
      : "This expression usually takes the suggested preposition. Check your intended meaning.";
}
// The network ranks local token replacements. No free generation, insertion
// of facts, change to a numeric value, grading or writing back into the draft.
export function predictLocalEdits(
  response: string,
  lang: WritingLanguage,
  support: WritingLanguage | "fa",
) {
  if (
    response.length > 1600 ||
    /[^\p{Script=Latin}\p{M}0-9\s.,!?;:'’()-]/u.test(response)
  )
    return null;
  const seq = [
    ...response.matchAll(/[A-Za-zäöüÄÖÜß]+(?:['’][A-Za-z]+)?|[^\s]/gu),
  ];
  if (seq.length < 2 || seq.length > 150) return null;
  const lex = (banks[lang] ??= lookup(lang === "en" ? en : de));
  const lower = seq.map((m) => m[0].toLowerCase());
  let cursor = 0,
    out = "",
    previous = -2;
  const points: CorrectionPoint[] = [];
  for (let i = 0; i < seq.length; i++) {
    const m = seq[i]!,
      original = m[0],
      start = m.index!,
      end = start + original.length;
    if (
      !/^[a-zA-ZäöüÄÖÜß]+$/u.test(original) ||
      /[-'’\p{M}\p{N}]/u.test(
        (response[start - 1] ?? "") + (response[end] ?? ""),
      )
    )
      continue;
    const left = lower[i - 1] ?? "",
      right = seq[i + 1]?.[0] ?? "";
    const change =
      grammatical(
        lex,
        lang,
        lower.slice(Math.max(0, i - 3), i),
        original,
        /^\p{L}/u.test(right) ? right : "",
        lower[i + 2] ?? "",
      ) ?? spell(lex, lang, left, original, right.toLowerCase());
    if (!change) continue;
    if (i === previous + 1 || points.length >= 3) return null;
    previous = i;
    const { replacement, kind } = change;
    points.push({
      original,
      corrected: replacement,
      category:
        support === "fa"
          ? kind === "spelling"
            ? "املا"
            : "دستور و ترکیب"
          : support === "de"
            ? kind === "spelling"
              ? "Schreibung"
              : "Grammatik"
            : kind === "spelling"
              ? "Spelling"
              : "Grammar",
      explanation: explain(kind, original, replacement, support),
    });
    out += response.slice(cursor, start) + replacement;
    cursor = end;
  }
  return points.length
    ? { correction: out + response.slice(cursor), points }
    : null;
}
