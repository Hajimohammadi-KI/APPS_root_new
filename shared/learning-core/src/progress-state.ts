import { coachDraftSlot, readCoachDraft } from "./automaticity/coach-draft";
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

// The coach stores a whole diary under one key. An offline day is independent of
// another day's progress, even when both were started from the same old copy.
function mergeCoach(
  a: string,
  b: string,
  lang: Language,
  choice?: "local" | "remote",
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
    // The timer and each started day's plan are learner choices too. An
    // established answer ID must remain immutable even on a one-way download.
    if (!l || !r) return true;
    const answers = new Map(r.training?.attempts.map((v) => [v.id, v]));
    return (
      // A stale device can upload an older diary even when this device made
      // no edits. Route losses and replacements through the same safe merge.
      (l.personal !== undefined &&
        (l.personal.enabled !== r.personal?.enabled ||
          l.personal.deferred !== r.personal?.deferred ||
          !preservesChecks(r.personal, l.personal))) ||
      JSON.stringify(l.prefs) !== JSON.stringify(r.prefs) ||
      (!!l.training && l.training.timer !== r.training?.timer) ||
      Object.entries(l.training?.minutes ?? {}).some(
        ([day, n]) => n !== r.training?.minutes[day],
      ) ||
      Object.entries(l.days).some(
        ([day, item]) =>
          item.plan !== r.days[day]?.plan ||
          item.resumePlan !== r.days[day]?.resumePlan,
      ) ||
      l.training?.attempts.some(
        (v) => JSON.stringify(v) !== JSON.stringify(answers.get(v.id)),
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
  const draft = rows.get(key);
  if (!draft && !local.has(key) && !remote.has(key)) return;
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
  if (!draft || local.get(diary) === remote.get(diary)) return;
  const merged = loadCoach({ getItem: () => rows.get(diary) ?? null }, lang);
  if (!merged) {
    review();
    return;
  }
  const saved = readCoachDraft(draft, lang);
  const sameDay = (s: CoachState) =>
    JSON.stringify(
      s.training?.attempts.filter((t) => t.day === saved.day) ?? [],
    );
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
    if (
      !original ||
      sameDay(original) !== sameDay(merged) ||
      !matches(original, draft)
    )
      continue;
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
        // Treat a completely missing local diary like a stale backup.
        // A paired device cannot turn lost storage into silent cloud erasure.
        // Local opt-outs that preserve the observations still apply immediately.
        const losesChecks =
          noRemoteChange &&
          k === coachKey(lang) &&
          b !== undefined &&
          !preservesChecks(
            loadCoach({ getItem: () => a ?? null }, lang)?.personal,
            loadCoach({ getItem: () => b }, lang)?.personal,
          );
        if (noRemoteChange && !losesChecks) next = a;
        else if (
          noLocalChange &&
          !(a && protectedChoice(k, lang, a, b ?? "", remote, local))
        )
          next = b;
        else if (k === coachKey(lang) && a && b) {
          // Resolve only the overlapping portion of the diary, keeping independent days.
          const combined = mergeCoach(a, b, lang, choice);
          if (combined === undefined) conflicts.push(k);
          else next = combined;
        } else if (choice) next = choice === "remote" ? b : a;
        else conflicts.push(k);
      }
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
