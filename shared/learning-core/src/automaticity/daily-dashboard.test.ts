import { expect, test } from "bun:test";
import { dailyDashboard } from "./daily-dashboard";
import { saveReceptiveChoice } from "./receptive-practice";
import {
  appendAutomaticityEvent,
  eventPrefix,
  type LocalStore,
} from "./storage";
import { loadDailyPlan, saveDailyPlan } from "./daily-plan";
import type { AttemptEvent } from "./contracts";
import {
  appendLearningEvidenceBundleToStorage,
  buildAttemptVerticalSlice,
} from "../index";

const now = new Date(2026, 9, 3, 12).toISOString();
test("home includes checked receptive reviews, keeps unchecked choices out, and stays language scoped", () => {
  const saved = store();
  const question = {
    language: "en" as const,
    id: "reading:A1",
    revision: "one",
    title: "A1 · Library opening",
    destination: "/integrated-skills?unit=a1-library&skill=reading",
    prompt: "When does it open?",
    options: [
      { id: "yes", label: "Ten" },
      { id: "no", label: "Nine" },
    ],
    correctId: "yes",
  };
  const at = Date.parse(now);
  saveReceptiveChoice(saved, question, "no", at, false);
  expect(dailyDashboard(saved, "en", now).dueReviews).toBe(0);
  expect(dailyDashboard(saved, "en", now).hasHistory).toBe(false);
  expect(dailyDashboard(saved, "en", now).week.at(-1)?.count).toBe(0);
  saveReceptiveChoice(saved, question, "no", at, true);
  const home = dailyDashboard(saved, "en", now);
  expect(home.hasHistory).toBe(true);
  expect(home.week.at(-1)?.count).toBe(1);
  expect(home.responses).toBe(0);
  expect(dailyDashboard(saved, "de", now).hasHistory).toBe(false);
  expect(dailyDashboard(saved, "en", atDay(-1)).hasHistory).toBe(false);
  const later = dailyDashboard(saved, "en", atDay(10));
  expect(later.hasHistory).toBe(true);
  expect(later.week.every((day) => day.count === 0)).toBe(true);
  expect(home.dueReviews).toBe(1);
  expect(home.receptiveNext?.title).toBe(question.title);
  expect(home.receptiveNext?.href).toContain("/progress#receptive");
  expect(dailyDashboard(saved, "de", now).dueReviews).toBe(0);
  saveReceptiveChoice(saved, question, "yes", at, true);
  const second = dailyDashboard(saved, "en", now);
  expect(second.week.at(-1)?.count).toBe(2);
  expect(second.streak).toBe(1);
  expect(second.responses).toBe(0);
  expect(second.percentage).toBe(0);
  expect(dailyDashboard(saved, "en", now).dueReviews).toBe(0);
  expect(dailyDashboard(saved, "en", atDay(1)).dueReviews).toBe(1);
});

test("out-of-range and future receptive dates cannot earn a practice mark", () => {
  const saved = store();
  for (const at of [-1e19, Date.parse(atDay(1))]) {
    saveReceptiveChoice(
      saved,
      {
        language: "de",
        id: "reading",
        revision: "one",
        title: "Lesen",
        destination: "/fertigkeiten",
        prompt: "Wann?",
        options: [
          { id: "am", label: "Morgens" },
          { id: "pm", label: "Abends" },
        ],
        correctId: "am",
      },
      "am",
      at,
      true,
    );
  }
  const today = dailyDashboard(saved, "de", now);
  expect(today.hasHistory).toBe(false);
  expect(today.week.some((day) => day.count > 0)).toBe(false);
  expect(dailyDashboard(saved, "de", atDay(1)).week.at(-1)?.count).toBe(1);
});

test("due receptive review links use each app's actual progress route", () => {
  const saved = store();
  const at = Date.parse(now);
  for (const language of ["en", "de"] as const) {
    saveReceptiveChoice(
      saved,
      {
        language,
        id: "route-check",
        revision: "one",
        title: "Review",
        destination: "/practice",
        prompt: "Choose one.",
        options: [
          { id: "yes", label: "Yes" },
          { id: "no", label: "No" },
        ],
        correctId: "yes",
      },
      "no",
      at,
      true,
    );
  }
  expect(dailyDashboard(saved, "en", now).receptiveNext?.href).toBe(
    "/progress#receptive-reviews",
  );
  expect(dailyDashboard(saved, "de", now).receptiveNext?.href).toBe(
    "/fortschritt#receptive-reviews",
  );
});

test("unreadable receptive storage is not presented as a reliable zero", () => {
  const saved = store();
  saved.setItem("automaticity:v1:en:receptive-practice", "broken");
  expect(dailyDashboard(saved, "en", now).percentage).toBeNull();
});
function atDay(offset: number) {
  const date = new Date(now);
  date.setDate(date.getDate() + offset);
  return date.toISOString();
}
function store(): LocalStore {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()][index] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}
function attempt(
  id: string,
  at = now,
  language: "en" | "de" = "en",
): AttemptEvent {
  return {
    version: 2,
    type: "attempt",
    id,
    at,
    language,
    task: {
      id: "fixture",
      version: "1",
      constructionId: `${language}.c.001`,
      familyId: "G01",
      itemFamily: "one",
      contextId: "one",
      rubricVersion: "1",
      stage: "produce",
      modality: "writing",
      partition: "practice",
      transferCondition: "none",
      contentReview: "authored",
    },
    response: {
      text: "I am ready.",
      sha256: "a".repeat(64),
      originalTranscriptSha256: null,
      transcriptEdited: false,
    },
    timing: {
      startedAt: at,
      activeMs: null,
      firstInputMs: null,
      source: "unavailable",
    },
    assistance: {
      hintCount: 1,
      exampleSeen: false,
      solutionRevealed: false,
      selfReportedAssistance: false,
    },
    audio: null,
    previousAttemptId: null,
  };
}

test("home counts the practice ledger and chosen goal, not legacy completion flags", () => {
  const saved = store();
  saved.setItem(
    "grammar-automaticity:v27",
    JSON.stringify({ activity: { "2026-10-03": 99 }, completed: [1, 2, 3] }),
  );
  saveDailyPlan(saved, "en", {
    ...loadDailyPlan(saved, "en", now).plan,
    responseGoal: 5,
  });
  appendAutomaticityEvent(saved, attempt("one"));
  appendAutomaticityEvent(saved, attempt("two"));
  appendAutomaticityEvent(saved, attempt("other-language", now, "de"));
  const view = dailyDashboard(saved, "en", now);
  expect(view.responses).toBe(2);
  expect(view.percentage).toBe(40);
  expect(view.goal).toBe(5);
  expect(view.week.at(-1)?.count).toBe(2);
  expect(view.dueReviews).toBe(0);
});

test("a break longer than a week preserves the learner's history in the right language", () => {
  const saved = store();
  appendAutomaticityEvent(saved, attempt("old", atDay(-10)));
  appendAutomaticityEvent(saved, attempt("later", atDay(1), "de"));
  const view = dailyDashboard(saved, "en", now);
  expect(view.week.every((day) => day.count === 0)).toBe(true);
  expect(view.streak).toBe(0);
  expect(view.hasHistory).toBe(true);
  expect(dailyDashboard(saved, "de", now).hasHistory).toBe(false);
  expect(dailyDashboard(store(), "en", now).hasHistory).toBe(false);
});

test("week labels match their actual dates and yesterday's rhythm survives until today's practice", () => {
  const saved = store();
  appendAutomaticityEvent(saved, attempt("yesterday", atDay(-1)));
  appendAutomaticityEvent(saved, attempt("before", atDay(-2)));
  const view = dailyDashboard(saved, "en", now);
  expect(view.week.map((day) => day.weekday)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  expect(view.streak).toBe(2);
  expect(view.responses).toBe(0);
  appendAutomaticityEvent(saved, attempt("today"));
  expect(dailyDashboard(saved, "en", now).streak).toBe(3);
});

test("corrupt records remain intact and an unreadable total is never reported as zero percent", () => {
  const saved = store(),
    key = eventPrefix("en") + "broken";
  saved.setItem(key, "unfinished-json");
  expect(dailyDashboard(saved, "en", now).percentage).toBeNull();
  expect(saved.getItem(key)).toBe("unfinished-json");
});

test("new local day resets effort, preserves the stored plan, and caps the progress bar", () => {
  const saved = store();
  saveDailyPlan(saved, "en", {
    ...loadDailyPlan(saved, "en", now).plan,
    paused: true,
  });
  for (let index = 0; index < 4; index++)
    appendAutomaticityEvent(saved, attempt(`response-${index}`));
  expect(dailyDashboard(saved, "en", now)).toMatchObject({
    responses: 4,
    percentage: 100,
    paused: true,
  });
  expect(dailyDashboard(saved, "en", atDay(1))).toMatchObject({
    responses: 0,
    percentage: 0,
    paused: false,
  });
  expect(loadDailyPlan(saved, "en", now).plan.paused).toBe(true);
});

test("the activity week includes saved conversation responses without changing the practice goal", () => {
  const saved = store();
  for (const language of ["de", "en"] as const) {
    appendLearningEvidenceBundleToStorage(
      saved,
      buildAttemptVerticalSlice({
        attemptId: `studio-${language}`,
        occurredAt: now,
        language,
        contentVersion: "1",
        topic: "Introducing yourself",
        mode: "speaking",
        inputText: "Hallo.",
        correctedText: "Hallo.",
        targetHit: false,
        accuracyScore: 0,
        attemptVerified: false,
        assessedBy: "online",
        sessionMinutes: 15,
        audioCaptured: true,
      }),
    );
  }
  const view = dailyDashboard(saved, "de", now);
  expect(view.hasHistory).toBe(true);
  expect(view.week.at(-1)?.count).toBe(1);
  expect(view.streak).toBe(1);
  expect(view.responses).toBe(0);
  expect(view.percentage).toBe(0);
});

test("a response mirrored in both ledgers counts once on its practice day", () => {
  const saved = store();
  appendAutomaticityEvent(saved, attempt("same", now, "de"));
  appendLearningEvidenceBundleToStorage(
    saved,
    buildAttemptVerticalSlice({
      attemptId: "same",
      occurredAt: now,
      language: "de",
      contentVersion: "1",
      topic: "Introductions",
      mode: "writing",
      inputText: "Hallo.",
      correctedText: "Hallo.",
      targetHit: false,
      accuracyScore: 0,
      attemptVerified: false,
      assessedBy: "offline",
      sessionMinutes: 15,
    }),
  );
  expect(dailyDashboard(saved, "de", now).week.at(-1)?.count).toBe(1);
});

test("historical invisible or punctuation-only attempts stay stored but earn no daily activity", () => {
  for (const language of ["en", "de"] as const) {
    const saved = store();
    for (const [i, text] of ["\u200c", "...", "?"].entries()) {
      const a = attempt(`invalid-${i}`, now, language);
      appendAutomaticityEvent(saved, {
        ...a,
        response: { ...a.response, text },
      });
    }
    const before = saved.length;
    const view = dailyDashboard(saved, language, now);
    expect(view.responses).toBe(0);
    expect(view.week.at(-1)?.count).toBe(0);
    expect(view.streak).toBe(0);
    expect(saved.length).toBe(before);
  }
});
