import { lstat, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { isDeepStrictEqual as same } from "node:util";
import { isRecord } from "../../shared/learning-core/src/automaticity/contracts";
import type { CurriculumPack } from "../../shared/learning-core/src/automaticity/curriculum";
import { sha256 } from "./automaticity-release-reviews";
import {
  expectedTeacherForm,
  privateFolder,
  rejectWithdrawal,
  studyReviewerId,
  studyReviewerRole,
  studyTimestamp,
  validatePersonalStudyContext,
  type DeliveryContext,
  type PersonalStudyPhase,
} from "./personal-study-setup";

// Keep v2 writing evidence entirely separate from the v1 learning-study evaluator.
export type ObservationAction =
  | { kind: "template"; phase: PersonalStudyPhase }
  | { kind: "record"; first: unknown; second: unknown }
  | { kind: "report" };
// CLI reviewers' files must stay unopened until both live consent and durable withdrawal have been checked.
export type ObservationRequest =
  ObservationAction | (() => Promise<ObservationAction>);
type Qualified = Awaited<ReturnType<typeof validatePersonalStudyContext>>;
type Delivery = ReturnType<typeof expectedTeacherForm>;
type Activity = NonNullable<DeliveryContext["targetActivities"]>[number];
type Form = Qualified["study"]["forms"][number];
const digest = (value: unknown) => sha256(JSON.stringify(value));
const hour = 3600000;
const verdicts = ["correct", "error", "assisted", "uncertain", "missing"];
function requireEvidence(ok: unknown, reason: string): asserts ok {
  if (!ok) throw Error(reason);
}

// Reject ambiguous local clocks and impossible dates that Date.parse silently rolls into another month.
function time(value: unknown) {
  requireEvidence(
    studyTimestamp(value),
    "Use a real ISO timestamp with an explicit time zone",
  );
  return Date.parse(value);
}

// Avoid following links or echoing private input excerpts on JSON parse failures.
export async function readStudyJSON(path: string): Promise<unknown> {
  const info = await lstat(path);
  requireEvidence(
    info.isFile() && !info.isSymbolicLink() && info.size <= 100_000_000,
    "Expected a regular private study file of at most 100 MB",
  );
  const raw = await readFile(path, "utf8");
  try {
    return JSON.parse(raw);
  } catch {
    throw Error("Malformed private study JSON");
  }
}
async function optionalRecord(path: string) {
  try {
    return await readStudyJSON(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}
const save = (path: string, data: unknown) =>
  writeFile(path, JSON.stringify(data, null, 2) + "\n", {
    flag: "wx",
    mode: 0o600,
  });

// An attested timeline includes only coded activities, never answers, names or recording paths.
function activities(
  raw: unknown,
  targets: Set<string>,
  from: number,
  to: number,
): Activity[] {
  requireEvidence(
    Array.isArray(raw),
    "Give the full intervening activity list, including an explicit empty list when appropriate",
  );
  return raw.map((entry) => {
    requireEvidence(
      isRecord(entry) &&
        Object.keys(entry).length === 3 &&
        typeof entry.constructionId === "string" &&
        targets.has(entry.constructionId) &&
        typeof entry.at === "string" &&
        time(entry.at) >= from &&
        time(entry.at) <= to &&
        (entry.kind === "practice" ||
          entry.kind === "test" ||
          entry.kind === "exposure"),
      "Invalid intervening target activity",
    );
    return {
      constructionId: entry.constructionId,
      at: entry.at,
      kind: entry.kind,
    };
  });
}

// Rebuild the exact qualified prompts. Legacy due forms preserve the last pre-training time but omit earlier activity details.
function verifyDelivery(raw: unknown, q: Qualified, form: Form, now: number) {
  requireEvidence(
    isRecord(raw) &&
      typeof raw.deliveredAt === "string" &&
      time(raw.deliveredAt) <= now &&
      Array.isArray(raw.timing) &&
      isRecord(raw.timing[0]),
    "Missing due teacher form or impossible delivery time",
  );
  const plannedEnd = time(q.study.training.endsAt);
  // Replay all coded activities from current deliveries while retaining legacy envelope checksums.
  const hasPriorActivities = raw.timing[0].priorTargetActivities !== undefined;
  const timeline: Activity[] = [];
  for (const entry of raw.timing) {
    requireEvidence(
      isRecord(entry) && typeof entry.constructionId === "string",
      "Invalid delivery timeline",
    );
    timeline.push(
      ...(hasPriorActivities
        ? activities(
            entry.priorTargetActivities,
            new Set([entry.constructionId]),
            -Infinity,
            plannedEnd - 1,
          )
        : []),
      ...activities(
        entry.interveningActivities,
        new Set([entry.constructionId]),
        plannedEnd,
        time(raw.deliveredAt),
      ),
    );
  }
  const expected = expectedTeacherForm(
    q.study,
    q.tasks,
    form.phase,
    raw.deliveredAt,
    q.frozen.planSha256,
    raw.timing[0].interveningPracticeOrTests === null ? undefined : timeline,
    hasPriorActivities,
  );
  for (const [i, row] of expected.timing.entries()) {
    const stored = raw.timing[i];
    if (
      !hasPriorActivities &&
      isRecord(stored) &&
      row.latestTargetActivityAt === null &&
      typeof stored.latestTargetActivityAt === "string"
    ) {
      const last = time(stored.latestTargetActivityAt);
      requireEvidence(
        last < plannedEnd &&
          last <= time(raw.deliveredAt) &&
          stored.interveningPracticeOrTests !== null,
        "Invalid prior activity time",
      );
      row.latestTargetActivityAt = new Date(last).toISOString();
      row.hoursSinceLastTargetActivity = (time(raw.deliveredAt) - last) / hour;
    }
  }
  requireEvidence(
    same(raw, expected),
    "Teacher form differs from its frozen delivery",
  );
  return expected;
}

// Give independent reviewers the same anonymous response codes without copying learner text into this tool.
function template(delivery: Delivery, issuedAt: string, codes: string[]) {
  return {
    schemaVersion: 2,
    language: delivery.language,
    phase: delivery.phase,
    deliverySha256: digest(delivery),
    issuedAt,
    reviewerId: "",
    role: "",
    reviewedAt: null,
    independent: false,
    session: {
      startedAt: null,
      completedAt: null,
      activeConsentAtSession: false,
      unseenTasks: false,
      timingConfirmed: false,
      training:
        delivery.phase === "pre" ? null : { startsAt: null, endsAt: null },
      otherTargetActivities: [],
    },
    rows: delivery.tasks.map(
      ({ taskId, definitionSha256, rubricVersion, constructionId }, i) => ({
        taskId,
        definitionSha256,
        rubricVersion,
        constructionId,
        responseCode: codes[i],
        verdict: null,
      }),
    ),
  };
}
type Blank = ReturnType<typeof template>;
function verifyTemplate(
  raw: unknown,
  delivery: Delivery,
  codes: Set<string>,
  earliest: number,
  latest: number,
) {
  requireEvidence(
    isRecord(raw) &&
      Array.isArray(raw.rows) &&
      typeof raw.issuedAt === "string" &&
      time(raw.issuedAt) >= earliest &&
      time(raw.issuedAt) < latest,
    "Invalid review template time",
  );
  const labels = raw.rows.map((row) => {
    requireEvidence(
      isRecord(row) &&
        typeof row.responseCode === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
          row.responseCode,
        ) &&
        !codes.has(row.responseCode),
      "Invalid or reused anonymous response code",
    );
    codes.add(row.responseCode);
    return row.responseCode;
  });
  const blank = template(delivery, raw.issuedAt, labels);
  requireEvidence(same(raw, blank), "Original blank template changed");
  return blank;
}

// Distinct reviewer IDs are an attestation, not a server-verified identity or a digital signature.
const normalized = (id: string) =>
  id.normalize("NFKC").toLowerCase().replace(/\s+/gu, "");
function review(
  raw: unknown,
  blank: Blank,
  session: unknown,
  completed: number,
  recorded: number,
) {
  requireEvidence(
    isRecord(raw) &&
      Array.isArray(raw.rows) &&
      raw.rows.length === blank.rows.length &&
      studyReviewerId(raw.reviewerId) &&
      studyReviewerRole(raw.role) &&
      time(raw.reviewedAt) >= completed &&
      time(raw.reviewedAt) <= recorded,
    "A dated independent human review is required",
  );
  const { reviewerId, role, reviewedAt } = raw;
  const rows = raw.rows.map((row, i) => {
    requireEvidence(
      isRecord(row) &&
        typeof row.verdict === "string" &&
        verdicts.includes(row.verdict),
      "Missing human verdict",
    );
    return { ...blank.rows[i], verdict: row.verdict };
  });
  requireEvidence(
    same(raw, {
      ...blank,
      reviewerId,
      role,
      reviewedAt,
      independent: true,
      session,
      rows,
    }),
    "Unexpected review fields, mismatched response or missing independence attestation",
  );
  return { reviewerId, role, rows };
}

interface History {
  recorded: number;
  completed: number;
  followUpTests: number;
  training?: { startsAt: string; endsAt: string };
  other: Activity[];
}
function dueAfterTraining(end: number, phase: PersonalStudyPhase) {
  return end + (phase === "day7" ? 7 : phase === "day30" ? 30 : 0) * 24 * hour;
}

// A planned end is not a measurement. Pin actual training at post, then recheck every delay against that attestation.
function assess(
  q: Qualified,
  form: Form,
  delivery: Delivery,
  blank: Blank,
  first: unknown,
  second: unknown,
  recorded: number,
  history: History,
) {
  requireEvidence(
    isRecord(first) && isRecord(first.session),
    "Primary teacher session is required",
  );
  const session = first.session;
  const { startedAt, completedAt, training } = session;
  const start = time(startedAt),
    end = time(completedAt);
  requireEvidence(
    start >= time(blank.issuedAt) &&
      end > start &&
      end <= time(form.closesAt) &&
      end <= recorded,
    "Observation lies outside its due window",
  );
  let actualEnd: number | null = null;
  if (form.phase === "pre")
    requireEvidence(training === null, "Baseline must precede training");
  else {
    requireEvidence(
      isRecord(training) &&
        Object.keys(training).length === 2 &&
        typeof training.startsAt === "string" &&
        typeof training.endsAt === "string" &&
        time(training.startsAt) < time(training.endsAt) &&
        (history.training
          ? same(history.training, training)
          : time(training.startsAt) >= history.completed),
      "Training interval changed or overlaps the baseline",
    );
    actualEnd = time(training.endsAt);
    requireEvidence(
      time(delivery.deliveredAt) >= dueAfterTraining(actualEnd, form.phase),
      "Teacher form exposed before actual follow-up was due",
    );
    history.training = { startsAt: training.startsAt, endsAt: training.endsAt };
  }
  const targets = new Set(delivery.tasks.map((task) => task.constructionId));
  const other = activities(
    session.otherTargetActivities,
    targets,
    actualEnd ?? Infinity,
    start,
  );
  // Keep prior exposure visible even if an updated context omits it. Known study tests are counted separately.
  const known = [
    ...history.other,
    ...delivery.timing.flatMap((row) => row.priorTargetActivities ?? []),
    ...delivery.timing.flatMap((row) => row.interveningActivities),
    ...q.activities,
  ];
  for (const event of known) {
    if (
      actualEnd !== null &&
      targets.has(event.constructionId) &&
      time(event.at) >= actualEnd &&
      time(event.at) <= start
    )
      requireEvidence(
        other.some((row) => same(row, event)),
        "Teacher timeline omits a known intervening target activity",
      );
  }
  // Earlier forms may retain only the last timestamp. Do not silently drop it after an early actual end.
  for (const row of delivery.timing) {
    if (
      actualEnd !== null &&
      row.latestTargetActivityAt !== null &&
      time(row.latestTargetActivityAt) >= actualEnd
    ) {
      const last = time(row.latestTargetActivityAt);
      requireEvidence(
        other.some(
          (event) =>
            event.constructionId === row.constructionId &&
            time(event.at) === last,
        ),
        "Teacher timeline omits a known last target activity",
      );
      requireEvidence(
        row.priorTargetActivities !== undefined ||
          actualEnd >= time(q.study.training.endsAt),
        "Legacy delivery lacks coded activities between the actual and planned training ends",
      );
    }
  }
  const confirmed = {
    startedAt,
    completedAt,
    training,
    activeConsentAtSession: true,
    unseenTasks: true,
    timingConfirmed: true,
    otherTargetActivities: other,
  };
  const teacher = review(first, blank, confirmed, end, recorded);
  const independent = review(second, blank, null, end, recorded);
  const ids = [
    teacher.reviewerId,
    independent.reviewerId,
    q.study.participantKey,
  ].map(normalized);
  requireEvidence(
    teacher.reviewerId === q.study.teacher.reviewerId &&
      teacher.role === q.study.teacher.role &&
      new Set(ids).size === 3,
    "The registered teacher and a different independent reviewer must assess the same writing",
  );
  // Report only agreements on unaided writing. Disputes, skipped tasks and assisted work cannot inflate accuracy.
  const counts = {
    correct: 0,
    error: 0,
    assisted: 0,
    missing: 0,
    unresolved: 0,
  };
  for (const [i, row] of teacher.rows.entries()) {
    const verdict = row.verdict;
    // Both reviewers must have the same script before a disagreement can be recorded.
    const otherVerdict = independent.rows[i]!.verdict;
    requireEvidence(
      (verdict === "missing") === (otherVerdict === "missing"),
      "Resolve missing response codes with both reviewers before recording",
    );
    if (verdict !== otherVerdict || verdict === "uncertain")
      counts.unresolved++;
    else if (
      verdict === "correct" ||
      verdict === "error" ||
      verdict === "missing" ||
      verdict === "assisted"
    )
      counts[verdict]++;
  }
  history.recorded = recorded;
  history.completed = end;
  history.other = other;
  const earlierFollowUpTests = history.followUpTests;
  if (form.phase !== "pre" && counts.missing < teacher.rows.length)
    history.followUpTests++;
  return {
    phase: form.phase,
    ...counts,
    assessed: counts.correct + counts.error,
    earlierFollowUpTests,
    hoursSinceTraining: actualEnd === null ? null : (start - actualEnd) / hour,
    otherPracticeOrTests: other.filter((row) => row.kind !== "exposure").length,
    otherExposures: other.filter((row) => row.kind === "exposure").length,
  };
}

// Replay immutable deliveries and reviews in chronological order on every report; no public score cache survives withdrawal.
export async function personalWritingStudy(
  root: string,
  value: unknown,
  catalog: unknown,
  practice: readonly CurriculumPack[],
  now: string,
  context: DeliveryContext,
  request: ObservationRequest,
) {
  const q = await validatePersonalStudyContext(
    root,
    value,
    catalog,
    practice,
    now,
    context,
  );
  time(context.currentConsent?.checkedAt);
  const action = typeof request === "function" ? await request() : request;
  return replayWritingStudy(root, q, now, action);
}

// Old preparation-only studies have no actual end yet. Once post has been recorded, fail closed on damaged evidence.
export async function assertFollowUpDue(
  root: string,
  q: Qualified,
  phase: "day7" | "day30",
  now: string,
) {
  const path = resolve(
    await privateFolder(root),
    `${q.study.id}.v${q.study.version}.post.review.json`,
  );
  if ((await optionalRecord(path)) === undefined) return;
  await replayWritingStudy(root, q, now, { kind: "report" }, phase);
}

async function replayWritingStudy(
  root: string,
  q: Qualified,
  now: string,
  action: ObservationAction,
  deliveryPhase?: "day7" | "day30",
) {
  const { study, frozen } = q;
  const current = time(now);
  const base = resolve(
    await privateFolder(root),
    `${study.id}.v${study.version}`,
  );
  requireEvidence(
    same(await readStudyJSON(base + ".json"), frozen),
    "Frozen private file does not match",
  );
  const history: History = {
    recorded: time(frozen.study.frozenAt),
    completed: 0,
    followUpTests: 0,
    other: [],
  };
  const codes = new Set<string>();
  const phases: ReturnType<typeof assess>[] = [];
  let pending: { path: string; data: unknown } | undefined;
  for (const [i, form] of study.forms.entries()) {
    const path = base + "." + form.phase;
    const saved = await optionalRecord(path + ".review.json");
    const issue = action.kind === "template" && action.phase === form.phase;
    const record =
      action.kind === "record" &&
      isRecord(action.first) &&
      action.first.phase === form.phase;
    if (!issue && !record && saved === undefined) continue;
    requireEvidence(
      phases.length === i && (!(issue || record) || saved === undefined),
      "Missing earlier phase or existing review",
    );
    const delivery = verifyDelivery(
      await readStudyJSON(path + ".teacher-form.json"),
      q,
      form,
      current,
    );
    const delivered = time(delivery.deliveredAt);
    requireEvidence(
      delivered >= history.completed &&
        (!history.training ||
          delivered >=
            dueAfterTraining(time(history.training.endsAt), form.phase)),
      "Delivery precedes actual follow-up",
    );
    const blankPath = path + ".blank.json";
    if (issue) {
      requireEvidence(
        current < time(form.closesAt),
        "Cannot issue a template after the observation window",
      );
      pending = {
        path: blankPath,
        data: template(
          delivery,
          now,
          delivery.tasks.map(() => crypto.randomUUID()),
        ),
      };
      continue;
    }
    const blank = verifyTemplate(
      await readStudyJSON(blankPath),
      delivery,
      codes,
      Math.max(delivered, history.recorded),
      time(form.closesAt),
    );
    const receipt = record
      ? {
          first: action.first,
          second: action.second,
          recordedAt: now,
          templateSha256: digest(blank),
        }
      : isRecord(saved)
        ? saved.receipt
        : null;
    requireEvidence(
      isRecord(receipt) &&
        Object.keys(receipt).length === 4 &&
        receipt.templateSha256 === digest(blank) &&
        time(receipt.recordedAt) <= current,
      "Invalid review receipt",
    );
    const packet = { receipt, sha256: digest(receipt) };
    if (record) pending = { path: path + ".review.json", data: packet };
    else requireEvidence(same(saved, packet), "Review checksum mismatch");
    phases.push(
      assess(
        q,
        form,
        delivery,
        blank,
        receipt.first,
        receipt.second,
        time(receipt.recordedAt),
        history,
      ),
    );
  }
  requireEvidence(
    action.kind === "report" || pending,
    "Choose a valid observation phase",
  );
  // Block premature exposure even when the frozen window opened before the teacher-attested delay elapsed.
  if (deliveryPhase) {
    requireEvidence(
      history.training,
      "Missing teacher-confirmed training interval",
    );
    const due = dueAfterTraining(time(history.training.endsAt), deliveryPhase);
    requireEvidence(
      current >= due,
      `Wait until ${new Date(due).toISOString()} after the actual training end. Deliver only inside the frozen window.`,
    );
  }
  await rejectWithdrawal(root, study.id, study.participantKey);
  if (pending) await save(pending.path, pending.data);
  return {
    language: study.language,
    modality: "writing",
    phases,
    templatePath: action.kind === "template" ? pending?.path : undefined,
    actualObservations: phases.reduce(
      (count, row) => count + row.assessed + row.assisted + row.unresolved,
      0,
    ),
    timingPolicy: study.timingPolicy,
    clockVerifiedByServer: false,
    untouchedRetentionClaim: false,
    automaticMasteryGranted: false,
    causalBenefitEstablished: false,
  };
}
