import { expect, test } from "bun:test";
import { ownsStorageKey } from "./storage";
import { keysRemovedByRestore } from "./backup";
import * as coach from "./daily-coach";
import {
  type CoachState,
  chooseCoachDay,
  coachKey,
  loadCoach,
  saveCoach,
  createCoach,
  coachDay,
  setCoachStep,
  addRecall,
  appendCoachDraft,
  rateRecall,
  recordSnapshot,
  nextSnapshotDay,
  type CoachPreferences,
  weeklyTarget,
  coachBlocks,
  addDays,
} from "./daily-coach";
const day = "2026-12-20";
const prefs: CoachPreferences = {
  goal: "Speak for two minutes at the station",
  deadline: "2027-01-30",
  time: "18:30",
  available: 200,
  minutes: 60,
  starter: true,
};
const start = () => createCoach("en", day, prefs);
const finish = (s: ReturnType<typeof start>, d: string) =>
  coachDay(s, d).blocks.reduce(
    (state, _, index) => setCoachStep(state, d, index, true),
    s,
  );
function memory() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, v: string) => {
      values.set(key, v);
    },
    values,
  };
}
test("W04 optional coach does not change choices, grades, typed responses or another language", () => {
  const store = memory();
  store.setItem("automaticity:v2:en:choice", "private");
  store.setItem("automaticity:v2:en:session", "draft");
  expect(loadCoach(store, "en")).toBeNull();
  expect(store.values.size).toBe(2);
  const first = start();
  saveCoach(store, null, first);
  expect(loadCoach(store, "en")).toEqual(first);
  expect(loadCoach(store, "de")).toBeNull();
  const changed = setCoachStep(first, day, 0, true);
  saveCoach(store, first, changed);
  expect(() =>
    saveCoach(store, first, { ...first, prefs: { ...prefs, minutes: 90 } }),
  ).toThrow();
  expect(loadCoach(store, "en")).toEqual(changed);
  expect(store.values.size).toBe(3);
  expect(store.getItem("automaticity:v2:en:choice")).toBe("private");
  expect(store.getItem("automaticity:v2:en:session")).toBe("draft");
});
test("W04 bad coach data fails closed and an older backup does not clear a choice it could not contain", () => {
  for (const lang of ["en", "de"] as const) {
    const store = memory();
    const key = coachKey(lang);
    store.setItem(key, "{");
    expect(() => loadCoach(store, lang)).toThrow();
    expect(() =>
      saveCoach(store, null, createCoach(lang, day, prefs)),
    ).toThrow();
    expect(store.getItem(key)).toBe("{");
    expect(ownsStorageKey(key, lang)).toBe(true);
    expect(keysRemovedByRestore([key], [])).toEqual([]);
    store.setItem(
      key,
      JSON.stringify({
        ...start(),
        language: lang,
        days: { "2026-02-31": { plan: "bad", done: [0] } },
      }),
    );
    expect(() => loadCoach(store, lang)).toThrow();
  }
});
test("seven completed days from any start date, no catch-up debt, no double credit", () => {
  let s = start();
  expect(weeklyTarget(200)).toBe(160);
  expect(coachDay(s, day).plan).toBe("start1");
  s = setCoachStep(s, day, 0, true);
  expect(setCoachStep(s, day, 0, true)).toEqual(s);
  expect(coachDay(setCoachStep(s, day, 0, false), day).done).toEqual([]);
  expect(coachDay(s, addDays(day, 2)).plan).toBe("start1");
  for (let i = 0; i < 7; i++) {
    const date = addDays(day, i + 2);
    expect<string>(coachDay(s, date).plan).toBe("start" + (i + 1));
    s = finish(s, date);
    expect(coachDay(s, date).complete).toBe(true);
  }
  expect(coachDay(s, addDays(day, 9)).plan).toBe("regular60");
  expect(s.prefs).toEqual(prefs);
});
test("presets total 10/30/45/60/90 minutes and recovery after a gap takes three short sessions", () => {
  for (const [key, blocks] of Object.entries(coachBlocks)) {
    const n = key.startsWith("start")
      ? 30
      : key.startsWith("return")
        ? 15
        : Number(key.replace(/^(regular|guided)/u, ""));
    expect(blocks.reduce((sum, [, minutes]) => sum + minutes, 0)).toBe(n);
  }
  let s = finish(start(), day);
  expect(coachDay(s, addDays(day, 4)).plan).toBe("start2");
  for (let i = 0; i < 3; i++) {
    const date = addDays(day, 12 + i);
    expect<string>(coachDay(s, date).plan).toBe("return" + (i + 1));
    s = finish(s, date);
  }
  expect(coachDay(s, addDays(day, 15)).plan).toBe("start2");
  expect(coachDay(s, addDays(day, 48)).reassess).toBe(true);
  expect(s.prefs.minutes).toBe(60);
});
test("practice intervals are calendar days across month and daylight saving changes", () => {
  expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
  expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  let s = addRecall(start(), day, "make an appointment", "book a time");
  expect(() => rateRecall(s, day, 0, "easy")).toThrow();
  for (const interval of [1, 3, 7, 14, 30]) {
    expect(s.cards[0]?.due).toBe(addDays(day, interval));
    s = rateRecall(s, addDays(day, interval), 0, "easy");
  }
  expect(s.cards[0]?.due).toBeNull();
  const hard = rateRecall(
    addRecall(start(), day, "yesterday", "gestern"),
    addDays(day, 1),
    0,
    "again",
  );
  expect(hard.cards[0]?.due).toBe(addDays(day, 2));
});
test("self assessment and actual samples are kept apart from mastery and repeated every four weeks", () => {
  const first = recordSnapshot(start(), day, [0, 1, 1, 2], "My first attempt.");
  expect(nextSnapshotDay(first)).toBe("2027-01-17");
  expect(() => recordSnapshot(first, day, [2, 2, 2, 2], "another")).toThrow();
  const second = recordSnapshot(
    first,
    addDays(day, 28),
    [2, 2, 1, 2],
    "A comparable attempt.",
  );
  expect(second.snapshots[0]?.sample).toBe("My first attempt.");
  expect(second.snapshots.length).toBe(2);
  expect(second.days).toEqual({});
  expect(() => recordSnapshot(start(), day, [2, 4, 0, 1], "bad")).toThrow();
});
test("an explicitly chosen session remains fixed across a later settings change", () => {
  const first = setCoachStep(start(), day, 0, true);
  const edited = {
    ...first,
    prefs: { ...first.prefs, starter: false, minutes: 90 as const },
  };
  expect(coachDay(edited, day).plan).toBe("start1");
  expect(coachDay(edited, addDays(day, 1)).plan).toBe("regular90");
  expect(() => setCoachStep(edited, day, 10, true)).toThrow();
});
test("W04 private writing retains revisions, original spacing, an older coach and unchecked activities", () => {
  const before = start(),
    store = memory();
  saveCoach(store, null, before);
  const first = appendCoachDraft(
    before,
    day,
    "My first draft.\n  Another sentence.",
  );
  saveCoach(store, before, first);
  const second = appendCoachDraft(first, day, "A second version.");
  saveCoach(store, first, second);
  const after = loadCoach(store, "en")!;
  expect(after.drafts).toEqual([
    { day, text: "My first draft.\n  Another sentence." },
    { day, text: "A second version." },
  ]);
  expect(before.drafts).toBeUndefined();
  expect(coachDay(after, day).done).toEqual([]);
  expect(loadCoach(store, "de")).toBeNull();
  expect(() => appendCoachDraft(after, "2026-12-19", "too early")).toThrow();
  expect(() => appendCoachDraft(after, day, "  ")).toThrow();
  expect(() => appendCoachDraft(after, day, "a".repeat(4001))).toThrow();
  expect(() =>
    saveCoach(store, after, {
      ...after,
      drafts: [{ day: "2026-11-31", text: "invalid date" }],
    }),
  ).toThrow();
  expect(() =>
    saveCoach(store, first, appendCoachDraft(first, day, "stale tab")),
  ).toThrow();
  expect(loadCoach(store, "en")).toEqual(second);
});

const guided = () =>
  createCoach("en", day, {
    ...prefs,
    minutes: 45,
    starter: false,
  });

test("W04 old seven-step days keep their original durations and checks after the new 45-minute plan", () => {
  const store = memory();
  const current: CoachState = {
    ...guided(),
    days: { [day]: { plan: "regular45", done: [1, 6] } },
  };
  saveCoach(store, null, current);
  const restored = loadCoach(store, "en")!;
  expect(restored).toEqual(current);
  expect(coachDay(restored, day).blocks.map(([, n]) => n)).toEqual([
    5, 8, 10, 5, 8, 4, 5,
  ]);
  expect(coachDay(restored, day).weekMinutes).toBe(13);
  expect(coachDay(restored, addDays(day, 1)).plan).toBe("guided45");
});
test("W04 five stages cover recall, grammar, spontaneous speech, feedback and reporting in 45 minutes", () => {
  const current = guided();
  expect(coachDay(current, day).blocks).toEqual([
    ["retrieve", 5],
    ["automate", 10],
    ["spontaneous", 15],
    ["revisePattern", 10],
    ["dailyReport", 5],
  ]);
  expect(coachDay(chooseCoachDay(current, day, true), day).plan).toBe(
    "regular10",
  );
  expect(coachDay(current, day).weekMinutes).toBe(0);
});

function attempted(s: CoachState, d = day): CoachState {
  const training = s.training ?? {
    timer: false,
    minutes: { [d]: 9 },
    attempts: [],
  };
  return {
    ...s,
    training: {
      ...training,
      attempts: [
        ...training.attempts,
        {
          id: String(training.attempts.length + 1),
          day: d,
          mode: "speech",
          taskId: "en-order-study",
          phase: "first",
          assisted: false,
          outcome: "unrated",
          durationMs: 4056,
          latencyMs: null,
        },
      ],
    },
  };
}

test("W04 a guided day is explicit, reversible via the short plan and independent of future preferences", () => {
  for (const initial of [
    start(),
    createCoach("en", day, { ...prefs, starter: false }),
  ]) {
    const explicit = coach.useGuidedDay(initial, day);
    expect(initial.days).toEqual({});
    expect(explicit.prefs).toEqual(initial.prefs);
    expect(coachDay(explicit, day).plan).toBe("guided45");
    const shortened = chooseCoachDay(explicit, day, true);
    expect(coachDay(shortened, day).plan).toBe("regular10");
    expect(chooseCoachDay(shortened, day, false)).toEqual(explicit);
    const tomorrow = addDays(day, 1);
    expect(coachDay(explicit, tomorrow).plan).toBe(
      coachDay(initial, tomorrow).plan,
    );
    expect(coachDay(explicit, addDays(day, 10)).plan).toBe("return1");
    expect(
      coachDay(
        chooseCoachDay(chooseCoachDay(initial, day, true), day, false),
        day,
      ).plan,
    ).toBe(coachDay(initial, day).plan);
  }
});

test("W04 measured time is resumable, capped per stage and never completes a stage or overrides manual minutes", () => {
  const initial = guided(),
    store = memory();
  expect(coach.sessionProgress(initial, day)).toMatchObject({
    index: 0,
    tracked: false,
    seconds: [0, 0, 0, 0, 0],
    total: 0,
    stageStart: 0,
    weeklySeconds: 0,
  });
  for (const delta of [0, -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])
    expect(() => coach.trackCoachTime(initial, day, 0, delta)).toThrow();
  expect(() => coach.trackCoachTime(initial, day, 1, 1)).toThrow();
  expect(() => coach.trackCoachTime(start(), day, 0, 1)).toThrow();
  const first = coach.trackCoachTime(initial, day, 0, 57);
  saveCoach(store, null, first);
  const resumed = coach.trackCoachTime(loadCoach(store, "en")!, day, 0, 600);
  expect(coach.sessionProgress(resumed, day)).toMatchObject({
    index: 0,
    total: 300,
    weeklySeconds: 300,
    tracked: true,
  });
  expect(coachDay(resumed, day).done).toEqual([]);
  expect(resumed.training).toBeUndefined();
  expect(initial.days).toEqual({});
  expect(coach.sessionProgress(first, day).total).toBe(57);
  expect(() => coach.finishCoachStage(resumed, day, 0)).toThrow();
  const next = coach.finishCoachStage(attempted(resumed), day, 0);
  expect(next.training?.minutes[day]).toBe(9);
  expect(() => coach.trackCoachTime(next, day, 0, 1)).toThrow();
  const tomorrow = addDays(day, 1);
  expect(() => coach.finishCoachStage(next, tomorrow, 0)).toThrow();
  const later = coach.trackCoachTime(next, tomorrow, 0, 61);
  expect(coach.sessionProgress(later, tomorrow)).toMatchObject({
    index: 0,
    stageStart: 0,
    total: 61,
    weeklySeconds: 361,
  });
  expect(coach.sessionProgress(later, day).weeklySeconds).toBe(300);
  expect(coach.sessionProgress(later, addDays(day, 7)).weeklySeconds).toBe(61);
});

test("W04 each guided stage needs fresh activity, including in an untimed short session, without invented successes", () => {
  for (const short of [true, false]) {
    const store = memory();
    let s = short ? chooseCoachDay(guided(), day, true) : guided();
    saveCoach(store, null, s);
    const blocks = coachDay(s, day).blocks;
    for (let i = 0; i < blocks.length; i++) {
      const before = s;
      if (blocks[i]![0] !== "dailyReport") {
        expect(() => coach.finishCoachStage(s, day, i)).toThrow();
        s = attempted(s);
      }
      const attempts = s.training?.attempts;
      const next = coach.finishCoachStage(s, day, i);
      expect(next.training?.attempts).toEqual(attempts);
      expect(() => setCoachStep(next, day, i, false)).toThrow();
      expect(() => coach.finishCoachStage(next, day, i)).toThrow();
      saveCoach(store, before, next);
      s = loadCoach(store, "en")!;
      expect(coach.sessionProgress(s, day)).toMatchObject({
        index: i + 1,
        stageStart: attempts!.length,
        tracked: true,
        total: 0,
      });
    }
    expect(coachDay(s, day).complete).toBe(true);
    expect(coach.sessionProgress(s, day).weeklySeconds).toBe(0);
    expect(() => coach.trackCoachTime(s, day, blocks.length, 15)).toThrow();
  }
});

test("W04 plan changes cannot hide hints, answers, elapsed time or legacy short-plan choices", () => {
  const previous = setCoachStep(
    chooseCoachDay(guided(), day, true),
    day,
    2,
    true,
  );
  expect(coach.sessionProgress(previous, day)).toMatchObject({
    index: 0,
    tracked: false,
  });
  expect(setCoachStep(previous, day, 0, true).days[day]?.done).toEqual([0, 2]);
  expect(() => coach.trackCoachTime(previous, day, 0, 5)).toThrow();
  const helped = attempted(guided());
  helped.training!.attempts = [];
  helped.training!.help = { day, taskId: "en-order-study" };
  for (const state of [
    previous,
    helped,
    attempted(guided()),
    coach.trackCoachTime(guided(), day, 0, 4),
  ]) {
    expect(coach.canChooseCoachDay(state, day)).toBe(false);
    expect(() => coach.useGuidedDay(state, day)).toThrow();
    expect(() => chooseCoachDay(state, day, true)).toThrow();
  }
});

test("W04 reject damaged timers, out-of-order stage records and invalid attempt boundaries without corrupting existing data", () => {
  const store = memory(),
    first = coach.finishCoachStage(attempted(guided()), day, 0);
  saveCoach(store, null, first);
  for (const fields of [
    { elapsed: [0] },
    { elapsed: [0, 0, 5, 0, 0] },
    { elapsed: [0, -1, 0, 0, 0] },
    { elapsed: [301, 0, 0, 0, 0] },
    { elapsed: [0, 1.5, 0, 0, 0] },
    { boundaries: [] },
    { boundaries: [0] },
    { boundaries: [2] },
    { done: [0, 1], boundaries: [1, 1] },
    { done: [1] },
    { plan: "regular30" },
  ]) {
    const next = {
      ...first,
      days: { [day]: { ...first.days[day], ...fields } },
    } as CoachState;
    expect(() => saveCoach(store, first, next)).toThrow();
    expect(loadCoach(store, "en")).toEqual(first);
  }
});
test("W04 refuses malformed adaptive evidence even when the previous preference is valid", () => {
  const store = memory();
  const initial = start();
  saveCoach(store, null, initial);
  for (const broken of [
    { attempts: "bad" },
    { attempts: [{ mode: "speech", outcome: "match" }] },
    { attempts: [], timer: "yes" },
  ]) {
    expect(() =>
      saveCoach(store, initial, {
        ...initial,
        training: broken,
      } as unknown as CoachState),
    ).toThrow();
    expect(loadCoach(store, "en")).toEqual(initial);
  }
});
test("W04 open conversation is ungraded and never measures response latency", () => {
  const store = memory();
  const initial = attempted(guided());
  const event = {
    ...initial.training!.attempts[0]!,
    mode: "text" as const,
    durationMs: null,
    conversation: true as const,
  };
  initial.training!.attempts = [event];
  saveCoach(store, null, initial);
  for (const fields of [
    { conversation: false },
    { outcome: "match" },
    { latencyMs: 1 },
  ]) {
    const changed = {
      ...initial,
      training: { ...initial.training, attempts: [{ ...event, ...fields }] },
    } as CoachState;
    expect(() => saveCoach(store, initial, changed)).toThrow();
    expect(loadCoach(store, "en")).toEqual(initial);
  }
});

test("W04 pin the selected duration at timer start before the first elapsed second", () => {
  const s = coach.beginCoachStage(guided(), day, 0);
  expect(coach.canChooseCoachDay(s, day)).toBe(false);
  expect(coach.sessionProgress(s, day).total).toBe(0);
  expect(coachDay({ ...s, prefs: { ...s.prefs, minutes: 30 } }, day).plan).toBe(
    "guided45",
  );
});

test("W04 counts visible timed activities separately and keeps older unclassified timer data honest", () => {
  const base = createCoach("en", day, {
    ...prefs,
    minutes: 45,
    starter: false,
  });
  const old = coach.trackCoachTime(base, day, 0, 10);
  expect(coach.coachEffort(old, day)).toEqual({
    seconds: [0, 0, 0],
    unclassified: 10,
    measured: 0,
  });
  const timed = coach.trackCoachTime(old, day, 0, 10, [7, 2, 1]);
  expect(coach.coachEffort(timed, day)).toEqual({
    seconds: [7, 2, 1],
    unclassified: 10,
    measured: 10,
  });
  expect(
    coach.coachEffort(
      coach.trackCoachTime(timed, day, 0, 281, [281, 0, 0]),
      day,
    ),
  ).toEqual({ seconds: [287, 2, 1], unclassified: 10, measured: 290 });
  expect(() => coach.trackCoachTime(old, day, 0, 1, [3, 0, 0])).toThrow();
  expect(() => coach.trackCoachTime(old, day, 0, 1, [-1, 1, 1])).toThrow();
  const store = memory();
  saveCoach(store, null, timed);
  expect(loadCoach(store, "en")).toEqual(timed);
  const forged = structuredClone(timed);
  forged.days[day]!.effort![0] = [23, 0, 0];
  expect(() => saveCoach(store, timed, forged)).toThrow();
});
