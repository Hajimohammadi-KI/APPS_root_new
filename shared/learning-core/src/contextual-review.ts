import type { CorrectionPoint } from "./correction-feedback";
import { freeWritingHints } from "./free-writing";
import { compatibleGrammarEdit } from "./grammar-graph";
import { compatibleQuestionEdit } from "./conversation-grammar";
import { preservesWritingFacts } from "./writing-claims";
import { spellingExplanation } from "./automaticity/spelling-feedback";
import {
  explainChoices,
  resolveReading,
  uniqueSlot,
} from "./contextual-readings";

type Hints = ReturnType<typeof freeWritingHints>;

// A one-letter edit cannot explain which action the writer means. Show
// the verb, the spelling of its -ing form and a separate example sentence.
function actionLesson(
  original: string,
  corrected: string,
  support: "en" | "de" | "fa",
) {
  if (original.toLowerCase() !== "scaping") return;
  switch (corrected.toLowerCase()) {
    case "escaping":
      return {
        explanation: {
          en: "Here escape means to get away. Drop the final e before adding -ing to form escaping.",
          de: "Hier bedeutet escape „entkommen“. Vor -ing fällt das letzte e weg. So entsteht escaping.",
          fa: "اینجا escape یعنی فرار کردن. برای ساختن escaping، حرف e آخر فعل را بردار و ‎-ing را اضافه کن.",
        }[support],
        example: "The rabbit was escaping through a gap in the fence.",
      };
    case "scraping":
      return {
        explanation: {
          en: "Here scrape means to remove something from a surface. Keep the r and drop the final e before adding -ing to form scraping.",
          de: "Hier bedeutet scrape „abkratzen“. Das r bleibt, das letzte e entfällt vor -ing. So entsteht scraping.",
          fa: "اینجا scrape یعنی تراشیدن چیزی از روی سطح. برای ساختن scraping، حرف r را نگه دار، e آخر را بردار و ‎-ing را اضافه کن.",
        }[support],
        example: "My neighbour was scraping ice off the windscreen.",
      };
  }
}

// An independent spelling change may occur before or after the disputed
// word. Credit it only if both reviews made the same change at a unique
// source word. All other changes still have to pass the full fact check.
function sharedSpelling(
  text: string,
  before: readonly CorrectionPoint[],
  after: readonly CorrectionPoint[],
) {
  let known = text;
  for (const p of before) {
    if (!["Spelling", "Rechtschreibung", "املا"].includes(p.category)) continue;
    if (!/^\p{L}+$/u.test(p.original) || !/^\p{L}+$/u.test(p.corrected))
      continue;
    if (
      !after.some(
        (q) => q.original === p.original && q.corrected === p.corrected,
      )
    )
      continue;
    const slot = uniqueSlot(known, p.original);
    if (slot)
      known = known.slice(0, slot.at) + p.corrected + known.slice(slot.end);
  }
  return known;
}

// Only the ungraded, local free-writing entry calls this layer. Refine a
// single known location, then re-run ordinary review once on the resolved
// reading. A new ambiguity or a failed safety check keeps the open question.
export function reviewLocalContext(
  ...args: Parameters<typeof freeWritingHints>
): Hints {
  const [response, language, support, intent, domain] = args;
  const initial = freeWritingHints(...args);
  if (!initial || !initial.points || response.length > 2400) return initial;
  const choice =
    "spellingChoice" in initial ? initial.spellingChoice : undefined;
  const open =
    choice && "otherSpellings" in initial
      ? {
          ...initial,
          spellingChoice: explainChoices(choice, support),
          otherSpellings: initial.otherSpellings.map((item) =>
            explainChoices(item, support),
          ),
        }
      : null;
  // Keep the plan in both passes. A planned spelling needs independent
  // agreement from the plan and sentence, and a single disputed location.
  if (open && open.otherSpellings.length) return open;
  const fix = choice && resolveReading(language, response, choice, intent);
  if (!fix) return open ?? initial;
  const { at, end, original, corrected } = fix;
  const revised = response.slice(0, at) + corrected + response.slice(end);
  const review = freeWritingHints(revised, language, support, intent, domain);
  const correction = review?.correction ?? revised;
  if (
    (review && !review.correction) ||
    (review && "spellingChoice" in review && review.spellingChoice) ||
    // A precomposed alternative is safe only when the independent reading
    // produced exactly the same sentence, including all other words.
    (fix.sentence !== undefined && fix.sentence !== correction) ||
    !correction.includes(corrected) ||
    // Only the exact word pair and independently repeated local spelling
    // edits are known. Check every additional change against those words.
    !preservesWritingFacts(
      sharedSpelling(revised, initial.points, review?.points ?? []),
      correction,
      language,
    ) ||
    !compatibleQuestionEdit(response, correction) ||
    !compatibleGrammarEdit(response, correction, language)
  )
    return open;
  // Only an already resolved reading can supply this action-specific lesson.
  const lesson = actionLesson(original, corrected, support);
  const point: CorrectionPoint = {
    original,
    corrected,
    category: { en: "Spelling", de: "Rechtschreibung", fa: "املا" }[support],
    explanation:
      lesson?.explanation ?? spellingExplanation(original, corrected, support),
  };
  return {
    correction,
    points: [point, ...(review?.points ?? [])],
    model: true,
    example: lesson?.example,
  };
}
