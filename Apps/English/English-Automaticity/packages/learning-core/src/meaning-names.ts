import type { Sentence } from "./meaning-diff";
import { lower } from "./meaning-clause";
import {
  classOf,
  englishVerb,
  finiteEnglish,
  functional,
  numberValue,
  preposition,
} from "./meaning-words";
import { germanVerbForms } from "./german-verb-table";
import { knownWord } from "./local-writing";

// Names of people and places. A correction leaves them as they are.
type Language = "en" | "de";
const persons =
  /^(?:anna|anne|ali|amir|ben|clara|daniel|david|emma|eva|felix|frank|hans|jan|jonas|julia|karl|klaus|lea|lena|leo|lisa|lukas|maria|marie|markus|martin|max|mia|michael|mina|nina|nora|omar|oskar|otto|paul|peter|sara|sarah|simon|sophie|stefan|thomas|tim|tom|vera|john|james|mary|kate|jack|jim|bob|alice|susan)$/u;
export const places =
  /^(?:berlin|hamburg|münchen|köln|bremen|wien|zürich|bern|basel|dresden|leipzig|frankfurt|deutschland|österreich|schweiz|italien|spanien|frankreich|england|london|paris|rom|madrid|iran|teheran|türkei|istanbul|europa|germany|france|spain|italy|austria|switzerland|america|europe|rome|vienna|tokyo|japan|china|india|canada|australia)$/u;
export const names = {
  test: (w: string) => persons.test(w) || places.test(w),
};
export function isName(language: Language, s: Sentence, i: number) {
  const w = s.words[i]!;
  if (!/^\p{Lu}[\p{Ll}'-]/u.test(w)) return false;
  const l = w.toLowerCase();
  if (names.test(l)) return true;
  if (
    /^(?:mr|mrs|ms|miss|dr|herr|herrn|frau|familie)$/u.test(lower(s, i - 1)) &&
    !s.stops.has(i)
  )
    return true;
  const first = i === 0 || s.starts.has(i);
  if (language === "de")
    // Marek kommt: an unknown word without an article before a verb
    return (
      !knownWord("de", w) &&
      germanVerbForms(lower(s, i + 1)).some((r) => r[2]) &&
      (first || preposition("de", lower(s, i - 1)))
    );
  if (first)
    return (
      !knownWord("en", w) &&
      (finiteEnglish.test(lower(s, i + 1)) || !!englishVerb(lower(s, i + 1)))
    );
  return (
    !numberValue("en", l) &&
    !/^(?:i|english|german|french|spanish|persian|internet)$/u.test(l) &&
    !classOf("en", l).length &&
    !functional("en", l) &&
    // "in the Garden": a capital letter on a common noun
    !(
      /^(?:an?|the|my|your|his|her|our|their)$/u.test(lower(s, i - 1)) &&
      knownWord("en", w)
    )
  );
}
