import { test, expect } from "bun:test";
import { makePronunciationSheet } from "./review-sheet";
import { compareTeacherReviews } from "./review-results";
const sample = {
  language: "en" as const,
  intendedWords: "hello",
  focus: "stress",
  audioBase64: "AAAA",
  audioMime: "audio/webm",
};
test("W26 assessment requires the actual audio, a specific target and an explicit, undecided rating", async () => {
  const html = await makePronunciationSheet(sample);
  expect(html).toContain("data:audio/webm;base64,AAAA");
  expect(html).toContain("No automatic pronunciation grade");
  expect(html).toContain('value="uncertain"');
  expect(html).not.toContain(" checked");
  expect(html).toContain('value="unusable"');
  expect(html).toContain("default-src 'none'");
  expect(html).toContain("form-action 'none'");
  expect(html).not.toMatch(/localStorage|fetch\(|https?:\/\//);
  expect(
    await makePronunciationSheet({ ...sample, intendedWords: "   " }),
  ).toBeNull();
  expect(
    await makePronunciationSheet({ ...sample, audioMime: "text/html" }),
  ).toBeNull();
  const injected = await makePronunciationSheet({
    ...sample,
    language: "de",
    focus: "<img src=x onerror=alert(1)>",
    intendedWords: "</script><script>1</script>",
  });
  expect(injected).toContain("Aussprache");
  expect(injected).not.toContain("<img");
  expect(injected?.match(/<script\b/g)).toHaveLength(1);
  const id = (s: string | null) => s?.match(/data-id="([a-f0-9]{64})"/)?.[1];
  expect(id(html)).toBeDefined();
  expect(id(html)).not.toBe(
    id(await makePronunciationSheet({ ...sample, audioBase64: "BAAA" })),
  );
  expect(id(html)).not.toBe(
    id(await makePronunciationSheet({ ...sample, intendedWords: "halo" })),
  );
});
const judgment = {
  id: "e".repeat(64),
  verdict: "concern",
  observation: "last sound",
  next: "compare the endings",
};
const response = {
  format: "language-review-v1",
  kind: "speech",
  language: "de",
  reviewer: "T01",
  qualification: "German teacher",
  independent: true,
  rows: [judgment],
};
test("W26 a second filename or an uncertain judgment cannot manufacture an agreement", () => {
  const second = { ...response, reviewer: "T02" };
  expect(compareTeacherReviews(response, second)).toMatchObject({
    agreed: 1,
    unresolved: 0,
    readyForProduction: false,
  });
  for (const verdict of ["uncertain", "unusable", "clear"]) {
    expect(
      compareTeacherReviews(response, {
        ...second,
        rows: [{ ...judgment, verdict }],
      }).unresolved,
    ).toBe(1);
  }
  for (const changed of [
    { reviewer: "t01" },
    { language: "en" },
    { independent: false },
    { rows: [{ ...judgment, id: "c".repeat(64) }] },
    { rows: [judgment, judgment] },
    { rows: [{ ...judgment, verdict: "approved" }] },
    { rows: [{ ...judgment, next: " " }] },
  ]) {
    expect(() =>
      compareTeacherReviews(response, { ...second, ...changed }),
    ).toThrow();
  }
});

test("W32 teacher packets pin the precise level, response and optional guidance without recordings", async () => {
  const { makeDiscourseSheet } = await import("./review-sheet");
  const rows = [
    {
      level: "C1",
      text: "A small test helped. However, costs rose. <script>alert(1)</script>",
    },
    { level: "C2", text: "Consequently, they may need more funding." },
  ];
  const html = await makeDiscourseSheet("en", rows);
  expect(html).toContain("C1");
  expect(html).toContain("C2");
  expect(html).toContain('value="misleading"');
  expect(html?.match(/<article /g)).toHaveLength(2);
  expect(html).not.toContain("<audio");
  expect(html).not.toContain("<script>alert");
  expect(
    await makeDiscourseSheet("en", [{ level: "B1", text: "Trial" }]),
  ).toBeNull();
  expect(
    await makeDiscourseSheet("en", [{ level: "C2", text: " " }]),
  ).toBeNull();
  expect(await makeDiscourseSheet("de", [rows[0]!, rows[0]!])).toBeNull();
});

test("W26 matching two answers cannot substitute the wrong original case", () => {
  const expected = {
    language: "de" as const,
    kind: "speech" as const,
    ids: ["d".repeat(64)],
  };
  expect(() =>
    compareTeacherReviews(response, { ...response, reviewer: "T02" }, expected),
  ).toThrow();
});
test("W26 blank and invisible reviewer notes cannot serve as evidence", () => {
  for (const value of ["\u200b", "\u2066 \u2069", "\u0000"]) {
    expect(() =>
      compareTeacherReviews(response, {
        ...response,
        reviewer: "T02",
        rows: [{ ...judgment, observation: value }],
      }),
    ).toThrow();
  }
});
test("W26 a specific assessment requires playback evidence or the unusable option", async () => {
  const html = await makePronunciationSheet(sample);
  expect(html?.includes("audio.played")).toBeTrue();
  expect(html?.includes("data-listen")).toBeTrue();
});

test("W26 punctuation and whitespace alone cannot identify a pronunciation target", async () => {
  for (const language of ["en", "de"] as const)
    for (const intendedWords of ["...", "★", "؟", "   "])
      expect(
        await makePronunciationSheet({
          language,
          intendedWords,
          focus: "",
          audioBase64: "AAAA",
          audioMime: "audio/webm",
        }),
      ).toBeNull();
});

// Inspect the entire downloadable form, including help and validation
// messages. Only actual user-entered notes may use a different script.
test("W26 and W32 independent review packets use English or German throughout", async () => {
  const { makeStandardReview } = await import("./standard-review");
  for (const language of ["en", "de"] as const) {
    const voice = await makePronunciationSheet({ ...sample, language });
    const writing = await makeStandardReview(language);
    for (const html of [voice!, writing]) {
      expect(html).toContain('<html lang="' + language + '"');
      expect(html).not.toMatch(/lang="fa"|dir="rtl"|\p{Script=Arabic}/u);
      expect(html).toContain(
        language === "de" ? "nur die JSON-Datei" : "only the JSON file",
      );
      expect(html).toContain(
        language === "de" ? "Antworten herunterladen" : "Download answers",
      );
      expect(html).toContain("form-action 'none'");
      expect(html).not.toMatch(/localStorage|fetch\(|https?:\/\//u);
    }
    expect(writing.match(/<article /g)).toHaveLength(12);
    expect(voice).toContain("data:audio/webm;base64,AAAA");
  }
});
