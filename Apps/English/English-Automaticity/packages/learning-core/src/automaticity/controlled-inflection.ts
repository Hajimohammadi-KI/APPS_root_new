import { normalizeText } from "../text";
import type { ClosedAnswerTask } from "./closed-answer";

// Limit definite feedback to a stated paradigm. A different tense, an extra
// word, or an unexpected synonym stays outside this local exercise check.
const present = [
  { cue: /\bwith am, is or are\b/u, forms: ["am", "is", "are"] },
  { cue: /\bin the present simple:.*\(go\)$/u, forms: ["go", "goes"] },
  { cue: /\bin the present simple:.*\(work\)$/u, forms: ["work", "works"] },
  { cue: /\bin the present simple:.*\(drink\)$/u, forms: ["drink", "drinks"] },
];
const praesens = [
  {
    cue: /\bForm von sein\b|\(sein\)$/u,
    forms: ["bin", "bist", "ist", "sind", "seid", "sein"],
  },
  {
    cue: /\bPräsensform von haben\b|\bhaben im Präsens\b|\(haben\)$/u,
    forms: ["habe", "hast", "hat", "haben", "habt"],
  },
  { cue: /\(lernen\)$/u, forms: ["lerne", "lernst", "lernt", "lernen"] },
  {
    cue: /\(fahren\)$/u,
    forms: ["fahre", "fahrst", "fährst", "fahrt", "fährt", "fahren"],
  },
  { cue: /\(lesen\)$/u, forms: ["lese", "lest", "liest", "lesen"] },
  { cue: /\(machen\)$/u, forms: ["mache", "machst", "macht", "machen"] },
  { cue: /\(trinken\)$/u, forms: ["trinke", "trinkst", "trinkt", "trinken"] },
];
// The cue names the noun, including the wrong regularised forms beginners try.
const plurals = [
  { cue: /\(child\)$/u, forms: ["children", "child", "childs", "childrens"] },
  { cue: /\(box\)$/u, forms: ["boxes", "box", "boxs"] },
  { cue: /\(woman\)$/u, forms: ["women", "woman", "womans", "womens"] },
];

// These are diagnostic pairs, never additional answers. Even a known
// misspelling needs a matching cue AND a fully reconstructed stored answer.
type FormCheck = readonly [
  cue: RegExp,
  target: string,
  mistakes: string[],
  hint: string,
];
const writtenForms: Record<"en" | "de", readonly FormCheck[]> = {
  en: [
    [
      /past simple .*\(visit\)$/u,
      "visited",
      ["visitted", "viseted"],
      "Visit takes -ed without doubling the final consonant.",
    ],
    [
      /past simple .*\(send\)$/u,
      "sent",
      ["sended", "sented"],
      "Check the irregular past tense of send.",
    ],
    [
      /past simple .*\(take\)$/u,
      "took",
      ["taked", "tooken"],
      "Check the irregular past tense of take.",
    ],
    [
      /present perfect .*\(see\)$/u,
      "have seen",
      ["have saw", "have see"],
      "Use the past participle of see after have.",
    ],
    [
      /past perfect .*\(start\)$/u,
      "had started",
      ["had start", "had starting"],
      "Use a past participle after had in the past perfect.",
    ],
    [
      /past perfect .*\(leave\)$/u,
      "had left",
      ["had leave", "had leaved"],
      "Leave has an irregular past participle.",
    ],
    // Only the unchanged verb is diagnosed. Other nominalisations may be intentional.
    [
      /noun form .*\(analyse\)$/u,
      "analysis",
      ["analyse", "analyze"],
      "Use the noun for the process of analysing these data.",
    ],
    [
      /noun form .*\(introduce\)$/u,
      "introduction",
      ["introduce"],
      "The gap needs the noun derived from introduce.",
    ],
  ],
  de: [
    [
      /\(essen\)$/u,
      "gegessen",
      ["geesst", "gegesst", "geessen"],
      "Prüfe das unregelmäßige Partizip II von essen.",
    ],
    [
      /\(sehen\)$/u,
      "gesehen",
      ["geseht", "gesieht", "gesahen"],
      "Im Plusquamperfekt steht hier das Partizip II von sehen.",
    ],
    [
      /\(bezahlen\)$/u,
      "bezahlt",
      ["gebezahlt", "begezahlt", "bezahlen"],
      "Bei bezahlen bildet man das Partizip II ohne zusätzliches ge-.",
    ],
    [
      /Konjunktiv I .*\(sein\)$/u,
      "sei",
      ["seien", "seist", "seiet"],
      "Prüfe im Konjunktiv I die Person und den Numerus des Subjekts.",
    ],
    [
      /\(sein, Konjunktiv II\)$/u,
      "wäre",
      ["wären", "wärest", "wärst", "wärt"],
      "Der Konjunktiv II muss zu diesem Subjekt im Singular passen.",
    ],
  ],
};

export function controlledInflection(
  task: ClosedAnswerTask,
  value: string,
  language: "en" | "de",
) {
  if (
    task.modality !== "writing" ||
    !["cloze", "transformation"].includes(task.responseKind)
  )
    return null;
  const prompt = normalizeText(task.prompt);
  if (!prompt.includes(":") || prompt.split(/_{2,}/u).length !== 2) return null;
  const template = prompt
    .slice(prompt.lastIndexOf(":") + 1)
    .replace(/\s*\([^()]*\)$/u, "")
    .trim();
  if (!/_{2,}/u.test(template)) return null;
  const plain = (s: string) =>
    normalizeText(s, { allowOptionalFinalPeriod: task.terminalFullStop });
  const render = (word: string) => plain(template.replace(/_{2,}/u, word));
  const answers = task.acceptedAnswers.map(plain);
  for (const [cue, target, misses, hint] of writtenForms[language]) {
    if (
      cue.test(prompt) &&
      answers.includes(render(target)) &&
      misses.some((m) => render(m) === value)
    )
      return { reason: "form" as const, feedback: hint };
  }
  // The same sie can be singular or plural, and indicative reported speech
  // is possible. Historical prompts did not always specify who or which mood.
  if (
    language === "de" &&
    (/\b(?:sagt|sagte|erklärte|betonen),/u.test(template) ||
      /_{2,} sie\b/u.test(template))
  )
    return null;
  // Match both complete sentences against this same printed frame. Do not
  // infer number from Sie, or choose between two approved forms of a verb.
  const plural =
    language === "en" &&
    prompt.startsWith("Write the plural of the noun in brackets:");
  const form = (plural ? plurals : language === "en" ? present : praesens).find(
    (row) => row.cue.test(prompt),
  );
  if (!form) return null;
  const targets = form.forms.filter((word) => answers.includes(render(word)));
  if (
    targets.length !== 1 ||
    !form.forms.some((word) => render(word) === value)
  )
    return null;
  return {
    reason: "agreement" as const,
    feedback: plural
      ? "Use the plural form after this number."
      : language === "de"
        ? "Die Verbform passt hier nicht zum Subjekt. Prüfe Person und Zahl."
        : "Use the present form that matches the subject.",
  };
}
