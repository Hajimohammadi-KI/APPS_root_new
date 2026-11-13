import { expect, test } from "bun:test";
import { defaultIntegratedSupport } from "./integrated-support";

test("a listening passage starts hidden without removing the learner's option to reveal it", () => {
  expect(defaultIntegratedSupport("listening", true)).toBe(false);
  expect(defaultIntegratedSupport("reading", true)).toBe(true);
  expect(defaultIntegratedSupport("speaking", true)).toBe(true);
  expect(defaultIntegratedSupport("writing", false)).toBe(false);
});
