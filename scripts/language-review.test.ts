import { test, expect } from "bun:test";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { makePronunciationSheet } from "../shared/learning-core/src/review-sheet";
import { makeStandardReview } from "../shared/learning-core/src/standard-review";

test("W26 local audit binds the model and both responses without emitting private fields", async () => {
  const folder = await mkdtemp(join(tmpdir(), "cohort-test-"));
  const invoke = (...args: string[]) =>
    Bun.spawnSync(
      [process.execPath, join(import.meta.dir, "language-review.ts"), ...args],
      { cwd: folder, stdout: "pipe", stderr: "pipe" },
    );
  try {
    const modelSha256 = createHash("sha256").update("test-only").digest("hex");
    const language = "de",
      sourceUrl = "https://example.org/study";
    const input = {
      language,
      intendedWords: "ein Test",
      audioBase64: "AAAA",
      audioMime: "audio/webm",
      focus: "Laut",
    } as const;
    const packet = await makePronunciationSheet(input);
    if (!packet) throw Error("missing form");
    const id = /data-id="([a-f0-9]+)"/u.exec(packet)?.[1];
    const rating = (reviewer: string) =>
      JSON.stringify({
        format: "language-review-v1",
        kind: "speech",
        language,
        reviewer,
        independent: true,
        exposure: "played",
        qualification: "test only",
        rows: [
          {
            id,
            verdict: "clear",
            observation: "private test note",
            next: "test response",
          },
        ],
      });
    const record = {
      form: "form.html",
      first: "01.json",
      second: "02.json",
      consent: true,
      speakerId: "F01",
      modelSha256,
      group: "fa",
      split: "calibration",
      adjudication: "correct",
      score: 0.11,
    };
    const save = (file: string, data: string) =>
      writeFile(join(folder, file), data);
    const config = (form: string) =>
      save(
        "batch.json",
        JSON.stringify({
          language,
          model: "test.bin",
          modelSha256,
          sourceUrl,
          records: [{ ...record, form }],
        }),
      );
    await Promise.all([
      save(record.form, packet),
      save(record.first, rating("A1")),
      save(record.second, rating("B2")),
      save("test.bin", "test-only"),
      config(record.form),
    ]);
    const check = invoke("calibrate", "batch.json");
    expect(check.exitCode).toBe(0);
    expect(JSON.parse(check.stdout.toString())).toMatchObject({
      language,
      submitted: 1,
      missing: 199,
      readyForProduction: false,
    });
    expect(check.stdout.toString()).not.toMatch(
      /F01|audio:|private test|A1|B2/,
    );
    expect(
      JSON.parse(
        invoke(
          "audit",
          record.form,
          record.first,
          record.second,
        ).stdout.toString(),
      ),
    ).toMatchObject({ language, agreed: 1 });
    await config("../form.html");
    expect(invoke("calibrate", "batch.json").exitCode).not.toBe(0);
    await config(record.form);
    await save("test.bin", "changed");
    expect(invoke("calibrate", "batch.json").exitCode).not.toBe(0);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}, 20000);

test("W32 each external review set has six original prompts per level, no preset answers", async () => {
  const folder = await mkdtemp(join(tmpdir(), "review-test-"));
  try {
    expect(
      Bun.spawnSync([
        process.execPath,
        join(import.meta.dir, "language-review.ts"),
        "generate",
        folder,
      ]).exitCode,
    ).toBe(0);
    for (const name of ["English", "German"]) {
      const html = await Bun.file(join(folder, name + "-C1-C2.html")).text();
      // The offline form should be identical whichever export path teachers use.
      const expected = await makeStandardReview(
        name === "English" ? "en" : "de",
      );
      expect(html === expected).toBe(true);
      for (const level of ["C1", "C2"])
        expect(html.split(" · " + level + "</h2>").length - 1).toBe(6);
      expect(html.includes(" checked")).toBe(false);
      expect(
        new Set(
          [...html.matchAll(/<article data-id="([a-f0-9]+)"/gu)].map(
            (m) => m[1],
          ),
        ).size,
      ).toBe(12);
    }
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
