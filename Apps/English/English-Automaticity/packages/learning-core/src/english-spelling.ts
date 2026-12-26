import type { Lexicon, EditType } from "./local-writing-model";

// Several legitimate words share these neighbours. Use the grammar of
// the phrase, not the most frequent spelling (present, silence, since).
export function spellingFrame(
  word: string,
  left: string,
  right: string,
  before: string,
) {
  if (word === "devided" && right === "into") return "divided";
  if (
    word === "deside" &&
    /^(?:to|should|must|can|will)$/u.test(left) &&
    /^(?:between|whether|when|by|how|what|which|where|if)$/u.test(right)
  )
    return "decide";
  if (
    word === "fourty" &&
    /^(?:[a-z]{2,}s|people|children|men|women|new|more|percent|hundred|thousand|million)$/u.test(
      right,
    ) &&
    !/^(?:a|an|the|my|our|her|his|your|their)$/u.test(left)
  )
    return "forty";
  if (
    word === "essey" &&
    /^(?:an|the|my|his|her|your|our|their|short|long|academic|first|final)$/u.test(
      left,
    )
  )
    return "essay";
  if (
    word === "persent" &&
    /(?:\b(?:hundred|thousand|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)|\d)\s+$/iu.test(
      before,
    )
  )
    return "percent";
  if (
    word === "sience" &&
    (/^(?:fair|fiction|teacher|project|class|lessons?|courses?|museum|department|education|laboratory)$/u.test(
      right,
    ) ||
      /^(?:computer|political|social|medical|environmental|applied)$/u.test(
        left,
      ))
  )
    return "science";
}

// In these verbs the final syllable takes stress. The regular suffix
// check would otherwise protect a missing consonant as an inflection.
export function stressedForm(lex: Lexicon, word: string) {
  const stem =
    /^(?:begin|forget|regret|occur|(?:con|de|in|pre|re|trans)fer|control|equip|compel|propel|upset)(?=ing$|ed$)/u.exec(
      word,
    )?.[0];
  if (!stem) return;
  const candidate = stem + stem.at(-1) + word.slice(stem.length);
  if (lex.id(candidate) >= 0) return candidate;
}

// Expand the existing one-edit search for phonetic errors. Approve
// patterns only in an already known, lower-case, frequent target.
export function academicSpelling(
  word: string,
  target: string,
  edit: EditType,
  at: number,
) {
  if (
    at < 1 ||
    word.length < 6 ||
    target.length < 6 ||
    word[0] !== target[0] ||
    !/^[a-z]+$/u.test(word)
  )
    return false;
  const source = word[at]!,
    correct = target[at]!;
  if (edit === "substitute") {
    const pair = source + correct;
    if (/^(?:sc|cs|tc|ct)$/u.test(pair) && /^[eiy]/u.test(target.slice(at + 1)))
      return true;
    if (at >= word.length - 2 || !/^[aeiou]{2}$/u.test(pair)) return false;
    return /(?:ages?|ances?|ences?|ments?|ity|tion(?:s|al)?|ants?|ents?|tive|sive|ly|able|ical|ous|ures?|ases?|ased|asing|ies|ible|isms?|ful|ness|ate|ated|ating|ary|ory|omy|lel)$/u.test(
      target,
    );
  }
  if (edit === "remove") {
    return (
      at >= 2 &&
      at < word.length - 1 &&
      word.length >= 8 &&
      /[aeiou]/u.test(source) &&
      /[aeiou]/u.test(word[at - 1]! + word[at + 1]!)
    );
  }
  if (edit === "insert") {
    return (
      at >= 2 &&
      at < word.length - 1 &&
      word.length >= 7 &&
      ((correct === "n" && /[cstvdgm]/u.test(source)) ||
        (correct === "m" && /[bp]/u.test(source)))
    );
  }
  return false;
}
