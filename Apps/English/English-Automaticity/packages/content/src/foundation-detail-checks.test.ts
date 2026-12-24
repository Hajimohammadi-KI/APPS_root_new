import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { integratedSkillsLevels } from "./integrated-skills";
import {
  getIntegratedDetailChecks,
  checkIntegratedDetail,
  supplementalDetailChecks,
} from "./integrated-detail-checks";
import { foundationDetailChecks } from "./foundation-detail-checks";

const lower = integratedSkillsLevels.filter((row) =>
  ["A1", "A2", "B1"].includes(row.cefr),
);
for (const level of lower)
  for (const unit of level.units) {
    test(`${unit.id}: two independent grounded checks cover each receptive skill`, () => {
      for (const skill of ["reading", "listening"] as const) {
        const checks = getIntegratedDetailChecks(unit.id, skill);
        expect(checks).toHaveLength(2);
        expect(new Set(checks.map((row) => row.question)).size).toBe(2);
        for (const check of checks) {
          expect(check.options).toHaveLength(3);
          expect(new Set(check.options.map((row) => row.id)).size).toBe(3);
          expect(new Set(check.options.map((row) => row.label)).size).toBe(3);
          expect(
            check.options.filter((row) => row.id === check.correctId),
          ).toHaveLength(1);
          expect(check.explanation.length).toBeGreaterThan(15);
          for (const option of check.options)
            expect(checkIntegratedDetail(check, option.id)).toBe(
              option.id === check.correctId ? "correct" : "try_again",
            );
          expect(checkIntegratedDetail(check, "unknown")).toBe("unanswered");
        }
      }
    });
  }

test("all36 source passages/revisions and all48 original supplemental first checks are unchanged", () => {
  const hash = (data: unknown) =>
    createHash("sha256").update(JSON.stringify(data)).digest("hex");
  const texts = lower.flatMap((level) =>
    level.units.map((unit) => ({
      id: unit.id,
      revision: unit.contentRevision ?? null,
      reading: unit.readingText,
      listening: unit.listeningText,
    })),
  );
  expect(hash(texts)).toBe(
    "db857b4ea7bf40f2de4f9414140ea64fc6526342654e4824f9d50b7b48ec4ca4",
  );
  const first = lower.flatMap((level) =>
    level.units
      .slice(4)
      .map((unit) => [unit.id, supplementalDetailChecks[unit.id]]),
  );
  expect(hash(first)).toBe(
    "b34a1ef60c8ee7281c61eb8a9844a58451619b369080159fc7a876dc36ac2fb5",
  );
  for (const level of lower)
    for (const unit of level.units.slice(4))
      for (const skill of ["reading", "listening"] as const) {
        expect(getIntegratedDetailChecks(unit.id, skill)[0]).toEqual(
          supplementalDetailChecks[unit.id]![skill],
        );
      }
});

test("exactly96 new questions cite words present in their own unchanged passage", () => {
  expect(Object.keys(foundationDetailChecks)).toHaveLength(36);
  let count = 0;
  for (const level of lower)
    for (const [index, unit] of level.units.entries()) {
      const added = foundationDetailChecks[unit.id]!;
      for (const skill of ["reading", "listening"] as const) {
        expect(added[skill]).toHaveLength(index < 4 ? 2 : 1);
        for (const check of added[skill]) {
          expect(check.evidence.length).toBeGreaterThan(8);
          expect(
            unit[skill === "reading" ? "readingText" : "listeningText"],
          ).toContain(check.evidence);
          count++;
        }
      }
    }
  expect(count).toBe(96);
  expect(
    getIntegratedDetailChecks("unknown-foundation-unit", "reading"),
  ).toEqual([]);
});
