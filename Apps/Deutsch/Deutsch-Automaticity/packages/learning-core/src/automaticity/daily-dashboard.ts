import {
  dailyResponseCount,
  hasMeaningfulAttempt,
  loadDailyPlan,
  practiceDay,
} from "./daily-plan";
import { readAutomaticityEvents, type LocalStore } from "./storage";
import type { Language } from "./contracts";
import { hasMeaningfulPracticeResponse } from "./practice-session";
import { reduceAutomaticityEvents, unresolvedRepairs } from "./evidence";
import { readLearningEvidenceLedger } from "../index";
import { loadReceptiveRecords, receptiveDue } from "./receptive-practice";

export function dailyDashboard(
  store: LocalStore,
  language: Language,
  at: string,
) {
  const { plan, unreadable } = loadDailyPlan(store, language, at);
  const records = readAutomaticityEvents(store, language);
  const evidence = reduceAutomaticityEvents(records.events, language, at);
  const attempts = evidence.attempts.map((row) => row.attempt);
  const responses = dailyResponseCount(attempts, language, at);
  // مرور درک مطلب همان صف ذخیره‌شده است؛ انتخابِ بررسی‌نشده موعد نمی‌سازد.
  const receptive = loadReceptiveRecords(() => store, language);
  const dueReceptive = receptive.records
    .filter((record) => receptiveDue(record, Date.parse(at)))
    .sort((a, b) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity));
  const dayCounts = new Map<string, Set<string>>();
  const deadline = Date.parse(at);
  // Checked reading and listening choices earn activity, never written-response credit.
  // Each validated record holds an append-only sequence of checks. An unchecked
  // selection changes the chosen answer but does not append another attempt.
  for (const [row, record] of receptive.records.entries()) {
    for (const [index, attempt] of record.attempts.entries()) {
      const checkedAt = new Date(attempt.at);
      if (!Number.isFinite(checkedAt.getTime()) || attempt.at > deadline)
        continue;
      const day = practiceDay(checkedAt.toISOString());
      const ids = dayCounts.get(day) ?? new Set<string>();
      ids.add(`receptive:${row}:${index}`);
      dayCounts.set(day, ids);
    }
  }
  for (const attempt of attempts) {
    if (!hasMeaningfulAttempt(attempt) || Date.parse(attempt.at) > deadline)
      continue;
    const day = practiceDay(attempt.at);
    const ids = dayCounts.get(day) ?? new Set<string>();
    ids.add(attempt.id);
    dayCounts.set(day, ids);
  }
  const ledger = readLearningEvidenceLedger(store);
  const languages = new Map(
    ledger.contentUnits.map((unit) => [unit.id, unit.language]),
  );
  for (const response of ledger.responses) {
    if (
      languages.get(response.contentUnitId) !== language ||
      !hasMeaningfulPracticeResponse(response.inputText) ||
      !Number.isFinite(Date.parse(response.submittedAt)) ||
      Date.parse(response.submittedAt) > deadline
    )
      continue;
    const day = practiceDay(response.submittedAt);
    const ids = dayCounts.get(day) ?? new Set<string>();
    ids.add(response.id.replace(/:response$/, ""));
    dayCounts.set(day, ids);
  }
  const date = new Date(at);
  date.setHours(12, 0, 0, 0);
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(date);
    day.setDate(day.getDate() - 6 + index);
    const key = practiceDay(day.toISOString());
    return {
      date: key,
      weekday: day.getDay(),
      count: dayCounts.get(key)?.size ?? 0,
    };
  });
  let streak = 0;
  if (!dayCounts.has(practiceDay(date.toISOString())))
    date.setDate(date.getDate() - 1);
  while (dayCounts.has(practiceDay(date.toISOString()))) {
    streak++;
    date.setDate(date.getDate() - 1);
  }
  return {
    responses,
    // A quiet week should not put a returning learner through onboarding again.
    hasHistory: dayCounts.size > 0,
    goal: plan.responseGoal,
    paused: plan.paused,
    week,
    streak,
    dueReviews:
      evidence.progress.filter(
        (row) =>
          row.nextReviewAt && Date.parse(row.nextReviewAt) <= Date.parse(at),
      ).length + dueReceptive.length,
    receptiveNext: dueReceptive[0]
      ? {
          title: dueReceptive[0].question.title,
          href:
            language === "de"
              ? "/fortschritt#receptive-reviews"
              : "/progress#receptive-reviews",
        }
      : null,
    repairs: unresolvedRepairs(evidence.attempts).length,
    percentage:
      unreadable ||
      records.unreadable.length ||
      evidence.rejected.length ||
      !receptive.available
        ? null
        : Math.min(100, Math.round((responses / plan.responseGoal) * 100)),
  };
}

export type DailyDashboard = ReturnType<typeof dailyDashboard>;

/** Subscribe without writing or migrating learner data. */
export function watchDailyDashboard(
  language: Language,
  update: (value: DailyDashboard | null) => void,
) {
  const refresh = () => {
    try {
      update(dailyDashboard(localStorage, language, new Date().toISOString()));
    } catch {
      update(null);
    }
  };
  refresh();
  const events = [
    "storage",
    "automaticity-history-updated",
    "automaticity:receptive-change",
    "focus",
  ];
  for (const event of events) window.addEventListener(event, refresh);
  const timer = setInterval(refresh, 60_000);
  return () => {
    clearInterval(timer);
    for (const event of events) window.removeEventListener(event, refresh);
  };
}
