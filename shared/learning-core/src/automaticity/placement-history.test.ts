import { expect, test } from "bun:test";
import {
  placementKey,
  placementStep,
  readPlacement,
  savePlacement,
  type PlacementRound,
} from "./placement";
import {
  parsePlacementAttempt,
  placementAttemptPrefix,
  readPlacementHistory,
  recoverPlacementCompletion,
  savePlacementWithHistory,
} from "./placement-history";
import { keysRemovedByRestore } from "./backup";
import { collectProgress, hashes, planChanges } from "../progress-state";
import type { Language } from "./contracts";
function memory(initial: [string, string][] = []) {
  const data = new Map(initial);
  return {
    data,
    get length() {
      return data.size;
    },
    key(i: number) {
      return [...data.keys()][i] ?? null;
    },
    getItem(k: string) {
      return data.get(k) ?? null;
    },
    setItem(k: string, v: string) {
      data.set(k, v);
    },
    removeItem(k: string) {
      data.delete(k);
    },
  };
}
function completed(
  language: Language,
  variant: 0 | 1,
  method: "extended-v1" | "extended-v2" = "extended-v1",
): PlacementRound {
  let round: PlacementRound = { variant, method, answers: [] };
  let item = placementStep(language, round);
  while (item) {
    round = { ...round, answers: [...round.answers, item.correct] };
    item = placementStep(language, round);
  }
  return round;
}
const at1 = "2026-12-29T14:00:00.000Z",
  at2 = "2027-01-29T14:00:00.000Z";
const id1 = "00000000-0000-4000-8000-000000000001",
  id2 = "00000000-0000-4000-8000-000000000002";
for (const lang of ["en", "de"] as const) {
  test(`${lang}: old undated result, retakes and exact repeated answers survive`, () => {
    const db = memory(),
      empty = readPlacement(db, lang),
      legacy = {
        ...empty,
        completed: { variant: 0 as const, answers: [0, 1, 0] },
      };
    savePlacement(db, empty, legacy);
    expect(
      readPlacementHistory(db, lang, legacy.completed).attempts[0]?.completedAt,
    ).toBeNull();
    const round = completed(lang, 1),
      pending = {
        ...legacy,
        pending: { ...round, answers: round.answers.slice(0, -1) },
      };
    savePlacementWithHistory(db, legacy, pending);
    expect(readPlacementHistory(db, lang).attempts).toHaveLength(1);
    const result = { ...empty, completed: round };
    savePlacementWithHistory(db, pending, result, { at: at1, id: id1 });
    expect(
      readPlacementHistory(db, lang).attempts[0]?.summary.estimatedLevel,
    ).toBe("C2");
    const retry = {
      ...result,
      pending: { ...round, answers: round.answers.slice(0, -1) },
    };
    savePlacementWithHistory(db, result, retry);
    savePlacementWithHistory(db, retry, result, { at: at2, id: id2 });
    const h = readPlacementHistory(db, lang).attempts;
    expect(h.map((a) => a.completedAt)).toEqual([at2, at1, null]);
    expect(h[0]?.summary.domains).toHaveLength(3);
    expect(h[0]?.round).toEqual(h[1]?.round);
    expect(readPlacement(db, lang).completed).toEqual(round);
    expect(() =>
      savePlacementWithHistory(db, retry, result, { at: at2, id: id2 }),
    ).toThrow("Placement changed");
    expect(readPlacementHistory(db, lang).attempts).toHaveLength(3);
  });
  test(`${lang}: archived rows validate, corrupted bytes preserved and backup cannot prune history`, () => {
    const db = memory(),
      prev = readPlacement(db, lang),
      next = { ...prev, completed: completed(lang, 0) };
    savePlacementWithHistory(db, prev, next, { at: at1, id: id1 });
    const key = placementAttemptPrefix(lang) + id1,
      raw = db.getItem(key)!;
    // A prior assessment may have used stricter thresholds than today.
    const frozen = JSON.parse(raw);
    frozen.summary.estimatedLevel = "B2";
    expect(
      parsePlacementAttempt(key, JSON.stringify(frozen), lang).summary
        .estimatedLevel,
    ).toBe("B2");
    expect(
      parsePlacementAttempt(key, raw, lang).summary.correct,
    ).toBeGreaterThan(0);
    for (const bad of [
      { ...JSON.parse(raw), language: lang === "en" ? "de" : "en" },
      { ...JSON.parse(raw), summary: { correct: 999 } },
      { ...JSON.parse(raw), completedAt: "fake" },
      { ...JSON.parse(raw), extra: "text" },
    ])
      expect(() =>
        parsePlacementAttempt(key, JSON.stringify(bad), lang),
      ).toThrow();
    const broken = placementAttemptPrefix(lang) + "damaged";
    db.setItem(broken, "broken");
    expect(readPlacementHistory(db, lang).invalid).toBe(1);
    expect(db.getItem(broken)).toBe("broken");
    expect(
      keysRemovedByRestore(
        [key, broken, placementKey(lang)],
        [placementKey(lang)],
      ),
    ).toEqual([]);
    expect(keysRemovedByRestore([key, broken], [key])).toEqual([]);
  });
  test(`${lang}: independent attempts merge without losing either result`, async () => {
    const left = memory(),
      right = memory(),
      empty = readPlacement(left, lang);
    savePlacementWithHistory(
      left,
      empty,
      { ...empty, completed: completed(lang, 0) },
      { at: at1, id: id1 },
    );
    savePlacementWithHistory(
      right,
      empty,
      { ...empty, completed: completed(lang, 1) },
      { at: at2, id: id2 },
    );
    const a = collectProgress(left, lang),
      b = collectProgress(right, lang);
    const plan = await planChanges(a, b, {}, lang, "remote");
    expect(plan.conflicts).toEqual([]);
    expect(plan.rows.has(placementAttemptPrefix(lang) + id1)).toBe(true);
    expect(plan.rows.has(placementAttemptPrefix(lang) + id2)).toBe(true);
    const base = await hashes(plan.rows);
    const missing = new Map(plan.rows);
    missing.delete(placementAttemptPrefix(lang) + id1);
    const merged = await planChanges(missing, plan.rows, base, lang);
    expect(merged.rows.has(placementAttemptPrefix(lang) + id1)).toBe(true);
    const tampered = new Map(a),
      key = placementAttemptPrefix(lang) + id1;
    tampered.set(
      key,
      JSON.stringify({ ...JSON.parse(a.get(key)!), completedAt: at2 }),
    );
    await expect(planChanges(a, tampered, {}, lang)).rejects.toThrow(
      "immutable_event",
    );
  });
  test(`${lang}: failed archive write preserves previous active result`, () => {
    const db = memory(),
      empty = readPlacement(db, lang),
      legacy = {
        ...empty,
        completed: { variant: 0 as const, answers: [0, 1, 0] },
      };
    savePlacement(db, empty, legacy);
    const refusing = {
      ...db,
      setItem(k: string, v: string) {
        if (k.startsWith(placementAttemptPrefix(lang))) throw Error("quota");
        db.setItem(k, v);
      },
    };
    expect(() =>
      savePlacementWithHistory(
        refusing,
        legacy,
        { ...empty, completed: completed(lang, 1) },
        { at: at1, id: id1 },
      ),
    ).toThrow("quota");
    expect(readPlacement(db, lang)).toEqual(legacy);
  });
}

// Archiv erfolgreich, aktiver Zustand scheitert: keine doppelte Historie.
for (const language of ["en", "de"] as const) {
  const receiptKey = `automaticity:v2:${language}:placement-finalization`;
  function prepare() {
    const db = memory(),
      empty = readPlacement(db, language);
    const round = completed(language, 0);
    const pending = {
      ...empty,
      pending: { ...round, answers: round.answers.slice(0, -1) },
    };
    const next = { ...empty, completed: round };
    savePlacement(db, empty, pending);
    return { db, pending, next };
  }
  test(
    language +
      ": final archive survives state failure, same retry recovers once",
    () => {
      const { db, pending, next } = prepare();
      const failing = {
        ...db,
        setItem(k: string, v: string) {
          if (k === placementKey(language)) throw Error("quota");
          db.setItem(k, v);
        },
      };
      expect(() => savePlacementWithHistory(failing, pending, next)).toThrow(
        "quota",
      );
      expect(readPlacement(db, language)).toEqual(pending);
      const history = readPlacementHistory(db, language).attempts;
      expect(history).toHaveLength(1);
      expect(db.getItem(receiptKey)).not.toBeNull();
      expect(() => recoverPlacementCompletion(failing, language)).toThrow(
        "quota",
      );
      expect(readPlacementHistory(db, language).attempts).toEqual(history);
      expect(savePlacementWithHistory(db, pending, next)).toEqual(next);
      expect(db.getItem(receiptKey)).toBeNull();
      expect(readPlacementHistory(db, language).attempts).toEqual(history);
      // Ein tatsaechlich neuer Versuch mit denselben Antworten bleibt eigenstaendig.
      const retake = { ...next, pending: pending.pending };
      savePlacementWithHistory(db, next, retake);
      savePlacementWithHistory(db, retake, next);
      expect(readPlacementHistory(db, language).attempts).toHaveLength(2);
    },
  );
  test(
    language + ": reopen recovers final answer without a new submission",
    () => {
      const { db, pending, next } = prepare();
      const failing = {
        ...db,
        setItem(k: string, v: string) {
          if (k === placementKey(language)) throw Error("quota");
          db.setItem(k, v);
        },
      };
      expect(() => savePlacementWithHistory(failing, pending, next)).toThrow(
        "quota",
      );
      const history = readPlacementHistory(db, language).attempts;
      const reopened = memory([...db.data]);
      expect(recoverPlacementCompletion(reopened, language)).toEqual(next);
      expect(readPlacement(reopened, language)).toEqual(next);
      expect(recoverPlacementCompletion(reopened, language)).toBeNull();
      expect(readPlacementHistory(reopened, language).attempts).toEqual(
        history,
      );
      expect(reopened.getItem(receiptKey)).toBeNull();
    },
  );
  test(
    language + ": failed archive write reuses receipt after reopening",
    () => {
      const { db, pending, next } = prepare();
      const refusing = {
        ...db,
        setItem(k: string, v: string) {
          if (k.startsWith(placementAttemptPrefix(language)))
            throw Error("quota");
          db.setItem(k, v);
        },
      };
      expect(() => savePlacementWithHistory(refusing, pending, next)).toThrow(
        "quota",
      );
      expect(readPlacementHistory(db, language).attempts).toHaveLength(0);
      const identity = JSON.parse(db.getItem(receiptKey)!);
      const reopened = memory([...db.data]);
      expect(recoverPlacementCompletion(reopened, language)).toBeNull();
      savePlacementWithHistory(reopened, pending, next);
      expect(readPlacementHistory(reopened, language).attempts[0]?.id).toBe(
        identity.id,
      );
      expect(reopened.getItem(receiptKey)).toBeNull();
      expect(readPlacementHistory(reopened, language).attempts).toHaveLength(1);
    },
  );
  test(
    language + ": corrupt receipt is quarantined without losing answers",
    () => {
      const { db, pending, next } = prepare();
      db.setItem(receiptKey, "broken");
      expect(recoverPlacementCompletion(db, language)).toBeNull();
      expect(db.getItem(receiptKey)).toBeNull();
      const copies = [...db.data].filter(([key]) =>
        key.startsWith(receiptKey + ":quarantine:"),
      );
      expect(copies.map(([, raw]) => raw)).toEqual(["broken"]);
      expect(readPlacement(db, language)).toEqual(pending);
      expect(savePlacementWithHistory(db, pending, next)).toEqual(next);
      expect(readPlacementHistory(db, language).attempts).toHaveLength(1);
      expect(db.getItem(copies[0]![0])).toBe("broken");
      expect(keysRemovedByRestore([copies[0]![0]], [])).toEqual([]);
    },
  );
  test(
    language + ": corrupt receipt and matching archive remain untouched",
    () => {
      const { db, pending, next } = prepare();
      const failing = {
        ...db,
        setItem(k: string, v: string) {
          if (k === placementKey(language)) throw Error("quota");
          db.setItem(k, v);
        },
      };
      expect(() => savePlacementWithHistory(failing, pending, next)).toThrow(
        "quota",
      );
      db.setItem(receiptKey, "broken");
      const before = [...db.data];
      expect(() => recoverPlacementCompletion(db, language)).toThrow(
        "Ambiguous",
      );
      expect([...db.data]).toEqual(before);
    },
  );
  test(
    language +
      ": failed quarantine write preserves original receipt and pending state",
    () => {
      const { db, pending } = prepare();
      db.setItem(receiptKey, "broken");
      const failing = {
        ...db,
        setItem(k: string, v: string) {
          if (k.startsWith(receiptKey + ":quarantine:")) throw Error("quota");
          db.setItem(k, v);
        },
      };
      expect(() => recoverPlacementCompletion(failing, language)).toThrow(
        "quota",
      );
      expect(db.getItem(receiptKey)).toBe("broken");
      expect(readPlacement(db, language)).toEqual(pending);
    },
  );
  test(
    language + ": interrupted quarantine cleanup reuses the saved copy",
    () => {
      const { db, pending, next } = prepare();
      db.setItem(receiptKey, "broken");
      const failing = {
        ...db,
        removeItem(k: string) {
          if (k === receiptKey) throw Error("interrupted");
          db.removeItem(k);
        },
      };
      expect(() => recoverPlacementCompletion(failing, language)).toThrow(
        "interrupted",
      );
      expect(db.getItem(receiptKey)).toBe("broken");
      const reopened = memory([...db.data]);
      expect(recoverPlacementCompletion(reopened, language)).toBeNull();
      expect(
        [...reopened.data].filter(([key]) =>
          key.startsWith(receiptKey + ":quarantine:"),
        ),
      ).toHaveLength(1);
      expect(savePlacementWithHistory(reopened, pending, next)).toEqual(next);
      expect(readPlacementHistory(reopened, language).attempts).toHaveLength(1);
    },
  );
  test(language + ": unreadable archive prevents automatic quarantine", () => {
    const { db } = prepare();
    db.setItem(receiptKey, "broken");
    db.setItem(placementAttemptPrefix(language) + id1, "broken history");
    const before = [...db.data];
    expect(() => recoverPlacementCompletion(db, language)).toThrow("Ambiguous");
    expect([...db.data]).toEqual(before);
  });
}

for (const lang of ["en", "de"] as const) {
  test(
    lang +
      ": old pending attempts resume; new attempts persist their own bank version",
    () => {
      const db = memory();
      const empty = readPlacement(db, lang);
      const old = completed(lang, 0);
      const pending = {
        ...empty,
        pending: { ...old, answers: old.answers.slice(0, -1) },
      };
      savePlacement(db, empty, pending);
      expect(readPlacement(db, lang)).toEqual(pending);
      expect(placementStep(lang, pending.pending)?.correct).toBe(
        old.answers.at(-1)!,
      );
      const oldState = { ...empty, completed: old };
      savePlacementWithHistory(db, pending, oldState, { at: at1, id: id1 });
      const oldKey = placementAttemptPrefix(lang) + id1;
      const originalBytes = db.getItem(oldKey);
      const revised = completed(lang, 0, "extended-v2");
      const revisedState = { ...empty, completed: revised };
      savePlacementWithHistory(db, oldState, revisedState, {
        at: at2,
        id: id2,
      });
      const attempts = readPlacementHistory(db, lang, revised).attempts;
      expect(attempts.map((row) => row.scoringVersion)).toEqual([
        "extended-v2-2026-12-30",
        "extended-v1-2026-12-29",
      ]);
      expect(attempts.map((row) => row.round.method)).toEqual([
        "extended-v2",
        "extended-v1",
      ]);
      expect(db.getItem(oldKey)).toBe(originalBytes);
      expect(readPlacement(db, lang)).toEqual(revisedState);
      const forged = {
        ...attempts[0]!,
        scoringVersion: "extended-v1-2026-12-29",
      };
      expect(() =>
        parsePlacementAttempt(
          placementAttemptPrefix(lang) + id2,
          JSON.stringify(forged),
          lang,
        ),
      ).toThrow("Invalid placement history revision");
    },
  );
}
