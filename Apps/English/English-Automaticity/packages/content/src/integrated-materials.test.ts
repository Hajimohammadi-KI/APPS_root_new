import { describe, expect, test } from "bun:test";
import {
  buildAutomaticitySteps,
  integratedSkillsLevels,
  INTEGRATED_SKILLS,
} from "./integrated-skills";

describe("authored supplemental listening and reading material", () => {
  test("each supplemental lesson has a distinct passage with actual information", () => {
    const passages: string[] = [];
    for (const level of integratedSkillsLevels) {
      expect(level.units).toHaveLength(12);
      for (const unit of level.units.slice(4)) {
        expect(unit.model).not.toMatch(
          /i would first make the purpose clear/iu,
        );
        expect(unit.model.trim().split(/\s+/u).length).toBeGreaterThanOrEqual(
          20,
        );
        for (const passage of [unit.listeningText, unit.readingText]) {
          expect(passage).not.toMatch(
            /you are listening to someone in|this short text concerns|notice the purpose|identify the evidence/iu,
          );
          expect(passage.trim().split(/\s+/u).length).toBeGreaterThanOrEqual(
            20,
          );
          expect(
            (passage.match(/[.!?](?:\s|$)/gu) ?? []).length,
          ).toBeGreaterThanOrEqual(2);
          passages.push(passage);
        }
        expect(unit.listeningText).not.toBe(unit.readingText);
      }
    }
    expect(passages).toHaveLength(96);
    expect(new Set(passages).size).toBe(96);
  });

  test("family and expert-debate lessons contain details learners can actually infer", () => {
    const a1 = integratedSkillsLevels
      .find((level) => level.cefr === "A1")
      ?.units.find((unit) => unit.id === "a1-family");
    const c2 = integratedSkillsLevels
      .find((level) => level.cefr === "C2")
      ?.units.find((unit) => unit.id === "c2-expert-debate");
    expect(a1?.listeningText).toMatch(/sister/iu);
    expect(a1?.listeningText).toMatch(/saturday/iu);
    expect(a1?.readingText).toMatch(/community centre/iu);
    expect(c2?.listeningText).toMatch(/stopping conditions/iu);
    expect(c2?.listeningText).toMatch(/permanent commitment/iu);
    expect(c2?.readingText).toMatch(/independent comparison/iu);
  });

  test("new material gets new evidence identities without changing the selected unit id", () => {
    for (const level of integratedSkillsLevels) {
      const original = level.units[0]!;
      const updated = level.units[4]!;
      expect(
        buildAutomaticitySteps(level.cefr, original, "listening")[0]?.id,
      ).toBe(
        `${original.id}:listening:understand${original.contentRevision ? `:${original.contentRevision}` : ""}`,
      );
      for (const skill of INTEGRATED_SKILLS) {
        const step = buildAutomaticitySteps(level.cefr, updated, skill)[0]!;
        expect(step.id).not.toBe(`${updated.id}:${skill}:understand`);
        expect(step.id).toContain(updated.id);
      }
    }
  });
});
