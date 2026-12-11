import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(
  new URL("../shared/language-web/page-chrome.js", import.meta.url),
  "utf8",
);
const navigation = JSON.parse(
  readFileSync(
    new URL("../shared/navigation-config.json", import.meta.url),
    "utf8",
  ),
);

class Element {
  constructor(tagName) {
    this.tagName = tagName;
    this.children = [];
    this.attributes = new Map();
    this.handlers = new Map();
    this.className = "";
    this.dataset = {};
    this.classList = {
      add: (...names) => {
        this.className = [
          ...new Set([
            ...this.className.split(/\s/u).filter(Boolean),
            ...names,
          ]),
        ].join(" ");
      },
      contains: (name) => this.className.split(/\s/u).includes(name),
    };
  }
  set textContent(value) {
    this.text = value;
    this.children = [];
  }
  get textContent() {
    return [
      this.text ?? "",
      ...this.children.map((child) => child.textContent),
    ].join("");
  }
  append(...nodes) {
    for (const node of nodes) {
      node.parent?.remove(node);
      this.children.push(node);
      node.parent = this;
    }
  }
  prepend(...nodes) {
    for (const node of nodes.toReversed()) {
      node.parent?.remove(node);
      this.children.unshift(node);
      node.parent = this;
    }
  }
  remove(node) {
    this.children = this.children.filter((child) => child !== node);
    node.parent = null;
  }
  replaceChildren(...nodes) {
    for (const child of [...this.children]) this.remove(child);
    this.text = "";
    this.append(...nodes);
  }
  before(...nodes) {
    const index = this.parent.children.indexOf(this);
    for (const node of nodes) node.parent?.remove(node);
    this.parent.children.splice(index, 0, ...nodes);
    for (const node of nodes) node.parent = this.parent;
  }
  replaceWith(node) {
    this.before(node);
    this.parent.remove(this);
  }
  setAttribute(name, value) {
    this.attributes.set(name, value);
  }
  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }
  addEventListener(name, callback) {
    this.handlers.set(name, callback);
  }
  querySelector(selector) {
    const matches = (node) =>
      selector.startsWith(".")
        ? node.classList.contains(selector.slice(1))
        : node.tagName === selector;
    for (const child of this.children) {
      if (matches(child)) return child;
      const nested = child.querySelector(selector);
      if (nested) return nested;
    }
    return null;
  }
}

function render(language, page) {
  const body = new Element("body");
  const controls = new Element("div");
  controls.className = "header-actions";
  const existingAction = new Element("button");
  const action = () => "kept";
  existingAction.addEventListener("click", action);
  controls.append(existingAction);
  body.append(controls);
  const sidebar = page === "grammar" ? new Element("aside") : null;
  const originalBrand = new Element("div");
  originalBrand.className = "brand";
  originalBrand.textContent = "Old mascot brand";
  const nav = new Element("nav");
  if (sidebar) {
    sidebar.className = "sidebar";
    sidebar.append(originalBrand, nav);
    body.append(sidebar);
  }
  const practice = page === "practice" ? new Element("main") : null;
  let ready;
  const document = {
    body,
    documentElement: { lang: language },
    createElement: (tag) => new Element(tag),
    addEventListener: (name, callback) => {
      if (name === "DOMContentLoaded") ready = callback;
    },
    querySelector: (selector) =>
      selector === "#practice-root"
        ? practice
        : selector === ".sidebar"
          ? sidebar
          : selector === ".header-actions"
            ? controls
            : null,
  };
  runInNewContext(source, {
    document,
    location: {
      pathname:
        page === "practice"
          ? "/practice"
          : language === "de"
            ? "/grammatik"
            : "/grammar",
    },
    window: { languageNavigation: navigation, addEventListener() {} },
    localStorage: { getItem: () => null },
  });
  ready();
  return { body, existingAction, action, sidebar, originalBrand };
}

for (const language of ["de", "en"]) {
  for (const page of ["grammar", "practice"]) {
    test(`${language} ${page}: the product brand links home with a consistent initials mark`, () => {
      const { body, existingAction, action, originalBrand } = render(
        language,
        page,
      );
      const brand = body.querySelector(".calm-brand");
      expect(brand).not.toBeNull();
      expect(brand.href).toBe("/");
      expect(brand.getAttribute("aria-label")).toContain(
        language === "de" ? "DeutschFlow" : "English Automaticity",
      );
      expect(brand.querySelector(".calm-brand-icon").textContent).toBe(
        language === "de" ? "DF" : "EA",
      );
      expect(brand.querySelector("strong").textContent).toBe(
        language === "de" ? "DeutschFlow" : "English Automaticity",
      );
      expect(
        brand.querySelector(".calm-brand-icon").getAttribute("aria-hidden"),
      ).toBe("true");
      expect(existingAction.handlers.get("click")).toBe(action);
      if (page === "grammar") expect(originalBrand.parent).toBeNull();
      const links = [];
      const collect = (node) => {
        if (node.tagName === "a") links.push(node.href);
        for (const child of node.children) collect(child);
      };
      collect(body);
      for (const item of navigation[language].main)
        expect(links).toContain(item.href);
      for (const item of navigation[language].more)
        expect(links).toContain(item.href);
      expect(links).toContain(navigation[language].settings);
    });
  }
}
