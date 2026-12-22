import { test, expect } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
// Never guess a missing subject or choose one of two meanings for the learner.
for (const [language, response] of [
  ["de", "Dann kann sucht."],
  ["de", "Ich muss darüber denken."],
  ["en", "Then can finds."],
  ["en", "I need to think about."],
] as const) {
  test("ungraded clarification for " + response, () => {
    for (const supportLanguage of ["fa", "de", "en"] as const) {
      const review = buildCorrectionFeedback({
        language,
        response,
        openWriting: true,
        verdict: "not_assessed",
        supportLanguage,
      });
      expect(review.draftHint).toBeTruthy();
      expect(review.points).toHaveLength(0);
      expect(review.correction).toBeNull();
      expect(review.verdict).toBe("not_assessed");
    }
  });
}
