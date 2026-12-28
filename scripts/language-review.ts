import { observationForm, summarizeObservations } from "./learner-observation";
import { summarizeDeviceReports } from "./device-reports";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import {
  auditPacket,
  auditPronunciationCohort,
} from "../shared/learning-core/src/review-audit";
import { lstat, mkdir, open, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { makeStandardReview } from "../shared/learning-core/src/standard-review";
import { compareTeacherReviews } from "../shared/learning-core/src/review-results";
import { isRecord } from "../shared/learning-core/src/automaticity/contracts";
import {
  restoreIntake,
  type IntakeFile,
  type IntakeRecord,
} from "../shared/learning-core/src/review-intake";

const [mode, first, second, third] = Bun.argv.slice(2);
async function readFile(file: string) {
  const input = Bun.file(file);
  if (!input.size || input.size > 512 * 1024)
    throw Error("Expected a JSON response up to 512 KiB.");
  try {
    return await input.json();
  } catch {
    throw Error("Invalid JSON response.");
  }
}
async function readForm(file: string) {
  const input = Bun.file(file);
  if (!input.size || input.size > 19000000)
    throw Error("Expected an offline form under 19 MB.");
  return input.text();
}

// A draft may list many small references. Apply the same finite budget to the
// two manifests without allowing a reviewer response to use that larger limit.
async function manifest(file: string) {
  const input = Bun.file(file);
  if (!input.size || input.size > 64000000)
    throw Error("Invalid manifest size");
  // A JSON parser can echo personal metadata if a private manifest is truncated.
  try {
    return await input.json();
  } catch {
    throw Error("Invalid manifest JSON");
  }
}

// Scores arrive separately from the human review. Never join by position,
// reuse a result from another model, or coerce a missing result to zero.
function bindScores(
  raw: unknown,
  model: string,
  records: readonly IntakeRecord[],
) {
  const scores = new Map<string, number | null>();
  if (raw === undefined) return scores;
  if (!Array.isArray(raw) || raw.length > records.length)
    throw Error("Expected at most one score per sample");
  const ids = new Set(records.map((row) => row.sampleId));
  for (const row of raw) {
    if (
      !isRecord(row) ||
      typeof row.sampleId !== "string" ||
      !ids.has(row.sampleId) ||
      scores.has(row.sampleId) ||
      row.modelSha256 !== model ||
      (row.score !== null &&
        (typeof row.score !== "number" ||
          !Number.isFinite(row.score) ||
          row.score < 0 ||
          row.score > 1))
    )
      throw Error("Invalid score, model or sample ID");
    scores.set(row.sampleId, row.score);
  }
  return scores;
}

// Keep only file identities between intake verification and the cohort audit.
// The second read must use exactly the same bytes, even after a local edit.
async function original(name: string, path: string): Promise<IntakeFile> {
  const identity = await lstat(path);
  if (!identity.isFile()) throw Error("Expected an ordinary file");
  const { size, dev, ino } = identity;
  let digest: string | undefined;
  return {
    name,
    size,
    async arrayBuffer() {
      const handle = await open(path, "r");
      try {
        // Check the open descriptor before consuming data so swapping a file
        // for a link or growing it cannot bypass the original size check.
        const stat = await handle.stat();
        if (
          !stat.isFile() ||
          stat.size !== size ||
          stat.dev !== dev ||
          stat.ino !== ino
        )
          throw Error("Original file changed");
        const bytes = new Uint8Array(size);
        for (let offset = 0; offset < size;) {
          const { bytesRead } = await handle.read(
            bytes,
            offset,
            size - offset,
            offset,
          );
          if (!bytesRead) throw Error("Original file changed");
          offset += bytesRead;
        }
        const actual = createHash("sha256").update(bytes).digest("hex");
        if (digest !== undefined && actual !== digest)
          throw Error("Original file changed");
        digest = actual;
        return bytes.buffer;
      } finally {
        await handle.close();
      }
    },
  };
}

async function calibration(file: string) {
  // Keep the manifest, pinned model and exported files in one local directory.
  const base = dirname(file);
  const config = await manifest(file);
  async function localFile(name: unknown, extension: string) {
    if (
      typeof name !== "string" ||
      !/^[\p{L}\p{N}_-][\p{L}\p{N}_. -]{0,199}$/u.test(name) ||
      !name.toLowerCase().endsWith(extension) ||
      /[. ]$/u.test(name)
    )
      throw Error("Use local filenames only");
    const path = join(base, name);
    if (!(await lstat(path)).isFile()) throw Error("Expected an ordinary file");
    return path;
  }
  // Preserve legacy self-contained manifests. Combining them with a draft
  // would silently ignore one set of explicit labels or model results.
  const useDraft = config?.intake !== undefined;
  if (useDraft ? config.records !== undefined : config?.scores !== undefined)
    throw Error("Use either an intake with optional scores or legacy records");
  const draft = useDraft
    ? await manifest(await localFile(config.intake, ".json"))
    : config;
  if (!Array.isArray(draft?.records) || draft.records.length > 100000)
    throw Error("Expected a list of records");
  // A draft's only role is to identify the reviewed packets. Model results
  // belong to the separate, model-pinned configuration.
  if (useDraft && draft.scores !== undefined)
    throw Error("Draft scores must be supplied separately");
  // Check every declaration before opening any recording, even when a later
  // participant declined or withdrew consent. Never accept inline draft scores.
  for (const entry of draft.records) {
    if (entry?.consent !== true || entry.group !== "fa")
      throw Error("Missing consent or population confirmation");
    if (useDraft && ("score" in entry || "modelSha256" in entry))
      throw Error("Draft scores must be supplied separately");
  }
  const hash = createHash("sha256");
  for await (const part of createReadStream(await localFile(config.model, "")))
    hash.update(part);
  if (hash.digest("hex") !== config.modelSha256)
    throw Error("Model does not match the manifest");
  if (useDraft) {
    // Let the browser intake validator enforce fingerprints, aliases, split
    // isolation, agreement and filename uniqueness on the actual originals.
    const files = new Map<string, IntakeFile>();
    for (const entry of draft.records) {
      for (const [name, ext] of [
        [entry.form, ".html"],
        [entry.first, ".json"],
        [entry.second, ".json"],
      ] as const) {
        const path = await localFile(name, ext);
        files.set(name, await original(name, path));
      }
    }
    const checked = await restoreIntake(config.language, draft, [
      ...files.values(),
    ]);
    const scores = bindScores(
      config.scores,
      config.modelSha256,
      checked.records,
    );
    async function text(name: string) {
      return new TextDecoder("utf-8", { fatal: true }).decode(
        await files.get(name)!.arrayBuffer(),
      );
    }
    // Stream one verified packet at a time to the same statistical gate as
    // legacy studies. Missing model output remains in the coverage denominator.
    async function* verifiedPairs() {
      for (const row of checked.records) {
        yield {
          ...row,
          modelSha256: config.modelSha256,
          score: scores.get(row.sampleId) ?? null,
          html: await text(row.form),
          first: JSON.parse(await text(row.first)),
          second: JSON.parse(await text(row.second)),
        };
      }
    }
    return auditPronunciationCohort(verifiedPairs(), config);
  }
  async function* pairs() {
    for (const entry of config.records) {
      const html = await readForm(await localFile(entry.form, ".html"));
      const first = await readFile(await localFile(entry.first, ".json"));
      const second = await readFile(await localFile(entry.second, ".json"));
      yield { ...entry, html, first, second };
    }
  }
  return auditPronunciationCohort(pairs(), config);
}
if (mode === "calibrate" && first && !second) {
  console.log(JSON.stringify(await calibration(first), null, 2));
} else if (
  mode === "audit" &&
  first &&
  second &&
  third &&
  Bun.argv.length === 6
) {
  const html = await readForm(first);
  const pair = {
    html,
    first: await readFile(second),
    second: await readFile(third),
  };
  const scope = {
    language: html.includes('data-language="de"') ? "de" : "en",
    kind: html.includes('data-kind="speech"') ? "speech" : "discourse",
  } as const;
  console.log(JSON.stringify(await auditPacket(pair, scope), null, 2));
} else if (mode === "generate" && first && !second) {
  await mkdir(first, { recursive: true });
  for (const lang of ["en", "de"] as const) {
    // Share the fixed collection with Studio so its samples and version checks cannot drift.
    const html = await makeStandardReview(lang);
    const output = join(
      first,
      (lang === "en" ? "English" : "German") + "-C1-C2.html",
    );
    await writeFile(output, html, { encoding: "utf8", flag: "wx" });
    console.log(output);
  }
} else if (mode === "observe" && first && !second) {
  await writeFile(first, observationForm(), { encoding: "utf8", flag: "wx" });
} else if (mode === "devices") {
  // Read only explicitly selected anonymous reports. Keep raw timestamps
  // out of the output and do not write to the app or the verification ledger.
  const rows: unknown[] = [];
  for (const file of Bun.argv.slice(3)) rows.push(await readFile(file));
  console.log(JSON.stringify(summarizeDeviceReports(rows), null, 2));
} else if (mode === "summarize") {
  console.log(
    summarizeObservations(await Promise.all(Bun.argv.slice(3).map(readFile))),
  );
} else if (mode === "compare" && first && second) {
  const summary = compareTeacherReviews(
    await readFile(first),
    await readFile(second),
  );
  console.log(JSON.stringify(summary, null, 2));
} else
  throw Error(
    "Use calibrate <local manifest.json>, audit <original.html> <first.json> <second.json>, generate <new directory>, compare <first.json> <second.json>, observe <output.html>, devices <device report JSON files> or summarize <five JSON files>.",
  );
