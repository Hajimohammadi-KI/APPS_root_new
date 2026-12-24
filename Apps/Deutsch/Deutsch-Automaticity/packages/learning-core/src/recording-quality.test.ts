import { test, expect } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { validateLocalPronunciationSamples } from "./pronunciation-assessment";
import * as quality from "./recording-quality";

function wav(path: URL) {
  const bytes = readFileSync(path);
  expect(bytes.readUInt16LE(22)).toBe(1);
  expect(bytes.readUInt32LE(24)).toBe(16000);
  expect(bytes.readUInt16LE(34)).toBe(16);
  const start = bytes.indexOf("data") + 8;
  return Float32Array.from(
    { length: bytes.readUInt32LE(start - 4) / 2 },
    (_, i) => bytes.readInt16LE(start + i * 2) / 32768,
  );
}
const signal = (count = 16000) =>
  Float32Array.from(
    { length: count },
    (_, i) => 0.18 * Math.sin(i * 0.086) * (0.6 + 0.4 * Math.sin(i * 0.002)),
  );
test("the phoneme worker refuses DC, steady tones, noise, clipped, faint and transient signals before inference", () => {
  let seed = 970;
  const noise = Float32Array.from({ length: 16000 }, (_, i) => {
    seed = (seed * 16807) % 2147483647;
    return (0.3 + 0.1 * Math.sin(i * 0.002)) * (seed / 2147483647 - 0.5);
  });
  for (const samples of [
    new Float32Array(16000).fill(0.25),
    Float32Array.from({ length: 16000 }, (_, i) => 0.2 * Math.sin(i * 0.086)),
    noise,
    signal(640),
    signal().map((v) => Math.max(-1, Math.min(v * 45, 1))),
    signal().map((v) => v * 0.0001),
    signal().map((v, i) => (i < 500 ? v : 0)),
  ]) {
    expect(() => validateLocalPronunciationSamples(samples, 16000)).toThrow();
  }
});
test("isolated peaks do not invalidate a take and quiet edges are excluded from internal replay markers", () => {
  const samples = new Float32Array(16000 * 4);
  samples.set(signal(9600), 8000);
  samples.set(signal(16000), 32000);
  samples[10900] = 1;
  const result = quality.recordingQuality(samples, 16000);
  expect(result?.issue).toBeNull();
  expect(result?.gaps).toEqual([{ start: 1.1, end: 2 }]);
  expect(result?.score).toBeNull();
  expect(result?.activeSeconds).toBeCloseTo(1.6, 1);
  expect(
    quality.recordingQuality(new Float32Array(16000).fill(0.25), 16000)?.issue,
  ).toBe("quiet");
  expect(quality.recordingQuality(signal().fill(NaN), 16000)).toBeNull();
  expect(quality.recordingQuality(signal(), 0)).toBeNull();
});
test("all bundled public human clips from both languages and all CEFR levels can be reviewed without a grade", () => {
  const root = [
    new URL("../browser/human-speech/", import.meta.url),
    new URL(
      "../../../apps/web/public/learning-core/human-speech/",
      import.meta.url,
    ),
  ].find((u) => existsSync(u));
  if (!root) throw Error("Missing speech fixtures");
  for (const lang of ["en", "de"]) {
    const dir = new URL(lang + "/", root);
    const levels = new Set<string>();
    for (const file of readdirSync(dir).filter((name) =>
      name.endsWith(".wav"),
    )) {
      const samples = wav(new URL(file, dir));
      const result = quality.recordingQuality(samples, 16000);
      expect(result?.issue, lang + "/" + file).toBeNull();
      expect(result?.score).toBeNull();
      if (samples.length <= 480000)
        expect(validateLocalPronunciationSamples(samples, 16000)).toBe(
          samples.length / 16,
        );
      levels.add(file.slice(0, 2));
    }
    expect([...levels].sort()).toEqual(["a1", "a2", "b1", "b2", "c1", "c2"]);
  }
});
