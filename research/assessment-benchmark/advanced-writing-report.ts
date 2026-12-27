import { strict as assert } from "node:assert";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { hash } from "./core";
import {
  score,
  summarise,
  type Language,
  type Level,
} from "./advanced-writing";
import { sample } from "./advanced-writing-sample";

// Use the original local proposals and reconstruct every outcome, including no-op edits.
interface ResponseRow {
  id: string;
  proposal: unknown;
}
export function replay(
  responses: ResponseRow[],
  recorded?: { total: unknown; byLanguage: unknown },
) {
  const ids = new Map(responses.map((r) => [r.id, r]));
  if (ids.size !== sample.length || responses.length !== sample.length)
    throw Error("Incomplete or duplicated result set");
  const results = sample.map((row) => {
    const response = ids.get(row.id);
    if (!response) throw Error("Missing " + row.id);
    return score(row, response.proposal);
  });
  // Compare entire count objects, including zeroes. A partial set of reported fields
  // could otherwise hide misses or put them under the wrong language.
  if (recorded) {
    assert.deepEqual(recorded.total, summarise(results));
    assert.deepEqual(recorded.byLanguage, {
      en: summarise(results.filter((row) => row.language === "en")),
      de: summarise(results.filter((row) => row.language === "de")),
    });
  }
  // A pair succeeds only if the bad sentence is fully repaired AND its valid twin explicitly kept.
  const group = (language?: Language, level?: Level) => {
    const rows = results.filter(
      (row) =>
        (!language || row.language === language) &&
        (!level || row.level === level),
    );
    const controls = new Set(
      rows
        .filter((r) => r.outcome === "kept")
        .map((r) => r.id.replace(/-control$/, "-repair")),
    );
    return {
      ...summarise(rows),
      pairsBothRight: rows.filter(
        (r) => r.outcome === "exact" && controls.has(r.id),
      ).length,
      invalidOnClean: rows.filter((r) => r.clean && r.outcome === "invalid")
        .length,
      unsureOnClean: rows.filter((r) => r.clean && r.outcome === "unsure")
        .length,
    };
  };
  const language = (l: Language) => ({
    ...group(l),
    levels: { B2: group(l, "B2"), C1: group(l, "C1"), C2: group(l, "C2") },
  });
  return {
    total: group(),
    languages: { en: language("en"), de: language("de") },
  };
}

// A partial run, a changed protocol, or a stale model identity must not enter a comparison.
// This read-only reconstruction never uses the corpus holdout or writes to the app.
if (import.meta.main) {
  const tag = Bun.argv[2] ?? "";
  if (!/^advanced-[0-9]{8}(-[0-9]+)?$/.test(tag))
    throw Error("Supply the local advanced-YYYYMMDD run group");
  const root = resolve(
    import.meta.dir,
    "../../artifacts/model-evaluation",
    tag,
  );
  const raw = await Bun.file(resolve(root, "protocol.json")).text();
  const protocol = JSON.parse(raw) as {
    sampleSha256: string;
    checksums: Record<string, string>;
  };
  const ordered = sample
    .slice()
    .sort((a, b) => hash(a.id).localeCompare(hash(b.id)));
  assert.equal(protocol.sampleSha256, hash(JSON.stringify(ordered)));
  for (const file of [
    "run-advanced-writing.ts",
    "advanced-writing.ts",
    "advanced-writing-sample.ts",
    "edit-decoding.ts",
    "attest-local-launch.ts",
    "core.ts",
  ]) {
    assert.equal(
      hash(await Bun.file(resolve(import.meta.dir, file)).text()),
      protocol.checksums[file],
    );
  }
  const candidates = [];
  for (const name of [
    "qwen3-4b",
    "qwen35-9b",
    "qwen3-14b",
    "gemma4-26b",
    "qwen35-27b",
  ]) {
    const dir = resolve(root, name);
    const bytes = await Bun.file(resolve(dir, "predictions.jsonl")).text();
    const report = await Bun.file(resolve(dir, "report.json")).json();
    const receipt = await Bun.file(
      resolve(import.meta.dir, "data", name + ".receipt.json"),
    ).json();
    assert.equal(report.name, name);
    assert.equal(report.model, receipt.name);
    assert.equal(report.modelSha256, receipt.sha256);
    assert.equal(report.approved, false);
    assert.deepEqual(report.before, report.after);
    assert.equal(report.protocolSha256, hash(raw));
    assert.equal(report.predictionsSha256, hash(bytes));
    const responses = bytes
      .trim()
      .split(/\r?\n/)
      .map((line) => JSON.parse(line) as ResponseRow & { ms: number });
    assert.deepEqual(
      responses.map((r) => r.id),
      ordered.map((row) => row.id),
    );
    // Validate the saved run against the full scoring record before comparing models.
    const stats = replay(responses, {
      total: report.total,
      byLanguage: report.byLanguage,
    });
    const times = responses.map((r) => r.ms).sort((a, b) => a - b);
    assert(times.every((ms) => Number.isSafeInteger(ms) && ms >= 0));
    const latencyMs = {
      median: times[Math.ceil(times.length * 0.5) - 1],
      p95: times[Math.ceil(times.length * 0.95) - 1],
    };
    assert.deepEqual(latencyMs, report.latencyMs);
    candidates.push({
      name,
      model: report.model,
      latencyMs,
      predictionsSha256: report.predictionsSha256,
      ...stats,
    });
  }
  // This file contains only counts and provenance; proposals are retained locally for review.
  const summary = {
    diagnosticOnly: true,
    approved: false,
    protocolSha256: hash(raw),
    limits:
      "Synthetic paired development items. Exact references exclude unlisted valid alternatives. Protected span changes are alerts only. No human calibration or model approval.",
    candidates,
  };
  await writeFile(
    resolve(root, "comparison.json"),
    JSON.stringify(summary, null, 2) + "\n",
  );
  for (const c of candidates) console.log(c.name, JSON.stringify(c.total));
}
