import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { supplementalDetailChecks } from "@grammar/content";
import { IntegratedDetailCheckCard } from "./integrated-detail-check";

test("an authored detail check exposes its question and three labelled choices", () => {
  const check = supplementalDetailChecks["a1-family"]?.listening;
  if (!check) throw new Error("A1 listening check is missing");
  const html = renderToStaticMarkup(
    <IntegratedDetailCheckCard
      check={check}
      unitId="a1-family"
      skill="listening"
      revision="test material"
      title="Family"
    />,
  );
  expect(html).toContain(check.question);
  expect(html).toContain("This checks one detail, not your language level");
  expect(html).toContain("Check detail");
  expect((html.match(/type="radio"/gu) ?? []).length).toBe(3);
  for (const option of check.options) expect(html).toContain(option.label);
});
