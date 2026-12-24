import { expect, test } from "bun:test";
import {
  activePracticeTasks,
  type CurriculumPack,
} from "../shared/learning-core/src/automaticity/curriculum";
import { revisePromptClarity } from "./lib/prompt-clarity-revisions";
import { reviseC2Transfers } from "./lib/c2-transfer-revisions";

for (const [language, app] of [
  ["en", "English/English-Automaticity"],
  ["de", "Deutsch/Deutsch-Automaticity"],
] as const) {
  const pack = (await Bun.file(
    `Apps/${app}/apps/web/public/learning-core/curriculum-${language}.json`,
  ).json()) as CurriculumPack;
  test(`${language}: clarity revisions are idempotent and keep every historical source definition`, async () => {
    expect(revisePromptClarity(pack)).toEqual(pack);
    const source = (await Bun.file(
      `shared/learning-core/content/curriculum-${language}.json`,
    ).json()) as CurriculumPack;
    const actual = new Map(
      pack.units.flatMap((unit) => unit.tasks).map((task) => [task.id, task]),
    );
    for (const task of source.units.flatMap((unit) => unit.tasks))
      expect(actual.get(task.id), task.id).toEqual(task);
  });
  test(`${language}: active transfer tasks ask for a response rather than an ability claim or a bare example`, () => {
    expect(
      pack.units
        .flatMap(activePracticeTasks)
        .filter((task) =>
          /\.transfer\.[01]\.(writing|speaking)$/u.test(task.id),
        ),
    ).toHaveLength(0);
  });
  test(`${language}: a bare model is not offered as an error to repair`, () => {
    expect(
      pack.units
        .flatMap(activePracticeTasks)
        .filter(
          (task) =>
            /\.repair\.99\.writing$/u.test(task.id) &&
            !/^(?:Korrigiere|Correct)\b/u.test(task.prompt),
        ),
    ).toHaveLength(0);
  });
  test(`${language}: advanced transfer prompts require the actual construction rather than a generic classmate message`, () => {
    const advanced = pack.units.filter((unit) => unit.level === "C2");
    for (const unit of advanced) {
      const transfers = activePracticeTasks(unit).filter(
        (task) =>
          task.stage === "transfer" &&
          ["writing", "speaking"].includes(task.modality),
      );
      expect(transfers.length, unit.id).toBeGreaterThan(0);
      for (const task of transfers) {
        expect(task.prompt, task.id).not.toMatch(
          /new classmate|neuen Kursmitglied/iu,
        );
        expect(task.answerPolicy, task.id).toBe("open");
      }
    }
    const unit = advanced.find(
      (item) => item.id === (language === "en" ? "en.c.079" : "de.c.076"),
    )!;
    const prompt = activePracticeTasks(unit).find(
      (task) => task.stage === "transfer" && task.modality === "writing",
    )!.prompt;
    expect(prompt).toMatch(language === "en" ? /supervisor/iu : /Forscherin/iu);
    expect(prompt).toMatch(
      language === "en"
        ? /two.*(?:meaning|reading)/iu
        : /zwei.*(?:Bedeutung|Lesart)/iu,
    );
  });
  test(`${language}: advanced revisions preserve and retire old task definitions without scoring free answers`, () => {
    expect(reviseC2Transfers(pack)).toEqual(pack);
    let replacements = 0;
    for (const unit of pack.units.filter((row) => row.level === "C2")) {
      for (const row of unit.retiredTasks ?? []) {
        if (
          !row.taskId.endsWith(".clarity-202611064") ||
          !row.replacementTaskId.endsWith(".c2-transfer-20261112")
        )
          continue;
        const old = unit.tasks.find((task) => task.id === row.taskId);
        const replacement = unit.tasks.find(
          (task) => task.id === row.replacementTaskId,
        );
        expect(old?.prompt).toMatch(/new classmate|neuen Kursmitglied/iu);
        expect(replacement?.answerPolicy).toBe("open");
        expect(replacement?.acceptedAnswers).toEqual([]);
        expect(
          activePracticeTasks(unit).some((task) => task.id === old?.id),
        ).toBe(false);
        expect(
          activePracticeTasks(unit).some((task) => task.id === replacement?.id),
        ).toBe(true);
        replacements++;
      }
    }
    expect(replacements).toBe(language === "en" ? 28 : 48);
  });
  if (language === "de")
    test("regional German standard forms are not presented as an error or an unqualified wrong option", () => {
      const unit = pack.units.find((row) => row.id === "de.c.140")!;
      expect(unit.commonError).not.toContain("→");
      const active = activePracticeTasks(unit);
      const choice = active.find((task) =>
        task.id.includes("retrieve.2.distinct-202611022.writing"),
      )!;
      expect(choice.prompt).toContain("Präteritum");
      const repair = active.find((task) =>
        task.id.includes("repair.content-20261101.writing"),
      )!;
      expect(repair.prompt).toContain("ausdrücklich haben");
    });
  if (language === "de")
    test("German spoken compounds and negation have the same relevant model as writing", () => {
      const tasks = pack.units.flatMap(activePracticeTasks);
      for (const [construction, expected] of [
        ["de.c.153", "der Kindergarten"],
        ["de.c.155", "Nichts ist passiert."],
      ]) {
        const task = tasks.find(
          (task) =>
            task.constructionId === construction &&
            task.stage === "retrieve" &&
            task.modality === "speaking" &&
            task.id.includes("distinct-202611022"),
        )!;
        expect(task.solution).toBe(expected);
      }
    });
}
