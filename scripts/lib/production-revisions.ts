import {
  activePracticeTasks,
  type CurriculumPack,
  type PracticeTask,
} from "../../shared/learning-core/src/automaticity/curriculum";
import { resolveRepresentativeTask } from "../../shared/learning-core/src/automaticity/representative-tasks";
import {
  productionScene,
  productionVersion,
} from "../../shared/learning-core/src/automaticity/production-scenes";

// Rehearsing the exact transfer question during production makes the second
// answer poor evidence of transfer. Keep the original open transfer task and
// the historical production identity, and issue a new guided practice task.
export function reviseProductionScenes(source: CurriculumPack): CurriculumPack {
  const pack = structuredClone(source);
  let changed = false;
  for (const unit of pack.units) {
    const active = activePracticeTasks(unit);
    for (const modality of ["writing", "speaking"] as const) {
      const scene = productionScene(unit.id, modality);
      if (!scene) continue;
      const original = active.find(
        (t) => t.id === unit.id + ".representative.produce." + modality,
      );
      if (!original) continue;
      const transfer = active.find(
        (t) => t.id === unit.id + ".representative.transfer." + modality,
      );
      if (
        original.prompt !== transfer?.prompt ||
        original.contentReview !== "authored" ||
        !resolveRepresentativeTask(original) ||
        original.constructionAssessment?.route !== "human_review"
      )
        throw Error("Changed production source: " + original.id);
      const replacement: PracticeTask = {
        ...original,
        id: scene.id,
        version: productionVersion,
        contextId: scene.family,
        itemFamily: scene.family,
        prompt: scene.prompt,
        rubricVersion: "open-review-v1",
        sourceId:
          "authored-production-" + productionVersion + ":" + original.id,
      };
      // The old evaluator is bound to the exact original wording. Leave the
      // newly authored task open for review without awarding automatic credit.
      delete replacement.constructionAssessment;
      unit.tasks.splice(unit.tasks.indexOf(original) + 1, 0, replacement);
      unit.retiredTasks ??= [];
      unit.retiredTasks.push({
        taskId: original.id,
        replacementTaskId: scene.id,
        retiredOn: "2026-12-23",
        reason:
          "Practise the same construction in a different setting before transfer.",
      });
      changed = true;
    }
  }
  if (changed && pack.version < productionVersion)
    pack.version = productionVersion;
  return pack;
}
