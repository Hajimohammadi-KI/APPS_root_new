import { afterAll, beforeAll, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import {
  PACK_PATHS,
  SCOPE_INPUTS,
  SCOPE_OUTPUT,
} from "./lib/grammar-scope-files";
import {
  auditInstalledCoverage,
  missingGrammarScopeFiles,
} from "./lib/installed-coverage";

const root = resolve(import.meta.dir, "..");
let temp: string;
let coverage: { cells: Record<string, unknown>[] };
beforeAll(async () => {
  temp = await mkdtemp(join(tmpdir(), "installed-coverage-"));
  coverage = JSON.parse(
    await readFile(resolve(root, "docs/automaticity-coverage.json"), "utf8"),
  );
});
afterAll(async () => {
  if (temp) await rm(temp, { recursive: true, force: true });
});
function run(...args: string[]) {
  const result = Bun.spawnSync(
    [process.execPath, "scripts/check-automaticity-coverage.ts", ...args],
    { cwd: root },
  );
  return {
    exitCode: result.exitCode,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
  };
}
// A fresh Windows checkout must have the same bytes as the reviewed catalog.
// Parsing JSON first would hide a converted final newline and invalidate its hash.
for (const pack of PACK_PATHS) {
  test(`installed catalog bytes match the review manifest for ${pack}`, async () => {
    const bytes = await readFile(resolve(root, pack));
    const manifest = await readFile(
      resolve(root, pack.replace("/curriculum-", "/review-approvals-")),
      "utf8",
    );
    const expected: { curriculumSha256: string } = JSON.parse(manifest);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(
      expected.curriculumSha256,
    );
    expect(manifest).not.toContain("\r");
  });
}
test("installed-only verifies real active coverage without inventing human approval", () => {
  const result = run("--installed-only");
  expect(result.exitCode).toBe(0);
  const report = JSON.parse(result.stdout);
  expect(report.structuralCoverage).toBe("verified");
  expect(report.missingGrammarScopeFiles).toEqual([]);
  expect(report.expandedGrammarScope.requiredCells).toBe(coverage.cells.length);
  expect(report.cells).toBe(coverage.cells.length);
  expect(report.reviewedCells).toBe(0);
  expect(report.evaluatorApprovedCells).toBe(0);
  expect(report.fullCurriculumRelease).toBe("not_qualified");
});
test("expanded scope matches all active tasks but cannot substitute for real approvals", () => {
  const full = run();
  expect(full.exitCode).toBe(0);
  const report = JSON.parse(full.stdout);
  expect(report.coverageScope).toBe("expanded_grammar_scope");
  expect(report.missingGrammarScopeFiles).toEqual([]);
  expect(report.expandedGrammarScope.requiredCells).toBe(coverage.cells.length);
  expect(report.expandedGrammarScope.missingTaskCells).toBe(0);
  expect(report.expandedGrammarScope.qualifiedReleaseCells).toBe(0);
  expect(report.totalUnqualifiedRequiredCells).toBe(coverage.cells.length);
});
// Each mode scans both full catalogs in its own process. Test the outcomes
// independently so a failure names the precise command that caused it.
for (const args of [["--release"], ["--installed-only", "--release"]]) {
  test(`coverage ${args.join(" ")} still requires real approvals`, () => {
    const result = run(...args);
    expect(result.exitCode).toBe(2);
    expect(JSON.parse(result.stdout).fullCurriculumRelease).toBe(
      "not_qualified",
    );
  });
}
test("no scope is invented for partial checkouts", async () => {
  const fixture = join(temp, "partial");
  for (const file of [
    ...PACK_PATHS,
    "docs/automaticity-coverage.json",
    "docs/automaticity-release-reviews.json",
  ]) {
    await mkdir(dirname(join(fixture, file)), { recursive: true });
    await copyFile(join(root, file), join(fixture, file));
  }
  for (const options of [
    { installedOnly: true },
    {},
    { release: true },
    { installedOnly: true, release: true },
  ]) {
    const { exitCode, report } = await auditInstalledCoverage(fixture, options);
    expect(exitCode).toBe(options.installedOnly && !options.release ? 0 : 2);
    expect(report.missingGrammarScopeFiles).toEqual([
      ...SCOPE_INPUTS,
      SCOPE_OUTPUT,
    ]);
    expect(report.expandedGrammarScope).toBe("unavailable");
    expect(report.fullCurriculumRelease).toBe("not_qualified");
    expect(report.missingExpandedScopeCells).toBeNull();
    expect(report.totalUnqualifiedRequiredCells).toBeNull();
  }
});
const coverageDefects = {
  version: /Stale coverage version/u,
  tasks: /Missing or stale tasks/u,
  orphan: /orphan cells/u,
  duplicate: /Missing\/duplicate coverage cell|Duplicate/u,
  review: /claims review absent/u,
};
for (const [kind, message] of Object.entries(coverageDefects)) {
  async function corruptedCopy(mode: "cli" | "library") {
    const changed = structuredClone(coverage);
    if (kind === "version") changed.cells[0]!.contentVersion = "stale";
    if (kind === "tasks") changed.cells[0]!.taskIds = [];
    if (kind === "orphan")
      changed.cells.push({
        ...changed.cells[0],
        constructionId: "en.c.missing",
      });
    if (kind === "duplicate")
      changed.cells.push(structuredClone(changed.cells[0]!));
    if (kind === "review") changed.cells[0]!.humanReview = "complete";
    const path = join(temp, `${mode}-${kind}.json`);
    await writeFile(path, JSON.stringify(changed));
    return path;
  }
  test(`installed CLI rejects ${kind} coverage corruption`, async () => {
    const path = await corruptedCopy("cli");
    const result = run("--installed-only", `--coverage=${path}`);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).not.toContain("ENOENT");
    expect(result.stderr).toMatch(message);
  });
  test(`installed library rejects ${kind} coverage corruption`, async () => {
    const path = await corruptedCopy("library");
    await expect(
      auditInstalledCoverage(root, { installedOnly: true, coveragePath: path }),
    ).rejects.toThrow(message);
  });
}
test("partial or complete corrupt scope sources are errors even in installed-only mode", async () => {
  const fixture = join(temp, "scope-fixture");
  expect(await missingGrammarScopeFiles(fixture)).toEqual([
    ...SCOPE_INPUTS,
    SCOPE_OUTPUT,
  ]);
  const reference = join(fixture, "docs/grammar-scope/references.json");
  await mkdir(dirname(reference), { recursive: true });
  await writeFile(reference, "{");
  await expect(
    auditInstalledCoverage(fixture, { installedOnly: true }),
  ).rejects.toThrow(/JSON|Parse/u);
  for (const path of [...SCOPE_INPUTS, SCOPE_OUTPUT]) {
    const file = join(fixture, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, "{}");
  }
  await writeFile(
    reference,
    JSON.stringify({ reviewer: { kind: "human", humanReview: true } }),
  );
  expect(await missingGrammarScopeFiles(fixture)).toEqual([]);
  await expect(
    auditInstalledCoverage(fixture, { installedOnly: true }),
  ).rejects.toThrow("Unsubstantiated reference review claim");
});
test("direct installed audit reports its limited scope and never enables full release", async () => {
  const result = await auditInstalledCoverage(root, { installedOnly: true });
  expect(result.report.coverageScope).toBe("installed_active_tasks");
  expect(result.report.missingExpandedScopeCells).toBe(0);
  expect(result.report.totalUnqualifiedRequiredCells).toBe(
    coverage.cells.length,
  );
  expect(result.report.fullCurriculumRelease).toBe("not_qualified");
  expect(result.report.reviewedCells).toBe(0);
  expect(result.report.evaluatorApprovedCells).toBe(0);
});
for (const [name, bytes] of [
  ["coverage", "{"],
  [
    "reviews",
    JSON.stringify({ schemaVersion: 1, reviews: [{ id: "forged" }] }),
  ],
] as const) {
  test(`invalid ${name} input never falls back to unavailable`, async () => {
    const file = join(temp, `invalid-${name}.json`);
    await writeFile(file, bytes);
    const result = run("--installed-only", `--${name}=${file}`);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).not.toContain("ENOENT");
    expect(result.stdout).not.toContain('"structuralCoverage": "verified"');
  });
}
