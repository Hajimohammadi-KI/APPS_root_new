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
import { hash } from "./grammar-scope";
// Extra examples are display content. They do not enter any answer list.
import { dailyExamples } from "../../shared/learning-core/content/daily-examples";

// Only closed writing exercises use this format. Each content pass owns its
// namespace and version so adding levels never changes a saved beginner ID.
type Stage = "retrieve" | "vary";
type Topic = {
  hint: string;
  retrieve: readonly string[];
  vary: readonly string[];
};
export type PracticeBank<Level extends string> = Record<
  "en" | "de",
  Record<Level, Record<string, Topic>>
>;
type Edition = { name: "beginner" | "upper"; version: string };

// [answer|error] supplies two choices on recall and one error to fix on
// variation. [answer=cue] asks for a form without showing either answer.
// Build the prompt and full key from a single source to prevent drift.
function exercise(
  unit: ConstructionUnit,
  stage: Stage,
  row: string,
  hint: string,
  { name, version }: Edition,
): PracticeTask {
  const match =
    /^([^\[\]]*)\[([^\[\]|=]+)([|=])([^\[\]|=]+)\]([^\[\]]*)$/u.exec(row);
  if (!match) throw Error("Invalid daily exercise " + unit.id + ": " + row);
  const [, before = "", answer = "", separator, other = "", after = ""] = match;
  const solution = before + answer + after;
  if (
    !hint.trim() ||
    [answer, other].some((value) => !value.trim() || value.trim() !== value) ||
    answer === other ||
    !/^\p{Lu}.+[.?!]$/u.test(solution)
  )
    throw Error("Invalid daily answer or cue " + unit.id + ": " + row);

  // A stable content ID keeps saved attempts independent of array order.
  // The two offered forms switch sides deterministically across sentences.
  const en = unit.language === "en";
  const fingerprint = hash(row).slice(0, 16);
  const id = `${unit.id}.${stage}.${name}-${fingerprint}.writing`;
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
    itemFamily: unit.id + "." + name + "." + stage + "." + fingerprint,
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
    sourceId: name + "-" + version + ":" + id,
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
export function appendDailyPractice(
  source: CurriculumPack,
  bank: Record<string, Record<string, Topic>>,
  edition: Edition,
): CurriculumPack {
  const { name, version } = edition;
  const unassigned = new Set(
    Object.values(bank).flatMap((topics) => Object.keys(topics)),
  );
  const units = source.units.map((unit) => {
    // Keep out-of-scope units byte-for-byte, including drafts and retired tasks.
    const level = bank[unit.level];
    if (!level) return unit;
    const code = unit.id.split(".")[2]!;
    const topic = level[code];
    if (!topic || !unassigned.delete(code))
      throw Error("Missing " + name + " topic " + unit.id);
    const known = new Map(unit.tasks.map((t) => [t.id, t]));
    const tasks = [...unit.tasks];
    for (const stage of ["retrieve", "vary"] as const) {
      for (const row of topic[stage]) {
        const task = exercise(unit, stage, row, topic.hint, edition);
        const old = known.get(task.id);
        if (!old) {
          // Catch a duplicate in the same pass before it can enter the pack.
          known.set(task.id, task);
          tasks.push(task);
        } else if (JSON.stringify(old) !== JSON.stringify(task))
          throw Error("Changed " + name + " definition " + task.id);
      }
    }
    return { ...unit, tasks };
  });
  if (unassigned.size)
    throw Error("Unknown " + name + " topics " + [...unassigned].join(", "));
  return {
    ...source,
    units,
    version: source.version < version ? version : source.version,
  };
}

// Keep older examples in their original order. In some topics every example
// is already an answer, so the existing help picker suppresses them all.
// Append one independent example for those topics, including legacy repairs.
export function addDailyExamples(source: CurriculumPack): CurriculumPack {
  const units = source.units.map((unit) => {
    const example = dailyExamples[unit.id];
    if (!example || unit.examples.includes(example)) return unit;
    return { ...unit, examples: [...unit.examples, example] };
  });
  return { ...source, units };
}
