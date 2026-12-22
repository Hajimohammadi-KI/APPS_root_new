import { readCoachDraft } from "./automaticity/coach-draft";
import {
  isRecord,
  parseAutomaticityEvent,
  type Language,
} from "./automaticity/contracts";
import { coachKey, loadCoach } from "./automaticity/daily-coach";
import { readPlacement } from "./automaticity/placement";
import { parseSavedPracticeSession } from "./automaticity/practice-session";
import {
  eventPrefix,
  sessionKey,
  type LocalStore,
} from "./automaticity/storage";
import {
  legacyKey,
  collectLegacy,
  applyLegacy,
  validateLegacy,
} from "./progress-legacy";
import { checksum } from "./progress-crypto";

export type Rows = Map<string, string>;
export type Baseline = Record<string, string>;
const prefix = (lang: Language) => `automaticity:v2:${lang}:`;
const product = (lang: Language) =>
  lang === "en" ? "english-automaticity" : "deutsch-automaticity";
const lab = (lang: Language) =>
  product(lang) + ":grammar-progress:" + (lang === "en" ? "v2" : "v3");
const reserved =
  /(?:password|api[-_]?key|credential|oauth|secret|token|__proto__|constructor|prototype)/iu;
function allowed(key: string, lang: Language) {
  if (key.length > 1200 || reserved.test(key)) return false;
  if (key.startsWith(prefix(lang))) {
    const name = key.slice(prefix(lang).length);
    return /^(?:daily-coach|coach-draft|placement|level|choice|session|review-selection|daily-plan:\d{4}-\d{2}-\d{2}|(?:session:task|studio-draft|preparation|event|review-draft|grammar-draft):[^\r\n]+)$/u.test(
      name,
    );
  }
  return (
    key === lab(lang) ||
    key === product(lang) + ":daily-session:v1" ||
    key === product(lang) + ":grammar-open-responses:v1" ||
    key === `automaticity:v1:${lang}:receptive-practice` ||
    key.startsWith(`automaticity:v3:${lang}:followups:`) ||
    key.startsWith(`automaticity:v3:${lang}:followup-rounds:`)
  );
}
function assert(ok: unknown): asserts ok {
  if (!ok) throw Error("invalid_progress");
}
function clean(key: string, value: string, lang: Language) {
  const name = key.slice(prefix(lang).length);
  if (key === prefix(lang) + "level") {
    assert(/^[ABC][12]$/u.test(value));
    return value;
  }
  if (key.startsWith(prefix(lang) + "preparation:")) {
    assert(["ready", "example"].includes(value));
    return value;
  }
  if (key === prefix(lang) + "review-selection") {
    assert(value.length <= 1000);
    return value;
  }
  const data: unknown = JSON.parse(value, (name, item: unknown) => {
    if (
      name &&
      /^(?:__proto__|prototype|constructor|api[-_]?key|oauth|(?:access|refresh)[-_]?token|password|credential|pairingCode|secret|audioData|audioBase64)$/iu.test(
        name,
      )
    )
      throw Error("invalid_progress");
    return item;
  });
  assert(isRecord(data) || Array.isArray(data));
  if (key.startsWith(prefix(lang) + "studio-draft:")) {
    assert(
      isRecord(data) &&
        Object.keys(data).length === 5 &&
        data.version === 1 &&
        data.language === lang &&
        typeof data.topicId === "string" &&
        key ===
          prefix(lang) + "studio-draft:" + encodeURIComponent(data.topicId) &&
        typeof data.transcript === "string" &&
        typeof data.reviewRequired === "boolean",
    );
  }
  if (key.startsWith(sessionKey(lang))) {
    const session = parseSavedPracticeSession(value);
    assert(
      session &&
        session.taskId.startsWith(lang + ".") &&
        (name === "session" ||
          name === "session:task:" + encodeURIComponent(session.taskId)),
    );
    return JSON.stringify({ ...session, audioId: null });
  }
  if (key === prefix(lang) + "coach-draft") readCoachDraft(value, lang);
  else if (key === coachKey(lang)) loadCoach({ getItem: () => value }, lang);
  else if (key === prefix(lang) + "placement")
    readPlacement({ getItem: () => value }, lang);
  else {
    if (key.startsWith(eventPrefix(lang))) {
      const event = parseAutomaticityEvent(data, lang);
      assert(key === eventPrefix(lang) + encodeURIComponent(event.id));
    }
    if (key === prefix(lang) + "choice")
      assert(
        isRecord(data) &&
          data.version === 1 &&
          typeof data.level === "string" &&
          /^[ABC][12]$/u.test(data.level),
      );
    if (key === lab(lang)) {
      assert(isRecord(data));
      if (lang === "en")
        assert(
          Array.isArray(data.completed) &&
            data.completed.every((x) => typeof x === "string"),
        );
      else
        assert(
          Object.values(data).every(
            (v) =>
              Array.isArray(v) &&
              v.every((i) => Number.isSafeInteger(i) && i >= 0),
          ),
        );
    }
  }
  return value;
}
export function readRows(entries: unknown, lang: Language) {
  assert(Array.isArray(entries));
  const rows: Rows = new Map();
  for (const entry of entries) {
    assert(Array.isArray(entry) && entry.length === 2);
    const [key, value] = entry;
    assert(
      typeof key === "string" && typeof value === "string" && !rows.has(key),
    );
    if (key.startsWith("legacy:")) {
      validateLegacy(key, value, lang);
      rows.set(key, value);
    } else {
      assert(allowed(key, lang));
      rows.set(key, clean(key, value, lang));
    }
  }
  return rows;
}
export function collectProgress(db: LocalStore, lang: Language): Rows {
  const rows = collectLegacy(db.getItem(legacyKey(lang)), lang);
  for (let i = 0; i < db.length; i++) {
    const k = db.key(i);
    if (!k || !allowed(k, lang)) continue;
    const val = db.getItem(k);
    if (val !== null) rows.set(k, clean(k, val, lang));
  }
  return rows;
}
export function sameRows(a: Rows, b: Rows) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) if (b.get(k) !== v) return false;
  return true;
}

export async function hashes(rows: Rows) {
  const result: Baseline = Object.create(null);
  // Events are append-only and never need a second copy in the merge baseline.
  await Promise.all(
    [...rows].map(async ([k, v]) => {
      if (!k.includes(":event:")) result[k] = await checksum(v);
    }),
  );
  return result;
}
function mergeLab(a: string, b: string, lang: Language) {
  if (lang === "de") {
    const left = JSON.parse(a) as Record<string, number[]>,
      right = JSON.parse(b) as Record<string, number[]>;
    const combined: Record<string, number[]> = Object.create(null);
    for (const key of [
      ...new Set([...Object.keys(left), ...Object.keys(right)]),
    ].sort()) {
      combined[key] = [
        ...new Set([...(left[key] ?? []), ...(right[key] ?? [])]),
      ].sort((x, y) => x - y);
    }
    return JSON.stringify(combined);
  }
  const left = JSON.parse(a) as { completed: string[] },
    right = JSON.parse(b) as { completed: string[] };
  return JSON.stringify({
    ...left,
    completed: [...new Set([...left.completed, ...right.completed])].sort(),
  });
}

function protectedChoice(
  k: string,
  lang: Language,
  a: string,
  b: string,
  remote: Rows,
  local: Rows,
) {
  if (k === "legacy:en:integratedSkills:active") {
    if (!b) return true;
    const before = JSON.parse(a),
      after = JSON.parse(b);
    if (
      before.activeLevel !== after.activeLevel ||
      before.activeUnitId !== after.activeUnitId ||
      before.activeSkill !== after.activeSkill ||
      after.activeStep <= before.activeStep
    )
      return true;
    const stages = [
      "understand",
      "recognise",
      "recall",
      "supported",
      "independent",
      "transfer",
      "review",
    ];
    for (let i = before.activeStep; i < after.activeStep; i++) {
      if (!stages[i]) return true;
      const key =
        "legacy:en:integratedSkills:" +
        encodeURIComponent(
          [before.activeUnitId, before.activeSkill, stages[i]].join(":"),
        );
      const completed = [...remote].some(
        ([name, value]) =>
          (name === key || name.startsWith(key + "%3Acontent-")) &&
          remote.get(name) !== local.get(name) &&
          !!JSON.parse(value).completedAt,
      );
      if (!completed) return true;
    }
    return false;
  }
  if (k === prefix(lang) + "level" || k === prefix(lang) + "choice")
    return true;
  if (k === coachKey(lang)) {
    if (!b) return true;
    const l = loadCoach({ getItem: () => a }, lang),
      r = loadCoach({ getItem: () => b }, lang);
    return JSON.stringify(l?.prefs) !== JSON.stringify(r?.prefs);
  }
  if (k.startsWith(prefix(lang) + "daily-plan:"))
    return !b || JSON.parse(a).responseGoal !== JSON.parse(b).responseGoal;
  return false;
}
export async function planChanges(
  local: Rows,
  remote: Rows,
  base: Baseline,
  lang: Language,
  choice?: "local" | "remote",
) {
  const rows: Rows = new Map(),
    conflicts: string[] = [];
  for (const k of new Set([...local.keys(), ...remote.keys()])) {
    const a = local.get(k),
      b = remote.get(k);
    const old = base[k];
    let next = a;
    if (a !== b) {
      if (
        k.startsWith(eventPrefix(lang)) ||
        /^legacy:(en|de):(sessions|attempts):/u.test(k)
      ) {
        if (a && b) throw Error("immutable_event");
        next = a ?? b;
      } else if (a !== undefined && b !== undefined && k === lab(lang)) {
        const merged = mergeLab(a, b, lang);
        if (
          lang === "en" &&
          JSON.stringify({ ...JSON.parse(a), completed: [] }) !==
            JSON.stringify({ ...JSON.parse(b), completed: [] })
        ) {
          const untouched = old !== undefined && (await checksum(a)) === old;
          // The lab remembers a topic separately from completed exercise IDs.
          const left = JSON.parse(a),
            right = JSON.parse(b);
          const switching =
            left.activeTopic !== right.activeTopic ||
            left.activeLevel !== right.activeLevel;
          const changedThere = old === undefined || (await checksum(b)) !== old;
          if (choice === "remote" || (!choice && untouched && !switching))
            next = mergeLab(b, a, lang);
          else if (!choice && changedThere) conflicts.push(k);
          else next = merged;
        } else next = merged;
      } else {
        const noLocalChange =
          (a === undefined ? undefined : await checksum(a)) === old;
        const noRemoteChange =
          (b === undefined ? undefined : await checksum(b)) === old;
        if (noRemoteChange) next = a;
        else if (
          noLocalChange &&
          !(a && protectedChoice(k, lang, a, b ?? "", remote, local))
        )
          next = b;
        else if (choice) next = choice === "remote" ? b : a;
        else conflicts.push(k);
      }
    }
    if (next !== undefined) rows.set(k, next);
  }
  return { rows, conflicts };
}

export function resumeLink(rows: Rows, lang: Language, path: string | null) {
  if (lang === "de" && path?.startsWith("/grammatik?")) {
    const params = new URLSearchParams(path.split("?")[1]);
    const unit = params.get("unit"),
      exercise = params.get("exercise");
    if (
      unit &&
      exercise &&
      /^\d{1,4}$/u.test(unit) &&
      /^\d{1,3}$/u.test(exercise)
    )
      return "/grammatik?" + new URLSearchParams({ unit, exercise });
    return "/grammatik";
  }
  if (path === "/integrated-skills" && lang === "en") return path;
  if (path?.startsWith("/studio?")) {
    const id = new URLSearchParams(path.slice(8)).get("resume");
    if (id && rows.has(prefix(lang) + "studio-draft:" + encodeURIComponent(id)))
      return "/studio?" + new URLSearchParams({ resume: id });
    return "/studio";
  }
  const session = rows.get(sessionKey(lang));
  const practice = session
    ? "/practice?" +
      new URLSearchParams({ task: parseSavedPracticeSession(session)!.taskId })
    : null;
  if (path === "/practice" && practice) return practice;
  if (
    path &&
    [
      "/coach",
      "/studio",
      lang === "de" ? "/heute" : "/daily",
      lang === "de" ? "/grammatik" : "/grammar",
    ].includes(path)
  )
    return path;
  return rows.has(coachKey(lang)) ? "/coach" : practice;
}

// Re-check immediately before committing. Keep raw originals for a quota failure.
export function writeChanges(
  db: LocalStore,
  before: Rows,
  next: Rows,
  lang: Language,
) {
  const changed = new Map<string, string | null>();
  let legacyChanged = false;
  for (const k of new Set([...before.keys(), ...next.keys()])) {
    if (before.get(k) === next.get(k)) continue;
    if (k.startsWith("legacy:")) {
      legacyChanged = true;
      continue;
    }
    assert(allowed(k, lang));

    let value = next.get(k) ?? null;
    if (k.startsWith(sessionKey(lang))) {
      const raw = db.getItem(k);
      const saved = raw && parseSavedPracticeSession(raw);
      if (saved && saved.audioId) {
        const incoming = value && parseSavedPracticeSession(value);
        if (
          incoming &&
          incoming.taskId === saved.taskId &&
          incoming.taskVersion === saved.taskVersion &&
          incoming.startedAt === saved.startedAt &&
          incoming.submittedId === saved.submittedId
        ) {
          value = JSON.stringify({ ...incoming, audioId: saved.audioId });
        } else {
          const archive =
            prefix(lang) + "archived-session:" + crypto.randomUUID();
          changed.set(archive, raw);
        }
      }
    }
    changed.set(k, value);
  }
  const full = legacyKey(lang);
  if (legacyChanged)
    changed.set(
      full,
      applyLegacy(
        db.getItem(full),
        lang,
        new Map([...next].filter(([key]) => key.startsWith("legacy:"))),
      ),
    );
  const undo = new Map<string, string | null>();
  try {
    for (const [k, v] of changed) {
      const original = db.getItem(k);
      if (
        k !== full &&
        (original === null ? undefined : clean(k, original, lang)) !==
          before.get(k)
      )
        throw Error("retry");
      if (v === null) db.removeItem(k);
      else db.setItem(k, v);
      undo.set(k, original);
    }
  } catch (error) {
    for (const [k, old] of [...undo].reverse())
      if (old === null) db.removeItem(k);
      else db.setItem(k, old);
    throw error;
  }
}
