import { expect, test } from "bun:test";
import {
  applyLegacy,
  collectLegacy,
  legacyKey,
  validateLegacy,
} from "./progress-legacy";

const date = "2026-12-22";
const freshSkills = {
  activeLevel: "A1",
  activeUnitId: "a1-introductions",
  activeSkill: "listening",
  activeStep: 0,
  responses: {},
  completedAt: {},
  reviewDue: {},
};
const selection = "legacy:en:integratedSkills:active";
const skillsState = (overrides: Record<string, unknown>) =>
  JSON.stringify({ integratedSkills: { ...freshSkills, ...overrides } });
test("English skills skip the untouched default, preserve deliberate navigation and resume step-specific answers", () => {
  expect(collectLegacy(skillsState({}), "en").size).toBe(0);
  expect(
    collectLegacy(skillsState({ activeSkill: "writing" }), "en").has(selection),
  ).toBe(true);
  const first = "a1-family:listening:understand";
  const second = first + ":content-20261113c";
  const review = "a1-family:listening:review:content-20261113c";
  const saved = skillsState({
    activeUnitId: "a1-family",
    activeStep: 6,
    responses: { [first]: "My previous answer.", [second]: "My new answer." },
    completedAt: { [second]: date },
    reviewDue: { [review]: 1910000000000 },
  });
  const rows = collectLegacy(saved, "en");
  expect(rows.size).toBe(4);
  expect(rows.has(selection)).toBe(true);
  expect(collectLegacy(saved, "de").size).toBe(0);
  expect(JSON.parse(applyLegacy(null, "en", rows)).integratedSkills).toEqual(
    JSON.parse(saved).integratedSkills,
  );
  const device = skillsState({
    local: true,
    responses: { private: "local", [second]: "older" },
  });
  const updated = applyLegacy(device, "en", rows);
  expect(JSON.parse(updated).integratedSkills).toMatchObject({
    local: true,
    responses: { private: "local", [second]: "My new answer." },
  });
  expect(collectLegacy(updated, "en")).toEqual(rows);
  rows.delete("legacy:en:integratedSkills:" + encodeURIComponent(second));
  const reduced = JSON.parse(applyLegacy(updated, "en", rows)).integratedSkills;
  expect(reduced.responses).toEqual({
    private: "local",
    [first]: "My previous answer.",
  });
  expect(reduced.completedAt).toEqual({});
});

test("English skills reject mismatched levels, invalid evidence, arbitrary keys and unknown fields", () => {
  const step = "a1-introductions:listening:understand";
  const saved = skillsState({
    responses: { [step]: "My response", apiKey: "private" },
    settings: "private",
  });
  const rows = collectLegacy(saved, "en");
  expect(rows.size).toBe(2);
  expect(JSON.stringify([...rows])).not.toContain("private");
  const active = JSON.parse(rows.get(selection)!);
  for (const patch of [
    { activeLevel: "C2" },
    { activeStep: 7 },
    { settings: {} },
    { activeSkill: "test" },
  ]) {
    expect(() =>
      validateLegacy(selection, JSON.stringify({ ...active, ...patch }), "en"),
    ).toThrow();
  }
  const key = "legacy:en:integratedSkills:" + encodeURIComponent(step);
  for (const entry of [
    { completedAt: "never" },
    { reviewDue: 123 },
    { passed: true },
    { responses: 1 },
    {},
  ]) {
    expect(() => validateLegacy(key, JSON.stringify(entry), "en")).toThrow();
  }
  expect(() =>
    validateLegacy(key.replace("en:", "de:"), rows.get(key)!, "de"),
  ).toThrow();
});
const message = {
  id: "session-1",
  date,
  transcript: "Ich lerne.",
  corrected: "Ich lerne.",
};
const local = {
  settings: { saveAudio: true, apiKey: "private" },
  learner: { displayName: "private" },
  outcomes: { goal: "private" },
  privateKey: "private",
};
const attempt = {
  id: "a1",
  date,
  topic: "Satzbau",
  mode: "writing",
  inputText: "Dann wir lernen.",
  correctedText: "Dann lernen wir.",
  accuracyScore: 0,
  targetHit: false,
  verified: false,
};

test("deletion removes only supported progress and retains unrelated local data", () => {
  const raw = JSON.stringify({
    ...local,
    dailyPlans: {
      [date]: {
        completed: [0],
        answers: {
          "automatik:artikel:journal": "Heute lerne ich.",
          "local:custom": "private",
        },
        localFlag: true,
      },
    },
    activity: { [date]: 1 },
    attempts: [attempt, { unknown: true }],
  });
  const cleared = JSON.parse(applyLegacy(raw, "de", new Map()));
  expect(cleared).toEqual({
    ...local,
    dailyPlans: {
      [date]: {
        completed: [],
        answers: { "local:custom": "private" },
        localFlag: true,
      },
    },
    activity: {},
    attempts: [{ unknown: true }],
  });
  expect(collectLegacy(JSON.stringify(cleared), "de").size).toBe(0);
});

test("duplicate IDs, invalid calendar days and ambiguous imported messages stay local", () => {
  const raw = JSON.stringify({
    attempts: [
      attempt,
      attempt,
      { ...attempt, id: "constructor" },
      { ...attempt, id: "prototype" },
      { ...attempt, id: "token:private" },
    ],
    sessions: [{ ...message, topic: null, date: "2026-02-31" }],
    activity: { "2026-02-31": 2 },
  });
  expect(collectLegacy(raw, "de").size).toBe(0);
  expect(applyLegacy(raw, "de", new Map())).toEqual(raw);
});

test("German error and review history keep the repair policy, help state and real prior evidence", () => {
  const pair = {
    topic: "Satzbau",
    original: attempt.inputText,
    corrected: attempt.correctedText,
  };
  const error = {
    ...pair,
    id: "e-1",
    date,
    errorClass: "word_order",
    explanation: "Verb zuerst",
    occurrenceCount: 1,
    lastSeenAt: 1,
    repairStatus: "scheduled",
    nextRepairAt: 90_000_000,
    successfulRepairs: 0,
    repairPolicyVersion: "reference-answer-case-punctuation-v1",
    repairHistory: [
      { policyVersion: "legacy", repairStatus: "fixed", successfulRepairs: 2 },
    ],
    lastRepairHelpAt: 2,
    repairHelpOpen: true,
    critical: true,
  };
  const review = {
    ...pair,
    id: "r-1",
    due: 3,
    stage: 0,
    mastered: false,
    sourceType: "error_item",
    sourceId: "e-1",
    successStreak: 0,
    stabilityScore: 0,
    reviewMode: "repair",
  };
  const state = { errors: [error], reviews: [review] };
  const rows = collectLegacy(JSON.stringify(state), "de");
  expect(rows.size).toBe(2);
  expect(JSON.parse(applyLegacy(null, "de", rows))).toEqual(state);
  const withPrivate = JSON.stringify({
    errors: [{ ...error, repairHelpOpen: false, local: "private" }],
    reviews: [{ ...review, due: 2 }],
  });
  const result = JSON.parse(applyLegacy(withPrivate, "de", rows));
  expect(result.errors[0]).toEqual({ ...error, local: "private" });
  expect(result.reviews[0]).toEqual(review);
  expect(
    collectLegacy(
      JSON.stringify({
        errors: [
          {
            ...error,
            repairHistory: [{ ...error.repairHistory[0], local: "private" }],
          },
        ],
      }),
      "de",
    ).size,
  ).toBe(0);
});

test("English review, error, attempt and existing mastery fields round-trip without grading", () => {
  const grammarTitle = "Tenses";
  const pair = {
    topic: grammarTitle,
    original: "He is go.",
    corrected: "He goes.",
  };
  const state = {
    version: 27,
    attempts: [
      {
        id: "a:1",
        grammarTitle,
        mode: "recognition",
        inputText: pair.original,
        correctedText: pair.corrected,
        targetHit: false,
        accuracyScore: 0,
        fluencyScore: 0,
        latencyMs: null,
        passed: false,
        verified: false,
        createdAt: date,
      },
    ],
    errors: [
      {
        id: "e1",
        grammarTitle,
        topic: grammarTitle,
        errorClass: "tense",
        originalText: pair.original,
        correctedText: pair.corrected,
        explanation: "Present simple",
        occurrenceCount: 1,
        repairStatus: "scheduled",
        nextRepairAt: 3,
        lastSeenAt: date,
      },
    ],
    reviews: [
      {
        ...pair,
        id: "r1",
        sourceType: "error_item",
        sourceId: "e1",
        intervalDays: 1,
        dueAt: 3,
        successStreak: 0,
        stabilityScore: 0,
        mode: "repair",
        status: "pending",
      },
    ],
    mastery: {
      [grammarTitle]: {
        grammarTitle,
        status: "learning",
        recognitionScore: 0,
        writingScore: 0,
        speakingScore: 0,
        repairScore: 0,
        transferScore: 0,
        automaticityScore: 0,
        successfulReviews: 0,
        activeErrorCount: 1,
        lastSuccessAt: null,
        nextReviewAt: 3,
      },
    },
  };
  const rows = collectLegacy(JSON.stringify(state), "en");
  expect(rows.size).toBe(4);
  expect(JSON.parse(applyLegacy(null, "en", rows))).toEqual(state);
  const old = JSON.stringify({
    attempts: [{ ...state.attempts[0], verified: undefined, passed: true }],
  });
  expect(collectLegacy(old, "en").size).toBe(0);
});

test("the two stores export only real, language-specific progress", () => {
  expect(legacyKey("en")).toBe("grammar-automaticity:v27");
  expect(legacyKey("de")).toBe("GrammarAutomaticityV11_de");
  for (const lang of ["en", "de"] as const) {
    const empty = JSON.stringify({
      ...local,
      activity: { [date]: 0 },
      dailyPlans: { [date]: { completed: [], answers: {} } },
      attempts: [],
      reviews: [],
      sessions: [],
      errors: [],
      mastery: {},
    });
    expect(collectLegacy(empty, lang).size).toBe(0);
    expect(applyLegacy(empty, lang, new Map())).toBe(empty);
    const session =
      lang === "de"
        ? { ...message, topic: { topic: "Sprechen", apiKey: "private" } }
        : {
            ...message,
            topic: "Speaking",
            grammarTitle: "Tenses",
            seconds: 20,
            targetUses: 1,
          };
    const rows = collectLegacy(
      JSON.stringify({
        ...local,
        sessions: [{ ...session, audio: "private" }],
        activity: { [date]: 1 },
      }),
      lang,
    );
    expect(rows.size).toBe(2);
    expect(JSON.stringify([...rows])).not.toContain("private");
    for (const [key, value] of rows) {
      validateLegacy(key, value, lang);
      expect(() =>
        validateLegacy(key, value, lang === "de" ? "en" : "de"),
      ).toThrow();
    }
    const raw = applyLegacy(null, lang, rows);
    expect(JSON.parse(raw)).toMatchObject({
      sessions: [message],
      activity: { [date]: 1 },
    });
    expect(raw).not.toContain("learner");
    expect(collectLegacy(raw, lang)).toEqual(rows);
  }
});

test("remote rows cannot overwrite credentials, inject fields or promote a failed attempt", () => {
  const raw = JSON.stringify({
    ...local,
    attempts: [{ ...attempt, audioPath: "private" }],
  });
  const rows = collectLegacy(raw, "de");
  expect(rows.size).toBe(1);
  const [key, value] = Array.from(rows)[0]!;
  expect(JSON.parse(value)).toEqual(attempt);
  for (const changes of [
    { audioPath: "secret" },
    { verified: "true" },
    { id: "other" },
    { accuracyScore: 101 },
    { mode: "unknown" },
  ]) {
    expect(() =>
      validateLegacy(key, JSON.stringify({ ...attempt, ...changes }), "de"),
    ).toThrow();
  }
  expect(() =>
    validateLegacy("legacy:de:settings:saveAudio", "true", "de"),
  ).toThrow();
  expect(() => applyLegacy("{", "de", rows)).toThrow();
  expect(() =>
    applyLegacy(
      raw,
      "de",
      new Map([
        [
          key,
          JSON.stringify({
            ...attempt,
            verified: true,
            targetHit: true,
            accuracyScore: 100,
          }),
        ],
      ]),
    ),
  ).toThrow();
  rows.set(
    ...Array.from(
      collectLegacy(
        JSON.stringify({ sessions: [{ ...message, topic: null }] }),
        "de",
      ),
    )[0]!,
  );
  expect(JSON.parse(applyLegacy(raw, "de", rows))).toMatchObject(
    JSON.parse(raw),
  );
});

test("only known daily exercise answers sync and private local fields survive", () => {
  const key = "automaticity:present-perfect:journal";
  const dailyPlans = {
    [date]: {
      completed: [1],
      answers: { [key]: "Today I have practised.", apiKey: "private" },
    },
  };
  const raw = JSON.stringify({ ...local, dailyPlans });
  const rows = collectLegacy(raw, "en");
  expect(rows.size).toBeGreaterThan(0);
  expect(JSON.stringify([...rows])).not.toContain("private");
  expect(JSON.parse(applyLegacy(null, "en", rows)).dailyPlans[date]).toEqual({
    completed: [1],
    answers: { [key]: "Today I have practised." },
  });
  expect(JSON.parse(applyLegacy(raw, "en", rows))).toEqual(JSON.parse(raw));
});
