import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  CONTENT_CHECKS,
  CONTENT_TASK_CHECKS,
  approvedReviewDocuments,
  contentReviewBundle,
  contentReviewFindings,
  reviewCells,
  reviewProblems,
  unitContentDigest,
  type UnitReviewForm,
} from "../shared/learning-core/src/automaticity/content-review";
import {
  activePracticeTasks,
  type CurriculumPack,
} from "../shared/learning-core/src/automaticity/curriculum";
// Test the human-facing instructions separately from the original unit payload.
import { createContentReviewPacket } from "./lib/curriculum-review-packets";
import { unitDigest } from "./lib/automaticity-release-reviews";
import * as evidence from "./lib/curriculum-review-evidence";
import type { CoverageCell } from "./lib/automaticity-release-reviews";
import { prepareCurriculumReviewImport } from "./lib/reviewed-curriculum";

// The review page reads the curriculum each app serves.
const root = resolve(import.meta.dir, "..");
const packs = new Map(
  (["en", "de"] as const).map((language) => [
    language,
    JSON.parse(
      readFileSync(
        resolve(
          root,
          language === "en"
            ? "Apps/English/English-Automaticity"
            : "Apps/Deutsch/Deutsch-Automaticity",
          `apps/web/public/learning-core/curriculum-${language}.json`,
        ),
        "utf8",
      ),
    ) as CurriculumPack,
  ]),
);
const coverage = JSON.parse(
  readFileSync(resolve(root, "docs/automaticity-coverage.json"), "utf8"),
) as { cells: CoverageCell[] };
const confirmed = (
  pack: CurriculumPack,
  unitIndex: number,
  reviewerId = "Maria Keller",
): UnitReviewForm => {
  const unit = pack.units[unitIndex]!;
  return {
    reviewerId,
    role: "Language teacher (independent review)",
    reviewedAt: "2026-11-02T18:00:00.000Z",
    checks: Object.fromEntries(CONTENT_CHECKS.map((check) => [check, true])),
    note: "Rule, examples and contrasts checked against a standard grammar.",
    tasks: Object.fromEntries(
      activePracticeTasks(unit).map((task) => [
        task.id,
        {
          checks: Object.fromEntries(
            CONTENT_TASK_CHECKS.map((check) => [check, true]),
          ),
          note: "Prompt, target and every accepted answer checked.",
        },
      ]),
    ),
  };
};

test("the review page uses the release review's checks, digest and cells", async () => {
  expect([...CONTENT_CHECKS]).toEqual([...evidence.CONTENT_CHECKS]);
  expect([...CONTENT_TASK_CHECKS]).toEqual([...evidence.CONTENT_TASK_CHECKS]);
  for (const pack of packs.values())
    for (const unit of pack.units) {
      expect(`${unit.id} ${await unitContentDigest(unit)}`).toBe(
        `${unit.id} ${unitDigest(unit)}`,
      );
      const cells = coverage.cells.filter(
        (cell) =>
          cell.language === pack.language && cell.constructionId === unit.id,
      );
      expect(
        reviewCells(unit)
          .map(
            (cell) =>
              `${cell.stage}:${cell.modality}=${cell.tasks
                .map((t) => t.id)
                .sort()
                .join(",")}`,
          )
          .sort(),
      ).toEqual(
        cells
          .map(
            (cell) =>
              `${cell.stage}:${cell.modality}=${[...cell.taskIds].sort().join(",")}`,
          )
          .sort(),
      );
    }
});

test("a complete review from the page is accepted by the import as is", async () => {
  for (const pack of packs.values()) {
    const unit = pack.units[0]!;
    const documents = await approvedReviewDocuments(
      pack,
      unit,
      confirmed(pack, 0),
      "2026-11-02T19:00:00.000Z",
    );
    const prepared = prepareCurriculumReviewImport(
      JSON.parse(JSON.stringify(contentReviewBundle(documents))),
      packs,
      coverage.cells,
      [],
      "artifacts/curriculum-review-import/page-test",
      "2026-11-02T19:00:00.000Z",
    );
    expect(prepared.reviews).toHaveLength(reviewCells(unit).length);
  }
});

test("an incomplete review approves nothing and becomes findings for the owner", async () => {
  const pack = packs.get("de")!;
  const unit = pack.units[0]!;
  const form = confirmed(pack, 0);
  const [first] = activePracticeTasks(unit);
  form.tasks[first!.id] = {
    checks: {
      ...form.tasks[first!.id]!.checks,
      acceptedAnswersAccurate: false,
    },
    note: "„Ich bin es“ fehlt als richtige Antwort.",
  };
  expect(reviewProblems(unit, form)).toEqual([
    `${first!.id}:acceptedAnswersAccurate`,
  ]);
  await expect(approvedReviewDocuments(pack, unit, form)).rejects.toThrow(
    "not complete",
  );
  expect(contentReviewFindings(pack, unit, form).tasks).toEqual([
    {
      taskId: first!.id,
      prompt: first!.prompt,
      unconfirmed: ["acceptedAnswersAccurate"],
      note: "„Ich bin es“ fehlt als richtige Antwort.",
    },
  ]);
  expect(reviewProblems(unit, confirmed(pack, 0, "ChatGPT review"))).toEqual([
    "reviewer-not-human",
  ]);
});

// A German reviewer can compare the intended meaning without knowing
// Persian. Do not silently rewrite the question or its release evidence.
test("R39 the review packet explains the three Persian sources in English and retains the original tasks", async () => {
  const pack = packs.get("de")!,
    unit = pack.units.find((x) => x.id === "de.c.090")!;
  const original = JSON.stringify(unit),
    digest = unitDigest(unit);
  const packet = createContentReviewPacket(pack, unit);
  expect(packet.instructions.join(" ")).toContain("Prüfe");
  expect(packet.instructions.join(" ")).toContain(
    "There is a supermarket on my street.",
  );
  expect(packet.instructions.join(" ")).toContain(
    "There is a desk in my room.",
  );
  expect(packet.instructions.join(" ")).not.toMatch(/\p{Script=Arabic}/u);
  expect(JSON.stringify(packet.content)).toBe(original);
  expect(unitDigest(unit)).toBe(digest);
  expect(
    packet.reviewDrafts.every((d) => d.contentReview.decision === null),
  ).toBe(true);
  const { reviewerPrompt } =
    await import("../shared/learning-core/src/automaticity/content-review");
  const originalTasks = unit.tasks.filter((t) =>
    /\p{Script=Arabic}/u.test(t.prompt),
  );
  expect(originalTasks).toHaveLength(3);
  for (const task of originalTasks) {
    const view = reviewerPrompt(task);
    expect(view.englishMeaning).toBe(
      task.id.endsWith(".3.writing")
        ? "There is a desk in my room."
        : "There is a supermarket on my street.",
    );
    expect(view.instruction).toContain("persischen Satz");
    expect(view.instruction).not.toMatch(/\p{Script=Arabic}/u);
    // A changed source under an existing id must never receive the old meaning.
    const other = { ...task, prompt: task.prompt + "?" };
    expect(reviewerPrompt(other)).toEqual({ instruction: other.prompt });
  }
  const en = packs.get("en")!;
  expect(createContentReviewPacket(en, en.units[0]!).instructions[0]).toContain(
    "Retired task definitions",
  );
  for (const [language, curriculum] of packs) {
    for (const lesson of curriculum.units)
      for (const task of lesson.tasks) {
        const preview = reviewerPrompt(task);
        expect(preview.instruction).not.toMatch(/\p{Script=Arabic}/u);
        if (!originalTasks.includes(task))
          expect(preview).toEqual({ instruction: task.prompt });
      }
    expect(curriculum.language).toBe(language);
  }
});
