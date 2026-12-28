import type { Edit } from "./meaning-diff";
import { lower, type Pair } from "./meaning-clause";
import {
  classOf,
  englishVerb,
  fold,
  functional,
  inflected,
  numberValue,
  type MeaningKind,
} from "./meaning-words";
import { englishRecheck } from "./english-recheck";
import { germanRecheck } from "./german-recheck";
import { germanVerbForms } from "./german-verb-table";
import { intendedParticiple } from "./german-participles";
import { knownWord, listedWord, spellingSettled } from "./local-writing";

// The second look at a corrected sentence: does the change finish the job,
// does it fit a word that is itself wrong, or was another word meant? A half
// correction teaches a wrong form, so it is held back like a new meaning.
export function recheck(pair: Pair, edit: Edit): MeaningKind | undefined {
  if (!edit.into) return;
  return (
    brokenWord(pair, edit) ??
    (rivalWord(pair, edit) ? "unclear" : undefined) ??
    (pair.language === "en"
      ? englishRecheck(pair, edit)
      : germanRecheck(pair, edit))
  );
}

/** buss, DrogenVerkäufer, Although't: no form that the language has. */
function brokenWord({ language, b }: Pair, { from, into }: Edit) {
  const inner = /\p{Ll}\p{Lu}/u;
  if (inner.test(into) && !inner.test(from)) return "incomplete" as const;
  if (
    knownWord(language, into.replace(/['’]s?$/u, "")) ||
    numberValue(language, into) ||
    classOf(language, into).length ||
    functional(language, into) ||
    b.words.length < 2
  )
    return;
  if (language === "de") return;
  if (englishVerb(into)) return;
  return (from && knownWord("en", from) && !/^\p{Lu}/u.test(from)) ||
    /'/u.test(into)
    ? ("incomplete" as const)
    : undefined;
}
/**
 * invet: invent or invest? A misspelling with two likely readings is a
 * question for the writer, unless the words beside it settle the matter.
 */
function rivalWord({ language, a }: Pair, { at, from, into }: Edit) {
  const x = from.toLowerCase(),
    y = into.toLowerCase();
  if (
    x.length < 4 ||
    (language === "en" ? listedWord("en", from) : knownWord("de", from)) ||
    (language === "de" &&
      (germanVerbForms(from).length ||
        intendedParticiple(x)?.right === y ||
        inflected("de", x, y))) ||
    fold(x) === fold(y) ||
    /['-]/u.test(x + y)
  )
    return false;
  return !spellingSettled(
    language,
    from,
    into,
    lower(a, at - 1),
    lower(a, at + 1),
  );
}
