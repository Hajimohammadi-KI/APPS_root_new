import { germanVerbForms } from "./german-verb-table";

// seit, bis, während, als and wie open a dependent clause, but a phrase as
// well: "Seit gestern bin ich krank, ich habe Fieber." There the finite verb
// stands right before its subject, and no subject comes earlier. Both halves
// are main clauses, so the second one keeps its order.

const both =
  /^(?:seit|bis|während|als|da|damit|seitdem|wie|statt|anstatt|außer)$/iu;
const question = /^(?:wie|wo|wohin|woher|womit|was|wer|wen|wem|wann|warum)$/iu;
/** Wenn möglich komme ich früher. */
const shortened =
  /^(?:wenn|falls|sobald|wo|soweit|sofern) (?:irgend |überhaupt )?(?:möglich|nötig|notwendig|erforderlich|gewünscht|vorhanden|erlaubt|bekannt) /iu;
const early = /^(?:ich|du|er|wir|ihr|man)$/u;
const subject =
  /^(?:ich|du|er|sie|es|wir|ihr|man|Sie|alle|alles|jemand|niemand|jeder|keiner|nichts|der|die|das|ein|eine|kein|keine|dies(?:er|e|es)?|(?:mein|dein|sein|ihr|unser|euer)e?|unsre|eure|\p{Lu}\p{Ll}+)$/u;
const finite = (word: string) =>
  germanVerbForms(word).some(
    ([, form]) =>
      form === "present" || form === "past" || form === "hypothetical",
  );

const remark =
  /^(?:(?:ganz|mal|nur|einmal) )?(?:ehrlich|offen|kurz|anders|genau|genauer|grob|besser|nebenbei|streng|vereinfacht|einfach|deutlich|knapp|allgemein|bildlich|unter uns|im Vertrauen|wie) (?:gesagt|gesprochen|gefragt|genommen|ausgedrückt|bemerkt|formuliert|betrachtet|gestanden)$/iu;
const condition =
  /^(?:und |aber |also |denn |oder )?(?:wenn|falls|sofern|sobald|solange|weil|da|obwohl|obgleich|nachdem|bevor|ehe|seit|seitdem|als|während)(?!\p{L})/iu;
const goesOn =
  /^(?:was|wer|wen|wem|wie|wo|wohin|woher|wann|warum|dass|ob|der|die|das|den|dem|dessen|deren|und|oder|aber|sondern|um|ohne)(?!\p{L})/iu;

/**
 * "Offen gesagt, wo ist das Problem?", "Wenn ich mich irre, wie kann ich dir
 * dann helfen?": a remark or a condition in front governs no question. What
 * follows the comma is a main clause and keeps its verb in second position.
 */
export function asksDirectly(before: string, questionMark: boolean) {
  const at =
    /, (?:und |aber |denn )?(?:wie|wo|wohin|woher|wann|warum|weshalb|wieso|was|welche[mnrs]?)(?: \p{Ll}+)? $/u.exec(
      before,
    )?.index;
  if (at === undefined) return false;
  const front = before
    .slice(0, at)
    .split(/[:;]\s+|\s[–—-]\s/u)
    .at(-1)!
    .trim();
  if (remark.test(front)) return true;
  if (!questionMark) return false;
  const parts = front.split(/,\s*/u);
  let i = parts.length - 1;
  while (i >= 0 && !condition.test(parts[i]!) && goesOn.test(parts[i]!)) i--;
  return i >= 0 && condition.test(parts[i]!);
}

/** True when the words before a comma are a main clause of their own. */
export function phraseInFront(part: string) {
  const text = part.trim();
  const words = text.split(/\s+/u);
  const first = words[0] ?? "";
  if (question.test(first) && /^geht['’]?s$/u.test(words[1] ?? "")) return true;
  // "Was für ein Zufall, wir haben …", "Wie schön, du bist da": an exclamation
  // has neither a subject nor a verb.
  if (
    /^(?:was|welche?[mnrs]?|wie)$/iu.test(first) &&
    words.length > 1 &&
    words.slice(1).every(
      (w) =>
        !/^(?:ich|du|er|sie|es|wir|ihr|man|Sie|wer|was)$/u.test(w) &&
        // "Wie schade", "Wie erwartet": one word alone is no clause.
        !(words.length > 2 && /^\p{Ll}/u.test(w) && finite(w)),
    )
  )
    return true;
  if (!both.test(first) && !question.test(first) && !shortened.test(text))
    return false;
  for (let i = 1; i < Math.min(words.length - 1, 10); i++) {
    const word = words[i]!;
    // Als ich klein war
    if (early.test(word) || (i === 1 && /^(?:sie|es|Sie)$/u.test(word)))
      return false;
    if (/^\p{Ll}/u.test(word) && finite(word) && subject.test(words[i + 1]!))
      return i > 1 || question.test(first);
  }
  return false;
}
