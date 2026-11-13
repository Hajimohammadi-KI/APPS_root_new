import { expect, test } from "bun:test";
import { previousIntegratedResponses } from "./integrated-history";

test("earlier responses remain readable without becoming evidence for revised material", () => {
  const responses = {
    "a1-family:listening:understand": "  My earlier answer.\n",
    "a1-family:listening:recall": "",
  };
  const original = JSON.stringify(responses);
  const earlier = previousIntegratedResponses(
    { id: "a1-family", contentRevision: "content-20261113" },
    "listening",
    [
      { stage: "understand", title: "1. Understand" },
      { stage: "recall", title: "3. Recall" },
    ],
    responses,
  );
  expect(earlier).toEqual([
    { title: "1. Understand", text: "  My earlier answer.\n" },
    { title: "3. Recall", text: "" },
  ]);
  expect(JSON.stringify(responses)).toBe(original);
  expect(
    previousIntegratedResponses(
      { id: "a1-family" },
      "listening",
      [{ stage: "understand", title: "1. Understand" }],
      responses,
    ),
  ).toEqual([]);
});

test("a second revision keeps responses to the first revision visible without reusing active responses", () => {
  const responses = {
    "c2-multisource:reading:understand:content-20261113":
      "My first-revision response.",
    "c2-multisource:reading:understand:content-20261113b":
      "My current response.",
  };
  const before = JSON.stringify(responses);
  const earlier = previousIntegratedResponses(
    { id: "c2-multisource", contentRevision: "content-20261113b" },
    "reading",
    [{ stage: "understand", title: "Understand" }],
    responses,
  );
  expect(earlier.map((row) => row.text)).toEqual([
    "My first-revision response.",
  ]);
  expect(JSON.stringify(responses)).toBe(before);
});
