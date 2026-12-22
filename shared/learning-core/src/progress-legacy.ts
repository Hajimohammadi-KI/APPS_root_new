import { isRecord } from "./automaticity/contracts";

type Language = "de" | "en";
type Row = Record<string, unknown>;
type Check = (value: unknown) => boolean;
type Schema = Record<string, Check>;

export function legacyKey(lang: Language): string {
  return lang === "en"
    ? "grammar-automaticity:v27"
    : "GrammarAutomaticityV11_de";
}

const text: Check = (v) => typeof v === "string" && v.length <= 100_000;
const bool: Check = (v) => typeof v === "boolean";
const count: Check = (v) =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const score: Check = (v) => typeof v === "number" && v >= 0 && v <= 100;
const date: Check = (v) =>
  typeof v === "string" &&
  /^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d{3})?Z)?$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v.slice(0, 10);
const oneOf =
  (...values: string[]): Check =>
  (v) =>
    typeof v === "string" && values.includes(v);
const optional =
  (check: Check): Check =>
  (v) =>
    v === undefined || check(v);
const nullable =
  (check: Check): Check =>
  (v) =>
    v === null || check(v);
const list =
  (check: Check): Check =>
  (v) =>
    Array.isArray(v) && v.every(check);
const safeId = (v: unknown): v is string =>
  typeof v === "string" &&
  v.length > 0 &&
  v.length <= 300 &&
  !(v in Object.prototype) &&
  !/(?:password|api[-_]?key|credential|oauth|secret|token|__proto__|constructor|prototype)/iu.test(
    v,
  ) &&
  !/[\p{Cc}\p{Cs}]/u.test(v);

// Project known fields, never an entire learner object. The receiver separately
// requires an exact match, so even nested unexpected fields are rejected there.
function project(value: unknown, fields: Schema): Row | null {
  if (!isRecord(value)) return null;
  const result: Row = {};
  for (const [field, check] of Object.entries(fields)) {
    if (!check(value[field])) return null;
    if (value[field] !== undefined) result[field] = value[field];
  }
  return result;
}

const exact =
  (schema: Schema): Check =>
  (v) =>
    isRecord(v) &&
    Object.keys(v).every((key) => Object.hasOwn(schema, key)) &&
    project(v, schema) !== null;
const session = { id: safeId, date, transcript: text, corrected: text };
const topic = {
  topic: optional(text),
  level: optional(text),
  category: optional(text),
};
const timing = {
  accuracyScore: optional(score),
  fluencyScore: optional(score),
  latencyMs: optional(count),
};
const modes = ["recognition", "writing", "speaking", "repair", "transfer"];
const attempt = {
  id: safeId,
  inputText: text,
  correctedText: text,
  targetHit: bool,
  accuracyScore: score,
  verified: bool,
};
const repairStatus = oneOf("new", "scheduled", "improving", "fixed");
const errorClasses = [
  "word_order",
  "case",
  "article",
  "auxiliary",
  "ending",
  "tense",
  "agreement",
  "spelling",
  "other",
];
const error = {
  id: safeId,
  topic: text,
  explanation: text,
  occurrenceCount: count,
  repairStatus,
  nextRepairAt: count,
};
const reviewMode = oneOf("mixed", "repair", "production", "timed");
const review = {
  id: safeId,
  topic: text,
  original: text,
  corrected: text,
  sourceType: oneOf("grammar_topic", "error_item"),
  sourceId: text,
  successStreak: count,
  stabilityScore: score,
};
const collections = {
  en: {
    sessions: {
      ...session,
      topic: text,
      grammarTitle: text,
      seconds: count,
      targetUses: count,
    },
    attempts: {
      ...attempt,
      grammarTitle: text,
      mode: oneOf(...modes, "timed"),
      fluencyScore: score,
      latencyMs: nullable(count),
      passed: bool,
      createdAt: date,
    },
    reviews: {
      ...review,
      intervalDays: count,
      dueAt: count,
      mode: reviewMode,
      status: oneOf("pending", "done", "rescheduled"),
    },
    errors: {
      ...error,
      grammarTitle: text,
      errorClass: oneOf(...errorClasses),
      originalText: text,
      correctedText: text,
      lastSeenAt: date,
    },
  },
  de: {
    sessions: { ...session, ...timing, topic: nullable(exact(topic)) },
    attempts: {
      ...timing,
      ...attempt,
      date,
      topic: text,
      mode: oneOf(...modes),
    },
    reviews: {
      ...review,
      due: count,
      stage: count,
      mastered: optional(bool),
      lastSuccess: optional(count),
      reviewMode,
    },
    errors: {
      ...error,
      date,
      original: text,
      corrected: text,
      errorClass: oneOf(...errorClasses, "target_grammar"),
      lastSeenAt: count,
      successfulRepairs: count,
      repairPolicyVersion: optional(text),
      repairHistory: optional(
        list(
          exact({
            policyVersion: text,
            repairStatus,
            successfulRepairs: count,
          }),
        ),
      ),
      lastRepairHelpAt: optional(count),
      repairHelpOpen: optional(bool),
      critical: bool,
    },
  },
};

const status = oneOf("learning", "usable", "stable", "automatic");
const mastery = {
  en: {
    grammarTitle: text,
    status,
    recognitionScore: score,
    writingScore: score,
    speakingScore: score,
    repairScore: score,
    transferScore: score,
    automaticityScore: score,
    successfulReviews: count,
    activeErrorCount: count,
    lastSuccessAt: nullable(date),
    nextReviewAt: nullable(count),
  },
  de: {
    status,
    scores: exact({
      recognition: score,
      writing: score,
      speaking: score,
      repair: score,
      transfer: score,
      automaticity: score,
    }),
    successfulReviews: count,
    activeCriticalErrors: count,
    responseLatenciesMs: list(count),
    completedAt: optional(count),
    lastSuccessAt: optional(count),
    controlled: bool,
    free: bool,
    spoken: optional(bool),
  },
};

// Integrated skills saves the current selection separately from evidence for
// each step. A revised lesson must never inherit an older revision's credits.
const skills = "integratedSkills";
const skillFields = ["responses", "completedAt", "reviewDue"] as const;
const initialSelection = {
  activeLevel: "A1",
  activeUnitId: "a1-introductions",
  activeSkill: "listening",
  activeStep: 0,
};
const selectionSchema: Schema = {
  activeLevel: oneOf("A1", "A2", "B1", "B2", "C1", "C2"),
  activeUnitId: (v) =>
    safeId(v) &&
    v.length <= 120 &&
    /^[abc][12]-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v),
  activeSkill: oneOf("listening", "speaking", "reading", "writing"),
  activeStep: (v) => typeof v === "number" && count(v) && v <= 6,
};
const stepSchema: Schema = {
  responses: optional(text),
  completedAt: optional(date),
  reviewDue: optional(
    (v) =>
      typeof v === "number" && count(v) && v > 0 && v <= 8_640_000_000_000_000,
  ),
};

function skillsRecord(id: string, value: unknown) {
  if (id === "active") {
    const active = project(value, selectionSchema);
    return active &&
      String(active.activeUnitId).slice(0, 2).toUpperCase() ===
        active.activeLevel
      ? active
      : null;
  }
  const stage =
    /^[abc][12]-[a-z0-9]+(?:-[a-z0-9]+)*:(?:listening|speaking|reading|writing):(understand|recognise|recall|supported|independent|transfer|review)(?::content-\d{8}[a-z]?)?$/.exec(
      id,
    );
  if (!stage) return null;
  const step = project(value, stepSchema);
  if (
    !step ||
    !Object.keys(step).length ||
    (step.reviewDue !== undefined && stage[1] !== "review")
  )
    return null;
  return step;
}

function collectSkills(data: unknown, rows: Map<string, string>) {
  if (data === undefined) return;
  if (!isRecord(data)) throw Error("legacy_skills");
  const steps = new Map<string, Row>();
  for (const field of skillFields) {
    const entries = data[field];
    if (entries === undefined) continue;
    if (!isRecord(entries)) throw Error("legacy_skills");
    for (const [id, value] of Object.entries(entries)) {
      if (!safeId(id)) continue;
      const step = steps.get(id) ?? {};
      step[field] = value;
      steps.set(id, step);
    }
  }
  let hasSavedStep = false;
  for (const [id, step] of steps) {
    const selected = skillsRecord(id, step);
    if (!selected) continue;
    hasSavedStep = true;
    rows.set(rowKey("en", skills, id), JSON.stringify(selected));
  }
  const active = skillsRecord("active", data);
  if (
    active &&
    (hasSavedStep ||
      JSON.stringify(active) !== JSON.stringify(initialSelection))
  ) {
    rows.set(rowKey("en", skills, "active"), JSON.stringify(active));
  }
}

function updateSkills(
  state: Row,
  id: string,
  value: Row | undefined,
  known: boolean,
) {
  const data = (state[skills] ??= {});
  if (!isRecord(data)) throw Error("legacy_skills");
  if (id === "active") {
    if (value) {
      if (
        !skillsRecord(id, data) &&
        Object.keys(selectionSchema).some((key) => Object.hasOwn(data, key))
      )
        throw Error("legacy_selection");
      Object.assign(data, value);
    }
    return;
  }
  for (const field of skillFields) {
    const entries = (data[field] ??= {});
    if (!isRecord(entries) || (!known && Object.hasOwn(entries, id)))
      throw Error("legacy_step");
    if (value?.[field] === undefined) delete entries[id];
    else entries[id] = value[field];
  }
}

type Collection = keyof typeof collections.en;
const isCollection = (name: string): name is Collection =>
  Object.hasOwn(collections.en, name);
function progressRecord(
  lang: Language,
  name: string,
  id: string,
  value: unknown,
): Row | number | null {
  if (!safeId(id)) return null;
  if (name === skills) return lang === "en" ? skillsRecord(id, value) : null;
  if (isCollection(name)) {
    if (!isRecord(value) || value.id !== id) return null;
    if (name === "sessions" && lang === "de" && isRecord(value.topic)) {
      const fields = project(value.topic, topic);
      if (!fields) return null;
      return project({ ...value, topic: fields }, collections.de.sessions);
    }
    return project(value, collections[lang][name]);
  }
  if (name === "mastery") {
    const row = project(value, mastery[lang]);
    return row && (lang === "de" || row.grammarTitle === id) ? row : null;
  }
  if (id.length !== 10 || !date(id)) return null;
  if (name === "activity")
    return typeof value === "number" && count(value) && value > 0
      ? value
      : null;
  if (
    name !== "dailyPlans" ||
    !isRecord(value) ||
    !Array.isArray(value.completed) ||
    !isRecord(value.answers)
  )
    return null;
  const completed: unknown[] = value.completed;
  if (
    completed.some(
      (step) => typeof step !== "number" || !count(step) || step > 6,
    ) ||
    new Set(completed).size !== completed.length
  )
    return null;
  const answers: Row = {};
  for (const [key, answer] of Object.entries(value.answers)) {
    const parts =
      /^(automaticity|automatik):[a-z0-9äöüß-]+:(journal|transcript|practice|writing|speaking|shadow:\d+)$/.exec(
        key,
      );
    if (
      !parts ||
      parts[1] !== (lang === "de" ? "automatik" : "automaticity") ||
      !text(answer) ||
      !answer
    )
      continue;
    if (
      parts[2] === "journal" ||
      parts[2] === "transcript" ||
      answer === "done"
    )
      answers[key] = answer;
  }
  return completed.length || Object.keys(answers).length
    ? { completed, answers }
    : null;
}

function read(raw: string | null, lang: Language): Row {
  if (raw === null) return lang === "en" ? { version: 27 } : {};
  const state: unknown = JSON.parse(raw);
  if (
    !isRecord(state) ||
    (state.version !== undefined && state.version !== (lang === "en" ? 27 : 1))
  )
    throw Error("legacy_version");
  return state;
}

function rowKey(lang: Language, name: string, id: string) {
  return "legacy:" + lang + ":" + name + ":" + encodeURIComponent(id);
}

function extract(state: Row, lang: Language) {
  const rows = new Map<string, string>();
  if (lang === "en") collectSkills(state[skills], rows);
  const duplicate = new Set<string>();
  for (const name of [
    ...Object.keys(collections[lang]),
    "activity",
    "dailyPlans",
    "mastery",
  ]) {
    const data = state[name];
    if (data === undefined) continue;
    if (isCollection(name) ? !Array.isArray(data) : !isRecord(data))
      throw Error("legacy_collection");
    for (const [index, value] of Object.entries(data as Row)) {
      const id = isCollection(name)
        ? isRecord(value)
          ? value.id
          : null
        : index;
      if (!safeId(id)) continue;
      const key = rowKey(lang, name, id);
      if (duplicate.has(key)) {
        rows.delete(key);
        continue;
      }
      duplicate.add(key);
      const selected = progressRecord(lang, name, id, value);
      if (selected !== null) rows.set(key, JSON.stringify(selected));
    }
  }
  return rows;
}

export function collectLegacy(
  raw: string | null,
  lang: Language,
): Map<string, string> {
  return extract(read(raw, lang), lang);
}

function decode(key: string, encoded: string, lang: Language) {
  const [, , name = "", suffix = ""] = key.split(":");
  const id = decodeURIComponent(suffix);
  const value = progressRecord(lang, name, id, JSON.parse(encoded));
  if (
    value === null ||
    key !== rowKey(lang, name, id) ||
    encoded !== JSON.stringify(value)
  )
    throw Error("invalid_legacy");
  return { name, id, value };
}

export function validateLegacy(
  key: string,
  encoded: string,
  lang: Language,
): void {
  decode(key, encoded, lang);
}

function localAnswers(old: Row | undefined, previous: string | undefined) {
  if (old && (!isRecord(old.answers) || !Array.isArray(old.completed)))
    throw Error("legacy_plan");
  const answers: Row = { ...(old?.answers as Row) };
  if (previous)
    for (const answer of Object.keys(JSON.parse(previous).answers))
      delete answers[answer];
  return answers;
}

// Rows are the complete merged projection. Preserve device-only fields and
// unsupported records, even when other rows in the same collection change.
export function applyLegacy(
  raw: string | null,
  lang: Language,
  rows: Map<string, string>,
): string {
  const state = read(raw, lang);
  const before = extract(state, lang);
  const arrays = new Map<string, Map<string, number>>();
  for (const [key, encoded] of rows) {
    const { name, id, value } = decode(key, encoded, lang);
    if (before.get(key) === encoded) continue;
    if (name === skills && isRecord(value)) {
      updateSkills(state, id, value, before.has(key));
      continue;
    }
    if (isCollection(name)) {
      const data = (state[name] ??= []);
      if (!Array.isArray(data) || !isRecord(value))
        throw Error("legacy_collection");
      let positions = arrays.get(name);
      if (!positions) {
        positions = new Map();
        data.forEach((v: unknown, i: number) => {
          if (isRecord(v) && safeId(v.id)) positions?.set(v.id, i);
        });
        arrays.set(name, positions);
      }
      const pos = positions.get(id);
      if (pos === undefined) {
        data.push(value);
        continue;
      }
      if (!before.has(key) || name === "attempts" || name === "sessions")
        throw Error("immutable_legacy");
      const previous = data[pos] as Row;
      const updated = { ...previous };
      for (const field of Object.keys(collections[lang][name]))
        delete updated[field];
      data[pos] = { ...updated, ...value };
    } else {
      const data = (state[name] ??= {});
      if (!isRecord(data)) throw Error("legacy_collection");
      const old = data[id];
      if (name === "activity") {
        if (old !== undefined && !count(old)) throw Error("legacy_activity");
        data[id] = value;
        continue;
      }
      if (!isRecord(value) || (old !== undefined && !isRecord(old)))
        throw Error("legacy_record");
      const result = { ...old };
      if (name === "dailyPlans") {
        const answers = localAnswers(old, before.get(key));
        value.answers = { ...answers, ...(value.answers as Row) };
      } else {
        if (old && !before.has(key) && old.status !== "new")
          throw Error("legacy_mastery");
        for (const field of Object.keys(mastery[lang])) delete result[field];
      }
      data[id] = { ...result, ...value };
    }
  }
  const skillPrefix = rowKey("en", skills, "");
  for (const key of before.keys()) {
    if (key.startsWith(skillPrefix) && !rows.has(key)) {
      updateSkills(
        state,
        decodeURIComponent(key.slice(skillPrefix.length)),
        undefined,
        true,
      );
    }
  }
  for (const [name, data] of Object.entries(state)) {
    if (isCollection(name) && Array.isArray(data)) {
      state[name] = data.filter((entry: unknown) => {
        if (!isRecord(entry) || !safeId(entry.id)) return true;
        const key = rowKey(lang, name, entry.id);
        return !before.has(key) || rows.has(key);
      });
    } else if (
      ["activity", "dailyPlans", "mastery"].includes(name) &&
      isRecord(data)
    ) {
      for (const id of Object.keys(data)) {
        if (!safeId(id)) continue;
        const key = rowKey(lang, name, id);
        if (!before.has(key) || rows.has(key)) continue;
        const old = data[id];
        if (name === "dailyPlans" && isRecord(old)) {
          const answers = localAnswers(old, before.get(key));
          if (
            Object.keys(answers).length ||
            Object.keys(old).some(
              (field) => field !== "completed" && field !== "answers",
            )
          ) {
            data[id] = { ...old, answers, completed: [] };
            continue;
          }
        }
        delete data[id];
      }
    }
  }
  return JSON.stringify(state);
}
