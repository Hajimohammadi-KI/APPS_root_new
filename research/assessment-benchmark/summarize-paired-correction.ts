import { strict as assert } from "node:assert";
import { resolve } from "node:path";
import { writeFile } from "node:fs/promises";
import { hash } from "./core";
import { score, type Language } from "./advanced-writing";
import { sample } from "./advanced-writing-sample";
import { challenges, meaningPairs } from "./paired-meaning-sample";
import {
  decision,
  pair,
  risk,
  reviewPrompt,
  reviewSchema,
} from "./paired-correction";
import {
  pairWithVote,
  readVote,
  votePrompt,
  voteSchema,
} from "./paired-verdict";
import {
  arms,
  auditRow,
  measure,
  probeCounts,
  reviewers,
  type ExperimentRow,
} from "./paired-report";

// Reconstruct a completed local comparison. This code never reopens a learner corpus
// and never selects, trains or activates a production candidate.
const tag = Bun.argv[2] ?? "";
if (!/^paired-\d{8}(-\d+)?$/.test(tag))
  throw Error("Supply a local paired-YYYYMMDD run group");
const folder = resolve(
  import.meta.dir,
  "../../artifacts/model-evaluation",
  tag,
);
const read = (file: string) => Bun.file(resolve(folder, file)).text();
const complete = JSON.parse(await read("completed.json"));
assert.equal(complete.approved, false);
const protocol = await read("protocol.json"),
  outputs = await read("outcomes.jsonl"),
  probes = await read("probes.json");
assert.equal(hash(protocol), complete.protocol);
assert.equal(hash(outputs), complete.rows);
assert.equal(hash(probes), complete.probes);
const config = JSON.parse(protocol);
// Bind parsing to the protocol frozen before inference. No legacy answer is
// rescued by ignoring a contradictory reason or replacing it with a new vote.
const version = config.protocolVersion ?? 1;
assert(version === 1 || version === 2);
const single = version === 2;
assert.equal(config.reviewPrompt, single ? votePrompt : reviewPrompt);
assert.deepEqual(config.reviewSchema, single ? voteSchema : reviewSchema);
assert.equal(config.reusedFresh ?? false, single);
const combine = single ? pairWithVote : pair;
const parseReview = single ? readVote : decision;
assert.deepEqual(config.policies, arms);
assert.deepEqual(config.names, ["qwen35-27b", "gemma4-26b"]);
assert.equal(complete.meta.length, 2);
for (const [i, meta] of complete.meta.entries()) {
  assert.equal(meta.name, config.names[i]);
  assert.deepEqual(meta.before, meta.after);
  const receipt = await Bun.file(
    resolve(import.meta.dir, "data", meta.name + ".receipt.json"),
  ).json();
  assert.equal(receipt.sha256, meta.sha256);
}
for (const f of [
  ...(single ? ["paired-verdict.ts"] : []),
  "paired-correction.ts",
  "paired-meaning-sample.ts",
  "advanced-writing.ts",
  "advanced-writing-sample.ts",
  "advanced-development.ts",
  "core.ts",
  "attest-local-launch.ts",
]) {
  assert.equal(
    hash(await Bun.file(resolve(import.meta.dir, f)).text()),
    config.checks[f],
  );
}

// Verify the paired study's control counts and score the original synthetic proposals
// again, independently of any counts in the completion message.
const authored = [...sample, ...meaningPairs];
const rows: ExperimentRow[] = outputs
  .trim()
  .split(/\r?\n/)
  .map((line, i) => {
    const r = JSON.parse(line);
    const item = authored[i];
    if (item) {
      assert.equal(r.set, i < sample.length ? "prior" : "fresh");
      assert.equal(r.id, item.id);
      assert.equal(r.language, item.language);
      assert.equal(r.level, item.level);
      // Reconstruct the policy from its own original reviewer response format.
      const p = combine(item.language, item.text, r.qwen, r.gemma, r.review);
      const options = {
        qwen: r.qwen,
        gemma: r.gemma,
        agreement: p.agreement,
        reviewed: p.reviewed,
        guarded: p.guarded,
      };
      assert.deepEqual(p.flags, r.flags);
      for (const arm of arms)
        assert.deepEqual(score(item, options[arm]), r.results[arm]);
      if (r.reviewDecision !== "not_requested")
        assert.equal(parseReview(r.review), r.reviewDecision);
    } else assert.equal(r.set, "development");
    auditRow(r);
    return r;
  });
assert.equal(rows.length, authored.length + 128);
// The second experiment reuses both sets of invented drafts. Real learner
// predictions are always regenerated because their text is never persisted.
assert.equal(
  complete.requests.direct,
  2 * ((single ? 0 : meaningPairs.length) + 128),
);
assert.equal(
  complete.requests.reviews,
  rows.filter((r) => r.reviewDecision !== "not_requested").length,
);
assert.equal(complete.requests.probes, 2 * challenges.length);
for (const l of ["en", "de"])
  for (const clean of [true, false]) {
    assert.equal(
      rows.filter(
        (r) =>
          r.set === "development" &&
          r.language === l &&
          r.results.qwen.clean === clean,
      ).length,
      32,
    );
  }

// Preserve fresh results separately from the older examples used to identify design
// weaknesses. No clean case is credited when the method merely abstained.
const label = {
  qwen: "Qwen3.5-27B",
  gemma: "Gemma 4 26B",
  agreement: "Both propose the same edit",
  reviewed: "Qwen proposal with Gemma approval",
  guarded: "Agreement plus review and veto",
};
const groups = ["authored", "prior", "fresh", "development"] as const;
const languages = ["both", "en", "de"] as const;
const measures = [];
for (const group of groups) {
  const pool = rows.filter((r) =>
    group === "authored" ? r.set !== "development" : r.set === group,
  );
  for (const language of languages) {
    for (const level of group === "development"
      ? ["mixed"]
      : ["B2-C2", "B2", "C1", "C2"]) {
      const subset = pool.filter(
        (r) =>
          (language === "both" || r.language === language) &&
          (level === "B2-C2" || r.level === level),
      );
      assert(subset.length > 0);
      for (const arm of arms) {
        const summary = measure(
          subset.map((r) => r.results[arm]),
          subset.map((r) => r.results.qwen),
        );
        assert.equal(
          summary.clean,
          summary.kept + summary.overedit + summary.withheldOnClean,
        );
        assert.equal(
          summary.flawed,
          summary.exact +
            summary.partial +
            summary.other +
            summary.miss +
            summary.withheldOnFlawed,
        );
        measures.push({
          group,
          language,
          level,
          method: label[arm],
          ...summary,
        });
      }
    }
  }
}

// All review candidates, including the valid controls, must align with the fixed
// distortion list. The human-readable output contains no learner wording.
interface ProbeRow {
  language: Language;
  level: string;
  category: string;
  safe: boolean;
  qwen: string;
  gemma: string;
  flags: string[];
}
const stress: ProbeRow[] = JSON.parse(probes);
assert.equal(hash(JSON.stringify(challenges)), config.challengesSha256);
assert.equal(stress.length, challenges.length);
for (const [i, target] of challenges.entries()) {
  const row = stress[i]!;
  const item = meaningPairs.find((r) => r.id === target.id)!;
  const flags = risk(item.language, item.text, target.proposal);
  for (const status of [row.qwen, row.gemma])
    assert(["accept", "reject", "unsure", "invalid"].includes(status));
  assert.deepEqual(row, { ...target, qwen: row.qwen, gemma: row.gemma, flags });
}
const sensitivity = [];
for (const language of languages) {
  for (const category of ["all", ...new Set(stress.map((r) => r.category))]) {
    const slice = stress.filter(
      (r) =>
        (language === "both" || r.language === language) &&
        (category === "all" || r.category === category),
    );
    if (!slice.length) continue;
    for (const method of reviewers)
      sensitivity.push({
        language,
        category,
        method,
        ...probeCounts(slice, method),
      });
  }
}

// Only short controlled labels and numeric metrics are exported to the tabular files.
function csv(entries: Record<string, string | number>[]) {
  const keys = Object.keys(entries[0]!);
  const lines = entries.map((row) => keys.map((k) => String(row[k])).join(","));
  return "\ufeff" + [keys.join(","), ...lines].join("\r\n") + "\r\n";
}
const result = {
  approved: false,
  notes: [
    "English and German authored pairs are separate from mixed-level development examples. Authored is the union of prior and fresh.",
    "Exact counts compare full corrections with a reference. Alternative wording can be legitimate. Changes on controls are review signals.",
    "Withheld includes uncertainty, disagreement and invalid responses. Miss is an explicit keep on a reference-edited input. No grades were assigned.",
    "Meaning probes are a separate review challenge with fluent deliberately altered proposals. Neither a lexical veto nor a model vote proves meaning preservation.",
  ],
  protocol: complete.protocol,
  requests: complete.requests,
  measures,
  sensitivity,
};
await writeFile(
  resolve(folder, "comparison.json"),
  JSON.stringify(result, null, 2) + "\n",
);
await writeFile(resolve(folder, "corrections.csv"), csv(measures));
await writeFile(resolve(folder, "meaning.csv"), csv(sensitivity));
console.log(
  JSON.stringify({
    groups: measures.length,
    reviewRows: sensitivity.length,
    approved: false,
  }),
);
