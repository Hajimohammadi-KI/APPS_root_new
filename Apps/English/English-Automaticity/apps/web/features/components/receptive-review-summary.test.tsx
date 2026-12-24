import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import {
  RecallQuestion,
  ReceptiveReviewSummary,
} from "./receptive-review-summary";
test("two saved versions of one question have independent radio groups", () => {
  const first = {
    language: "en" as const,
    id: "same",
    revision: "same passage",
    title: "A",
    destination: "/integrated-skills",
    prompt: "Same question?",
    options: [
      { id: "a", label: "A" },
      { id: "b", label: "B" },
    ],
    correctId: "a",
  };
  const html = renderToStaticMarkup(
    <>
      <RecallQuestion question={first} fa={false} />
      <RecallQuestion question={{ ...first, correctId: "b" }} fa={false} />
    </>,
  );
  const names = [...html.matchAll(/name="([^"]+)"/gu)].map((m) => m[1]);
  expect(names).toHaveLength(4);
  expect(new Set(names).size).toBe(2);
});

test("review information describes expanding intervals without promising tomorrow every time", () => {
  const html = renderToStaticMarkup(<ReceptiveReviewSummary language="en" />);
  expect(html).toContain("interval can grow");
  expect(html).not.toContain("tomorrow's retrieval");
});
