// Real browser regression; no network writes or actual learner data.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const { chromium, webkit, expect } = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
)("@playwright/test");
const base = process.argv[2] ?? "http://127.0.0.1:3210";
const origin = new URL(base).origin,
  key = "deutsch-automaticity:grammar-progress:v3";
const levels = {
  A1: "Personalpronomen und sein",
  A2: "Perfekt mit haben",
  B1: "obwohl/trotzdem",
  B2: "Konjunktiv II Vergangenheit",
  C1: "Informationsstruktur und Vorfeld",
  C2: "Regionale Variation und Standardregister",
};
let failure = 0;
for (const engine of ["chromium", "webkit"]) {
  const browser =
    engine === "chromium"
      ? await chromium.launch({ channel: "msedge", headless: true })
      : await webkit.launch({ headless: true });
  const ctx = await browser.newContext({
    viewport: { width: engine === "chromium" ? 1280 : 390, height: 900 },
    serviceWorkers: "block",
  });
  await ctx.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin &&
    ["GET", "HEAD"].includes(route.request().method()) &&
    !new URL(route.request().url()).pathname.startsWith("/api/")
      ? route.continue()
      : route.abort(),
  );
  try {
    const a = await ctx.newPage(),
      b = await ctx.newPage();
    const topics = ["Personalpronomen und sein", "haben"];
    await Promise.all(
      [a, b].map((p, i) =>
        p.goto(
          base + "/grammatik?level=A1&topic=" + encodeURIComponent(topics[i]),
        ),
      ),
    );
    for (const [i, p] of [a, b].entries()) {
      await expect(p.locator("#lessonTitle")).toHaveText(topics[i]);
      const expected = await p.evaluate(
        (title) =>
          window.GERMAN_GRAMMAR_UNITS.find(
            (x) => x.title === title && x.level === "A1",
          ).exercises[0][1],
        topics[i],
      );
      assert.ok(expected);
      await p.locator("#answerInput").fill(expected);
      if (await p.locator("#intentInput").isVisible())
        await p.locator("#intentInput").fill("معنی آزمایشی");
    }
    await Promise.all([a, b].map((p) => p.locator("#checkBtn").click()));
    await expect
      .poll(() =>
        a.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), key),
      )
      .toEqual({ "A1:Personalpronomen und sein": [0], "A1:haben": [0] });
    await a.evaluate((k) => localStorage.removeItem(k), key);
    await b.locator("#checkBtn").click();
    await expect
      .poll(() =>
        a.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), key),
      )
      .toEqual({ "A1:haben": [0] });
    console.log(
      "PASS",
      engine,
      "concurrent distinct completions and reset safety",
    );
    for (const [level, title] of Object.entries(levels)) {
      await a.goto(base + "/heute");
      await a.evaluate(
        (l) => localStorage.setItem("german-cefr-level", l),
        level,
      );
      await a.reload();
      await expect(a.locator(".activity .open").first()).toBeVisible();
      await a.locator(".activity .open").first().click();
      await expect(a.locator("#lessonTitle")).toHaveText(title);
      assert.equal(new URL(a.url()).searchParams.get("topic"), title);
    }
    console.log("PASS", engine, "six exact daily grammar topics");
  } catch (error) {
    failure++;
    console.error("FAIL", engine, error.message);
  } finally {
    await ctx.close();
    await browser.close();
  }
}
if (failure) process.exitCode = 1;
