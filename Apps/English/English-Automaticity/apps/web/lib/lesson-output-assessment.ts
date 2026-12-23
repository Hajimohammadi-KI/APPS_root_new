import type { GrammarUnit } from "@grammar/content";
import type { Settings } from "@/features/store/app-store";
import { evaluateResponse } from "@/lib/assessment";
import {
  analyzePresentPerfect,
  type AutomaticityAnalysis,
} from "@/lib/automaticity-analysis";

export interface LessonOutputAssessment extends AutomaticityAnalysis {
  verified: boolean;
  masteryEligible: boolean;
  corrected: string;
}

/** Local pattern practice cannot replace a valid language assessment. */
export async function assessLessonOutput(
  text: string,
  grammar: Pick<GrammarUnit, "title" | "rule" | "examples">,
  minimumSentences: number,
  settings: Settings,
): Promise<LessonOutputAssessment> {
  const evaluation = await evaluateResponse(
    text,
    {
      grammar,
      minWords: minimumSentences * 4,
      minSentences: minimumSentences,
      requiredTargetUses: 1,
      taskPrompt: `Use ${grammar.title} in original sentences connected to your life.`,
    },
    settings,
  );
  const local =
    grammar.title.toLocaleLowerCase("en") === "present perfect"
      ? analyzePresentPerfect(text)
      : null;
  const issues: AutomaticityAnalysis["issues"] = [
    // The local analyzer also runs the agreement rule. Do not reintroduce
    // an edit already merged or withheld by the joint assessment.
    ...(local?.issues.filter((issue) => issue.code !== "auxiliary_agreement") ??
      []),
    ...evaluation.matches.map((match) => ({
      code:
        match.rule?.id === "EN_SUBJECT_AGREEMENT"
          ? ("auxiliary_agreement" as const)
          : ("language_error" as const),
      message: match.message,
      original: evaluation.original.slice(
        match.offset,
        match.offset + match.length,
      ),
      // An unknown replacement is not an instruction to learn the draft.
      corrected: match.replacements[0]?.value ?? "",
    })),
  ];
  if (
    evaluation.targetUses < evaluation.required &&
    !issues.some((issue) => issue.code === "missing_target")
  ) {
    issues.push({
      code: "missing_target",
      message: `Use the lesson pattern from ${grammar.title} at least once.`,
      original: text,
      corrected: grammar.examples[0] ?? "",
    });
  }
  if (!evaluation.complete) {
    issues.push({
      code: "unfinished_sentence",
      message: `Write at least ${minimumSentences} complete sentences.`,
      original: text,
      corrected: grammar.examples.join(" "),
    });
  }
  // A length reminder or a target example is a prompt, never evidence of
  // how to rewrite a disputed draft. This includes Present Perfect prompts.
  if (evaluation.unresolved) {
    for (const issue of issues) {
      if (
        issue.code === "missing_target" ||
        issue.code === "unfinished_sentence"
      )
        issue.corrected = "";
    }
  }
  const targetHit = evaluation.pass && (local?.targetHit ?? true);
  return {
    sentenceCount: evaluation.sentences,
    wordCount: evaluation.words,
    targetUses: local?.targetUses ?? evaluation.targetUses,
    // The existing attempt schema requires a number. Unverified attempts
    // are excluded from mastery and the UI displays "Unassessed".
    score: Math.min(evaluation.accuracyScore ?? 0, local?.score ?? 100),
    targetHit,
    issues,
    verified: evaluation.online && !evaluation.unresolved,
    masteryEligible: evaluation.masteryEligible && targetHit,
    // Partial edits remain in the individual hints, never in answer history.
    corrected:
      evaluation.unresolved && issues.length ? "" : evaluation.corrected,
  };
}
