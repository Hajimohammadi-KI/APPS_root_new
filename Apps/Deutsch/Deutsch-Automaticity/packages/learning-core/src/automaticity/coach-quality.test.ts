import { placementBank } from "./placement-bank";
import { test, expect } from "bun:test";
import { coachBank } from "./coach-bank";
import { coachReport, train, currentQuestion } from "./coach-diary";
import { assessCoach } from "./coach-policy";
import {
  createCoach,
  finishCoachStage,
  loadCoach,
  type CoachState,
} from "./daily-coach";

const day = "2026-12-22";
for (const language of ["de", "en"] as const) {
  const de = language === "de";
  const base = createCoach(language, day, {
    minutes: 45,
    goal: "Test",
    deadline: "2027-01-19",
    time: "16:00",
    available: 250,
    starter: false,
  });
  const question = (s: CoachState) => currentQuestion(s, day, coachBank).task;
  const take = (s: CoachState, text: string) =>
    train(s, day, coachBank, question(s).id, {
      mode: "text",
      text,
      latencyMs: null,
    });
  // The first production task must address the diagnosed subskill even when other tasks share its broad skill.
  test(language + " retains exact diagnostic target on reload", () => {
    const target = language + "-order-work";
    const s = loadCoach(
      { getItem: () => JSON.stringify({ ...base, placementSkill: target }) },
      language,
    )!;
    expect(question(s).id).toBe(target);
    expect(question({ ...base, placementSkill: "order" }).skill).toBe("order");
  });
  // Optional words belong in specific slots. Simply stripping them would also approve broken syntax.
  test(
    language + " preserves optional words and rejects misplaced words",
    () => {
      const t = question(base);
      const right = de
        ? "Dann können wir jetzt den Fehler finden."
        : "Then we can now find the error.";
      const wrong = de
        ? "Dann wir können jetzt den Fehler finden."
        : "Then we the error can find now.";
      expect(assessCoach(t, right)).toBe("match");
      expect(assessCoach(t, wrong)).toBe("error");
      expect(
        assessCoach(
          t,
          de
            ? "Dann können wir den jetzt Fehler finden."
            : "Then we can find the now error.",
        ),
      ).not.toBe("match");
      expect(
        assessCoach(
          t,
          de
            ? "Dann könnten wir jetzt den Fehler finden."
            : "Then we cannot now find the error.",
        ),
      ).not.toBe("match");
      expect(assessCoach(t, right, "speech")).toBe("unrated");
      expect(assessCoach(t, right + " " + wrong)).not.toBe("match");
      expect(currentQuestion(take(base, wrong), day, coachBank).phase).toBe(
        "retry",
      );
    },
  );
  // Separate devices can submit the same answer at the same sequence number.
  test(language + " independent offline attempts have different IDs", () => {
    const attempt = () =>
      take(base, question(base).answer).training?.attempts[0]?.id;
    expect(attempt()).not.toBe(attempt());
  });
  // Placeholders previously opened every stage without any production at all.
  test(
    language +
      " rejects placeholder text without throwing away legitimate attempts",
    () => {
      for (const value of [
        "x",
        "...",
        "123",
        "aaaaaaaaa",
        "x x x",
        "test test test",
        "🤷‍♀️",
      ])
        expect(() => take(base, value)).toThrow();
      expect(() => take(base, de ? "Ich weiß." : "I know.")).not.toThrow();
    },
  );
  // A conversational follow-up can use a broad cue, never a saved sentence or a grammar score.
  test(language + " keeps only the cue when resuming speech practice", () => {
    const stage = finishCoachStage(take(base, question(base).answer), day, 0);
    const free = finishCoachStage(take(stage, question(stage).answer), day, 1);
    const answer = de
      ? "Ich bin unsicher, ob das Beispiel privat ist."
      : "I'm not sure whether this example is private.";
    // Temporal als and the question particle denn must not trigger irrelevant follow-ups.
    if (de)
      for (const phrase of [
        "Als ich ankam, war die Prüfung vorbei.",
        "Was bedeutet das denn?",
      ])
        expect(
          take(free, phrase).training?.attempts.at(-1)?.cue,
        ).toBeUndefined();
    const saved = take(free, answer);
    expect(JSON.stringify(saved)).not.toContain(answer);
    expect(
      loadCoach(
        { getItem: () => JSON.stringify(saved) },
        language,
      )?.training?.attempts.at(-1),
    ).toMatchObject({
      cue: "uncertain",
      conversation: true,
      outcome: "unrated",
    });
    const tampered = JSON.parse(JSON.stringify(saved));
    tampered.training.attempts.at(-1).cue = answer;
    expect(() =>
      loadCoach({ getItem: () => JSON.stringify(tampered) }, language),
    ).toThrow();
  });
  // A month of independent work is distinct from activity, transcription, or merely seeing a prompt.
  test(language + " counts only observed work in rolling reports", () => {
    const open = take(
      base,
      de ? "Das ist mein eigener Satz." : "This is my own sentence.",
    );
    expect(coachReport(open, day, coachBank)).toMatchObject({
      phrases: [],
      newWords: [],
      independent: 0,
      unrated: 1,
    });
    const valid = take(base, question(base).answer);
    expect(coachReport(valid, "2026-12-29", coachBank)).toMatchObject({
      windows: { week: { count: 0 }, month: { count: 1, matches: 1, days: 1 } },
    });
    expect(
      coachReport(valid, "2027-01-21", coachBank).windows.month.count,
    ).toBe(0);
  });
}

// A daily report must use the same reviewed example as the feedback, without retaining raw text.
test("the report preserves the verified modifier, not arbitrary input", () => {
  const base = createCoach("de", day, {
    minutes: 45,
    goal: "Test",
    deadline: "2027-01-19",
    time: "16:00",
    available: 250,
    starter: false,
  });
  const saved = train(base, day, coachBank, "de-order-study", {
    mode: "text",
    text: "Dann wir können jetzt den Fehler finden.",
    latencyMs: null,
  });
  expect(coachReport(saved, day, coachBank).errors[0]?.task.answer).toBe(
    "Dann können wir jetzt den Fehler finden.",
  );
  expect(JSON.stringify(saved)).not.toContain("Fehler finden");
});

// A familiar transfer exercise is repetition, even if the scheduler calls its phase transfer again.
test("repeating the same situation cannot increase transfer counts", () => {
  const base = createCoach("en", day, {
    minutes: 45,
    goal: "Test",
    deadline: "2027-01-19",
    time: "16:00",
    available: 250,
    starter: false,
  });
  const state = train(base, day, coachBank, "en-order-study", {
    mode: "text",
    text: "Then we can find the error.",
    latencyMs: null,
  });
  const attempt = state.training!.attempts[0]!;
  const other = {
    ...attempt,
    taskId: "en-order-work",
    phase: "transfer" as const,
    id: "first-work",
  };
  const later = { ...other, day: "2026-12-23", id: "second-work" };
  const replay = {
    ...state,
    training: { ...state.training!, attempts: [attempt, other, later] },
  };
  expect(coachReport(replay, later.day, coachBank).windows.week.transfers).toBe(
    1,
  );
});

// A C1 mistake can be an individual repair target without making C1 the ongoing practice band.
for (const lang of ["en", "de"] as const)
  test(
    lang + " keeps the mixed check's B band after addressing its advanced gap",
    () => {
      const dayState = createCoach(
        lang,
        day,
        {
          minutes: 45,
          goal: "Test",
          deadline: "2027-01-19",
          time: "16:00",
          available: 250,
          starter: false,
        },
        lang + "-embedding-study",
        "B",
      );
      let s = dayState;
      for (let i = 0; i < 2; i++) {
        const task = currentQuestion(s, day, coachBank).task;
        expect(task.skill).toBe("embedding");
        s = train(s, day, coachBank, task.id, {
          mode: "text",
          text: lang === "de" ? "Ich weiß es nicht." : "I do not know how.",
          latencyMs: null,
        });
      }
      // The placement catalog is authoritative even when older prompts omit the band from their title.
      const selected = currentQuestion(s, day, coachBank).task;
      expect(
        placementBank[lang].some(
          (item) => item.taskId === selected.id && item.level.startsWith("B"),
        ),
      ).toBe(true);
    },
  );
