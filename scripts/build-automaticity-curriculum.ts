import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  activePracticeTasks,
  validateCurriculum,
  type CurriculumPack,
} from "../shared/learning-core/src/automaticity/curriculum";
import type { HumanReviewManifest } from "../shared/learning-core/src/automaticity/human-review";
import { reviseVariationTasks } from "./lib/variation-revisions";
import { reviseMasteryContent } from "./lib/mastery-content-revisions";
import {
  applyLearnerDecisions,
  type LearnerDecisionFile,
} from "./lib/learner-decisions";
import { applyControlledErrorRevisions } from "./lib/controlled-error-revisions";
import { applyLearningCycles } from "./lib/learning-cycle-revisions";
import { revisePromptClarity } from "./lib/prompt-clarity-revisions";
import { reviseSingleGapTasks } from "./lib/single-gap-revisions";
import { reviseC2Transfers } from "./lib/c2-transfer-revisions";
import { reviseAcceptedAlternatives } from "./lib/accepted-alternative-revisions";
import { reviseReportedAlternatives } from "./lib/accepted-alternative-expansion";
import { reviseProductionScenes } from "./lib/production-revisions";
import { reviseSpokenSamples } from "./lib/spoken-sample-revisions";
// Revise complete pairs after the older written and spoken samples are in place.
import { reviseA1Practice } from "./lib/a1-practice-revisions";
// Higher levels retain distinct task versions, independent of the A1 pass.
import { reviseAdvancedPractice } from "./lib/advanced-practice-revisions";
// Add new daily exercises only after the historical replacements are resolved.
import { addBeginnerPractice } from "./lib/beginner-practice";
// B1–C2 is a separate append so existing A1–A2 task identities are stable.
import { addUpperPractice } from "./lib/upper-practice";
// Supply a separate illustration where older help would reveal the answer.
import { addDailyExamples } from "./lib/daily-practice";
import { validateGeneratedPractice } from "./lib/grammar-scope";
import { readProtectedMaterial } from "./lib/grammar-scope-files";

const root = resolve(import.meta.dir, "..");
const checkOnly = Bun.argv.includes("--check");
const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");
const outputs: { path: string; contents: string }[] = [];
const packs: CurriculumPack[] = [];
for (const [language, app] of [
  ["en", "Apps/English/English-Automaticity"],
  ["de", "Apps/Deutsch/Deutsch-Automaticity"],
] as const) {
  const source = JSON.parse(
    await readFile(
      resolve(root, `shared/learning-core/content/curriculum-${language}.json`),
      "utf8",
    ),
  ) as CurriculumPack;
  const manifest = JSON.parse(
    await readFile(
      resolve(
        root,
        `shared/learning-core/content/review-approvals-${language}.json`,
      ),
      "utf8",
    ),
  ) as HumanReviewManifest;
  const issues = validateCurriculum(source);
  if (issues.length || source.language !== language)
    throw new Error(`Invalid ${language} source: ${issues.join("; ")}`);
  if (
    manifest.schemaVersion !== 1 ||
    manifest.language !== language ||
    manifest.contentVersion !== source.version ||
    manifest.mappingVersion !== source.mappingVersion ||
    manifest.curriculumSha256 !== sha256(JSON.stringify(source) + "\n") ||
    !Array.isArray(manifest.scopes)
  )
    throw new Error(`Stale ${language} review manifest`);
  const decisions = JSON.parse(
    await readFile(
      resolve(
        root,
        `shared/learning-core/content/learner-decisions-${language}.json`,
      ),
      "utf8",
    ),
  ) as LearnerDecisionFile;
  const applied = applyLearnerDecisions(
    reviseMasteryContent(reviseVariationTasks(source)),
    decisions,
  );
  for (const row of applied.skipped)
    console.log(
      `${language}: decision #${row.issue} not applied: ${row.reason}`,
    );
  // Apply the new open scenes after the existing versioned corrections.
  const scenes = reviseProductionScenes(
    reviseReportedAlternatives(
      reviseAcceptedAlternatives(
        reviseC2Transfers(
          reviseSingleGapTasks(
            revisePromptClarity(
              applyLearningCycles(applyControlledErrorRevisions(applied.pack)),
            ),
          ),
        ),
      ),
    ),
  );
  // Validate all replacement definitions before either app receives a new catalog.
  const withBeginners = addBeginnerPractice(
    reviseAdvancedPractice(reviseA1Practice(reviseSpokenSamples(scenes))),
  );
  // Validate both additions against the same historical review boundaries.
  const pack = addDailyExamples(addUpperPractice(withBeginners));
  const revisedIssues = validateCurriculum(pack);
  if (revisedIssues.length) throw new Error(revisedIssues.join("\n"));
  const active = pack.units.flatMap(activePracticeTasks);
  for (const scope of manifest.scopes) {
    const task = active.find((task) => task.id === scope.taskId);
    if (
      !task ||
      task.contentReview !== "human_reviewed" ||
      task.version !== scope.taskVersion ||
      task.rubricVersion !== scope.rubricVersion ||
      sha256(JSON.stringify(task)) !== scope.definitionSha256
    )
      throw new Error(`Changed human review scope: ${scope.taskId}`);
  }
  packs.push(pack);
  const contents = JSON.stringify(pack) + "\n";
  const updatedManifest = {
    ...manifest,
    contentVersion: pack.version,
    curriculumSha256: sha256(contents),
  };
  outputs.push(
    {
      path: resolve(
        root,
        `${app}/apps/web/public/learning-core/curriculum-${language}.json`,
      ),
      contents,
    },
    {
      path: resolve(
        root,
        `${app}/apps/web/public/learning-core/review-approvals-${language}.json`,
      ),
      contents: JSON.stringify(updatedManifest, null, 2) + "\n",
    },
  );
  console.log(
    `${language}: ${pack.units.length} constructions; ${active.filter((task) => task.id.includes(".vary.pattern-20261002.")).length} variation replacements; historical tasks preserved`,
  );
}
// Validate both languages and every pinned review before writing any output.
// Additional evaluation fixtures must never replace the project registry.
const protectedItems = await readProtectedMaterial(root);
for (const argument of Bun.argv.slice(2)) {
  if (!argument.startsWith("--protected-material=")) continue;
  const file = argument.slice("--protected-material=".length);
  protectedItems.push(...(await readProtectedMaterial(root, file)));
}
validateGeneratedPractice(packs, protectedItems);
for (const output of outputs) {
  if (checkOnly) {
    if ((await readFile(output.path, "utf8")) !== output.contents)
      throw new Error(`Stale curriculum: ${output.path}`);
  } else await writeFile(output.path, output.contents);
}
