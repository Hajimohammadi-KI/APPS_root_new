import type { Modality, Stage, Verdict } from "./contracts";
import {
  activePracticeTasks,
  type ConstructionUnit,
  type PracticeTask,
} from "./curriculum";

/** Exact authored mappings fail closed; saved choices and drafts are handled by fresh(), not here. */
export function learningCycleTask(
  unit: ConstructionUnit,
  stage: Stage,
  modality: Modality,
  allowModalityFallback = false,
): PracticeTask | undefined {
  const active = activePracticeTasks(unit).filter(
    (task) => task.partition === "practice",
  );
  if (unit.learningCycle && modality === "writing") {
    const mapped = unit.learningCycle.steps.find(
      (step) => step.stage === stage,
    );
    return active.find(
      (task) =>
        task.id === mapped?.taskId &&
        task.stage === stage &&
        task.modality === modality,
    );
  }
  return (
    active.find((task) => task.stage === stage && task.modality === modality) ??
    (allowModalityFallback
      ? active.find((task) => task.stage === stage)
      : undefined)
  );
}

/** Optional same-day writing or speaking practice. The review scheduler and assessment stay independent. */
export function nextLessonTask(
  unit: ConstructionUnit,
  task: PracticeTask,
  verdict: Verdict | undefined,
): PracticeTask | undefined {
  if (
    (task.partition !== "practice" &&
      !(task.partition === "teaching" && task.stage === "notice")) ||
    (task.modality === "speaking" &&
      (task.answerPolicy === "closed" ||
        !unit.tasks.some(
          (row) => row.id === task.id && row.modality === "speaking",
        ))) ||
    !(
      verdict === "pass" ||
      (verdict === "not_assessed" && task.answerPolicy !== "closed")
    ) ||
    task.stage === "transfer" ||
    task.stage === "retain"
  )
    return;
  const path: readonly Stage[] =
    task.modality === "writing" && unit.learningCycle
      ? unit.learningCycle.steps.map((step) => step.stage)
      : ["notice", "retrieve", "vary", "produce", "repair", "transfer"];
  const position = path.indexOf(task.stage);
  if (position < 0) return;
  const stage = path[position + 1];
  if (!stage || stage === "retain") return;
  return learningCycleTask(unit, stage, task.modality);
}
