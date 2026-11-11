import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import type { CurriculumPack } from "./curriculum";
import { needsPatternIntroduction, nextIndependentTask, practiceGoal } from "./practice-journey";

for (const language of ["en", "de"] as const) {
  const pack = JSON.parse(readFileSync(new URL(`../../../../../Apps/${language === "en" ? "English/English" : "Deutsch/Deutsch"}-Automaticity/apps/web/public/learning-core/curriculum-${language}.json`, import.meta.url), "utf8")) as CurriculumPack;
  test(`${language}: introduction is offered before a first answer, preserving history, draft and explicit choice`, () => {
    const start = { hasAttempt: false, draft: "", submitted: false, prepared: false };
    expect(needsPatternIntroduction(start)).toBe(true);
    expect(needsPatternIntroduction({ ...start, hasAttempt: true })).toBe(false);
    expect(needsPatternIntroduction({ ...start, draft: "kept draft" })).toBe(false);
    expect(needsPatternIntroduction({ ...start, submitted: true })).toBe(false);
    expect(needsPatternIntroduction({ ...start, prepared: true })).toBe(false);
  });
  test(`${language}: real-life writing and speaking follow controlled practice without selecting retired or held-out work`, () => {
    for (const unit of pack.units) {
      for (const modality of ["writing", "speaking"] as const) {
        const next = nextIndependentTask(unit, "current", modality);
        if (!next) continue;
        expect(next.partition).toBe("practice");
        expect(next.modality).toBe(modality);
        expect(next.answerPolicy).toBe("open");
        expect(["produce", "transfer"]).toContain(next.stage);
        expect(unit.retiredTasks?.some(row => row.taskId === next.id) ?? false).toBe(false);
        expect(nextIndependentTask({ ...unit, tasks: [next] }, next.id, modality)).toBeUndefined();
      }
    }
  });
  test(`${language}: goal names an actual production task instead of repeating a grammar title`, () => {
    for (const unit of pack.units) {
      const goal = practiceGoal(unit);
      expect(goal.length).toBeGreaterThan(20);
      expect(goal).not.toMatch(/I can use .+ accurately|kann ich .+ korrekt verwenden/iu);
      expect(goal).not.toBe(unit.title);
    }
  });
}
