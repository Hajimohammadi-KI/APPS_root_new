// The student receives these examples only after submitting an ungraded
// practice draft. Test the actual course tasks rather than branding a fake
// prompt with the desired level or silently including a retired assignment.
import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  activePracticeTasks,
  type CurriculumPack,
  type PracticeTask,
} from "./curriculum";
// Check the selected pattern separately from both display and assessment.
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "../correction-feedback";
import { lessonRehearsal } from "./lesson-rehearsal";
import { showAssessmentFeedback } from "./practice";

function readCourse(language: "en" | "de"): CurriculumPack {
  let dir = import.meta.dir;
  while (!existsSync(join(dir, "docs", "language-apps-roadmap.json"))) {
    const parent = dirname(dir);
    if (parent === dir) throw Error("Workspace not found");
    dir = parent;
  }
  const name = language === "en" ? "English" : "Deutsch";
  return JSON.parse(
    readFileSync(
      join(
        dir,
        "Apps",
        name,
        name + "-Automaticity",
        "apps/web/public/learning-core/curriculum-" + language + ".json",
      ),
      "utf8",
    ),
  );
}

// Capture the rendered card before the browser moves secondary sections
// into the disclosure. No real profile, practice history or grade is used.
class RenderNode {
  innerHTML = "";
  children: RenderNode[] = [];
  dataset = {};
  textContent = "";
  lang = "";
  dir = "";
  append(...nodes: RenderNode[]) {
    this.children.push(...nodes);
  }
  replaceChildren(...nodes: RenderNode[]) {
    this.children = nodes;
  }
}
function lessonMarkup(
  task: PracticeTask,
  language: "en" | "de",
  response: string,
) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { createElement: () => new RenderNode() },
  });
  try {
    const root = new RenderNode();
    const assessment = { verdict: "not_assessed" as const, correction: null };
    showAssessmentFeedback(
      root as unknown as HTMLElement,
      "",
      response,
      [],
      language,
      undefined,
      task,
      assessment,
    );
    expect(assessment).toEqual({ verdict: "not_assessed", correction: null });
    return root.children[0]!.innerHTML;
  } finally {
    if (original) Object.defineProperty(globalThis, "document", original);
    else Reflect.deleteProperty(globalThis, "document");
  }
}

// Specific forms distinguish these unrelated examples from the generic
// subject agreement or train question formerly shown after every lesson.
const cycles: Record<string, [string, RegExp]> = {
  "en.c.048": [
    "I went shopping and missed the match. If I had gone straight home, I would have seen the first half.",
    /had .*would have/iu,
  ],
  "en.c.058": [
    "I missed the application deadline. Had I known about the scholarship a week earlier, I might have applied.",
    /Had [a-z]+ .*have/iu,
  ],
  "en.c.072": [
    "Although the survey suggests that staff prefer flexible hours, I would delay a decision until we hear from the night shift, which was absent when the survey was conducted.",
    /although .*which/iu,
  ],
  "de.c.043": [
    "Ich habe den Wecker nicht gehört und den Zug verpasst. Wenn ich früher aufgestanden wäre, hätte ich den Zug noch erreicht.",
    /wäre.*hätte/iu,
  ],
  "de.c.057": [
    "Meine Nachbarin sagte, sie sei gestern zum ersten Mal mit dem Nachtzug gefahren. Sie habe gut geschlafen.",
    /\b(sei|habe)\b/u,
  ],
  "de.c.071": [
    "Ein zusätzlicher Bus könnte die Lage entspannen. Falls die Nachfrage weiter sinkt, würde ich diese Einschätzung überdenken.",
    /könnte/u,
  ],
};
for (const language of ["en", "de"] as const) {
  const advanced = readCourse(language).units.filter((u) =>
    ["B2", "C1", "C2"].includes(u.level),
  );
  const tasks = advanced
    .flatMap(activePracticeTasks)
    .filter((t) => t.stage === "produce" || t.stage === "transfer")
    .filter((t) => t.answerPolicy === "open" && t.modality === "writing");
  test(
    language + " counts only current advanced production and transfer drafts",
    () => {
      expect(advanced).toHaveLength(language === "en" ? 53 : 76);
      expect(tasks).toHaveLength(language === "en" ? 114 : 162);
      expect(new Set(tasks.map((t) => t.constructionId)).size).toBe(
        advanced.length,
      );
    },
  );
  for (const task of tasks) {
    const cycle = cycles[task.constructionId];
    test(
      task.id + " has an independent ungraded example for its own lesson",
      () => {
        const draft =
          cycle?.[0] ??
          (language === "en"
            ? "I received some useful advice from my colleagues yesterday."
            : "Ich habe gestern mit meinen Freunden gesprochen.");
        const html = lessonMarkup(task, language, draft);
        expect(html).toContain('data-correction-verdict="not_assessed"');
        expect(html).not.toContain('class="correction-sentence"');
        const example =
          html.match(/<p data-self-review [^>]+>(.*?)<\/p>/u)?.[1] ?? "";
        expect(example).not.toMatch(
          /list of dates|Liste der Termine|where the train stops|wann der Zug abfährt/iu,
        );
        expect(example).toContain("<strong>");
        const ordinary = example.replace(/<\/?strong>/gu, "");
        expect(ordinary).not.toBe(draft);
        if (cycle) expect(ordinary).toMatch(cycle[1]);
      },
    );
  }
}

// A legacy or non-practice identity must not silently acquire a new lesson.
// At the same time every active draft should receive the selected help
// language, with a separate example in the language being studied.
for (const language of ["en", "de"] as const) {
  const { units } = readCourse(language);
  const current = units
    .filter((u) => ["B2", "C1", "C2"].includes(u.level))
    .flatMap(activePracticeTasks)
    .filter(
      (t) =>
        t.modality === "writing" &&
        t.answerPolicy === "open" &&
        (t.stage === "produce" || t.stage === "transfer"),
    );
  const eligible = new Set(current.map((t) => t.id));
  const response =
    language === "en"
      ? "We took the train home."
      : "Wir sind mit dem Zug nach Hause gefahren.";
  const check = (supportLanguage: "en" | "de" | "fa", text = response) =>
    buildCorrectionFeedback({
      language,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage,
      response: text,
    });
  test(
    language +
      " never promotes old, closed, speaking or unrelated exercises to new rehearsals",
    () => {
      const report = check("fa");
      expect(report.selfReview).toBe(true);
      const unexpected = units
        .flatMap((u) => u.tasks)
        .filter((t) => !eligible.has(t.id) && lessonRehearsal(t, report))
        .map((t) => t.id);
      expect(unexpected).toEqual([]);
      const task = current[0]!;
      for (const delta of [
        { partition: "calibration" },
        { partition: "evaluation" },
        { partition: "teaching" },
        { answerPolicy: "closed" },
        { modality: "speaking" },
        { sourceId: "external" },
        { version: "unseen" },
        { constructionId: language + ".c.001" },
        { stage: "notice" },
        { responseKind: "choice" },
      ] as const)
        expect(lessonRehearsal({ ...task, ...delta }, report)).toBeUndefined();
    },
  );
  // A practice aid is never a verdict or a second answer. Give specific
  // feedback priority even on a report copied from a self-review record.
  test(language + " preserves human, meaning and grading boundaries", () => {
    const report = check("fa"),
      task = current[0]!;
    for (const delta of [
      { source: "human" },
      { source: "ai" },
      { source: "reference" },
      { source: "bounded" },
      { verdict: "pass" },
      { verdict: "needs_repair" },
      { correction: "Already reviewed" },
      { meaningQuestion: "Which sense?" },
      { draftHint: "When?" },
      { response: " " },
      { selfReview: false },
      { requestAlternative: true },
      { language: language === "en" ? "de" : "en" },
    ] as const)
      expect(lessonRehearsal(task, { ...report, ...delta })).toBeUndefined();
    const explicit = buildCorrectionFeedback({
      response,
      language,
      supportLanguage: "en",
      openWriting: true,
      verdict: "not_assessed",
      nextExercise: "Write another version for the same audience.",
    });
    const html = renderCorrectionFeedback(
      explicit,
      lessonRehearsal(task, explicit)?.example,
    );
    expect(html).toContain(explicit.nextExercise);
    expect(html).not.toContain("Notice the bold parts.");
  });
  // Run the unquoted examples through the same engine as the learner. Fail
  // if a new rule ever flags the grammar that this very lesson is teaching.
  test(
    language +
      " independent examples are distinct and localized in all help languages",
    () => {
      const examples = new Map<string, string>();
      // Every task uses the same reference draft for each help language.
      const reports = (["fa", "en", "de"] as const).map((help) => ({
        help,
        report: check(help),
      }));
      for (const task of current) {
        const questions = new Set<string>();
        for (const { help, report } of reports) {
          const cue = lessonRehearsal(task, report)!;
          expect(cue.question.endsWith(help === "fa" ? "؟" : "?")).toBe(true);
          expect(/\p{Script=Arabic}/u.test(cue.question)).toBe(help === "fa");
          expect(cue.question.length).toBeLessThan(116);
          questions.add(cue.question);
          const plain = cue.example.replaceAll("*", "");
          const slots = cue.example.split("*");
          expect(slots.length % 2).toBe(1);
          expect(
            slots.filter((_, i) => i % 2).every((p) => p.trim().length > 0),
          ).toBe(true);
          expect(task.prompt).not.toContain(plain);
          expect(task.acceptedAnswers).not.toContain(plain);
          expect(task.solution).not.toBe(plain);
          const html = renderCorrectionFeedback(report, cue.example);
          expect(html).toContain(
            '<p data-self-review lang="' + language + '" dir="ltr">',
          );
          expect(html).not.toContain('class="correction-sentence"');
          if (!examples.has(task.constructionId))
            examples.set(task.constructionId, plain);
          expect(examples.get(task.constructionId)).toBe(plain);
        }
        expect(questions.size).toBe(3);
      }
      expect(new Set(examples.values()).size).toBe(examples.size);
    },
  );

  // Each lesson has a separate case so one slow CPU cannot turn a full
  // curriculum pass into a single timed-out test. The cross-lesson test
  // above also checks every task uses the same example for that lesson.
  const lessons = new Map(current.map((task) => [task.constructionId, task]));
  for (const [id, task] of lessons) {
    test(id + " example is reusable and ungraded in all help languages", () => {
      const plain = lessonRehearsal(task, check("en"))!.example.replaceAll(
        "*",
        "",
      );
      for (const help of ["fa", "en", "de"] as const) {
        const inspection = check(help, plain);
        expect(inspection.response).toBe(plain);
        expect(inspection.verdict).toBe("not_assessed");
        expect(inspection.selfReview).toBe(true);
        expect(inspection.correction).toBeNull();
        expect(inspection.points).toHaveLength(0);
      }
    });
  }
}
// Keep markup inert and ensure the renderer's optional argument cannot
// turn a malformed template or a suggested correction into a new lesson.
test("only complete, escaped example spans receive emphasis", () => {
  const build = (response: string) =>
    buildCorrectionFeedback({
      language: "en",
      openWriting: true,
      verdict: "not_assessed",
      response,
    });
  const report = build("We took the train home.");
  for (const malformed of [
    "a *dangling mark",
    "a ** blank",
    "a * * blank",
    "not a model",
  ])
    expect(renderCorrectionFeedback(report, malformed)).toBe(
      renderCorrectionFeedback(report),
    );
  const escaped = renderCorrectionFeedback(report, "*<img>* & *'text'*");
  expect(escaped).toContain(
    "<strong>&lt;img&gt;</strong> &amp; <strong>&#39;text&#39;</strong>",
  );
  expect(escaped).not.toContain("<img>");
  const suggestion = build(
    "She have a new bicycle, but the brakes doesn't work.",
  );
  expect(suggestion.correction).toBeTruthy();
  expect(renderCorrectionFeedback(suggestion, "*unrelated*")).toBe(
    renderCorrectionFeedback(suggestion),
  );
});

// The end-of-lesson layout relocates the generic assessment summary.
// Keep the original text and any exercise-specific guidance together
// in the review, so they cannot interrupt the question and its example.
test("a transfer draft keeps its own note without a second generic preface", () => {
  const response = "We took the train home.";
  const task = readCourse("en")
    .units.find((u) => u.id === "en.c.048")!
    .tasks.find((t) => t.id.endsWith("cycle-202611042.transfer.writing"))!;
  const feedback = "Look at the order of the two events in your message.";
  const report = buildCorrectionFeedback({
    language: "en",
    supportLanguage: "en",
    response,
    verdict: "not_assessed",
    openWriting: true,
    feedback,
  });
  const html = renderCorrectionFeedback(
    report,
    lessonRehearsal(task, report)?.example,
  );
  expect(html).toContain(response);
  expect(html.split(feedback)).toHaveLength(2);
  expect(html).not.toContain('class="correction-summary"');
  expect(html).toContain("data-self-review");
  expect(renderCorrectionFeedback(report)).toContain(
    'class="correction-summary"',
  );
  expect(report.feedback).toBe(feedback);
});
