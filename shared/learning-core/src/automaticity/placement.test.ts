import { test, expect } from "bun:test";
import { createCoach } from "./daily-coach";
import { currentQuestion, coachReport } from "./coach-diary";
import { coachBank } from "./coach-bank";
import { keysRemovedByRestore } from "./backup";
import * as core from "./index";

for (const language of ["en", "de"] as const) {
  test(
    language +
      " quick placement respects all routes and has at most five questions",
    () => {
      expect(typeof core.placementStep).toBe("function");
      let shortest = 6,
        longest = 0;
      for (const variant of [0, 1] as const) {
        const walk = (answers: (number | null)[], seen: string[]) => {
          const step = core.placementStep(language, { variant, answers });
          if (!step) {
            shortest = Math.min(shortest, answers.length);
            longest = Math.max(longest, answers.length);
            return;
          }
          expect(answers.length).toBeLessThan(5);
          expect(seen).not.toContain(step.prompt);
          expect(new Set(step.options).size).toBe(3);
          expect(step.options[step.correct]).toBeTruthy();
          expect(
            coachBank.some(
              (t) => t.language === language && t.skill === step.skill,
            ),
          ).toBe(true);
          for (const pick of [step.correct, (step.correct + 1) % 3, null])
            walk([...answers, pick], [...seen, step.prompt]);
        };
        walk([], []);
      }
      expect(shortest).toBe(3);
      expect(longest).toBe(5);
    },
  );
  test(
    language +
      " answers adapt difficulty and unresolved items never become wrong answers or mastery",
    () => {
      const take = (kind: "hit" | "miss" | "unknown") => {
        const round = { variant: 0 as const, answers: [] as (number | null)[] };
        const levels: string[] = [];
        while (true) {
          const q = core.placementStep(language, round);
          if (!q) break;
          levels.push(q.level);
          round.answers.push(
            kind === "hit"
              ? q.correct
              : kind === "miss"
                ? (q.correct + 1) % 3
                : null,
          );
        }
        return { levels, result: core.placementResult(language, round)! };
      };
      const high = take("hit");
      expect(high.levels).toEqual(["B1", "B2", "C1", "C2"]);
      expect(high.result.band).toBe("C1–C2");
      expect(high.result.errors).toHaveLength(0);
      const low = take("miss");
      expect(low.levels).toEqual(["B1", "A2", "A1"]);
      expect(low.result.correct).toBe(0);
      expect(low.result.errors).toHaveLength(3);
      expect(low.result.focus.level).toBe("A1");
      const uncertain = take("unknown");
      expect(uncertain.result.errors).toHaveLength(0);
      expect(uncertain.result.graded).toBe(0);
      expect(uncertain.result.band).toBeNull();
      const day = "2026-12-22";
      const seed = createCoach(
        language,
        day,
        {
          deadline: "2027-10-12",
          goal: "Test",
          time: "12:00",
          available: 250,
          starter: false,
          minutes: 45,
        },
        low.result.focus.skill,
      );
      expect(currentQuestion(seed, day, coachBank).task.skill).toBe(
        low.result.focus.skill,
      );
      expect(coachReport(seed, day, coachBank).independent).toBe(0);
    },
  );
  test(
    language +
      " a partial placement survives pauses and stale saves cannot overwrite a choice",
    () => {
      const key = core.placementKey(language);
      const data = new Map([["automaticity:v2:" + language + ":level", "B2"]]);
      const store = {
        getItem: (k: string) => data.get(k) ?? null,
        setItem: (k: string, v: string) => data.set(k, v),
      };
      const original = core.readPlacement(store, language);
      const next = {
        ...original,
        pending: { variant: 0 as const, answers: [0] },
      };
      core.savePlacement(store, original, next);
      expect(core.readPlacement(store, language)).toEqual(next);
      expect(() =>
        core.savePlacement(store, original, { ...original, later: true }),
      ).toThrow();
      expect(data.size).toBe(2);
      expect(data.get("automaticity:v2:" + language + ":level")).toBe("B2");
      expect(keysRemovedByRestore([key], [])).toEqual([]);
      for (const row of [
        { completed: next.pending },
        { rawText: "unexpected" },
        { pending: { ...next.pending, rawText: "unexpected" } },
        { pending: { variant: 0, answers: [3] } },
        { pending: { variant: 0, answers: [null, null, null, null] } },
        { language: language === "de" ? "en" : "de" },
      ]) {
        const raw = JSON.stringify({ ...original, ...row });
        data.set(key, raw);
        expect(() => core.readPlacement(store, language)).toThrow();
        expect(data.get(key)).toBe(raw);
      }
    },
  );
  test(
    language +
      " retakes preserve the previous result until a new one is complete",
    () => {
      let bytes: string | null = null;
      const store = {
        getItem: () => bytes,
        setItem: (_: string, value: string) => {
          bytes = value;
        },
      };
      const empty = core.readPlacement(store, language);
      const first = {
        ...empty,
        completed: { variant: 0 as const, answers: [0, 1, 0] },
      };
      core.savePlacement(store, empty, first);
      const result = core.placementResult(language, first.completed)!;
      expect(result.focus.level).toBe("A1");
      const link = new URL(
        core.placementLink(result.focus),
        "https://example.test",
      );
      expect(link.pathname).toBe("/practice");
      expect(link.searchParams.get("topic")).toBe(result.focus.topic);
      expect(link.searchParams.get("level")).toBe(result.focus.level);
      const retry = {
        ...first,
        pending: { variant: 1 as const, answers: [0] },
      };
      core.savePlacement(store, first, retry);
      expect(core.initialPlacementSkill(store, language)).toBe(
        result.focus.skill,
      );
      const complete = {
        ...empty,
        completed: { variant: 1 as const, answers: [0, 1, 2, 2] },
      };
      core.savePlacement(store, retry, complete);
      expect(core.initialPlacementSkill(store, language)).toBeUndefined();
      expect(core.readPlacement(store, language).pending).toBeUndefined();
    },
  );
}
