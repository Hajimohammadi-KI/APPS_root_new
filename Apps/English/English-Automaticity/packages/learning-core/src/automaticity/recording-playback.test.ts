import { expect, test } from "bun:test";
import { recordingFileName } from "./recording-playback";

// Permit only known audio formats, even after restoring a user-supplied backup.
// Neither the original file name nor any learner identifier belongs in the copy.
test("local playback recovery derives safe names from supported audio types", () => {
  for (const [mime, expected] of [
    ["audio/webm;codecs=opus", "recording.webm"],
    ["audio/mp4; codecs=mp4a.40.2", "recording.m4a"],
    ["audio/ogg; codecs=opus", "recording.ogg"],
    ["audio/WAV", "recording.wav"],
    ["audio/x-wav", "recording.wav"],
    ["audio/mpeg", "recording.mp3"],
    ["audio/aac", "recording.aac"],
  ] as const) {
    expect(recordingFileName(mime)).toBe(expected);
  }
});

// A malformed or non-audio blob must not turn its MIME type into a file extension.
test("unknown and executable types have no local recording link", () => {
  for (const mime of [
    "",
    "text/html",
    "application/javascript",
    "image/svg+xml",
    "audio/../../unsafe",
    "audio/wav.exe",
    "constructor",
    "audio/unknown",
  ]) {
    expect(recordingFileName(mime)).toBeNull();
  }
});
