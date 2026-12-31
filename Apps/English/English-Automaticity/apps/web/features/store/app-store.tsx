"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { normalizeApiOrigin } from "@/lib/api-origin";
import {
  readStoredState,
  recoveryNamespace,
  requestPersistentStorage,
  writeStoredState,
} from "@/lib/storage-persistence";
import { syncLegacyPracticeInBrowser } from "@automaticity/learning-core/automaticity";
import type { CefrLevel, GrammarUnit } from "@grammar/content";
import {
  appStateCalendarEvents,
  readDesktopCalendarStatus,
} from "@/lib/desktop-calendar";
import { makeId, todayKey } from "@/lib/utils";
import {
  emptyEvidenceSummary,
  mergeLearnerProfile,
  persistRecordingChoice,
  readLearnerProfile,
  reconcileOnlineFeedbackChoice,
  writeOnlineFeedbackChoice,
  type EvidenceSummary,
  type PlacementMode,
} from "@/lib/learner-profile";

export type MasteryStatus =
  "new" | "learning" | "usable" | "stable" | "automatic";
export type AttemptMode =
  "recognition" | "writing" | "speaking" | "repair" | "transfer" | "timed";
export type ErrorClass =
  | "word_order"
  | "case"
  | "article"
  | "auxiliary"
  | "ending"
  | "tense"
  | "agreement"
  | "spelling"
  | "other";

export interface Settings {
  apiBaseUrl: string;
  minWords: number;
  dailyStudyMinutes: 15 | 30 | 45 | 60;
  honovrLanguage: "en";
  saveAudio: boolean;
  onlineFeedback: boolean;
  englishVariant: "en-US" | "en-GB";
  readingProfile: "standard" | "dyslexia";
  textScale: 100 | 112 | 125;
  readingRuler: boolean;
  lowStimulation: boolean;
  timedChallenges: boolean;
  showStreaks: boolean;
  movementBreaks: boolean;
  ttsRate: number;
  spellingAffectsMastery: boolean;
}

export interface LearnerPreferences {
  displayName: string;
  avatarDataUrl: string;
  selfDeclaredLevel: CefrLevel | null;
  verifiedLevel: CefrLevel | null;
  placementMode: PlacementMode;
  placementCheckedAt: string | null;
  shareAcrossApps: boolean;
  allowOnlineAI: boolean;
  includeEvidenceInExport: boolean;
}

export interface Attempt {
  id: string;
  grammarTitle: string;
  mode: AttemptMode;
  inputText: string;
  correctedText: string;
  targetHit: boolean;
  accuracyScore: number;
  fluencyScore: number;
  latencyMs: number | null;
  passed: boolean;
  verified?: boolean;
  createdAt: string;
}

export interface ErrorItem {
  id: string;
  grammarTitle: string;
  topic: string;
  errorClass: ErrorClass;
  originalText: string;
  correctedText: string;
  explanation: string;
  occurrenceCount: number;
  repairStatus: "new" | "scheduled" | "improving" | "fixed";
  nextRepairAt: number;
  lastSeenAt: string;
}

export interface ReviewItem {
  id: string;
  sourceType: "grammar_topic" | "error_item";
  sourceId: string;
  topic: string;
  original: string;
  corrected: string;
  intervalDays: number;
  dueAt: number;
  successStreak: number;
  stabilityScore: number;
  mode: "mixed" | "repair" | "production" | "timed";
  status: "pending" | "done" | "rescheduled";
}

export interface TopicMastery {
  grammarTitle: string;
  status: MasteryStatus;
  recognitionScore: number;
  writingScore: number;
  speakingScore: number;
  repairScore: number;
  transferScore: number;
  automaticityScore: number;
  successfulReviews: number;
  activeErrorCount: number;
  lastSuccessAt: string | null;
  nextReviewAt: number | null;
}

export interface Session {
  id: string;
  date: string;
  topic: string;
  grammarTitle: string;
  transcript: string;
  corrected: string;
  seconds: number;
  targetUses: number;
}

export interface DailyPlan {
  completed: number[];
  answers: Record<string, string>;
}

export interface OutcomeEvidence {
  goal: string;
  baselineScore: number | null;
  followupScore: number | null;
  retentionScore: number | null;
  independentlyRated: boolean;
  assessorNote: string;
}

export type IntegratedSkillId =
  "listening" | "speaking" | "reading" | "writing";

export interface IntegratedSkillsProgress {
  activeLevel: CefrLevel;
  activeUnitId: string;
  activeSkill: IntegratedSkillId;
  activeStep: number;
  completedAt: Record<string, string>;
  responses: Record<string, string>;
  reviewDue: Record<string, number>;
}

export interface AppState {
  version: 27;
  settings: Settings;
  learner: LearnerPreferences;
  outcomes: OutcomeEvidence;
  integratedSkills: IntegratedSkillsProgress;
  activity: Record<string, number>;
  attempts: Attempt[];
  dailyPlans: Record<string, DailyPlan>;
  errors: ErrorItem[];
  mastery: Record<string, TopicMastery>;
  reviews: ReviewItem[];
  sessions: Session[];
  todayGrammar: { title: string; level: string; date: string } | null;
}

export const STORAGE_KEY = "grammar-automaticity:v27";
export const STORAGE_RECOVERY_NAMESPACE = recoveryNamespace("en", STORAGE_KEY);
const STATE_VERSION = 27;
const LEGACY_KEY = "GrammarAutomaticityV11_en";
const RETIRED_PRIVATE_STORAGE_KEY = "thesis-b2-sprint-v24";
const CEFR_ORDER: readonly CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
/** نشانی API تنظیم‌شده هنگام ساخت را با normalizeApiOrigin معتبر می‌کند؛ خروجی تنظیم پیش‌فرض است و وضعیت ذخیره‌شدهٔ کاربر را بازنویسی نمی‌کند. */
function getDefaultApiBaseUrl() {
  return normalizeApiOrigin(process.env.NEXT_PUBLIC_API_URL);
}

/**
 * AppState جاری را محلی ذخیره می‌کند و boolean موفقیت نوشتن را به هشدار رابط می‌دهد.
 * پس از ذخیره، همگام‌سازی دفتر تمرین قدیمی در صفحهٔ یادگیری انجام می‌شود.
 */
function persistAppState(state: AppState) {
  if (typeof window === "undefined") return false;
  // An unreadable previous value was already quarantined during hydration,
  // so saving never depends on parsing what is currently stored.
  return writeStoredState(localStorage, STORAGE_KEY, state, STORAGE_RECOVERY_NAMESPACE);
}

export const DEFAULT_STATE: AppState = {
  version: 27,
  settings: {
    apiBaseUrl: getDefaultApiBaseUrl(),
    minWords: 12,
    dailyStudyMinutes: 15,
    honovrLanguage: "en",
    saveAudio: false,
    onlineFeedback: false,
    englishVariant: "en-US",
    readingProfile: "dyslexia",
    textScale: 112,
    readingRuler: false,
    lowStimulation: true,
    timedChallenges: false,
    showStreaks: false,
    movementBreaks: true,
    ttsRate: 0.9,
    spellingAffectsMastery: false,
  },
  learner: {
    displayName: "",
    avatarDataUrl: "",
    selfDeclaredLevel: null,
    verifiedLevel: null,
    placementMode: "not_set",
    placementCheckedAt: null,
    shareAcrossApps: true,
    allowOnlineAI: false,
    includeEvidenceInExport: true,
  },
  outcomes: {
    goal: "Use English accurately in spontaneous speaking and writing",
    baselineScore: null,
    followupScore: null,
    retentionScore: null,
    independentlyRated: false,
    assessorNote: "",
  },
  integratedSkills: {
    activeLevel: "A1",
    activeUnitId: "a1-introductions",
    activeSkill: "listening",
    activeStep: 0,
    completedAt: {},
    responses: {},
    reviewDue: {},
  },
  activity: {},
  attempts: [],
  dailyPlans: {},
  errors: [],
  mastery: {},
  reviews: [],
  sessions: [],
  todayGrammar: null,
};

/** ورودی ناشناختهٔ دادهٔ واردشده را به شیء غیرآرایه‌ای محدود می‌کند تا نرمال‌سازی روی null/آرایه فیلد نخواند. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** از آرایهٔ ذخیره‌شده فقط اعضای شیئی را نگه می‌دارد؛ خروجی T[] صرفاً شکل اولیه را پالایش می‌کند و اعتبارسنجی کامل فیلدهای T نیست. */
function recordArray<T>(value: unknown): T[] {
  return Array.isArray(value)
    ? (value.filter((item) => isRecord(item)) as T[])
    : [];
}

/** نگاشت ورودی را به مقادیر عددی متناهی محدود می‌کند؛ NaN/Infinity و ورودی غیرشیء وارد شمارنده‌های فعالیت نمی‌شوند. */
function numericRecord(value: unknown): Record<string, number> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === "number" && Number.isFinite(entry[1]),
    ),
  );
}

/** پاسخ‌های متنی ذخیره‌شده را نگه می‌دارد و طول کلید/متن را محدود می‌کند؛ مقدار غیررشته‌ای برای پاسخ یادگیرنده ساخته نمی‌شود. */
function stringRecord(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value)
      .filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      )
      .map(([key, entryValue]) => [
        key.slice(0, 240),
        entryValue.slice(0, 12_000),
      ]),
  );
}

/** نمرهٔ واردشده را به عدد معتبر در بازهٔ گزارش محدود می‌کند؛ ورودی نامعتبر null می‌ماند تا به‌عنوان نتیجهٔ اندازه‌گیری نمایش داده نشود. */
function normalizeOutcomeScore(value: unknown) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(100, Math.max(0, Math.round(value)))
    : null;
}

/**
 * دادهٔ خوانده‌شده از مرورگر/پشتیبان را به AppState نسخهٔ فعلی تبدیل می‌کند؛ فیلدهای غایب از DEFAULT_STATE می‌آیند.
 * انتخاب‌های صریح تنظیمات، پاسخ‌های متنی و سوابق موجود حفظ می‌شوند؛ سطح خوداظهاری به مدرک CEFR تبدیل نمی‌شود.
 * مسیر hydration، جایگزینی پشتیبان و ادغام پروفایل همگی همین مرز نرمال‌سازی را مصرف می‌کنند.
 */
export function normalizeAppState(value: unknown): AppState {
  const fallback = structuredClone(DEFAULT_STATE);
  if (!isRecord(value)) return fallback;
  const settings = isRecord(value.settings) ? value.settings : {};
  const learner = isRecord(value.learner) ? value.learner : {};
  const outcomes = isRecord(value.outcomes) ? value.outcomes : {};
  const integratedSkills = isRecord(value.integratedSkills)
    ? value.integratedSkills
    : {};
  const minWords =
    typeof settings.minWords === "number" && Number.isFinite(settings.minWords)
      ? Math.min(200, Math.max(5, Math.round(settings.minWords)))
      : fallback.settings.minWords;
  const storedApiBaseUrl =
    typeof settings.apiBaseUrl === "string" && settings.apiBaseUrl.trim()
      ? settings.apiBaseUrl.trim().replace(/\/$/, "")
      : fallback.settings.apiBaseUrl;
  const apiBaseUrl = normalizeApiOrigin(
    storedApiBaseUrl,
    process.env.NEXT_PUBLIC_API_URL,
    typeof window === "undefined" ? undefined : window.location.hostname,
  );
  const todayGrammar =
    isRecord(value.todayGrammar) &&
    typeof value.todayGrammar.title === "string" &&
    typeof value.todayGrammar.level === "string" &&
    typeof value.todayGrammar.date === "string"
      ? {
          title: value.todayGrammar.title,
          level: value.todayGrammar.level,
          date: value.todayGrammar.date,
        }
      : null;

  return {
    version: 27,
    settings: {
      apiBaseUrl,
      minWords,
      dailyStudyMinutes:
        settings.dailyStudyMinutes === 30 ||
        settings.dailyStudyMinutes === 45 ||
        settings.dailyStudyMinutes === 60
          ? settings.dailyStudyMinutes
          : 15,
      honovrLanguage: "en",
      saveAudio:
        typeof settings.saveAudio === "boolean"
          ? settings.saveAudio
          : fallback.settings.saveAudio,
      onlineFeedback:
        typeof settings.onlineFeedback === "boolean"
          ? settings.onlineFeedback
          : typeof learner.allowOnlineAI === "boolean"
            ? learner.allowOnlineAI
            : fallback.settings.onlineFeedback,
      englishVariant: settings.englishVariant === "en-GB" ? "en-GB" : "en-US",
      readingProfile:
        settings.readingProfile === "standard" ||
        settings.readingProfile === "dyslexia"
          ? settings.readingProfile
          : fallback.settings.readingProfile,
      textScale:
        settings.textScale === 100 ||
        settings.textScale === 112 ||
        settings.textScale === 125
          ? settings.textScale
          : fallback.settings.textScale,
      readingRuler:
        typeof settings.readingRuler === "boolean"
          ? settings.readingRuler
          : fallback.settings.readingRuler,
      lowStimulation:
        typeof settings.lowStimulation === "boolean"
          ? settings.lowStimulation
          : fallback.settings.lowStimulation,
      timedChallenges:
        typeof settings.timedChallenges === "boolean"
          ? settings.timedChallenges
          : fallback.settings.timedChallenges,
      showStreaks:
        typeof settings.showStreaks === "boolean"
          ? settings.showStreaks
          : fallback.settings.showStreaks,
      movementBreaks:
        typeof settings.movementBreaks === "boolean"
          ? settings.movementBreaks
          : fallback.settings.movementBreaks,
      ttsRate:
        typeof settings.ttsRate === "number" &&
        Number.isFinite(settings.ttsRate)
          ? Math.min(1.5, Math.max(0.6, settings.ttsRate))
          : fallback.settings.ttsRate,
      spellingAffectsMastery:
        typeof settings.spellingAffectsMastery === "boolean"
          ? settings.spellingAffectsMastery
          : fallback.settings.spellingAffectsMastery,
    },
    learner: {
      displayName:
        typeof learner.displayName === "string"
          ? learner.displayName.trim().slice(0, 120)
          : fallback.learner.displayName,
      avatarDataUrl:
        typeof learner.avatarDataUrl === "string" &&
        learner.avatarDataUrl.length <= 350_000 &&
        /^data:image\/(?:jpeg|png|webp);base64,/i.test(learner.avatarDataUrl)
          ? learner.avatarDataUrl
          : fallback.learner.avatarDataUrl,
      selfDeclaredLevel: isCefrLevel(learner.selfDeclaredLevel)
        ? learner.selfDeclaredLevel
        : null,
      verifiedLevel: null,
      placementMode: isPlacementMode(learner.placementMode)
        ? learner.placementMode
        : isCefrLevel(learner.selfDeclaredLevel)
          ? "manual"
          : "not_set",
      placementCheckedAt:
        typeof learner.placementCheckedAt === "string" &&
        Number.isFinite(Date.parse(learner.placementCheckedAt))
          ? new Date(learner.placementCheckedAt).toISOString()
          : null,
      shareAcrossApps:
        typeof learner.shareAcrossApps === "boolean"
          ? learner.shareAcrossApps
          : fallback.learner.shareAcrossApps,
      allowOnlineAI:
        typeof learner.allowOnlineAI === "boolean"
          ? learner.allowOnlineAI
          : typeof settings.onlineFeedback === "boolean"
            ? settings.onlineFeedback
            : fallback.learner.allowOnlineAI,
      includeEvidenceInExport:
        typeof learner.includeEvidenceInExport === "boolean"
          ? learner.includeEvidenceInExport
          : fallback.learner.includeEvidenceInExport,
    },
    outcomes: {
      goal:
        typeof outcomes.goal === "string" && outcomes.goal.trim()
          ? outcomes.goal.trim().slice(0, 240)
          : fallback.outcomes.goal,
      baselineScore: normalizeOutcomeScore(outcomes.baselineScore),
      followupScore: normalizeOutcomeScore(outcomes.followupScore),
      retentionScore: normalizeOutcomeScore(outcomes.retentionScore),
      independentlyRated:
        typeof outcomes.independentlyRated === "boolean"
          ? outcomes.independentlyRated
          : fallback.outcomes.independentlyRated,
      assessorNote:
        typeof outcomes.assessorNote === "string"
          ? outcomes.assessorNote.trim().slice(0, 500)
          : fallback.outcomes.assessorNote,
    },
    integratedSkills: {
      activeLevel:
        typeof integratedSkills.activeLevel === "string" &&
        CEFR_ORDER.includes(integratedSkills.activeLevel as CefrLevel)
          ? (integratedSkills.activeLevel as CefrLevel)
          : fallback.integratedSkills.activeLevel,
      activeUnitId:
        typeof integratedSkills.activeUnitId === "string" &&
        integratedSkills.activeUnitId.trim()
          ? integratedSkills.activeUnitId.trim().slice(0, 120)
          : fallback.integratedSkills.activeUnitId,
      activeSkill:
        integratedSkills.activeSkill === "listening" ||
        integratedSkills.activeSkill === "speaking" ||
        integratedSkills.activeSkill === "reading" ||
        integratedSkills.activeSkill === "writing"
          ? integratedSkills.activeSkill
          : fallback.integratedSkills.activeSkill,
      activeStep:
        typeof integratedSkills.activeStep === "number" &&
        Number.isInteger(integratedSkills.activeStep)
          ? Math.min(6, Math.max(0, integratedSkills.activeStep))
          : fallback.integratedSkills.activeStep,
      completedAt: stringRecord(integratedSkills.completedAt),
      responses: stringRecord(integratedSkills.responses),
      reviewDue: numericRecord(integratedSkills.reviewDue),
    },
    activity: numericRecord(value.activity),
    attempts: recordArray<Attempt>(value.attempts).map((attempt) => ({
      ...attempt,
      verified:
        typeof attempt.verified === "boolean"
          ? attempt.verified
          : attempt.passed,
    })),
    dailyPlans: isRecord(value.dailyPlans)
      ? (value.dailyPlans as Record<string, DailyPlan>)
      : {},
    errors: recordArray<ErrorItem>(value.errors),
    mastery: isRecord(value.mastery)
      ? (value.mastery as Record<string, TopicMastery>)
      : {},
    reviews: recordArray<ReviewItem>(value.reviews),
    sessions: recordArray<Session>(value.sessions),
    todayGrammar,
  };
}

/** فقط نام شش سطح پشتیبانی‌شده را به‌عنوان CefrLevel می‌پذیرد؛ پذیرش نام سطح، اثبات مهارت آن سطح نیست. */
function isCefrLevel(value: unknown): value is CefrLevel {
  return (
    typeof value === "string" &&
    ["A1", "A2", "B1", "B2", "C1", "C2"].includes(value)
  );
}

/** روش تعیین سطح ذخیره‌شده را به سه برچسب قرارداد پروفایل محدود می‌کند تا دادهٔ واردشده وضعیت ناشناخته نسازد. */
function isPlacementMode(value: unknown): value is PlacementMode {
  return value === "not_set" || value === "manual" || value === "optional_test";
}

type LegacyState = {
  settings?: {
    minWords?: number;
    saveAudio?: boolean;
  };
  activity?: Record<string, number>;
  dailyPlans?: Record<string, DailyPlan>;
  errors?: Array<{
    date?: string;
    topic?: string;
    original?: string;
    corrected?: string;
  }>;
  reviews?: Array<{
    id?: string;
    due?: number;
    stage?: number;
    topic?: string;
    original?: string;
    corrected?: string;
  }>;
  sessions?: Array<{
    id?: string;
    date?: string;
    topic?: { topic?: string; targetGrammar?: string };
    transcript?: string;
    corrected?: string;
  }>;
  todayGrammar?: { title: string; level: string; date: string };
};

/**
 * بدون تغییر کلید قدیمی، سوابق v11 را به شکل AppState فعلی نگاشت می‌کند؛ تاریخ/شناسهٔ موجود مقدم بر مقدار جایگزین است.
 * نبود/خرابی JSON به کپی مستقل DEFAULT_STATE برمی‌گردد؛ این مهاجرت برای سوابق قدیمی شاهدِ تأیید مستقل نمی‌سازد.
 */
function migrateLegacy(): AppState {
  const state = structuredClone(DEFAULT_STATE);
  try {
    const legacy = JSON.parse(
      localStorage.getItem(LEGACY_KEY) ?? "{}",
    ) as LegacyState;
    state.settings.minWords =
      legacy.settings?.minWords ?? state.settings.minWords;
    state.settings.saveAudio =
      legacy.settings?.saveAudio ?? state.settings.saveAudio;
    state.activity = legacy.activity ?? {};
    state.dailyPlans = legacy.dailyPlans ?? {};
    state.todayGrammar = legacy.todayGrammar ?? null;
    state.errors = (legacy.errors ?? []).map((error) => ({
      id: makeId("legacy-error"),
      grammarTitle: state.todayGrammar?.title ?? "Imported correction",
      topic: error.topic ?? "Imported correction",
      errorClass: "other",
      originalText: error.original ?? "",
      correctedText: error.corrected ?? "",
      explanation: "Imported from the v27 Error Engine.",
      occurrenceCount: 1,
      repairStatus: "scheduled",
      nextRepairAt: Date.now(),
      lastSeenAt: error.date ?? new Date().toISOString(),
    }));
    state.reviews = (legacy.reviews ?? []).map((review) => ({
      id: review.id ?? makeId("legacy-review"),
      sourceType: "grammar_topic",
      sourceId: review.topic ?? "imported",
      topic: review.topic ?? "Imported review",
      original: review.original ?? "",
      corrected: review.corrected ?? "",
      intervalDays: Math.max(1, review.stage ?? 1),
      dueAt: review.due ?? Date.now(),
      successStreak: 0,
      stabilityScore: 0,
      mode: "production",
      status: "pending",
    }));
    state.sessions = (legacy.sessions ?? []).map((session) => ({
      id: session.id ?? makeId("legacy-session"),
      date: session.date ?? new Date().toISOString(),
      topic: session.topic?.topic ?? "Imported session",
      grammarTitle:
        session.topic?.targetGrammar ?? state.todayGrammar?.title ?? "Imported",
      transcript: session.transcript ?? "",
      corrected: session.corrected ?? "",
      seconds: 0,
      targetUses: 0,
    }));
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
  return state;
}

/** برای عنوان یک درس، رکورد اولیه با شمارنده‌های صفر و وضعیت new می‌سازد؛ پیش از وجود تلاش، موفقیت یا تاریخ مرور فرض نمی‌کند. */
export function emptyMastery(grammarTitle: string): TopicMastery {
  return {
    grammarTitle,
    status: "new",
    recognitionScore: 0,
    writingScore: 0,
    speakingScore: 0,
    repairScore: 0,
    transferScore: 0,
    automaticityScore: 0,
    successfulReviews: 0,
    activeErrorCount: 0,
    lastSuccessAt: null,
    nextReviewAt: null,
  };
}

/** میانگین گرد‌شدهٔ اعداد را برای نمایش شاخص تمرین می‌دهد؛ آرایهٔ خالی صفر است تا تقسیم بر صفر رخ ندهد. */
function average(values: number[]) {
  if (values.length === 0) return 0;
  return Math.round(
    values.reduce((sum, value) => sum + value, 0) / values.length,
  );
}

/**
 * در draft قابل‌تغییر، شاخص‌های یک درس را از تلاش‌ها، اصلاح‌های باز و مرورهای همان درس بازحساب می‌کند؛ مقدار مستقلی برنمی‌گرداند.
 * میانگین هر شیوه فقط از پنج تلاش آخرِ verified است؛ وضعیت‌های تاریخی این مدل برچسب تمرین‌اند و مدرک CEFR نیستند.
 * recordAttempt و setTodayGrammar پس از تغییر سوابق این تابع را صدا می‌زنند تا کارت پیشرفت با همان داده سازگار بماند.
 */
export function recalculateMastery(draft: AppState, grammarTitle: string) {
  const current = draft.mastery[grammarTitle] ?? emptyMastery(grammarTitle);
  const attempts = draft.attempts.filter(
    (attempt) => attempt.grammarTitle === grammarTitle,
  );
  // این محاسبهٔ محلی شیوه را می‌گیرد؛ تلاش تأییدنشده وارد میانگین عملکرد هیچ شیوه‌ای نمی‌شود.
  const scoreFor = (mode: AttemptMode) =>
    average(
      attempts
        .filter((attempt) => attempt.mode === mode && attempt.verified === true)
        .slice(-5)
        .map((attempt) => attempt.accuracyScore),
    );

  current.recognitionScore = scoreFor("recognition");
  current.writingScore = scoreFor("writing");
  current.speakingScore = scoreFor("speaking");
  current.repairScore = scoreFor("repair");
  current.transferScore = scoreFor("transfer");
  current.activeErrorCount = draft.errors.filter(
    (error) =>
      error.grammarTitle === grammarTitle && error.repairStatus !== "fixed",
  ).length;
  current.successfulReviews = draft.reviews.filter(
    (review) =>
      review.sourceType === "grammar_topic" &&
      review.sourceId === grammarTitle &&
      review.status === "done",
  ).length;
  current.nextReviewAt =
    draft.reviews
      .filter(
        (review) =>
          review.sourceType === "grammar_topic" &&
          review.sourceId === grammarTitle &&
          review.status === "pending",
      )
      .toSorted((a, b) => a.dueAt - b.dueAt)[0]?.dueAt ?? null;
  current.automaticityScore = average([
    current.recognitionScore,
    current.writingScore,
    current.speakingScore,
    current.repairScore,
    current.transferScore,
  ]);

  if (
    current.recognitionScore >= 85 &&
    current.writingScore >= 80 &&
    current.speakingScore >= 80 &&
    current.repairScore >= 80 &&
    current.transferScore >= 75 &&
    current.successfulReviews >= 2 &&
    current.activeErrorCount <= 1
  ) {
    current.status = "automatic";
  } else if (
    current.writingScore >= 75 &&
    current.speakingScore >= 75 &&
    current.transferScore >= 70
  ) {
    current.status = "stable";
  } else if (
    current.writingScore >= 60 ||
    current.speakingScore >= 60 ||
    current.recognitionScore >= 70
  ) {
    current.status = "usable";
  } else if (attempts.length > 0) {
    current.status = "learning";
  } else {
    current.status = "new";
  }

  current.lastSuccessAt =
    attempts
      .filter((attempt) => attempt.passed)
      .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
      ?.createdAt ?? null;
  draft.mastery[grammarTitle] = current;
}

// Grammar practice does not certify an overall CEFR level.
/** عمداً null می‌دهد: درصد تمرین‌های گرامر ارزیابی مستقلِ سطح کلی زبان نیست و نباید خودکار سطح تأییدشده بسازد. */
function deriveVerifiedLevel(): CefrLevel | null {
  return null;
}

/** فیلد سطح تأییدشده را در state با سیاست deriveVerifiedLevel هماهنگ می‌کند؛ خوداظهاری و سایر انتخاب‌های کاربر دست‌نخورده‌اند. */
function refreshVerifiedLevel(state: AppState) {
  if (!state.learner.selfDeclaredLevel) {
    state.learner.verifiedLevel = null;
    return;
  }
  state.learner.verifiedLevel = deriveVerifiedLevel();
}

const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;

/** فاصلهٔ جاری، موفقیت، نمره و رشتهٔ موفقیت را به یکی از ۱/۳/۷/۱۴/۳۰ روز تبدیل می‌کند؛ شکست یک گام عقب و موفقیت قوی دو گام جلو می‌رود. */
export function adaptiveReviewInterval(
  currentInterval: number,
  successful: boolean,
  score: number,
  successStreak: number,
) {
  const currentIndex = Math.max(
    0,
    REVIEW_INTERVALS.findIndex((interval) => interval >= currentInterval),
  );
  if (!successful) {
    return REVIEW_INTERVALS[Math.max(0, currentIndex - 1)] ?? 1;
  }
  const confidentAdvance = score >= 95 && successStreak >= 2 ? 2 : 1;
  return (
    REVIEW_INTERVALS[
      Math.min(REVIEW_INTERVALS.length - 1, currentIndex + confidentAdvance)
    ] ?? 30
  );
}

/** The settings toggles are the learner's consent; the profile shares them across apps. */
/** انتخاب‌های واقعی تنظیمات را به قرارداد حریم خصوصی پروفایل مشترک نگاشت می‌کند؛ فعال‌کردن اشتراک، صوت یا شبکه را از فعالیت تمرین حدس نمی‌زند. */
export function profilePrivacy(state: AppState) {
  return {
    shareAcrossApps: state.learner.shareAcrossApps,
    allowOnlineAI: state.settings.onlineFeedback,
    storeAudio: state.settings.saveAudio,
    includeEvidenceInExport: state.learner.includeEvidenceInExport,
  };
}

/** از سوابق واقعی تعداد فعالیت روزانه و خطاهای باز را می‌سازد؛ درصدها و متن‌های فاقد داوری، ابعاد مهارت یا نمونهٔ گفتار/نوشتار تأییدشده نمی‌شوند. */
export function buildEnglishEvidence(state: AppState): EvidenceSummary {
  const counts = new Map<string, number>();
  for (const attempt of state.attempts) {
    const date = attempt.createdAt.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date))
      counts.set(date, (counts.get(date) ?? 0) + 1);
  }
  // Historical percentages and transcripts lack independent review provenance.
  // Retain activity while leaving proficiency dimensions unknown.
  return {
    ...emptyEvidenceSummary(),
    criticalErrorCount: state.errors.filter(
      (error) =>
        error.repairStatus !== "fixed" && error.errorClass !== "spelling",
    ).length,
    dailyActivity: [...counts]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, practiceCount]) => ({
        date,
        practiceCount,
        speakingSamples: 0,
        writingSamples: 0,
        spontaneousSamples: 0,
        delayedReviews: 0,
        averageScore: null,
      })),
  };
}

interface StoreValue {
  state: AppState;
  hydrated: boolean;
  mutate: (mutation: (draft: AppState) => void) => void;
  replaceState: (state: AppState) => void;
  recordAttempt: (attempt: Omit<Attempt, "id" | "createdAt">) => void;
  setTodayGrammar: (grammar: GrammarUnit) => void;
  setOnlineFeedback: (enabled: boolean) => void;
  setRecordingChoice: (enabled: boolean) => void;
}

const AppStoreContext = React.createContext<StoreValue | null>(null);

/**
 * مالک وضعیت محلی انگلیسی است: hydration امن، ثبت تغییرات، ادغام پروفایل و اتصال اختیاری تقویم را برای فرزندان فراهم می‌کند.
 * عملیات عمومی context داده را از mutate/replaceState عبور می‌دهند؛ mutationVersion مانع جایگزینی انتخاب تازه با خواندن دیررس پروفایل می‌شود.
 * effectها پس از آماده‌شدن ذخیره اجرا می‌شوند؛ شکست ذخیره در رابط هشدار دارد و دادهٔ خوانده‌نشده پیش از بازیابی بازنویسی نمی‌شود.
 */
export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [persistenceProblem, setPersistenceProblem] = React.useState(false);
  const [recoveryNotice, setRecoveryNotice] = React.useState("");
  const [state, setState] = React.useState<AppState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = React.useState(false);
  const [profileReady, setProfileReady] = React.useState(false);
  const [profilePersistenceProblem, setProfilePersistenceProblem] =
    React.useState(false);
  const mutationVersion = React.useRef(0);

  // بارگذاری اولیه فقط یک‌بار است؛ دادهٔ خراب قرنطینه و نسخهٔ آینده پیش از نرمال‌سازی کپی می‌شود.
  React.useEffect(() => {
    localStorage.removeItem(RETIRED_PRIVATE_STORAGE_KEY);
    const stored = readStoredState(
      localStorage,
      STORAGE_KEY,
      STATE_VERSION,
      STORAGE_RECOVERY_NAMESPACE,
    );
    if (stored.kind === "ok") {
      setState(normalizeAppState(stored.value));
      if (stored.newerSnapshotKey)
        setRecoveryNotice(
          "This progress was saved by a newer app version. An untouched copy was kept in this browser; update the app to use every feature.",
        );
    } else {
      setState(migrateLegacy());
      if (stored.kind === "corrupt")
        setRecoveryNotice(
          stored.quarantineKey === STORAGE_KEY ? "The saved progress could not be read. Its original data is protected and new changes cannot be saved until you export a backup or restore valid progress." : "The saved progress could not be read, so the app started from defaults. The unreadable copy was kept in this browser and is included in a Settings export.",
        );
    }
    setHydrated(true);
  }, []);

  // ذخیرهٔ واکنشی تا پایان hydration صبر می‌کند تا DEFAULT_STATE روی پیشرفت موجود نوشته نشود.
  const incomingState = React.useRef<AppState | null>(null);
  const savedState = React.useRef<AppState | null>(null);
  const onHelp = usePathname() === "/support";
  React.useEffect(() => {
    if (!hydrated || incomingState.current === state) return;
    if (savedState.current !== state) {
      const saved = persistAppState(state);
      setPersistenceProblem(!saved);
      if (!saved) return;
      savedState.current = state;
    }
    // Help needs no catalog. Resume the import on client-side return without
    // writing the same state over a newer copy saved by another tab.
    if (!onHelp)
      void syncLegacyPracticeInBrowser("en").catch((error) =>
        window.dispatchEvent(
          new CustomEvent("automaticity-sync-error", { detail: String(error) }),
        ),
      );
  }, [hydrated, state, onHelp]);

  React.useEffect(() => {
    function syncFromAnotherTab(event: StorageEvent) {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        // Read the latest value. Multiple storage events may already be queued.
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw !== event.newValue) return;
        const value = JSON.parse(raw);
        if (!value || typeof value !== "object" || Array.isArray(value) || !value.settings) return;
        const next = normalizeAppState(value);
        mutationVersion.current += 1;
        incomingState.current = next;
        setState(next);
      } catch {
        // Never replace a working in-memory session with unreadable data.
      }
    }
    window.addEventListener("storage", syncFromAnotherTab);
    return () => window.removeEventListener("storage", syncFromAnotherTab);
  }, []);

  React.useEffect(() => {
    // Browsers grant persistent storage more readily after a user gesture,
    // so the request waits for the first interaction instead of page load.
    if (!hydrated) return;
    // اولین تعامل، درخواست پایداری را اجرا و هر دو شنونده را حذف می‌کند؛ مجوز را تکراری درخواست نمی‌کنیم.
    const request = () => {
      void requestPersistentStorage();
      window.removeEventListener("pointerdown", request);
      window.removeEventListener("keydown", request);
    };
    window.addEventListener("pointerdown", request, { once: true });
    window.addEventListener("keydown", request, { once: true });
    return () => {
      window.removeEventListener("pointerdown", request);
      window.removeEventListener("keydown", request);
    };
  }, [hydrated]);

  // تنظیمات خواندن فقط ویژگی‌های نمایشی ریشه را عوض می‌کنند؛ cleanup اثر این provider را از DOM برمی‌دارد.
  React.useEffect(() => {
    const root = document.documentElement;
    root.dataset.readingProfile = state.settings.readingProfile;
    root.dataset.textScale = String(state.settings.textScale);
    root.dataset.lowStimulation = String(state.settings.lowStimulation);
    return () => {
      delete root.dataset.readingProfile;
      delete root.dataset.textScale;
      delete root.dataset.lowStimulation;
    };
  }, [
    state.settings.lowStimulation,
    state.settings.readingProfile,
    state.settings.textScale,
  ]);

  React.useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    // اگر کاربر هنگام خواندن ناهمگام تغییری بدهد، نتیجهٔ قدیمی حق بازنویسی آن انتخاب را ندارد.
    const versionAtRead = mutationVersion.current;
    void readLearnerProfile()
      .then((profile) => {
        if (cancelled) return;
        if (mutationVersion.current !== versionAtRead) {
          setProfileReady(true);
          return;
        }
        setState((current) => {
          const shared = profile.languages.english;
          const onlineFeedback = reconcileOnlineFeedbackChoice(
            current.settings.onlineFeedback,
            profile.privacy.allowOnlineAI,
          );
          return normalizeAppState({
            ...current,
            settings: {
              ...current.settings,
              saveAudio: profile.privacy.storeAudio,
              onlineFeedback,
            },
            learner: {
              ...current.learner,
              displayName: profile.displayName || current.learner.displayName,
              avatarDataUrl: profile.avatarDataUrl,
              selfDeclaredLevel: profile.privacy.shareAcrossApps
                ? (shared.selfDeclaredLevel ??
                  current.learner.selfDeclaredLevel)
                : current.learner.selfDeclaredLevel,
              verifiedLevel: null,
              placementMode: profile.privacy.shareAcrossApps
                ? shared.placementMode
                : current.learner.placementMode,
              placementCheckedAt: profile.privacy.shareAcrossApps
                ? shared.placementCheckedAt
                : current.learner.placementCheckedAt,
              shareAcrossApps: profile.privacy.shareAcrossApps,
              allowOnlineAI: onlineFeedback,
              includeEvidenceInExport: profile.privacy.includeEvidenceInExport,
            },
          });
        });
        setProfileReady(true);
      })
      .catch(() => {
        setProfilePersistenceProblem(true);
        setProfileReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [hydrated]);

  React.useEffect(() => {
    if (!hydrated || !profileReady) return;
    // ادغام پس از آماده‌شدن هر دو منبع با تأخیر کوتاه انجام می‌شود؛ دادهٔ سطح فقط با رضایت اشتراک ارسال می‌شود.
    const timer = window.setTimeout(() => {
      // Recording choices are written on toggle. A delayed update from another tab
      // must never overwrite a more recent refusal.
      const privacy: Partial<ReturnType<typeof profilePrivacy>> = profilePrivacy(state);
      delete privacy.storeAudio;
      const update = {
        displayName: state.learner.displayName,
        avatarDataUrl: state.learner.avatarDataUrl,
        privacy,
        ...(state.learner.shareAcrossApps
          ? {
              language: "english" as const,
              track: {
                selfDeclaredLevel: state.learner.selfDeclaredLevel,
                verifiedLevel: state.learner.verifiedLevel,
                placementMode: state.learner.placementMode,
                placementCheckedAt: state.learner.placementCheckedAt,
                evidence: buildEnglishEvidence(state),
              },
            }
          : {}),
      };
      void mergeLearnerProfile(update).catch(() =>
        setProfilePersistenceProblem(true),
      );
    }, 750);
    return () => window.clearTimeout(timer);
  }, [hydrated, profileReady, state]);

  React.useEffect(() => {
    if (!hydrated || !profileReady) return;
    let cancelled = false;
    // بازگشت به پنجره، فقط هویت نمایشی را از پروفایل مشترک تازه می‌کند و پاسخ‌ها/پیشرفت محلی را جایگزین نمی‌کند.
    const refreshIdentity = () => {
      void readLearnerProfile()
        .then((profile) => {
          if (cancelled) return;
          setState((current) =>
            normalizeAppState({
              ...current,
              learner: {
                ...current.learner,
                displayName: profile.displayName,
                avatarDataUrl: profile.avatarDataUrl,
              },
            }),
          );
        })
        .catch(() => undefined);
    };
    window.addEventListener("focus", refreshIdentity);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", refreshIdentity);
    };
  }, [hydrated, profileReady]);

  React.useEffect(() => {
    if (!hydrated || !window.studyCalendar) return;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const calendar = await readDesktopCalendarStatus();
          if (calendar.connected) {
            await window.studyCalendar?.sync(appStateCalendarEvents(state));
          }
        } catch {
          // A manual sync in Settings reports actionable Google errors.
        }
      })();
    }, 2_500);
    return () => window.clearTimeout(timer);
  }, [hydrated, state]);

  /** callback تغییر را روی کپی مستقل state اجرا می‌کند؛ نتیجه ذخیره و منتشر می‌شود و شمارهٔ تغییر، خواندن دیررس پروفایل را بی‌اثر می‌کند. */
  const mutate = React.useCallback((mutation: (draft: AppState) => void) => {
    mutationVersion.current += 1;
    setState((current) => {
      const draft = structuredClone(current);
      mutation(draft);
      refreshVerifiedLevel(draft);
      persistAppState(draft);
      return draft;
    });
  }, []);

  const setRecordingChoice = React.useCallback(
    (enabled: boolean) => {
      void persistRecordingChoice(enabled).then((saved) => {
        if (!saved) setProfilePersistenceProblem(true);
      });
      mutate((draft) => {
        draft.settings.saveAudio = enabled;
      });
    },
    [mutate],
  );

  const setOnlineFeedback = React.useCallback(
    (enabled: boolean) => {
      setProfilePersistenceProblem(!writeOnlineFeedbackChoice(enabled));
      mutate((draft) => {
        draft.settings.onlineFeedback = enabled;
        draft.learner.allowOnlineAI = enabled;
      });
    },
    [mutate],
  );

  /** وضعیت جایگزینِ واردشده را نرمال و ذخیره می‌کند؛ سیاست سطح تأییدشده پیش از انتشار دوباره اعمال می‌شود. */
  const replaceState = React.useCallback((next: AppState) => {
    mutationVersion.current += 1;
    const normalized = normalizeAppState(next);
    refreshVerifiedLevel(normalized);
    persistAppState(normalized);
    setState(normalized);
  }, []);

  /** تلاشِ بدون شناسه/زمان را دریافت، شناسه و زمان واقعی اضافه و فعالیت امروز و شاخص همان درس را از طریق mutate به‌روز می‌کند. */
  const recordAttempt = React.useCallback(
    (attempt: Omit<Attempt, "id" | "createdAt">) => {
      mutate((draft) => {
        draft.attempts.push({
          ...attempt,
          id: makeId("attempt"),
          createdAt: new Date().toISOString(),
        });
        draft.activity[todayKey()] = Math.max(
          1,
          draft.activity[todayKey()] ?? 0,
        );
        recalculateMastery(draft, attempt.grammarTitle);
      });
    },
    [mutate],
  );

  /** درس انتخاب‌شده را برای امروز ثبت می‌کند؛ فقط در نبود مرور معلقِ همان عنوان، یک مرور یک‌روزه می‌سازد تا انتخاب تکراری مرور تکراری نسازد. */
  const setTodayGrammar = React.useCallback(
    (grammar: GrammarUnit) => {
      mutate((draft) => {
        draft.learner.selfDeclaredLevel = grammar.level;
        draft.todayGrammar = {
          title: grammar.title,
          level: grammar.level,
          date: todayKey(),
        };
        if (
          !draft.reviews.some(
            (review) =>
              review.sourceType === "grammar_topic" &&
              review.sourceId === grammar.title &&
              review.status === "pending",
          )
        ) {
          draft.reviews.push({
            id: makeId("review"),
            sourceType: "grammar_topic",
            sourceId: grammar.title,
            topic: grammar.title,
            original: grammar.rule,
            corrected: grammar.rule,
            intervalDays: 1,
            dueAt: Date.now() + 86_400_000,
            successStreak: 0,
            stabilityScore: 0,
            mode: "production",
            status: "pending",
          });
        }
        recalculateMastery(draft, grammar.title);
      });
    },
    [mutate],
  );

  // context از وضعیت و چهار عمل عمومی ساخته می‌شود؛ مصرف‌کنندگان دسترسی مستقیم به setState دریافت نمی‌کنند.
  const value = React.useMemo(
    () => ({
      state,
      hydrated,
      mutate,
      replaceState,
      recordAttempt,
      setTodayGrammar,
      setOnlineFeedback,
      setRecordingChoice,
    }),
    [
      state,
      hydrated,
      mutate,
      replaceState,
      recordAttempt,
      setTodayGrammar,
      setOnlineFeedback,
      setRecordingChoice,
    ],
  );

  return (
    <AppStoreContext.Provider value={value}>
      {persistenceProblem ? (
        <p
          role="alert"
          className="border border-red-700 bg-white p-4 text-red-800"
        >
          Changes could not be saved. Keep this tab open and export your data
          from Settings before trying again.
        </p>
      ) : null}
      {profilePersistenceProblem ? (
        <p
          role="alert"
          className="border border-red-700 bg-white p-4 text-red-800"
        >
          The shared profile could not be saved. Keep this tab open and export
          your data from Settings; any unreadable saved profile was kept
          unchanged.
        </p>
      ) : null}
      {recoveryNotice ? (
        <p
          role="status"
          className="border border-amber-700 bg-white p-4 text-amber-900"
        >
          {recoveryNotice}
        </p>
      ) : null}
      {children}
    </AppStoreContext.Provider>
  );
}

/** context آمادهٔ provider را برمی‌گرداند؛ استفاده بیرون از provider خطای صریح دارد تا دادهٔ پیش‌فرض به‌جای دادهٔ واقعی مصرف نشود. */
export function useAppStore() {
  const store = React.useContext(AppStoreContext);
  if (!store)
    throw new Error("useAppStore must be used inside AppStoreProvider");
  return store;
}

/** برنامهٔ تاریخ محلی امروز را می‌خواند؛ در نبود آن برنامهٔ خالیِ بدون پاسخ می‌دهد و سوابق روزهای دیگر را تغییر نمی‌دهد. */
export function currentDailyPlan(state: AppState): DailyPlan {
  return state.dailyPlans[todayKey()] ?? { completed: [], answers: {} };
}
