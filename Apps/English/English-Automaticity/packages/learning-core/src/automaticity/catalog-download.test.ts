import { test, expect } from "bun:test";
import { loadCurriculumPack } from "./overview";
import { syncLegacyPracticeInBrowser } from "./legacy";

// Measure the two home consumers together in one isolated browser-like
// environment. A rejected or wrong-language response must be retried.
test("R04/R14 history and Home share one validated catalog per language", async () => {
  const names = ["window", "localStorage", "fetch"] as const;
  const prior = Object.getOwnPropertyDescriptors(globalThis);
  const restore = () => {
    for (const name of names) {
      const original = prior[name];
      if (original) Object.defineProperty(globalThis, name, original);
      else Reflect.deleteProperty(globalThis, name);
    }
  };
  const counts = { en: 0, de: 0 };
  let loaded = 0;
  const host = new EventTarget();
  host.addEventListener("automaticity-history-updated", () => loaded++);
  try {
    Object.defineProperties(globalThis, {
      window: { configurable: true, value: host },
      // No learner history is written by a catalog refresh.
      localStorage: { configurable: true, value: { getItem: () => null } },
      fetch: {
        configurable: true,
        value: async (path: string) => {
          const language = path.endsWith("-de.json") ? "de" : "en";
          counts[language]++;
          if (counts[language] === 1)
            return language === "de"
              ? Response.json({ language: "en", units: [] })
              : new Response("", { status: 503 });
          return Response.json({ language, units: [] });
        },
      },
    });
    for (const language of ["en", "de"] as const) {
      const initial = await Promise.allSettled([
        loadCurriculumPack(language),
        syncLegacyPracticeInBrowser(language),
      ]);
      expect(initial.map((x) => x.status)).toEqual(["rejected", "rejected"]);
      expect(counts[language]).toBe(1);
      const [pack, history] = await Promise.all([
        loadCurriculumPack(language),
        syncLegacyPracticeInBrowser(language),
      ]);
      expect(history.imported).toBe(0);
      expect(pack.language).toBe(language);
      expect(await loadCurriculumPack(language)).toBe(pack);
      expect(counts[language]).toBe(2);
    }
    expect(loaded).toBe(2);
    // A replacement browser window must have its own download. An old
    // page's curriculum should not become the next page's empty notebook.
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: new EventTarget(),
    });
    for (const language of ["en", "de"] as const) {
      await loadCurriculumPack(language);
      expect(counts[language]).toBe(3);
    }
  } finally {
    restore();
  }
});
