import { grammarUnits, type GrammarUnit } from "@grammar/content";

function requireDefaultGrammar() {
  const grammar =
    grammarUnits.find(
      (unit) => unit.title.toLocaleLowerCase("en") === "present perfect",
    ) ?? grammarUnits.at(0);
  if (!grammar) throw new Error("The grammar catalog is empty.");
  return grammar;
}

export const defaultGrammar = requireDefaultGrammar();

const presentPerfectModel =
  "I have worked on an important project this week. I have already solved two difficult problems. My supervisor has given me useful feedback. I have never felt so prepared to explain my work.";

const presentPerfectExercises = [
  {
    prompt: "Transform: I started this project in May and I still work on it.",
    expected: "I have worked on this project since May",
  },
  {
    prompt: "Complete: She ___ already ___ the report. (write)",
    expected: "She has already written the report",
  },
  {
    prompt: "Transform: This is my first experience with shadowing.",
    expected: "I have never tried shadowing before",
  },
] as const;

// The step picker and the writing cards only need the selected lesson title.
function isPresentPerfect(grammar: Pick<GrammarUnit, "title">) {
  return grammar.title.toLocaleLowerCase("en") === "present perfect";
}

// Describe the two existing writing thresholds without changing assessment.
// Present perfect has an additional six-sentence, four-use practice check.
export function writingGoal(topic: string) {
  const perfect = isPresentPerfect({ title: topic });
  const sentences = perfect ? 6 : 4;
  const uses = perfect ? 4 : 1;
  const pattern = perfect
    ? `Use the present perfect at least ${uses} times.`
    : "Use the lesson pattern at least once.";
  return {
    sentences,
    uses,
    // Both writing prompts pass four as the base minimum to assessLessonOutput,
    // which also checks for 16 words. Keep that separate from the form count.
    lengthHint: `Write at least ${sentences} complete sentences and 16 words in total.`,
    summary: `4 min · ${sentences} sentences · ${uses} ${uses === 1 ? "use" : "uses"} of the pattern`,
    instruction: `Write at least ${sentences} connected sentences. ${pattern}`,
  };
}

// A short answer can be grammatically sound. Only describe the remaining
// practice goal, and distinguish detected uses from the learner's actual uses.
export function writingReminder(
  topic: string,
  result: {
    sentenceCount: number;
    targetUses: number;
    targetHit: boolean;
    verified: boolean;
  },
) {
  if (!result.verified || result.targetHit) return "";
  const { sentences, uses } = writingGoal(topic);
  const missing = sentences - result.sentenceCount;
  if (missing > 0) {
    return `Add ${missing} more ${missing === 1 ? "sentence" : "sentences"} to reach ${sentences}.`;
  }
  if (result.targetUses < uses && uses > 1) {
    return `The check picked up ${result.targetUses} of ${uses} present perfect forms. It can miss valid forms. Look for have or has followed by a past participle.`;
  }
  return "";
}

export function lessonKey(grammar: GrammarUnit) {
  if (isPresentPerfect(grammar)) return "automaticity:present-perfect";
  return `automaticity:${grammar.title
    .toLocaleLowerCase("en")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;
}

export function lessonExercises(
  grammar: GrammarUnit,
): readonly { readonly prompt: string; readonly expected: string }[] {
  if (isPresentPerfect(grammar)) return presentPerfectExercises;
  return grammar.exercises.slice(0, 3).map(([prompt, expected]) => ({
    prompt,
    expected,
  }));
}

export function lessonModel(grammar: GrammarUnit) {
  if (isPresentPerfect(grammar)) return presentPerfectModel;
  return grammar.testAnswer.trim() || grammar.examples.join(" ");
}

export const shadowingStages = [
  "Listen without reading",
  "Listen while following the text",
  "Shadow one sentence at a time",
  "Shadow the complete passage",
  "Retell it freely without the text",
] as const;

export function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 0.88;
  window.speechSynthesis.speak(utterance);
}
