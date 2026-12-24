import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { browserGrammarCatalog, grammarUnits } from "./index";

test("German library goals specify a concrete output and situation without showing a model answer", () => {
  for (const unit of browserGrammarCatalog) {
    const goal = Reflect.get(unit, "canDoGoal");
    expect(typeof goal).toBe("string");
    expect(goal).not.toMatch(/^Ich kann /u);
    expect(goal).toMatch(/drei|vier|zwei|sechs/u);
    expect(goal).not.toBe(unit.transferTest);
    for (const example of unit.examples) expect(goal).not.toContain(example);
  }
  const first = browserGrammarCatalog.find(
    (unit) => unit.title === "Personalpronomen und sein",
  )!;
  expect(Reflect.get(first, "canDoGoal")).toContain(
    "dich und eine andere Person",
  );
  const bracket = browserGrammarCatalog.find(
    (unit) => unit.title === "Satzklammer im einfachen Hauptsatz",
  )!;
  expect(Reflect.get(bracket, "canDoGoal")).toContain("Tagesablauf");
  for (const unit of grammarUnits)
    expect(unit.transferTest.length).toBeGreaterThan(0);
});

test("German runtime displays authored goal metadata rather than a topic-only template", () => {
  const runtime = readFileSync(
    new URL(
      "../../../apps/web/public/replacements/de/grammar-runtime.js",
      import.meta.url,
    ),
    "utf8",
  );
  expect(runtime.includes("unit.canDoGoal")).toBe(true);
  expect(
    runtime.includes(
      "`Ich kann ${unit.title} in verständlichen, eigenen Sätzen passend verwenden.`",
    ),
  ).toBe(false);
});
