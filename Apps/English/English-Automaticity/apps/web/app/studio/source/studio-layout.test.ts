import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import ts from "typescript";

const filename = new URL("./studio-source.tsx", import.meta.url);
const source = ts.createSourceFile(
  filename.pathname,
  readFileSync(filename, "utf8"),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX,
);

type Element = ts.JsxElement | ts.JsxSelfClosingElement;

function isElement(node: ts.Node): node is Element {
  return ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node);
}

function tagName(element: Element): string {
  return ts.isJsxElement(element)
    ? element.openingElement.tagName.getText(source)
    : element.tagName.getText(source);
}

function elementsIn(node: ts.Node): Element[] {
  const elements: Element[] = [];
  function visit(current: ts.Node) {
    if (isElement(current)) elements.push(current);
    ts.forEachChild(current, visit);
  }
  visit(node);
  return elements;
}

test("Studio uses the shared navigation and keeps its update notice in the main column", () => {
  const elements = elementsIn(source);
  const page = elements.find(
    (element) =>
      ts.isJsxElement(element) &&
      element.openingElement.attributes.properties.some(
        (attribute) =>
          ts.isJsxAttribute(attribute) &&
          attribute.name.getText(source) === "className" &&
          attribute.initializer &&
          ts.isStringLiteral(attribute.initializer) &&
          attribute.initializer.text.split(/\s+/).includes("conversation-page"),
      ),
  );
  if (!page || !ts.isJsxElement(page))
    throw new Error("Studio grid is missing");

  // The notice normally renders nothing, so initial SSR alone misses the
  // waiting-update case. Inspect the JSX hierarchy with the notice present.
  const gridChildren = page.children.filter(isElement);
  expect(gridChildren.map(tagName)).toEqual(["main"]);
  expect(
    elements.filter((element) => tagName(element) === "LearningNavigation"),
  ).toHaveLength(0);
  const main = gridChildren[0];
  if (!main || !ts.isJsxElement(main))
    throw new Error("Studio main is missing");

  const notices = elements.filter(
    (element) => tagName(element) === "AppUpdateNotice",
  );
  expect(notices).toHaveLength(1);
  const notice = notices[0];
  if (!notice) throw new Error("Studio update notice is missing");
  expect(elementsIn(main)).toContain(notice);
  const mainChildren = main.children.filter(isElement);
  const headerIndex = mainChildren.findIndex(
    (element) => tagName(element) === "header",
  );
  expect(headerIndex).toBeGreaterThanOrEqual(0);
  const panel = notice.parent;
  if (!panel || !ts.isJsxElement(panel))
    throw new Error("Studio panel is missing");
  const panelChildren = panel.children.filter(isElement).map(tagName);
  expect(panelChildren.indexOf("CoachCard")).toBeLessThan(
    panelChildren.indexOf("AppUpdateNotice"),
  );
  expect(panelChildren.indexOf("AppUpdateNotice")).toBeLessThan(
    panelChildren.indexOf("RecordCard"),
  );
});
