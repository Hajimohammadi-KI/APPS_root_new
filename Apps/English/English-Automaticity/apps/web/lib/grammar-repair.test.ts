import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";

const publicRoot = resolve(import.meta.dir, "../public");
const html = readFileSync(
  resolve(publicRoot, "replacements/en/grammar.html"),
  "utf8",
);
const textRuntime = readFileSync(
  resolve(publicRoot, "learning-core/text.js"),
  "utf8",
);
const draftRuntime = readFileSync(
  resolve(publicRoot, "device-access/grammar-drafts.js"),
  "utf8",
);
const tutorRuntime = readFileSync(
  resolve(publicRoot, "device-access/grammar-tutor.js"),
  "utf8",
);

class Element {
  value = "";
  className = "";
  disabled = false;
  open = false;
  style = {};
  private html = "";
  get innerHTML() {
    return this.html;
  }
  set innerHTML(value: string) {
    this.html = value;
    this.text = value.replace(/<[^>]*>/g, "");
    this.children = [];
  }
  private text = "";
  private children: (Element | string)[] = [];
  private classes = new Set<string>();
  private listeners = new Map<string, (() => void | Promise<void>)[]>();
  classList = {
    add: (name: string) => this.classes.add(name),
    remove: (name: string) => this.classes.delete(name),
    contains: (name: string) => this.classes.has(name),
  };
  get textContent(): string {
    return (
      this.text +
      this.children
        .map((child) => (typeof child === "string" ? child : child.textContent))
        .join("")
    );
  }
  set textContent(value: string) {
    this.html = "";
    this.text = value;
    this.children = [];
  }
  append(...children: (Element | string)[]) {
    this.children.push(...children);
  }
  replaceChildren(...children: (Element | string)[]) {
    this.text = "";
    this.children = children;
  }
  addEventListener(name: string, listener: () => void | Promise<void>) {
    const entries = this.listeners.get(name) ?? [];
    entries.push(listener);
    this.listeners.set(name, entries);
  }
  async click() {
    for (const listener of this.listeners.get("click") ?? []) await listener();
  }
  focus() {}
  setAttribute() {}
  removeAttribute() {}
}

interface SavedResponse {
  inputText: string;
  mode: string;
  assistanceUsed: boolean;
}

function page(
  open = false,
  hint = "Check the subject and its present verb form.",
) {
  const elements = new Map<string, Element>();
  const get = (selector: string) => {
    let value = elements.get(selector);
    if (!value) {
      value = new Element();
      elements.set(selector, value);
    }
    return value;
  };
  const storage = new Map<string, string>();
  const completed = new Set<string>();
  let identity = 0;
  const unit = {
    rule: "Use the present form of be with the subject.",
    commonError: hint,
    exercises: [
      [
        "Complete: I ___ ready. (be)",
        "I am ready.",
        {
          answerRole: open ? "inspiration" : "expected",
          acceptedAnswers: ["I'm ready."],
          rejectedAnswers: [
            {
              answer: "I is ready.",
              explanation: "Check subject–verb agreement.",
            },
          ],
        },
      ],
    ],
  };
  // Der Grammar Lab speichert jetzt auch die aktuelle Aufgabe in der URL.
  // Das Browser-Testdouble muss URL und History realistisch abbilden.
  const location = { href: "https://app.test/grammar" };
  const history = {
    replaceState(_state: unknown, _title: string, url: URL | string) {
      location.href = new URL(url, location.href).href;
    },
  };
  const context: Record<string, unknown> = {
    URL, location, history,
    navigator: { locks: { request: async (_key: string, operation: () => unknown) => operation() } },
    document: { createElement: () => new Element() },
    $: get,
    $$: () => [],
    grammarUnit: () => unit,
    progress: { taskIndex: 0, activeLevel: "A1", activeTopic: "Be" },
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
    crypto: { randomUUID: () => String(++identity) },
    topicKey: () => "A1::Be::0",
    topicCompleted: () => 0,
    levelCompleted: () => 0,
    exerciseCount: () => 1,
    curriculum: { A1: ["Be"] },
    completedSet: completed,
    // Die produktive saveProgress-Funktion erhält die neue Abschluss-ID.
    saveProgress: async (newCompletion?: string) => { if(newCompletion) completed.add(newCompletion); },
    renderCurriculum: () => {},
    dailyContext: null,
    Date,
  };
  context.window = context;
  runInNewContext(textRuntime, context);
  runInNewContext(draftRuntime, context);
  runInNewContext(tutorRuntime, context);
  const start = html.indexOf("// Recall task behavior.");
  const end = html.indexOf('nextBtn.addEventListener("click"', start);
  if (start < 0 || end < 0)
    throw new Error("Grammar Lab handler slice missing");
  runInNewContext(`${html.slice(start, end)}\nresetTask();`, context);
  return {
    get,
    completed,
    history: (): SavedResponse[] =>
      JSON.parse(
        storage.get("english-automaticity:grammar-open-responses:v1") ?? "[]",
      ),
    submit: async (response: string) => {
      get("#answerInput").value = response;
      await get("#checkBtn").click();
    },
    repair: async (response: string) => {
      get("#repairInput").value = response;
      await get("#repairBtn").click();
    },
  };
}

test("a reviewed wrong answer gets the requested correction table and a repair opportunity", async () => {
  const view = page();
  await view.submit("I is ready.");
  expect(view.get("#feedback").textContent).toContain("I am ready.");
  expect(view.get("#feedback").innerHTML).toContain(
    'data-correction-section="errors"',
  );
  expect(view.get("#answerInput").value).toBe("I is ready.");
  expect(view.get("#answerInput").disabled).toBe(false);
  expect(view.get("#repairBox").classList.contains("show")).toBe(true);
  await view.get("#modelBtn").click();
  expect(view.get("#feedback").textContent).toContain("I am ready.");
});

test("a repair accepts the same reviewed alternative as the original check and keeps the original response", async () => {
  const view = page();
  await view.submit("I is ready.");
  await view.repair("I'm ready.");
  expect(view.completed.size).toBe(1);
  expect(view.get("#feedback").className).toContain("good");
  expect(view.get("#feedback").textContent).toContain(
    "does not establish independent",
  );
  expect(view.history()).toEqual([
    expect.objectContaining({
      inputText: "I is ready.",
      mode: "writing",
      assistanceUsed: false,
    }),
    expect.objectContaining({
      inputText: "I'm ready.",
      mode: "repair",
      assistanceUsed: true,
    }),
  ]);
});

test("an unknown repair remains unscored and does not become a grammar error or a completed answer", async () => {
  const view = page();
  await view.submit("I is ready.");
  await view.repair("I was ready.");
  expect(view.completed.size).toBe(0);
  expect(view.get("#feedback").className).not.toContain("bad");
  expect(view.get("#feedback").className).not.toContain("good");
  expect(view.get("#feedback").textContent).toContain("without a score");
  expect(view.get("#feedback").textContent).not.toContain("I am ready.");
});

test("a known wrong repair never passes, while requesting the model records assisted practice", async () => {
  const view = page();
  await view.get("#modelBtn").click();
  await view.submit("I is ready.");
  await view.repair("I is ready.");
  expect(view.completed.size).toBe(0);
  expect(view.get("#feedback").className).toContain("bad");
  expect(view.history().every((row) => row.assistanceUsed)).toBe(true);
});

test("unscored closed and open responses do not automatically expose a model", async () => {
  for (const open of [false, true]) {
    const view = page(open);
    await view.submit("I was ready.");
    expect(view.get("#feedback").textContent).not.toContain("I am ready.");
    expect(view.get("#feedback").className).not.toContain("bad");
    await view.get("#modelBtn").click();
    expect(view.get("#feedback").textContent).toContain("I am ready.");
  }
});

test("a hint containing the complete model stays hidden until the learner requests a model", async () => {
  const view = page(false, "One model: I am ready.");
  await view.get("#hintBtn").click();
  expect(view.get("#feedback").textContent).not.toContain("I am ready.");
  await view.get("#modelBtn").click();
  expect(view.get("#feedback").textContent).toContain("I am ready.");
});
