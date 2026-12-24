import { test, expect } from "bun:test";
import { makePronunciationSheet } from "./review-sheet";
import { speechAudioSource } from "./speech-review-document";
import type { IntakeMeta } from "./review-intake";

// Two strings with different padding bits can decode to the same audio bytes.
// The reviewer must not be able to count them as separate recordings.
test("W26 only canonical base64 reaches either audio export", () => {
  const source = (audioBase64: string) =>
    speechAudioSource({
      language: "de",
      audioBase64,
      audioMime: "audio/webm",
      intendedWords: "Beispiel",
      focus: "",
    });
  for (const value of ["QR==", "Qf==", "QUJ=", "QUK=", "QUL="])
    expect(source(value)).toBeNull();
  for (const value of ["QQ==", "AA==", "/w==", "QUI=", "//8=", "QUJD"])
    expect(source(value)).toContain(value);
});

type Language = "en" | "de";
const declared: IntakeMeta = {
  consent: true,
  group: "fa",
  speakerId: "F01",
  split: "calibration",
  adjudication: "correct",
};
const file = (name: string, body: string) => new File([body], name);
// Build synthetic packets using the real offline form logic. No model or speech
// score can be inferred from these transport and provenance checks.
async function packet(
  language: Language,
  prefix = "s1",
  audioBase64 = "QQ==",
  left = "clear",
  right = left,
) {
  const html = (await makePronunciationSheet({
    language,
    audioBase64,
    audioMime: "audio/webm",
    intendedWords: "private target " + prefix,
    focus: "private focus",
  }))!;
  const id = /data-id="([a-f0-9]+)"/u.exec(html)![1]!;
  const response = (reviewer: string, verdict: string) =>
    JSON.stringify({
      format: "language-review-v1",
      kind: "speech",
      language,
      reviewer,
      independent: true,
      exposure: verdict === "unusable" ? "unusable" : "played",
      qualification: "private qualification",
      rows: [
        {
          id,
          verdict,
          observation: "private comment",
          next: "private follow-up",
        },
      ],
    });
  return [
    file(prefix + ".html", html),
    file(prefix + "-1.json", response("Reviewer_A", left)),
    file(prefix + "-2.json", response("Reviewer_B", right)),
  ] as const;
}

for (const language of ["en", "de"] as const) {
  test(
    language +
      " W26 consent, language, aliases and human verdicts are explicit",
    async () => {
      const { addIntake, emptyIntake, intakeSummary } =
        await import("./review-intake");
      const files = await packet(language);
      const start = emptyIntake(language);
      let read = false;
      const unopened = files.map((f) => ({
        name: f.name,
        size: f.size,
        arrayBuffer() {
          read = true;
          return f.arrayBuffer();
        },
      }));
      for (const change of [
        { consent: false },
        { group: "other" },
        { speakerId: "Full Name" },
        { speakerId: "" },
        { split: "random" },
        { adjudication: undefined },
      ]) {
        await expect(
          addIntake(start, unopened, { ...declared, ...change } as IntakeMeta),
        ).rejects.toThrow();
      }
      expect(read).toBe(false);
      await expect(
        addIntake(
          emptyIntake(language === "en" ? "de" : "en"),
          files,
          declared,
        ),
      ).rejects.toThrow("pair");
      await expect(
        addIntake(
          start,
          [files[0], files[1], file("other.json", await files[1].text())],
          declared,
        ),
      ).rejects.toThrow("pair");
      for (const verdict of ["uncertain", "unusable", "concern", "clear"]) {
        const sample = await packet(language, "one", "QQ==", "clear", verdict);
        if (verdict !== "clear")
          await expect(addIntake(start, sample, declared)).rejects.toThrow(
            "adjudication",
          );
        const pending = await addIntake(start, sample, {
          ...declared,
          adjudication: null,
        });
        expect(intakeSummary(pending)).toMatchObject({
          submitted: 1,
          unresolved: 1,
          reviewed: 0,
          missing: 200,
          readyForProduction: false,
        });
      }
      await expect(
        addIntake(start, files, { ...declared, adjudication: "error" }),
      ).rejects.toThrow("adjudication");
      expect(start.records.length).toBe(0);
    },
  );

  test(
    language + " W26 distinct audio, files and speakers are counted by split",
    async () => {
      const { addIntake, emptyIntake, intakeSummary, removeIntake } =
        await import("./review-intake");
      const first = await addIntake(
        emptyIntake(language),
        await packet(language),
        declared,
      );
      await expect(
        addIntake(first, await packet(language, "other"), declared),
      ).rejects.toThrow("duplicate");
      await expect(
        addIntake(first, await packet(language, "S1", "Qg=="), declared),
      ).rejects.toThrow("names");
      const other = await packet(language, "s2", "Qg==");
      await expect(
        addIntake(first, other, {
          ...declared,
          split: "evaluation",
          speakerId: "f01",
        }),
      ).rejects.toThrow("split");
      const twice = await addIntake(first, other, {
        ...declared,
        speakerId: "f01",
      });
      const concern = await addIntake(
        twice,
        await packet(language, "s3", "Qw==", "concern"),
        { ...declared, adjudication: "error" },
      );
      const held = await addIntake(
        concern,
        await packet(language, "s4", "RA=="),
        { ...declared, speakerId: "F02", split: "evaluation" },
      );
      expect(intakeSummary(held)).toMatchObject({
        submitted: 4,
        reviewed: 4,
        minimum: 200,
        missing: 196,
        unresolved: 0,
        calibration: {
          correct: 1,
          error: 1,
          missingCorrect: 59,
          missingError: 19,
        },
        evaluation: {
          correct: 1,
          error: 0,
          missingCorrect: 59,
          missingError: 20,
        },
        readyForProduction: false,
      });
      const removed = removeIntake(held, held.records[2]!.sampleId);
      expect(intakeSummary(removed)).toMatchObject({
        submitted: 3,
        missing: 197,
        calibration: { correct: 1, error: 0 },
      });
      expect(held.records).toHaveLength(4);
    },
  );

  test(
    language +
      " W26 resume checks exact bytes and disposition without retaining private answers",
    async () => {
      const {
        addIntake,
        emptyIntake,
        intakeIndex,
        restoreIntake,
        intakeSummary,
      } = await import("./review-intake");
      const files = await packet(language),
        other = await packet(language, "s2", "Qg==");
      const first = await addIntake(
        emptyIntake(language),
        [files[2], files[0], files[1]],
        declared,
      );
      const state = await addIntake(first, other, {
        ...declared,
        adjudication: null,
      });
      const index = intakeIndex(state);
      const originals = [...files, ...other].reverse();
      expect(
        JSON.stringify({ index, state, summary: intakeSummary(state) }),
      ).not.toMatch(/private|Reviewer_A|Reviewer_B|QQ==|data:audio|"score"/u);
      expect(index).toMatchObject({ language, format: "speech-intake-v1" });
      const restored = await restoreIntake(
        language,
        JSON.parse(JSON.stringify(index)),
        originals,
      );
      expect(intakeSummary(restored)).toEqual(intakeSummary(state));
      for (const replaced of files) {
        const changed = originals.map((f) =>
          f === replaced ? new File([f, " "], f.name) : f,
        );
        await expect(restoreIntake(language, index, changed)).rejects.toThrow(
          "changed",
        );
      }
      for (const edit of [
        { speakerId: "F03" },
        { adjudication: null },
        { split: "evaluation" },
        { consent: false },
      ]) {
        await expect(
          restoreIntake(
            language,
            {
              ...index,
              records: [{ ...index.records[0], ...edit }, index.records[1]],
            },
            originals,
          ),
        ).rejects.toThrow();
      }
      await expect(
        restoreIntake(language, index, originals.slice(1)),
      ).rejects.toThrow();
      await expect(
        restoreIntake(language, index, [...originals, files[0]]),
      ).rejects.toThrow();
      await expect(
        restoreIntake(
          language,
          { ...index, language: language === "en" ? "de" : "en" },
          originals,
        ),
      ).rejects.toThrow();
      await expect(
        addIntake(
          emptyIntake(language),
          [file("../one.html", await files[0].text()), files[1], files[2]],
          declared,
        ),
      ).rejects.toThrow("names");
      await expect(
        addIntake(
          emptyIntake(language),
          [files[0], files[1], file("answer.json", "not a JSON")],
          declared,
        ),
      ).rejects.toThrow("pair");
    },
  );
}

// A withdrawal after a saved session must never require reopening the affected voice.
test("W26 exclude a withdrawn participant before any files are requested", async () => {
  const { emptyIntake, addIntake, intakeIndex, restoreIntake } =
    await import("./review-intake");
  for (const language of ["en", "de"] as const) {
    const a = await addIntake(
      emptyIntake(language),
      await packet(language),
      declared,
    );
    const rest = await packet(language, "s2", "Qg==");
    const saved = intakeIndex(
      await addIntake(a, rest, { ...declared, speakerId: "F02" }),
    );
    expect(
      (await restoreIntake(language, saved, rest, ["f01"])).records.map(
        (r) => r.speakerId,
      ),
    ).toEqual(["F02"]);
    expect(
      (await restoreIntake(language, saved, [], ["f01", "F02"])).records,
    ).toHaveLength(0);
    await expect(
      restoreIntake(language, saved, rest, ["f01", "typo"]),
    ).rejects.toThrow("speaker");
  }
});

// The audio ID is unchanged when someone swaps the text attached to two ratings.
test("Reject relabelled speech choices on the first import", async () => {
  const { emptyIntake, addIntake } = await import("./review-intake");
  for (const language of ["en", "de"] as const) {
    const [html, a, b] = await packet(language);
    const altered = (await html.text()).replace(
      language === "en" ? "Target clear" : "Ziel klar hörbar",
      "Unusable",
    );
    await expect(
      addIntake(
        emptyIntake(language),
        [file(html.name, altered), a, b],
        declared,
      ),
    ).rejects.toThrow("pair");
  }
});
