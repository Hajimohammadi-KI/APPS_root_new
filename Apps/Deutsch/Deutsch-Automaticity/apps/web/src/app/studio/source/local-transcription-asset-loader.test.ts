import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  localTranscriptionAssetFor,
  VerifiedLocalTranscriptionAssets,
} from "./local-transcription-asset-loader";

test("local speech assets reject remote URLs, redirects, unknown files and corrupted bytes", async () => {
  const origin = "https://deutsch-automaticity-learn.vercel.app";
  const path =
    "/local-transcription/models/onnx-community/whisper-base/config.json";
  expect(localTranscriptionAssetFor(path, origin).asset.bytes).toBe(2243);
  expect(() =>
    localTranscriptionAssetFor(`https://other.example${path}`, origin),
  ).toThrow();
  expect(() => localTranscriptionAssetFor(`${path}?cache=1`, origin)).toThrow();
  expect(() =>
    localTranscriptionAssetFor("/local-transcription/models/unpinned", origin),
  ).toThrow();
  const corrupt = new Response(new Uint8Array(2243), { status: 200 });
  Object.defineProperty(corrupt, "url", { value: origin + path });
  const fakeFetch: typeof fetch = Object.assign(async () => corrupt, {
    preconnect: fetch.preconnect,
  });
  const loader = new VerifiedLocalTranscriptionAssets(
    origin,
    fakeFetch,
    undefined,
  );
  await expect(loader.get(path)).rejects.toThrow(/checksum/u);
});

test("pinned asset reads report actual bytes without weakening integrity checks", async () => {
  const origin = "https://deutsch-automaticity-learn.vercel.app";
  const path =
    "/local-transcription/models/onnx-community/whisper-base/config.json";
  const bytes = readFileSync(
    new URL(`../../../../public${path}`, import.meta.url),
  );
  const response = new Response(bytes, { status: 200 });
  Object.defineProperty(response, "url", { value: origin + path });
  const fakeFetch: typeof fetch = Object.assign(async () => response, {
    preconnect: fetch.preconnect,
  });
  const progress: number[] = [];
  const loader = new VerifiedLocalTranscriptionAssets(
    origin,
    fakeFetch,
    undefined,
    (_path, loaded) => progress.push(loaded),
  );
  await loader.get(path);
  expect(progress.length).toBeGreaterThan(0);
  expect(progress.at(-1)).toBe(bytes.length);
});
