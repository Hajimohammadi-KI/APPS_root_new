import { expect, test } from "bun:test";
import {
  activePracticeTasks,
  type CurriculumPack,
} from "../shared/learning-core/src/automaticity/curriculum";
import { auditClosedTask } from "../shared/learning-core/src/automaticity/curriculum-audit";

test("the installed German curriculum has no multi-gap warnings", async () => {
  const pack = (await Bun.file(
    "Apps/Deutsch/Deutsch-Automaticity/apps/web/public/learning-core/curriculum-de.json",
  ).json()) as CurriculumPack;
  const issues = pack.units
    .flatMap(activePracticeTasks)
    .flatMap(auditClosedTask)
    .filter((issue) => issue.code === "multiple-gaps");
  expect(issues).toEqual([]);
});
