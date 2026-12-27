import {
  activePracticeTasks,
  type CurriculumPack,
  type PracticeTask,
} from "../../shared/learning-core/src/automaticity/curriculum";

const version = "2026-12-24.4";

/** Two older passes updated the question in both modalities but only
 * refreshed the written sample. Keep the prior definitions for saved work. */
export function reviseSpokenSamples(source: CurriculumPack): CurriculumPack {
  const pack = structuredClone(source);
  let changed = false;
  for (const unit of pack.units) {
    const active = activePracticeTasks(unit);
    for (const spoken of active) {
      if (
        spoken.modality !== "speaking" ||
        spoken.stage !== "retrieve" ||
        spoken.answerPolicy !== "open" ||
        spoken.contentReview !== "authored" ||
        spoken.constructionAssessment ||
        spoken.acceptedAnswers.length ||
        !spoken.solution ||
        !/^(?:authored-gap-cue-2026-11-01\.3|authored-distinct-2026-11-02\.2):/u.test(
          spoken.sourceId,
        )
      )
        continue;
      const matches = active.filter(
        (task) =>
          task.modality === "writing" &&
          task.stage === spoken.stage &&
          task.answerPolicy === "closed" &&
          spoken.prompt.endsWith(task.prompt),
      );
      const written = matches[0];
      if (
        !written ||
        matches.length !== 1 ||
        written.acceptedAnswers.includes(spoken.solution)
      )
        continue;
      if (
        written.itemFamily !== spoken.itemFamily ||
        written.contextId !== spoken.contextId ||
        !written.solution ||
        !written.acceptedAnswers.includes(written.solution) ||
        !spoken.id.endsWith(".speaking")
      )
        throw new Error(`Check the speaking sample manually: ${spoken.id}`);

      // This is still the same question. Preserve family and context so
      // prior exposure in either modality continues to count.
      const replacement: PracticeTask = {
        ...spoken,
        id: spoken.id.replace(/\.speaking$/u, ".sample-202612244.speaking"),
        version,
        solution: written.solution,
        sourceId: `spoken-sample-${version}:${spoken.id}`,
      };
      unit.tasks.splice(unit.tasks.indexOf(spoken) + 1, 0, replacement);
      unit.retiredTasks ??= [];
      for (const prior of unit.retiredTasks)
        if (prior.replacementTaskId === spoken.id)
          prior.replacementTaskId = replacement.id;
      unit.retiredTasks.push({
        taskId: spoken.id,
        replacementTaskId: replacement.id,
        reason: "Match the spoken sample to its current gap question.",
        retiredOn: "2026-12-24",
      });
      changed = true;
    }
  }
  if (changed && pack.version < version) pack.version = version;
  return pack;
}
