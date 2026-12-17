import { expect, test } from "bun:test";
import { rehearsal, rehearsalModels } from "./rehearsal";
test("model, echo, vary, recall and independent task do not expose the model during recall", () => {
  for (const language of ["en", "de"] as const) {
    const examples = Object.entries(rehearsalModels[language]);
    expect(examples).toHaveLength(language === "de" ? 79 : 72);
    for (const [topic, example] of examples) {
      const task = "ORIGINAL";
      for (const support of [language, "fa"] as const) {
        const steps = [1, 2, 3, 4, 5].map((step) =>
          rehearsal(language, support, topic, task, step),
        );
        expect(steps[0]?.model).toBe(example);
        expect(steps[1]?.model).toBe(example);
        expect(steps[2]?.model).toBe(example);
        expect(steps[3]?.model).toBeNull();
        expect(steps[4]?.model).toBe(task);
        expect(new Set(steps.map((row) => row.cue)).size).toBe(5);
        expect(
          steps.every(
            (row) => /[\u0600-\u06ff]/u.test(row.cue) === (support === "fa"),
          ),
        ).toBe(true);
      }
    }
    expect(
      rehearsal(language, "fa", "unknown", "My custom prompt", 1).model,
    ).toBe("My custom prompt");
  }
});
