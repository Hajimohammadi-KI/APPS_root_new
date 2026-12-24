import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
import { grammarExample } from "./grammar-examples";

const contexts = ["study", "thesis", "work", "everyday"] as const;
const skills = ["agreement", "modal", "order", "case"] as const;

for (const language of ["de", "en"] as const) {
  for (const context of contexts) {
    for (const skill of skills) {
      test(`${language} ${context} ${skill} gives two distinct practice models without grading them`, () => {
        const primary = grammarExample(language, skill, context, "fa", "");
        const prior =
          "  " +
          primary.example
            .toUpperCase()
            .replace(/\s/gu, "  ")
            .replace(/[.?!]$/u, "");
        const alternate = grammarExample(language, skill, context, "fa", prior);
        expect(alternate.example).not.toBe(primary.example);
        expect(alternate.meaningFa).not.toBe(primary.meaningFa);
        // A sample shown in correction feedback must survive our own free writing check.
        for (const item of [primary, alternate]) {
          expect(item.example).toMatch(/^[A-ZÄÖÜ].+[.?]$/u);
          expect(item.example).not.toMatch(/[<>]|\p{Script=Arabic}/u);
          expect(item.meaningFa).toMatch(/\p{Script=Arabic}/u);
          expect(item.followup).toMatch(/\p{Script=Arabic}/u);
          const result = buildCorrectionFeedback({
            language,
            response: item.example,
            openWriting: true,
            verdict: "not_assessed",
            supportLanguage: "fa",
          });
          expect(result.correction).toBeNull();
          expect(result.draftHint).toBeUndefined();
          expect(result.verdict).toBe("not_assessed");
        }
        const en = grammarExample(language, skill, context, "en", "");
        const de = grammarExample(language, skill, context, "de", "");
        expect(en.followup).not.toBe(de.followup);
        for (const option of [en, de]) {
          expect(option.example).toBe(primary.example);
          expect(option.meaningFa).toBe(primary.meaningFa);
          expect(option.followup).not.toMatch(/[<>]|\p{Script=Arabic}/u);
          expect(option.followup).not.toContain(primary.example);
        }
      });
    }
  }
}

test("the topic comes from the requested context and draft text never becomes a prompt", () => {
  const draft = "PRIVATE_REFERENCE_77";
  const cases = {
    study: /exam|lecture|model|seminar/i,
    thesis: /graph|thesis|supervisor|conflict/i,
    work: /team|job|colleague|manager/i,
    everyday: /train|bus|ticket|station/i,
  };
  for (const context of contexts) {
    const item = grammarExample("en", "agreement", context, "fa", draft);
    expect(item.example).toMatch(cases[context]);
    expect(JSON.stringify(item)).not.toContain(draft);
  }
});
