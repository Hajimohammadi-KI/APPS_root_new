import {
  activePracticeTasks,
  type CurriculumPack,
  type PracticeTask,
} from "../../shared/learning-core/src/automaticity/curriculum";

const version = "2026-11-11.3";
const specs = [
  {
    id: "de.c.087.retrieve.revision1-time-prepositions.writing",
    originalPrompt:
      "Setze am und um an den passenden Stellen ein. Schreibe den vollständigen Satz: ___ Dienstag beginnt der Kurs ___ zehn Uhr.",
    answer: "Am Dienstag beginnt der Kurs um zehn Uhr.",
    prompt:
      "Ergänze die passende Zeitangabe und schreibe den vollständigen Satz: Am Dienstag beginnt der Kurs ___ zehn Uhr. (am / um)",
  },
  {
    id: "de.c.087.retrieve.revision1-time-sequence.writing",
    originalPrompt:
      "Der erste Schritt ist lesen, der zweite schreiben. Ergänze zuerst und danach, ohne die Reihenfolge zu ändern. Schreibe den vollständigen Satz: Ich lese ___ den Text und schreibe ___ eine Zusammenfassung.",
    answer:
      "Ich lese zuerst den Text und schreibe danach eine Zusammenfassung.",
    prompt:
      "Der erste Schritt ist lesen, der zweite schreiben. Ergänze das passende Wort und schreibe den vollständigen Satz: Ich lese zuerst den Text und schreibe ___ eine Zusammenfassung. (zuerst / danach)",
  },
] as const;

/** Append one-gap versions while keeping the exact old tasks and learner history. */
export function reviseSingleGapTasks(source: CurriculumPack): CurriculumPack {
  const pack = structuredClone(source);
  if (pack.language !== "de") return pack;
  const unit = pack.units.find((row) => row.id === "de.c.087");
  if (!unit) throw new Error("Missing single-gap revision unit de.c.087");
  let changed = false;
  for (const spec of specs) {
    const original = unit.tasks.find((task) => task.id === spec.id);
    if (
      !original ||
      original.version !== "2026-09-05.4" ||
      original.prompt !== spec.originalPrompt ||
      original.answerPolicy !== "closed" ||
      original.responseKind !== "cloze" ||
      original.modality !== "writing" ||
      original.partition !== "practice" ||
      original.contentReview !== "authored" ||
      original.solution !== spec.answer ||
      JSON.stringify(original.acceptedAnswers) !== JSON.stringify([spec.answer])
    )
      throw new Error(`Changed single-gap source: ${spec.id}`);
    const id = original.id.replace(
      /\.writing$/u,
      ".single-gap-202611113.writing",
    );
    const replacement: PracticeTask = {
      ...original,
      id,
      version,
      prompt: spec.prompt,
      sourceId: `authored-single-gap-${version}:${original.id}`,
    };
    const existing = unit.tasks.find((task) => task.id === id);
    if (existing) {
      if (
        JSON.stringify(existing) !== JSON.stringify(replacement) ||
        !activePracticeTasks(unit).some((task) => task.id === id) ||
        !unit.retiredTasks?.some(
          (row) => row.taskId === original.id && row.replacementTaskId === id,
        )
      )
        throw new Error(`Changed single-gap replacement: ${id}`);
      continue;
    }
    if (!activePracticeTasks(unit).some((task) => task.id === original.id))
      throw new Error(`Inactive single-gap source: ${original.id}`);
    unit.tasks.splice(unit.tasks.indexOf(original) + 1, 0, replacement);
    unit.retiredTasks ??= [];
    for (const retired of unit.retiredTasks)
      if (retired.replacementTaskId === original.id)
        retired.replacementTaskId = id;
    unit.retiredTasks.push({
      taskId: original.id,
      replacementTaskId: id,
      reason:
        "Use one explicitly cued gap; keep the original definition, accepted answer and earlier work.",
      retiredOn: "2026-11-11",
    });
    changed = true;
  }
  if (changed && pack.version < version) pack.version = version;
  return pack;
}
