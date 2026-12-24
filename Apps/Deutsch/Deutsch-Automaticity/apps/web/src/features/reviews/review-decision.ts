import type { EvaluationResponse } from "@grammar/contracts";
import { analyzeClosedAnswer } from "@grammar/domain";

// Matching a stored sentence proves recall only. It cannot resolve competing
// edits, certify a partial correction or stand in for a provider response.
export function reviewDecision(
  answer: string,
  stored: string,
  result: EvaluationResponse,
) {
  const exact = analyzeClosedAnswer(answer, stored).correct === true;
  if (result.accuracyScore !== null)
    return { exact, confidenceScore: result.accuracyScore };
  // An isolated word like "Hotel" has too little language evidence. Allow
  // exact closed recall in this narrow case without changing verified status.
  if (
    exact &&
    result.status === "language_uncertain" &&
    result.answerLanguage === "other" &&
    result.original === answer.trim() &&
    result.corrected === result.original &&
    !result.changed &&
    !result.verified &&
    result.matches.length === 0 &&
    result.issues.length === 1 &&
    result.issues[0]?.type === "Sprache unklar"
  )
    return { exact, confidenceScore: 100 };
  return null;
}
