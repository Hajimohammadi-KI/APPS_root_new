import { expect, test } from "bun:test";
import { shouldOpenPracticeOptions } from "./practice-journey";

test("a requested level change opens the existing options without altering saved choices", () => {
  const query = new URLSearchParams("options=1");
  expect(shouldOpenPracticeOptions(query, false)).toBe(true);
  expect(shouldOpenPracticeOptions(new URLSearchParams(), false)).toBe(false);
  expect(shouldOpenPracticeOptions(new URLSearchParams(), true)).toBe(true);
});
