import { describe, expect, test } from "bun:test";
import {
  additionalReceptiveSamples,
  checkReceptiveAnswer,
  receptiveSamples,
  getReceptiveSamples,
} from "./receptive-samples";

describe("short reading and listening examples", () => {
  test("advanced authored practice includes substantial reading, a distinct spoken script and three checks for each mode", () => {
    for (const level of ["B2", "C1", "C2"] as const) {
      const samples = getReceptiveSamples(level);
      for (const sample of samples) {
        expect(sample.passage.split(/\s+/u).length).toBeGreaterThanOrEqual(
          level === "C1" ? 160 : 110,
        );
        expect(sample.passage.split(/\n\n/u).length).toBeGreaterThanOrEqual(3);
        expect(sample.listeningPassage).toBeTruthy();
        expect(sample.listeningPassage).not.toBe(sample.passage);
        expect(sample.additionalChecks).toHaveLength(2);
        expect(sample.listeningChecks).toHaveLength(3);
        const readingChecks = [sample, ...(sample.additionalChecks ?? [])];
        for (let index = 0; index < 3; index++) {
          expect(sample.listeningChecks?.[index]?.question).not.toBe(
            readingChecks[index]?.question,
          );
          expect(sample.listeningChecks?.[index]?.questionFa).not.toBe(
            readingChecks[index]?.questionFa,
          );
        }
        for (const question of [
          sample,
          ...(sample.additionalChecks ?? []),
          ...(sample.listeningChecks ?? []),
        ]) {
          expect(new Set(question.options.map((row) => row.id)).size).toBe(3);
          expect(
            question.options.filter((row) => row.id === question.correctId),
          ).toHaveLength(1);
          for (const option of question.options)
            expect(checkReceptiveAnswer(question, option.id)).toBe(
              option.id === question.correctId ? "correct" : "try_again",
            );
          for (const suffix of ["Fa", "En", "De"] as const) {
            expect(question[`hint${suffix}`].length).toBeGreaterThan(8);
            expect(question[`explanation${suffix}`].length).toBeGreaterThan(8);
          }
        }
      }
    }
  });
  test("lower-level samples retain their original question and add an independent second check", () => {
    for (const level of ["A1", "A2", "B1"] as const) {
      for (const sample of getReceptiveSamples(level)) {
        expect(sample.additionalChecks).toHaveLength(1);
        expect(sample.additionalChecks?.[0]?.question).not.toBe(
          sample.question,
        );
      }
    }
    expect(getReceptiveSamples("A1")[0]?.correctId).toBe("ten");
    expect(getReceptiveSamples("A2")[0]?.correctId).toBe("bus");
  });
  test("each level offers distinct authored samples and C2 requires integrating sources", () => {
    for (const level of ["A1", "A2", "B1", "B2", "C1", "C2"] as const) {
      const samples = getReceptiveSamples(level);
      expect(samples.length).toBeGreaterThanOrEqual(4);
      expect(new Set(samples.map((s) => s.passage)).size).toBe(samples.length);
      for (const sample of samples) {
        expect(
          sample.options.filter((o) => o.id === sample.correctId),
        ).toHaveLength(1);
        if (level === "C2") {
          expect(sample.passage.split(/\s+/u).length).toBeGreaterThanOrEqual(
            100,
          );
          expect(sample.passage.split(/\n\n/u).length).toBeGreaterThanOrEqual(
            3,
          );
        }
      }
    }
  });
  test("additional A1 to B1 practice has independent listening texts and checks while retaining the first four samples", () => {
    const correctPositions = new Set<number>();
    for (const level of ["A1", "A2", "B1"] as const) {
      const samples = getReceptiveSamples(level);
      expect(samples.length).toBeGreaterThanOrEqual(5);
      const added = samples[4]!;
      expect(added.listeningPassage).toBeTruthy();
      expect(added.listeningPassage).not.toBe(added.passage);
      expect(added.additionalChecks).toHaveLength(1);
      expect(added.listeningChecks).toHaveLength(2);
      for (const question of [
        added,
        ...(added.additionalChecks ?? []),
        ...(added.listeningChecks ?? []),
      ]) {
        correctPositions.add(
          question.options.findIndex(
            (option) => option.id === question.correctId,
          ),
        );
        expect(question.options).toHaveLength(3);
        expect(
          question.options.filter((option) => option.id === question.correctId),
        ).toHaveLength(1);
        expect(checkReceptiveAnswer(question, question.correctId)).toBe(
          "correct",
        );
        for (const wrong of question.options.filter(
          (option) => option.id !== question.correctId,
        ))
          expect(checkReceptiveAnswer(question, wrong.id)).toBe("try_again");
      }
    }
    expect(correctPositions.size).toBeGreaterThan(1);
  });
  test("a second authored example for every level checks exactly one supported answer", () => {
    expect(additionalReceptiveSamples.map((sample) => sample.level)).toEqual([
      "A1",
      "A2",
      "B1",
      "B2",
      "C1",
      "C2",
    ]);
    for (const sample of additionalReceptiveSamples) {
      expect(sample.passage.length).toBeGreaterThan(45);
      expect(sample.options).toHaveLength(3);
      expect(new Set(sample.options.map((option) => option.id)).size).toBe(3);
      expect(
        sample.options.filter((option) => option.id === sample.correctId),
      ).toHaveLength(1);
      expect(sample.explanationFa).not.toBe("");
      for (const option of sample.options) {
        expect(checkReceptiveAnswer(sample, option.id)).toBe(
          option.id === sample.correctId ? "correct" : "try_again",
        );
      }
      expect(checkReceptiveAnswer(sample, "invented")).toBe("unanswered");
    }
    expect(additionalReceptiveSamples[0]?.correctId).toBe("tuesday");
    expect(additionalReceptiveSamples[5]?.correctId).toBe("incomplete");
  });
  test("provide one distinct, bounded practice question for each level", () => {
    expect(receptiveSamples.map((sample) => sample.level)).toEqual([
      "A1",
      "A2",
      "B1",
      "B2",
      "C1",
      "C2",
    ]);
    for (const sample of receptiveSamples) {
      expect(sample.passage.trim()).not.toBe("");
      expect(sample.question.trim()).not.toBe("");
      expect(sample.questionFa.trim()).not.toBe("");
      expect(sample.questionEn.trim()).not.toBe("");
      expect(sample.explanationFa.trim()).not.toBe("");
      expect(sample.explanationEn.trim()).not.toBe("");
      expect(sample.explanationDe.trim()).not.toBe("");
      expect(sample.hintFa.trim()).not.toBe("");
      expect(sample.hintEn.trim()).not.toBe("");
      expect(sample.hintDe.trim()).not.toBe("");
      expect(sample.options.length).toBe(3);
      expect(new Set(sample.options.map((option) => option.id)).size).toBe(3);
      expect(
        sample.options.filter((option) => option.id === sample.correctId),
      ).toHaveLength(1);
      for (const option of sample.options) {
        expect(checkReceptiveAnswer(sample, option.id)).toBe(
          option.id === sample.correctId ? "correct" : "try_again",
        );
      }
    }
  });

  test("accepts only the authored answer and never accepts missing or invented choices", () => {
    const expected = [
      ["A1", "ten", "nine"],
      ["A2", "bus", "train"],
      ["B1", "parking", "trees"],
      ["B2", "preliminary", "proven"],
      ["C1", "limits", "universal"],
      ["C2", "unproven", "proven"],
    ] as const;
    for (const [level, correct, incorrect] of expected) {
      const sample = receptiveSamples.find((entry) => entry.level === level);
      expect(sample).toBeDefined();
      if (!sample) continue;
      expect(checkReceptiveAnswer(sample, correct)).toBe("correct");
      expect(checkReceptiveAnswer(sample, incorrect)).toBe("try_again");
      expect(checkReceptiveAnswer(sample, "")).toBe("unanswered");
      expect(checkReceptiveAnswer(sample, "invented")).toBe("unanswered");
    }
  });
});
