import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ContextVocabulary } from "./context-vocabulary";
test("lesson vocabulary is interactive and offers contextual retrieval with saved learner notes", () => {
  const html = renderToStaticMarkup(
    <ContextVocabulary
      language="en"
      sourceId="c2-multisource"
      destination="/integrated-skills?unit=c2-multisource"
      text="We need evidence to corroborate that account."
      words={["corroborate", "unlistedword"]}
    />,
  );
  expect(html).toContain("<summary");
  expect(html).toContain("corroborate");
  expect(html).toContain("unlistedword");
  expect(html).toContain("collocation");
  expect(html).toContain("textarea");
  expect(html).toContain("radio");
  expect(html).not.toContain("pronunciationScore");
});
