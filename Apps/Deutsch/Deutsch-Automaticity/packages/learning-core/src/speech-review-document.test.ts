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
  // Both course files must work without the learner's Persian support UI.
  expect(html).toContain("Reviewer");
  expect(html).toContain("Word stress");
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

// Check the printable packet separately. It has no application locale or
// network connection to translate an incomplete export after download.
test("W26 printable review follows only the course and keeps each manual field", () => {
  for (const language of ["en", "de"] as const) {
    const html = makeSpeechReviewDocument({ ...input, language })!;
    expect(html).toContain('<html lang="' + language + '" dir="ltr">');
    expect(html).not.toMatch(/\p{Script=Arabic}|lang="fa"|dir="rtl"/u);
    expect(html).toContain(
      language === "de"
        ? "Keine automatische Aussprachebewertung"
        : "No automatic pronunciation grade",
    );
    expect(html).toContain(language === "de" ? "Wortakzent" : "Word stress");
    expect(html.match(/<textarea\b/gu)).toHaveLength(6);
    expect(html).toContain('name="viewport"');
    expect(html).not.toMatch(/<script|localStorage|https?:\/\//u);
  }
  // An explicit user note is content. Keep it unchanged and isolated.
  expect(
    makeSpeechReviewDocument({ ...input, focus: "تکیه روی کدام بخش است؟" }),
  ).toContain('<p dir="auto">تکیه روی کدام بخش است؟</p>');
});
