import { expect, test } from "bun:test";
import {
  activePracticeTasks,
  type CurriculumPack,
  validateCurriculum,
} from "../shared/learning-core/src/automaticity/curriculum";
import { reviseSpokenSamples } from "./lib/spoken-sample-revisions";

for (const [language, app] of [
  ["en", "English"],
  ["de", "Deutsch"],
] as const) {
  const file = `Apps/${app}/${app}-Automaticity/apps/web/public/learning-core/curriculum-${language}.json`;
  test(`${language}: spoken gap models answer the paired written question`, async () => {
    const pack = (await Bun.file(file).json()) as CurriculumPack;
    const mismatches: string[] = [];
    for (const unit of pack.units) {
      const active = activePracticeTasks(unit);
      for (const spoken of active) {
        if (
          spoken.stage !== "retrieve" ||
          spoken.modality !== "speaking" ||
          !spoken.solution
        )
          continue;
        // The revised recording task explicitly says "Sage" while its
        // written counterpart says "Schreibe". Compare the shared cue too.
        const pairedPrompt = spoken.prompt.replace(
          ". Sage den ganzen Satz:",
          ". Schreibe den ganzen Satz:",
        );
        const paired = active.filter(
          (task) =>
            task.stage === spoken.stage &&
            task.modality === "writing" &&
            task.answerPolicy === "closed" &&
            pairedPrompt.endsWith(task.prompt),
        );
        if (spoken.sourceId.startsWith("level-practice-"))
          expect(paired, spoken.id).toHaveLength(1);
        if (
          paired.length === 1 &&
          !paired[0]!.acceptedAnswers.includes(spoken.solution)
        )
          mismatches.push(spoken.id);
      }
    }
    expect(
      mismatches,
      `${mismatches.length} mismatched spoken samples`,
    ).toEqual([]);
  });

  test(`${language}: corrected samples preserve earlier identities, exposure and grading`, async () => {
    const pack = (await Bun.file(file).json()) as CurriculumPack;
    let replaced = 0;
    for (const unit of pack.units) {
      for (const task of unit.tasks) {
        const prefix = "spoken-sample-2026-12-24.4:";
        if (!task.sourceId.startsWith(prefix)) continue;
        const previousId = task.sourceId.slice(prefix.length);
        const previous = unit.tasks.find(
          (candidate) => candidate.id === previousId,
        )!;
        expect(previous).toBeDefined();
        expect(task).toEqual({
          ...previous,
          id: task.id,
          version: "2026-12-24.4",
          sourceId: task.sourceId,
          solution: task.solution,
        });
        expect(task.solution).not.toEqual(previous.solution);
        expect(task.answerPolicy).toBe("open");
        expect(task.acceptedAnswers).toEqual([]);
        // A later prompt clarification may supersede this historical sample.
        // Both prior identities must resolve straight to the same active
        // recording, with the original solution and grading policy intact.
        const current = activePracticeTasks(unit).find(
          (candidate) =>
            candidate.id === task.id ||
            candidate.sourceId === "level-practice-2026-12-25.2:" + task.id,
        )!;
        expect(current).toBeDefined();
        if (current.id !== task.id) {
          expect(
            unit.retiredTasks?.find((row) => row.taskId === task.id)
              ?.replacementTaskId,
          ).toBe(current.id);
          expect(current).toEqual({
            ...task,
            id: current.id,
            version: "2026-12-25.2",
            sourceId: current.sourceId,
            prompt: current.prompt,
          });
        }
        expect(
          unit.retiredTasks?.find((row) => row.taskId === previousId)
            ?.replacementTaskId,
        ).toBe(current.id);
        replaced++;
      }
    }
    expect(replaced).toBe(language === "en" ? 8 : 84);
    expect(validateCurriculum(pack)).toEqual([]);
    expect(reviseSpokenSamples(pack)).toEqual(pack);
  });
}

test("a valid alternative in a spoken sample stays intact", async () => {
  const pack = (await Bun.file(
    "Apps/English/English-Automaticity/apps/web/public/learning-core/curriculum-en.json",
  ).json()) as CurriculumPack;
  const unit = pack.units.find((row) => row.id === "en.c.087")!;
  const spoken = unit.tasks.find(
    (t) => t.id === "en.c.087.retrieve.98.distinct-202611022.speaking",
  )!;
  const written = activePracticeTasks(unit).find(
    (t) => t.modality === "writing" && spoken.prompt.endsWith(t.prompt),
  )!;
  const input = {
    ...pack,
    units: [
      {
        ...unit,
        tasks: [written, { ...spoken, solution: "He’s bad at cooking." }],
        retiredTasks: [],
      },
    ],
  };
  expect(written.acceptedAnswers).toContain("He’s bad at cooking.");
  expect(reviseSpokenSamples(input)).toEqual(input);
});
