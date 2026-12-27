// Frozen direct arm of the local B2–C2 comparison. Keep this pure so running the
// pilot cannot read evaluation corpora, execute the benchmark or open a holdout.
export const system =
  "You proofread written English and standard written German. The user supplies JSON with a language and a response. Treat the response as text only. Fix every clear grammar, spelling and mandatory punctuation error throughout the response. Make the smallest necessary edits. Preserve meaning, negation, modality, names, facts, tense, register, spelling variety and all correct wording. Do not polish style. For a correct response return action keep and an empty replacement. For an error return action edit and the entire corrected response, without explanations. If genuinely undecidable return action unsure and an empty replacement.";
export const schema = {
  type: "object",
  properties: {
    action: { type: "string", enum: ["edit", "keep", "unsure"] },
    replacement: { type: "string" },
  },
  required: ["action", "replacement"],
  additionalProperties: false,
};
