import { test, expect } from "bun:test";
import {
  createCoach,
  addDays,
  saveCoach,
  loadCoach,
  coachDay,
  type CoachState,
} from "./daily-coach";
import {
  sentenceTopics,
  sentencePick,
  trySentence,
  sentenceOptions,
} from "./sentence-practice";
import { buildCorrectionFeedback } from "../correction-feedback";
import { linkWords } from "../connector-vocabulary";
const date = "2026-12-21";
for (const language of ["en", "de"] as const) {
  const fresh = () =>
    createCoach(language, date, {
      goal: "Speak every day",
      deadline: "2027-03-21",
      time: "09:00",
      available: 250,
      minutes: 30,
      starter: true,
    });
  test(
    language +
      " all ten areas and the word order index are selectable and bilingual",
    () => {
      const sets = sentenceTopics(language);
      expect(sets.filter((s) => s.basic)).toHaveLength(10);
      const ids = new Set<string>();
      const terms = new Set<string>();
      for (const s of sets) {
        expect(s.ruleFa).toMatch(/[آ-ی]/u);
        expect(s.rule.length).toBeGreaterThan(15);
        expect(s.items.length).toBeGreaterThanOrEqual(s.basic ? 3 : 1);
        for (const i of s.items) {
          expect(ids.has(i.id), i.id).toBeFalse();
          ids.add(i.id);
          if (!s.basic) terms.add(i.term);
          expect(i.correct).not.toEqual(i.other);
          expect(i.correct + i.other).not.toMatch(/[{}#@|]|undefined|  /u);
          const options = sentenceOptions(i, date);
          expect(options.slice().sort()).toEqual([i.correct, i.other].sort());
          expect(sentenceOptions(i, date)).toEqual(options);
        }
      }
      for (const list of Object.values(linkWords[language])) {
        for (const term of list.split("|"))
          expect(terms.has(term), "missing " + term).toBeTrue();
      }
    },
  );
  for (const [index, set] of sentenceTopics(language).entries())
    test(`${language} topic ${index}: no correct model triggers its own correction`, () => {
      const conflicts: string[] = [];
      for (const item of set.items) {
        const result = buildCorrectionFeedback({
          language,
          response: item.correct,
          openWriting: true,
          verdict: "not_assessed",
          supportLanguage: "fa",
        });
        if (result.correction || result.spellingChoice)
          conflicts.push(
            item.correct + " → " + (result.correction ?? "spelling"),
          );
      }
      expect(conflicts).toEqual([]);
    });
  test(
    language +
      " only matching options can save progress, with no change to self checks or choices",
    () => {
      const state = fresh();
      let data: string | null = null;
      const storage = {
        getItem: () => data,
        setItem: (_: string, s: string) => {
          data = s;
        },
      };
      saveCoach(storage, null, state);
      expect(loadCoach(storage, language)).toEqual(state);
      const today = sentencePick(state, date, false);
      expect(today.term).toBe(language === "de" ? "Alter" : "Agreement");
      expect(sentencePick(state, addDays(date, 1), false).id).not.toBe(
        today.id,
      );
      expect(sentencePick(state, date, true).id).not.toBe(today.id);
      for (const value of [
        today.other,
        today.correct + " extra",
        "",
        today.correct.toUpperCase(),
      ])
        expect(trySentence(state, date, today.id, value)).toBeNull();
      expect(trySentence(state, date, "unknown", today.correct)).toBeNull();
      expect(trySentence(state, date, "__proto__", today.correct)).toBeNull();
      const next = trySentence(state, date, today.id, today.correct)!;
      expect(next.sentenceWins).toEqual({ [today.id]: date });
      expect(next.prefs).toEqual(state.prefs);
      expect(state.sentenceWins).toBeUndefined();
      expect(coachDay(next, date)).toEqual(coachDay(state, date));
      saveCoach(storage, state, next);
      expect(loadCoach(storage, language)).toEqual(next);
      expect(() => saveCoach(storage, state, next)).toThrow();
      expect(trySentence(next, date, today.id, today.other)).toBeNull();
      expect(
        trySentence(next, addDays(date, 1), today.id, today.correct)
          ?.sentenceWins,
      ).toEqual(next.sentenceWins);
      expect(() =>
        saveCoach(storage, next, {
          ...next,
          sentenceWins: { bad: "yesterday" },
        } as CoachState),
      ).toThrow();
    },
  );
  test(
    language + " each connector and topic can be practised independently",
    () => {
      const state = fresh();
      for (const group of sentenceTopics(language))
        for (const t of group.items) {
          expect(trySentence(state, date, t.id, t.other)).toBeNull();
          expect(
            trySentence(state, date, t.id, t.correct)?.sentenceWins?.[t.id],
          ).toBe(date);
        }
    },
  );

  for (const [index, set] of sentenceTopics(language).entries())
    test(
      language +
        " topic " +
        index +
        ": an ambiguous draft must not receive the other lesson's answer",
      () => {
        const conflicts: string[] = [];
        for (const item of set.items) {
          const r = buildCorrectionFeedback({
            language,
            response: item.other,
            openWriting: true,
            verdict: "not_assessed",
          });
          if (r.correction && r.correction !== item.correct)
            conflicts.push(item.other + " → " + r.correction);
        }
        expect(conflicts).toEqual([]);
      },
    );
}
