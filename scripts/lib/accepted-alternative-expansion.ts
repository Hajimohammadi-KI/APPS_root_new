import {
  activePracticeTasks,
  type ConstructionUnit,
  type CurriculumPack,
  type PracticeTask,
} from "../../shared/learning-core/src/automaticity/curriculum";
import { normalizeText } from "../../shared/learning-core/src/text";

const VERSION = "2026-11-15.1";
const REPORTED_VERSION = "2026-11-15.3";
const SPECS = [
  {
    taskId:
      "en.c.048.retrieve.mastery-20261031-0.forms-202611012.errors-202611041.alternatives-202611133.writing",
    prompt:
      "Use would and help in the third conditional. Write the full sentence: If I had known, I ___ you.",
    previousSource:
      "en.c.048.retrieve.mastery-20261031-0.forms-202611012.errors-202611041.writing",
    previousAnswers: [
      "If I had known, I would have helped you.",
      "If I’d known, I would have helped you.",
      "If I had known, I'd have helped you.",
      "If I'd known, I'd have helped you.",
    ],
    answers: ["If I had known, I would've helped you."],
    reportedAnswers: ["If I'd known, I would've helped you."],
  },
  {
    taskId:
      "de.c.071.retrieve.mastery-20261031-0.errors-202611041.alternatives-202611133.writing",
    prompt:
      "Formuliere dieselbe Möglichkeit mit könnte, ohne sie als Tatsache auszugeben: Die Maßnahme hat möglicherweise unbeabsichtigte Folgen.",
    previousSource:
      "de.c.071.retrieve.mastery-20261031-0.errors-202611041.writing",
    previousAnswers: [
      "Die Maßnahme könnte unbeabsichtigte Folgen haben.",
      "Unbeabsichtigte Folgen könnte die Maßnahme haben.",
    ],
    answers: ["Die Maßnahme könnte Folgen haben, die unbeabsichtigt sind."],
    reportedAnswers: [
      "Es könnte sein, dass die Maßnahme unbeabsichtigte Folgen hat.",
    ],
  },
] as const;

export function additionalAlternativeId(previousId: string): string | null {
  return SPECS.some((spec) => spec.taskId === previousId)
    ? previousId.replace(/\.writing$/u, ".further-202611151.writing")
    : null;
}

export function reportedAlternativeId(previousId: string): string | null {
  return SPECS.some(
    (spec) => additionalAlternativeId(spec.taskId) === previousId,
  )
    ? previousId.replace(/\.writing$/u, ".reported-202611153.writing")
    : null;
}

function reportedReplacement(
  original: PracticeTask,
  spec: (typeof SPECS)[number],
): PracticeTask {
  const acceptedAnswers = [
    ...original.acceptedAnswers,
    ...spec.reportedAnswers,
  ];
  const normalise = (text: string) =>
    normalizeText(text, {
      allowOptionalFinalPeriod: original.normalisation.terminalFullStop,
    });
  if (
    new Set(acceptedAnswers.map(normalise)).size !== acceptedAnswers.length ||
    original.rejectedAnswers?.some((row) =>
      acceptedAnswers.some(
        (answer) => normalise(answer) === normalise(row.answer),
      ),
    )
  )
    throw new Error(`Reported-alternative collision: ${original.id}`);
  return {
    ...original,
    id: reportedAlternativeId(original.id)!,
    version: REPORTED_VERSION,
    acceptedAnswers,
    sourceId: `authored-reported-alternatives-${REPORTED_VERSION}:${original.id}`,
  };
}

function hasVerifiedReportedSuccessor(
  unit: ConstructionUnit,
  original: PracticeTask,
  spec: (typeof SPECS)[number],
): boolean {
  const expected = reportedReplacement(original, spec);
  const existing = unit.tasks.find((task) => task.id === expected.id);
  if (!existing) return false;
  if (
    JSON.stringify(existing) !== JSON.stringify(expected) ||
    !activePracticeTasks(unit).some((task) => task.id === expected.id) ||
    !unit.retiredTasks?.some(
      (row) =>
        row.taskId === original.id && row.replacementTaskId === expected.id,
    )
  )
    throw new Error(`Changed reported-alternative replacement: ${expected.id}`);
  return true;
}

/** نسخهٔ جدید، شکل‌های قبلی و همهٔ خطاهای ردشده را بی‌تغییر حفظ می‌کند. */
export function reviseAdditionalAlternatives(
  source: CurriculumPack,
): CurriculumPack {
  const pack = structuredClone(source);
  let changed = false;
  for (const spec of SPECS.filter((row) =>
    row.taskId.startsWith(`${pack.language}.`),
  )) {
    const unit = pack.units.find((row) => spec.taskId.startsWith(row.id + "."));
    const original = unit?.tasks.find((row) => row.id === spec.taskId);
    if (
      !unit ||
      !original ||
      original.answerPolicy !== "closed" ||
      original.modality !== "writing" ||
      original.partition !== "practice" ||
      original.contentReview !== "authored" ||
      original.prompt !== spec.prompt ||
      original.version !== "2026-11-13.3" ||
      original.sourceId !==
        `authored-accepted-alternatives-2026-11-13.3:${spec.previousSource}` ||
      JSON.stringify(original.acceptedAnswers) !==
        JSON.stringify(spec.previousAnswers)
    )
      throw new Error(`Changed additional-alternative source: ${spec.taskId}`);
    const id = additionalAlternativeId(original.id)!;
    const acceptedAnswers = [...original.acceptedAnswers, ...spec.answers];
    const normalise = (text: string) =>
      normalizeText(text, {
        allowOptionalFinalPeriod: original.normalisation.terminalFullStop,
      });
    if (
      new Set(acceptedAnswers.map(normalise)).size !== acceptedAnswers.length ||
      original.rejectedAnswers?.some((row) =>
        acceptedAnswers.some(
          (answer) => normalise(answer) === normalise(row.answer),
        ),
      )
    )
      throw new Error(`Additional-alternative collision: ${original.id}`);
    const expected = {
      ...original,
      id,
      version: VERSION,
      acceptedAnswers,
      sourceId: `authored-additional-alternatives-${VERSION}:${original.id}`,
    };
    const existing = unit.tasks.find((task) => task.id === id);
    if (existing) {
      const advanced = hasVerifiedReportedSuccessor(unit, expected, spec);
      const activeId = advanced ? reportedAlternativeId(id)! : id;
      if (
        JSON.stringify(existing) !== JSON.stringify(expected) ||
        !activePracticeTasks(unit).some((task) => task.id === activeId) ||
        !unit.retiredTasks?.some(
          (row) =>
            row.taskId === original.id && row.replacementTaskId === activeId,
        )
      )
        throw new Error(`Changed additional-alternative replacement: ${id}`);
      continue;
    }
    if (!activePracticeTasks(unit).some((task) => task.id === original.id))
      throw new Error(
        `Changed additional-alternative active source: ${original.id}`,
      );
    unit.tasks.splice(unit.tasks.indexOf(original) + 1, 0, expected);
    if (unit.learningCycle) {
      for (const step of unit.learningCycle.steps)
        if (step.taskId === original.id) step.taskId = id;
      unit.learningCycle.version = VERSION;
    }
    unit.retiredTasks ??= [];
    for (const row of unit.retiredTasks)
      if (row.replacementTaskId === original.id) row.replacementTaskId = id;
    unit.retiredTasks.push({
      taskId: original.id,
      replacementTaskId: id,
      reason:
        "Add one authored equivalent without changing previous definitions or reviewed errors.",
      retiredOn: "2026-11-15",
    });
    changed = true;
  }
  if (changed && pack.version < VERSION) pack.version = VERSION;
  return pack;
}

/** Add individually reviewed answers to a new version, preserving all prior task definitions. */
export function reviseReportedAlternatives(
  source: CurriculumPack,
): CurriculumPack {
  const pack = reviseAdditionalAlternatives(source);
  let changed = false;
  for (const spec of SPECS.filter((row) =>
    row.taskId.startsWith(`${pack.language}.`),
  )) {
    const unit = pack.units.find((row) =>
      spec.taskId.startsWith(row.id + "."),
    )!;
    const originalId = additionalAlternativeId(spec.taskId)!;
    const original = unit.tasks.find((row) => row.id === originalId)!;
    if (hasVerifiedReportedSuccessor(unit, original, spec)) continue;
    if (!activePracticeTasks(unit).some((task) => task.id === original.id))
      throw new Error(
        `Changed reported-alternative active source: ${original.id}`,
      );
    const expected = reportedReplacement(original, spec);
    unit.tasks.splice(unit.tasks.indexOf(original) + 1, 0, expected);
    if (unit.learningCycle) {
      for (const step of unit.learningCycle.steps)
        if (step.taskId === original.id) step.taskId = expected.id;
      unit.learningCycle.version = REPORTED_VERSION;
    }
    unit.retiredTasks ??= [];
    for (const row of unit.retiredTasks)
      if (row.replacementTaskId === original.id)
        row.replacementTaskId = expected.id;
    unit.retiredTasks.push({
      taskId: original.id,
      replacementTaskId: expected.id,
      reason:
        "Add one separately reviewed equivalent while preserving older task definitions and answers.",
      retiredOn: "2026-11-15",
    });
    changed = true;
  }
  if (changed && pack.version < REPORTED_VERSION)
    pack.version = REPORTED_VERSION;
  return pack;
}
