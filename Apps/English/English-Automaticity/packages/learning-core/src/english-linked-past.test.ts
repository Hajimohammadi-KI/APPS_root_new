import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
const review = (response: string) =>
  buildCorrectionFeedback({
    language: "en",
    response,
    openWriting: true,
    supportLanguage: "en",
    verdict: "not_assessed",
  }).correction;
const cases = [
  [
    "Although the weather was bad, but we decide to go out yesterday.",
    "Although the weather was bad, we decided to go out yesterday.",
  ],
  [
    "Although the concert was cancelled, we walk home last night.",
    "Although the concert was cancelled, we walked home last night.",
  ],
  [
    "Not only the committee rejected the plan, but it also refuse to explain why.",
    "Not only did the committee reject the plan, but it also refused to explain why.",
  ],
  [
    "Not only the board approved the budget, but it also refuse to discuss changes.",
    "Not only did the board approve the budget, but it also refused to discuss changes.",
  ],
  [
    "The evidence presented by the two witnesses were inconsistent and fail to support the original claim.",
    "The evidence presented by the two witnesses was inconsistent and failed to support the original claim.",
  ],
  [
    "The information provided by several employees were inaccurate and fail to support the report.",
    "The information provided by several employees was inaccurate and failed to support the report.",
  ],
  [
    "Neither the report nor the documents was available when the hearing begin yesterday.",
    "Neither the report nor the documents were available when the hearing began yesterday.",
  ],
  [
    "Neither the invoice nor the files was ready when the meeting start last week.",
    "Neither the invoice nor the files were ready when the meeting started last week.",
  ],
  [
    "No sooner had we reach the station than the last train leave.",
    "No sooner had we reached the station than the last train left.",
  ],
  [
    "No sooner had she finish the report than the manager arrive.",
    "No sooner had she finished the report than the manager arrived.",
  ],
];
for (const [draft, expected] of cases) {
  test("linked past repairs / " + draft, () =>
    expect(review(draft!)).toBe(expected),
  );
  test("linked past preserves / " + expected, () =>
    expect(review(expected!)).toBeNull(),
  );
}
for (const correct of [
  "Although the weather was bad, we decide to go out on Fridays.",
  "Not only the committee rejected the plan, but the council rejected it too.",
  "The information provided by several employees is useful and helps the team.",
  "Neither the reports nor the document was available when the meeting started yesterday.",
  "No sooner had they arrived than the train left.",
])
  test("linked past contrast / " + correct, () =>
    expect(review(correct)).toBeNull(),
  );
