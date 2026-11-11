import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { persianRouteGuide } from "@automaticity/learning-core/automaticity";
import { PersianRouteHelp } from "./persian-route-help";

test("Persian route help starts collapsed and preserves all guidance and its next action", () => {
  const guide = persianRouteGuide("/", "en");
  if (!guide) throw new Error("Missing home guidance");
  const html = renderToStaticMarkup(<PersianRouteHelp guide={guide} />);
  expect(html).toMatch(/^<details\b/);
  expect(html).not.toMatch(/<details[^>]*\sopen(?:\s|=|>)/);
  expect(html).toContain("<summary");
  expect(html).toContain('lang="fa"');
  expect(html).toContain('dir="rtl"');
  for (const step of guide.steps) expect(html).toContain(step);
  expect(html).toContain('href="/practice"');
});
