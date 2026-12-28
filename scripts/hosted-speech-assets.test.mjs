import { expect, test } from "bun:test";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  isolateExperimentalSpeech,
  prepareHostedSpeech,
} from "./hosted-speech-assets.mjs";

// Model a raw Git checkout and a filtered CLI upload without touching real audio.
for (const filtered of [false, true]) {
  test(`student speech assets stay separate, filtered upload = ${filtered}`, () => {
    const root = mkdtempSync(join(tmpdir(), "student-speech-"));
    const web = join(root, "apps", "web");
    const core = join(web, "public", "learning-core");
    const keep = ["practice.js", "local-phoneme/NOTICE.txt"];
    const omit = [
      "local-pronunciation-worker.js",
      "local-phoneme/assets/hama.wasm",
      "local-phoneme/assets/asr_waveform.hama",
      "local-phoneme/assets/g2p_vocab.json",
    ];
    try {
      for (const name of filtered ? keep : [...keep, ...omit]) {
        const path = join(core, name);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, name);
      }
      // Local builds and vercel dev must leave the author's working tree intact.
      prepareHostedSpeech(web, {});
      prepareHostedSpeech(web, { VERCEL: "1", VERCEL_ENV: "development" });
      for (const name of omit)
        expect(existsSync(join(core, name))).toBe(!filtered);
      // An accidental production flag on a developer machine may not move files.
      const build = { VERCEL: "1", VERCEL_ENV: "production" };
      if (filtered) prepareHostedSpeech(web, build);
      else expect(() => prepareHostedSpeech(web, build)).toThrow(/filtered/);
      // The isolated build moves the optional engine outside the public tree.
      const moved = isolateExperimentalSpeech(web);
      expect(moved.length).toBe(filtered ? 0 : 2);
      for (const name of omit) expect(existsSync(join(core, name))).toBe(false);
      for (const name of keep)
        expect(readFileSync(join(core, name), "utf8")).toBe(name);
      expect(isolateExperimentalSpeech(web)).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
