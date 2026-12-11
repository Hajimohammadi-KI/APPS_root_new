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
