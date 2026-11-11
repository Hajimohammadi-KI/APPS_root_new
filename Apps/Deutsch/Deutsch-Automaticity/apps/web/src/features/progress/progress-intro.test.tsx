import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ProgressIntro } from "./progress-evidence";

test("progress explanation is compact and can be expanded on demand", () => {
  const html = renderToStaticMarkup(<ProgressIntro />);
  expect(html).toContain("Fortschritt &amp; Nachweise");
  expect(html).toContain("<details");
  expect(html).not.toMatch(/<details[^>]*\sopen(?:=|\s|>)/);
  expect(html).toContain("Automatische Übungssignale");
});
