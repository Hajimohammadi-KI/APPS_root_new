import { test, expect } from "bun:test";
import { createCoach } from "./daily-coach";
import { currentQuestion, coachReport } from "./coach-diary";
import { coachBank } from "./coach-bank";
import { placementBank } from "./placement-bank";
import { keysRemovedByRestore } from "./backup";
import * as core from "./index";

for (const language of ["en", "de"] as const) {
  // The old A1 modal route started with an algorithm and name extraction.
  test(
    language +
      " the A1 ability check opens with everyday can/können, including transfer",
    () => {
      const starter = placementBank[language][1]!;
      const tasks = coachBank.filter(
        (t) => t.language === language && t.skill === starter.skill,
      );
      expect(tasks.length).toBeGreaterThanOrEqual(2);
      for (const task of tasks) {
        expect(task.prompt).not.toMatch(/algorithm|ner\b|daten auswerten/i);
        expect(task.answer).toMatch(language === "en" ? /\bcan\b/ : /\bkann\b/);
      }
    },
  );
  // A correct transfer used to send the next unseen task back to elementary word order.
  test(
    language +
      " placement keeps new prompts in band without displacing due or repair work",
    () => {
      const tasks = coachBank.filter((t) => t.language === language);
      const seed = language + "-idiom-study";
      const day = "2026-12-22";
      const history: core.CoachAttempt[] = [seed, language + "-idiom-work"].map(
        (taskId, i) => ({
          taskId,
          day,
          id: "sample-" + i,
          mode: "text",
          assisted: false,
          phase: i ? "transfer" : "first",
          outcome: "match",
          latencyMs: null,
          durationMs: null,
        }),
      );
      const ranked = core.prioritizePlacementBand(tasks, seed, history);
      const next = core.selectCoachTask(ranked, history, day);
      expect(next.task.title).toMatch(/^C[12]/);
      expect(next.task.skill).not.toBe("idiom");
      expect(core.prioritizePlacementBand(tasks, undefined, history)).toBe(
        tasks,
      );
      expect(core.prioritizePlacementBand(tasks, "article", history)).toBe(
        tasks,
      );
      const miss: core.CoachAttempt = {
        ...history[0]!,
        taskId: language + "-order-study",
        id: "gap",
        outcome: "error",
      };
      for (const attempts of [
        [...history, miss],
        [{ ...miss, day: "2026-12-21" }, ...history],
      ]) {
        const expected = core.selectCoachTask(tasks, attempts, day);
        expect(["repair", "due"]).toContain(expected.reason);
        expect(
          core.selectCoachTask(
            core.prioritizePlacementBand(tasks, seed, attempts),
            attempts,
            day,
          ),
        ).toEqual(expected);
      }
    },
  );
  // A broad skill label used to send conditional inversion and C2 users to elementary word order.
  test(
    language +
      " every placement topic has a concrete production target and an independent optional probe",
    () => {
      for (const item of placementBank[language]) {
        const target = coachBank.find((t) => t.id === item.taskId);
        expect(target?.language, item.topic).toBe(language);
        expect(target?.skill, item.topic).toBe(item.skill);
        expect(
          coachBank.some(
            (t) =>
              t.language === language &&
              t.skill === item.skill &&
              t.domain !== target!.domain,
          ),
        ).toBe(true);
        expect(item.probe.prompt).not.toContain(item.probe.example);
        expect(item.probe.example).not.toBe(target!.answer);
        expect(item.probe.example.length).toBeGreaterThan(10);
      }
      // Both successful test forms should start at an advanced production task without granting credit.
      for (const variant of [0, 1] as const) {
        const answers = variant ? [0, 1, 2, 2] : [1, 2, 0, 1];
        const store = {
          getItem: () =>
            JSON.stringify({
              version: 1,
              language,
              completed: { variant, answers },
            }),
        };
        const id = core.initialPlacementSkill(store, language);
        expect(id).toBe(
          language + (variant ? "-embedding-study" : "-idiom-study"),
        );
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
          id,
        );
        expect(currentQuestion(seed, day, coachBank).task.id).toBe(id);
        expect(coachReport(seed, day, coachBank).independent).toBe(0);
        // Exercise the diary wiring as well as the ordering helper. A successful
        // new-context answer should lead to another advanced skill, not A1.
        let state = seed;
        const skills: string[] = [];
        for (let i = 0; i < 4; i++) {
          const { task } = currentQuestion(state, day, coachBank);
          expect(task.title).toMatch(/^C[12]/);
          skills.push(task.skill);
          state = core.train(state, day, coachBank, task.id, {
            mode: "text",
            text: task.answer,
            latencyMs: null,
          });
        }
        expect(new Set(skills).size).toBe(2);
      }
    },
  );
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
        result.focus.taskId,
      );
      const complete = {
        ...empty,
        completed: { variant: 1 as const, answers: [0, 1, 2, 2] },
      };
      core.savePlacement(store, retry, complete);
      // The completed retake replaces only the recommendation, never the active coach state.
      expect(core.initialPlacementSkill(store, language)).toBe(
        language + "-embedding-study",
      );
      expect(core.readPlacement(store, language).pending).toBeUndefined();
    },
  );
}
