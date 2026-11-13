import { expect, test } from "bun:test";
import {
  checkIntegratedDetail,
  supplementalDetailChecks,
} from "./integrated-detail-checks";
import { integratedSkillsLevels } from "./integrated-skills";

test("every revised unit offers a bounded detail check for each receptive skill", () => {
  const units = integratedSkillsLevels.flatMap((level) => level.units.slice(4));
  expect(units).toHaveLength(48);
  for (const unit of units) {
    const checks = supplementalDetailChecks[unit.id];
    expect(checks?.listening).toBeDefined();
    expect(checks?.reading).toBeDefined();
    if (!checks) continue;
    for (const check of [checks.listening, checks.reading]) {
      expect(check.options).toHaveLength(3);
      expect(
        check.options.filter((option) => option.id === check.correctId),
      ).toHaveLength(1);
      for (const option of check.options) {
        expect(checkIntegratedDetail(check, option.id)).toBe(
          option.id === check.correctId ? "correct" : "try_again",
        );
      }
      expect(checkIntegratedDetail(check, "invented")).toBe("unanswered");
    }
  }
});

test("the first supplemental unit of every level has separate checkable listening and reading details", () => {
  const ids = [
    "a1-family",
    "a2-home-change",
    "b1-travel-choice",
    "b2-health-policy",
    "c1-policy-brief",
    "c2-expert-debate",
  ];
  for (const id of ids) {
    const item = supplementalDetailChecks[id];
    expect(item).toBeDefined();
    if (!item) continue;
    for (const check of [item.listening, item.reading]) {
      expect(check.question.trim().length).toBeGreaterThan(10);
      expect(check.explanation.trim().length).toBeGreaterThan(10);
      expect(check.options).toHaveLength(3);
      expect(new Set(check.options.map((option) => option.id)).size).toBe(3);
      expect(
        check.options.filter((option) => option.id === check.correctId),
      ).toHaveLength(1);
      for (const option of check.options) {
        expect(checkIntegratedDetail(check, option.id)).toBe(
          option.id === check.correctId ? "correct" : "try_again",
        );
      }
      expect(checkIntegratedDetail(check, "invented")).toBe("unanswered");
    }
  }
});
