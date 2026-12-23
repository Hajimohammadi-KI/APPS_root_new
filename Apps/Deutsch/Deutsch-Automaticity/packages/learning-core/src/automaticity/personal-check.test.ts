import { test, expect } from "bun:test";
import {
  createCoach,
  chooseCoachDay,
  coachKey,
  loadCoach,
  saveCoach,
  finishCoachStage,
  type CoachState,
} from "./daily-coach";
import { practiceDay } from "./daily-plan";
import { currentQuestion, train } from "./coach-diary";
import { coachBank } from "./coach-bank";
import {
  personalPrompt,
  personalEvidence,
  answerPersonal,
  personalProgress,
  personalPreference,
  postponePersonal,
  resumePersonal,
} from "./personal-check";
const start = Date.parse("2026-03-26T11:00:00Z");
const dayOf = (at: number) => practiceDay(new Date(at).toISOString());
const today = dayOf(start),
  end = start + 40 * 60000,
  day = 86400000;
function enabled(language: "en" | "de") {
  return personalPreference(
    createCoach(language, today, {
      goal: "Interview",
      minutes: 45,
      deadline: "2027-01-01",
      available: 315,
      time: "11:00",
      starter: false,
    }),
    true,
  );
}
const ask = (s: CoachState, t: number) => personalPrompt(s, dayOf(t), t);

for (const language of ["en", "de"] as const) {
  test(
    language +
      " W32 measures only comparable pairs and keeps later returns separate",
    () => {
      const state = enabled(language);
      const cycles = state.personal!.cycles;
      const at = (
        offset: number,
        result: "match" | "other" | "skip" | "assisted",
      ) => ({
        at: start + offset * day,
        result,
      });
      cycles[today] = {
        skill: "order",
        pre: [at(0, "match"), at(0, "other")],
        endedAt: start,
        post: [at(0, "match"), at(0, "match")],
        day7: [at(7, "match"), at(8, "other")],
        day30: [at(30, "other"), at(30, "other")],
      };
      cycles[dayOf(start + day)] = {
        skill: "modal",
        pre: [at(1, "match"), at(1, "match")],
        endedAt: start + day,
        post: [at(1, "skip"), at(1, "assisted")],
        day7: [at(8, "match"), at(8, "other")],
        day30: [at(31, "match")],
      };
      cycles[dayOf(start + 2 * day)] = {
        skill: "order",
        pre: [at(2, "assisted"), at(2, "match")],
        endedAt: start + 2 * day,
        post: [at(2, "match"), at(2, "match")],
        day30: [at(32, "match"), at(32, "match")],
      };
      const before = JSON.stringify(state);
      const { counts } = personalEvidence(state, start + 33 * day);
      expect(counts).toMatchObject({
        sessions: 3,
        independentBaselines: 2,
        matches: 13,
        independent: 18,
        unverified: 5,
        skipped: 1,
        assisted: 2,
        incomplete: 2,
      });
      // Day 7 and day 30 come from different sessions. They must use their own baselines.
      expect(counts.post).toEqual({
        pairs: 1,
        baseline: 1,
        matches: 2,
        attemptsPerStage: 2,
        latePairs: 0,
      });
      expect(counts.day7).toEqual({
        pairs: 1,
        baseline: 2,
        matches: 1,
        attemptsPerStage: 2,
        latePairs: 1,
      });
      expect(counts.day30).toEqual({
        pairs: 1,
        baseline: 1,
        matches: 0,
        attemptsPerStage: 2,
        latePairs: 0,
      });
      expect(JSON.stringify(counts)).not.toMatch(
        /order|modal|2026|Interview|response|prompt|answer/i,
      );
      expect(JSON.stringify(state)).toBe(before);
    },
  );
  test(
    language +
      " W32 excludes unrelated, future and skipped answers from comparison totals",
    () => {
      const base = practice(
        submit(submit(enabled(language), start), start + 1),
      );
      const paused = submit(submit(base, end, "skip"), end + 1, "assisted");
      const evidence = personalEvidence(paused, end + 2).counts;
      expect(evidence.independent).toBe(2);
      expect(evidence.incomplete).toBe(0);
      expect(evidence.day7.attemptsPerStage).toBe(0);
      expect(evidence.day30.pairs).toBe(0);
      expect(evidence.post.pairs).toBe(0);
      expect(personalEvidence(paused, end + 7 * day).counts.incomplete).toBe(1);
      expect(
        personalEvidence(enabled(language), start).counts.independent,
      ).toBe(0);
    },
  );
}
function submit(
  s: CoachState,
  t: number,
  kind: "match" | "other" | "skip" | "assisted" = "match",
) {
  const next = ask(s, t)!;
  return answerPersonal(
    s,
    dayOf(t),
    t,
    next.key,
    kind === "skip"
      ? null
      : kind === "other"
        ? "A private unverified answer"
        : next.item.answers[0]!,
    kind === "assisted",
  );
}
function practice(s: CoachState) {
  let state = s;
  // Simulate ordinary learning. Coach checks must never advance a training stage themselves.
  for (let i = 0; i < 4; i++) {
    const task = currentQuestion(state, today, coachBank).task;
    const input = { mode: "text" as const, text: task.answer, latencyMs: null };
    state = train(state, today, coachBank, task.id, input);
    state = finishCoachStage(state, today, i, end);
  }
  return state;
}
for (const lang of ["en", "de"] as const) {
  test(
    lang +
      " W32 uses separate prompts, an observed training end, real elapsed delays and private automatic records",
    () => {
      let s = enabled(lang);
      const testFrames = new Set<string>();
      const check = (when: number, phase: string) => {
        const next = ask(s, when)!;
        expect(next.phase).toBe(phase);
        expect(testFrames.has(next.item.frame)).toBeFalse();
        testFrames.add(next.item.frame);
        s = submit(s, when);
      };
      const first = ask(s, start)!;
      expect(first.skill).toBe(currentQuestion(s, today, coachBank).task.skill);
      check(start, "pre");
      expect(() =>
        answerPersonal(s, today, start, first.key, "duplicate", false),
      ).toThrow();
      // A reload between the two independent questions preserves the cursor.
      const map = new Map<string, string>();
      const store = {
        getItem: (key: string) => map.get(key) ?? null,
        setItem: (key: string, v: string) => {
          map.set(key, v);
        },
      };
      saveCoach(store, null, s);
      s = loadCoach(store, lang)!;
      check(start + 1, "pre");
      expect(s.training?.attempts.length ?? 0).toBe(0);
      expect(ask(s, start + 2)).toBeNull();
      s = practice(s);
      expect(s.personal?.cycles[today]?.endedAt).toBe(end);
      check(end, "post");
      check(end + 1, "post");
      expect(personalProgress(s, today, end + 2).nextAt).toBe(end + 7 * day);
      expect(ask(s, end + 7 * day - 1)?.phase).not.toBe("day7");
      check(end + 7 * day, "day7");
      check(end + 7 * day + 1, "day7");
      expect(ask(s, end + 30 * day - 1)?.phase).not.toBe("day30");
      check(end + 30 * day, "day30");
      check(end + 30 * day + 1, "day30");
      expect(testFrames.size).toBe(8);
      expect(personalProgress(s, today, end + 31 * day).nextAt).toBeNull();
      expect(s.training?.attempts.length).toBe(4);
      expect(s.snapshots).toHaveLength(0);
      expect(JSON.stringify(s.personal)).not.toContain(first.item.frame);
    },
  );
  test(
    lang +
      " W32 ambiguous, pasted, omitted and invalid responses never become independent correct answers",
    () => {
      let s = enabled(lang);
      const task = ask(s, start)!;
      for (const v of [
        "",
        "   ",
        "?",
        task.item.answers[0] + "!",
        "other " + task.item.answers[0],
      ]) {
        if (v.trim() === "")
          expect(() =>
            answerPersonal(s, today, start, task.key, v, false),
          ).toThrow();
        else
          expect(
            answerPersonal(s, today, start, task.key, v, false).personal
              ?.cycles[today]?.pre[0]?.result,
          ).toBe("other");
      }
      s = submit(s, start, "other");
      s = submit(s, start + 1, "assisted");
      expect(JSON.stringify(s)).not.toContain("private unverified");
      s = practice(s);
      s = submit(s, end, "skip");
      s = submit(s, end + 1);
      const info = personalProgress(s, today, end + 2);
      expect(info.pre).toMatchObject({ matches: 0, assisted: 1, other: 1 });
      expect(info.post).toMatchObject({ matches: 1, skipped: 1, change: null });
      const restored = () =>
        loadCoach({ getItem: () => JSON.stringify(s) }, lang);
      expect(restored()).toEqual(s);
      const c = s.personal!.cycles[today]!;
      c.day7 = [{ at: end + 7 * day - 1, result: "match" }];
      expect(restored).toThrow();
      delete c.day7;
      Object.assign(c.pre[0]!, { privateText: "x" });
      expect(restored).toThrow();
    },
  );
  test(
    lang +
      " W32 overdue checks survive a break and cannot turn a missed week into a successful test",
    () => {
      let s = enabled(lang);
      expect(ask(chooseCoachDay(s, today, true), start)).toBeNull();
      expect(ask(personalPreference(s, false), start)).toBeNull();
      s = practice(submit(submit(s, start), start + 1));
      const week = end + 8 * day;
      expect(ask(s, week)?.phase).toBe("day7");
      const paused = postponePersonal(s, dayOf(week));
      expect(ask(paused, week)).toBeNull();
      expect(ask(resumePersonal(paused), week)?.phase).toBe("day7");
      expect(ask(paused, week + day)?.phase).toBe("day7");
      const late = end + 33 * day;
      expect(ask(s, late)?.phase).toBe("day30");
      s = submit(s, late);
      s = submit(s, late + 1);
      expect(s.personal!.cycles[today]!.day7).toBeUndefined();
      expect(personalProgress(s, today, late + 1).day7.missed).toBeTrue();
      expect(personalProgress(s, today, late + 1).day30.change).toBe(0);
      expect(ask(s, late + 2)).toBeNull();
    },
  );
}

// A copied prefix cannot fabricate a delayed observation from another decade.
test("reject unrelated training timestamps and contradictory choices", () => {
  const original = enabled("de");
  const log = original.personal!;
  const load = () =>
    loadCoach({ getItem: () => JSON.stringify(original) }, "de");
  log.cycles[today] = {
    skill: "order",
    pre: [
      { at: 0, result: "match" },
      { at: 1, result: "match" },
    ],
    endedAt: 2,
  };
  expect(load).toThrow();
  delete log.cycles[today];
  log.enabled = false;
  log.deferred = today;
  expect(load).toThrow();
});
// Returning after an absence should never trigger a backlog of consecutive quizzes.
test("only one delayed pair on a comeback day, next pending pair tomorrow", () => {
  const original = enabled("en"),
    cycles = original.personal!.cycles;
  for (let i = 0; i < 3; i++) {
    const at = start + i * day;
    cycles[dayOf(at)] = {
      skill: "order",
      pre: [
        { at, result: "match" },
        { at, result: "match" },
      ],
      endedAt: at + 10,
    };
  }
  const late = end + 37 * day;
  const received = submit(submit(original, late), late + 1);
  expect(ask(received, late + 2)).toBeNull();
  expect(ask(received, late + day)?.origin).toBe(dayOf(start + day));
});

// The clock may reach an older follow-up during a newly issued baseline.
test("keep a valid pre in progress across a due boundary, without inventing post dates", () => {
  const s = enabled("en"),
    prior = start - 7 * day;
  s.started = dayOf(prior);
  s.personal!.cycles[s.started] = {
    skill: "modal",
    pre: [
      { at: prior - 1, result: "match" },
      { at: prior - 1, result: "match" },
    ],
    endedAt: prior,
  };
  const pre = ask(s, start - 1)!;
  expect(pre.phase).toBe("pre");
  expect(ask(s, start)?.phase).toBe("day7");
  expect(personalPrompt(s, today, start, pre.key)?.key).toBe(pre.key);
  const one = answerPersonal(s, today, start, pre.key, "test", false);
  const two = submit(one, start + 1);
  expect(ask(two, start + 2)?.phase).toBe("day7");
  expect(personalProgress(two, today, start + day).post.missed).toBeFalse();
});

for (const lang of ["en", "de"] as const) {
  test(
    lang + " W32 reports actual elapsed days for late and split follow-ups",
    () => {
      const base = practice(submit(submit(enabled(lang), start), start + 1));
      const week = submit(base, end + 12 * day);
      const range = submit(week, end + 13 * day);
      const full = submit(submit(range, end + 39 * day), end + 39 * day + 1);
      const measured = personalProgress(full, today, end + 40 * day);
      expect(measured.day7.elapsedDays).toEqual({ first: 12, last: 13 });
      expect(measured.day30.elapsedDays).toEqual({ first: 39, last: 39 });
      expect(measured.pre.elapsedDays).toBeNull();
      expect(
        personalProgress(week, today, end + 13 * day).day30.elapsedDays,
      ).toBeNull();
    },
  );
}

for (const lang of ["en", "de"] as const) {
  test(
    lang +
      " W32 restored future responses are not observations on this device yet",
    () => {
      const base = practice(submit(submit(enabled(lang), start), start + 1));
      const post = submit(submit(base, end + 1), end + 2);
      const week = submit(submit(post, end + 7 * day), end + 7 * day + 1);
      const future = submit(submit(week, end + 30 * day), end + 30 * day + 1);
      const before = JSON.stringify(future);
      const view = personalEvidence(future, end + 10);
      expect(view.counts.independent).toBe(4);
      expect(view.counts.day7.pairs).toBe(0);
      expect(view.counts.day30.pairs).toBe(0);
      expect(view.reports[0]?.day30.recordedAt).toBeNull();
      expect(personalEvidence(future, end + 7 * day).counts.independent).toBe(
        5,
      );
      expect(personalEvidence(future, end + 31 * day).counts.day30.pairs).toBe(
        1,
      );
      expect(personalEvidence(future, start - 1).counts.sessions).toBe(0);
      expect(JSON.stringify(future)).toBe(before);
    },
  );
}
