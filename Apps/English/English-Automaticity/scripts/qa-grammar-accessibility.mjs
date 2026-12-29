// Run with node; serves only local assets and uses an isolated synthetic profile.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { chromium } from "@playwright/test";
const publicDir = resolve(import.meta.dirname, "../apps/web/public");
const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const file = resolve(
    publicDir,
    path === "/grammar" ? "replacements/en/grammar.html" : path.slice(1),
  );
  if (!file.startsWith(publicDir + sep)) {
    res.writeHead(403);
    return res.end();
  }
  try {
    res.setHeader(
      "content-type",
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".json": "application/json",
      }[extname(file)] || "application/octet-stream",
    );
    res.end(await readFile(file));
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      serviceWorkers: "block",
    });
    await context.route("**/*", (r) =>
      r
        .request()
        .url()
        .startsWith(base + "/")
        ? r.continue()
        : r.abort(),
    );
    const page = await context.newPage();
    await page.goto(base + "/grammar");
    await page.locator("#answerInput").waitFor({ state: "visible" });
    assert.equal(await page.locator("h1").count(), 1);
    assert.equal(await page.locator("h1").innerText(), "Verb be: am/is/are");
    await page.keyboard.press("Tab");
    assert.equal(
      await page.evaluate(() => document.activeElement?.textContent?.trim()),
      "Skip to main content",
    );
    await page.keyboard.press("Enter");
    assert.equal(
      await page.evaluate(() => document.activeElement?.id),
      "grammar-main",
    );
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
      0,
    );
    console.log(`PASS ${width}px heading and skip navigation`);
    await context.close();
  }
  // Distinct completed tasks in one browser profile must survive two tabs.
  const progressContext = await browser.newContext({ serviceWorkers: "block" });
  await progressContext.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(base + "/")
      ? r.continue()
      : r.abort(),
  );
  const tabA = await progressContext.newPage(),
    tabB = await progressContext.newPage();
  await tabA.goto(
    base + "/grammar?topic=" + encodeURIComponent("Verb be: am/is/are"),
  );
  await tabB.goto(
    base + "/grammar?topic=" + encodeURIComponent("Subject pronouns"),
  );
  for (const [tab, answer] of [
    [tabA, "I agree."],
    [tabB, "She works here."],
  ]) {
    await tab.locator("#answerInput").fill(answer);
    await tab.locator("#checkBtn").click();
    await tab.locator("#feedback.good").waitFor({ state: "visible" });
    await tab.waitForFunction(
      () => !document.querySelector("#nextBtn").disabled,
    );
  }
  const completed = await tabB.evaluate(
    () =>
      JSON.parse(
        localStorage.getItem("english-automaticity:grammar-progress:v2"),
      ).completed,
  );
  assert.ok(
    completed.includes("A1::Verb be: am/is/are::0"),
    "First tab's completion was lost",
  );
  assert.ok(
    completed.includes("A1::Subject pronouns::0"),
    "Second tab's completion was lost",
  );
  // Reset/import must not repopulate stale completion keys from another tab.
  await tabB.evaluate(() =>
    localStorage.removeItem("english-automaticity:grammar-progress:v2"),
  );
  await tabA.locator("#checkBtn").click();
  await tabA.waitForFunction(() =>
    JSON.parse(
      localStorage.getItem("english-automaticity:grammar-progress:v2") || "{}",
    ).completed?.includes("A1::Verb be: am/is/are::0"),
  );
  const afterReset = await tabA.evaluate(
    () =>
      JSON.parse(
        localStorage.getItem("english-automaticity:grammar-progress:v2"),
      ).completed,
  );
  assert.deepEqual(afterReset, ["A1::Verb be: am/is/are::0"]);
  // Start from an empty record and issue both valid submissions together.
  await tabB.evaluate(() =>
    localStorage.removeItem("english-automaticity:grammar-progress:v2"),
  );
  await Promise.all([
    tabA.locator("#checkBtn").click(),
    tabB.locator("#checkBtn").click(),
  ]);
  await tabB.waitForFunction(
    () =>
      JSON.parse(
        localStorage.getItem("english-automaticity:grammar-progress:v2") ||
          "{}",
      ).completed?.length === 2,
  );
  const closeTiming = await tabB.evaluate(
    () =>
      JSON.parse(
        localStorage.getItem("english-automaticity:grammar-progress:v2"),
      ).completed,
  );
  assert.deepEqual(
    new Set(closeTiming),
    new Set(["A1::Verb be: am/is/are::0", "A1::Subject pronouns::0"]),
  );
  await tabB.evaluate(() =>
    localStorage.setItem(
      "english-automaticity:grammar-progress:v2",
      "{corrupt",
    ),
  );
  await tabA.locator("#checkBtn").click();
  await tabA.locator("#feedback.bad").waitFor({ state: "visible" });
  assert.equal(
    await tabA.evaluate(() =>
      localStorage.getItem("english-automaticity:grammar-progress:v2"),
    ),
    "{corrupt",
  );
  await progressContext.close();
  console.log("PASS both tabs retain distinct completed tasks");
  // Daily links must select the exact canonical topic, not a shorter prefix.
  const links = await browser.newContext({ serviceWorkers: "block" });
  await links.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(base + "/")
      ? r.continue()
      : r.abort(),
  );
  const cases = [
    ["B1", "Present perfect vs past simple", "Present perfect vs past simple"],
    ["B1", "Past continuous vs past simple", "Past continuous vs past simple"],
    [
      "B1",
      "Present perfect: just, yet, still, already",
      "Present perfect: just, yet, still, already",
    ],
    ["B2", "Past perfect continuous", "Past perfect continuous"],
    [
      "A2",
      "Present simple and everyday routines",
      "Present simple vs continuous",
    ],
    ["B2", "Conditionals and precise explanations", "Mixed conditionals"],
    ["C1", "Advanced clause control", "Complex relative clauses"],
    ["C2", "Nuanced register and style", "Style shifting"],
    ["unknown", "Past perfect continuous", "Past perfect continuous"],
  ];
  for (const [level, topic, expected] of cases) {
    const page = await links.newPage();
    const query = new URLSearchParams({
      from: "daily",
      level,
      topic,
      activity: "1",
    });
    await page.goto(base + "/grammar?" + query);
    await page
      .locator("#answerInput")
      .waitFor({ state: "visible", timeout: 10000 });
    assert.equal(
      await page.locator("#lessonTitle").innerText(),
      expected,
      level + " / " + topic,
    );
    await page.close();
  }
  await links.close();
  console.log("PASS 9 daily topic exact/alias/invalid level links");
  // Use one synthetic open exercise to cover the transition even when the
  // shipped curriculum currently has no non-recite open items.
  const context = await browser.newContext({ serviceWorkers: "block" });
  await context.route("**/*", async (r) => {
    const url = r.request().url();
    if (!url.startsWith(base + "/")) return r.abort();
    if (url.endsWith("/replacements/en/grammar-curriculum.js")) {
      const response = await r.fetch();
      const body = await response.text();
      return r.fulfill({
        response,
        body:
          body +
          `\nwindow.__ENGLISH_GRAMMAR_UNITS__[0].exercises[0]=["Write one sentence about your day.","I am ready.",{answerRole:"inspiration"}];`,
      });
    }
    return r.continue();
  });
  const page = await context.newPage();
  await page.goto(base + "/grammar");
  await page.locator("#intentRow").waitFor({ state: "visible" });
  await page.locator("#ownWritingBtn").click();
  await page.locator("#ownWritingBtn").click();
  assert.equal(await page.locator("#intentRow").isVisible(), true);
  console.log("PASS open task retains meaning input after own-writing toggle");
  await context.close();
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}
