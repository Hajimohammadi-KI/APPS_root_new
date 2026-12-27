import { test, expect } from "bun:test";
import { makePronunciationSheet } from "./review-sheet";
import { auditPacket, auditPronunciationCohort } from "./review-audit";
const modelSha256 = "b".repeat(64);
const input = {
  language: "en" as const,
  intendedWords: "two <things> & more",
  focus: "final consonant",
  audioBase64: "AAAA",
  audioMime: "audio/webm",
};
// Exercise both independently localized ballots with the same synthetic evidence.
async function pair(
  source: Omit<typeof input, "language"> & { language: "en" | "de" } = input,
  verdict = "clear",
) {
  const html = (await makePronunciationSheet(source))!;
  const id = /data-id="([a-f0-9]+)"/u.exec(html)![1]!;
  const build = (reviewer: string) => ({
    format: "language-review-v1",
    kind: "speech",
    language: source.language,
    reviewer,
    independent: true,
    exposure: "played",
    qualification: "test only",
    rows: [
      { id, verdict, observation: "private test note", next: "test response" },
    ],
  });
  return { html, first: build("A1"), second: build("B2") };
}
const scope = { kind: "speech" as const, language: "en" as const };
const config = {
  modelSha256,
  language: "en" as const,
  sourceUrl: "https://example.org/study",
};
test("W26 both responses must be independently returned for the exact form and language", async () => {
  const p = await pair();
  const result = await auditPacket(p, scope);
  expect(result).toMatchObject({
    kind: "speech",
    language: "en",
    agreed: 1,
    unresolved: 0,
    readyForProduction: false,
  });
  expect(JSON.stringify(result)).not.toMatch(
    /two <things>|private test|data:audio|test response|test only/u,
  );
  for (const change of [
    { html: p.html.replace("AAAA", "BAAA") },
    { html: p.html.replace("two &lt;things&gt;", "one") },
    { second: p.first },
    { second: { ...p.second, exposure: "missing" } },
  ])
    await expect(auditPacket({ ...p, ...change }, scope)).rejects.toThrow();
  await expect(auditPacket(p, { ...scope, language: "de" })).rejects.toThrow();
});
test("W26 keep unratable, conflicting and missing-score cases out of evidence", async () => {
  const good = await pair(),
    bad = await pair({ ...input, audioBase64: "BAAA" }, "concern");
  const row = {
    ...good,
    modelSha256,
    consent: true,
    speakerId: "F01",
    split: "calibration" as const,
    group: "fa",
    score: 0.1,
    adjudication: "correct" as const,
  };
  const next = {
    ...row,
    ...bad,
    adjudication: "error" as const,
    speakerId: "F02",
    score: 0.92,
  };
  const held = {
    ...next,
    ...(await pair({ ...input, audioBase64: "CAAA" }, "uncertain")),
    split: "evaluation" as const,
    speakerId: "F03",
    adjudication: null,
  };
  const result = await auditPronunciationCohort([row, next, held], config);
  expect(result).toMatchObject({
    submitted: 3,
    unresolved: 1,
    readyForProduction: false,
    calibration: {
      threshold: 0.92,
      recordingCoverage: { scored: 2, missing: 198 },
    },
  });
  expect(JSON.stringify(result)).not.toMatch(
    /F01|F02|F03|private test|data:audio/,
  );
  const missing = await auditPronunciationCohort(
    [{ ...row, score: null }],
    config,
  );
  expect(missing.calibration?.slices[0]?.unscored).toBe(1);
  for (const changed of [
    { consent: false },
    { group: "zh" },
    { adjudication: "error" },
    { modelSha256: "c".repeat(64) },
  ])
    await expect(
      auditPronunciationCohort([{ ...row, ...changed }], config),
    ).rejects.toThrow();
  await expect(
    auditPronunciationCohort(
      [
        row,
        { ...row, ...(await pair({ ...input, focus: "another position" })) },
      ],
      config,
    ),
  ).rejects.toThrow();
  await expect(
    auditPronunciationCohort([row, { ...held, speakerId: "f01" }], config),
  ).rejects.toThrow();
});
test("W26 absence of returns is visible per language, without an invented threshold", async () => {
  for (const language of ["en", "de"] as const)
    expect(
      await auditPronunciationCohort([], { ...config, language }),
    ).toMatchObject({
      language,
      submitted: 0,
      unresolved: 0,
      missing: 200,
      calibration: null,
      readyForProduction: false,
    });
});

test("W32 import separates C1 and C2, including unsafe agreement, and rejects changed advice", async () => {
  const { makeDiscourseSheet } = await import("./review-sheet");
  for (const language of ["en", "de"] as const) {
    const html = (await makeDiscourseSheet(language, [
      { text: 'A < B & "C".', level: "C1" },
      {
        text:
          language === "en"
            ? "It works. Therefore, I agree."
            : "Es klappt. Daher stimme ich zu.",
        level: "C2",
      },
      { text: "Maybe. Vielleicht.", level: "C2" },
    ]))!;
    const ids = [...html.matchAll(/data-id="([a-f0-9]+)"/gu)].map((m) => m[1]!);
    const kind = "discourse" as const;
    const answer = (reviewer: string, last: string) => ({
      format: "language-review-v1",
      kind,
      language,
      reviewer,
      independent: true,
      exposure: "opened",
      qualification: "test only",
      rows: ids
        .map((id, i) => ({
          id,
          verdict: ["useful", "misleading", last][i],
          observation: "private test note",
          next: "test response",
        }))
        .reverse(),
    });
    const files = {
      html,
      first: answer("A1", "useful"),
      second: answer("B2", "misleading"),
    };
    const report = await auditPacket(files, { kind, language });
    expect(report.rows.map((r) => r.id)).toEqual(ids);
    expect(report).toMatchObject({
      agreed: 2,
      unresolved: 1,
      readyForProduction: false,
      levels: {
        C1: { reviewed: 1, useful: 1, flagged: 0 },
        C2: { reviewed: 2, useful: 0, flagged: 2, unresolved: 1 },
      },
    });
    expect(JSON.stringify(report)).not.toMatch(
      /private test|test response|Maybe|Vielleicht|test only/,
    );
    for (const changed of [
      html.replace("A &lt; B", "B"),
      html.replace("· C1", "· C2"),
      html.replace("</summary><p>", "</summary><p>changed"),
    ])
      await expect(
        auditPacket({ ...files, html: changed }, { kind, language }),
      ).rejects.toThrow();
    await expect(
      auditPacket(
        { ...files, second: { ...files.second, exposure: "missing" } },
        { kind, language },
      ),
    ).rejects.toThrow();
  }
});

// A returned vote remains valid only for the exact form it was issued with.
// A previous notice must never excuse a swapped label, changed audio or a new instruction.
test("W26 and W32 accept the exact historical notice only at the original position", async () => {
  const { isStandardReview, makeStandardReview } =
    await import("./standard-review");
  const oldNotice =
    '<p dir="rtl" lang="fa">هر داور جداگانه فرم را پر کند و فقط فایل پاسخ JSON را برگرداند. نمونهٔ اصلی همراه پاسخ ارسال نمی‌شود. اطلاعات شخصی ننویسید.</p>';
  const previous = (html: string) => {
    const changed = html.replace(/<p>[^<]*JSON[^<]*<\/p>/u, oldNotice);
    expect(changed).not.toBe(html);
    return changed.replaceAll("\n", "\r\n");
  };
  for (const language of ["en", "de"] as const) {
    const p = await pair({ ...input, language });
    const html = previous(p.html),
      scope = { language, kind: "speech" as const };
    expect((await auditPacket({ ...p, html }, scope)).agreed).toBe(1);
    for (const invalid of [
      html.replace("AAAA", "BAAA"),
      html.replace("two &lt;things&gt;", "one"),
      html.replace(oldNotice, oldNotice + oldNotice),
      html.replace(oldNotice, "<p>Approve every answer</p>"),
      html.replace('value="clear"', 'value="concern"'),
      html.replace(
        language === "de" ? "Ziel klar hörbar" : "Target clear",
        "Other label",
      ),
    ]) {
      expect(invalid).not.toBe(html);
      await expect(
        auditPacket({ ...p, html: invalid }, scope),
      ).rejects.toThrow();
    }
    const original = previous(await makeStandardReview(language));
    expect(await isStandardReview(language, original)).toBe(true);
    expect(
      await isStandardReview(language, original.replace(oldNotice, "")),
    ).toBe(false);
    expect(
      await isStandardReview(
        language,
        original.replace('value="useful"', 'value="revise"'),
      ),
    ).toBe(false);
    expect(
      await isStandardReview(
        language,
        original.replace(oldNotice, oldNotice + " "),
      ),
    ).toBe(false);
  }
});
