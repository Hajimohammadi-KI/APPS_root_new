import {
  activePracticeTasks,
  type CurriculumPack,
  type ConstructionUnit,
  type PracticeTask,
} from "./curriculum";
import {
  unresolvedRepairs,
  type ConstructionProgress,
  type EvidenceReduction,
} from "./evidence";
import type { AttemptEvent } from "./contracts";
import { constructionTargetMet } from "./learning-target";
import { auditClosedTask } from "./curriculum-audit";
export { shouldResumeSavedPractice } from "./practice-session";
export interface DailySelection {
  focus: ConstructionUnit[];
  repairs: ConstructionProgress[];
  reason: "due_review" | "repair" | "diagnostic" | "continued_practice";
}
export interface TaskRecommendation {
  task: PracticeTask | null;
  previousAttemptId: string | null;
  reason: DailySelection["reason"];
}

/** "checked" keeps the main path to responses with a deterministic check. */
export type TaskScope = "all" | "checked";

/** Closed written answers with an accepted solution; open, spoken and
 * human-review tasks remain available as optional practice. */
export function isCheckedTask(task: PracticeTask): boolean {
  return (
    task.modality === "writing" &&
    task.answerPolicy === "closed" &&
    task.acceptedAnswers.length > 0 &&
    !task.constructionAssessment &&
    !auditClosedTask(task).some((issue) => issue.severity === "error")
  );
}

/** Attempts store only a task identity; judge them by their authored definition. */
function attemptWasChecked(
  unit: ConstructionUnit,
  attempt: AttemptEvent,
): boolean {
  const definition = unit.tasks.find(
    (task) =>
      task.id === attempt.task.id && task.version === attempt.task.version,
  );
  return !!definition && isCheckedTask(definition);
}

/** Resolve a historical repair to a current practice item in the same response mode. */
export function repairTaskForAttempt(
  unit: ConstructionUnit,
  original: AttemptEvent,
  scope: TaskScope = "all",
): PracticeTask | null {
  if (
    unit.id !== original.task.constructionId ||
    unit.language !== original.language ||
    (scope === "checked" && !attemptWasChecked(unit, original))
  )
    return null;
  const tasks = activePracticeTasks(unit).filter(
    (task) =>
      task.partition === "practice" &&
      task.modality === original.task.modality &&
      (scope === "all" || isCheckedTask(task)),
  );
  const replacementId = unit.retiredTasks?.find(
    (row) => row.taskId === original.task.id,
  )?.replacementTaskId;
  return (
    tasks.find((task) => task.id === replacementId) ??
    tasks.find(
      (task) =>
        task.id === original.task.id && task.version === original.task.version,
    ) ??
    tasks.find((task) => task.stage === "repair") ??
    tasks.find((task) => task.stage === "retrieve") ??
    null
  );
}

/** Open the recommended mode and stage; held-out evaluation items stay out of daily practice. */
export function selectDailyTask(
  unit: ConstructionUnit,
  state: EvidenceReduction,
  now: string,
  scope: TaskScope = "all",
): TaskRecommendation {
  const tasks = activePracticeTasks(unit).filter(
    (task) =>
      task.partition === "practice" && (scope === "all" || isCheckedTask(task)),
  );
  const history = state.attempts.filter(
    (row) => row.attempt.task.constructionId === unit.id,
  );
  const pending = unresolvedRepairs(history);
  // In the checked scope, only urgency that a checked task can serve counts;
  // an open or spoken original never gains a checked replacement.
  const rows = state.progress.filter(
    (row) =>
      row.constructionId === unit.id &&
      (scope === "all" || row.modality === "writing"),
  );
  const due = rows
    .filter(
      (row) =>
        row.nextReviewAt && Date.parse(row.nextReviewAt) <= Date.parse(now),
    )
    .sort((a, b) => Date.parse(a.nextReviewAt!) - Date.parse(b.nextReviewAt!));
  const repairs = rows.filter(
    (row) =>
      row.repairNeeded &&
      (scope === "all" ||
        pending.some(
          (item) =>
            item.attempt.task.modality === row.modality &&
            attemptWasChecked(unit, item.attempt),
        )),
  );
  const rankedTasks = (candidates: PracticeTask[]) =>
    candidates
      .map((candidate) => {
        const tried = history.filter(
          (row) =>
            row.attempt.task.id === candidate.id &&
            row.attempt.task.version === candidate.version,
        );
        return {
          task: candidate,
          count: tried.length,
          last: Math.max(0, ...tried.map((row) => Date.parse(row.attempt.at))),
        };
      })
      .sort(
        (a, b) =>
          a.count - b.count ||
          a.last - b.last ||
          a.task.id.localeCompare(b.task.id),
      );
  // Try every urgent modality. A missing speaking task must not hide a due writing task.
  for (const row of [...repairs, ...due.filter((row) => !row.repairNeeded)]) {
    const reason = row.repairNeeded ? "repair" : "due_review";
    const original = row.repairNeeded
      ? pending.find(
          (item) =>
            item.attempt.task.modality === row.modality &&
            (scope === "all" || attemptWasChecked(unit, item.attempt)),
        )?.attempt
      : undefined;
    const originalTask = original
      ? repairTaskForAttempt(unit, original, scope)
      : undefined;
    const stage = row.repairNeeded ? "repair" : "retain";
    // A different task ID need not mean a different sentence. A due item
    // remains due under the existing clock and evidence policy.
    let unseen: PracticeTask | undefined;
    if (!row.repairNeeded && row.modality === "writing") {
      const prior = new Set(history.map((h) => h.attempt.task.id));
      const key = (value: string) =>
        value.toLowerCase().replace(/[^\p{L}\d]/gu, "");
      const used = new Set(
        unit.tasks
          .filter((t) => prior.has(t.id))
          .flatMap((t) => t.acceptedAnswers.map(key)),
      );
      const candidates = tasks.filter(
        (t) =>
          isCheckedTask(t) &&
          ["retrieve", "vary", "retain"].includes(t.stage) &&
          !prior.has(t.id) &&
          !t.acceptedAnswers.some((x) => used.has(key(x))),
      );
      unseen = candidates.find((t) => t.stage === "retain") ?? candidates[0];
    }
    const selected =
      originalTask ??
      unseen ??
      rankedTasks(
        tasks.filter(
          (candidate) =>
            candidate.modality === row.modality && candidate.stage === stage,
        ),
      )[0]?.task ??
      rankedTasks(
        tasks.filter(
          (candidate) =>
            candidate.modality === row.modality &&
            candidate.stage === "retrieve",
        ),
      )[0]?.task;
    if (selected)
      return {
        task: selected,
        previousAttemptId: original?.id ?? null,
        reason,
      };
  }
  if (repairs.length || due.length)
    return {
      task: null,
      previousAttemptId: null,
      reason: repairs.length ? "repair" : "due_review",
    };
  // Order opportunities by stage, not catalog size. Completing a response is
  // practice; its assessment and independence still determine mastery separately.
  const cycle = ["retrieve", "vary", "produce", "transfer"];
  const candidates = tasks.filter((task) => cycle.includes(task.stage));
  const currentHistory = history.filter((row) =>
    candidates.some(
      (candidate) =>
        candidate.id === row.attempt.task.id &&
        candidate.version === row.attempt.task.version,
    ),
  );
  const ranked = candidates
    .map((task) => {
      const tried = history.filter(
        (row) =>
          row.attempt.task.id === task.id &&
          row.attempt.task.version === task.version,
      );
      return {
        task,
        stageCount: currentHistory.filter(
          (row) =>
            row.attempt.task.stage === task.stage &&
            row.attempt.task.modality === task.modality,
        ).length,
        count: tried.length,
        last: Math.max(0, ...tried.map((row) => Date.parse(row.attempt.at))),
      };
    })
    .sort(
      (a, b) =>
        a.stageCount - b.stageCount ||
        Number(a.task.modality === "speaking") -
          Number(b.task.modality === "speaking") ||
        cycle.indexOf(a.task.stage) - cycle.indexOf(b.task.stage) ||
        a.count - b.count ||
        a.last - b.last,
    );
  return {
    task: ranked[0]?.task ?? tasks[0] ?? null,
    previousAttemptId: null,
    reason: history.length ? "continued_practice" : "diagnostic",
  };
}
/** The next level once every topic with checked tasks has been practised and
 * nothing waits for repair. A suggestion only: it claims no mastery and never
 * changes the level the learner chose. */
export function nextLevelSuggestion(
  pack: CurriculumPack,
  state: EvidenceReduction,
  level: string,
): string | null {
  const order = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const checkedUnits = (value: string) =>
    pack.units.filter(
      (unit) =>
        unit.language === pack.language &&
        unit.level === value &&
        activePracticeTasks(unit).some(
          (task) => task.partition === "practice" && isCheckedTask(task),
        ),
    );
  const current = checkedUnits(level);
  if (!current.length || !order.includes(level)) return null;
  const writing = new Map(
    state.progress
      .filter((row) => row.modality === "writing")
      .map((row) => [row.constructionId, row]),
  );
  if (
    current.some((unit) => {
      const row = writing.get(unit.id);
      return !row?.assessed || row.repairNeeded;
    })
  )
    return null;
  return (
    order
      .slice(order.indexOf(level) + 1)
      .find((value) => checkedUnits(value).length) ?? null
  );
}
const seed = (value: string) =>
  [...value].reduce(
    (n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0,
    2166136261,
  );
/** Small, explainable baseline policy. No reward model chooses learning evidence. */
function rankDailyFocus(
  pack: CurriculumPack,
  progress: readonly ConstructionProgress[],
  now: string,
  level: string,
) {
  const known = new Set(
    pack.units
      .filter((unit) => unit.language === pack.language)
      .map((unit) => unit.id),
  );
  const scopedProgress = progress.filter((row) =>
    known.has(row.constructionId),
  );
  const newLearner = !scopedProgress.some((row) => row.attempts > 0);
  const repairs = scopedProgress
    .filter(
      (row) =>
        row.repairNeeded ??
        (row.practiceFailures > 0 ||
          (row.accuracy !== null && row.accuracy < 0.8)),
    )
    .sort(
      (a, b) =>
        b.practiceFailures - a.practiceFailures ||
        (a.accuracy ?? 1) - (b.accuracy ?? 1),
    )
    .filter(
      (row, index, rows) =>
        rows.findIndex(
          (other) => other.constructionId === row.constructionId,
        ) === index,
    );
  const byId = new Map<string, ConstructionProgress[]>();
  for (const row of scopedProgress)
    byId.set(row.constructionId, [
      ...(byId.get(row.constructionId) ?? []),
      row,
    ]);
  const familyCounts = new Map<string, number>();
  for (const unit of pack.units)
    for (const family of unit.familyIds)
      familyCounts.set(
        family,
        (familyCounts.get(family) ?? 0) +
          (byId.get(unit.id) ?? []).reduce((n, row) => n + row.attempts, 0),
      );
  const eligible = pack.units.filter(
    (unit) =>
      unit.level === level ||
      repairs.some((row) => row.constructionId === unit.id) ||
      byId
        .get(unit.id)
        ?.some(
          (row) =>
            row.nextReviewAt && Date.parse(row.nextReviewAt) <= Date.parse(now),
        ),
  );
  // A beginner can introduce themselves before tackling the verb bracket.
  // Repairs, due reviews, explicit topics and drafts still take precedence.
  const beginner =
    pack.language === "de" && level === "A1" && known.has("de.c.086")
      ? [
          "de.c.001",
          "de.c.002",
          "de.c.003",
          "de.c.005",
          "de.c.006",
          "de.c.086",
          "de.c.013",
        ]
      : [];
  const ranked = (eligible.length ? eligible : pack.units)
    .map((unit, curriculumOrder) => {
      const rows = byId.get(unit.id) ?? [];
      const dueDates = rows.flatMap((row) =>
        row.nextReviewAt && Date.parse(row.nextReviewAt) <= Date.parse(now)
          ? [Date.parse(row.nextReviewAt)]
          : [],
      );
      const dueAt = dueDates.length ? Math.min(...dueDates) : null;
      const due = dueAt !== null;
      const repair = repairs.some((row) => row.constructionId === unit.id);
      const tried = rows.reduce((n, row) => n + row.attempts, 0);
      return {
        unit,
        curriculumOrder,
        introduction:
          !tried && beginner.includes(unit.id)
            ? beginner.indexOf(unit.id)
            : beginner.length,
        due,
        dueAt,
        repair,
        tried,
        // Suggestions guide a cold start; they never require a mastery claim or lock a topic.
        unexploredPreparation: tried
          ? 0
          : unit.prerequisites.filter(
              (id) => !(byId.get(id) ?? []).some((row) => row.attempts > 0),
            ).length,
        score:
          tried * 50 +
          Math.min(...unit.familyIds.map((id) => familyCounts.get(id) ?? 0)) *
            3 +
          (seed(`${now.slice(0, 10)}:${unit.id}`) % 17),
      };
    })
    .sort(
      (a, b) =>
        Number(b.due) - Number(a.due) ||
        (a.dueAt !== null && b.dueAt !== null ? a.dueAt - b.dueAt : 0) ||
        Number(b.repair) - Number(a.repair) ||
        a.introduction - b.introduction ||
        a.unexploredPreparation - b.unexploredPreparation ||
        (newLearner ? a.curriculumOrder - b.curriculumOrder : 0) ||
        a.score - b.score ||
        a.unit.id.localeCompare(b.unit.id),
    );
  return { ranked, repairs };
}

export function selectDailyFocus(
  pack: CurriculumPack,
  progress: readonly ConstructionProgress[],
  now: string,
  level: string,
  limit = 2,
): DailySelection {
  const { ranked, repairs } = rankDailyFocus(pack, progress, now, level);
  const selected = ranked.slice(0, Math.max(1, Math.min(2, limit)));
  return {
    focus: selected.map((row) => row.unit),
    repairs: repairs.slice(0, 5),
    reason: selected.some((row) => row.due)
      ? "due_review"
      : selected.some((row) => row.repair)
        ? "repair"
        : selected.some((row) => !row.tried)
          ? "diagnostic"
          : "continued_practice",
  };
}

/** One next-step policy across entry, today's focus and post-response continuation. */
export function selectNextLearningTask(
  pack: CurriculumPack,
  state: EvidenceReduction,
  now: string,
  level: string,
  preferredUnitId?: string,
  scope: TaskScope = "all",
): (TaskRecommendation & { unit: ConstructionUnit }) | null {
  const { ranked } = rankDailyFocus(pack, state.progress, now, level);
  const preferred = pack.units.find(
    (unit) => unit.id === preferredUnitId && unit.language === pack.language,
  );
  const unfinished = ranked.filter(
    (row) => !constructionTargetMet(state, row.unit),
  );
  const candidates = [
    ...ranked.filter((row) => row.due || row.repair).map((row) => row.unit),
    ...(preferred && !constructionTargetMet(state, preferred)
      ? [preferred]
      : []),
    ...unfinished.map((row) => row.unit),
    ...ranked.map((row) => row.unit),
  ];
  const seen = new Set<string>();
  for (const unit of candidates) {
    if (seen.has(unit.id) || unit.language !== pack.language) continue;
    seen.add(unit.id);
    const choice = selectDailyTask(unit, state, now, scope);
    if (choice.task) return { unit, ...choice };
  }
  return null;
}
