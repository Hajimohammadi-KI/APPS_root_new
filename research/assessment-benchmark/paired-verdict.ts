import { isRecord } from "../../shared/learning-core/src/automaticity/contracts";
import { pair, reviewPrompt, validateProposal } from "./paired-correction";
import type { Language } from "./advanced-writing";

// Protocol two preserves the review criteria and removes the conflicting reason
// field. It never reinterprets an old response or retries a selected answer.
export const votePrompt =
  reviewPrompt.slice(0, reviewPrompt.indexOf("Use decision accept")) +
  "Return one decision. Choose accept only for a necessary, complete, meaning-preserving correction. Choose reject if any requirement fails, or unsure if undecidable. Do not grade the learner.";
export const voteSchema = {
  type: "object",
  properties: {
    decision: { type: "string", enum: ["accept", "reject", "unsure"] },
  },
  required: ["decision"],
  additionalProperties: false,
};
export function readVote(v: unknown) {
  if (!isRecord(v) || Object.keys(v).join() !== "decision")
    return "invalid" as const;
  return v.decision === "accept" ||
    v.decision === "reject" ||
    v.decision === "unsure"
    ? v.decision
    : "invalid";
}

// Reuse the identical agreement and lexical checks. With no valid vote the
// unreviewed pair already withholds proposals and keeps only unanimous KEEP.
export function pairWithVote(
  language: Language,
  original: string,
  qwen: unknown,
  gemma: unknown,
  review: unknown,
) {
  const result = pair(language, original, qwen, gemma, null);
  const q = validateProposal(original, qwen);
  if (readVote(review) !== "accept" || q?.action !== "edit") return result;
  return {
    ...result,
    reviewed: q,
    guarded:
      result.agreement.action === "edit" && !result.flags.length
        ? q
        : result.guarded,
  };
}
