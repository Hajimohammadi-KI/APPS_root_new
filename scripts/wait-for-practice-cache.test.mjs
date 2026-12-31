import { expect, test } from "bun:test";
import { runInNewContext } from "node:vm";
import { waitForPracticeCache } from "./wait-for-practice-cache.mjs";

for (const [language, prefix] of [
  ["en", "english-automaticity-web-"],
  ["de", "deutschflow-web-"],
]) {
  test(`${language} offline check waits for the current worker and all three practice files`, async () => {
    const active = { state: "activated" };
    const registration = { active, installing: null, waiting: null };
    const serviceWorker = {
      controller: active,
      getRegistration: async () => registration,
    };
    const name = prefix + "new";
    let staging = true;
    const ready = new Set();
    const caches = {
      has: async (key) => staging && key === name + "-install-stage",
      // A lookup without a cache name would find an older complete copy.
      match: async (path, options) => {
        if (!options?.cacheName) return { ok: true };
        if (options.cacheName === name && ready.has(path)) return { ok: true };
      },
    };
    const page = {
      evaluate: (fn, input) =>
        runInNewContext(`(${fn})`, { navigator: { serviceWorker }, caches })(
          input,
        ),
    };
    const check = {
      poll: (read) => ({
        async toBe(expected) {
          expect(expected).toBe(true);
          expect(await read()).toBe(false);
          staging = false;
          ready.add("/practice");
          ready.add("/learning-core/practice.js");
          expect(await read()).toBe(false);
          ready.add(`/learning-core/curriculum-${language}.json`);
          staging = true;
          expect(await read()).toBe(false);
          staging = false;
          registration.waiting = {};
          expect(await read()).toBe(false);
          registration.waiting = null;
          active.state = "activating";
          expect(await read()).toBe(false);
          active.state = "activated";
          expect(await read()).toBe(true);
        },
      }),
    };
    await waitForPracticeCache(page, check, language, "new");
    expect(ready.size).toBe(3);
  });
}
