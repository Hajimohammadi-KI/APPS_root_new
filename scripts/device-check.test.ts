import { readFileSync } from "node:fs";
import { InvalidCheck } from "../shared/language-home/device-check-model";
import { test, expect } from "bun:test";
import {
  readCheck,
  storeCheck,
  deviceKey,
  observationIds,
  canRecordReturn,
  checkReport,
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
      // Reopening offline differs from sending an offline draft. Keyboard,
      // zoom and screen reader observations must also be distinguishable.
      expect(observationIds).toHaveLength(new Set(observationIds).size);
      for (const id of [
        "offlineLaunch",
        "keyboard",
        "reader",
        "zoom",
        "offline",
        "tomorrow",
        "focus",
      ])
        expect(observationIds).toContain(id);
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

// Exercise the stored and exported boundaries separately. Hiding a select
// alone must not enable an early return through an old tab or forged value.
for (const language of ["en", "de"] as const) {
  test(
    language +
      " R36 only a previously recorded start can support return on a later day",
    () => {
      const db = storage(),
        key = deviceKey(language, "ipad");
      const time = new Date(2026, 11, 26, 10).getTime(),
        later = new Date(2026, 11, 27, 9).getTime();
      const started = { peer: "", answers: { start: "observed" as const } };
      const returned = {
        peer: "",
        answers: { start: "observed" as const, tomorrow: "observed" as const },
      };
      expect(canRecordReturn(null, time)).toBeFalse();
      expect(() => storeCheck(db, key, null, returned, time)).toThrow();
      const first = storeCheck(db, key, null, started, time);
      expect(canRecordReturn(first, time + 60000)).toBeFalse();
      expect(() =>
        storeCheck(db, key, first, returned, time + 60000),
      ).toThrow();
      expect(() =>
        checkReport(language, "ipad", true, first, returned, time + 60000),
      ).toThrow();
      expect(readCheck(db, key, time + 60000)).toEqual(first);
      expect(canRecordReturn(first, later)).toBeTrue();
      // Saving an unrelated observation on day two must not restart day one.
      const second = storeCheck(
        db,
        key,
        first,
        { peer: "", answers: { ...started.answers, keyboard: "problem" } },
        later,
      );
      expect(canRecordReturn(second, later)).toBeTrue();
      const saved = storeCheck(db, key, second, returned, later + 1000);
      const report = checkReport(
        language,
        "ipad",
        true,
        saved,
        returned,
        later + 2000,
      );
      expect(report.returnTiming).toBe("next-day");
      expect(
        report.observations.find((row) => row.id === "tomorrow")?.result,
      ).toBe("observed");
      expect(
        report.observations.find((row) => row.id === "offlineLaunch")?.result,
      ).toBe("not-tested");
      expect(canRecordReturn(first, time - 86400000)).toBeFalse();
      expect(JSON.stringify(report)).not.toContain(String(first.savedAt));
    },
  );
  test(
    language +
      " R10/R36 prevent impossible upgrade and return claims before export",
    () => {
      // Stale or imported records can bypass the form controls. A report
      // may describe the past, but cannot certify its own start date.
      const db = storage(),
        key = deviceKey(language, "iphone");
      const upgrade = { peer: "", answers: { upgrade: "observed" as const } };
      expect(() => storeCheck(db, key, null, upgrade, now)).toThrow();
      expect(db.getItem(key)).toBeNull();
      const windows = deviceKey(language, "windows");
      expect(storeCheck(db, windows, null, upgrade, now).answers.upgrade).toBe(
        "observed",
      );
      const first = storeCheck(
        db,
        key,
        null,
        { peer: "", answers: { start: "observed" } },
        now,
      );
      for (const [returnTiming, savedAt] of [
        ["next-day", now],
        ["later", now + 86400000],
      ] as const) {
        const early = {
          ...first,
          savedAt,
          answers: { ...first.answers, tomorrow: "observed" },
          returnTiming,
        };
        db.setItem(key, JSON.stringify(early));
        expect(() => readCheck(db, key, savedAt)).toThrow(InvalidCheck);
        expect(db.getItem(key)).toBe(JSON.stringify(early));
      }
    },
  );
  test(
    language +
      " R10/R14/R36 preserve legacy reports without claiming timing or a device pair",
    () => {
      const db = storage(),
        key = deviceKey(language, "iphone");
      const legacy = {
        peer: "",
        answers: { start: "observed", tomorrow: "observed" },
        savedAt: now,
      } as const;
      db.setItem(key, JSON.stringify(legacy));
      const existing = readCheck(db, key, now + 86400000);
      expect(existing).toEqual(legacy);
      const report = checkReport(
        language,
        "iphone",
        false,
        existing,
        { peer: "", answers: legacy.answers },
        now + 86400000,
      );
      expect(report.returnTiming).toBe("unverified");
      expect(
        report.observations.find((row) => row.id === "tomorrow")?.result,
      ).toBe("observed");
      expect(() =>
        checkReport(
          language,
          "iphone",
          false,
          null,
          { peer: "", answers: { send: "problem" } },
          now,
        ),
      ).toThrow();
      // Broad focus observations must never auto-fill a screen reader pass.
      const access = checkReport(
        language,
        "iphone",
        false,
        null,
        { peer: "", answers: { focus: "observed", zoom: "problem" } },
        now,
      );
      expect(
        access.observations.find((row) => row.id === "reader")?.result,
      ).toBe("not-tested");
      expect(
        access.observations.find((row) => row.id === "keyboard")?.result,
      ).toBe("not-tested");
      expect(db.getItem(key)).toBe(JSON.stringify(legacy));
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
