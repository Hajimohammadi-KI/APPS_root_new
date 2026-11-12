import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { activePracticeTasks, type CurriculumPack } from "./curriculum";
import {
  c2PersianSelfReview,
  c2TransferGuidance,
} from "./c2-transfer-guidance";

function workspaceRoot(): string {
  let current = import.meta.dir;
  for (let index = 0; index < 10; index++) {
    if (existsSync(join(current, "docs", "language-apps-roadmap.json")))
      return current;
    current = dirname(current);
  }
  throw new Error("Language app workspace root was not found");
}

test("each active C2 transfer has its own guidance without changing the stored exercise", () => {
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
    const tasks = pack.units
      .flatMap((unit) => activePracticeTasks(unit))
      .filter((task) => task.id.endsWith(".c2-transfer-20261112"));
    expect(tasks.length).toBe(language === "en" ? 28 : 48);
    for (const task of tasks) {
      expect(c2TransferGuidance(task.id)?.fa.length).toBeGreaterThan(30);
      expect(c2TransferGuidance(task.id)?.target.length).toBeGreaterThan(30);
      expect(task.answerPolicy).toBe("open");
    }
  }
  expect(c2TransferGuidance("en.c.079.transfer.0.writing")).toBeNull();
});

test("Persian C2 self-review names the two versions without claiming a score", () => {
  const message = c2PersianSelfReview(
    "en.c.079.transfer.0.writing.c2-transfer-20261112",
    "I agree.",
  );
  expect(message).toContain("دو نسخه");
  expect(message).toMatch(/یک جمله/);
  expect(message).toContain("بدون نمره");
  expect(
    c2PersianSelfReview("en.c.079.transfer.0.writing", "I agree."),
  ).toBeNull();
});
