import { examplesForPractice } from "./practice-examples";
import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { checkClosedAnswer } from "./closed-answer";
import { activePracticeTasks, type CurriculumPack } from "./curriculum";

function workspaceRoot(): string {
  let current = import.meta.dir;
  for (let index = 0; index < 10; index++) {
    if (existsSync(join(current, "docs", "language-apps-roadmap.json")))
      return current;
    current = dirname(current);
  }
  throw new Error("Language app workspace root was not found");
}

test("no explicitly rejected active answer passes even with an exclamation mark", () => {
  for (const language of ["en", "de"] as const) {
    const app =
      language === "en"
        ? "English/English-Automaticity"
        : "Deutsch/Deutsch-Automaticity";
    const pack = JSON.parse(
      readFileSync(
        join(
          workspaceRoot(),
          `Apps/${app}/apps/web/public/learning-core/curriculum-${language}.json`,
        ),
        "utf8",
      ),
    ) as CurriculumPack;
    let cases = 0;
    for (const unit of pack.units)
      for (const task of activePracticeTasks(unit)) {
        if (task.answerPolicy !== "closed" || task.modality !== "writing")
          continue;
        for (const rejected of task.rejectedAnswers ?? []) {
          cases++;
          const checkTask = {
            ...task,
            terminalFullStop: task.normalisation.terminalFullStop,
          };
          for (const response of [
            rejected.answer,
            rejected.answer.replace(/\.$/u, "!"),
          ])
            expect(
              checkClosedAnswer(checkTask, response, language).verdict,
            ).not.toBe("pass");
        }
      }
    expect(cases).toBeGreaterThan(0);
  }
});

test("recall help teaches the pattern without showing any of the unit's checked recall answers", () => {
  for (const language of ["en", "de"] as const) {
    const app =
      language === "en"
        ? "English/English-Automaticity"
        : "Deutsch/Deutsch-Automaticity";
    const pack = JSON.parse(
      readFileSync(
        join(
          workspaceRoot(),
          "Apps",
          app,
          "apps/web/public/learning-core",
          "curriculum-" + language + ".json",
        ),
        "utf8",
      ),
    ) as CurriculumPack;
    const clean = (text: string) =>
      text
        .normalize("NFC")
        .toLowerCase()
        .replace(/[^\p{L}\d]/gu, "");
    const leaked: string[] = [];
    const missing: string[] = [];
    const levels = new Set<string>();
    for (const unit of pack.units) {
      const recall = activePracticeTasks(unit).filter(
        (t) =>
          t.partition === "practice" &&
          t.modality === "writing" &&
          t.stage === "retrieve" &&
          t.answerPolicy === "closed" &&
          t.acceptedAnswers.length,
      );
      const answers = recall.flatMap((t) => t.acceptedAnswers.map(clean));
      for (const task of recall) {
        const shown = examplesForPractice(unit, task);
        if (!shown.length) missing.push(task.id);
        if (shown.some((x) => answers.some((a) => clean(x).includes(a))))
          leaked.push(task.id);
        levels.add(unit.level);
      }
    }
    expect(levels.size).toBe(6);
    expect(missing).toEqual([]);
    expect(leaked).toEqual([]);
  }
});
