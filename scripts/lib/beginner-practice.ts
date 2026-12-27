import type {
  ConstructionUnit,
  CurriculumPack,
  PracticeTask,
} from "../../shared/learning-core/src/automaticity/curriculum";
import {
  auditClosedTask,
  auditGapCue,
} from "../../shared/learning-core/src/automaticity/curriculum-audit";
import { gapFill } from "../../shared/learning-core/src/text";
import { enA1 } from "../../shared/learning-core/content/beginner-practice/en-a1";
import { enA2 } from "../../shared/learning-core/content/beginner-practice/en-a2";
import { deA1 } from "../../shared/learning-core/content/beginner-practice/de-a1";
import { deA2 } from "../../shared/learning-core/content/beginner-practice/de-a2";
import { hash } from "./grammar-scope";

// Sentences are individually authored in context. No random cross-product of
// names, nouns or inflections can change a sentence's meaning or agreement.
type Stage = "retrieve" | "vary";
type Topic = {
  hint: string;
  retrieve: readonly string[];
  vary: readonly string[];
};
const banks: Record<"en" | "de", Record<"A1" | "A2", Record<string, Topic>>> = {
  en: { A1: enA1, A2: enA2 },
  de: { A1: deA1, A2: deA2 },
};
const version = "2026-12-27.1";

// [answer|error] supplies two choices on recall and one error to fix on
// variation. [answer=cue] asks for a form without showing either answer.
// Build the prompt and full key from a single source to prevent drift.
function exercise(
  unit: ConstructionUnit,
  stage: Stage,
  row: string,
  hint: string,
): PracticeTask {
  const match =
    /^([^\[\]]*)\[([^\[\]|=]+)([|=])([^\[\]|=]+)\]([^\[\]]*)$/u.exec(row);
  if (!match) throw Error("Invalid beginner exercise " + unit.id + ": " + row);
  const [, before = "", answer = "", separator, other = "", after = ""] = match;
  const solution = before + answer + after;
  if (
    !hint.trim() ||
    [answer, other].some((value) => !value.trim() || value.trim() !== value) ||
    answer === other ||
    !/^\p{Lu}.+[.?!]$/u.test(solution)
  )
    throw Error("Invalid beginner answer or cue " + unit.id + ": " + row);

  // A stable content ID keeps saved attempts independent of array order.
  // The two offered forms switch sides deterministically across sentences.
  const en = unit.language === "en";
  const fingerprint = hash(row).slice(0, 16);
  const id = `${unit.id}.${stage}.beginner-${fingerprint}.writing`;
  const repair = stage === "vary" && separator === "|";
  let prompt: string;
  if (repair) {
    // Name the written register when a regional or spoken variant is common.
    const direction = en
      ? "Correct the mistake. Write the full sentence"
      : "Korrigiere den Fehler. Schreibe den ganzen Satz in Standarddeutsch";
    prompt = direction + ": " + before + other + after;
  } else {
    const direction = en
      ? "Fill the gap. Write the full sentence"
      : "Ergänze die Lücke. Schreibe den ganzen Satz in Standarddeutsch";
    const options =
      Number.parseInt(fingerprint.slice(0, 2), 16) % 2
        ? [other, answer]
        : [answer, other];
    const cue = separator === "=" ? other : options.join(" / ");
    prompt = direction + ": " + before + "___" + after + " (" + cue + ")";
    if (gapFill(prompt, solution) !== answer)
      throw Error("Gap does not match " + id + ": " + row);
  }
  // Reuse only the existing closed writing contract. Never inherit a review,
  // a special evaluator, a mastery claim or an assessment from an older task.
  const task: PracticeTask = {
    id,
    version,
    constructionId: unit.id,
    familyId: unit.familyIds[0]!,
    itemFamily: unit.id + ".beginner." + stage + "." + fingerprint,
    contextId: unit.id + ".scene." + fingerprint,
    rubricVersion: "closed-nfc-case-v1",
    stage,
    modality: "writing",
    partition: "practice",
    transferCondition: "none",
    contentReview: "authored",
    prompt,
    answerPolicy: "closed",
    responseKind: repair ? "correction" : "cloze",
    acceptedAnswers: [solution],
    hints: [hint],
    solution,
    normalisation: {
      nfc: true,
      whitespace: true,
      terminalFullStop: true,
      preserveCase: true,
    },
    sourceId: "beginner-" + version + ":" + id,
  };
  const issues = [
    ...auditClosedTask(task),
    ...auditGapCue(task, unit.language),
  ];
  if (issues.length)
    throw Error(id + ": " + issues.map((i) => i.code).join(", ") + " " + row);
  return task;
}

// Append to the versioned catalog after older revisions, keeping every draft,
// cycle link and retirement record. Reapplying the same pass is a no-op.
export function addBeginnerPractice(source: CurriculumPack): CurriculumPack {
  const bank = banks[source.language];
  const unassigned = new Set(
    Object.values(bank).flatMap((topics) => Object.keys(topics)),
  );
  const units = source.units.map((unit) => {
    if (unit.level !== "A1" && unit.level !== "A2") return unit;
    const code = unit.id.split(".")[2]!;
    const topic = bank[unit.level][code];
    if (!topic || !unassigned.delete(code))
      throw Error("Missing beginner topic " + unit.id);
    const known = new Map(unit.tasks.map((t) => [t.id, t]));
    const tasks = [...unit.tasks];
    for (const stage of ["retrieve", "vary"] as const) {
      for (const row of topic[stage]) {
        const task = exercise(unit, stage, row, topic.hint);
        const old = known.get(task.id);
        if (!old) tasks.push(task);
        else if (JSON.stringify(old) !== JSON.stringify(task))
          throw Error("Changed beginner definition " + task.id);
      }
    }
    return { ...unit, tasks };
  });
  if (unassigned.size)
    throw Error("Unknown beginner topics " + [...unassigned].join(", "));
  return {
    ...source,
    units,
    version: source.version < version ? version : source.version,
  };
}
