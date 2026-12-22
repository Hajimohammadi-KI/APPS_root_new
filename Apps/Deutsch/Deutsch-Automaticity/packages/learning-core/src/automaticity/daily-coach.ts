import type { CoachAttempt } from "./coach-policy";
import { isRecord, type Language } from "./contracts";
import type { LocalStore } from "./storage";

// A coach check means "I did this". This store never emits an attempt,
// changes an existing daily response goal, or authorizes a level change.
export const coachBlocks = {
  start1: [
    ["assess", 10],
    ["baseline", 10],
    ["goal", 10],
  ],
  start2: [
    ["listen", 10],
    ["detail", 10],
    ["repeat", 10],
  ],
  start3: [
    ["read", 10],
    ["collect", 10],
    ["sentences", 10],
  ],
  start4: [
    ["recall", 10],
    ["grammar", 10],
    ["repair", 10],
  ],
  start5: [
    ["outline", 10],
    ["speak", 10],
    ["retry", 10],
  ],
  start6: [
    ["messagePlan", 10],
    ["write", 10],
    ["rewrite", 10],
  ],
  start7: [
    ["recall", 10],
    ["compare", 10],
    ["reflect", 10],
  ],
  regular10: [
    ["retrieve", 4],
    ["spontaneous", 4],
    ["revisePattern", 2],
  ],
  regular45: [
    ["retrieve", 5],
    ["automate", 8],
    ["spontaneous", 10],
    ["transfer", 5],
    ["revisePattern", 8],
    ["studyRule", 4],
    ["dailyReport", 5],
  ],
  regular30: [
    ["recall", 5],
    ["listen", 10],
    ["grammar", 7],
    ["retry", 8],
  ],
  regular60: [
    ["recall", 10],
    ["detail", 15],
    ["read", 10],
    ["grammar", 10],
    ["write", 10],
    ["speak", 5],
  ],
  regular90: [
    ["recall", 10],
    ["dictation", 20],
    ["read", 15],
    ["pause", 5],
    ["grammar", 15],
    ["retry", 13],
    ["rewrite", 12],
  ],
  return1: [
    ["listen", 10],
    ["repeat", 5],
  ],
  return2: [
    ["recall", 7],
    ["sentences", 8],
  ],
  return3: [
    ["speak", 5],
    ["retry", 5],
    ["reflect", 5],
  ],
} as const;
export type CoachPlan = keyof typeof coachBlocks;
export type CoachActivity = (typeof coachBlocks)[CoachPlan][number][0];
export type CoachPreferences = {
  goal: string;
  deadline: string;
  time: string;
  available: number;
  minutes: 30 | 45 | 60 | 90;
  starter: boolean;
};
type RecallCard = {
  cue: string;
  answer: string;
  stage: number;
  due: string | null;
};
type Snapshot = { day: string; ratings: number[]; sample: string };
type Entry = { plan: CoachPlan; done: number[] };
export interface CoachState {
  version: 1;
  language: Language;
  started: string;
  prefs: CoachPreferences;
  days: Record<string, Entry>;
  cards: RecallCard[];
  snapshots: Snapshot[];
  training?: CoachTraining;
  sentenceWins?: Record<string, string>;
  drafts?: { day: string; text: string }[];
}
const intervals = [1, 3, 7, 14, 30] as const;
const starts = [
  "start1",
  "start2",
  "start3",
  "start4",
  "start5",
  "start6",
  "start7",
] as const;
const routine: Record<CoachPreferences["minutes"], CoachPlan> = {
  30: "regular30",
  45: "regular45",
  60: "regular60",
  90: "regular90",
};
const validDay = (v: unknown): v is string =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}$/u.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
export function addDays(day: string, n: number) {
  if (!validDay(day)) throw Error("Invalid coach day");
  return new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
}
export const weeklyTarget = (available: number) => Math.floor(available * 0.8);
export const coachKey = (language: Language) =>
  `automaticity:v2:${language}:daily-coach`;
const validText = (v: unknown, n: number) =>
  typeof v === "string" && v.trim().length > 0 && v.length <= n;
function validPrefs(p: unknown): p is CoachPreferences {
  return (
    isRecord(p) &&
    validText(p.goal, 180) &&
    validDay(p.deadline) &&
    typeof p.time === "string" &&
    /^(?:[01]\d|2[0-3]):[0-5]\d$/u.test(p.time) &&
    typeof p.starter === "boolean" &&
    typeof p.minutes === "number" &&
    [30, 45, 60, 90].includes(p.minutes) &&
    typeof p.available === "number" &&
    Number.isInteger(p.available) &&
    p.available >= 10 &&
    p.available <= 10080
  );
}
function validEntry(v: unknown): v is Entry {
  if (
    !isRecord(v) ||
    typeof v.plan !== "string" ||
    !Object.hasOwn(coachBlocks, v.plan) ||
    !Array.isArray(v.done)
  )
    return false;
  const count = coachBlocks[v.plan as CoachPlan].length;
  return (
    v.done.length === new Set(v.done).size &&
    v.done.every((i) => Number.isInteger(i) && i >= 0 && i < count)
  );
}
function validSnapshot(v: unknown): v is Snapshot {
  return (
    isRecord(v) &&
    validDay(v.day) &&
    Array.isArray(v.ratings) &&
    v.ratings.length === 4 &&
    v.ratings.every((i) => [0, 1, 2].includes(i)) &&
    validText(v.sample, 1600)
  );
}
function validCard(v: unknown): v is RecallCard {
  return (
    isRecord(v) &&
    validText(v.cue, 180) &&
    validText(v.answer, 320) &&
    typeof v.stage === "number" &&
    Number.isInteger(v.stage) &&
    v.stage >= 0 &&
    v.stage <= intervals.length &&
    (v.stage === intervals.length ? v.due === null : validDay(v.due))
  );
}
function validCoach(value: unknown, lang: Language): value is CoachState {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    (value.training !== undefined && !validTraining(value.training, lang)) ||
    value.language !== lang ||
    !validPrefs(value.prefs) ||
    !validDay(value.started) ||
    !isRecord(value.days) ||
    !Array.isArray(value.cards) ||
    !Array.isArray(value.snapshots)
  )
    return false;
  const start = value.started;
  return (
    Object.entries(value.days).every(
      ([day, entry]) => validDay(day) && day >= start && validEntry(entry),
    ) &&
    value.cards.every(validCard) &&
    (value.sentenceWins === undefined ||
      (isRecord(value.sentenceWins) &&
        Object.entries(value.sentenceWins).every(
          ([id, date]) => id.includes("/") && validDay(date) && date >= start,
        ))) &&
    (value.drafts === undefined ||
      (Array.isArray(value.drafts) &&
        value.drafts.every(
          (entry) =>
            isRecord(entry) &&
            validDay(entry.day) &&
            entry.day >= start &&
            validText(entry.text, 4000),
        ))) &&
    value.snapshots.every(
      (snapshot, i, all) =>
        validSnapshot(snapshot) &&
        snapshot.day >= start &&
        (!i || snapshot.day >= addDays(all[i - 1].day, 28)),
    )
  );
}
export function createCoach(
  language: Language,
  started: string,
  prefs: CoachPreferences,
): CoachState {
  if (!validDay(started) || !validPrefs(prefs) || prefs.deadline < started)
    throw Error("Invalid coach settings");
  return {
    version: 1,
    language,
    started,
    prefs,
    days: {},
    cards: [],
    snapshots: [],
  };
}
export function loadCoach(
  store: Pick<LocalStore, "getItem">,
  language: Language,
) {
  const raw = store.getItem(coachKey(language));
  if (raw === null) return null;
  const value: unknown = JSON.parse(raw);
  if (!validCoach(value, language)) throw Error("Invalid coach data");
  return value;
}
export function saveCoach(
  store: Pick<LocalStore, "getItem" | "setItem">,
  previous: CoachState | null,
  next: CoachState,
) {
  if (!validCoach(next, next.language)) throw Error("Invalid coach data");
  const current = loadCoach(store, next.language);
  if (JSON.stringify(previous) !== JSON.stringify(current))
    throw Error("Plan changed");
  const bytes = JSON.stringify(next),
    key = coachKey(next.language);
  store.setItem(key, bytes);
  if (store.getItem(key) !== bytes) throw Error("Plan could not be saved");
}
const complete = (entry: Entry) =>
  entry.done.length === coachBlocks[entry.plan].length;
export function coachDay(state: CoachState, day: string) {
  if (!validDay(day) || day < state.started)
    throw Error("Coach day predates start");
  const earlier = Object.keys(state.days)
    .filter((d) => d < day && complete(state.days[d]!))
    .sort();
  const started = earlier.filter((d) =>
    state.days[d]!.plan.startsWith("start"),
  ).length;
  const last = earlier.at(-1),
    lastPlan = last ? state.days[last]!.plan : null;
  const lastActivity =
    Object.keys(state.days)
      .filter((d) => d < day && state.days[d]!.done.length > 0)
      .sort()
      .at(-1) ?? state.started;
  const lastTrial = state.training?.attempts
    .filter((a) => a.day < day)
    .at(-1)?.day;
  const gap =
    (Date.parse(day) -
      Date.parse(
        lastTrial && lastTrial > lastActivity ? lastTrial : lastActivity,
      )) /
    86400000;
  const comeback =
    gap >= 8
      ? "return1"
      : lastPlan === "return1"
        ? "return2"
        : lastPlan === "return2"
          ? "return3"
          : null;
  const normal =
    (state.prefs.starter && starts[started]) || routine[state.prefs.minutes];
  const recommended = comeback ?? normal;
  const { plan, done } = state.days[day] ?? { plan: recommended, done: [] };
  const blocks = coachBlocks[plan];
  const week = Object.keys(state.days).filter(
    (d) => d >= addDays(day, -6) && d <= day,
  );
  const minutes = week.reduce((sum, d) => {
    const entry = state.days[d]!;
    return (
      sum +
      entry.done.reduce((total, i) => total + coachBlocks[entry.plan][i]![1], 0)
    );
  }, 0);
  return {
    plan,
    done,
    blocks,
    recommended,
    complete: done.length === blocks.length,
    reassess: gap > 30,
    weekMinutes: minutes,
    weekDays: week.filter((d) => complete(state.days[d]!)).length,
    starterDays:
      started +
      Number(plan.startsWith("start") && done.length === blocks.length),
  };
}
export function setCoachStep(
  state: CoachState,
  day: string,
  index: number,
  checked: boolean,
): CoachState {
  const { plan, done, blocks } = coachDay(state, day);
  if (!Number.isInteger(index) || index < 0 || index >= blocks.length)
    throw Error("Invalid coach step");
  const items = new Set(done);
  if (checked) items.add(index);
  else items.delete(index);
  return {
    ...state,
    days: {
      ...state.days,
      [day]: { plan, done: [...items].sort((a, b) => a - b) },
    },
  };
}
export function chooseCoachDay(
  state: CoachState,
  day: string,
  short: boolean,
): CoachState {
  const { done, recommended } = coachDay(state, day);
  if (done.length || state.training?.help?.day === day)
    throw Error("Already started");
  return {
    ...state,
    days: {
      ...state.days,
      [day]: { plan: short ? "regular10" : recommended, done: [] },
    },
  };
}
export function addRecall(
  state: CoachState,
  day: string,
  cue: string,
  answer: string,
): CoachState {
  const card = {
    cue: cue.trim(),
    answer: answer.trim(),
    stage: 0,
    due: addDays(day, 1),
  };
  if (!validCard(card)) throw Error("Invalid card");
  return { ...state, cards: [...state.cards, card] };
}
export function rateRecall(
  state: CoachState,
  day: string,
  index: number,
  rating: "again" | "hard" | "easy",
): CoachState {
  const card = state.cards[index];
  if (!validDay(day) || !card?.due || card.due > day)
    throw Error("Recall not due");
  const stage =
    rating === "easy" ? card.stage + 1 : rating === "again" ? 0 : card.stage;
  // A successful recall advances from day 1 to 3 to 7, not 1 + 3 + 7.
  const gap =
    intervals[stage] === undefined
      ? null
      : intervals[stage]! - (intervals[stage - 1] ?? 0);
  const updated = {
    ...card,
    stage,
    due: gap === null ? null : addDays(day, gap),
  };
  return {
    ...state,
    cards: state.cards.map((old, i) => (index === i ? updated : old)),
  };
}
export function nextSnapshotDay(state: CoachState) {
  const last = state.snapshots.at(-1);
  return last ? addDays(last.day, 28) : state.started;
}
export function recordSnapshot(
  state: CoachState,
  day: string,
  ratings: number[],
  sample: string,
): CoachState {
  const entry = { day, ratings, sample: sample.trim() };
  if (!validSnapshot(entry) || day < nextSnapshotDay(state))
    throw Error("Invalid comparison");
  return { ...state, snapshots: [...state.snapshots, entry] };
}
export function appendCoachDraft(
  state: CoachState,
  day: string,
  text: string,
): CoachState {
  if (!validDay(day) || day < state.started || !validText(text, 4000))
    throw Error("Invalid writing entry");
  return { ...state, drafts: [...(state.drafts ?? []), { day, text }] };
}

export type CoachTraining = {
  attempts: CoachAttempt[];
  timer: boolean;
  minutes: Record<string, number>;
  help?: { day: string; taskId: string };
};
function validTraining(t: unknown, lang: Language): t is CoachTraining {
  if (
    !isRecord(t) ||
    !Array.isArray(t.attempts) ||
    !isRecord(t.minutes) ||
    typeof t.timer !== "boolean"
  )
    return false;
  const seen = new Set<string>();
  const validTask = (id: unknown) =>
    typeof id === "string" &&
    id.startsWith(lang + "-") &&
    /^[a-z0-9-]{4,100}$/u.test(id);
  if (
    t.help !== undefined &&
    (!isRecord(t.help) || !validDay(t.help.day) || !validTask(t.help.taskId))
  )
    return false;
  if (
    !Object.entries(t.minutes).every(
      ([d, n]) =>
        validDay(d) &&
        typeof n === "number" &&
        Number.isInteger(n) &&
        n > 0 &&
        n <= 1440,
    )
  )
    return false;
  let previous = "";
  for (const a of t.attempts) {
    if (
      !isRecord(a) ||
      !validDay(a.day) ||
      a.day < previous ||
      !validTask(a.taskId) ||
      typeof a.id !== "string" ||
      !validText(a.id, 120) ||
      seen.has(a.id) ||
      typeof a.assisted !== "boolean" ||
      typeof a.phase !== "string" ||
      !["first", "retry", "transfer", "review", "diagnostic"].includes(
        a.phase,
      ) ||
      typeof a.outcome !== "string" ||
      !["match", "error", "unrated", "style"].includes(a.outcome)
    )
      return false;
    if (a.mode === "speech") {
      if (
        a.outcome !== "unrated" ||
        a.latencyMs !== null ||
        typeof a.durationMs !== "number" ||
        !Number.isSafeInteger(a.durationMs) ||
        a.durationMs < 1 ||
        a.durationMs > 3600000
      )
        return false;
    } else if (
      a.mode !== "text" ||
      (a.durationMs !== null &&
        (!a.assisted ||
          typeof a.durationMs !== "number" ||
          !Number.isSafeInteger(a.durationMs) ||
          a.durationMs < 1 ||
          a.durationMs > 3600000)) ||
      (a.latencyMs !== null &&
        (a.assisted ||
          typeof a.latencyMs !== "number" ||
          !Number.isSafeInteger(a.latencyMs) ||
          a.latencyMs < 0 ||
          a.latencyMs > 3600000))
    )
      return false;
    seen.add(a.id);
    previous = a.day;
  }
  return true;
}
