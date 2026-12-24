import { HUMAN_SPEECH_LESSONS } from "./human-speech";

interface AudioCache {
  match(url: string): Promise<Response | undefined>;
  put(url: string, response: Response): Promise<void>;
  delete(url: string): Promise<boolean>;
}
interface AudioCaches {
  open(name: string): Promise<AudioCache>;
}
type Clip = (typeof HUMAN_SPEECH_LESSONS)[number]["clips"][number];
const clips = new Map(
  HUMAN_SPEECH_LESSONS.flatMap((lesson) =>
    lesson.clips.map((clip) => [clip.path, clip] as const),
  ),
);
const CACHE = "automaticity-human-recordings-v1";
const assertActive = (signal?: AbortSignal) => {
  if (signal?.aborted)
    throw new DOMException("Audio request cancelled", "AbortError");
};

async function checkedBytes(
  response: Response,
  clip: Clip,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  assertActive(signal);
  if (response.status !== 200 || !response.body)
    throw new Error("A complete recording is required.");
  const size = response.headers.get("content-length");
  if (size !== null && Number(size) !== clip.bytes)
    throw new Error("Recording size differs from its manifest.");
  const result = new Uint8Array(clip.bytes);
  const reader = response.body.getReader();
  let offset = 0;
  const abort = () => {
    void reader.cancel().catch(() => {});
  };
  signal?.addEventListener("abort", abort, { once: true });
  try {
    while (true) {
      assertActive(signal);
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.byteLength > clip.bytes)
        throw new Error("Recording exceeds its manifest size.");
      result.set(value, offset);
      offset += value.byteLength;
    }
  } finally {
    signal?.removeEventListener("abort", abort);
    await reader.cancel().catch(() => {});
  }
  assertActive(signal);
  if (offset !== clip.bytes) throw new Error("Recording is incomplete.");
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", result));
  const sha256 = Array.from(digest, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  assertActive(signal);
  if (sha256 !== clip.sha256)
    throw new Error("Recording checksum differs from its manifest.");
  return result.buffer;
}

/** Fetches only fixed public recordings, after an explicit call. No Range requests. */
export class VerifiedHumanSpeechAudio {
  private readonly origin: string;
  constructor(
    origin: string,
    private readonly fetcher: typeof fetch = globalThis.fetch.bind(globalThis),
    private readonly storage: AudioCaches | undefined = typeof caches ===
    "undefined"
      ? undefined
      : caches,
  ) {
    const parsed = new URL(origin);
    if (
      parsed.protocol !== "https:" &&
      !(
        parsed.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname)
      )
    )
      throw new Error("A secure recording origin is required.");
    this.origin = parsed.origin;
  }
  async get(
    path: string,
    signal?: AbortSignal,
  ): Promise<{ bytes: ArrayBuffer; cached: boolean }> {
    assertActive(signal);
    const url = new URL(path, this.origin);
    const clip = clips.get(url.pathname);
    if (
      url.origin !== this.origin ||
      url.search ||
      url.hash ||
      url.username ||
      url.password ||
      !clip
    )
      throw new Error("Unknown recording request.");
    let cache: AudioCache | undefined;
    try {
      cache = await this.storage?.open(CACHE);
    } catch {
      /* Playback remains available without persistence. */
    }
    assertActive(signal);
    if (cache) {
      try {
        const saved = await cache.match(url.href);
        if (saved)
          return {
            bytes: await checkedBytes(saved, clip, signal),
            cached: true,
          };
      } catch {
        assertActive(signal);
        await cache.delete(url.href).catch(() => {});
      }
    }
    assertActive(signal);
    const response = await this.fetcher(url.href, {
      method: "GET",
      credentials: "omit",
      redirect: "error",
      cache: "no-cache",
      referrerPolicy: "no-referrer",
      ...(signal ? { signal } : {}),
    });
    if (response.url && response.url !== url.href)
      throw new Error("Recording redirected unexpectedly.");
    const bytes = await checkedBytes(response, clip, signal);
    let cached = false;
    if (cache) {
      try {
        assertActive(signal);
        await cache.put(
          url.href,
          new Response(bytes.slice(0), {
            status: 200,
            headers: {
              "content-type": "audio/wav",
              "content-length": String(clip.bytes),
            },
          }),
        );
        const saved = await cache.match(url.href);
        if (saved) {
          await checkedBytes(saved, clip, signal);
          cached = true;
        }
      } catch {
        assertActive(signal);
      }
    }
    assertActive(signal);
    return { bytes, cached };
  }
}
