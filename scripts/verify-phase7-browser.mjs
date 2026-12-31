import {
  prepareReviewBrowser,
  serveReviewFixture,
} from "./lib/local-review-browser.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { relative, resolve } from "node:path";
const root = resolve(import.meta.dirname, ".."),
  require = createRequire(
    resolve(root, "Apps/English/English-Automaticity/package.json"),
  );
const { chromium, expect } = require("@playwright/test"),
  installed = process.argv.includes("--installed");
const folder = resolve(
  root,
  `artifacts/phase7-browser/${new Date().toISOString().replace(/[:.]/g, "-")}`,
);
await mkdir(folder, { recursive: true });
let language = "en",
  reviewPage;
// Use a fresh development fixture without editing the generator or writing docs.
async function reviewFixture() {
  const out = resolve(folder, "model-evaluation");
  const run = spawnSync(
    "bun",
    ["scripts/prepare-model-benchmark.ts", "--development", out],
    { cwd: root, encoding: "utf8" },
  );
  assert.equal(
    run.status,
    0,
    `Review generator failed: ${run.error ?? run.stderr}`,
  );
  return resolve(out, "REVIEW.html");
}
const server = createServer(async (req, res) => {
  try {
    if (serveReviewFixture(req, res)) return;
    const path = new URL(req.url, "http://localhost").pathname;
    let file;
    if (path === "/review") file = reviewPage;
    else if (path === "/practice")
      file = resolve(
        root,
        `shared/learning-core/browser/practice-${language}.html`,
      );
    else if (path === "/overview" || path === "/staff/progress") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(
        `<html lang="${language}"><meta name="viewport" content="width=device-width,initial-scale=1"><section data-automaticity-overview></section><script src="/learning-core/overview.js"></script></html>`,
      );
      return;
    } else if (path === `/learning-core/curriculum-${language}.json`)
      file = resolve(
        root,
        `${language === "en" ? "Apps/English/English-Automaticity" : "Apps/Deutsch/Deutsch-Automaticity"}/apps/web/public${path}`,
      );
    else if (
      [
        "/learning-core/practice.js",
        "/learning-core/practice.css",
        "/learning-core/overview.js",
      ].includes(path)
    )
      file = resolve(
        root,
        "shared/learning-core/browser",
        path.split("/").at(-1),
      );
    else {
      res.writeHead(404);
      res.end();
      return;
    }
    res.setHeader(
      "Content-Type",
      file.endsWith(".js")
        ? "text/javascript; charset=utf-8"
        : file.endsWith(".css")
          ? "text/css"
          : file.endsWith(".json")
            ? "application/json"
            : "text/html; charset=utf-8",
    );
    res.end(await readFile(file));
  } catch (error) {
    res.writeHead(500);
    res.end(String(error));
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const local = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL ?? "msedge",
  headless: true,
});
const report = {
  createdAt: new Date().toISOString(),
  status: "running",
  scope: installed
    ? "Installed apps; isolated synthetic browser profiles"
    : "Compiled source assets; isolated synthetic browser profiles",
  cases: [],
};
try {
  if (!process.argv.includes("--routes-only")) {
    reviewPage = await reviewFixture();
    report.reviewPage = relative(root, reviewPage).replaceAll("\\", "/");
    const context = await browser.newContext({
        acceptDownloads: true,
        viewport: { width: 1280, height: 900 },
      }),
      page = await context.newPage();
    await page.goto(local + "/review");
    await expect(page.locator("details")).toHaveCount(20);
    await page.getByRole("button", { name: "Download my review" }).click();
    await expect(page.locator("#status")).toContainText("Enter your name");
    await page.locator("#reviewer").fill("Synthetic browser fixture");
    await page
      .locator("#role")
      .fill("Automated transport test, not a human review");
    const example = page.locator("details").first();
    await example.locator("summary").focus();
    await page.keyboard.press("Enter");
    for (const [field, value] of [
      ["verdict", "not_assessed"],
      ["targetObserved", "null"],
      ["meaningPreserved", "null"],
    ])
      await example.locator(`[data-field="${field}"]`).selectOption(value);
    await example
      .locator("textarea")
      .fill("Synthetic export only; not an approval.");
    await page.reload();
    await example.locator("summary").click();
    await expect(example.locator("textarea")).toHaveValue(
      "Synthetic export only; not an approval.",
    );
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download my review" }).click();
    const download = await downloadPromise;
    await download.saveAs(resolve(folder, "synthetic-review.json"));
    const exported = JSON.parse(
      await readFile(resolve(folder, "synthetic-review.json"), "utf8"),
    );
    assert.equal(exported.labels.length, 1);
    assert.equal(exported.labels[0].label.verdict, "not_assessed");
    await page.locator("#language").selectOption("de");
    await expect(page.locator("details:visible")).toHaveCount(10);
    await page.setViewportSize({ width: 390, height: 844 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await page.screenshot({
      path: resolve(folder, "review-mobile.png"),
      fullPage: true,
    });
    report.cases.push(
      "offline review interface: blank labels, keyboard, saved draft, partial export and mobile layout",
    );
    await context.close();
  }
  for (language of process.argv.includes("--german-only")
    ? ["de"]
    : ["en", "de"]) {
    const base = installed
      ? `http://127.0.0.1:${language === "en" ? 3202 : 3210}`
      : local;
    const context = await browser.newContext({
        viewport: { width: 1365, height: 950 },
        serviceWorkers: "block",
      }),
      page = await context.newPage(),
      errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await prepareReviewBrowser(page, base, language, installed);
    const pack = await (
      await fetch(base + `/learning-core/curriculum-${language}.json`)
    ).json();
    assert.equal(pack.units.length, language === "en" ? 124 : 156);
    const unit = pack.units.find(
        (row) => row.id === (language === "en" ? "en.c.119" : "de.c.150"),
      ),
      task = unit.tasks.find(
        (row) => row.stage === "retrieve" && row.modality === "writing",
      );
    // R88: a checked task offers no Speak button; unchecked writing and speech are explicit links under "Optional writing and speaking".
    const speak = page.getByRole("button", {
        name: language === "en" ? "Speak" : "Sprechen",
        exact: true,
      }),
      optionalModes = async (row) =>
        (
          await page
            .locator(".practice-optional a")
            .evaluateAll((links) =>
              links.map((link) => new URL(link.href).searchParams.get("task")),
            )
        ).map((id) => row.tasks.find((item) => item.id === id)?.modality);
    await page.goto(base + `/practice?task=${task.id}`);
    await expect(page.locator("#practice-response")).toBeVisible();
    await expect(speak).toHaveCount(0);
    assert(
      (await optionalModes(unit)).includes("speaking"),
      "A unit with speech tasks must still offer speech as an optional link",
    );
    await page
      .locator("#practice-response")
      .fill(task.acceptedAnswers[0].toLowerCase());
    await page.locator("#practice-root form button[type=submit]").click();
    await page.waitForFunction(
      (lang) =>
        Object.keys(localStorage)
          .filter((key) => key.startsWith(`automaticity:v2:${lang}:event:`))
          .some(
            (key) =>
              JSON.parse(localStorage.getItem(key)).verdict === "needs_repair",
          ),
      language,
    );
    const attemptId = await page.evaluate(
      (lang) =>
        Object.keys(localStorage)
          .filter((key) => key.startsWith(`automaticity:v2:${lang}:event:`))
          .map((key) => JSON.parse(localStorage.getItem(key)))
          .find((row) => row.type === "attempt").id,
      language,
    );
    // R97: all six skills are listed; skills without checked tasks say so instead of borrowing a score.
    await page.goto(base + "/staff/progress");
    await expect(page.locator("[data-skill-report] li")).toHaveCount(6);
    for (const skill of ["reading", "listening", "interaction"])
      await expect(
        page.locator(`[data-skill-report] li[data-skill="${skill}"]`),
      ).toHaveAttribute("data-status", "not_measured");
    const routes = installed
      ? language === "en"
        ? [
            "/daily",
            "/grammar",
            "/studio",
            "/?screen=errors",
            "/teacher",
            "/?screen=progress",
          ]
        : [
            "/heute",
            "/grammatik",
            "/studio",
            "/fehler",
            "/wiederholungen",
            "/lehrkraft",
            "/fortschritt",
          ]
      : ["/overview"];
    // Installed pages keep saved responses in collapsed disclosures; open them as a learner would before checking the link.
    for (const route of routes) {
      report.lastRoute = language + route;
      await page.goto(base + route);
      // The English workshop keeps older exercises here and links to Progress
      // for practice corrections. Follow the same path a learner takes.
      if (route === "/?screen=errors") {
        await expect(page).toHaveURL(base + "/errors");
        const saved = page.getByRole("link", {
          name: "View saved responses and learning evidence",
        });
        await expect(saved).toHaveAttribute("href", "/progress");
        await saved.click();
        await expect(page).toHaveURL(base + "/progress");
      }
      const link = page.locator(
        `[data-repair-queue] a[data-attempt="${attemptId}"]`,
      );
      await expect(link).toBeAttached();
      const teacher = route === "/teacher" || route === "/lehrkraft";
      if (!teacher) {
        await expect(page.locator("[data-skill-report]")).toHaveCount(0);
      } else {
        const original = page.getByRole("link", {
          name:
            language === "en"
              ? "Review original practice responses and recordings"
              : "Originalantworten und Aufnahmen aus Übungen prüfen",
          exact: true,
        });
        await expect(original).toHaveAttribute(
          "href",
          "/staff/practice?review=1",
        );
        await expect(page.locator("[data-skill-report] li")).toHaveCount(6);
      }
      const closed = page.locator("details:not([open])", { has: link });
      for (let depth = 0; depth < 5 && (await closed.count()); depth++)
        await closed.first().locator(":scope > summary").click();
      await expect(link).toBeVisible();
      const search = new URL(await link.getAttribute("href"), base)
        .searchParams;
      assert.equal(search.get("attempt"), attemptId);
      assert.equal(search.get("repairOf"), attemptId);
      assert.equal(search.get("task"), task.id);
      if (teacher) {
        assert.equal(
          new URL(await link.getAttribute("href"), base).pathname,
          "/staff/practice",
        );
        await link.click();
        await expect(page.locator("#review-attempt")).toHaveValue(attemptId, {
          timeout: 15000,
        });
        await expect(page.locator("#review-verdict")).toBeAttached();
      }
    }
    await page.screenshot({
      path: resolve(folder, `${language}-overview.png`),
    });
    await page
      .locator(`[data-repair-queue] a[data-attempt="${attemptId}"]`)
      .click();
    await expect(
      page.locator("details.reference .response-copy").first(),
    ).toHaveText(task.acceptedAnswers[0].toLowerCase());
    await expect(page.locator("#review-attempt")).toHaveCount(0);
    const repair = page.getByRole("button", {
      name:
        language === "en"
          ? "Start a repair of this response"
          : "Korrektur dieser Antwort beginnen",
      exact: true,
    });
    if (await repair.isVisible()) await repair.click();
    const response = page.locator("#practice-response");
    if (await response.isDisabled()) {
      await page
        .getByRole("button", {
          name:
            language === "en"
              ? "Revise my response"
              : "Meine Antwort überarbeiten",
          exact: true,
        })
        .click();
    }
    await expect(response).toBeEditable();
    await response.fill(task.acceptedAnswers[0]);
    await page.locator("#practice-root form button[type=submit]").click();
    await page.waitForFunction(
      ({ lang, id }) =>
        Object.keys(localStorage)
          .filter((key) => key.startsWith(`automaticity:v2:${lang}:event:`))
          .map((key) => JSON.parse(localStorage.getItem(key)))
          .some(
            (row) => row.type === "attempt" && row.previousAttemptId === id,
          ),
      { lang: language, id: attemptId },
    );
    assert(
      await page.evaluate(
        ({ lang, id }) =>
          Object.keys(localStorage)
            .filter((key) => key.startsWith(`automaticity:v2:${lang}:event:`))
            .map((key) => JSON.parse(localStorage.getItem(key)))
            .some((row) => row.type === "attempt" && row.id === id),
        { lang: language, id: attemptId },
      ),
      "The linked correction must keep the original attempt",
    );
    // The overview renders after an async catalog fetch; an empty queue counts only once it has rendered.
    await page.goto(base + routes[0]);
    await expect(
      page
        .locator(
          ".automaticity-overview a[href='/practice?review=1#practice-history']",
        )
        .first(),
    ).toBeAttached();
    await expect(page.locator("[data-repair-queue]")).toHaveCount(0);
    const writtenOnly = pack.units.find(
      (row) => row.id === (language === "en" ? "en.c.124" : "de.c.156"),
    );
    await page.goto(
      base +
        `/practice?task=${writtenOnly.tasks.find((row) => row.stage === "retrieve").id}`,
    );
    await expect(page.locator("#practice-response")).toBeVisible();
    await expect(speak).toHaveCount(0);
    const writtenModes = await optionalModes(writtenOnly);
    assert(
      writtenModes.length && writtenModes.every((mode) => mode === "writing"),
      `Writing-only unit offered ${writtenModes.join(", ")}`,
    );
    await page.screenshot({
      path: resolve(folder, `${language}-supplement.png`),
    });
    assert.deepEqual(errors, []);
    report.cases.push(
      `${language}: checked task offers speech only as an optional link; ${routes.length} routes agree on the original repair; linked correction keeps the original and clears queue; new spelling task is writing-only`,
    );
    await context.close();
  }
  if (installed && !process.argv.includes("--german-only")) {
    const context = await browser.newContext();
    await context.addInitScript(() => {
      navigator.serviceWorker.register = () =>
        Promise.reject(
          new DOMException("Synthetic browser policy refusal", "SecurityError"),
        );
    });
    const page = await context.newPage(),
      errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("http://127.0.0.1:3202/?screen=progress");
    await expect(page.locator("[data-automaticity-overview]")).toBeVisible();
    await page.waitForLoadState("networkidle");
    assert.deepEqual(errors, []);
    report.cases.push(
      "English Progress remains usable when service-worker registration rejects",
    );
    await context.close();
  }
  report.status = "passed";
} catch (error) {
  report.status = "failed";
  report.error = String(error);
  process.exitCode = 1;
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
  await writeFile(
    resolve(folder, "report.json"),
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify({ folder, ...report }));
}
