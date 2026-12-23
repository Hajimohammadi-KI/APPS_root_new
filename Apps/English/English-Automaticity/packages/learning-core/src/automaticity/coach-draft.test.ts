import { test, expect } from "bun:test";
import * as core from "./index";
const day = "2026-12-22";
for (const language of ["en", "de"] as const) {
  test(
    language +
      " resumes the same spontaneous text turn without recording speech or awarding attempts",
    () => {
      const data = new Map<string, string>();
      const store = {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => data.set(key, value),
        removeItem: (key: string) => data.delete(key),
      };
      let state = core.createCoach(language, day, {
        deadline: "2027-01-21",
        goal: "Test",
        time: "12:00",
        available: 250,
        starter: false,
        minutes: 45,
      });
      for (const stage of [0, 1]) {
        const task = core.currentQuestion(state, day, core.coachBank).task;
        state = core.train(state, day, core.coachBank, task.id, {
          mode: "text",
          text: task.answer,
          latencyMs: null,
        });
        state = core.finishCoachStage(state, day, stage);
      }
      expect(core.guidedSession(state, day).activity).toBe("spontaneous");
      core.saveCoach(store, null, state);
      const slot = core.coachDraftSlot(store, state, day);
      slot.write(state, "A thought…", true, false);
      const fresh = core.coachDraftSlot(store, state, day);
      expect(fresh.draft).toMatchObject({
        round: 0,
        text: "A thought…",
        pasted: true,
        assisted: false,
        latencyMs: null,
      });
      expect(core.loadCoach(store, language)).toEqual(state);
      const key = "automaticity:v2:" + language + ":coach-draft";
      for (const delta of [
        { round: -1 },
        { round: 0.1 },
        { round: undefined },
        { assisted: true },
        { durationMs: 1000 },
      ])
        expect(() =>
          core.readCoachDraft(
            JSON.stringify({ ...fresh.draft, ...delta }),
            language,
          ),
        ).toThrow();
      const current = store.getItem(key)!;
      expect(JSON.parse(current).sequence).toBe("recall-v1");
      // A five-turn draft is recoverable, but it no longer belongs to the new question.
      const legacy = JSON.parse(current);
      delete legacy.sequence;
      store.setItem(key, JSON.stringify(legacy));
      expect(core.coachDraftSlot(store, state, day).draft).toMatchObject({
        text: "A thought…",
      });
      expect(core.coachDraftSlot(store, state, day).differentPrompt).toBeTrue();
      expect(() =>
        core.readCoachDraft(
          JSON.stringify({ ...legacy, sequence: "invalid" }),
          language,
        ),
      ).toThrow();
      store.setItem(key, current);
      expect(
        core.coachDraftSlot(store, state, day).differentPrompt,
      ).toBeFalse();
      store.setItem(key, JSON.stringify({ ...fresh.draft, round: 1 }));
      expect(core.coachDraftSlot(store, state, day).draft).toBeNull();
      store.setItem(key, current);
      const next = core.train(state, day, core.coachBank, fresh.draft!.taskId, {
        mode: "text",
        text: fresh.draft!.text,
        pasted: true,
        latencyMs: null,
      });
      expect(next.training?.attempts.at(-1)).toMatchObject({
        mode: "text",
        conversation: true,
        outcome: "unrated",
        durationMs: null,
        latencyMs: null,
        assisted: true,
      });
      expect(core.coachDraftSlot(store, next, day).draft).toBeNull();
      expect(
        fresh.confirm(() => {
          core.saveCoach(store, state, next);
          return true;
        }),
      ).toBe(true);
      expect(store.getItem(key)).toBeNull();
    },
  );
  test(
    language +
      " resumes typed coach drafts only at the same stage, preserves evidence and protects newer edits",
    () => {
      const data = new Map<string, string>();
      const store = {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, v: string) => data.set(key, v),
        removeItem: (key: string) => data.delete(key),
      };
      const state = core.createCoach(language, day, {
        deadline: "2027-01-21",
        goal: "Test",
        time: "12:00",
        available: 250,
        starter: false,
        minutes: 45,
      });
      core.saveCoach(store, null, state);
      const slot = () => core.coachDraftSlot(store, state, day);
      const a = slot(),
        b = slot();
      a.write(state, "A sentence…", true, true);
      const raw = store.getItem(
        "automaticity:v2:" + language + ":coach-draft",
      )!;
      const draft = core.readCoachDraft(raw, language);
      expect(slot().draft).toEqual(draft);
      expect(draft).toMatchObject({
        text: "A sentence…",
        assisted: true,
        pasted: true,
        latencyMs: null,
      });
      expect(core.coachDraftSlot(store, state, "2026-12-23").draft).toBeNull();
      expect(() => b.write(state, "stale", false, false)).toThrow();
      expect(() => b.confirm(() => true)).toThrow();
      expect(a.confirm(() => false)).toBe(false);
      expect(slot().draft).toEqual(draft);
      for (const delta of [
        { audio: "bytes" },
        { day: "2026-02-31" },
        { stage: -1 },
        { attempts: 0.1 },
        { pasted: 1 },
        { assisted: 1 },
        { text: "a".repeat(2001) },
        { latencyMs: 1 },
        { phase: "impossible" },
        { taskId: "invalid" },
      ]) {
        expect(() =>
          core.readCoachDraft(JSON.stringify({ ...draft, ...delta }), language),
        ).toThrow();
      }
      expect(() =>
        core.readCoachDraft(raw, language === "en" ? "de" : "en"),
      ).toThrow();
      expect(() => core.readCoachDraft("!", language)).toThrow();
      const updated = core.train(state, day, core.coachBank, draft.taskId, {
        mode: "text",
        text: draft.text,
        pasted: true,
        latencyMs: null,
      });
      expect(core.coachDraftSlot(store, updated, day).draft).toBeNull();
      expect(
        a.confirm(() => {
          core.saveCoach(store, state, updated);
          return true;
        }),
      ).toBe(true);
      expect(slot().draft).toBeNull();
      expect(() => a.write(state, "expired", false, false)).toThrow();
      const legacy: core.CoachState = {
        ...state,
        days: { [day]: { plan: "regular10", done: [0] } },
      };
      core.saveCoach(store, updated, legacy);
      expect(core.guidedSession(legacy, day).activity).toBeUndefined();
      core
        .coachDraftSlot(store, legacy, day)
        .write(legacy, "Legacy", false, false);
      expect(core.coachDraftSlot(store, legacy, day).draft?.text).toBe(
        "Legacy",
      );
    },
  );
}
