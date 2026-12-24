import { expect, test } from "bun:test";
import {
  integratedSkillsLevels,
  buildAutomaticitySteps,
} from "./integrated-skills";
import {
  getIntegratedDetailChecks,
  checkIntegratedDetail,
} from "./integrated-detail-checks";

// A content floor for extended practice, not a CEFR calibration claim.
test("every C2 path provides extended, distinct source material and more than a single detail question", () => {
  const level = integratedSkillsLevels.find((l) => l.cefr === "C2")!;
  for (const unit of level.units) {
    expect(unit.readingText.split(/\s+/u).length).toBeGreaterThanOrEqual(100);
    expect(unit.listeningText.split(/\s+/u).length).toBeGreaterThanOrEqual(90);
    expect(unit.readingText.split(/\n\n/u).length).toBeGreaterThanOrEqual(3);
    expect(unit.listeningText).not.toBe(unit.readingText);
    for (const skill of ["reading", "listening"] as const) {
      const checks = getIntegratedDetailChecks(unit.id, skill);
      expect(checks.length).toBeGreaterThanOrEqual(2);
      for (const check of checks) {
        expect(check.options).toHaveLength(3);
        expect(new Set(check.options.map((o) => o.label)).size).toBe(3);
        for (const o of check.options)
          expect(checkIntegratedDetail(check, o.id)).toBe(
            o.id === check.correctId ? "correct" : "try_again",
          );
      }
      expect(buildAutomaticitySteps("C2", unit, skill)[0]?.id).toContain(
        "content-20261113b",
      );
    }
  }
});
test("multi-source questions require distinguishing what is confirmed from what remains unresolved", () => {
  const checks = getIntegratedDetailChecks("c2-multisource", "reading");
  expect(checks.some((c) => /reason|cause|requester/u.test(c.question))).toBe(
    true,
  );
  expect(
    checks
      .flatMap((c) => c.options)
      .some((o) => /lunch can be served/u.test(o.label)),
  ).toBe(false);
});
