import { validPersonal, type PersonalLog } from "./personal-items";
import { coachBank } from "./coach-bank";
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
  guided45: [
    ["retrieve", 5],
    ["automate", 10],
    ["spontaneous", 15],
    ["revisePattern", 10],
    ["dailyReport", 5],
  ],
  // Saved checkboxes address the original seven activities by index.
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
// Each stage partitions observed timer seconds by answer, feedback, and rule screen.
// Older diaries deliberately have no partition, so we never infer time from planned minutes.
export type EffortSeconds = [number, number, number];
const validEffort = (value: unknown, limit: number): value is EffortSeconds =>
  Array.isArray(value) &&
  value.length === 3 &&
  value.every((n) => Number.isSafeInteger(n) && n >= 0) &&
  value[0] + value[1] + value[2] <= limit;
type Entry = {
  effort?: EffortSeconds[];
  plan: CoachPlan;
  done: number[];
  resumePlan?: CoachPlan;
  elapsed?: number[];
  // Each completed stage points just past its last attempt in the full diary.
  boundaries?: number[];
};
export interface CoachState {
  version: 1;
  language: Language;
  started: string;
  prefs: CoachPreferences;
  days: Record<string, Entry>;
  cards: RecallCard[];
  snapshots: Snapshot[];
  training?: CoachTraining;
  // Include personal checks in existing per-language backup and sync, separate from mastery.
  personal?: PersonalLog;
  placementSkill?: string;
  // Material preference, not a certificate. Null means the short check had too little evidence.
  practiceBand?: "A" | "B" | "C" | null;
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
  45: "guided45",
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
const supportsSession = (plan: CoachPlan) =>
  plan === "guided45" || plan === "regular10";

function validEntry(
  v: unknown,
  day: string,
  attempts: readonly CoachAttempt[],
): v is Entry {
  if (
    !isRecord(v) ||
    typeof v.plan !== "string" ||
    !Object.hasOwn(coachBlocks, v.plan) ||
    !Array.isArray(v.done)
  )
    return false;
  const plan = v.plan as CoachPlan;
  const blocks = coachBlocks[plan];
  const { done, elapsed, boundaries, resumePlan } = v;
  if (
    done.length !== new Set(done).size ||
    !done.every((i) => Number.isInteger(i) && i >= 0 && i < blocks.length)
  )
    return false;
  if (
    resumePlan !== undefined &&
    (plan !== "regular10" ||
      typeof resumePlan !== "string" ||
      resumePlan === "regular10" ||
      !Object.hasOwn(coachBlocks, resumePlan))
  )
    return false;
  if (
    v.effort !== undefined &&
    (!Array.isArray(elapsed) ||
      !Array.isArray(v.effort) ||
      v.effort.length !== blocks.length ||
      !v.effort.every((part, i) => validEffort(part, elapsed[i])))
  )
    return false;
  if (elapsed === undefined && boundaries === undefined)
    return plan !== "guided45" || !done.length;
  if (
    !supportsSession(plan) ||
    !Array.isArray(elapsed) ||
    elapsed.length !== blocks.length ||
    !Array.isArray(boundaries) ||
    boundaries.length !== done.length ||
    !done.every((index, i) => index === i)
  )
    return false;
  if (
    !elapsed.every(
      (seconds, i) =>
        Number.isSafeInteger(seconds) &&
        seconds >= 0 &&
        seconds <= blocks[i]![1] * 60 &&
        (i <= done.length || seconds === 0),
    )
  )
    return false;
  return boundaries.every((end, i) => {
    const previous = i === 0 ? 0 : boundaries[i - 1];
    if (
      !Number.isSafeInteger(end) ||
      end < previous ||
      attempts[end - 1]?.day !== day
    )
      return false;
    return end > previous || blocks[i]![0] === "dailyReport";
  });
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
    (value.practiceBand !== undefined &&
      value.practiceBand !== null &&
      value.practiceBand !== "A" &&
      value.practiceBand !== "B" &&
      value.practiceBand !== "C") ||
    (value.placementSkill !== undefined &&
      !validText(value.placementSkill, 64)) ||
    value.language !== lang ||
    !validPrefs(value.prefs) ||
    !validDay(value.started) ||
    !isRecord(value.days) ||
    !Array.isArray(value.cards) ||
    !Array.isArray(value.snapshots)
  )
    return false;
  const start = value.started;
  if (
    value.personal !== undefined &&
    !validPersonal(value.personal, lang, start)
  )
    return false;
  const attempts = value.training?.attempts ?? [];
  return (
    Object.entries(value.days).every(
      ([day, entry]) =>
        validDay(day) && day >= start && validEntry(entry, day, attempts),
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
  placementSkill?: string,
  practiceBand?: CoachState["practiceBand"],
): CoachState {
  if (!validDay(started) || !validPrefs(prefs) || prefs.deadline < started)
    throw Error("Invalid coach settings");
  return {
    version: 1,
    language,
    started,
    prefs,
    ...(placementSkill ? { placementSkill } : {}),
    ...(placementSkill && practiceBand !== undefined ? { practiceBand } : {}),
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
      .filter(
        (d) =>
          d < day &&
          (state.days[d]!.done.length > 0 ||
            state.days[d]!.elapsed?.some((n) => n > 0)),
      )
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
  if (plan === "guided45" || state.days[day]?.elapsed)
    throw Error("Complete the active coach stage instead");
  if (!Number.isInteger(index) || index < 0 || index >= blocks.length)
    throw Error("Invalid coach step");
  const items = new Set(done);
  if (checked) items.add(index);
  else items.delete(index);
  return {
    ...state,
    days: {
      ...state.days,
      [day]: {
        ...state.days[day],
        plan,
        done: [...items].sort((a, b) => a - b),
      },
    },
  };
}
function attemptedToday(state: CoachState, day: string) {
  return state.training?.attempts.some((a) => a.day === day) ?? false;
}
export function canChooseCoachDay(state: CoachState, day: string) {
  const entry = state.days[day];
  return (
    validDay(day) &&
    day >= state.started &&
    !entry?.done.length &&
    !entry?.elapsed &&
    state.training?.help?.day !== day &&
    !attemptedToday(state, day)
  );
}
function setDay(state: CoachState, day: string, entry: Entry): CoachState {
  return { ...state, days: { ...state.days, [day]: entry } };
}
export function useGuidedDay(state: CoachState, day: string): CoachState {
  if (!canChooseCoachDay(state, day)) throw Error("Already started");
  return setDay(state, day, { plan: "guided45", done: [] });
}
export function chooseCoachDay(
  state: CoachState,
  day: string,
  short: boolean,
): CoachState {
  if (!canChooseCoachDay(state, day)) throw Error("Already started");
  const { plan, recommended } = coachDay(state, day);
  const full =
    plan === "regular10" ? (state.days[day]?.resumePlan ?? recommended) : plan;
  return setDay(
    state,
    day,
    short
      ? { plan: "regular10", done: [], resumePlan: full }
      : { plan: full, done: [] },
  );
}
const sumSeconds = (values: readonly number[]) =>
  values.reduce((sum, n) => sum + n, 0);

/** Counts only explicit timer deltas. Checklist ticks and manual time are separate. */
export function sessionProgress(state: CoachState, day: string) {
  const { plan, done, blocks } = coachDay(state, day);
  const entry = state.days[day];
  const firstOpen = blocks.findIndex((_, index) => !done.includes(index));
  const seconds = entry?.elapsed?.slice() ?? blocks.map(() => 0);
  const since = addDays(day, -6);
  const weeklySeconds = Object.entries(state.days).reduce(
    (sum, [date, other]) =>
      date >= since && date <= day && other.elapsed
        ? sum + sumSeconds(other.elapsed)
        : sum,
    0,
  );
  return {
    index: firstOpen < 0 ? blocks.length : firstOpen,
    seconds,
    total: sumSeconds(seconds),
    stageStart: entry?.boundaries?.at(-1) ?? 0,
    tracked:
      !!entry?.elapsed ||
      (supportsSession(plan) && !done.length && attemptedToday(state, day)),
    weeklySeconds,
  };
}
function currentStage(state: CoachState, day: string, index: number) {
  const { plan, done, blocks } = coachDay(state, day);
  const { index: active, seconds, stageStart } = sessionProgress(state, day);
  const entry = state.days[day];
  if (
    !supportsSession(plan) ||
    index !== active ||
    index >= blocks.length ||
    (done.length && !entry?.boundaries) ||
    (state.training?.attempts.at(-1)?.day ?? "") > day
  )
    throw Error("Invalid coach stage");
  return {
    block: blocks[index]!,
    stageStart,
    entry: {
      ...entry,
      plan,
      done,
      elapsed: seconds,
      boundaries: entry?.boundaries ?? [],
    },
  };
}

export function beginCoachStage(state: CoachState, day: string, index: number) {
  const { entry } = currentStage(state, day, index);
  return setDay(state, day, entry);
}
// Prompt for one repair before closing. A second failure stays due without trapping the learner.
export function needsCoachRetry(attempts: readonly CoachAttempt[]) {
  const last = attempts.at(-1),
    before = attempts.at(-2);
  return (
    last?.outcome === "error" &&
    !(before?.taskId === last.taskId && before?.outcome === "error")
  );
}
export function trackCoachTime(
  state: CoachState,
  day: string,
  index: number,
  secondsToAdd: number,
  part?: EffortSeconds,
): CoachState {
  if (!Number.isSafeInteger(secondsToAdd) || secondsToAdd <= 0)
    throw Error("Invalid coach time");
  const { block, entry } = currentStage(state, day, index);
  if (part) {
    if (!validEffort(part, secondsToAdd)) throw Error("Invalid coach activity");
    const effort: EffortSeconds[] =
      entry.effort?.slice() ?? entry.elapsed.map(() => [0, 0, 0]);
    const old = effort[index]!;
    const left = block[1] * 60 - entry.elapsed[index]!;
    // A crossing tick can overrun the cap. Classify only the seconds we can attribute safely.
    if (secondsToAdd <= left || part.some((n) => n === secondsToAdd)) {
      effort[index] = [
        old[0] + Math.min(left, part[0]),
        old[1] + Math.min(left, part[1]),
        old[2] + Math.min(left, part[2]),
      ];
    }
    entry.effort = effort;
  }
  entry.elapsed[index] = Math.min(
    block[1] * 60,
    entry.elapsed[index]! + secondsToAdd,
  );
  return setDay(state, day, entry);
}

export function coachEffort(state: CoachState, day: string) {
  const seconds: EffortSeconds = [0, 0, 0];
  for (const row of state.days[day]?.effort ?? []) {
    seconds[0] += row[0];
    seconds[1] += row[1];
    seconds[2] += row[2];
  }
  const measured = sumSeconds(seconds);
  return {
    seconds,
    measured,
    unclassified: sumSeconds(state.days[day]?.elapsed ?? []) - measured,
  };
}
export function finishCoachStage(
  state: CoachState,
  day: string,
  index: number,
  at = Date.now(),
): CoachState {
  const { block, entry, stageStart } = currentStage(state, day, index);
  const attempts = state.training?.attempts ?? [];
  if (
    block[0] !== "dailyReport" &&
    (attempts.length <= stageStart || attempts.at(-1)?.day !== day)
  )
    throw Error("Answer a question in the current stage first");
  if (
    block[0] === "revisePattern" &&
    needsCoachRetry(attempts.slice(stageStart).filter((a) => a.day === day))
  )
    throw Error("Retry the current error first");
  // The actual transition from practice to report starts both delayed clocks.
  // Unrelated exercises or open conversation cannot establish that the
  // baseline skill was actually practised, even after a cross-device merge.
  const log = state.personal;
  const cycle = log?.cycles[day];
  if (
    block[0] === "revisePattern" &&
    entry.plan === "guided45" &&
    log?.enabled &&
    cycle?.pre.length === 2 &&
    cycle.endedAt === undefined &&
    attempts.some(
      (a) =>
        a.day === day &&
        !a.conversation &&
        coachBank.some(
          (task) =>
            task.language === state.language &&
            task.id === a.taskId &&
            task.skill === cycle.skill,
        ),
    )
  ) {
    state = {
      ...state,
      personal: {
        ...log,
        cycles: { ...log.cycles, [day]: { ...cycle, endedAt: at } },
      },
    };
  }
  return setDay(state, day, {
    ...entry,
    done: [...entry.done, index],
    boundaries: [...entry.boundaries, attempts.length],
  });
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
      // Only a small catalog index can be restored. An unknown pair falls back to the original task.
      (a.example !== undefined &&
        (a.mode !== "text" ||
          a.conversation ||
          typeof a.example !== "number" ||
          !Number.isSafeInteger(a.example) ||
          a.example < 0 ||
          a.example > 255)) ||
      // Only a conversation may carry a bounded follow-up cue through backup or sync.
      (a.cue !== undefined &&
        (!a.conversation ||
          a.mode !== "text" ||
          typeof a.cue !== "string" ||
          !["uncertain", "reason", "compare", "condition"].includes(a.cue))) ||
      (a.conversation !== undefined &&
        (a.conversation !== true ||
          a.outcome !== "unrated" ||
          a.latencyMs !== null)) ||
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
