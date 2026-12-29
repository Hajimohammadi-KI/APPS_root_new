import { coachDraftSlot, readCoachDraft } from "./automaticity/coach-draft";
import { coachBank } from "./automaticity/coach-bank";
import {
  isRecord,
  parseAutomaticityEvent,
  type Language,
} from "./automaticity/contracts";
import {
  coachKey,
  loadCoach,
  type CoachState,
} from "./automaticity/daily-coach";
import { readPlacement } from "./automaticity/placement";
import {
  parsePlacementAttempt,
  placementAttemptPrefix,
} from "./automaticity/placement-history";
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
    return /^(?:daily-coach|coach-draft|placement|level|choice|session|review-selection|daily-plan:\d{4}-\d{2}-\d{2}|(?:session:task|studio-draft|preparation|event|review-draft|grammar-draft|placement-attempt):[^\r\n]+)$/u.test(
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
type StudioVersion = { transcript: string; reviewRequired: boolean };
type StudioDraft = StudioVersion & {
  version: 1;
  language: Language;
  topicId: string;
  conflictVersions?: StudioVersion[];
};
const studioKey = (key: string, lang: Language) =>
  key.startsWith(prefix(lang) + "studio-draft:");
const validStudioVersion = (value: unknown): value is StudioVersion =>
  isRecord(value) &&
  Object.keys(value).length === 2 &&
  typeof value.transcript === "string" &&
  typeof value.reviewRequired === "boolean";
const sameStudioVersion = (a: StudioVersion, b: StudioVersion) =>
  a.transcript === b.transcript && a.reviewRequired === b.reviewRequired;
function mergeStudioArchives(
  selected: string,
  other: string,
  preserveOtherActive = false,
) {
  const left = JSON.parse(selected) as StudioDraft,
    right = JSON.parse(other) as StudioDraft;
  const versions = [...(left.conflictVersions ?? [])];
  for (const version of [
    ...(right.conflictVersions ?? []),
    ...(preserveOtherActive && !sameStudioVersion(left, right)
      ? [{ transcript: right.transcript, reviewRequired: right.reviewRequired }]
      : []),
  ]) {
    if (!versions.some((v) => sameStudioVersion(v, version)))
      versions.push(version);
  }
  if (versions.length === (left.conflictVersions?.length ?? 0)) return selected;
  return JSON.stringify({ ...left, conflictVersions: versions });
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
  if (studioKey(key, lang)) {
    assert(
      isRecord(data) &&
        Object.keys(data).every((field) =>
          [
            "version",
            "language",
            "topicId",
            "transcript",
            "reviewRequired",
            "conflictVersions",
          ].includes(field),
        ) &&
        (data.conflictVersions === undefined ||
          (Array.isArray(data.conflictVersions) &&
            data.conflictVersions.every(validStudioVersion))) &&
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
  else if (key.startsWith(placementAttemptPrefix(lang)))
    parsePlacementAttempt(key, value, lang);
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

type PersonalLog = NonNullable<CoachState["personal"]>;
type PersonalCycle = PersonalLog["cycles"][string];

// Each position is a particular held-out prompt. Two devices can complete
// different follow-ups, but divergent answers cannot become extra attempts.
function mergePersonalCycle(a: PersonalCycle, b: PersonalCycle) {
  if (
    a.skill !== b.skill ||
    (a.endedAt !== undefined &&
      b.endedAt !== undefined &&
      a.endedAt !== b.endedAt)
  )
    return;
  const result = { ...a };
  if (b.endedAt !== undefined) result.endedAt = b.endedAt;
  for (const name of ["pre", "post", "day7", "day30"] as const) {
    const left = a[name],
      right = b[name];
    if (!right) continue;
    if (left) {
      for (let i = 0; i < Math.min(left.length, right.length); i++) {
        if (
          left[i]!.result !== right[i]!.result ||
          left[i]!.at !== right[i]!.at
        )
          return;
      }
    }
    if (!left || right.length > left.length) result[name] = right;
  }
  return result;
}

// A pre-feature client has no opinion on participation. Once present, a
// learner's explicit opt-out or deferral requires a decision before replacement.
// Null signals a conflict, undefined means neither diary has any checks.
function mergePersonal(
  first: PersonalLog | undefined,
  other: PersonalLog | undefined,
  decided: boolean,
  collidedDays: ReadonlySet<string>,
) {
  if (!other) return first;
  if (
    first &&
    !decided &&
    (first.enabled !== other.enabled || first.deferred !== other.deferred)
  )
    return null;
  const cycles = { ...first?.cycles };
  for (const [date, cycle] of Object.entries(other.cycles)) {
    const old = cycles[date];
    // Choosing one training history cannot also import the rejected end
    // time. Delayed observations for an identical end remain compatible.
    if (collidedDays.has(date) && (!old || old.endedAt !== cycle.endedAt))
      continue;
    if (!old) cycles[date] = cycle;
    else {
      const merged = mergePersonalCycle(old, cycle);
      if (!merged && !decided) return null;
      // On an explicit conflict decision keep the chosen cycle intact,
      // including its actual end time, and still retain all unrelated dates.
      if (merged) cycles[date] = merged;
    }
  }
  return { ...(first ?? other), cycles };
}

// A backup restored after pairing can be older than the last sync in either
// direction. Only evidence that extends every saved prefix can bypass a merge.
function preservesChecks(
  incoming: PersonalLog | undefined,
  previous: PersonalLog | undefined,
) {
  if (!previous) return true;
  if (!incoming) return false;
  return Object.entries(previous.cycles).every(([day, cycle]) => {
    const next = incoming.cycles[day];
    return (
      next &&
      JSON.stringify(mergePersonalCycle(next, cycle)) === JSON.stringify(next)
    );
  });
}

// One unchanged hash does not prove that the other device advanced. A delayed
// write or partial loss of browser storage can roll back an entire diary.
// Only skip the normal merge when saved evidence still belongs to the same
// attempts and stages. Manual checkboxes and corrected minutes remain editable.
function preservesDiary(next: CoachState | null, old: CoachState) {
  if (!next || !preservesChecks(next.personal, old.personal)) return false;
  const prefixMatches = <T>(before: T[] = [], after: T[] = []) =>
    before.every((v, i) => JSON.stringify(v) === JSON.stringify(after[i]));
  if (
    (old.placementSkill !== undefined &&
      next.placementSkill !== old.placementSkill) ||
    (old.practiceBand !== undefined &&
      next.practiceBand !== old.practiceBand) ||
    (old.training && !next.training) ||
    Object.keys(old.training?.minutes ?? {}).some(
      (day) => next.training?.minutes[day] === undefined,
    ) ||
    !prefixMatches(old.training?.attempts, next.training?.attempts) ||
    !prefixMatches(old.snapshots, next.snapshots) ||
    !prefixMatches(old.drafts, next.drafts) ||
    Object.entries(old.sentenceWins ?? {}).some(
      ([id, day]) => (next.sentenceWins?.[id] ?? "") < day,
    )
  )
    return false;
  // A hint disappears after submission. A stale copy that never saw it must
  // not silently convert a supported response into an independent one.
  const help = old.training?.help;
  if (help) {
    const pending = next.training?.help;
    const submitted = next.training?.attempts[old.training!.attempts.length];
    if (
      submitted?.day === help.day &&
      submitted.taskId === help.taskId &&
      !submitted.assisted
    )
      return false;
    if (
      !submitted &&
      (!pending ||
        pending.day < help.day ||
        (pending.day === help.day && pending.taskId !== help.taskId))
    )
      return false;
  }
  // A rating can reset a card's stage, but its next due date always advances.
  for (const [i, card] of old.cards.entries()) {
    const updated = next.cards[i];
    if (
      !updated ||
      card.cue !== updated.cue ||
      card.answer !== updated.answer ||
      (updated.due !== null && (card.due === null || updated.due < card.due)) ||
      (updated.due === card.due && updated.stage !== card.stage)
    )
      return false;
  }
  return Object.entries(old.days).every(([day, entry]) => {
    const updated = next.days[day];
    if (!updated) return false;
    if (!entry.elapsed) return true;
    return (
      entry.plan === updated.plan &&
      prefixMatches(entry.boundaries, updated.boundaries) &&
      entry.elapsed.every(
        (seconds, i) =>
          (updated.elapsed?.[i] ?? -1) >= seconds &&
          (entry.effort?.[i]?.every(
            (part, j) => (updated.effort?.[i]?.[j] ?? 0) >= part,
          ) ??
            true),
      )
    );
  });
}

// The coach stores a whole diary under one key. An offline day is independent of
// another day's progress, even when both were started from the same old copy.
function mergeCoach(
  a: string,
  b: string,
  lang: Language,
  choice?: "local" | "remote",
  unchanged?: "local" | "remote",
) {
  const left = loadCoach({ getItem: () => a }, lang)!;
  const right = loadCoach({ getItem: () => b }, lang)!;
  const [first, other] = choice === "remote" ? [right, left] : [left, right];
  const same = (x: unknown, y: unknown) =>
    JSON.stringify(x) === JSON.stringify(y);
  const x = first.training,
    y = other.training;
  const result: CoachState = {
    ...first,
    days: {},
    started: first.started < other.started ? first.started : other.started,
  };
  // Only an explicit decision can select a different plan, timer or help state.
  if (
    !choice &&
    (!same(first.prefs, other.prefs) ||
      first.started !== other.started ||
      first.placementSkill !== other.placementSkill ||
      // Independent placements can disagree on the ongoing range even when the first target matches.
      first.practiceBand !== other.practiceBand ||
      (x && y && (x.timer !== y.timer || !same(x.help, y.help))))
  )
    return;
  const attempts = [...(x?.attempts ?? [])];
  const seen = new Map(attempts.map((t) => [t.id, t]));
  const collidedDays = new Set<string>();
  // Attempts carry a day but no stage index. Only append within the same
  // active stage or when one diary is a strict continuation of the other.
  // Otherwise an old retrieval answer could unlock a later speaking stage.
  function group(state: CoachState) {
    const groups = new Map<string, string[]>();
    for (const v of state.training?.attempts ?? []) {
      if (!groups.has(v.day)) groups.set(v.day, []);
      groups.get(v.day)!.push(v.id);
    }
    return groups;
  }
  const firstDays = group(first),
    otherDays = group(other);
  // Two independent answers on the same task may imply opposite review dates.
  // Without a trustworthy cross-device order neither may silently grade the other.
  const secondIds = new Set(y?.attempts.map((v) => v.id));
  const localTasks = new Set(
    attempts
      .filter((v) => !secondIds.has(v.id))
      .map((v) => v.day + "/" + v.taskId),
  );
  for (const item of y?.attempts ?? []) {
    if (!seen.has(item.id) && localTasks.has(item.day + "/" + item.taskId))
      collidedDays.add(item.day);
    // Choosing the still-open hinted question rejects the other device's
    // answer for it. Merging that answer would immediately undo the choice.
    if (
      !seen.has(item.id) &&
      x?.help?.day === item.day &&
      x.help.taskId === item.taskId
    )
      collidedDays.add(item.day);
  }
  function ends(state: CoachState, day: string) {
    const value = state.days[day];
    return (
      value?.boundaries?.map((n) => state.training!.attempts[n - 1]!.id) ??
      value?.done ??
      []
    );
  }
  for (const [day, leftIds] of firstDays) {
    const rightIds = otherDays.get(day);
    if (!rightIds) continue;
    const l = ends(first, day),
      r = ends(other, day);
    const compatible =
      first.days[day]?.plan === other.days[day]?.plan &&
      (same(l, r) ||
        (l.length < r.length &&
          same(l, r.slice(0, l.length)) &&
          same(leftIds, rightIds.slice(0, leftIds.length))) ||
        (r.length < l.length &&
          same(r, l.slice(0, r.length)) &&
          same(rightIds, leftIds.slice(0, rightIds.length))));
    if (!compatible) collidedDays.add(day);
  }
  for (const item of y?.attempts ?? []) {
    const saved = seen.get(item.id);
    // The same evidence ID with a different result must never acquire a passing grade.
    if (saved && !same(saved, item)) {
      // Older clients allocated ordinal IDs offline. Do not bind a completion
      // from the rejected branch to a different answer with the same ID.
      collidedDays.add(item.day);
    }
  }
  if (!choice && collidedDays.size) return;
  // A confirmed conflict keeps the chosen day intact. The other branch is
  // in the encrypted recovery copy; unrelated days still merge normally.
  for (const item of y?.attempts ?? []) {
    if (!collidedDays.has(item.day) && !seen.has(item.id)) attempts.push(item);
  }
  attempts.sort((l, r) => l.day.localeCompare(r.day));
  const offsets = new Map(attempts.map((t, i) => [t.id, i + 1]));
  if (x || y) {
    const minutes = { ...x?.minutes };
    // These are manually corrected minutes, not monotonic timer counters.
    for (const [day, n] of Object.entries(y?.minutes ?? {})) {
      if (minutes[day] === undefined) minutes[day] = n;
      else if (minutes[day] !== n && !choice) return;
    }
    result.training = { ...(x ?? y!), attempts, minutes };
  }
  // Boundaries are absolute diary offsets. Re-anchor them to their original
  // evidence IDs before comparing or moving an entry into the combined diary.
  function entry(state: CoachState, day: string) {
    const value = state.days[day];
    if (!value?.boundaries) return value;
    return {
      ...value,
      boundaries: value.boundaries.map((n) =>
        offsets.get(state.training!.attempts[n - 1]!.id)!,
      ),
    };
  }
  for (const day of new Set([
    ...Object.keys(first.days),
    ...Object.keys(other.days),
  ])) {
    const l = entry(first, day),
      r = entry(other, day);
    if (collidedDays.has(day)) {
      if (l) result.days[day] = l;
      continue;
    }
    if (!l || !r) {
      result.days[day] = (l ?? r)!;
      continue;
    }
    const [later, earlier] = r.done.length > l.done.length ? [r, l] : [l, r];
    if (
      l.plan !== r.plan ||
      l.resumePlan !== r.resumePlan ||
      !same(later.done.slice(0, earlier.done.length), earlier.done) ||
      !same(
        later.boundaries?.slice(0, earlier.done.length) ?? [],
        earlier.boundaries ?? [],
      )
    ) {
      if (!choice) return;
      collidedDays.add(day);
      result.days[day] = l;
      continue;
    }
    // Both timers can contain the same earlier seconds. Never double count them.
    const elapsed = l.elapsed ?? r.elapsed;
    // Attribute each stage to the same timer as its high-water mark. If the clocks tie
    // but disagree on activity, preserve only their common evidence, never add them.
    const effort =
      (l.effort || r.effort) &&
      elapsed?.map((_, i): [number, number, number] => {
        const a = l.elapsed?.[i] ?? 0,
          b = r.elapsed?.[i] ?? 0;
        const x = l.effort?.[i],
          y = r.effort?.[i];
        // A stale timer can report a larger total but omit or roll back one
        // activity. Retain the last synced split as a whole. Combining parts
        // from different clocks could double-count the same second.
        if (unchanged) {
          const [previous, incoming] =
            unchanged === (choice ?? "local") ? [x, y] : [y, x];
          if (
            previous &&
            (!incoming || previous.some((n, j) => n > incoming[j]!))
          )
            return previous;
        }
        if (a !== b) return (a > b ? x : y) ?? [0, 0, 0];
        if (!x || !y) return x ?? y ?? [0, 0, 0];
        return [
          Math.min(x[0], y[0]),
          Math.min(x[1], y[1]),
          Math.min(x[2], y[2]),
        ];
      });
    result.days[day] = elapsed
      ? {
          ...later,
          ...(effort ? { effort } : {}),
          elapsed: elapsed.map((_, i) =>
            Math.max(l.elapsed?.[i] ?? 0, r.elapsed?.[i] ?? 0),
          ),
          boundaries: later.boundaries ?? [],
        }
      : later;
  }
  const personal = mergePersonal(
    first.personal,
    other.personal,
    choice !== undefined,
    collidedDays,
  );
  if (personal === null) return;
  if (personal) result.personal = personal;
  // Append-only samples may share a prefix. Repeating the same sync must not
  // duplicate cards or turn conflicting ratings into a new recall success.
  function extension<T>(l: T[], r: T[]) {
    const n = Math.min(l.length, r.length);
    return same(l.slice(0, n), r.slice(0, n))
      ? l.length >= r.length
        ? l
        : r
      : undefined;
  }
  const cards = extension(first.cards, other.cards),
    snapshots = extension(first.snapshots, other.snapshots);
  if (!choice && (!cards || !snapshots)) return;
  result.cards = cards ?? first.cards;
  result.snapshots = snapshots ?? first.snapshots;
  if (first.drafts || other.drafts) {
    const drafts = [...(first.drafts ?? [])];
    const counts = new Map<string, number>();
    for (const d of drafts)
      counts.set(JSON.stringify(d), (counts.get(JSON.stringify(d)) ?? 0) + 1);
    for (const d of other.drafts ?? []) {
      const key = JSON.stringify(d),
        n = counts.get(key) ?? 0;
      if (n) counts.set(key, n - 1);
      else drafts.push(d);
    }
    result.drafts = drafts.sort((l, r) => l.day.localeCompare(r.day));
  }
  if (first.sentenceWins || other.sentenceWins) {
    result.sentenceWins = { ...first.sentenceWins };
    for (const [id, day] of Object.entries(other.sentenceWins ?? {})) {
      if ((result.sentenceWins[id] ?? "") < day) result.sentenceWins[id] = day;
    }
  }
  // Keep the existing validator as the final authority on a resumable state.
  const raw = JSON.stringify(result);
  loadCoach({ getItem: () => raw }, lang);
  return raw;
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
    // The timer and each started day's plan are learner choices too.
    if (!l || !r) return true;
    return (
      (l.personal !== undefined &&
        (l.personal.enabled !== r.personal?.enabled ||
          l.personal.deferred !== r.personal?.deferred)) ||
      JSON.stringify(l.prefs) !== JSON.stringify(r.prefs) ||
      (!!l.training && l.training.timer !== r.training?.timer) ||
      Object.entries(l.training?.minutes ?? {}).some(
        ([day, n]) => n !== r.training?.minutes[day],
      ) ||
      Object.entries(l.days).some(
        ([day, item]) =>
          item.plan !== r.days[day]?.plan ||
          item.resumePlan !== r.days[day]?.resumePlan,
      )
    );
  }
  if (k.startsWith(prefix(lang) + "daily-plan:"))
    return !b || JSON.parse(a).responseGoal !== JSON.parse(b).responseGoal;
  return false;
}
// The coach ties a draft to the full diary length and the exact question.
// Inserting evidence for another day can change only the former safely.
function alignCoachDraft(
  local: Rows,
  remote: Rows,
  rows: Rows,
  lang: Language,
  conflicts: string[],
  choice?: "local" | "remote",
) {
  const diary = coachKey(lang),
    key = prefix(lang) + "coach-draft";
  const plannedDraft = rows.get(key);
  const draft = plannedDraft ?? local.get(key) ?? remote.get(key);
  if (!draft) return;
  const review = () => {
    // Archive both related rows together. Choosing a side must never attach
    // an incompatible draft to another question or silently remove its text.
    for (const k of [diary, key]) {
      if (!choice) {
        if (!conflicts.includes(k)) conflicts.push(k);
      } else {
        const selected = (choice === "local" ? local : remote).get(k);
        if (selected === undefined) rows.delete(k);
        else rows.set(k, selected);
      }
    }
  };
  if (conflicts.includes(diary) || conflicts.includes(key)) {
    review();
    return;
  }
  if (plannedDraft && local.get(diary) === remote.get(diary)) return;
  if (
    !plannedDraft &&
    choice &&
    !(choice === "local" ? local : remote).has(key)
  )
    return;
  const merged = loadCoach({ getItem: () => rows.get(diary) ?? null }, lang);
  if (!merged) {
    review();
    return;
  }
  const saved = readCoachDraft(draft, lang);
  if (!plannedDraft && !saved.text) return;
  // The speaking sequence rotates scenarios across days. Its third turn
  // also skips previously used tasks for this skill. A matching task ID and
  // round alone cannot establish that the draft answers the same question.
  const speaking = saved.sequence === "recall-v1";
  const transfer =
    speaking && saved.round !== undefined && saved.round % 3 === 2;
  const skill = transfer
    ? coachBank.find((t) => t.id === saved.taskId)?.skill
    : undefined;
  const candidates = new Set(
    transfer
      ? coachBank
          .filter((t) => t.language === lang && t.skill === skill)
          .map((t) => t.id)
      : [],
  );
  const promptHistory = (s: CoachState) => {
    const history = s.training?.attempts ?? [];
    const today = history.filter((t) => t.day === saved.day);
    if (!speaking) return JSON.stringify(today);
    if (transfer) {
      // The closed prompt depends on which alternatives have already been used.
      const seen = history.filter(
        (t) => t.conversation || candidates.has(t.taskId),
      );
      return JSON.stringify([today, seen]);
    }
    // An older retry need not interrupt today's first turn. Only the initial
    // scenario and the number of cycles started by prior days affect rotation.
    const counts = new Map<string, number>();
    for (const t of history) {
      if (t.conversation && t.day !== saved.day)
        counts.set(t.day, (counts.get(t.day) ?? 0) + 1);
    }
    const cycles = [...counts.values()].reduce(
      (sum, n) => sum + Math.ceil(n / 3),
      0,
    );
    const first = history.find((t) => t.conversation)?.taskId ?? saved.taskId;
    return JSON.stringify([today, first, cycles]);
  };
  const mergedHistory = promptHistory(merged);
  // Reuse the editor's exact task, phase, plan, stage and round checks in a
  // read-only slot. No new answer or assessment is generated during sync.
  function matches(state: CoachState, raw: string) {
    const readonly = {
      getItem: () => raw,
      setItem: () => {
        throw Error("readonly");
      },
      removeItem: () => {
        throw Error("readonly");
      },
    };
    return !!coachDraftSlot(readonly, state, saved.day).draft;
  }
  for (const source of [local, remote]) {
    if (source.get(key) !== draft) continue;
    const original = loadCoach(
      { getItem: () => source.get(diary) ?? null },
      lang,
    );
    if (!original || !matches(original, draft)) continue;
    if (!plannedDraft) {
      // The editor stores an explicit empty string when the learner clears
      // the text. A missing row alone cannot prove submission. Look for an
      // answer to this exact task after the draft's original day history.
      const before =
        original.training?.attempts.filter((a) => a.day === saved.day) ?? [];
      const after =
        merged.training?.attempts.filter((a) => a.day === saved.day) ?? [];
      if (
        after[before.length]?.taskId === saved.taskId &&
        before.every((attempt, i) => after[i]?.id === attempt.id)
      )
        return;
    }
    if (promptHistory(original) !== mergedHistory) continue;
    const rebased = JSON.stringify({
      ...saved,
      attempts: merged.training?.attempts.length ?? 0,
    });
    if (matches(merged, rebased)) {
      rows.set(key, rebased);
      return;
    }
  }
  review();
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
        k.startsWith(placementAttemptPrefix(lang)) ||
        /^legacy:(en|de):(sessions|attempts):/u.test(k)
      ) {
        if (a && b) throw Error("immutable_event");
        next = a ?? b;
      } else if (
        a !== undefined &&
        b !== undefined &&
        studioKey(k, lang) &&
        sameStudioVersion(JSON.parse(a), JSON.parse(b))
      ) {
        // Both devices have the same active draft; independent archived versions
        // are compatible and can be merged without replacing the active text.
        next = mergeStudioArchives(a, b);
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
        const unchanged = noRemoteChange
          ? "remote"
          : noLocalChange
            ? "local"
            : undefined;
        const prior =
          unchanged === "remote" ? b : unchanged === "local" ? a : undefined;
        // Apply the same evidence check to stale uploads and downloads.
        const losesHistory =
          k === coachKey(lang) &&
          prior !== undefined &&
          !preservesDiary(
            loadCoach(
              { getItem: () => (noRemoteChange ? a : b) ?? null },
              lang,
            ),
            loadCoach({ getItem: () => prior }, lang)!,
          );
        const losesStudioHistory =
          studioKey(k, lang) &&
          prior !== undefined &&
          (noRemoteChange ? a : b) === undefined &&
          ((JSON.parse(prior) as StudioDraft).conflictVersions?.length ?? 0) >
            0;
        if (noRemoteChange && !losesHistory && !losesStudioHistory) next = a;
        else if (
          noLocalChange &&
          !losesHistory &&
          !losesStudioHistory &&
          !(a && protectedChoice(k, lang, a, b ?? "", remote, local))
        )
          next = b;
        else if (k === coachKey(lang) && a && b) {
          // Resolve only the overlapping portion of the diary, keeping independent days.
          const combined = mergeCoach(a, b, lang, choice, unchanged);
          if (combined === undefined) conflicts.push(k);
          else next = combined;
        } else if (choice) next = choice === "remote" ? b : a;
        else conflicts.push(k);
      }
    }
    if (
      next !== undefined &&
      a !== undefined &&
      b !== undefined &&
      studioKey(k, lang) &&
      !conflicts.includes(k)
    ) {
      // Even if only one active draft changed, retain archives from both sides.
      // An explicit choice between divergent active drafts also archives the
      // unchosen wording rather than making it inaccessible to the learner.
      const bothChanged =
        !!choice &&
        (old === undefined ||
          ((await checksum(a)) !== old && (await checksum(b)) !== old));
      next = mergeStudioArchives(
        mergeStudioArchives(next, a, bothChanged),
        b,
        bothChanged,
      );
    }
    if (next !== undefined) rows.set(k, next);
  }
  alignCoachDraft(local, remote, rows, lang, conflicts, choice);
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
  const legacyRaw = legacyChanged ? db.getItem(full) : null;
  if (legacyChanged) {
    if (
      !sameRows(
        collectLegacy(legacyRaw, lang),
        new Map([...before].filter(([key]) => key.startsWith("legacy:"))),
      )
    )
      throw Error("retry");
    changed.set(
      full,
      applyLegacy(
        legacyRaw,
        lang,
        new Map([...next].filter(([key]) => key.startsWith("legacy:"))),
      ),
    );
  }
  const undo = new Map<
    string,
    { before: string | null; after: string | null }
  >();
  try {
    for (const [k, v] of changed) {
      const original = db.getItem(k);
      if (
        k === full
          ? original !== legacyRaw
          : (original === null ? undefined : clean(k, original, lang)) !==
            before.get(k)
      )
        throw Error("retry");
      undo.set(k, { before: original, after: v });
      if (v === null) db.removeItem(k);
      else db.setItem(k, v);
      if (db.getItem(k) !== v) throw Error("sync_not_retained");
    }
  } catch (error) {
    let incomplete = false;
    for (const [k, old] of [...undo].reverse()) {
      try {
        const current = db.getItem(k);
        if (current === old.before) continue;
        // Do not overwrite another tab's intervening change during rollback.
        if (current !== old.after) {
          incomplete = true;
          continue;
        }
        if (old.before === null) db.removeItem(k);
        else db.setItem(k, old.before);
        if (db.getItem(k) !== old.before) incomplete = true;
      } catch {
        incomplete = true;
      }
    }
    if (incomplete) throw Error("sync_rollback_incomplete");
    throw error;
  }
}
