import {
  activePracticeTasks,
  type CurriculumPack,
} from "../../shared/learning-core/src/automaticity/curriculum";
import {
  ACCEPTED_ALTERNATIVE_VERSION,
  ACCEPTED_ALTERNATIVES,
} from "../../shared/learning-core/src/content-revisions";
import { normalizeText } from "../../shared/learning-core/src/text";
import {
  additionalAlternativeId,
  reportedAlternativeId,
  reviseAdditionalAlternatives,
} from "./accepted-alternative-expansion";

/** نسخهٔ تازه فقط پاسخ‌های صریح هم‌معنی را اضافه می‌کند؛ تمام تعریف‌های قدیمی باقی می‌مانند. */
export function reviseAcceptedAlternatives(
  source: CurriculumPack,
): CurriculumPack {
  const pack = structuredClone(source);
  for (const spec of ACCEPTED_ALTERNATIVES.filter((row) =>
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
      original.version !== spec.originalVersion ||
      original.sourceId !== spec.sourceId ||
      JSON.stringify(original.acceptedAnswers) !==
        JSON.stringify(spec.originalAnswers)
    )
      throw new Error(`Changed accepted-alternative source: ${spec.taskId}`);
    const id = original.id.replace(
      /\.writing$/u,
      `.alternatives-${spec.version.replace(/\D/gu, "")}.writing`,
    );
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
      throw new Error(`Changed accepted-alternative collision: ${original.id}`);
    const expected = {
      ...original,
      id,
      version: spec.version,
      contentReview: "authored" as const,
      acceptedAnswers,
      sourceId: `authored-accepted-alternatives-${spec.version}:${original.id}`,
    };
    const replacement = unit.tasks.find((row) => row.id === id);
    if (replacement) {
      const nextId = additionalAlternativeId(id);
      const reportedId = nextId && reportedAlternativeId(nextId);
      const advanced =
        !!nextId &&
        !!unit.retiredTasks?.some(
          (row) =>
            row.taskId === id &&
            (row.replacementTaskId === nextId ||
              row.replacementTaskId === reportedId),
        );
      if (JSON.stringify(replacement) !== JSON.stringify(expected))
        throw new Error(`Changed accepted-alternative replacement: ${id}`);
      // اگر نسخهٔ بعدی نصب است، خود آن هم قبل از پذیرش سابقه به‌طور کامل بررسی می‌شود.
      if (advanced) reviseAdditionalAlternatives(pack);
      const activeId = advanced
        ? unit.retiredTasks!.find((row) => row.taskId === id)!.replacementTaskId
        : id;
      if (
        !activePracticeTasks(unit).some((row) => row.id === activeId) ||
        !unit.retiredTasks?.some(
          (row) =>
            row.taskId === original.id && row.replacementTaskId === activeId,
        )
      )
        throw new Error(`Changed accepted-alternative replacement: ${id}`);
      continue;
    }
    if (!activePracticeTasks(unit).some((row) => row.id === original.id))
      throw new Error(
        `Changed accepted-alternative active source: ${original.id}`,
      );
    unit.tasks.splice(unit.tasks.indexOf(original) + 1, 0, expected);
    if (
      unit.learningCycle &&
      (spec.version === ACCEPTED_ALTERNATIVE_VERSION ||
        unit.learningCycle.steps.some((step) => step.taskId === original.id))
    ) {
      for (const step of unit.learningCycle.steps)
        if (step.taskId === original.id) step.taskId = id;
      unit.learningCycle.version = spec.version;
    }
    unit.retiredTasks ??= [];
    for (const row of unit.retiredTasks)
      if (row.replacementTaskId === original.id) row.replacementTaskId = id;
    unit.retiredTasks.push({
      taskId: original.id,
      replacementTaskId: id,
      reason:
        spec.version === ACCEPTED_ALTERNATIVE_VERSION
          ? "Add authored meaning-preserving contractions or clause-order alternatives; earlier definitions and checked errors remain unchanged."
          : "Accept both singular and plural verb forms where sentence-initial Sie has no number cue.",
      retiredOn: spec.version.slice(0, 10),
    });
    if (pack.version < spec.version) pack.version = spec.version;
  }
  return pack;
}
