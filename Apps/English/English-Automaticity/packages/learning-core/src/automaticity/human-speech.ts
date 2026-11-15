import lessons from "./human-speech-data.json";
import type { ReceptiveQuestion } from "./receptive-practice";

export interface HumanSpeechLesson {
  readonly id: string;
  readonly language: "en" | "de";
  readonly level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  readonly title: string;
  readonly titleFa: string;
  readonly transcript: string;
  readonly kind?: "dialogue";
  readonly sourceRevision: string;
  readonly questionRevision?: string;
  readonly sourceId: string;
  readonly license: "CC-BY-4.0" | "Public-Domain";
  readonly clips: readonly {
    readonly path: string;
    readonly sourceFile: string;
    readonly sha256: string;
    readonly originalSha256: string;
    readonly bytes: number;
    readonly durationSeconds: number;
  }[];
  readonly checks: readonly {
    readonly prompt: string;
    readonly promptFa: string;
    readonly options: readonly {
      readonly id: string;
      readonly label: string;
    }[];
    readonly correctId: string;
    readonly evidence: string;
    readonly hintFa: string;
  }[];
}

export const HUMAN_SPEECH_LESSONS = lessons as readonly HumanSpeechLesson[];

export function humanSpeechQuestions(
  lesson: HumanSpeechLesson,
): ReceptiveQuestion[] {
  return lesson.checks.map((check, index) => ({
    language: lesson.language,
    id: `${lesson.id}:check:${index + 1}`,
    revision: `${lesson.kind === "dialogue" ? "wikimedia" : "fleurs"}-${lesson.sourceRevision}:${lesson.questionRevision ?? "authored-20261113-1"}`,
    title: `${lesson.level} · ${lesson.title}`,
    destination: `${lesson.language === "en" ? "/integrated-skills" : "/fertigkeiten"}?level=${lesson.level}&human=${encodeURIComponent(lesson.id)}`,
    prompt: check.prompt,
    options: check.options,
    correctId: check.correctId,
  }));
}
