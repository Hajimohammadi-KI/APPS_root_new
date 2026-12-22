import { sha256 } from "./automaticity/backup";
import { isRecord } from "./automaticity/contracts";
import {
  minimumRecordings,
  minimumSpeakers,
} from "./pronunciation-calibration";
import { checkPair } from "./review-audit";

type Language = "en" | "de";
type Split = "calibration" | "evaluation";
const format = "speech-intake-v1";

// Browser File and locally selected CLI files share a small read-only contract.
// Neither the original recording nor the returned notes belong in a draft index.
export interface IntakeFile {
  readonly name: string;
  readonly size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}
export interface IntakeMeta {
  readonly consent: boolean;
  readonly group: string;
  readonly speakerId: string;
  readonly split: Split;
  readonly adjudication: "correct" | "error" | null;
}
interface Declaration extends IntakeMeta {
  readonly consent: true;
  readonly group: "fa";
}
export interface IntakeRecord extends Declaration {
  readonly form: string;
  readonly first: string;
  readonly second: string;
  readonly sampleId: string;
  readonly fingerprint: string;
}
export interface IntakeIndex {
  readonly format: typeof format;
  readonly language: Language;
  readonly records: readonly IntakeRecord[];
}
type Checked = IntakeRecord & { readonly audioId: string };
export interface ReviewIntake {
  readonly language: Language;
  readonly records: readonly Checked[];
}

// Report bounded error codes so exception messages never expose a file's contents.
export type IntakeErrorCode =
  | "consent"
  | "speaker"
  | "split"
  | "files"
  | "names"
  | "pair"
  | "duplicate"
  | "adjudication"
  | "index"
  | "changed";
export class IntakeError extends Error {
  constructor(readonly code: IntakeErrorCode) {
    super(code);
    this.name = "IntakeError";
  }
}

// Consent, population and disposition are explicit declarations. In particular,
// no number of agreeing reviewers can supply the missing independent decision.
function declare(raw: unknown): Declaration {
  if (!isRecord(raw) || raw.consent !== true || raw.group !== "fa")
    throw new IntakeError("consent");
  const { speakerId, split, adjudication } = raw;
  if (
    typeof speakerId !== "string" ||
    !/^[a-zA-Z0-9_-]{1,128}$/u.test(speakerId)
  )
    throw new IntakeError("speaker");
  if (split !== "calibration" && split !== "evaluation")
    throw new IntakeError("split");
  if (
    adjudication !== "correct" &&
    adjudication !== "error" &&
    adjudication !== null
  )
    throw new IntakeError("adjudication");
  return { consent: true, group: "fa", speakerId, split, adjudication };
}

// The manifest is portable to the existing flat-folder calibration command.
// A case or composition change must never select the wrong file on another OS.
function nameKey(name: string) {
  return name.normalize("NFC").toLowerCase();
}
function basename(value: unknown, extension: ".html" | ".json") {
  if (
    typeof value !== "string" ||
    !/^[\p{L}\p{N}_-][\p{L}\p{N}_. -]{0,199}$/u.test(value) ||
    !value.toLowerCase().endsWith(extension)
  )
    throw new IntakeError("names");
  return value;
}
function speakerKey(row: Declaration) {
  return row.speakerId.toLowerCase();
}
function register(row: Declaration, splits: Map<string, Split>) {
  const key = speakerKey(row);
  if (splits.has(key) && splits.get(key) !== row.split)
    throw new IntakeError("split");
  splits.set(key, row.split);
}
function filesByName(files: readonly IntakeFile[]) {
  const byName = new Map<string, IntakeFile>();
  for (const file of files) {
    if (
      !file ||
      typeof file.name !== "string" ||
      typeof file.arrayBuffer !== "function"
    )
      throw new IntakeError("files");
    const form = /\.html$/iu.test(file.name);
    const key = nameKey(basename(file.name, form ? ".html" : ".json"));
    if (byName.has(key)) throw new IntakeError("names");
    if (
      !Number.isSafeInteger(file.size) ||
      file.size <= 0 ||
      file.size > (form ? 19000000 : 524288)
    )
      throw new IntakeError("files");
    byName.set(key, file);
  }
  return byName;
}
async function readOriginal(file: IntakeFile) {
  try {
    const bytes = await file.arrayBuffer();
    if (bytes.byteLength !== file.size) throw new IntakeError("files");
    return {
      text: new TextDecoder("utf-8", { fatal: true }).decode(bytes),
      digest: await sha256(bytes),
    };
  } catch {
    throw new IntakeError("files");
  }
}
type Trio = readonly [IntakeFile, IntakeFile, IntakeFile];
async function verify(
  language: Language,
  files: Trio,
  meta: Declaration,
  expected?: IntakeRecord,
): Promise<Checked> {
  const [form, first, second] = files;
  const [original, left, right] = await Promise.all(files.map(readOriginal));
  // Bind the exact three files (including both reviewers' optional notes) and
  // disposition to this draft. A digest detects accidental substitutions only.
  const fingerprint = await sha256(
    JSON.stringify([
      format,
      language,
      meta,
      form.name,
      first.name,
      second.name,
      original!.digest,
      left!.digest,
      right!.digest,
    ]),
  );
  if (expected && fingerprint !== expected.fingerprint)
    throw new IntakeError("changed");
  try {
    const { cases, result } = await checkPair(
      {
        html: original!.text,
        first: JSON.parse(left!.text),
        second: JSON.parse(right!.text),
      },
      { language, kind: "speech" },
    );
    const row = result.rows[0]!,
      audioId = cases[0]!.audioId;
    if (!audioId) throw new IntakeError("pair");
    if (expected && expected.sampleId !== row.id)
      throw new IntakeError("changed");
    const label = meta.adjudication;
    if (
      label !== null &&
      (!row.agreed || row.first !== (label === "correct" ? "clear" : "concern"))
    )
      throw new IntakeError("adjudication");
    return Object.freeze({
      ...meta,
      form: form.name,
      first: first.name,
      second: second.name,
      sampleId: row.id,
      audioId,
      fingerprint,
    });
  } catch (error) {
    if (error instanceof IntakeError) throw error;
    throw new IntakeError("pair");
  }
}

// A JSON file cannot become a reviewed state by asserting counters or labels.
// Only a validated state can be resumed, and no mutation replaces a prior choice.
const verified = new WeakSet<ReviewIntake>();
function state(language: Language, records: Checked[]): ReviewIntake {
  if (language !== "en" && language !== "de") throw new IntakeError("index");
  const result = Object.freeze({ language, records: Object.freeze(records) });
  verified.add(result);
  return result;
}
function requireChecked(value: ReviewIntake) {
  if (!verified.has(value)) throw new IntakeError("index");
}
export function emptyIntake(language: Language): ReviewIntake {
  return state(language, []);
}

export async function addIntake(
  current: ReviewIntake,
  files: readonly IntakeFile[],
  metadata: IntakeMeta,
): Promise<ReviewIntake> {
  requireChecked(current);
  const meta = declare(metadata);
  if (files.length !== 3 || current.records.length >= 100000)
    throw new IntakeError("files");
  const byName = filesByName(files);
  const form = files.find((f) => /\.html$/iu.test(f.name)),
    answers = files.filter((f) => /\.json$/iu.test(f.name));
  if (!form || answers.length !== 2) throw new IntakeError("files");
  const splits = new Map<string, Split>();
  for (const r of current.records) {
    register(r, splits);
    if ([r.form, r.first, r.second].some((name) => byName.has(nameKey(name))))
      throw new IntakeError("names");
  }
  register(meta, splits);
  const row = await verify(
    current.language,
    [form, answers[0]!, answers[1]!],
    meta,
  );
  // A changed target or reviewer prompt can change the sample ID while reusing audio.
  if (current.records.some((r) => r.audioId === row.audioId))
    throw new IntakeError("duplicate");
  return state(current.language, [...current.records, row]);
}

// Withdrawal must remove both the case and its contribution to speaker counts.
export function removeIntake(
  current: ReviewIntake,
  sampleId: string,
): ReviewIntake {
  requireChecked(current);
  return state(
    current.language,
    current.records.filter((r) => r.sampleId !== sampleId),
  );
}
export function intakeIndex(current: ReviewIntake): IntakeIndex {
  requireChecked(current);
  return {
    format,
    language: current.language,
    records: current.records.map(({ audioId: _, ...row }) => row),
  };
}

export async function restoreIntake(
  language: Language,
  raw: unknown,
  files: readonly IntakeFile[],
  withdrawn: readonly string[] = [],
): Promise<ReviewIntake> {
  if (
    !isRecord(raw) ||
    raw.format !== format ||
    raw.language !== language ||
    !Array.isArray(raw.records) ||
    raw.records.length > 100000
  )
    throw new IntakeError("index");
  // A withdrawal applies to every sample of that speaker, before consent or
  // file access. Reject typos instead of dropping a different person's files.
  const excluded = new Set(withdrawn.map((code) => code.toLowerCase()));
  if ([...excluded].some((code) => !/^[a-z0-9_-]{1,128}$/u.test(code)))
    throw new IntakeError("speaker");
  const found = new Set<string>();
  const retained = raw.records.filter((row: unknown) => {
    if (!isRecord(row) || typeof row.speakerId !== "string")
      throw new IntakeError("index");
    const id = row.speakerId.toLowerCase();
    if (!excluded.has(id)) return true;
    found.add(id);
    return false;
  });
  if (found.size !== excluded.size) throw new IntakeError("speaker");
  if (files.length !== 3 * retained.length) throw new IntakeError("files");
  const byName = filesByName(files);
  const splits = new Map<string, Split>();
  function take(name: string) {
    const key = nameKey(name),
      file = byName.get(key);
    if (!file || file.name !== name) throw new IntakeError("names");
    byName.delete(key);
    return file;
  }
  // Preflight every declaration before reading even the first selected recording.
  const pending = retained.map((entry: unknown) => {
    const meta = declare(entry);
    register(meta, splits);
    if (
      !isRecord(entry) ||
      typeof entry.sampleId !== "string" ||
      typeof entry.fingerprint !== "string" ||
      !/^[a-f0-9]{64}$/u.test(entry.sampleId) ||
      !/^[a-f0-9]{64}$/u.test(entry.fingerprint)
    )
      throw new IntakeError("index");
    const form = basename(entry.form, ".html"),
      first = basename(entry.first, ".json"),
      second = basename(entry.second, ".json");
    const expected = {
      ...meta,
      form,
      first,
      second,
      sampleId: entry.sampleId,
      fingerprint: entry.fingerprint,
    };
    return {
      meta,
      expected,
      files: [take(form), take(first), take(second)] as const,
    };
  });
  const audio = new Set<string>(),
    records: Checked[] = [];
  // Stream one packet at a time so a 200-record batch never holds all audio in memory.
  for (const p of pending) {
    const row = await verify(language, p.files, p.meta, p.expected);
    if (audio.has(row.audioId)) throw new IntakeError("duplicate");
    audio.add(row.audioId);
    records.push(row);
  }
  return state(language, records);
}

// This is an intake checklist. Even 200 adjudicated cases provide no model
// scores, threshold, provenance verification or permission to warn a learner.
export function intakeSummary(current: ReviewIntake) {
  requireChecked(current);
  const rows = current.records.filter((r) => r.adjudication !== null);
  const counts = (split: Split) => {
    const members = rows.filter((r) => r.split === split);
    const count = (label: "correct" | "error") =>
      new Set(members.filter((r) => r.adjudication === label).map(speakerKey))
        .size;
    const correct = count("correct"),
      error = count("error");
    return {
      correct,
      error,
      missingCorrect: Math.max(0, minimumSpeakers.correct - correct),
      missingError: Math.max(0, minimumSpeakers.error - error),
    };
  };
  return {
    language: current.language,
    submitted: current.records.length,
    reviewed: rows.length,
    unresolved: current.records.length - rows.length,
    minimum: minimumRecordings,
    missing: Math.max(0, minimumRecordings - rows.length),
    calibration: counts("calibration"),
    evaluation: counts("evaluation"),
    readyForProduction: false as const,
  };
}
