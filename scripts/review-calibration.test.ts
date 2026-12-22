import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  addIntake,
  emptyIntake,
  intakeIndex,
} from "../shared/learning-core/src/review-intake";
import { makePronunciationSheet } from "../shared/learning-core/src/review-sheet";

// Use the browser's real export format in an isolated folder so the CLI cannot
// accidentally depend on persisted learner recordings or an installed model.
async function fixture(folder: string, language: "en" | "de") {
  const save = (name: string, data: string) =>
    writeFile(join(folder, name), data);
  const modelSha256 = createHash("sha256").update("test-only").digest("hex");
  await save("model.bin", "test-only");
  let state = emptyIntake(language);
  for (const [prefix, audioBase64, verdict, split] of [
    ["F01", "QQ==", "clear", "calibration"],
    ["F02", "Qg==", "concern", "evaluation"],
  ] as const) {
    const form = (await makePronunciationSheet({
      language,
      audioBase64,
      audioMime: "audio/webm",
      intendedWords: "Private target phrase",
      focus: "Initial sound",
    }))!;
    const id = /data-id="([a-f0-9]+)"/u.exec(form)![1]!;
    const rating = (reviewer: string) =>
      JSON.stringify({
        format: "language-review-v1",
        kind: "speech",
        language,
        reviewer,
        independent: true,
        exposure: "played",
        qualification: "Speech teacher",
        rows: [
          {
            id,
            verdict,
            observation: "Private comment",
            next: "Repeat the phrase",
          },
        ],
      });
    const files = [
      new File([form], prefix + ".html"),
      new File([rating("Teacher_A")], prefix + "-1.json"),
      new File([rating("Teacher_B")], prefix + "-2.json"),
    ];
    for (const file of files) await save(file.name, await file.text());
    state = await addIntake(state, files, {
      consent: true,
      group: "fa",
      speakerId: prefix,
      split,
      adjudication: verdict === "clear" ? "correct" : "error",
    });
  }
  const draft = intakeIndex(state);
  await save("draft.json", JSON.stringify(draft));
  const config = {
    language,
    model: "model.bin",
    modelSha256,
    sourceUrl: "https://example.org/study",
    intake: "draft.json",
  };
  const invoke = async (overrides: Record<string, unknown> = {}) => {
    await save("config.json", JSON.stringify({ ...config, ...overrides }));
    return Bun.spawnSync(
      [
        process.execPath,
        join(import.meta.dir, "language-review.ts"),
        "calibrate",
        "config.json",
      ],
      { cwd: folder, stdout: "pipe", stderr: "pipe" },
    );
  };
  return { invoke, save, draft, modelSha256 };
}

for (const language of ["en", "de"] as const) {
  test(
    language + " W26 drafts retain missing scores and bind zero by sample ID",
    async () => {
      const folder = await mkdtemp(join(tmpdir(), "intake-test-"));
      try {
        const { invoke, draft, modelSha256 } = await fixture(folder, language);
        // Human agreement alone cannot establish numeric coverage for a model.
        const unscored = await invoke();
        expect(unscored.exitCode).toBe(0);
        expect(JSON.parse(unscored.stdout.toString())).toMatchObject({
          language,
          submitted: 2,
          missing: 200,
          readyForProduction: false,
          calibration: { recordingCoverage: { scored: 0 } },
        });
        // Reversed score order detects positional joins. Zero is a valid score.
        const scores = [
          { sampleId: draft.records[1]!.sampleId, modelSha256, score: 0 },
          { sampleId: draft.records[0]!.sampleId, modelSha256, score: null },
        ];
        for (const rows of [scores, scores.slice(0, 1)]) {
          const result = await invoke({ scores: rows });
          expect(result.exitCode).toBe(0);
          expect(result.stdout.toString()).not.toMatch(
            /F01|F02|Teacher_|Private|audio:/u,
          );
          const summary = JSON.parse(result.stdout.toString());
          expect(summary.missing).toBe(199);
          expect(summary.calibration.slices[0].coverage).toMatchObject({
            calibration: { correct: { total: 1, scored: 0, unusable: 1 } },
            evaluation: { error: { total: 1, scored: 1, unusable: 0 } },
          });
        }
      } finally {
        await rm(folder, { recursive: true, force: true });
      }
    },
    20000,
  );
}

test("W26 refuses mixed manifests, ambiguous scores and substituted originals", async () => {
  const folder = await mkdtemp(join(tmpdir(), "intake-test-"));
  try {
    const { invoke, draft, save, modelSha256 } = await fixture(folder, "en");
    const row = {
      sampleId: draft.records[0]!.sampleId,
      modelSha256,
      score: 0.21,
    };
    // Never ignore an unbound result or accept two sources of truth.
    for (const config of [
      { records: [] },
      { intake: undefined, records: [], scores: [row] },
      { intake: "../draft.json" },
      { language: "de" },
      { scores: {} },
      { scores: [row, row] },
      { scores: [{ ...row, sampleId: "a".repeat(64) }] },
      { scores: [{ ...row, modelSha256: "b".repeat(64) }] },
      { scores: [{ ...row, score: "0.2" }] },
      { scores: [{ ...row, score: 1.1 }] },
      { scores: [{ ...row, score: undefined }] },
    ])
      expect((await invoke(config)).exitCode).not.toBe(0);
    // A hand-edited index must not hide an alternate score source in the draft.
    await save("draft.json", JSON.stringify({ ...draft, scores: [row] }));
    expect((await invoke()).exitCode).not.toBe(0);
    await save("draft.json", JSON.stringify(draft));
    // An innocent whitespace change is still a different returned original.
    const first = draft.records[0]!.first;
    await save(first, (await Bun.file(join(folder, first)).text()) + " ");
    const changed = await invoke({ scores: [row] });
    expect(changed.exitCode).not.toBe(0);
    expect(changed.stderr.toString()).toContain("changed");

    // Withheld consent at the end must stop even the first invalid recording
    // from being inspected. File content must never appear in the error.
    await save(draft.records[0]!.form, "Private broken recording");
    const records = [draft.records[0], { ...draft.records[1], consent: false }];
    await save("draft.json", JSON.stringify({ ...draft, records }));
    const refused = await invoke();
    expect(refused.exitCode).not.toBe(0);
    expect(refused.stderr.toString()).toContain("consent");
    expect(refused.stderr.toString()).not.toContain("Private broken recording");
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}, 30000);
