// This helper is local teacher tooling only. It never opens a model,
// submits an answer, proposes a grade, or returns a replacement sentence.
import type { Language } from "../../shared/learning-core/src/automaticity/contracts";
import { buildCorrectionFeedback } from "../../shared/learning-core/src/correction-feedback";
import {
  visibleText,
  type Comparison,
  type ReviewGuidance,
} from "../../shared/learning-core/src/writing-pilot-contract";

type Guide = keyof ReviewGuidance["explanation"];
// Do not teach an issue introduced by a model as if the learner made it.
// On a partial repair, select only a point in both the untouched draft and
// the private proposal. Require the exact same wording and direction.
export function privateGuidance(
  language: Language,
  text: string,
  comparison: Comparison,
): ReviewGuidance | undefined {
  if (
    comparison.flags.includes("context-unavailable") ||
    comparison.flags.includes("invalid")
  )
    return;
  const inspect = (response: string, supportLanguage: Guide) =>
    buildCorrectionFeedback({
      language,
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage,
    });
  const initial = inspect(text, "en"),
    candidate = comparison.qwen;
  const samePoint = (
    point: (typeof initial.points)[number],
    other: (typeof initial.points)[number],
  ) => point.original === other.original && point.corrected === other.corrected;
  let focus = initial.points[0];
  // Prefer the original question where more than one meaning is possible.
  if (
    !initial.draftHint &&
    comparison.flags.includes("residual-grammar") &&
    candidate?.action === "edit"
  ) {
    const after = inspect(candidate.replacement, "en");
    focus = initial.points.find((point) =>
      after.points.some((p) => samePoint(p, point)),
    );
    if (!focus) return;
  }
  if (
    !initial.draftHint &&
    (!focus ||
      !visibleText(focus.original, 96) ||
      !text.includes(focus.original))
  )
    return;
  // Never send a lesson response, a reference answer, a model-generated
  // explanation, or unsanitised markup. Explanations come from local rules.
  const read = (guide: Guide) => {
    const result = guide === "en" ? initial : inspect(text, guide);
    const phrase = initial.draftHint
      ? result.draftHint
      : result.points.find((p) => focus && samePoint(focus, p))?.explanation;
    if (
      !visibleText(phrase, 800) ||
      phrase.includes("{cue}") ||
      /[<>]/u.test(phrase)
    )
      return;
    return phrase;
  };
  const en = read("en"),
    de = read("de"),
    fa = read("fa");
  if (!en || !de || !fa) return;
  return {
    ...(initial.draftHint || !focus ? {} : { focus: focus.original }),
    explanation: { en, de, fa },
  };
}
