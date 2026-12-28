import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const { chromium } = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
)("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["en", "de"]) {
    const page = await browser.newPage({ serviceWorkers: "block" });
    await page.route("**/*", (route) =>
      route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
    );
    await page.goto("http://127.0.0.1:3205/");
    await page.addScriptTag({
      path: resolve(root, "shared/learning-core/browser/automaticity-v2.js"),
    });
    const result = await page.evaluate(async (language) => {
      const stateKey =
        language === "en"
          ? "grammar-automaticity:v27"
          : "GrammarAutomaticityV11_de";
      const example = JSON.stringify({ draft: "synthetic" });
      localStorage.setItem(stateKey, example);
      const preserve = () =>
        window.AutomaticityV2.preserveLegacyStateDurable(
          { storage: localStorage, indexedDB },
          language,
          new Date().toISOString(),
        );
      const starts = await Promise.allSettled(
        Array.from({ length: 8 }, preserve),
      );
      const snapshot = await preserve();
      return {
        failures: starts.filter((item) => item.status === "rejected").length,
        writes: starts.filter(
          (item) =>
            item.status === "fulfilled" && item.value.status === "saved",
        ).length,
        snapshot,
        preserved: localStorage.getItem(stateKey) === example,
      };
    }, language);
    assert.deepEqual(result, {
      failures: 0,
      writes: 1,
      snapshot: { status: "already_saved", keys: 1 },
      preserved: true,
    });
    console.log(language, "One immutable snapshot, no failed starts.");
    await page.close();
  }
} finally {
  await browser.close();
}
