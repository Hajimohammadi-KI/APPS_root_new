import { expect, test } from "bun:test";
import { browserGrammarCatalog } from "./index";

test("regional standard forms are not labelled wrong in the grammar library", () => {
  const unit = browserGrammarCatalog.find(
    (row) => row.title === "Regionale Variation und Standardregister",
  )!;
  expect(unit.commonError).not.toContain("→");
  expect(unit.exercises[0]?.[0]).toContain("ausdrücklich haben");
  expect(
    unit.exercises.find(([prompt]) => prompt.includes("vor dem Gebäude"))?.[0],
  ).toContain("Präteritum");
});
