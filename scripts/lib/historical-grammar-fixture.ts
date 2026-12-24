import type { CurriculumPack } from "../../shared/learning-core/src/automaticity/curriculum";
import { ACCEPTED_ALTERNATIVES } from "../../shared/learning-core/src/content-revisions";
import { LEARNING_CYCLE_VERSION } from "../../shared/learning-core/src/learning-cycles";
import { reviseAcceptedAlternatives } from "./accepted-alternative-revisions";
import {
  additionalAlternativeId,
  reportedAlternativeId,
  reviseReportedAlternatives,
} from "./accepted-alternative-expansion";

// Tests for the November 4 migrations require the retrieval tasks that
// were active at that time. Only work on a clone and prove that replaying
// every later alternative recreates the complete shipped pack byte for byte.
export function beforeAcceptedAlternatives(
  shipped: CurriculumPack,
): CurriculumPack {
  const copy = structuredClone(shipped);
  for (const { taskId, version } of ACCEPTED_ALTERNATIVES.filter((row) =>
    row.taskId.startsWith(copy.language + "."),
  )) {
    const unit = copy.units.find((row) => taskId.startsWith(row.id + "."))!;
    const accepted = taskId.replace(
      /\.writing$/u,
      `.alternatives-${version.replace(/\D/gu, "")}.writing`,
    );
    const extra = additionalAlternativeId(accepted);
    const versions = new Set([
      accepted,
      extra,
      extra && reportedAlternativeId(extra),
    ]);
    unit.tasks = unit.tasks.filter((row) => !versions.has(row.id));
    unit.retiredTasks = unit.retiredTasks!.filter(
      (row) => row.taskId !== taskId && !versions.has(row.taskId),
    );
    for (const retirement of unit.retiredTasks)
      if (versions.has(retirement.replacementTaskId))
        retirement.replacementTaskId = taskId;
    if (unit.learningCycle) {
      unit.learningCycle.version = LEARNING_CYCLE_VERSION;
      for (const step of unit.learningCycle.steps)
        if (versions.has(step.taskId)) step.taskId = taskId;
    }
  }
  const replay = reviseReportedAlternatives(reviseAcceptedAlternatives(copy));
  if (JSON.stringify(replay) !== JSON.stringify(shipped))
    throw Error("Historical grammar replay did not reconstruct this pack");
  return copy;
}
