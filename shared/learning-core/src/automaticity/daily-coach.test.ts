import { expect, test } from "bun:test";
import { ownsStorageKey } from "./storage";
import { keysRemovedByRestore } from "./backup";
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
    expect(coachDay(s, date).plan).toBe("start" + (i + 1));
    s = finish(s, date);
    expect(coachDay(s, date).complete).toBe(true);
  }
  expect(coachDay(s, addDays(day, 9)).plan).toBe("regular60");
  expect(s.prefs).toEqual(prefs);
});
test("presets total 10/30/60/90 minutes and recovery after a gap takes three short sessions", () => {
  for (const [key, blocks] of Object.entries(coachBlocks)) {
    const n = key.startsWith("start")
      ? 30
      : key.startsWith("return")
        ? 15
        : Number(key.replace("regular", ""));
    expect(blocks.reduce((sum, [, minutes]) => sum + minutes, 0)).toBe(n);
  }
  let s = finish(start(), day);
  expect(coachDay(s, addDays(day, 4)).plan).toBe("start2");
  for (let i = 0; i < 3; i++) {
    const date = addDays(day, 12 + i);
    expect(coachDay(s, date).plan).toBe("return" + (i + 1));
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

test("W04 independent-first session reserves 28/8/4 plus 5 minutes reporting and offers one short goal", () => {
  const current = createCoach("en", day, {
    ...prefs,
    minutes: 45,
    starter: false,
  });
  expect(coachDay(current, day).blocks.map(([, n]) => n)).toEqual([
    5, 8, 10, 5, 8, 4, 5,
  ]);
  expect(coachDay(chooseCoachDay(current, day, true), day).plan).toBe(
    "regular10",
  );
  expect(coachDay(current, day).weekMinutes).toBe(0);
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
