import { expect, test } from "bun:test";
import {
  localTranscriptionAssetFor,
  VerifiedLocalTranscriptionAssets,
} from "./local-transcription-asset-loader";

test("local speech assets reject remote URLs, redirects, unknown files and corrupted bytes", async () => {
  const origin = "https://deutschflow-grammar.vercel.app";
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
