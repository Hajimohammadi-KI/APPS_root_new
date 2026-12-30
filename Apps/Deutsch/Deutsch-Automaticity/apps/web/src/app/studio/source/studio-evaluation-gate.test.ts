import { expect, test } from "bun:test";
import { StudioEvaluationGate } from "./studio-evaluation-gate";

for (const reason of [
  "editor change",
  "topic reset",
  "permission withdrawal",
]) {
  test(reason + " cancels the exact old evaluation but permits another", () => {
    const gate = new StudioEvaluationGate();
    const old = gate.start();
    gate.cancel();
    expect(old.signal.aborted).toBe(true);
    expect(gate.isCurrent(old)).toBe(false);
    const fresh = gate.start();
    expect(gate.finish(old)).toBe(false);
    expect(gate.isCurrent(fresh)).toBe(true);
    expect(gate.finish(fresh)).toBe(true);
  });
}

test("unchanged response finishes once and a retry supersedes an unfinished one", () => {
  const gate = new StudioEvaluationGate();
  const first = gate.start();
  expect(gate.isCurrent(first)).toBe(true);
  expect(gate.finish(first)).toBe(true);
  expect(gate.finish(first)).toBe(false);
  const retry = gate.start();
  const newest = gate.start();
  expect(retry.signal.aborted).toBe(true);
  expect(gate.finish(retry)).toBe(false);
  expect(gate.finish(newest)).toBe(true);
});
