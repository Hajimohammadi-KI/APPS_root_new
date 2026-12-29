import {
  oralPatterns,
  type OralLanguage,
  type OralPattern,
} from "./oral-grammar-bank";

export type OralStage = "first" | "repeat" | "transfer" | "delayed";
export type OralAccuracy = "used" | "repair" | "unsure";
export type OralEase = "easy" | "effort" | "stopped" | "unsure";
export type OralAttempt = {
  stage: OralStage;
  prompt: number;
  fresh: boolean;
  assisted: boolean;
  spoken: boolean;
  accuracy: OralAccuracy | null;
  ease: OralEase | null;
};
type Current = Omit<OralAttempt, "spoken" | "accuracy" | "ease"> & {
  spoken: boolean | null;
};
export type OralSession = {
  version: 1;
  id: string;
  language: OralLanguage;
  pattern: string;
  day: string;
  current: Current | null;
  attempts: OralAttempt[];
  completedDay: string | null;
  nextReview: string | null;
  interval: number;
  delayed: boolean;
};
type Reader = Pick<Storage, "getItem" | "length" | "key">;
type Writer = Reader & Pick<Storage, "setItem">;

const DAY = 86400000;
function validDay(day: unknown): day is string {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const value = Date.parse(`${day}T00:00:00Z`);
  return (
    Number.isFinite(value) && new Date(value).toISOString().slice(0, 10) === day
  );
}
function addDays(day: string, count: number) {
  if (!validDay(day)) throw Error("Invalid date");
  return new Date(Date.parse(`${day}T00:00:00Z`) + DAY * count)
    .toISOString()
    .slice(0, 10);
}
const stages = ["first", "repeat", "transfer", "delayed"] as const;
const accuracies = ["used", "repair", "unsure"] as const;
const easeValues = ["easy", "effort", "stopped", "unsure"] as const;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const oralPrefix = (language: OralLanguage) =>
  `oral-grammar:v1:${language}:`;
const key = (s: OralSession) => oralPrefix(s.language) + s.id;
export function getPattern(language: OralLanguage, id: string) {
  const pattern = oralPatterns[language].find((p) => p.id === id);
  if (!pattern) throw Error("Unknown grammar pattern");
  return pattern;
}
function checkAttempt(
  value: OralAttempt | Current,
  count: number,
  current: boolean,
) {
  if (
    !value ||
    !stages.includes(value.stage) ||
    !Number.isSafeInteger(value.prompt) ||
    value.prompt < 0 ||
    value.prompt >= count ||
    typeof value.fresh !== "boolean" ||
    typeof value.assisted !== "boolean" ||
    (value.stage === "repeat" && (!value.assisted || value.fresh))
  )
    return false;
  if (current)
    return value.spoken === null || typeof value.spoken === "boolean";
  const a = value as OralAttempt;
  return (
    typeof a.spoken === "boolean" &&
    (a.spoken
      ? accuracies.includes(a.accuracy as OralAccuracy) &&
        easeValues.includes(a.ease as OralEase)
      : a.accuracy === null && a.ease === null)
  );
}
function expectedStages(delayed: boolean): OralStage[] {
  return delayed ? ["delayed"] : ["first", "repeat", "transfer"];
}
export function parseOralSession(
  raw: string,
  language: OralLanguage,
): OralSession {
  const s = JSON.parse(raw) as OralSession;
  if (
    s?.version !== 1 ||
    s.language !== language ||
    !uuid.test(s.id) ||
    typeof s.pattern !== "string" ||
    !validDay(s.day) ||
    typeof s.delayed !== "boolean" ||
    !Array.isArray(s.attempts) ||
    ![0, 1, 3, 7].includes(s.interval)
  )
    throw Error("Invalid oral practice history");
  const count = getPattern(language, s.pattern).prompts.length;
  const sequence = expectedStages(s.delayed);
  if (
    s.attempts.length > sequence.length ||
    !s.attempts.every(
      (a, i) => checkAttempt(a, count, false) && a.stage === sequence[i],
    )
  )
    throw Error("Invalid oral attempts");
  if (s.attempts.length >= 2 && s.attempts[1]?.prompt !== s.attempts[0]?.prompt)
    throw Error("Invalid repetition");
  if (s.attempts.length === sequence.length) {
    if (
      s.current !== null ||
      !validDay(s.completedDay) ||
      s.completedDay < s.day ||
      !validDay(s.nextReview) ||
      ![1, 3, 7].includes(s.interval) ||
      s.nextReview !== addDays(s.completedDay, s.interval)
    )
      throw Error("Invalid review date");
  } else {
    if (
      !s.current ||
      s.current.stage !== sequence[s.attempts.length] ||
      !checkAttempt(s.current, count, true) ||
      s.completedDay !== null ||
      s.nextReview !== null ||
      (s.current.stage === "repeat" &&
        s.current.prompt !== s.attempts[0]?.prompt)
    )
      throw Error("Invalid oral practice stage");
  }
  return s;
}

export function readOralSessions(store: Reader, language: OralLanguage) {
  const prefix = oralPrefix(language);
  const sessions: OralSession[] = [];
  let damaged = 0;
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (!k?.startsWith(prefix)) continue;
    const raw = store.getItem(k);
    if (raw === null) continue;
    try {
      const session = parseOralSession(raw, language);
      if (key(session) !== k) throw Error("Mismatched practice key");
      sessions.push(session);
    } catch {
      damaged++;
    }
  }
  return { sessions, damaged };
}
export function writeOralSession(
  store: Writer,
  previous: OralSession | null,
  next: OralSession,
) {
  const serialized = JSON.stringify(next);
  parseOralSession(serialized, next.language);
  const k = key(next);
  if (previous && key(previous) !== k) throw Error("Mismatched session");
  // Eine gespeicherte Phase nicht überschreiben, wenn ein anderer Tab weitergegangen ist.
  if (
    store.getItem(k) !== (previous === null ? null : JSON.stringify(previous))
  )
    throw Error("Practice changed in another tab");
  store.setItem(k, serialized);
  if (store.getItem(k) !== serialized)
    throw Error("Conflicting practice update");
}
export function lastCompleted(
  sessions: readonly OralSession[],
  pattern: string,
) {
  return (
    sessions
      .filter((s) => s.pattern === pattern && s.completedDay !== null)
      .sort(
        (a, b) =>
          (b.completedDay ?? "").localeCompare(a.completedDay ?? "") ||
          a.interval - b.interval ||
          a.id.localeCompare(b.id),
      )[0] ?? null
  );
}
export function duePattern(
  sessions: readonly OralSession[],
  language: OralLanguage,
  day: string,
) {
  return (
    oralPatterns[language]
      .map((p) => ({ pattern: p, latest: lastCompleted(sessions, p.id) }))
      .filter((x) => x.latest?.nextReview && x.latest.nextReview <= day)
      .sort((a, b) =>
        (a.latest?.nextReview ?? "").localeCompare(b.latest?.nextReview ?? ""),
      )[0]?.pattern ?? null
  );
}
function currentPrompt(
  pattern: OralPattern,
  history: readonly OralSession[],
  stage: OralStage,
  avoid?: number,
): Current {
  const seen = new Map<number, number>();
  for (const session of history)
    if (session.pattern === pattern.id) {
      // Eine angezeigte Aufgabe gilt auch bei Pause oder fehlender Antwort als bekannt.
      for (const a of [
        ...session.attempts,
        ...(session.current ? [session.current] : []),
      ])
        seen.set(a.prompt, (seen.get(a.prompt) ?? 0) + 1);
    }
  const eligible = pattern.prompts.map((_, i) => i).filter((i) => i !== avoid);
  const prompt = eligible.sort(
    (a, b) => (seen.get(a) ?? 0) - (seen.get(b) ?? 0) || a - b,
  )[0];
  if (prompt === undefined) throw Error("No suitable prompt");
  return {
    stage,
    prompt,
    fresh: !seen.has(prompt),
    assisted: false,
    spoken: null,
  };
}
export function beginOralSession(
  language: OralLanguage,
  pattern: string,
  day: string,
  id: string,
  history: readonly OralSession[],
): OralSession {
  if (!validDay(day) || !uuid.test(id) || history.some((s) => s.id === id))
    throw Error("Invalid session start");
  const rule = getPattern(language, pattern);
  const previous = lastCompleted(history, pattern);
  const delayed = !!previous?.nextReview && previous.nextReview <= day;
  return {
    version: 1,
    id,
    language,
    pattern,
    day,
    delayed,
    interval: previous?.interval ?? 0,
    current: currentPrompt(rule, history, delayed ? "delayed" : "first"),
    attempts: [],
    completedDay: null,
    nextReview: null,
  };
}
export function requestOralCue(s: OralSession): OralSession {
  if (!s.current || s.current.spoken !== null)
    throw Error("Expected an unsolved prompt");
  return { ...s, current: { ...s.current, assisted: true } };
}
export function reportOralResponse(
  s: OralSession,
  spoken: boolean,
): OralSession {
  if (!s.current || s.current.spoken !== null)
    throw Error("Expected an unsolved prompt");
  return { ...s, current: { ...s.current, spoken } };
}
export function reportedIndependent(a: OralAttempt) {
  return a.spoken && !a.assisted && a.stage !== "repeat";
}
export function finishOralStage(
  s: OralSession,
  accuracy: OralAccuracy | null,
  ease: OralEase | null,
  day: string,
  history: readonly OralSession[],
): OralSession {
  if (!s.current || s.current.spoken === null || !validDay(day) || day < s.day)
    throw Error("Report the attempt first");
  const a: OralAttempt = {
    ...s.current,
    spoken: s.current.spoken,
    accuracy,
    ease,
  };
  const p = getPattern(s.language, s.pattern);
  if (!checkAttempt(a, p.prompts.length, false))
    throw Error("Invalid self-assessment");
  const attempts = [...s.attempts, a];
  if (a.stage === "first")
    return {
      ...s,
      attempts,
      current: {
        stage: "repeat",
        prompt: a.prompt,
        fresh: false,
        assisted: true,
        spoken: null,
      },
    };
  if (a.stage === "repeat")
    return {
      ...s,
      attempts,
      current: currentPrompt(
        p,
        [
          ...history.filter((h) => h.id !== s.id),
          { ...s, attempts, current: null },
        ],
        "transfer",
        attempts[0]?.prompt,
      ),
    };
  // Die Selbstauskunft plant eine weitere Abrufgelegenheit, keinen geprüften Lernnachweis.
  // Bei bekannten Aufgaben, Hilfen oder unsicherer Einschätzung das Intervall nicht verlängern.
  const positive =
    reportedIndependent(a) &&
    a.fresh &&
    a.accuracy === "used" &&
    a.ease === "easy";
  const interval = s.delayed && positive ? (s.interval <= 1 ? 3 : 7) : 1;
  return {
    ...s,
    attempts,
    current: null,
    completedDay: day,
    interval,
    nextReview: addDays(day, interval),
  };
}
