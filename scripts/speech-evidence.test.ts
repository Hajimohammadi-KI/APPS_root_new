import { expect, test } from "bun:test";
import type { CoachAttempt } from "../shared/learning-core/src/automaticity/coach-policy";
import * as rec from "../shared/language-home/coach-recorder";
import {
  transferDays,
  readMark,
  writeMark,
  clearMarks,
} from "../shared/language-home/coach-transfer-model";
const pattern = { decodedMs: 4000, onsetMs: 600, activeMs: 1400, gaps: 1 };
test("W04 measure sustained sound, separating clicks, leading/trailing and quiet gaps", () => {
  const signal = new Float32Array(4000 * 16);
  signal.fill(0.5, 1600, 1920);
  signal.fill(0.2, 600 * 16, 1600 * 16);
  signal.fill(-0.2, 2300 * 16, 2700 * 16);
  expect(rec.measureSound(signal, 16000)).toEqual(pattern);
  // Partial audio must not give a preview the history would later reject.
  expect(rec.measureSound(signal, 16000, 4501)).toBeNull();
  expect(rec.measureSound(signal, 16000, 3499)).toBeNull();
  expect(rec.measureSound(signal, 16000, 4500)).toEqual(pattern);
  expect(rec.measureSound(signal.fill(0), 16000)).toEqual({
    decodedMs: 4000,
    activeMs: 0,
    onsetMs: null,
    gaps: 0,
  });
  expect(rec.measureSound(signal.fill(NaN), 16000)).toBeNull();
  expect(rec.measureSound(signal, 0)).toBeNull();
});
for (const lang of ["de", "en"] as const) {
  test(
    lang +
      " W04 timing evidence must accompany an intact, declared, unaided transfer",
    () => {
      const entries = new Map<string, string>();
      const store = {
        getItem: (k: string) => entries.get(k) ?? null,
        setItem: (k: string, v: string) => entries.set(k, v),
        removeItem: (k: string) => entries.delete(k),
      };
      const events: CoachAttempt[] = [];
      const trial = (
        id: string,
        day: string,
        skip: boolean,
        mode: "speech" | "text",
        assisted: boolean,
        declared: boolean,
        measured = true,
      ) => {
        for (const step of ["first", "retry", "transfer"] as const) {
          if (skip && step === "retry") continue;
          const row: CoachAttempt = {
            id: id + step,
            day,
            taskId: lang + "-order-study",
            phase: "first",
            mode,
            outcome: "unrated",
            conversation: true,
            durationMs: 4000,
            latencyMs: null,
            assisted,
          };
          events.push(row);
          const sound = {
            ...pattern,
            activeMs: day === "2026-03-04" ? 1800 : 1400,
            raw: "private",
          };
          writeMark(store, lang, row.id, {
            step,
            comparison: "unrated",
            unscripted: declared,
            ...(measured ? { sound } : {}),
          });
        }
      };
      trial("first", "2026-03-01", false, "speech", false, true);
      trial("help", "2026-03-02", false, "speech", true, true);
      trial("text", "2026-03-02", false, "text", false, true);
      trial("undeclared", "2026-03-02", false, "speech", false, false);
      trial("missing", "2026-03-02", true, "speech", false, true);
      trial("legacy", "2026-03-03", false, "speech", false, true, false);
      trial("latest", "2026-03-04", false, "speech", false, true);
      const days = transferDays([...events, ...events], store, lang);
      expect(days.map((d) => d.measuredTransfers.length)).toEqual([1, 0, 0, 1]);
      expect(days[0]!.measuredTransfers[0]?.activeMs).toBe(1800);
      expect(days.at(-1)!.measuredTransfers[0]).toEqual(pattern);
      expect(
        readMark(store, lang, "undeclaredtransfer")?.sound,
      ).toBeUndefined();
      expect(readMark(store, lang, "firstretry")?.sound).toBeUndefined();
      expect([...entries.values()].join(" ")).not.toContain("private");
      clearMarks(store, lang, events);
      expect(entries.size).toBe(0);
    },
  );
}

test("W04 a string of short bursts cannot manufacture a continuous quiet gap", () => {
  const wav = new Float32Array(1020 * 16);
  wav.fill(0.3, 0, 200 * 16);
  wav.fill(0.3, 820 * 16);
  for (let i = 0; i < 5; i++)
    wav.fill(0.2, (220 + i * 120) * 16, (320 + i * 120) * 16);
  expect(rec.measureSound(wav, 16000)?.gaps).toBe(0);
  wav.fill(0, 200 * 16, 820 * 16);
  expect(rec.measureSound(wav, 16000)?.gaps).toBe(1);
  wav.fill(0.5, 500 * 16, 520 * 16);
  expect(rec.measureSound(wav, 16000)?.gaps).toBe(0);
});
test("W04 a reported gap requires enough active sound for two sustained runs", () => {
  const map = new Map<string, string>();
  const store = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
    removeItem: (k: string) => map.delete(k),
  };
  for (const lang of ["en", "de"] as const) {
    writeMark(store, lang, "test", {
      step: "transfer",
      comparison: "unrated",
      unscripted: true,
      sound: { decodedMs: 1000, activeMs: 120, gaps: 1, onsetMs: 0 },
    });
    expect(readMark(store, lang, "test")?.sound).toBeUndefined();
  }
});
