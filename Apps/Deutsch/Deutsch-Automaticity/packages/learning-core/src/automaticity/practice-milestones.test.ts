import { expect, test } from "bun:test";
import { practiceDay, type DailyPracticePlan } from "./daily-plan";
import {
  nextLevelInvitation,
  practiceMilestone,
  reviewInvitation,
} from "./practice-milestones";

const today = new Date(2026, 8, 5, 12).toISOString();
const tomorrow = new Date(2026, 8, 6, 12).toISOString();
const plan: DailyPracticePlan = {
  version: 1,
  day: practiceDay(today),
  responseGoal: 5,
  paused: false,
};

test("first save and exact goal acknowledge practice effort in the chosen language", () => {
  expect(practiceMilestone(plan, 1, today, "en")).toBe(
    "First response saved today · 1 of 5",
  );
  expect(practiceMilestone(plan, 5, today, "en")).toBe(
    "Daily practice goal reached · 5 responses saved",
  );
  expect(practiceMilestone(plan, 1, today, "de")).toContain("1 von 5");
  expect(practiceMilestone(plan, 5, today, "de")).toContain("5 Antworten");
  expect(practiceMilestone(plan, 1, today, "fa")).toContain("۱ از ۵");
  expect(practiceMilestone(plan, 5, today, "fa")).toContain("۵ پاسخ");
});

test("no reward for a stale, paused, missing, intermediate or repeated result", () => {
  for (const count of [0, 2, 3, 4, 6])
    expect(practiceMilestone(plan, count, today, "en")).toBeNull();
  expect(practiceMilestone(plan, 1, tomorrow, "en")).toBeNull();
  expect(
    practiceMilestone({ ...plan, paused: true }, 5, today, "en"),
  ).toBeNull();
  expect(practiceMilestone(null, 3, today, "en")).toBeNull();
});

test("review invitations use a real upcoming local day and avoid promises when unavailable", () => {
  for (const language of ["en", "de", "fa"] as const) {
    const date = new Date(tomorrow).toLocaleDateString(language, {
      day: "numeric",
      month: "long",
    });
    expect(reviewInvitation(tomorrow, today, language)).toContain(date);
    for (const unavailable of [null, "invalid", today])
      expect(reviewInvitation(unavailable, tomorrow, language)).toBeNull();
  }
});

test("a next-level offer names both levels and claims no mastery", () => {
  for (const language of ["en", "de", "fa"] as const) {
    const text = nextLevelInvitation("A1", "A2", language);
    expect(text).toContain("A1");
    expect(text).toContain("A2");
    expect(text).not.toMatch(/master|beherrsch|مسلط/iu);
  }
});
