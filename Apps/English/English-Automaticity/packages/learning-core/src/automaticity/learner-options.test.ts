import { test, expect } from "bun:test";
import {
  AIDS,
  parseOptions,
  saveOptions,
  loadOptions,
  optionsKey,
  optionsFor,
  updateActivity,
} from "./learner-options";
import { keysRemovedByRestore } from "./backup";
import { ownsStorageKey } from "./storage";

test("every combination of reading, voice, time and other aids is reversible", () => {
  expect(new Set(AIDS).size).toBe(15);
  for (let mask = 0; mask < 2 ** AIDS.length; mask++) {
    const aids = AIDS.filter((_, i) => Boolean(mask & (1 << i)));
    const o = optionsFor([...aids, ...aids], 10);
    if (
      o.aids.join() !== aids.join() ||
      parseOptions(JSON.stringify(o))?.aids.join() !== aids.join()
    )
      throw new Error("mixture " + mask);
  }
});
test("preferences are language-specific and never replace settings, drafts or unrecognized choices", () => {
  const db = new Map([
    ["grammar-automaticity:v27", "existing"],
    ["automaticity:v2:en:session", "draft"],
  ]);
  const store = {
    getItem: (k: string) => db.get(k) ?? null,
    setItem: (k: string, v: string) => {
      db.set(k, v);
    },
  };
  const a = optionsFor(["reading", "voice", "breaks"], 5);
  expect(loadOptions("en", store).aids).toEqual([]);
  expect(db.size).toBe(2);
  expect(saveOptions("en", a, store)).toBe(true);
  expect(loadOptions("en", store)).toEqual(a);
  expect(loadOptions("de", store).aids).toEqual([]);
  const key = optionsKey("en");
  expect(ownsStorageKey(key, "en")).toBe(true);
  expect(ownsStorageKey(key, "de")).toBe(false);
  expect(keysRemovedByRestore([key], ["automaticity:v2:en:session"])).toEqual(
    [],
  );
  // A stale dialog opened before a second tab saved its own selection.
  expect(saveOptions("en", optionsFor([], 5), store, null)).toBe(false);
  expect(loadOptions("en", store)).toEqual(a);
  expect(saveOptions("en", optionsFor([], 5), store, JSON.stringify(a))).toBe(
    true,
  );
  expect(db.get("grammar-automaticity:v27")).toBe("existing");
  expect(db.get("automaticity:v2:en:session")).toBe("draft");
  for (const bad of [
    "{",
    JSON.stringify({ ...a, minutes: 6 }),
    JSON.stringify({ ...a, version: 2 }),
    JSON.stringify({ ...a, aids: ["invalid"] }),
  ]) {
    db.set(key, bad);
    expect(parseOptions(bad)).toBeNull();
    expect(saveOptions("en", a, store)).toBe(false);
    expect(db.get(key)).toBe(bad);
  }
  const quota = {
    getItem: () => null,
    setItem: () => {
      throw Error("no space");
    },
  };
  expect(saveOptions("de", a, quota)).toBe(false);
});
test("a break is a suggestion, the active time excludes background and user pauses", () => {
  let c = { last: 0, elapsed: 0, active: true };
  c = updateActivity(c, 60000, false);
  expect(c.elapsed).toBe(60000);
  c = updateActivity(c, 600000, true);
  expect(c.elapsed).toBe(60000);
  c = updateActivity(c, 720000, true);
  expect(c.elapsed).toBe(180000);
});
