import { isRecord } from "./automaticity/contracts";

export const reviewFormat = "language-review-v1";
export const verdicts = {
  speech: ["clear", "concern", "uncertain", "unusable"],
  discourse: ["useful", "revise", "misleading", "uncertain"],
} as const;
export type ReviewKind = keyof typeof verdicts;

// Keep the offline form and the importer in sync. Rejecting obvious fillers
// prevents accidental empty reports but cannot verify someone's qualifications.
// This expression is embedded verbatim in downloaded scripts. A Unicode
// escape preserves the historical Persian placeholder check in every locale.
export const reviewFiller =
  /^(?:.{0,1}|(\p{L})\1+|\p{N}+|na|tbd|todo|placeholder|test|null|none|dummy|keine|\u0646\u0645\u0648\u0646\u0647)$/iu;

function note(value: unknown) {
  return (
    typeof value === "string" &&
    value.length <= 800 &&
    !reviewFiller.test(value.replace(/[^\p{L}\p{N}]/gu, ""))
  );
}
function readRatings(raw: unknown) {
  if (
    !isRecord(raw) ||
    raw.format !== reviewFormat ||
    (raw.kind !== "speech" && raw.kind !== "discourse") ||
    (raw.language !== "en" && raw.language !== "de") ||
    raw.independent !== true ||
    typeof raw.reviewer !== "string" ||
    !/^[A-Za-z0-9_-]{2,24}$/u.test(raw.reviewer) ||
    !note(raw.qualification) ||
    !Array.isArray(raw.rows) ||
    !raw.rows.length ||
    raw.rows.length > 32 ||
    (raw.kind === "speech" && raw.rows.length !== 1)
  )
    throw Error("Incomplete review or missing independent assessment");
  const ratings = new Map<string, string>();
  const allowed: readonly string[] = verdicts[raw.kind];
  for (const row of raw.rows) {
    if (
      !isRecord(row) ||
      typeof row.id !== "string" ||
      !/^[a-f0-9]{64}$/u.test(row.id) ||
      ratings.has(row.id) ||
      typeof row.verdict !== "string" ||
      !allowed.includes(row.verdict) ||
      !note(row.observation) ||
      !note(row.next)
    )
      throw Error("Incomplete, invalid or duplicate judgment");
    ratings.set(row.id, row.verdict);
  }
  return {
    kind: raw.kind,
    language: raw.language,
    reviewer: raw.reviewer.toUpperCase(),
    ratings,
  };
}

/** This compares returned categories only. Codes cannot establish identity or independence. */
export function compareTeacherReviews(
  a: unknown,
  b: unknown,
  expected?: {
    language: "en" | "de";
    kind: ReviewKind;
    ids: readonly string[];
  },
) {
  const left = readRatings(a),
    right = readRatings(b);
  if (
    expected &&
    (left.language !== expected.language ||
      left.kind !== expected.kind ||
      left.ratings.size !== expected.ids.length ||
      new Set(expected.ids).size !== expected.ids.length ||
      expected.ids.some((id) => !left.ratings.has(id)))
  )
    throw Error("Reviews do not match the original packet");
  if (
    left.language !== right.language ||
    left.kind !== right.kind ||
    left.reviewer === right.reviewer ||
    left.ratings.size !== right.ratings.size
  )
    throw Error("Two different reviewers of the same packet are required");
  const rows = Array.from(left.ratings, ([id, first]) => {
    const second = right.ratings.get(id);
    if (!second) throw Error("The responses concern different examples");
    const agreed =
      first === second && first !== "uncertain" && first !== "unusable";
    // Two reviewers may agree the advice needs revision or the audio raises
    // a concern. Keep agreement counts separate from the follow-up queue.
    const actionRequired =
      !agreed || first !== (left.kind === "speech" ? "clear" : "useful");
    return { id, first, second, agreed, actionRequired };
  });
  const agreed = rows.filter((r) => r.agreed).length;
  return {
    language: left.language,
    kind: left.kind,
    rows,
    agreed,
    unresolved: rows.length - agreed,
    actionRequired: rows.filter((row) => row.actionRequired).length,
    readyForProduction: false as const,
  };
}
