import { afterEach, expect, test } from "bun:test";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { mountEvidenceOverview } from "./overview";
import { mountDailyNotebook } from "./daily-notebook";
import { notebookCopy } from "./notebook-practice";
import { notebookCardLines } from "./practice";
import { initializeStaffWorkspace } from "./staff-interface";
// Use the same event keys and task shape as the local progress reader.
import { eventPrefix } from "./storage";
import type { PracticeTask } from "./curriculum";

class ElementStub {
  children: (ElementStub | string)[] = [];
  private ownText = "";
  dataset: Record<string, string> = {};
  style = { cssText: "" };
  hidden = false;
  className = "";
  href = "";
  constructor(readonly tag: string) {}
  get textContent(): string {
    return (
      this.ownText +
      this.children
        .map((child) => (typeof child === "string" ? child : child.textContent))
        .join(" ")
    );
  }
  set textContent(value: string) {
    this.ownText = value;
    this.children = [];
  }
  append(...children: (ElementStub | string)[]) {
    this.children.push(...children);
  }
  replaceChildren(...children: (ElementStub | string)[]) {
    this.ownText = "";
    this.children = children;
  }
  setAttribute() {}
}

function workspaceRoot() {
  let directory = import.meta.dir;
  while (!existsSync(join(directory, "docs/language-apps-roadmap.json"))) {
    const parent = dirname(directory);
    if (parent === directory) throw new Error("Workspace root missing");
    directory = parent;
  }
  return directory;
}
const packs = Object.fromEntries(
  (["en", "de"] as const).map((language) => [
    language,
    JSON.parse(
      readFileSync(
        join(
          workspaceRoot(),
          `Apps/${language === "en" ? "English/English" : "Deutsch/Deutsch"}-Automaticity/apps/web/public/learning-core/curriculum-${language}.json`,
        ),
        "utf8",
      ),
    ),
  ]),
);
const originals = new Map<string, PropertyDescriptor | undefined>();
const disposers: (() => void)[] = [];
function put(key: string, value: unknown) {
  if (!originals.has(key))
    originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  Object.defineProperty(globalThis, key, {
    configurable: true,
    writable: true,
    value,
  });
}
function browser(
  pathname: string,
  staff = false,
  language: "en" | "de" = "de",
) {
  const summary = new ElementStub("section");
  put("document", {
    createElement: (tag: string) => new ElementStub(tag),
    querySelector: () => summary,
  });
  put("window", { addEventListener() {}, removeEventListener() {} });
  put("location", { pathname, search: "" });
  put("localStorage", { length: 0, key: () => null, getItem: () => null });
  put(
    "MutationObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  put(
    "fetch",
    async (url: string) =>
      new Response(
        JSON.stringify(
          url === "/api/staff-session"
            ? { role: staff ? "developer" : null }
            : packs[language],
        ),
        { status: 200 },
      ),
  );
  return summary;
}
afterEach(async () => {
  for (const dispose of disposers.splice(0)) dispose();
  put("location", { pathname: "/", search: "" });
  await initializeStaffWorkspace();
  for (const [key, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
  originals.clear();
});

test("learner progress shows next actions without technical skill evidence methodology", async () => {
  const summary = browser("/fortschritt");
  const root = new ElementStub("section");
  disposers.push(mountEvidenceOverview(root as unknown as HTMLElement, "de"));
  await Bun.sleep(0);
  expect(root.textContent).toContain("Übung fortsetzen");
  expect(root.textContent).not.toContain("Nachweise nach Fertigkeit");
  expect(root.textContent).not.toContain(
    "Übung, Genauigkeit, Transfer und Zeit",
  );
  expect(summary.textContent).toContain("gespeicherte Antworten");
  expect(summary.textContent).not.toContain("Selbstständige Genauigkeit");
});

// Distinct writing topics give each saved response a due review. Keep
// speaking empty so a single saved response does not affect its label.
for (const language of ["en", "de"] as const)
  for (const n of [0, 1, 2])
    test(`${language}: progress labels agree with ${n} saved responses and reviews`, async () => {
      const de = language === "de";
      const summary = browser(
        de ? "/fortschritt" : "/progress",
        false,
        language,
      );
      const root = new ElementStub("section");
      const at = new Date(Date.now() - 3 * 86400000).toISOString();
      const events = packs[language].units
        .slice(0, n)
        .map((unit: { tasks: PracticeTask[] }, index: number) => ({
          version: 2,
          type: "attempt",
          id: "count-" + index,
          language,
          at,
          task: unit.tasks.find((task) => task.modality === "writing"),
          response: {
            text: de ? "Hallo." : "Hello.",
            sha256: "a".repeat(64),
            originalTranscriptSha256: null,
            transcriptEdited: false,
          },
          timing: {
            startedAt: at,
            activeMs: null,
            firstInputMs: null,
            source: "unavailable",
          },
          assistance: {
            hintCount: 0,
            exampleSeen: false,
            solutionRevealed: false,
            selfReportedAssistance: false,
          },
          audio: null,
          previousAttemptId: null,
        }));
      // The fixture only exposes read access, mirroring the overview.
      const keys = Array.from(
        { length: n },
        (_, i) => eventPrefix(language) + "count-" + i,
      );
      put("localStorage", {
        length: n,
        key: (i: number) => keys[i] ?? null,
        getItem: (key: string) =>
          JSON.stringify(events[keys.indexOf(key)]) ?? null,
      });
      disposers.push(
        mountEvidenceOverview(root as unknown as HTMLElement, language),
      );
      await Bun.sleep(0);
      const saved = de
        ? n === 1
          ? "gespeicherte Antwort"
          : "gespeicherte Antworten"
        : n === 1
          ? "saved response"
          : "saved responses";
      const due = de
        ? n === 1
          ? "fällige Wiederholung"
          : "fällige Wiederholungen"
        : n === 1
          ? "due review"
          : "due reviews";
      // Compare whole lines. A plural ending can hide behind a singular prefix.
      const lines = (element: ElementStub) =>
        element.children.map((child) =>
          typeof child === "string" ? child : child.textContent,
        );
      expect(lines(summary)).toContain(`${n} ${saved}`);
      expect(lines(summary)).toContain(`${n} ${due}`);
      expect(lines(root)).toContain(
        `${de ? "Schreiben" : "Writing"}: ${n} ${saved}`,
      );
      expect(lines(root)).toContain(
        de
          ? "Sprechen: 0 gespeicherte Antworten"
          : "Speaking: 0 saved responses",
      );
    });

for (const language of ["en", "de"] as const)
  test(`${language}: daily learner notebook keeps the next exercise without progress counters`, async () => {
    browser(language === "de" ? "/heute" : "/today", false, language);
    const root = new ElementStub("section");
    root.dataset.level = "A1";
    disposers.push(
      mountDailyNotebook(root as unknown as HTMLElement, language),
    );
    await Bun.sleep(0);
    expect(root.textContent).not.toMatch(/\d+ (?:von|of|از) \d+/u);
    expect(root.textContent).not.toContain("Today:");
    expect(root.textContent).not.toContain("Heute:");
    expect(root.textContent).toContain(
      language === "de" ? "Nächste Übung machen" : "Practise the next exercise",
    );
    expect(root.textContent).not.toContain(notebookCopy(language).source);
  });

test("professional workspace retains detailed evidence and notebook metadata", async () => {
  browser("/staff/progress", true);
  const root = new ElementStub("section");
  disposers.push(mountEvidenceOverview(root as unknown as HTMLElement, "de"));
  await Bun.sleep(0);
  expect(root.textContent).toContain("Nachweise nach Fertigkeit");
  expect(root.textContent).toContain("Übung, Genauigkeit, Transfer und Zeit");
  const notebook = new ElementStub("section");
  notebook.dataset.level = "A1";
  disposers.push(mountDailyNotebook(notebook as unknown as HTMLElement, "de"));
  await Bun.sleep(0);
  expect(notebook.textContent).toContain(notebookCopy("de").source);
  expect(notebook.textContent).toContain("auf A1 bestanden");
  expect(notebook.textContent).toContain("Heute:");
  const links = root.children.filter(
    (child) => child instanceof ElementStub && child.tag === "a",
  ) as ElementStub[];
  expect(links.length).toBeGreaterThan(0);
  expect(links.every((link) => link.href.startsWith("/staff/practice"))).toBe(
    true,
  );
});

test("practice notebook card hides counters from learners; staff receives preserved counts and metadata", () => {
  for (const language of ["en", "de"] as const) {
    const copy = notebookCopy(language);
    const counts = { passed: 1, total: 3 };
    expect(notebookCardLines(language, "A1", counts, counts)).toEqual([]);
    expect(notebookCardLines(language, "A1", counts, counts, true)).toEqual([
      copy.progress("A1", counts, counts),
      copy.source,
      copy.progressBasis,
    ]);
    expect(counts).toEqual({ passed: 1, total: 3 });
  }
});
