import { expect, test } from "bun:test";
import { runInNewContext } from "node:vm";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
async function bundled(file) {
  const result = await Bun.build({
    entrypoints: [resolve(root, "shared/learning-core/src/automaticity", file)],
    target: "browser",
    format: "cjs",
    write: false,
  });
  if (!result.success) throw new Error(result.logs.map(String).join("\n"));
  return result.outputs[0].text();
}
const taskGuide = await bundled("task-guide-entry.ts");
const supportGuide = await bundled("support-language.ts");

function element(tag) {
  const node = {
    tagName: tag.toUpperCase(),
    children: [],
    dataset: {},
    style: {},
    attributes: new Map(),
    open: false,
    hidden: false,
    text: "",
    append(...children) {
      this.children.push(...children);
    },
    replaceChildren(...children) {
      this.text = "";
      this.children = children;
    },
    setAttribute(name, value) {
      this.attributes.set(name, value);
    },
    addEventListener() {},
    removeEventListener() {},
    remove() {},
  };
  Object.defineProperty(node, "textContent", {
    get() {
      return (
        this.text + this.children.map((child) => child.textContent).join("")
      );
    },
    set(value) {
      this.text = value;
      this.children = [];
    },
  });
  return node;
}

for (const language of ["de", "en"]) {
  test(`${language}: library instructions start collapsed and retain the learner's disclosure choice`, () => {
    const prompt = element("h3");
    prompt.textContent =
      language === "de"
        ? "Schreibe einen vollständigen Satz."
        : "Write one complete sentence.";
    prompt.dataset.sourcePrompt = prompt.textContent;
    prompt.closest = () => null;
    let panel;
    prompt.after = (value) => {
      panel = value;
    };
    let changed;
    const writes = [];
    runInNewContext(taskGuide, {
      module: { exports: {} },
      exports: {},
      document: {
        currentScript: { getAttribute: () => language },
        getElementById: () => prompt,
        createElement: element,
        addEventListener() {},
      },
      MutationObserver: class {
        constructor(callback) {
          changed = callback;
        }
        observe() {}
      },
      window: { addEventListener() {} },
      localStorage: {
        getItem: () => (language === "de" ? "فارسی" : "fa"),
        setItem: (...args) => writes.push(args),
      },
    });
    expect(panel.tagName).toBe("DETAILS");
    expect(panel.open).toBe(false);
    expect(panel.hidden).toBe(false);
    expect(panel.children[0].tagName).toBe("SUMMARY");
    expect(panel.children[0].textContent).toBe("راهنمای پاسخ");
    expect(panel.children[1].children.length).toBeGreaterThan(0);
    panel.open = true;
    prompt.textContent =
      language === "de"
        ? "Korrigiere den vollständigen Satz."
        : "Correct the whole sentence.";
    changed();
    expect(panel.open).toBe(true);
    expect(writes).toEqual([]);
  });

  test(`${language}: Persian support stays available without forcing its panel open`, () => {
    const module = { exports: {} };
    const writes = [];
    runInNewContext(supportGuide, {
      module,
      exports: module.exports,
      document: { createElement: element },
      window: { addEventListener() {}, removeEventListener() {} },
      localStorage: {
        getItem: () => (language === "de" ? "فارسی" : "fa"),
        setItem: (...args) => writes.push(args),
      },
    });
    const container = element("div");
    const controller = module.exports.mountSupportLanguageGuide(
      container,
      language,
      { stage: "retrieve" },
    );
    const details = container.children[0];
    expect(details.tagName).toBe("DETAILS");
    expect(details.open).toBe(false);
    expect(details.lang).toBe("fa");
    expect(details.children[1].children[0].value).toBe("fa");
    details.open = true;
    controller.update({ stage: "produce" });
    expect(details.open).toBe(true);
    expect(writes).toEqual([]);
  });
}
