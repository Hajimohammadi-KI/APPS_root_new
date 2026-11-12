/** Pinned bytes of the multilingual German speech model and its local runtime. */
export const LOCAL_TRANSCRIPTION_ASSETS = [
  {
    path: "models/onnx-community/whisper-base/config.json",
    bytes: 2243,
    sha256: "f4d0608f7d918166da7edb3e188de5ef1bfe70d9802e785d271fd88111e9cf4b",
  },
  {
    path: "models/onnx-community/whisper-base/generation_config.json",
    bytes: 3832,
    sha256: "61070cf8de25b1e9256e8e102ded49d8d24a8369ed36ef84fdf21549e68125a0",
  },
  {
    path: "models/onnx-community/whisper-base/preprocessor_config.json",
    bytes: 339,
    sha256: "a6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d",
  },
  {
    path: "models/onnx-community/whisper-base/tokenizer_config.json",
    bytes: 282682,
    sha256: "2e036e4dbacfdeb7242c7d4ec4149f4a16e86026048f94d1637e3a8ee9c6a573",
  },
  {
    path: "models/onnx-community/whisper-base/tokenizer.json",
    bytes: 2480466,
    sha256: "27fc476bfe7f17299480be2273fc0608e4d5a99aba2ab5dec5374b4482d1a566",
  },
  {
    path: "models/onnx-community/whisper-base/onnx/encoder_model_quantized.onnx",
    bytes: 23201314,
    sha256: "5862993336bf33acd23736071aae2b32261d3b1b2f37780194460d4ef974dd46",
  },
  {
    path: "models/onnx-community/whisper-base/onnx/decoder_model_merged_quantized.onnx",
    bytes: 53693315,
    sha256: "fa3ef9902734ce5ae6f9ef2bdb2ba9a6c4b5785b09f4f420ce036573dc9d090b",
  },
  {
    path: "wasm/ort-wasm-simd-threaded.asyncify.mjs",
    bytes: 53057,
    sha256: "0966b6105cd936744498aa60df7a22cbd47af3374dbc64a9ab561c08a71e3611",
  },
  {
    path: "wasm/ort-wasm-simd-threaded.asyncify.wasm",
    bytes: 26861777,
    sha256: "49871f5a4409519797e127440868a6d1923339d9185907f301a5b2a1d90af082",
  },
] as const;
export type LocalTranscriptionAsset =
  (typeof LOCAL_TRANSCRIPTION_ASSETS)[number];
export const LOCAL_TRANSCRIPTION_ASSET_CACHE =
  "german-local-transcription-pinned-v1";
