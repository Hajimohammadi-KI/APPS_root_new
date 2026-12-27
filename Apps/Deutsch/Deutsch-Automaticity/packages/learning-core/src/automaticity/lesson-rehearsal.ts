// A rehearsal belongs to the current authored construction, not to an
// inferred error. This presentation module cannot change any assessment.
import type { CorrectionFeedback } from "../correction-feedback";
import type { PracticeTask } from "./curriculum";
import { englishRehearsals } from "./english-rehearsals";
import { germanRehearsals } from "./german-rehearsals";

// Pairs of asterisks delimit the parts to emphasise in an independent
// example. No answer key, learner text or HTML is stored in this catalogue.
export interface RehearsalCard {
  readonly example: `${string}*${string}*${string}`;
  readonly fa: string;
  readonly en: string;
  readonly de: string;
}

// An older review may have the same unit number. Constrain the identity
// to the practice pack and the authorship/version in use for each format.
function currentExercise(task: PracticeTask, language: "en" | "de") {
  const { version, constructionId: unit, sourceId: origin, stage, id } = task;
  if (
    !unit?.startsWith(language + ".c.") ||
    !id.startsWith(unit + ".") ||
    !origin
  )
    return false;
  const basic = unit + ".transfer.0.writing";
  const supplement = unit + ".transfer.supplement.writing";
  const representative = unit + ".representative.produce.writing";
  // The C2 transfer pack replaced its earlier clarity prompts. Those
  // identities still occur in saved histories and must keep their context.
  const number = Number(unit.slice("en.c.".length));
  const c2 =
    (number >= 71 && number <= 84) ||
    (language === "de" && number >= 135 && number <= 144);
  switch (version) {
    case "2026-09-05.2":
      return (
        stage === "produce" &&
        id === unit + ".produce.0.writing" &&
        origin.startsWith(language + ":authored:")
      );
    case "2026-09-05.3":
      return (
        // The original spelling transfer was replaced by a clearer prompt.
        !(unit === "de.c.156" && stage === "transfer") &&
        id === unit + "." + stage + ".supplement.writing" &&
        origin === language + ":original-supplement:" + unit
      );
    case "2026-09-05.5":
      return (
        stage === "transfer" &&
        id === unit + ".representative.transfer.writing" &&
        ((unit === "en.c.053" && origin === "representative:en.voice") ||
          (unit === "de.c.044" && origin === "representative:de.voice") ||
          (unit === "de.c.127" && origin === "representative:de.valency"))
      );
    case "2026-11-04.2":
      return (
        id === unit + ".cycle-202611042." + stage + ".writing" &&
        origin === "authored-learning-cycle-" + version + ":" + unit
      );
    case "2026-11-06.4": {
      const prior = unit === "de.c.156" ? supplement : basic;
      return (
        stage === "transfer" &&
        !c2 &&
        id === prior + ".clarity-202611064" &&
        origin === "authored-prompt-clarity-" + version + ":" + prior
      );
    }
    case "2026-11-12.4": {
      const prior = basic + ".clarity-202611064";
      return (
        stage === "transfer" &&
        c2 &&
        id === prior + ".c2-transfer-20261112" &&
        origin === "authored-c2-transfer-" + version + ":" + prior
      );
    }
    case "2026-12-23.1":
      return (
        stage === "produce" &&
        id === unit + ".representative.produce.scene-20261223.writing" &&
        origin === "authored-production-" + version + ":" + representative
      );
    default:
      return false;
  }
}

// Leave explicit teacher feedback, edits, questions about meaning, closed
// answers and non-practice items on their established paths. No student
// content is used to choose the question or appended to the example.
export function lessonRehearsal(
  task: PracticeTask,
  report: CorrectionFeedback,
) {
  if (
    !report.selfReview ||
    report.verdict !== "not_assessed" ||
    report.source !== "unavailable" ||
    report.correction ||
    report.points.length ||
    report.draftHint ||
    report.spellingChoice ||
    report.meaningIssues?.length ||
    report.meaningQuestion ||
    report.usageNote ||
    report.requestAlternative ||
    !report.response.trim() ||
    task.partition !== "practice" ||
    task.contentReview !== "authored" ||
    task.answerPolicy !== "open" ||
    task.modality !== "writing" ||
    task.responseKind !== "free_output" ||
    (task.stage !== "produce" && task.stage !== "transfer") ||
    !currentExercise(task, report.language)
  )
    return;
  const cards: Readonly<Record<string, RehearsalCard>> =
    report.language === "en" ? englishRehearsals : germanRehearsals;
  const card = cards[task.constructionId];
  if (!card) return;
  return { question: card[report.supportLanguage], example: card.example };
}
