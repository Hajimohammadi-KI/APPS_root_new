import { expect, test } from "bun:test";
import {
  integratedSkillsLevels,
  buildAutomaticitySteps,
} from "./integrated-skills";
import {
  getIntegratedDetailChecks,
  checkIntegratedDetail,
} from "./integrated-detail-checks";
import { advancedReceptive } from "./advanced-receptive";
import { levelReceptive } from "./level-receptive";

for (const level of integratedSkillsLevels.filter(
  (row) => row.cefr === "B2" || row.cefr === "C1",
)) {
  for (const unit of level.units)
    test(`${unit.id}: extended distinct material and three grounded checks per skill`, () => {
      const words = (value: string) => value.trim().split(/\s+/u).length;
      expect(words(unit.readingText)).toBeGreaterThanOrEqual(
        level.cefr === "C1" ? 160 : 110,
      );
      expect(words(unit.listeningText)).toBeGreaterThanOrEqual(
        level.cefr === "C1" ? 120 : 90,
      );
      expect(unit.readingText).not.toBe(unit.listeningText);
      expect(unit.readingText.split(/\n\n/u).length).toBeGreaterThanOrEqual(2);
      expect(unit.contentRevision).toBe("content-20261113c");
      for (const skill of ["reading", "listening"] as const) {
        const checks = getIntegratedDetailChecks(unit.id, skill);
        expect(checks).toHaveLength(3);
        expect(new Set(checks.map((row) => row.question)).size).toBe(3);
        expect(new Set(checks.map((row) => row.correctId)).size).toBe(3);
        for (const check of checks) {
          expect(check.options).toHaveLength(3);
          expect(new Set(check.options.map((row) => row.label)).size).toBe(3);
          expect(check.explanation.length).toBeGreaterThan(20);
          for (const option of check.options)
            expect(checkIntegratedDetail(check, option.id)).toBe(
              option.id === check.correctId ? "correct" : "try_again",
            );
          expect(checkIntegratedDetail(check, "invented")).toBe("unanswered");
        }
        expect(
          buildAutomaticitySteps(level.cefr, unit, skill)[0]!.id,
        ).toContain("content-20261113c");
      }
    });
}

test("the C2 revision and historical authored source material remain separate", () => {
  const c2 = integratedSkillsLevels.find((row) => row.cefr === "C2")!;
  for (const unit of c2.units) {
    expect(unit.contentRevision).toBe("content-20261113b");
    expect(unit.readingText).toBe(advancedReceptive[unit.id]!.reading);
    expect(unit.listeningText).toBe(advancedReceptive[unit.id]!.listening);
    expect(getIntegratedDetailChecks(unit.id, "reading")).toHaveLength(2);
  }
});

test("all 144 authored B2/C1 questions cite their own passage and preserve unique materials", () => {
  expect(Object.keys(levelReceptive)).toHaveLength(24);
  const passages: string[] = [];
  let count = 0;
  for (const material of Object.values(levelReceptive)) {
    for (const skill of ["reading", "listening"] as const) {
      passages.push(material[skill]);
      for (const check of material.checks[skill]) {
        expect(check.evidence.length).toBeGreaterThan(8);
        expect(material[skill]).toContain(check.evidence);
        expect(
          check.options.filter((option) => option.id === check.correctId),
        ).toHaveLength(1);
        count++;
      }
    }
  }
  expect(count).toBe(144);
  expect(new Set(passages).size).toBe(48);
  for (const skill of ["reading", "listening"] as const) {
    expect(
      new Set(
        Object.values(levelReceptive).map(
          (material) => material.checks[skill][0]!.correctId,
        ),
      ).size,
    ).toBe(3);
  }
});
