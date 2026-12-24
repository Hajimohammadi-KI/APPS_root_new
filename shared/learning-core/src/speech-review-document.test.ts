import { expect, test } from "bun:test";
import { makeSpeechReviewDocument } from "./speech-review-document";
const input = {
  language: "en" as const,
  intendedWords: "cat",
  focus: "final sound",
  audioMime: "audio/webm;codecs=opus",
  audioBase64: "AAAA",
};
test("a human review packet embeds only the selected original audio and explicit notes without a grade", () => {
  const html = makeSpeechReviewDocument(input)!;
  expect(html).toContain("data:audio/webm;base64,AAAA");
  expect(html).toContain("cat");
  expect(html).toContain("final sound");
  expect(html).toContain("No automatic pronunciation grade");
  expect(html).toContain("داور انسانی");
  expect(html).toContain("تکیه");
  expect(html).not.toContain("localStorage");
  expect(html).not.toContain("<script");
});
test("notes cannot inject markup and audio cannot reference an external URL or unsupported data", () => {
  const html = makeSpeechReviewDocument({
    ...input,
    intendedWords: "</textarea><script>alert(1)</script>",
    focus: '<img src="https://example.test/collect">',
  })!;
  expect(html).not.toContain("<script>");
  expect(html).not.toContain("<img");
  expect(html).toContain("&lt;script&gt;");
  expect(
    makeSpeechReviewDocument({
      ...input,
      audioBase64: "https://example.test/audio",
    }),
  ).toBeNull();
  expect(
    makeSpeechReviewDocument({ ...input, audioMime: "text/html" }),
  ).toBeNull();
  expect(makeSpeechReviewDocument({ ...input, audioBase64: "" })).toBeNull();
});
