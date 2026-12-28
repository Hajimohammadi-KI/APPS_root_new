import { expect, test } from "bun:test";
import { showAssessmentFeedback } from "./practice";
import type { PracticeTask } from "./curriculum";

class NodeStub {
  textContent = "";
  innerHTML = "";
  lang = "";
  dir = "";
  children: unknown[] = [];
  append(...children: unknown[]) {
    this.children.push(...children);
  }
  replaceChildren(...children: unknown[]) {
    this.children = children;
  }
}

test("the saved failed practice answer uses the correction lesson without editing the saved response", () => {
  const previous = globalThis.document;
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { createElement: () => new NodeStub() },
  });
  try {
    const target = new NodeStub();
    const task = {
      id: "de.test.feedback",
      modality: "writing",
      answerPolicy: "closed",
      acceptedAnswers: ["Ich bin müde."],
    } as PracticeTask;
    const response = "Ich sein müde.";
    const assessment = { verdict: "needs_repair" as const, correction: null };
    showAssessmentFeedback(
      target as unknown as HTMLElement,
      "Revise the verb.",
      response,
      [],
      "de",
      "ich + bin",
      task,
      assessment,
    );
    const html = target.children
      .map((child) => (child as NodeStub).innerHTML)
      .join("");
    expect(html).toContain('data-correction-section="correction"');
    expect(html).toContain("Ich bin müde.");
    expect(html).toContain("Ich sein müde.");
    expect(html).toContain("Grammatikregel");
    expect(assessment.verdict).toBe("needs_repair");
    expect(response).toBe("Ich sein müde.");
  } finally {
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: previous,
    });
  }
});

// An older saved task can be missing a reference. Keep the assessment and
// learner's response, without inventing a model or printing an absent value.
test("missing closed references leave a repair ungraded by the renderer", () => {
  const previous = globalThis.document;
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { createElement: () => new NodeStub() },
  });
  try {
    for (const language of ["en", "de"] as const) {
      const target = new NodeStub();
      const task = {
        id: language + ".test.missing-key",
        modality: "writing",
        answerPolicy: "closed",
        acceptedAnswers: [],
      } as PracticeTask;
      const assessment = { verdict: "needs_repair" as const, correction: null };
      const answer = language === "en" ? "I is here." : "Ich ist hier.";
      showAssessmentFeedback(
        target as unknown as HTMLElement,
        "Review this answer.",
        answer,
        [],
        language,
        undefined,
        task,
        assessment,
      );
      const html = target.children
        .map((child) => (child as NodeStub).innerHTML)
        .join("");
      expect(html).not.toContain('class="correction-sentence"');
      expect(html).not.toContain("undefined");
      expect(html).not.toContain('data-correction-verdict="pass"');
      expect(assessment).toEqual({ verdict: "needs_repair", correction: null });
      expect(task.acceptedAnswers).toEqual([]);
    }
  } finally {
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: previous,
    });
  }
});

test("the saved unassessed practice answer does not reveal the task's model as its correction", () => {
  const previous = globalThis.document;
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { createElement: () => new NodeStub() },
  });
  try {
    const target = new NodeStub();
    const task = {
      id: "en.test.feedback",
      modality: "writing",
      answerPolicy: "closed",
      acceptedAnswers: ["I am tired."],
    } as PracticeTask;
    showAssessmentFeedback(
      target as unknown as HTMLElement,
      "Needs review.",
      "I feel exhausted.",
      [],
      "en",
      undefined,
      task,
      { verdict: "not_assessed", correction: null },
    );
    const html = target.children
      .map((child) => (child as NodeStub).innerHTML)
      .join("");
    expect(html).toContain('data-correction-section="next"');
    expect(html).not.toContain("I am tired.");
    expect(html).toContain("I feel exhausted.");
  } finally {
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: previous,
    });
  }
});

test("the nearest permitted wording, not the first key, is used and unscored alternatives stay comparisons", () => {
  const old = globalThis.document;
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { createElement: () => new NodeStub() },
  });
  try {
    const task = {
      id: "en.test.alternatives",
      modality: "writing",
      answerPolicy: "closed",
      acceptedAnswers: ["A totally different answer.", "I work in a library."],
    } as PracticeTask;
    for (const verdict of ["needs_repair", "not_assessed"] as const) {
      const target = new NodeStub();
      showAssessmentFeedback(
        target as unknown as HTMLElement,
        "Please review.",
        "I work in a school.",
        [{ start: 12, end: 18, explanation: "Compare wording." }],
        "en",
        "Write a sentence.",
        task,
        { verdict, correction: null },
      );
      const html = (target.children[0] as NodeStub).innerHTML;
      expect(html).not.toContain("totally different");
      if (verdict === "needs_repair")
        expect(html).toContain("I work in a library.");
      else {
        expect(html).toContain('data-correction-kind="comparison"');
        expect(html).toContain('data-correction-verdict="not_assessed"');
        expect(html).not.toContain('class="correction-sentence"');
        expect(html).toContain("library");
        expect(html).not.toContain("اشتباه شما");
      }
    }
  } finally {
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: old,
    });
  }
});
