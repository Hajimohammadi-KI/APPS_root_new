import type { IntegratedDetailCheck } from "./integrated-detail-checks";

export interface GroundedDetailCheck extends IntegratedDetailCheck {
  readonly evidence: string;
}
export interface LevelReceptiveMaterial {
  readonly reading: string;
  readonly listening: string;
  readonly checks: {
    readonly reading: readonly GroundedDetailCheck[];
    readonly listening: readonly GroundedDetailCheck[];
  };
}

/** نقلِ شاهد بخشی از متن تألیفی است؛ سؤال‌ها آزمون کالیبرهٔ CEFR نیستند. */
export function groundedQuestion(
  question: string,
  options: readonly [string, string, string],
  correct: 0 | 1 | 2,
  evidence: string,
  explanation: string,
): GroundedDetailCheck {
  return {
    question,
    options: options.map((label, index) => ({ id: String(index), label })),
    correctId: String(correct),
    evidence,
    explanation,
  };
}
