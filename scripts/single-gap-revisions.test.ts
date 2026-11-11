import { expect, test } from "bun:test";
import {
  activePracticeTasks,
  validateCurriculum,
  type CurriculumPack,
} from "../shared/learning-core/src/automaticity/curriculum";
import {
  auditClosedTask,
  auditGapCue,
} from "../shared/learning-core/src/automaticity/curriculum-audit";
import { checkClosedAnswer } from "../shared/learning-core/src/automaticity/closed-answer";
import { reviseSingleGapTasks } from "./lib/single-gap-revisions";

const source = (await Bun.file(
  "shared/learning-core/content/curriculum-de.json",
).json()) as CurriculumPack;
const ids = [
  "de.c.087.retrieve.revision1-time-prepositions.writing",
  "de.c.087.retrieve.revision1-time-sequence.writing",
];
const wrong = [
  "Am Dienstag beginnt der Kurs am zehn Uhr.",
  "Ich lese zuerst den Text und schreibe zuerst eine Zusammenfassung.",
];
const alternatives = [
  "Am Dienstag beginnt der Kurs um 10 Uhr.",
  "Ich lese zuerst den Text und schreibe dann eine Zusammenfassung.",
];

test("two single-gap revisions preserve historical definitions and accepted answers", () => {
  const before = structuredClone(source);
  const revised = reviseSingleGapTasks(source);
  expect(source).toEqual(before);
  expect(validateCurriculum(revised)).toEqual([]);
  const unit = revised.units.find((row) => row.id === "de.c.087")!;
  for (const [index, id] of ids.entries()) {
    const original = before.units
      .find((row) => row.id === unit.id)!
      .tasks.find((task) => task.id === id)!;
    const archived = unit.tasks.find((task) => task.id === id)!;
    const retirement = unit.retiredTasks!.find((row) => row.taskId === id)!;
    const replacement = activePracticeTasks(unit).find(
      (task) => task.id === retirement.replacementTaskId,
    )!;
    expect(archived).toEqual(original);
    expect(replacement.id).not.toBe(id);
    expect(replacement.acceptedAnswers).toEqual(original.acceptedAnswers);
    expect(replacement.solution).toBe(original.solution);
    expect(replacement.itemFamily).toBe(original.itemFamily);
    expect(replacement.contextId).toBe(original.contextId);
    expect(replacement.prompt.match(/_{2,}/gu)).toHaveLength(1);
    expect(auditClosedTask(replacement)).toEqual([]);
    expect(auditGapCue(replacement, "de")).toEqual([]);
    const checker = {
      ...replacement,
      terminalFullStop: replacement.normalisation.terminalFullStop,
    };
    expect(
      checkClosedAnswer(checker, replacement.acceptedAnswers[0]!, "de").verdict,
    ).toBe("pass");
    expect(checkClosedAnswer(checker, wrong[index]!, "de").verdict).toBe(
      "needs_repair",
    );
    expect(checkClosedAnswer(checker, alternatives[index]!, "de").verdict).toBe(
      "not_assessed",
    );
    expect(
      checkClosedAnswer(checker, index === 0 ? "um" : "danach", "de").verdict,
    ).toBe("not_assessed");
    expect(
      unit.retiredTasks!.find(
        (row) => row.taskId === `de.c.087.retrieve.${index + 2}.writing`,
      )!.replacementTaskId,
    ).toBe(replacement.id);
  }
  expect(reviseSingleGapTasks(revised)).toEqual(revised);
});

test("a changed or human-reviewed source cannot be silently replaced", () => {
  for (const change of [
    { prompt: "changed" },
    { contentReview: "human_reviewed" as const },
    { acceptedAnswers: ["other"] },
  ]) {
    const changed = structuredClone(source);
    const task = changed.units
      .find((row) => row.id === "de.c.087")!
      .tasks.find((row) => row.id === ids[0])!;
    Object.assign(task, change);
    expect(() => reviseSingleGapTasks(changed)).toThrow();
  }
});
