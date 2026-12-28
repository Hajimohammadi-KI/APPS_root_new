import { germanPlural } from "./german-noun-review";
import { germanVerbForms } from "./german-verb-table";
import type { WritingLanguage } from "./local-writing-model";

// A spelling suggestion has to be a word that can stand in this place. The
// nearest word by letters is no help when the sentence around it breaks.
const words = (list: string) =>
  new RegExp(`^(?:${list.replaceAll(" ", "|")})$`, "u");
const owner = words("my your his her our their the this these those a an");
const pastSlot = /(?:ed|ied)$/u;

/** context: the words in front, in small letters; following: as written. */
export function misplacedSpelling(
  lang: WritingLanguage,
  found: string,
  written: string,
  context: string,
  following: string,
): boolean {
  const left = /(\p{L}+)\s+$/u.exec(context)?.[1] ?? "";
  const right = /^\s+(\p{L}+)/u.exec(following)?.[1] ?? "";
  const word = found.toLowerCase();
  const starts = /(?:^|[.!?]\s+)$/u.test(context);
  if (lang === "en") {
    // "He gave it to sukh.", "sukh was angry": such needs its noun.
    if (word === "such")
      return (
        !words("as no any").test(left) &&
        (!right ||
          words(
            "is was are were has had have do does did will can said says went gave refuse start started like likes and or but to in on at",
          ).test(right))
      );
    // "Envide your friends": nobody envied them, the verb asks for something.
    if (starts && pastSlot.test(word) && right === "your") return true;
    // "the priviledge of": a noun stands between the and of.
    if (
      pastSlot.test(word) &&
      owner.test(left) &&
      (right === "of" || !right) &&
      !/(?:seed|need|weed|speed|breed|bed|shed|feed|deed)$/u.test(word)
    )
      return true;
    return false;
  }
  // "Hans brauchts": brauchst belongs to du.
  if (
    /ts$/u.test(written) &&
    /st$/u.test(word) &&
    !/(?:^|\s)du(?!\p{L})/u.test(context) &&
    right.toLowerCase() !== "du" &&
    germanVerbForms(word).length > 0
  )
    return true;
  // "und Kätze bleiben im Haus": several, so not Katze.
  return (
    /^\p{Lu}\p{L}*e$/u.test(found) &&
    (germanPlural(found) ?? found) !== found &&
    (starts || /^(?:und|oder)$/u.test(left)) &&
    /^\p{Ll}+n$|^sind$/u.test(right) &&
    germanVerbForms(right).some((r) => r[1] === "present" || r[1] === "past")
  );
}
