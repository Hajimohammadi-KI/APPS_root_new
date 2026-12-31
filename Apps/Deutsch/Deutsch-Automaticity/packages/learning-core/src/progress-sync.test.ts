import { test, expect } from "bun:test";
import { pairKeys, sealProgress, openProgress } from "./progress-crypto";
import {
  collectProgress,
  planChanges,
  writeChanges,
  readRows,
  hashes,
  resumeLink,
} from "./progress-state";
import {
  addRecall,
  appendCoachDraft,
  createCoach,
  recordSnapshot,
  rateRecall,
  trackCoachTime,
  finishCoachStage,
  useGuidedDay,
  loadCoach,
} from "./automaticity/daily-coach";
import { ownsStorageKey } from "./automaticity/storage";
import { connectionKey, SyncFailure } from "./progress-sync";
import { coachBank } from "./automaticity/coach-bank";
import { coachDraftSlot } from "./automaticity/coach-draft";
import {
  currentQuestion,
  hint,
  timed,
  train,
} from "./automaticity/coach-diary";

const code = "AbCdEfGhIjKlMnOpQrStUvWxYz012345";
const pref = "automaticity:v2:de:",
  coach = pref + "daily-coach",
  draft = pref + "grammar-draft:1";
function store() {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      m.set(k, v);
    },
    removeItem: (k: string) => {
      m.delete(k);
    },
    key: (i: number) => [...m.keys()][i] ?? null,
  };
}
const sample = (goal = "Ziel") =>
  JSON.stringify(
    createCoach("de", "2026-12-22", {
      minutes: 45,
      goal,
      deadline: "2027-01-19",
      time: "16:00",
      available: 250,
      starter: false,
    }),
  );
const write = (text: string) =>
  JSON.stringify({ answer: text, intent: "", assisted: false });
test("the private code and server capability are independent, per language, with authenticated encryption", async () => {
  const de = await pairKeys(code, "de"),
    en = await pairKeys(code, "en");
  expect(de.bearer).not.toContain(code);
  expect(de.bearer).toHaveLength(43);
  expect(de.bearer).not.toBe(en.bearer);
  const message = sample("privat فارسی"),
    a = await sealProgress(de, message);
  expect(a).not.toContain("privat");
  expect(await sealProgress(de, message)).not.toBe(a);
  expect(await openProgress(de, a)).toBe(message);
  await expect(openProgress(en, a)).rejects.toThrow();
  await expect(
    openProgress(de, (a[0] === "A" ? "B" : "A") + a.slice(1)),
  ).rejects.toThrow();
  await expect(pairKeys("1234", "de")).rejects.toThrow();
});
test("only selected language progress, no credentials, profile, audio stores, consent or feedback", () => {
  const db = store();
  db.setItem(coach, sample());
  db.setItem(pref + "level", "B1");
  for (const k of [
    "automaticity:v2:en:level",
    connectionKey("de"),
    "study-suite:learner-profile:v1",
    pref + "legacy-snapshot",
    pref + "learner-feedback:1",
    "staff:secret",
    "GrammarAutomaticityV11_de",
  ])
    db.setItem(k, JSON.stringify({ settings: { apiKey: "private" } }));
  const snapshot = collectProgress(db, "de");
  expect(ownsStorageKey(connectionKey("de"), "de")).toBe(false);
  expect([...snapshot.keys()].sort()).toEqual([coach, pref + "level"].sort());
  expect(() => readRows([["automaticity:v2:en:level", "B1"]], "de")).toThrow();
  expect(() => readRows([[coach, "{}"]], "de")).toThrow();
  expect(() =>
    readRows([[pref + "event:1", '{"passed":true}']], "de"),
  ).toThrow();
});
test("three-way merge restores a draft after roaming and never silently replaces conflicting edits", async () => {
  const base = new Map([
    [draft, write("alt")],
    [coach, sample()],
  ]);
  const local = new Map(base),
    remote = new Map(base);
  remote.set(draft, write("Tablet"));
  local.set(coach, sample("Windows"));
  const changes = await planChanges(local, remote, await hashes(base), "de");
  expect(changes.conflicts).toEqual([]);
  expect(changes.rows.get(draft)).toBe(write("Tablet"));
  expect(changes.rows.get(coach)).toBe(sample("Windows"));
  local.set(draft, write("phone"));
  expect(
    (await planChanges(local, remote, await hashes(base), "de")).conflicts,
  ).toContain(draft);
  expect(
    (
      await planChanges(local, remote, await hashes(base), "de", "local")
    ).rows.get(draft),
  ).toBe(write("phone"));
  expect(
    (
      await planChanges(local, remote, await hashes(base), "de", "remote")
    ).rows.get(draft),
  ).toBe(write("Tablet"));
});
test("an explicit local choice cannot be replaced silently even if the other device changed later", async () => {
  const a = new Map([[pref + "level", "A1"]]),
    b = new Map([[pref + "level", "B2"]]);
  expect((await planChanges(a, b, await hashes(a), "de")).conflicts).toContain(
    pref + "level",
  );
});
test("independent lab completions are combined, never inferred", async () => {
  const k = "deutsch-automaticity:grammar-progress:v3";
  const { rows } = await planChanges(
    new Map([[k, '{"A1:sein":[0]}']]),
    new Map([[k, '{"A1:sein":[2]}']]),
    {},
    "de",
  );
  expect(JSON.parse(rows.get(k)!)).toEqual({ "A1:sein": [0, 2] });
});
test("quota failure rolls back the complete remote batch", () => {
  const db = store();
  db.setItem(draft, write("old"));
  const original = db.setItem;
  db.setItem = (key, value) => {
    if (key === coach) throw Error("quota");
    original(key, value);
  };
  const local = collectProgress(db, "de");
  expect(() =>
    writeChanges(
      db,
      local,
      new Map([
        [draft, write("new")],
        [coach, sample()],
      ]),
      "de",
    ),
  ).toThrow();
  expect(db.getItem(draft)).toBe(write("old"));
});
test("resume uses the task ID only, and the receiving device does not try to open an unavailable recording", () => {
  const session = {
    version: 2,
    taskId: "de.c.001.x",
    taskVersion: "v1",
    draft: "unfertig",
    startedAt: "2026-12-22T11:00:00Z",
    hintCount: 1,
    solutionRevealed: false,
    exampleSeen: false,
    selfReportedAssistance: false,
    audioId: "other-device",
    submittedId: null,
    previousAttemptId: null,
  };
  const db = store();
  db.setItem(pref + "session", JSON.stringify(session));
  const view = collectProgress(db, "de");
  expect(JSON.parse(view.get(pref + "session")!).audioId).toBeNull();
  const copy = new Map(view);
  copy.set(
    pref + "session",
    JSON.stringify({ ...session, draft: "updated", audioId: null }),
  );
  writeChanges(db, view, copy, "de");
  expect(JSON.parse(db.getItem(pref + "session")!).audioId).toBe(
    "other-device",
  );
  writeChanges(db, copy, new Map(), "de");
  expect(db.key(0)).toContain("archived-session:");
  expect(JSON.parse(db.getItem(db.key(0)!)!).audioId).toBe("other-device");
  expect(resumeLink(view, "de", "/practice")).toBe("/practice?task=de.c.001.x");
  expect(resumeLink(new Map(), "de", "//untrusted.com")).toBeNull();
});

import { createProgressSync } from "./progress-sync";
test("pair, pull, work offline, resume, confirm a conflict at the reviewed revision only, unlink and erase", async () => {
  let revision = 0,
    payload = "",
    token = "",
    offline = false;
  function device() {
    const db = store();
    let active = false;
    const client = createProgressSync("de", {
      db,
      path: () => "/coach",
      editing: () => active,
      refresh: () => {},
      send: async (secret, body) => {
        if (offline) throw new TypeError("offline");
        if (body.action === "create") {
          token = secret;
          payload = body.payload;
          revision++;
        }
        expect(secret).toBe(token);
        if (body.action === "write" || body.action === "delete") {
          expect(body.etag).toBe(String(revision));
          payload = body.action === "write" ? body.payload : "";
          revision++;
        }
        return { etag: String(revision), payload };
      },
    });
    return {
      client,
      db,
      editing: (flag: boolean) => {
        active = flag;
      },
    };
  }
  const a = device(),
    b = device();
  a.db.setItem(draft, write("first"));
  await a.client.create();
  expect(a.client.state().status).toBe("ready");
  expect(payload).not.toContain("first");
  await b.client.join(a.client.code());
  expect(b.db.getItem(draft)).toEqual(write("first"));
  b.db.setItem(draft, write("ipad"));
  offline = true;
  await b.client.sync();
  expect(b.client.state().status).toBe("offline");
  offline = false;
  await b.client.sync();
  a.editing(true);
  await a.client.sync();
  expect(a.client.state().status).toBe("pending");
  expect(a.db.getItem(draft)).toBe(write("first"));
  await a.client.apply();
  expect(a.db.getItem(draft)).toBe(write("ipad"));
  a.editing(false);
  a.db.setItem(draft, write("mac"));
  b.db.setItem(draft, write("phone"));
  await b.client.sync();
  await a.client.sync();
  expect(a.client.state().status).toBe("conflict");
  b.db.setItem(draft, write("phone2"));
  await b.client.sync();
  await a.client.resolve("remote");
  expect(a.db.getItem(draft)).toBe(write("mac"));
  await a.client.resolve("remote");
  expect(a.db.getItem(draft)).toBe(write("phone2"));
  // A mistaken confirmation must not make either version unrecoverable.
  a.client.restore();
  expect(a.client.state().recovery).toBe(true);
  const saved = await a.client.recovery();
  expect(saved).toContain("phone2");
  expect(saved).toContain("mac");
  expect(saved).not.toContain(a.client.code());
  expect(a.db.getItem(connectionKey("de"))).not.toContain("phone2");
  a.client.disconnect();
  expect(a.client.code()).toBe("");
  expect(a.db.getItem(draft)).toBe(write("phone2"));
  b.db.setItem(coach, "bad");
  b.client.restore();
  expect(b.client.state().connected).toBe(true);
  await b.client.erase();
  expect(payload).toEqual("");
  expect(b.client.code()).toBe("");
});

for (const language of ["en", "de"] as const) {
  const key = "automaticity:v2:" + language + ":daily-coach";
  const initial = createCoach(
    language,
    "2026-12-22",
    JSON.parse(sample()).prefs,
  );
  const rows = (state: typeof initial) =>
    new Map([[key, JSON.stringify(state)]]);
  // Use the real question selector and draft identity rather than a synthetic draft.
  const firstDay = "2026-12-22",
    secondDay = "2026-12-23",
    seed = useGuidedDay(initial, firstDay);
  // A personal check has its own clock and evidence. Ordinary coach attempts
  // must neither manufacture a score nor erase test results during roaming.
  type Log = NonNullable<typeof initial.personal>;
  type Cycle = Log["cycles"][string];
  const baselineAt = Date.parse(firstDay + "T10:00:00Z");
  const endedAt = baselineAt + 45 * 60_000;
  const dayMs = 86_400_000;
  const pre: Cycle["pre"] = [
    { at: baselineAt, result: "other" },
    { at: baselineAt + 30_000, result: "match" },
  ];
  const tested: Cycle = {
    skill: "order",
    pre,
    endedAt,
    post: [{ at: endedAt + 60_000, result: "assisted" }],
  };
  const withLog = (
    cycles: Log["cycles"],
    options: Omit<Log, "cycles"> = { enabled: true },
  ) => rows({ ...seed, personal: { ...options, cycles } });
  const readLog = (data: Map<string, string>) =>
    loadCoach({ getItem: () => data.get(key)! }, language)!.personal;
  test(
    language +
      " W32 preserves test prefixes, separate training dates and elapsed follow-ups in either sync order",
    async () => {
      const next: Cycle = {
        skill: "modal",
        pre: [{ at: baselineAt + dayMs, result: "skip" }],
      };
      const earlier: Cycle = {
        ...tested,
        day7: [{ at: endedAt + 7 * dayMs, result: "match" }],
      };
      const later: Cycle = {
        ...tested,
        day30: [{ at: endedAt + 30 * dayMs, result: "other" }],
      };
      const a = withLog({ [firstDay]: earlier, [secondDay]: next }),
        b = withLog({ [firstDay]: later });
      const base = await hashes(withLog({ [firstDay]: tested }));
      for (const [left, right] of [
        [a, b],
        [b, a],
      ] as const) {
        const merged = await planChanges(left, right, base, language);
        expect(merged.conflicts).toEqual([]);
        const stored = store();
        writeChanges(stored, new Map(), merged.rows, language);
        const portable = readRows(
          [...collectProgress(stored, language)],
          language,
        );
        expect(readLog(portable)?.cycles).toEqual({
          [firstDay]: { ...earlier, ...later },
          [secondDay]: next,
        });
        expect(
          loadCoach(stored, language)!.training?.attempts ?? [],
        ).toHaveLength(0);
        expect(
          (await planChanges(portable, right, base, language)).rows,
        ).toEqual(portable);
      }
      // Completing a baseline on a second device is safe if all existing marks match.
      const short = withLog({
        [firstDay]: { skill: "order", pre: pre.slice(0, 1) },
      });
      const continued = await planChanges(
        short,
        b,
        await hashes(rows(seed)),
        language,
      );
      expect(continued.conflicts).toEqual([]);
      expect(readLog(continued.rows)?.cycles[firstDay]).toEqual(later);
    },
  );
  // Missing browser storage is not a request to delete the last synced
  // answer. Only a paired device with a known prior copy should need review.
  test(
    language +
      " W32 a missing paired diary conflicts in either direction and permits explicit recovery",
    async () => {
      const saved = withLog({
        [firstDay]: { skill: "order", pre: pre.slice(0, 1) },
      });
      const empty = new Map<string, string>();
      const base = await hashes(saved);
      for (const [local, remote] of [
        [empty, saved],
        [saved, empty],
      ] as const) {
        expect(
          (await planChanges(local, remote, base, language)).conflicts,
        ).toContain(key);
        for (const choice of ["local", "remote"] as const) {
          const resolved = await planChanges(
            local,
            remote,
            base,
            language,
            choice,
          );
          expect(resolved.conflicts).toEqual([]);
          expect(resolved.rows).toEqual(choice === "local" ? local : remote);
        }
        const joining = await planChanges(local, remote, {}, language);
        expect(joining.conflicts).toEqual([]);
        expect(joining.rows).toEqual(saved);
      }
      // Erasing an explicitly reviewed account uses its own operation even
      // when an ordinary sync is waiting on this missing-diary conflict.
      const db = store(),
        calls: string[] = [];
      db.setItem(key, saved.get(key)!);
      let payload = "";
      const client = createProgressSync(language, {
        db,
        path: () => "/coach",
        editing: () => false,
        refresh: () => {},
        send: async (_, body) => {
          calls.push(body.action);
          if (body.action === "create") payload = body.payload;
          if (body.action === "delete") payload = "";
          return { etag: "1", payload };
        },
      });
      await client.create();
      db.removeItem(key);
      await client.sync();
      expect(client.state().status).toBe("conflict");
      expect(calls).toEqual(["create", "read"]);
      await client.erase();
      expect(calls).toEqual(["create", "read", "delete"]);
      expect(client.state().connected).toBe(false);
    },
  );
  test(
    language +
      " W32 a stale download never rolls back a saved check or opt-out",
    async () => {
      const local = withLog({ [firstDay]: tested });
      const stale = withLog({ [firstDay]: { skill: "order", pre: [] } });
      const base = await hashes(local);
      for (const remote of [stale, rows(seed)]) {
        const merged = await planChanges(local, remote, base, language);
        expect(readLog(merged.rows)).toEqual(readLog(local));
        // An older device backup can also be the only change after sync.
        const upload = await planChanges(remote, local, base, language);
        expect(readLog(upload.rows)).toEqual(readLog(local));
      }
      const optOut = withLog({ [firstDay]: tested }, { enabled: false });
      const deferred = withLog(
        { [firstDay]: tested },
        { enabled: true, deferred: firstDay },
      );
      for (const saved of [optOut, deferred]) {
        expect(
          readLog((await planChanges(saved, local, base, language)).rows),
        ).toEqual(readLog(saved));
        const previous = await hashes(saved);
        expect(
          (await planChanges(saved, local, previous, language)).conflicts,
        ).toContain(key);
        expect(
          readLog(
            (await planChanges(saved, local, previous, language, "local")).rows,
          ),
        ).toEqual(readLog(saved));
        expect(
          readLog(
            (await planChanges(saved, local, previous, language, "remote"))
              .rows,
          ),
        ).toEqual(readLog(local));
      }
    },
  );
  // Rejecting a training branch also rejects its clock. A later follow-up
  // should never be unlocked by a session the learner did not keep.
  test(
    language +
      " W32 the rejected day's ending cannot attach to a different training history",
    async () => {
      const ongoing = { skill: "order", pre };
      const local = rows({
        ...answer(firstDay, false),
        personal: { enabled: true, cycles: { [firstDay]: ongoing } },
      });
      const remote = rows({
        ...answer(firstDay, true),
        personal: { enabled: true, cycles: { [firstDay]: tested } },
      });
      const base = await hashes(rows(seed));
      expect(
        (await planChanges(local, remote, base, language)).conflicts,
      ).toContain(key);
      const result = await planChanges(local, remote, base, language, "local");
      expect(readLog(result.rows)?.cycles[firstDay]).toEqual(ongoing);
    },
  );
  test(
    language +
      " W32 a different skill, training end, verdict or timestamp cannot replace a recorded answer silently",
    async () => {
      const local = withLog({ [firstDay]: tested });
      const next: Cycle = {
        skill: "modal",
        pre: [{ at: baselineAt + dayMs, result: "match" }],
      };
      for (const disputed of [
        { ...tested, skill: "modal" },
        { ...tested, endedAt: endedAt + 1 },
        {
          ...tested,
          post: [{ at: endedAt + 60_000, result: "match" as const }],
        },
        {
          ...tested,
          post: [{ at: endedAt + 60_001, result: "assisted" as const }],
        },
      ]) {
        const remote = withLog({ [firstDay]: disputed, [secondDay]: next });
        for (const base of [{}, await hashes(local)]) {
          expect(
            (await planChanges(local, remote, base, language)).conflicts,
          ).toContain(key);
          for (const choice of ["local", "remote"] as const) {
            const picked = await planChanges(
              local,
              remote,
              base,
              language,
              choice,
            );
            expect(readLog(picked.rows)?.cycles).toEqual({
              [firstDay]: choice === "local" ? tested : disputed,
              [secondDay]: next,
            });
          }
        }
      }
    },
  );
  test(
    language +
      " W32 conflicts preview the affected date and phase without exposing response text",
    async () => {
      const db = store();
      db.setItem(key, withLog({ [firstDay]: tested }).get(key)!);
      const competing = withLog({
        [firstDay]: {
          ...tested,
          post: [{ at: endedAt + 60_000, result: "match" }],
        },
      });
      const payload = await sealProgress(
        await pairKeys(code, language),
        JSON.stringify({
          version: 1,
          language,
          route: "/coach",
          rows: [...competing],
        }),
      );
      const client = createProgressSync(language, {
        db,
        path: () => "/",
        editing: () => false,
        refresh: () => {},
        send: async () => ({ etag: "1", payload }),
      });
      await client.join(code);
      const diff = client.state().conflicts?.[0];
      expect(diff?.local).toContain(firstDay);
      expect(diff?.local).toContain(
        language === "de" ? "Nachtest" : "Post-test",
      );
      expect(diff?.remote).toContain("1/1");
      expect(diff?.local).not.toEqual(diff?.remote);
    },
  );
  const answer = (day: string, correct: boolean) => {
    const task = currentQuestion(seed, day, coachBank).task;
    return train(seed, day, coachBank, task.id, {
      mode: "text",
      text: correct ? task.answer : task.wrong,
      latencyMs: null,
    });
  };
  // A delayed write can roll back a paired diary without changing its last
  // sync hashes. No actual learner account or browser data is involved here.
  test(
    language +
      " R14 stale backups cannot erase a guided answer or completed stage",
    async () => {
      const saved = finishCoachStage(answer(firstDay, false), firstDay, 0);
      const base = await hashes(rows(saved));
      for (const [left, right] of [
        [seed, saved],
        [saved, seed],
      ] as const) {
        const result = await planChanges(
          rows(left),
          rows(right),
          base,
          language,
        );
        expect(result.conflicts).toEqual([]);
        const next = loadCoach(
          { getItem: () => result.rows.get(key)! },
          language,
        )!;
        expect(next.training?.attempts).toEqual(saved.training?.attempts!);
        expect(next.days[firstDay]?.boundaries).toEqual([1]);
      }
      expect(
        (await planChanges(new Map(), rows(saved), base, language)).conflicts,
      ).toContain(key);
    },
  );
  test(
    language +
      " R14 a restored diary retains written samples and cards without blocking a real rating",
    async () => {
      const saved = addRecall(
        appendCoachDraft(
          recordSnapshot(seed, firstDay, [0, 1, 1, 2], "baseline"),
          firstDay,
          "my sample",
        ),
        firstDay,
        "cue",
        "answer",
      );
      const base = await hashes(rows(saved));
      for (const [left, right] of [
        [seed, saved],
        [saved, seed],
      ] as const) {
        const result = await planChanges(
          rows(left),
          rows(right),
          base,
          language,
        );
        expect(result.conflicts).toEqual([]);
        expect(
          loadCoach({ getItem: () => result.rows.get(key)! }, language),
        ).toEqual(saved);
      }
      const rated = rateRecall(saved, secondDay, 0, "easy");
      const updated = await planChanges(
        rows(saved),
        rows(rated),
        base,
        language,
      );
      expect(updated.conflicts).toEqual([]);
      expect(updated.rows).toEqual(rows(rated));
      const rollback = await planChanges(
        rows(saved),
        rows(rated),
        await hashes(rows(rated)),
        language,
      );
      expect(rollback.conflicts).toContain(key);
    },
  );
  test(
    language +
      " R14 a rollback cannot silently delete the paired device's unfinished answer",
    async () => {
      const saved = answer(firstDay, false);
      const db = store();
      db.setItem(key, JSON.stringify(saved));
      coachDraftSlot(db, saved, firstDay).write(
        saved,
        "unfinished answer",
        false,
        false,
      );
      const current = collectProgress(db, language),
        stale = rows(seed);
      const base = await hashes(current);
      const draftKey = "automaticity:v2:" + language + ":coach-draft";
      for (const [left, right] of [
        [stale, current],
        [current, stale],
      ] as const) {
        const result = await planChanges(left, right, base, language);
        expect(result.conflicts).toEqual([]);
        expect(result.rows.get(draftKey)).toBe(current.get(draftKey));
      }
      // A real submission advances the diary and legitimately clears the old draft.
      const task = currentQuestion(saved, firstDay, coachBank).task;
      const submitted = train(saved, firstDay, coachBank, task.id, {
        mode: "text",
        text: task.answer,
        latencyMs: null,
      });
      const result = await planChanges(
        current,
        rows(submitted),
        base,
        language,
      );
      expect(result.conflicts).toEqual([]);
      expect(result.rows.has(draftKey)).toBe(false);
    },
  );
  test(
    language + " R14 a lost draft key is not a submission or an explicit edit",
    async () => {
      const saved = answer(firstDay, false);
      const db = store();
      db.setItem(key, JSON.stringify(saved));
      const slot = coachDraftSlot(db, saved, firstDay);
      slot.write(saved, "unfinished answer", false, false);
      const current = collectProgress(db, language);
      const base = await hashes(current);
      const draftKey = "automaticity:v2:" + language + ":coach-draft";
      // An interrupted device can still report timer ticks after losing the text.
      for (const partial of [
        rows(saved),
        rows(trackCoachTime(saved, firstDay, 0, 4)),
      ]) {
        for (const [left, right] of [
          [current, partial],
          [partial, current],
        ] as const) {
          const result = await planChanges(left, right, base, language);
          expect(result.conflicts).toEqual([]);
          expect(result.rows.get(draftKey)).toBe(current.get(draftKey));
        }
      }
      // Clearing text through the editor creates a real, empty draft.
      slot.write(saved, "", false, false);
      const cleared = collectProgress(db, language);
      for (const [left, right] of [
        [current, cleared],
        [cleared, current],
      ] as const) {
        const result = await planChanges(left, right, base, language);
        expect(result.conflicts).toEqual([]);
        expect(result.rows.get(draftKey)).toBe(cleared.get(draftKey));
      }
    },
  );
  test(
    language +
      " R14 an equal or longer timer with a regressed activity split cannot erase measured effort",
    async () => {
      const saved = trackCoachTime(seed, firstDay, 0, 18, [12, 4, 2]);
      const base = await hashes(rows(saved));
      for (const seconds of [18, 24]) {
        for (const split of [
          [1, 0, 0],
          [13, 3, 2],
        ] as [number, number, number][]) {
          const stale = trackCoachTime(seed, firstDay, 0, seconds, split);
          for (const [left, right] of [
            [stale, saved],
            [saved, stale],
          ] as const) {
            const result = await planChanges(
              rows(left),
              rows(right),
              base,
              language,
            );
            expect(result.conflicts).toEqual([]);
            const next = loadCoach(
              { getItem: () => result.rows.get(key)! },
              language,
            )!;
            expect(next.days[firstDay]?.elapsed?.[0]).toBe(seconds);
            expect(next.days[firstDay]?.effort).toEqual(
              saved.days[firstDay]?.effort!,
            );
          }
        }
      }
    },
  );
  test(
    language +
      " R14 one-sided timer rollback retains measured seconds in both directions",
    async () => {
      const saved = trackCoachTime(seed, firstDay, 0, 18, [12, 4, 2]);
      const base = await hashes(rows(saved));
      // Older versions tracked a total without classifying time by activity.
      for (const seconds of [8, 18, 24]) {
        const stale = trackCoachTime(seed, firstDay, 0, seconds);
        for (const [left, right] of [
          [stale, saved],
          [saved, stale],
        ] as const) {
          const result = await planChanges(
            rows(left),
            rows(right),
            base,
            language,
          );
          expect(result.conflicts).toEqual([]);
          const next = loadCoach(
            { getItem: () => result.rows.get(key)! },
            language,
          )!;
          expect(next.days[firstDay]?.elapsed?.[0]).toBe(Math.max(18, seconds));
          expect(next.days[firstDay]?.effort).toEqual(
            saved.days[firstDay]?.effort!,
          );
        }
      }
    },
  );
  test(
    language +
      " R14 stale writes retain manual time without preventing a local correction",
    async () => {
      const saved = {
        ...seed,
        training: { attempts: [], timer: true, minutes: { [firstDay]: 11 } },
      };
      const base = await hashes(rows(saved));
      const corrected = {
        ...seed,
        training: { attempts: [], timer: false, minutes: { [firstDay]: 6 } },
      };
      const newer = await planChanges(
        rows(corrected),
        rows(saved),
        base,
        language,
      );
      expect(newer.conflicts).toEqual([]);
      expect(newer.rows).toEqual(rows(corrected));
      const stale = await planChanges(rows(seed), rows(saved), base, language);
      expect(stale.conflicts).toEqual([]);
      expect(
        loadCoach({ getItem: () => stale.rows.get(key)! }, language)?.training,
      ).toEqual(saved.training);
    },
  );
  test(
    language +
      " R14 stale edits cannot erase placement or turn a hinted answer into independent evidence",
    async () => {
      const task = currentQuestion(seed, firstDay, coachBank).task;
      const placed = {
        ...seed,
        placementSkill: task.id,
        practiceBand: "B" as const,
      };
      const before = timed(seed, false);
      const helped = hint(before, firstDay, task);
      for (const [saved, older] of [
        [placed, seed],
        [helped, before],
        [helped, answer(firstDay, true)],
      ] as const) {
        const base = await hashes(rows(saved));
        for (const [left, right] of [
          [saved, older],
          [older, saved],
        ] as const) {
          expect(
            (await planChanges(rows(left), rows(right), base, language))
              .conflicts,
          ).toContain(key);
        }
      }
      // A real answer after a hint is safe to sync because its event is assisted.
      const done = train(helped, firstDay, coachBank, task.id, {
        mode: "text",
        text: task.answer,
        latencyMs: null,
      });
      expect(done.training?.attempts[0]?.assisted).toBe(true);
      const result = await planChanges(
        rows(helped),
        rows(done),
        await hashes(rows(helped)),
        language,
      );
      expect(result.conflicts).toEqual([]);
      expect(result.rows).toEqual(rows(done));
      const stale = rows(answer(firstDay, true));
      const kept = await planChanges(
        rows(helped),
        stale,
        await hashes(rows(helped)),
        language,
        "local",
      );
      expect(
        loadCoach({ getItem: () => kept.rows.get(key)! }, language)?.training,
      ).toEqual(helped.training!);
    },
  );
  test(
    language +
      " R14 an earlier speaking turn cannot retarget a later unfinished scenario",
    async () => {
      const take = (state: typeof seed, day: string) => {
        const task = currentQuestion(state, day, coachBank).task;
        return train(state, day, coachBank, task.id, {
          mode: "text",
          text: task.answer,
          latencyMs: null,
        });
      };
      const speaking = (state: typeof seed, day: string) => {
        const retrieval = finishCoachStage(take(state, day), day, 0);
        return finishCoachStage(take(retrieval, day), day, 1);
      };
      const first = take(speaking(seed, firstDay), firstDay);
      const second = speaking(first, secondDay);
      const db = store();
      db.setItem(key, JSON.stringify(second));
      coachDraftSlot(db, second, secondDay).write(
        second,
        "unfinished scenario",
        false,
        false,
      );
      const retry = take(first, firstDay);
      const current = collectProgress(db, language);
      const base = await hashes(rows(first));
      // Another retry within the existing cycle keeps the same scenario.
      // Starting a second cycle shifts this draft from a client to a bus trip.
      const safe = await planChanges(rows(retry), current, base, language);
      expect(safe.conflicts).toEqual([]);
      for (const [k, v] of safe.rows) db.setItem(k, v);
      expect(
        coachDraftSlot(db, loadCoach(db, language)!, secondDay).draft?.text,
      ).toBe("unfinished scenario");
      const previous = rows(take(take(retry, firstDay), firstDay));
      const draftKey = "automaticity:v2:" + language + ":coach-draft";
      for (const [left, right, side] of [
        [previous, current, "remote"],
        [current, previous, "local"],
      ] as const) {
        const result = await planChanges(left, right, base, language);
        expect(result.conflicts).toContain(key);
        expect(result.conflicts).toContain(draftKey);
        const resolved = await planChanges(left, right, base, language, side);
        expect(resolved.conflicts).toEqual([]);
        expect(resolved.rows.get(key)).toBe(current.get(key));
        expect(resolved.rows.get(draftKey)).toBe(current.get(draftKey));
      }
    },
  );
  test(
    language +
      " reopens a genuine active draft after merging another day's evidence",
    async () => {
      const db = store(),
        a = answer(firstDay, true),
        b = answer(secondDay, true);
      db.setItem(key, JSON.stringify(b));
      coachDraftSlot(db, b, secondDay).write(b, "unfinished work", true, true);
      const merged = await planChanges(
        rows(a),
        collectProgress(db, language),
        await hashes(rows(seed)),
        language,
      );
      expect(merged.conflicts).toEqual([]);
      for (const [k, v] of merged.rows) db.setItem(k, v);
      const next = loadCoach(db, language)!;
      expect(next.training?.attempts).toHaveLength(2);
      expect(coachDraftSlot(db, next, secondDay).draft?.text).toBe(
        "unfinished work",
      );
      // A changed question must not receive text intended for another prompt.
      const original = store();
      original.setItem(key, JSON.stringify(seed));
      coachDraftSlot(original, seed, firstDay).write(
        seed,
        "old question",
        false,
        false,
      );
      const unsafe = await planChanges(
        rows(a),
        collectProgress(original, language),
        await hashes(rows(seed)),
        language,
      );
      expect(unsafe.conflicts).toContain(key);
      expect(unsafe.conflicts).toContain(
        "automaticity:v2:" + language + ":coach-draft",
      );
    },
  );
  // Opposite answers on the same prompt cannot depend on which device syncs first.
  test(
    language +
      " incomparable evidence on the same prompt requires review in both orders",
    async () => {
      const good = rows(answer(firstDay, true)),
        bad = rows(answer(firstDay, false));
      const base = await hashes(rows(seed));
      for (const [a, b] of [
        [good, bad],
        [bad, good],
      ]) {
        expect((await planChanges(a!, b!, base, language)).conflicts).toContain(
          key,
        );
        const selected = await planChanges(a!, b!, base, language, "local");
        expect(JSON.parse(selected.rows.get(key)!).training.attempts).toEqual(
          JSON.parse(a!.get(key)!).training.attempts,
        );
      }
    },
  );
  // The actual manual value, plan and timer can all differ from the default target.
  test(
    language + " previews the disputed day and actual coach options",
    async () => {
      const db = store(),
        day = firstDay;
      const state = (n: number) =>
        JSON.stringify({
          ...initial,
          days: {
            [day]: { plan: n === 7 ? "regular10" : "guided45", done: [] },
          },
          training: { attempts: [], timer: n === 7, minutes: { [day]: n } },
        });
      db.setItem(key, state(7));
      const payload = await sealProgress(
        await pairKeys(code, language),
        JSON.stringify({
          version: 1,
          language,
          route: "/coach",
          rows: [[key, state(45)]],
        }),
      );
      const client = createProgressSync(language, {
        db,
        path: () => "/",
        editing: () => false,
        refresh: () => {},
        send: async () => ({ etag: "1", payload }),
      });
      await client.join(code);
      const diff = client.state().conflicts?.[0];
      expect(diff?.local).toContain("7 min");
      expect(diff?.remote).toContain("45 min");
      expect(diff?.local).toContain(day);
      expect(diff?.local).toContain("10 min");
      expect(diff?.local).toContain("Timer");
    },
  );
  // An interrupted setup has never reviewed the new revision. Do not delete it.
  test(
    language + " unconfirmed pairing cannot erase unseen remote progress",
    async () => {
      const db = store(),
        calls: string[] = [];
      const client = createProgressSync(language, {
        db,
        path: () => "/",
        editing: () => false,
        refresh: () => {},
        send: async (_, body) => {
          calls.push(body.action);
          if (body.action === "create") throw new TypeError("response lost");
          return { etag: "newer" };
        },
      });
      await client.create();
      await client.erase();
      expect(calls).not.toContain("delete");
      expect(client.code()).toHaveLength(32);
    },
  );
  // Storage events can arrive after a click. Check identity before the controller acts too.
  test(
    language + " stale tabs cannot erase or disconnect a newly paired account",
    async () => {
      const db = store(),
        calls: string[] = [];
      const device = () =>
        createProgressSync(language, {
          db,
          path: () => "/",
          editing: () => false,
          refresh: () => {},
          send: async (_, body) => {
            calls.push(body.action);
            return { etag: "1" };
          },
        });
      const a = device();
      await a.create();
      const b = device(),
        c = device();
      a.disconnect();
      await a.create();
      const replacement = a.code();
      // A stale tab must not reveal the next device code, read its exports or update its resume location.
      const storageKey = connectionKey(language);
      const archive = await sealProgress(
        await pairKeys(replacement, language),
        JSON.stringify({ name: "fresh-copy" }),
      );
      db.setItem(
        storageKey,
        JSON.stringify({
          ...JSON.parse(db.getItem(storageKey)!),
          archives: [archive],
        }),
      );
      expect(await a.recovery()).toContain("fresh-copy");
      expect(b.code()).toBe("");
      await expect(b.recovery()).rejects.toThrow("no_recovery");
      const original = db.getItem(storageKey);
      db.setItem(key, JSON.stringify(seed));
      b.remember();
      expect(db.getItem(storageKey)).toBe(original);
      await b.erase();
      c.disconnect();
      expect(calls).toEqual(["create", "create"]);
      expect(a.code()).toBe(replacement);
    },
  );
  // An older confirmation in another tab must not erase a later upload made with the same code.
  test(
    language + " same-account revisions invalidate a pending erase and unlink",
    async () => {
      const db = store(),
        calls: string[] = [];
      const device = () =>
        createProgressSync(language, {
          db,
          path: () => "/",
          editing: () => false,
          refresh: () => {},
          send: async (_, body) => {
            calls.push(body.action);
            return { etag: "1" };
          },
        });
      const a = device();
      await a.create();
      const staleErase = device(),
        staleUnlink = device();
      const k = connectionKey(language);
      const latest = JSON.stringify({
        ...JSON.parse(db.getItem(k)!),
        etag: "2",
      });
      db.setItem(k, latest);
      await staleErase.erase();
      staleUnlink.disconnect();
      expect(calls).toEqual(["create"]);
      expect(db.getItem(k)).toBe(latest);
    },
  );
  // A shorter manual duration may be a deliberate correction of a larger figure.
  test(language + " manual minutes respect the learner's choice", async () => {
    const day = "2026-12-22";
    const manual = (n: number) =>
      rows({
        ...initial,
        training: { attempts: [], timer: false, minutes: { [day]: n } },
      });
    const left = manual(7),
      right = manual(45),
      base = await hashes(left);
    expect(
      (await planChanges(left, right, base, language)).conflicts,
    ).toContain(key);
    const decided = await planChanges(left, right, base, language, "local");
    expect(JSON.parse(decided.rows.get(key)!).training.minutes[day]).toBe(7);
  });
  // A parallel retrieval answer must never unlock a conversation stage on another device.
  test(
    language +
      " divergent same-day stages require review and retain the chosen stage boundary",
    async () => {
      const day = "2026-12-22";
      const step = (state: typeof initial, id: string): typeof initial => {
        const attempts = state.training?.attempts ?? [];
        return {
          ...state,
          training: {
            timer: false,
            minutes: {},
            attempts: [
              ...attempts,
              {
                id,
                day,
                taskId: language + "-sample",
                phase: "first",
                mode: "text",
                assisted: false,
                latencyMs: null,
                durationMs: null,
                outcome: "error",
              },
            ],
          },
        };
      };
      const start = useGuidedDay(initial, day);
      const completed = finishCoachStage(
        step(start, day + "-1-" + crypto.randomUUID()),
        day,
        0,
      );
      const advanced = finishCoachStage(
        step(completed, day + "-2-" + crypto.randomUUID()),
        day,
        1,
      );
      const parallel = step(start, day + "-1-" + crypto.randomUUID());
      const result = await planChanges(
        rows(advanced),
        rows(parallel),
        {},
        language,
      );
      expect(result.conflicts).toContain(key);
      for (const choice of ["local", "remote"] as const) {
        const decided = await planChanges(
          rows(advanced),
          rows(parallel),
          {},
          language,
          choice,
        );
        const restored = loadCoach(
          { getItem: () => decided.rows.get(key)! },
          language,
        )!;
        expect(restored.training?.attempts).toEqual(
          (choice === "local" ? advanced : parallel).training?.attempts,
        );
        if (choice === "local")
          expect(() => finishCoachStage(restored, day, 2)).toThrow();
      }
    },
  );
  // Two older devices could allocate the same ordinal while both were offline.
  // Never silently change the assessment for such an ID.
  test(
    language +
      " a colliding legacy answer requires review and distinct same-day attempts are retained",
    async () => {
      const day = "2026-12-22",
        id = day + "-1";
      const make = (
        id: string,
        outcome: "error" | "match",
      ): typeof initial => ({
        ...initial,
        training: {
          attempts: [
            {
              id,
              day,
              taskId: language + "-sample",
              phase: "first",
              mode: "text",
              assisted: false,
              latencyMs: null,
              durationMs: null,
              outcome,
            },
          ],
          minutes: {},
          timer: false,
        },
      });
      const local = rows(make(id, "error")),
        remote = rows(make(id, "match"));
      const base = await hashes(rows(initial));
      const reviewed = await planChanges(local, remote, base, language);
      expect(reviewed.conflicts).toContain(key);
      expect(reviewed.rows.get(key)).toBe(local.get(key));
      const resolved = await planChanges(
        local,
        remote,
        base,
        language,
        "local",
      );
      expect(
        JSON.parse(resolved.rows.get(key)!).training.attempts[0].outcome,
      ).toBe("error");
      // Separate tasks at the same stage remain independent.
      const independent = make(day + "-2", "match");
      independent.training!.attempts[0]!.taskId = language + "-other";
      const distinct = await planChanges(
        local,
        rows(independent),
        base,
        language,
      );
      expect(
        JSON.parse(distinct.rows.get(key)!).training.attempts,
      ).toHaveLength(2);
    },
  );
  // A deliberate day plan is a preference even when the learner has not typed yet.
  test(
    language + " an explicit daily plan cannot change silently",
    async () => {
      const day = "2026-12-22";
      const local = rows(useGuidedDay(initial, day)),
        remote = rows({
          ...initial,
          days: { [day]: { plan: "regular10", done: [] } },
        });
      expect(
        (await planChanges(local, remote, await hashes(local), language))
          .conflicts,
      ).toContain(key);
    },
  );
  // Another device may already have deleted the copy. Never resurrect its old code.
  test(
    language +
      " probes a failed setup before retry and never recreates a deleted established copy",
    async () => {
      const db = store(),
        calls: string[] = [],
        tokens = new Set<string>();
      let read = 0;
      const client = createProgressSync(language, {
        db,
        path: () => "/",
        editing: () => false,
        refresh: () => {},
        send: async (token, body) => {
          tokens.add(token);
          calls.push(body.action);
          if (body.action === "read") {
            if (!read++) throw new TypeError("timeout");
            throw new SyncFailure("missing");
          }
          if (calls.length === 1) throw new TypeError("timeout");
          return { etag: "created" };
        },
      });
      await client.create();
      await client.sync();
      expect(calls).toEqual(["create", "read"]);
      await client.sync();
      expect(client.state().status).toBe("missing");
      expect(calls).toEqual(["create", "read", "read"]);
      await client.create();
      expect(client.state().status).toBe("ready");
      await client.sync();
      expect(client.state().status).toBe("missing");
      expect(calls).toEqual([
        "create",
        "read",
        "read",
        "read",
        "create",
        "read",
      ]);
      expect(tokens.size).toBe(2);
    },
  );
  // Stage boundaries index the full diary, so another day's inserted attempts must shift them.
  test(
    language +
      " independent coach days retain time, evidence and completion boundaries",
    async () => {
      const branch = (day: string, id: string, n: number) => {
        const state = trackCoachTime(useGuidedDay(initial, day), day, 0, n);
        state.training = {
          timer: false,
          minutes: { [day]: 1 },
          attempts: [
            {
              id,
              day,
              taskId: language + "-sample",
              phase: "first",
              outcome: "error",
              mode: "text",
              assisted: false,
              durationMs: null,
              latencyMs: null,
            },
          ],
        };
        return finishCoachStage(state, day, 0);
      };
      const a = branch("2026-12-22", "a", 121),
        b = branch("2026-12-23", "b", 70);
      const base = await hashes(rows(initial));
      const result = await planChanges(rows(b), rows(a), base, language);
      expect(result.conflicts).toEqual([]);
      const merged = loadCoach(
        { getItem: () => result.rows.get(key)! },
        language,
      )!;
      expect(merged.days["2026-12-22"]?.elapsed?.[0]).toBe(121);
      expect(merged.days["2026-12-23"]?.elapsed?.[0]).toBe(70);
      expect(merged.training?.attempts.map((v) => v.outcome)).toEqual([
        "error",
        "error",
      ]);
      expect(merged.days["2026-12-23"]?.boundaries).toEqual([2]);
      // Choosing conflicting settings must not also discard unrelated practice days.
      b.prefs = { ...b.prefs, goal: "updated" };
      expect(
        (await planChanges(rows(a), rows(b), base, language)).conflicts,
      ).toContain(key);
      const decided = await planChanges(
        rows(a),
        rows(b),
        base,
        language,
        "local",
      );
      expect(Object.keys(JSON.parse(decided.rows.get(key)!).days)).toHaveLength(
        2,
      );
    },
  );
  // Simulate process loss after a server commit and a separate offline edit away from Home.
  for (const interrupted of [true, false])
    test(
      language +
        (interrupted
          ? " interrupted pairing reuses the saved code"
          : " remembers an offline Studio path"),
      async () => {
        const db = store(),
          calls: string[] = [];
        let path = "/coach",
          payload = "",
          offline = false;
        db.setItem(key, JSON.stringify(initial));
        const device = () =>
          createProgressSync(language, {
            db,
            path: () => path,
            editing: () => false,
            refresh: () => {},
            send: async (_, body) => {
              if (offline) throw new TypeError("offline");
              calls.push(body.action);
              if (body.action === "create") {
                payload = body.payload;
                if (interrupted)
                  throw new DOMException("timeout", "AbortError");
              }
              if (body.action === "write") payload = body.payload;
              return { etag: "1", payload };
            },
          });
        const first = device();
        await first.create();
        expect(first.code()).toHaveLength(32);
        const next = device();
        if (interrupted) {
          expect(next.state().status).not.toBe("ready");
          await next.create();
          expect(next.code()).toBe(first.code());
          expect(calls).toEqual(["create", "read"]);
          return;
        }
        path = "/studio?resume=sample";
        db.setItem(
          "automaticity:v2:" + language + ":studio-draft:sample",
          JSON.stringify({
            version: 1,
            language,
            topicId: "sample",
            transcript: "test",
            reviewRequired: true,
          }),
        );
        offline = true;
        await next.sync();
        offline = false;
        path = "/";
        const home = device();
        await home.sync();
        expect(home.state().resume).toBe("/studio?resume=sample");
        expect(
          JSON.parse(
            await openProgress(await pairKeys(home.code(), language), payload),
          ).route,
        ).toBe("/studio?resume=sample");
      },
    );
}
test("a missing remote level never clears an explicit choice", async () => {
  const a = new Map([[pref + "level", "B1"]]);
  expect(
    (await planChanges(a, new Map(), await hashes(a), "de")).conflicts.length,
  ).toBe(1);
});

test("imported coach state with private fields cannot enter sync", () => {
  const db = store();
  db.setItem(
    coach,
    JSON.stringify({ ...JSON.parse(sample()), apiKey: "private" }),
  );
  expect(() => collectProgress(db, "de")).toThrow();
  db.setItem(
    coach,
    JSON.stringify({
      ...JSON.parse(sample()),
      extra: { audioBase64: "private" },
    }),
  );
  expect(() => collectProgress(db, "de")).toThrow();
});

test("studio transcripts resume with their review flag", () => {
  const db = store();
  const key = pref + "studio-draft:topic";
  const doc = JSON.stringify({
    version: 1,
    language: "de",
    topicId: "topic",
    transcript: "Hallo",
    reviewRequired: true,
  });
  db.setItem(key, doc);
  expect(readRows([...collectProgress(db, "de")], "de").get(key)).toBe(doc);
  expect(() => readRows([[key, doc.replace('"de"', '"en"')]], "de")).toThrow();
});
test("stale legacy tabs cannot erase immutable attempts", async () => {
  const key = "legacy:de:attempts:1",
    existing = new Map([[key, "answer"]]);
  expect(
    (await planChanges(new Map(), existing, await hashes(existing), "de")).rows,
  ).toEqual(existing);
});
test("a locally selected English lab topic needs consent before being switched", async () => {
  const key = "english-automaticity:grammar-progress:v2",
    a = new Map([[key, '{"activeTopic":"First","completed":["a"]}']]),
    b = new Map([[key, '{"activeTopic":"Next","completed":["b"]}']]);
  expect((await planChanges(a, b, await hashes(a), "en")).conflicts).toContain(
    key,
  );
  expect(
    JSON.parse(
      (await planChanges(a, b, await hashes(a), "en", "local")).rows.get(key)!,
    ),
  ).toEqual({ activeTopic: "First", completed: ["a", "b"] });
});

test("typing during an upload never conflicts with the acknowledged update", async () => {
  const db = store();
  let payload = "",
    i = 0;
  const client = createProgressSync("de", {
    db,
    path: () => "/coach",
    editing: () => false,
    refresh: () => {},
    send: async (_, body) => {
      if (body.action === "create" || body.action === "write") {
        payload = body.payload;
        i++;
        if (i === 2) db.setItem(draft, write("ab"));
      }
      return { etag: String(i), payload };
    },
  });
  await client.create();
  db.setItem(draft, write("a"));
  await client.sync();
  await client.sync();
  expect(client.state().status).toBe("ready");
  expect(i).toBe(3);
  expect(db.getItem(draft)).toBe(write("ab"));
});
// A response can disappear after a successful write. A subsequent local edit
// is newer than that acknowledged payload, not a simultaneous remote change.
test("reopening after a lost write response retains a newer draft without a false conflict", async () => {
  const db = store();
  let payload = "",
    revision = 0;
  const device = () =>
    createProgressSync("de", {
      db,
      path: () => "/grammar",
      editing: () => false,
      refresh: () => {},
      send: async (_, body) => {
        if (body.action === "create" || body.action === "write") {
          payload = body.payload;
          if (++revision === 2) throw new TypeError("lost reply");
        }
        return { etag: String(revision), payload };
      },
    });
  const first = device();
  await first.create();
  db.setItem(draft, write("first edit"));
  await first.sync();
  db.setItem(draft, write("second edit"));
  const second = device();
  await second.sync();
  expect(second.state().status).toBe("ready");
  expect(revision).toBe(3);
  expect(db.getItem(draft)).toBe(write("second edit"));
});
test("resume links keep only a matching Studio draft topic, never external URLs", () => {
  const rows = new Map([
    [
      pref + "studio-draft:topic",
      JSON.stringify({
        version: 1,
        language: "de",
        topicId: "topic",
        transcript: "Hallo",
        reviewRequired: true,
      }),
    ],
  ]);
  expect(
    resumeLink(rows, "de", "/studio?resume=topic&return=https://example.com"),
  ).toBe("/studio?resume=topic");
  expect(resumeLink(rows, "de", "/studio?resume=missing")).toBe("/studio");
  expect(resumeLink(new Map(), "en", "/integrated-skills")).toBe(
    "/integrated-skills",
  );
});

test("German grammar resume allows bounded lesson and exercise coordinates only", () => {
  const path = "/grammatik?unit=41&exercise=2";
  expect(
    resumeLink(new Map(), "de", path + "&return=https://example.com"),
  ).toBe(path);
  expect(resumeLink(new Map(), "de", "/grammatik?unit=-1&exercise=2")).toBe(
    "/grammatik",
  );
  expect(resumeLink(new Map(), "en", path)).toBeNull();
});

test("integrated skills advances automatically only with evidence for the current step", async () => {
  const k = "legacy:en:integratedSkills:active";
  const step =
    "legacy:en:integratedSkills:a1-introductions%3Alistening%3Aunderstand%3Acontent-20261222";
  const old = {
    activeLevel: "A1",
    activeUnitId: "a1-introductions",
    activeSkill: "listening",
    activeStep: 0,
  };
  const local = new Map([[k, JSON.stringify(old)]]);
  const cloud = new Map([[k, JSON.stringify({ ...old, activeStep: 1 })]]);
  expect(
    (await planChanges(local, cloud, await hashes(local), "en")).conflicts,
  ).toContain(k);
  cloud.set(step, JSON.stringify({ completedAt: "2026-12-22T11:00:00Z" }));
  const result = await planChanges(local, cloud, await hashes(local), "en");
  expect(result.conflicts).toEqual([]);
  expect(result.rows).toEqual(cloud);
});

for (const language of ["en", "de"] as const) {
  const prefix = `automaticity:v2:${language}:`;
  test(`${language}: a silently dropped sync write rolls back the batch`, () => {
    const db = store();
    const d = prefix + "grammar-draft:qa",
      level = prefix + "level";
    db.setItem(d, write("original"));
    db.setItem(level, "A1");
    const before = collectProgress(db, language),
      next = new Map(before);
    next.set(d, write("incoming"));
    next.set(level, "B2");
    const set = db.setItem;
    db.setItem = (k, v) => {
      if (k !== level) set(k, v);
    };
    expect(() => writeChanges(db, before, next, language)).toThrow();
    expect(db.getItem(d)).toBe(write("original"));
    expect(db.getItem(level)).toBe("A1");
  });
  test(`${language}: a silently dropped sync removal is not reported as applied`, () => {
    const db = store();
    const d = prefix + "grammar-draft:qa",
      level = prefix + "level";
    db.setItem(d, write("original"));
    db.setItem(level, "A1");
    const before = collectProgress(db, language),
      next = new Map(before);
    next.set(d, write("incoming"));
    next.delete(level);
    const remove = db.removeItem;
    db.removeItem = (k) => {
      if (k !== level) remove(k);
    };
    expect(() => writeChanges(db, before, next, language)).toThrow();
    expect(db.getItem(d)).toBe(write("original"));
    expect(db.getItem(level)).toBe("A1");
  });
  test(`${language}: cannot create remote pairing if the local recovery code was not retained`, async () => {
    const db = store(),
      key = connectionKey(language),
      calls: string[] = [];
    const set = db.setItem;
    db.setItem = (k, v) => {
      if (k !== key) set(k, v);
    };
    const client = createProgressSync(language, {
      db,
      path: () => "/",
      editing: () => false,
      refresh: () => {},
      send: async (_bearer, body) => {
        calls.push(body.action);
        return { etag: '"qa"' };
      },
    });
    await client.create();
    expect(calls).toEqual([]);
    expect(db.getItem(key)).toBeNull();
    expect(client.state().status).not.toBe("ready");
  });
  for (const action of [
    "reveal",
    "unlink",
    "recheck",
    "retry",
    "edit",
  ] as const) {
    test(`${language}: lost storage access during ${action} keeps pairing data private and recoverable`, async () => {
      const db = store(),
        key = connectionKey(language),
        read = db.getItem,
        remove = db.removeItem,
        calls: string[] = [];
      let blocked = false;
      db.getItem = (k) => {
        if (blocked && k === key)
          throw new DOMException("Denied", "SecurityError");
        return read(k);
      };
      const client = createProgressSync(language, {
        db,
        path: () => "/",
        editing: () => false,
        refresh: () => {},
        send: async (_bearer, body) => {
          calls.push(body.action);
          if (action === "retry" && body.action === "read") {
            blocked = true;
            throw new SyncFailure("retry");
          }
          return { etag: '"qa"' };
        },
      });
      await client.create();
      const saved = read(key);
      expect(saved).toBeTruthy();
      const pairedCode = client.code();
      expect(pairedCode).toHaveLength(32);
      if (action === "recheck") {
        db.removeItem = () => {
          blocked = true;
        };
      } else if (action === "retry") {
        await client.sync();
      } else blocked = true;
      if (action === "edit") {
        expect(client.changed()).toBe(false);
        expect(calls).toEqual(["create"]);
      }
      if (action === "reveal") expect(client.code()).toBe("");
      if (action === "unlink" || action === "recheck") client.disconnect();
      expect(client.state().status).toBe("error");
      expect(read(key)).toBe(saved);
      expect(client.code()).toBe("");
      client.restore();
      expect(client.state().status).toBe("error");
      expect(client.state().connected).toBe(true);
      blocked = false;
      if (action === "unlink" || action === "recheck") {
        await client.sync();
        expect(calls).toEqual(["create"]);
        db.removeItem = remove;
        client.disconnect();
        expect(client.state().status).toBe("off");
        expect(read(key)).toBeNull();
      } else {
        client.restore();
        expect(client.code()).toBe(pairedCode);
        expect(client.state().status).toBe("ready");
      }
    });
  }
  test(`${language}: an unretained unlink does not report off or continue synchronization`, async () => {
    const db = store(),
      key = connectionKey(language),
      calls: string[] = [];
    const client = createProgressSync(language, {
      db,
      path: () => "/",
      editing: () => false,
      refresh: () => {},
      send: async (_bearer, body) => {
        calls.push(body.action);
        return { etag: '"qa"' };
      },
    });
    await client.create();
    expect(client.state().status).toBe("ready");
    const remove = db.removeItem;
    db.removeItem = (k) => {
      if (k !== key) remove(k);
    };
    client.disconnect();
    expect(client.state().status).toBe("error");
    expect(db.getItem(key)).not.toBeNull();
    const callsBefore = [...calls];
    await client.sync();
    expect(calls).toEqual(callsBefore);
    db.removeItem = remove;
    client.disconnect();
    expect(client.state().status).toBe("off");
    expect(db.getItem(key)).toBeNull();
  });
}

for (const language of ["en", "de"] as const) {
  const key = `automaticity:v2:${language}:studio-draft:qa`;
  const version = (transcript: string, reviewRequired = false) => ({
    transcript,
    reviewRequired,
  });
  const row = (active: string, archives: ReturnType<typeof version>[] = []) =>
    JSON.stringify({
      version: 1,
      language,
      topicId: "qa",
      ...version(active),
      ...(archives.length ? { conflictVersions: archives } : {}),
    });
  test(`${language}: studio recovery archive is portable but arbitrary fields are rejected`, () => {
    const db = store();
    const original = row("active", [version("other", true)]);
    db.setItem(key, original);
    expect(
      readRows([...collectProgress(db, language)], language).get(key),
    ).toBe(original);
    const invalid = JSON.parse(original);
    invalid.conflictVersions[0].audioData = "unexpected";
    expect(() =>
      readRows([[key, JSON.stringify(invalid)]], language),
    ).toThrow();
  });
  test(`${language}: same active studio draft combines both archives`, async () => {
    const local = new Map([[key, row("active", [version("left")])]]),
      remote = new Map([[key, row("active", [version("right", true)])]]);
    const result = await planChanges(local, remote, {}, language);
    expect(result.conflicts).toEqual([]);
    expect(JSON.parse(result.rows.get(key)!).conflictVersions).toEqual([
      version("left"),
      version("right", true),
    ]);
  });
  test(`${language}: a one-sided studio edit keeps archive from the unchanged device`, async () => {
    const local = new Map([
        [key, row("active before", [version("original conflict")])],
      ]),
      remote = new Map([[key, row("active after")]]);
    const result = await planChanges(
      local,
      remote,
      await hashes(local),
      language,
    );
    expect(result.conflicts).toEqual([]);
    const doc = JSON.parse(result.rows.get(key)!);
    expect(doc.transcript).toBe("active after");
    expect(doc.conflictVersions).toEqual([version("original conflict")]);
  });
  test(`${language}: divergent studio drafts need a decision and both remain recoverable after it`, async () => {
    const local = new Map([
        [key, row("local text", [version("local archive")])],
      ]),
      remote = new Map([
        [key, row("remote text", [version("remote archive")])],
      ]);
    expect(
      (await planChanges(local, remote, {}, language)).conflicts,
    ).toContain(key);
    for (const choice of ["local", "remote"] as const) {
      const r = await planChanges(local, remote, {}, language, choice);
      const doc = JSON.parse(r.rows.get(key)!);
      expect(doc.transcript).toBe(choice + " text");
      expect(doc.conflictVersions.map((v) => v.transcript)).toContain(
        choice === "local" ? "remote text" : "local text",
      );
      expect(doc.conflictVersions.map((v) => v.transcript)).toContain(
        "local archive",
      );
      expect(doc.conflictVersions.map((v) => v.transcript)).toContain(
        "remote archive",
      );
    }
  });
  test(`${language}: disappearing studio row with archived text requires review in both directions`, async () => {
    const existing = new Map([[key, row("active", [version("archive")])]]),
      missing = new Map<string, string>(),
      base = await hashes(existing);
    expect(
      (await planChanges(existing, missing, base, language)).conflicts,
    ).toContain(key);
    expect(
      (await planChanges(missing, existing, base, language)).conflicts,
    ).toContain(key);
  });
}

for (const language of ["en", "de"] as const) {
  test(`${language}: encrypted paired devices preserve and recover both Studio archive branches`, async () => {
    const key = `automaticity:v2:${language}:studio-draft:qa`;
    const v = (transcript: string, reviewRequired = false) => ({
      transcript,
      reviewRequired,
    });
    const doc = (active: string, conflictVersions: ReturnType<typeof v>[]) =>
      JSON.stringify({
        version: 1,
        language,
        topicId: "qa",
        ...v(active),
        conflictVersions,
      });
    let rev = 0,
      payload = "",
      token = "";
    const device = () => {
      const db = store();
      const client = createProgressSync(language, {
        db,
        path: () => "/studio?resume=qa",
        editing: () => false,
        refresh: () => {},
        send: async (secret, body) => {
          if (body.action === "create") {
            token = secret;
            payload = body.payload;
            rev++;
          }
          expect(secret).toBe(token);
          if (body.action === "write") {
            expect(body.etag).toBe(String(rev));
            payload = body.payload;
            rev++;
          }
          return { etag: String(rev), payload };
        },
      });
      return { db, client };
    };
    const first = device(),
      second = device();
    first.db.setItem(key, doc("original", [v("first saved alternate", true)]));
    await first.client.create();
    expect(first.client.state().status).toBe("ready");
    await second.client.join(first.client.code());
    expect(second.db.getItem(key)).toBe(first.db.getItem(key));
    first.db.setItem(
      key,
      doc("original", [
        v("first saved alternate", true),
        v("left independent"),
      ]),
    );
    second.db.setItem(
      key,
      doc("original", [
        v("first saved alternate", true),
        v("right independent"),
      ]),
    );
    await second.client.sync();
    await first.client.sync();
    await second.client.sync();
    expect(first.client.state().status).toBe("ready");
    expect(second.client.state().status).toBe("ready");
    for (const device of [first, second]) {
      const items = JSON.parse(device.db.getItem(key)!).conflictVersions;
      expect(items.map((x) => x.transcript).sort()).toEqual([
        "first saved alternate",
        "left independent",
        "right independent",
      ]);
    }
    for (const text of [
      "first saved alternate",
      "left independent",
      "right independent",
    ])
      expect(payload).not.toContain(text);
  });
}
