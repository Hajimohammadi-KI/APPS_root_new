import { expect, test } from "bun:test";
import {
  activePracticeTasks,
  validateCurriculum,
  type CurriculumPack,
} from "../shared/learning-core/src/automaticity/curriculum";
import { persianTaskSteps } from "../shared/learning-core/src/automaticity/persian-task-guide";
import { reviseProductionScenes } from "./lib/production-revisions";

for (const language of ["de", "en"] as const) {
  test(`R39 ${language} new production scenes leave transfer, old drafts and scoring untouched`, async () => {
    const source = (await Bun.file(
      `shared/learning-core/content/curriculum-${language}.json`,
    ).json()) as CurriculumPack;
    const before = JSON.stringify(source);
    const result = reviseProductionScenes(source);
    let pairs = 0;
    for (const original of source.units) {
      const unit = result.units.find((row) => row.id === original.id)!;
      const active = activePracticeTasks(unit);
      for (const prior of activePracticeTasks(original).filter((t) =>
        t.id.includes(".representative.produce."),
      )) {
        const transfer = active.find(
          (t) => t.id === prior.id.replace(".produce.", ".transfer."),
        )!;
        const next = active.find(
          (t) =>
            t.stage === "produce" &&
            t.modality === prior.modality &&
            t.id.includes(".representative.produce."),
        )!;
        expect(next.prompt, prior.id).not.toBe(transfer.prompt);
        expect(next.contextId).not.toBe(transfer.contextId);
        expect(unit.tasks.find((t) => t.id === prior.id)).toEqual(prior);
        expect(transfer).toEqual(
          original.tasks.find((t) => t.id === transfer.id)!,
        );
        expect(
          unit.retiredTasks?.find((t) => t.taskId === prior.id)
            ?.replacementTaskId,
        ).toBe(next.id);
        expect(next.answerPolicy).toBe("open");
        expect(next.contentReview).toBe("authored");
        expect(next.acceptedAnswers).toEqual([]);
        expect(next.solution).toBeNull();
        expect(next.constructionAssessment).toBeUndefined();
        const steps = persianTaskSteps(
          language,
          next.stage,
          next.modality,
          next.prompt,
          next.id,
        );
        expect(steps[0]).toMatch(/\p{Script=Arabic}/u);
        expect(steps[0]).not.toBe(
          persianTaskSteps(
            language,
            next.stage,
            next.modality,
            next.prompt,
            prior.id,
          )[0],
        );
        pairs++;
      }
    }
    expect(pairs).toBe(12);
    expect(validateCurriculum(result)).toEqual([]);
    expect(JSON.stringify(source)).toBe(before);
    expect(reviseProductionScenes(result)).toEqual(result);
  });
}
