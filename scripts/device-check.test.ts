import { readFileSync } from "node:fs";
import { InvalidCheck } from "../shared/language-home/device-check-model";
import { test, expect } from "bun:test";
import {
  readCheck,
  storeCheck,
  deviceKey,
  observationIds,
  clearCheck,
} from "../shared/language-home/device-check-model";
const now = Date.parse("2026-12-23T12:00:00Z");
function storage() {
  const rows = new Map<string, string>();
  return {
    getItem: (k: string) => rows.get(k) ?? null,
    setItem: (k: string, v: string) => {
      rows.set(k, v);
    },
    removeItem: (k: string) => {
      rows.delete(k);
    },
  };
}
for (const lang of ["en", "de"] as const) {
  const key = deviceKey(lang, "ipad");
  test(
    lang +
      " R10/R36: resume yesterday's explicit observations without assuming a successful return",
    () => {
      const db = storage();
      expect(readCheck(db, key, now)).toBeNull();
      const saved = storeCheck(
        db,
        key,
        null,
        { peer: "Mac", answers: { start: "problem", send: "observed" } },
        now,
      );
      expect(readCheck(db, key, now + 86400000)).toEqual(saved);
      expect(saved.answers.tomorrow).toBeUndefined();
      expect(readCheck(db, deviceKey(lang, "iphone"), now)).toBeNull();
      expect(
        readCheck(db, deviceKey(lang === "de" ? "en" : "de", "ipad"), now),
      ).toBeNull();
      expect(readCheck(db, key, now + 7 * 86400000)).toBeNull();
      expect(db.getItem(key)).toBeNull();
    },
  );
  test(
    lang + " R14: a stale tab cannot replace or remove newer observations",
    () => {
      const db = storage();
      const first = storeCheck(
        db,
        key,
        null,
        { peer: "", answers: { focus: "problem" } },
        now,
      );
      const next = storeCheck(
        db,
        key,
        first,
        { peer: "", answers: { focus: "observed" } },
        now + 1000,
      );
      expect(() =>
        storeCheck(db, key, first, { peer: "", answers: {} }, now + 2000),
      ).toThrow();
      expect(() => clearCheck(db, key, first)).toThrow();
      expect(readCheck(db, key, now + 3000)).toEqual(next);
      clearCheck(db, key, next);
      expect(readCheck(db, key, now + 3000)).toBeNull();
    },
  );
  test(
    lang + " R36: reject personal, corrupt, implicit and unpaired test results",
    () => {
      const db = storage();
      expect(observationIds).toHaveLength(9);
      for (const invalid of [
        { peer: "secret", answers: {} },
        { peer: "", answers: { send: "observed" } },
        { peer: "Mac", answers: { draft: "private" } },
        { peer: "", answers: { launch: true } },
        { peer: "", answers: [], email: "private" },
      ]) {
        expect(() =>
          storeCheck(db, key, null, invalid as never, now),
        ).toThrow();
        expect(db.getItem(key)).toBeNull();
      }
      db.setItem(key, "invalid");
      expect(() => readCheck(db, key, now)).toThrow();
      expect(db.getItem(key)).toBe("invalid");
    },
  );
}

test("R04: focus returns to a persistent summary after deleting local observations", () => {
  expect(
    readFileSync("shared/language-home/device-check.tsx", "utf8"),
  ).toContain("summary.current?.focus()");
});
test("R36: an explicit reset only removes the same damaged report", () => {
  const db = storage(),
    key = deviceKey("de", "mac");
  db.setItem(key, "damaged");
  let error;
  try {
    readCheck(db, key, now);
  } catch (e) {
    error = e;
  }
  expect(error).toBeInstanceOf(InvalidCheck);
  if (!(error instanceof InvalidCheck)) throw Error();
  db.setItem(key, "different");
  expect(() => error.clear()).toThrow();
  expect(db.getItem(key)).toBe("different");
  db.setItem(key, "damaged");
  error.clear();
  expect(db.getItem(key)).toBeNull();
});
