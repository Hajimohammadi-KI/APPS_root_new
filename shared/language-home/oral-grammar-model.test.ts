import { expect, test } from "bun:test";
import { oralPatterns } from "./oral-grammar-bank";
import {
  beginOralSession,
  duePattern,
  finishOralStage,
  getPattern,
  lastCompleted,
  oralPrefix,
  parseOralSession,
  readOralSessions,
  reportOralResponse,
  reportedIndependent,
  requestOralCue,
  writeOralSession,
  type OralSession,
} from "./oral-grammar-model";
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const day = "2026-12-29";
function memory() {
  const values = new Map<string, string>();
  return {
    values,
    get length() {
      return values.size;
    },
    key: (i: number) => [...values.keys()][i] ?? null,
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => {
      values.set(k, v);
    },
  };
}
for (const language of ["en", "de"] as const) {
  const pattern = oralPatterns[language][0]!.id;
  function first(history: OralSession[] = []) {
    return beginOralSession(language, pattern, day, id(1), history);
  }
  function complete(s: OralSession, history: OralSession[] = []): OralSession {
    let v = s;
    while (v.current)
      v = finishOralStage(
        reportOralResponse(v, true),
        "used",
        "easy",
        day,
        history,
      );
    return v;
  }
  test(`${language}: curated six patterns over three practice bands and 24 distinct prompts`, () => {
    expect(oralPatterns[language]).toHaveLength(6);
    expect(new Set(oralPatterns[language].map((p) => p.band)).size).toBe(3);
    const prompts = oralPatterns[language].flatMap((p) => p.prompts);
    expect(new Set(prompts.map((p) => p.prompt)).size).toBe(24);
    for (const p of prompts) {
      expect(p.prompt).not.toContain(p.model);
      expect(p.fa.length).toBeGreaterThan(10);
    }
  });
  test(`${language}: sequence first, rehearsal, fresh transfer, delayed review`, () => {
    let s = first();
    expect(s.current?.stage).toBe("first");
    expect(s.current?.fresh).toBe(true);
    expect(s.current?.spoken).toBeNull();
    expect(() => finishOralStage(s, "used", "easy", day, [])).toThrow();
    s = finishOralStage(reportOralResponse(s, true), "used", "easy", day, []);
    expect(s.current?.stage).toBe("repeat");
    expect(s.current?.assisted).toBe(true);
    expect(s.current?.prompt).toBe(s.attempts[0]!.prompt);
    expect(s.current?.fresh).toBe(false);
    s = finishOralStage(reportOralResponse(s, true), "used", "easy", day, []);
    expect(s.current?.stage).toBe("transfer");
    expect(s.current?.prompt).not.toBe(s.attempts[0]!.prompt);
    expect(s.current?.fresh).toBe(true);
    s = finishOralStage(reportOralResponse(s, true), "used", "easy", day, []);
    expect(s.attempts.filter(reportedIndependent)).toHaveLength(2);
    expect(s.nextReview).toBe("2026-12-30");
    expect(duePattern([s], language, day)).toBeNull();
    expect(duePattern([s], language, "2026-12-30")?.id).toBe(pattern);
    let r = beginOralSession(language, pattern, "2026-12-30", id(2), [s]);
    expect(r.current?.stage).toBe("delayed");
    expect(r.current?.fresh).toBe(true);
    r = finishOralStage(
      reportOralResponse(r, true),
      "used",
      "easy",
      "2026-12-30",
      [s],
    );
    expect(r.nextReview).toBe("2027-01-02");
    let r2 = beginOralSession(language, pattern, "2027-01-02", id(3), [s, r]);
    expect(r2.current?.fresh).toBe(true);
    r2 = finishOralStage(
      reportOralResponse(r2, true),
      "used",
      "easy",
      "2027-01-02",
      [s, r],
    );
    expect(r2.nextReview).toBe("2027-01-09");
    const r3 = beginOralSession(language, pattern, "2027-01-09", id(4), [
      s,
      r,
      r2,
    ]);
    expect(r3.current?.fresh).toBe(false);
    const done = finishOralStage(
      reportOralResponse(r3, true),
      "used",
      "easy",
      "2027-01-09",
      [s, r, r2],
    );
    expect(done.nextReview).toBe("2027-01-10");
  });
  test(`${language}: cue, unable, uncertain and assistance never counted as independent success`, () => {
    let s = requestOralCue(first());
    expect(s.current?.assisted).toBe(true);
    s = reportOralResponse(s, false);
    expect(() => finishOralStage(s, "used", "easy", day, [])).toThrow();
    expect(() => requestOralCue(s)).toThrow();
    s = finishOralStage(s, null, null, day, []);
    expect(reportedIndependent(s.attempts[0]!)).toBe(false);
    s = finishOralStage(reportOralResponse(s, true), "used", "easy", day, []);
    expect(reportedIndependent(s.attempts[1]!)).toBe(false);
    s = finishOralStage(
      reportOralResponse(requestOralCue(s), true),
      "unsure",
      "stopped",
      day,
      [],
    );
    expect(s.attempts.filter(reportedIndependent)).toHaveLength(0);
    expect(s.nextReview).toBe("2026-12-30");
    const r = beginOralSession(language, pattern, "2026-12-30", id(2), [s]);
    expect(
      finishOralStage(
        reportOralResponse(r, true),
        "repair",
        "stopped",
        "2026-12-30",
        [s],
      ).interval,
    ).toBe(1);
  });
  test(`${language}: storage pause, reload, stale update rejected, corrupt record preserved`, () => {
    const store = memory();
    const s = first();
    writeOralSession(store, null, s);
    const r = reportOralResponse(s, true);
    writeOralSession(store, s, r);
    expect(readOralSessions(store, language).sessions[0]).toEqual(r);
    expect(() => writeOralSession(store, s, requestOralCue(s))).toThrow();
    const done = finishOralStage(r, "used", "easy", day, [r]);
    writeOralSession(store, r, done);
    const broken = oralPrefix(language) + id(9);
    store.setItem(broken, "{");
    expect(readOralSessions(store, language).damaged).toBe(1);
    expect(store.getItem(broken)).toBe("{");
    expect(store.getItem(oralPrefix(language) + id(1))).not.toContain(
      "promptText",
    );
    expect(store.getItem(oralPrefix(language) + id(1))).not.toContain(
      getPattern(language, pattern).prompts[0]!.model,
    );
    expect(lastCompleted([complete(first())], pattern)?.nextReview).toBe(
      "2026-12-30",
    );
  });
  test(`${language}: malformed dates and invalid stage records rejected`, () => {
    expect(() =>
      beginOralSession(language, pattern, "2026-02-30", id(2), []),
    ).toThrow();
    const s = first();
    expect(() =>
      parseOralSession(
        JSON.stringify({ ...s, current: { ...s.current, prompt: 999 } }),
        language,
      ),
    ).toThrow();
    expect(() =>
      parseOralSession(
        JSON.stringify({ ...s, current: { ...s.current, stage: "repeat" } }),
        language,
      ),
    ).toThrow();
    const done = complete(s);
    expect(() =>
      parseOralSession(
        JSON.stringify({ ...done, nextReview: "2027-03-01" }),
        language,
      ),
    ).toThrow();
    expect(() =>
      parseOralSession(
        JSON.stringify({
          ...done,
          attempts: [...done.attempts, { ...done.attempts[0] }],
        }),
        language,
      ),
    ).toThrow();
  });
}
