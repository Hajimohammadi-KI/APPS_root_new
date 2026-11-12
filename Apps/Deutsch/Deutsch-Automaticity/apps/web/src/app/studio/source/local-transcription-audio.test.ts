import { expect, test } from "bun:test";
import {
  mayApplyTranscriptionDraft,
  validateTranscriptionAudio,
} from "./local-transcription-audio";

test("the German local model cannot replace explicit or subsequently edited text", () => {
  expect(
    mayApplyTranscriptionDraft({
      requestRevision: 1,
      currentRevision: 1,
      confirmedTranscript: "",
    }),
  ).toBe(true);
  expect(
    mayApplyTranscriptionDraft({
      requestRevision: 1,
      currentRevision: 2,
      confirmedTranscript: "",
    }),
  ).toBe(false);
  expect(
    mayApplyTranscriptionDraft({
      requestRevision: 1,
      currentRevision: 1,
      confirmedTranscript: "Mein Text",
    }),
  ).toBe(false);
  expect(() =>
    validateTranscriptionAudio({
      numberOfChannels: 1,
      sampleRate: 16000,
      length: 121 * 16000,
    }),
  ).toThrow();
});
