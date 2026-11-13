import { expect, test } from "bun:test";
import { HUMAN_SPEECH_LESSONS } from "./human-speech";
import { VerifiedHumanSpeechAudio } from "./human-speech-audio";

const clip = HUMAN_SPEECH_LESSONS[0]!.clips[0]!;
const bytes = await Bun.file(
  new URL(
    `../../browser${clip.path.replace("/learning-core", "")}`,
    import.meta.url,
  ),
).arrayBuffer();
const origin = "https://language.example";
function memoryCache() {
  const records = new Map<string, Response>();
  return {
    records,
    match: async (url: string) => records.get(url)?.clone(),
    put: async (url: string, response: Response) => {
      records.set(url, response.clone());
    },
    delete: async (url: string) => records.delete(url),
  };
}

test("only explicit known same-origin complete GET downloads are permitted", async () => {
  let calls = 0;
  const cache = memoryCache();
  const loader = new VerifiedHumanSpeechAudio(
    origin,
    async (_input, init) => {
      calls++;
      expect(init?.method).toBe("GET");
      expect(init?.credentials).toBe("omit");
      expect(init?.body).toBeUndefined();
      expect(init?.headers).toBeUndefined();
      return new Response(bytes);
    },
    {
      open: async (name) => {
        expect(name).toBe("automaticity-human-recordings-v1");
        return cache;
      },
    },
  );
  expect(calls).toBe(0);
  for (const path of [
    "https://other.example" + clip.path,
    clip.path + "?text=private",
    "/anything.wav",
    clip.path + "#private",
  ]) {
    await expect(loader.get(path)).rejects.toThrow();
  }
  expect(calls).toBe(0);
  const result = await loader.get(clip.path);
  expect(result.bytes.byteLength).toBe(clip.bytes);
  expect(result.cached).toBe(true);
  expect((await loader.get(clip.path)).cached).toBe(true);
  expect(calls).toBe(1);
});

test("verified full cache entries play without network and poisoned cache is replaced", async () => {
  const cache = memoryCache();
  await cache.put(origin + clip.path, new Response(new Uint8Array(clip.bytes)));
  let calls = 0;
  const loader = new VerifiedHumanSpeechAudio(
    origin,
    async () => {
      calls++;
      return new Response(bytes);
    },
    { open: async () => cache },
  );
  expect((await loader.get(clip.path)).cached).toBe(true);
  expect(calls).toBe(1);
  const offline = new VerifiedHumanSpeechAudio(
    origin,
    async () => {
      throw new Error("offline");
    },
    { open: async () => cache },
  );
  expect((await offline.get(clip.path)).bytes.byteLength).toBe(clip.bytes);
});

test("partial, oversized and hash-invalid responses never become playable or cached", async () => {
  const cache = memoryCache();
  const corrupt = bytes.slice(0);
  new Uint8Array(corrupt)[100] ^= 1;
  for (const response of [
    new Response(bytes, { status: 206 }),
    new Response(new Uint8Array(clip.bytes + 1)),
    new Response(corrupt),
  ]) {
    const loader = new VerifiedHumanSpeechAudio(origin, async () => response, {
      open: async () => cache,
    });
    await expect(loader.get(clip.path)).rejects.toThrow();
  }
  expect(cache.records.size).toBe(0);
});

test("blocked or full cache permits verified playback without promising offline availability", async () => {
  for (const storage of [
    {
      open: async () => {
        throw new Error("blocked");
      },
    },
    {
      open: async () => ({
        ...memoryCache(),
        put: async () => {
          throw new Error("quota");
        },
      }),
    },
  ]) {
    const loader = new VerifiedHumanSpeechAudio(
      origin,
      async () => new Response(bytes),
      storage,
    );
    const result = await loader.get(clip.path);
    expect(result.bytes.byteLength).toBe(clip.bytes);
    expect(result.cached).toBe(false);
  }
});

test("aborted requests never fetch or cache a recording", async () => {
  let calls = 0;
  const cache = memoryCache();
  const loader = new VerifiedHumanSpeechAudio(
    origin,
    async () => {
      calls++;
      return new Response(bytes);
    },
    { open: async () => cache },
  );
  const abort = new AbortController();
  abort.abort();
  await expect(loader.get(clip.path, abort.signal)).rejects.toThrow();
  expect(calls).toBe(0);
  expect(cache.records.size).toBe(0);
});
