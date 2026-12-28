import { test, expect } from "bun:test";
import { pairWithVote, readVote, voteSchema } from "./paired-verdict";
import { decision } from "./paired-correction";

// A real run produced contradictory reviews such as "accept incomplete". These
// must stay invalid in that run. The new protocol has only one categorical field.
test("a single vote replaces incompatible independent JSON fields", () => {
  expect(decision({ decision: "accept", reason: "incomplete" })).toBe(
    "invalid",
  );
  expect(voteSchema.required).toEqual(["decision"]);
  expect(readVote({ decision: "accept", reason: "incomplete" })).toBe(
    "invalid",
  );
  expect(readVote({ decision: "accept" })).toBe("accept");
  expect(readVote({ decision: ["accept"] })).toBe("invalid");
});

// Do not infer consent from silence. A clean unanimous verdict is still distinct
// from allowing a correction after a genuine single-field review.
test("explicit approval is required and a changed quantity still vetoes agreement", () => {
  const edit = { action: "edit", replacement: "We have 21 tickets." };
  for (const vote of [
    undefined,
    null,
    { decision: "reject" },
    { decision: "unsure" },
    { decision: "accept", reason: "unclear" },
  ]) {
    expect(
      pairWithVote("en", "We has 21 tickets.", edit, edit, vote).guarded.action,
    ).toBe("unsure");
  }
  expect(
    pairWithVote("en", "We has 21 tickets.", edit, edit, { decision: "accept" })
      .guarded.action,
  ).toBe("edit");
  expect(
    pairWithVote("en", "We has 12 tickets.", edit, edit, { decision: "accept" })
      .guarded.action,
  ).toBe("unsure");
});
