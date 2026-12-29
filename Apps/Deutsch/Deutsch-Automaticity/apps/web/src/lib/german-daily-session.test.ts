import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { germanDailySession as daily } from "./german-daily-session";

const source = readFileSync(
  new URL(
    "../../public/device-access/german-daily-session.js",
    import.meta.url,
  ),
  "utf8",
);
const store = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
};
const jan1 = new Date(2027, 0, 1, 23, 59);
const jan2 = new Date(2027, 0, 2, 0, 1);
const add = (activity: number) => (state: ReturnType<typeof daily.read>) => ({
  ...state,
  completedActivities: [...state.completedActivities, activity],
});

describe("German daily calendar session", () => {
  test("old day resets active progress but archives the intact snapshot only at a write", async () => {
    const storage = store();
    const previous = JSON.stringify({
      sessionDay: "2027-01-01",
      completedActivities: [1, 2],
      mistakes: [{ answer: "old" }],
      extra: "keep",
    });
    storage.setItem(daily.key, previous);
    expect(daily.read(storage, jan2).completedActivities).toEqual([]);
    expect(storage.getItem(daily.key)).toBe(previous);
    const next = await daily.update(storage, add(4), jan2);
    expect(next.completedActivities).toEqual([4]);
    expect(next.pastSessions).toEqual([JSON.parse(previous)]);
    expect(next.mistakes).toEqual([]);
  });
  test("legacy dated state keeps same-day completion; undated completion is archived, not credited", async () => {
    const storage = store();
    storage.setItem(
      daily.key,
      JSON.stringify({
        startedAt: jan1.toISOString(),
        completedActivities: [1, 1],
      }),
    );
    expect(daily.read(storage, jan1).completedActivities).toEqual([1]);
    expect(daily.read(storage, jan2).completedActivities).toEqual([]);
    storage.setItem(daily.key, JSON.stringify({ completedActivities: [7] }));
    expect(daily.read(storage, jan2).pastSessions).toEqual([
      { completedActivities: [7] },
    ]);
  });
  test("same-day concurrent tabs append distinct completion and never repeat archive entries", async () => {
    const storage = store();
    await daily.update(storage, add(1), jan1);
    let queue = Promise.resolve();
    const lockRequest = (_key: string, cb: () => void) => {
      const job = queue.then(cb);
      queue = job.catch(() => {});
      return job;
    };
    const context = () => {
      const c = { navigator: { locks: { request: lockRequest } } };
      runInNewContext(source, c);
      return (c as unknown as { GermanDailySession: typeof daily })
        .GermanDailySession;
    };
    await Promise.all([
      context().update(storage, add(2), jan2),
      context().update(storage, add(4), jan2),
    ]);
    expect(daily.read(storage, jan2).completedActivities).toEqual([2, 4]);
    expect(daily.read(storage, jan2).pastSessions).toHaveLength(1);
  });
  test("an old open tab finishing after midnight reads the new local day", async () => {
    const storage = store();
    await daily.update(storage, add(1), jan1);
    const stalePage = daily.read(storage, jan1);
    expect(stalePage.completedActivities).toEqual([1]);
    const current = await daily.update(storage, add(4), jan2);
    expect(current.sessionDay).toBe("2027-01-02");
    expect(current.completedActivities).toEqual([4]);
    expect(current.pastSessions?.[0]?.completedActivities).toEqual([1]);
  });
  test("malformed active data remains unchanged and cannot become today's credits", async () => {
    const storage = store();
    for (const raw of [
      "{bad",
      JSON.stringify({ completedActivities: [99] }),
      JSON.stringify({ mistakes: ["bad"] }),
    ]) {
      storage.setItem(daily.key, raw);
      expect(() => daily.read(storage, jan2)).toThrow();
      await expect(daily.update(storage, add(2), jan2)).rejects.toThrow();
      expect(storage.getItem(daily.key)).toBe(raw);
    }
  });
  test("a dropped write never reports daily completion", async () => {
    const storage = { getItem: () => null, setItem: () => {} };
    await expect(daily.update(storage, add(1), jan2)).rejects.toThrow();
  });
});
