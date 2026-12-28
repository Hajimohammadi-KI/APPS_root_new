import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
// A learner URL never unlocks the review panel, even with review=1.
import {
  prepareReviewBrowser,
  serveReviewFixture,
} from "./lib/local-review-browser.mjs";
const root = resolve(import.meta.dirname, ".."),
  require = createRequire(
    resolve(root, "Apps/English/English-Automaticity/package.json"),
  ),
  { chromium, expect } = require("@playwright/test"),
  hash = (value) => createHash("sha256").update(value).digest("hex"),
  installed = process.argv.includes("--installed");
const folder = resolve(
  root,
  `artifacts/human-review-browser/${new Date().toISOString().replace(/[:.]/g, "-")}`,
);
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true }),
  report = {
    at: new Date().toISOString(),
    status: "running",
    scope: `${installed ? "Installed" : "Compiled source"} review UI; synthetic reviewed catalog and scope injected only in isolated test browser contexts. The real shipped approvals remain empty. No actual human review or learner result is created.`,
    cases: [],
  };

// Put a separate synthetic spoken attempt in this disposable profile. Use
// one second of silence so the browser can play it without microphone access.
async function openAudioReview(page, base, language, unit) {
  const task = unit.tasks.find(
    (item) =>
      item.modality === "speaking" &&
      item.stage === "produce" &&
      !unit.retiredTasks?.some((retired) => retired.taskId === item.id),
  );
  assert.ok(task);
  const wav = Buffer.alloc(8044, 128);
  Buffer.from(
    "UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAAA=",
    "base64",
  ).copy(wav);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.writeUInt32LE(wav.length - 44, 40);
  await page.addScriptTag({ url: base + "/learning-core/automaticity-v2.js" });
  const id = await page.evaluate(
    async ({ language, task, data }) => {
      const api = window.AutomaticityV2;
      const original = api
        .readAutomaticityEvents(localStorage, language)
        .events.find((event) => event.type === "attempt");
      const blob = new Blob(
        [Uint8Array.from(atob(data), (c) => c.charCodeAt(0))],
        { type: "audio/wav" },
      );
      const id = crypto.randomUUID();
      const clip = await api.storeRecording(indexedDB, {
        id,
        language,
        taskId: task.id,
        createdAt: original.at,
        blob,
        durationMs: 1000,
      });
      // Keep the original synthetic response immutable. No content or reviewer
      // approval is added to the spoken exercise.
      api.appendAutomaticityEvent(localStorage, {
        ...original,
        id,
        task: {
          ...task,
          definitionSha256: await api.sha256(JSON.stringify(task)),
        },
        audio: {
          id,
          sha256: clip.sha256,
          bytes: blob.size,
          durationMs: clip.durationMs,
          mime: blob.type,
          persisted: true,
        },
      });
      return id;
    },
    { language, task, data: wav.toString("base64") },
  );
  await page.goto(base + "/staff/practice?review=1&attempt=" + id);
  await expect(page.locator("#review-attempt")).toHaveValue(id);
  const review = page.locator("#response-review");
  await review
    .getByRole("button", {
      name:
        language === "en"
          ? "Load original recording"
          : "Originalaufnahme laden",
      exact: true,
    })
    .click();
  const confirmed = review.locator("audio + label input[type=checkbox]");
  await expect(confirmed).toBeDisabled();
  await review.locator("audio").evaluate(async (player) => {
    player.muted = true;
    await player.play();
  });
  await expect(confirmed).toBeEnabled();
  await confirmed.check();
  // The recovery link is reserved for a real playback failure.
  await expect(review.locator("[data-local-recording-copy]")).toHaveCount(0);
  return hash(wav);
}

try {
  for (const language of ["en", "de"]) {
    const publicRoot = resolve(
        root,
        `${language === "en" ? "Apps/English/English-Automaticity" : "Apps/Deutsch/Deutsch-Automaticity"}/apps/web/public`,
      ),
      source = await readFile(
        resolve(publicRoot, `learning-core/curriculum-${language}.json`),
      ),
      pack = JSON.parse(source),
      unit = pack.units[0],
      task = unit.tasks.find(
        (task) =>
          task.stage === "produce" &&
          task.modality === "writing" &&
          !(unit.retiredTasks ?? []).some((row) => row.taskId === task.id),
      );
    task.contentReview = "human_reviewed";
    unit.review = "human_reviewed";
    const manifest = {
      schemaVersion: 1,
      language,
      contentVersion: pack.version,
      mappingVersion: pack.mappingVersion,
      curriculumSha256: hash(JSON.stringify(pack) + "\n"),
      scopes: [
        {
          taskId: task.id,
          taskVersion: task.version,
          rubricVersion: task.rubricVersion,
          definitionSha256: hash(JSON.stringify(task)),
          reviewerName: "Synthetic reviewer",
          evaluatorId: "synthetic-manual-procedure",
          evaluatorVersion: "1",
          reviewId: "synthetic-only-not-a-real-review",
          approvedAt: new Date(Date.now() - 86_400_000).toISOString(),
        },
      ],
    };
    const requests = [];
    const server = createServer(async (req, res) => {
      // The isolated static fixture owns its own session. An installed
      // check instead signs in through the real loopback application.
      if (serveReviewFixture(req, res)) return;
      requests.push(req.url);
      const pathname = new URL(req.url, "http://localhost").pathname,
        file =
          pathname === "/staff/practice"
            ? resolve(
                root,
                `shared/learning-core/browser/practice-${language}.html`,
              )
            : /^\/learning-core\/(practice\.(js|css)|automaticity-v2\.js|curriculum-(en|de)\.json|review-approvals-(en|de)\.json)$/.test(
                  pathname,
                )
              ? resolve(publicRoot, pathname.slice(1))
              : null;
      if (!file) {
        res.writeHead(404);
        res.end();
        return;
      }
      try {
        res.setHeader(
          "Content-Type",
          file.endsWith(".js")
            ? "text/javascript"
            : file.endsWith(".css")
              ? "text/css"
              : file.endsWith(".json")
                ? "application/json"
                : "text/html",
        );
        const data = await readFile(file);
        res.setHeader("Content-Length", String(data.length));
        res.end(data);
        requests.push("served:" + pathname);
      } catch (e) {
        res.writeHead(500);
        res.end(String(e));
      }
    });
    await new Promise((done) => server.listen(0, "127.0.0.1", done));
    const base = `http://127.0.0.1:${installed ? (language === "en" ? 3202 : 3210) : server.address().port}`;
    try {
      for (const scenario of [
        "approved",
        "unknown-reviewer",
        "offline-approval",
        "edited-during-save",
        // A playback error may invalidate confirmation while the save waits.
        "audio-error-during-save",
        // A separate browser tab may save its own draft while controls
        // in the first tab are disabled waiting for approval metadata.
        "concurrent-draft",
      ]) {
        const audioFailure = scenario === "audio-error-during-save";
        const inFlight =
          audioFailure ||
          scenario === "edited-during-save" ||
          scenario === "concurrent-draft";
        const context = await browser.newContext({ serviceWorkers: "block" }),
          page = await context.newPage(),
          errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.setDefaultTimeout(30000);
        const row = { language, scenario, status: "running", requests };
        report.cases.push(row);
        try {
          // Pin the test profile to its own app and retain the real gate.
          await prepareReviewBrowser(page, base, language, installed);
          const shipped = await context.request.get(
            `${base}/learning-core/review-approvals-${language}.json`,
          );
          assert.equal(shipped.status(), 200);
          assert.deepEqual((await shipped.json()).scopes, []);
          const runtime = await context.request.get(
            `${base}/learning-core/practice.js`,
          );
          assert.equal(
            hash(await runtime.body()),
            hash(
              await readFile(
                resolve(root, "shared/learning-core/browser/practice.js"),
              ),
            ),
          );
          await page.route(
            `**/learning-core/curriculum-${language}.json`,
            (route) =>
              route.fulfill({
                contentType: "application/json",
                body: JSON.stringify(pack) + "\n",
              }),
          );
          let requested;
          const requestArrived = new Promise(
            (resolve) => (requested = resolve),
          );
          let release;
          const continueRequest = new Promise((resolve) => (release = resolve));
          await page.route(
            `**/learning-core/review-approvals-${language}.json`,
            async (route) => {
              requested();
              if (inFlight) await continueRequest;
              if (scenario === "offline-approval") await route.abort();
              else
                await route.fulfill({
                  contentType: "application/json",
                  body: JSON.stringify(manifest),
                });
            },
          );
          await page.goto(
            `${base}/staff/practice?task=${encodeURIComponent(task.id)}&review=1`,
            { waitUntil: "domcontentloaded", timeout: 60000 },
          );
          await page
            .locator("#practice-response")
            .fill("Synthetic learner transport fixture only.");
          // An open draft can only be saved ungraded before the separate
          // human review, regardless of the fixture's approval scenario.
          const submit = page.locator(".task-panel form button[type=submit]");
          await expect(submit).toHaveText(
            language === "en" ? "Save response" : "Antwort speichern",
          );
          await submit.click();
          await expect(page.locator(".lesson-result")).toHaveAttribute(
            "data-result",
            "unscored",
          );
          await expect(page.locator("[data-repair-action]")).toBeVisible();
          // Use a real player and the compiled review panel, with no learner data.
          const originalDigest = audioFailure
            ? await openAudioReview(page, base, language, unit)
            : null;
          await page.locator("#review-kind").selectOption("human");
          await page
            .locator("#reviewer-name")
            .fill(
              scenario === "unknown-reviewer"
                ? "Someone else"
                : "Synthetic reviewer",
            );
          await page
            .locator("#review-verdict")
            .selectOption(audioFailure ? "not_assessed" : "pass");
          await page
            .locator("#review-feedback")
            .fill(
              "Synthetic human review transport fixture; no real linguistic judgment.",
            );
          await page
            .getByRole("button", {
              name:
                language === "en"
                  ? "Save separate review"
                  : "Separate Bewertung speichern",
              exact: true,
            })
            .click();
          if (inFlight) {
            await requestArrived;
            const field = page.locator("#review-feedback");
            try {
              // Playwright fill waits for controls to be enabled, which
              // would test a later edit instead of a change during saving.
              await expect(field).toBeDisabled();
              if (audioFailure) {
                // Force a decode failure after confirmation. The saved original
                // stays intact and a later reload must require fresh listening.
                await page
                  .locator("#response-review audio")
                  .evaluate((player) => {
                    player.src = URL.createObjectURL(
                      new Blob(["unplayable"], { type: "audio/wav" }),
                    );
                    player.load();
                  });
                await expect(
                  page.locator("[data-recording-unavailable]"),
                ).toContainText(
                  language === "en" ? "cannot play" : "nicht abspielen",
                );
                await expect(
                  page.locator("#response-review audio"),
                ).toHaveCount(0);
              } else if (scenario === "edited-during-save") {
                await field.evaluate((input) => {
                  input.value = "A newer draft must be preserved.";
                  input.dispatchEvent(new Event("input", { bubbles: true }));
                });
              } else {
                // Open a second same-origin document in this throwaway
                // profile and change only this response's synthetic draft.
                const other = await context.newPage();
                await other.goto(base + "/learning-core/practice.css");
                await other.evaluate(
                  ({ language, id }) => {
                    const key = `automaticity:v2:${language}:review-draft:${encodeURIComponent(id)}`;
                    const draft = JSON.parse(localStorage.getItem(key));
                    if (!draft || draft.attemptId !== id)
                      throw new Error("Missing synthetic draft");
                    draft.feedback = "A different tab has a newer draft.";
                    draft.updatedAt = new Date().toISOString();
                    localStorage.setItem(key, JSON.stringify(draft));
                  },
                  {
                    language,
                    id: await page.locator("#review-attempt").inputValue(),
                  },
                );
                await other.close();
              }
            } finally {
              release();
            }
            await expect(page.locator("#review-save-status")).toContainText(
              language === "en"
                ? "changed while saving"
                : "beim Speichern geändert",
            );
          } else
            await expect(page.locator("#review-save-status")).toContainText(
              scenario === "approved"
                ? language === "en"
                  ? "approved assessment procedure"
                  : "freigegebenen Bewertungsverfahren"
                : language === "en"
                  ? "Review saved separately"
                  : "Bewertung separat gespeichert",
            );
          const events = await page.evaluate(
              (language) =>
                Object.keys(localStorage)
                  .filter((key) =>
                    key.startsWith(`automaticity:v2:${language}:event:`),
                  )
                  .map((key) => JSON.parse(localStorage.getItem(key))),
              language,
            ),
            reviews = events.filter(
              (event) =>
                event.type === "assessment" && event.evaluator.kind === "human",
            );
          assert.equal(reviews.length, inFlight ? 0 : 1);
          if (reviews.length) {
            assert.equal(
              reviews[0].evaluator.scopeApproved,
              scenario === "approved",
            );
            if (scenario === "approved")
              assert.equal(
                reviews[0].evaluator.reviewId,
                manifest.scopes[0].reviewId,
              );
          }
          // Neither delayed edits nor another tab can be counted as a
          // human approval. Both versions remain available for recovery.
          if (scenario === "concurrent-draft") {
            const saved = await page.evaluate(
              ({ language, id }) =>
                JSON.parse(
                  localStorage.getItem(
                    `automaticity:v2:${language}:review-draft:${encodeURIComponent(id)}`,
                  ),
                ),
              {
                language,
                id: await page.locator("#review-attempt").inputValue(),
              },
            );
            assert.equal(saved.feedback, "A different tab has a newer draft.");
            await expect(page.locator("#review-feedback")).toHaveValue(
              /^Synthetic human review/,
            );
            // The first reviewer can recover their original draft separately
            // without replacing the other tab's version or recording a grade.
            const [file] = await Promise.all([
              page.waitForEvent("download"),
              page.locator("#review-export-draft").click(),
            ]);
            const local = JSON.parse(await readFile(await file.path(), "utf8"));
            assert.equal(local.draft.attemptId, saved.attemptId);
            assert.match(local.draft.feedback, /^Synthetic human review/u);
          }
          if (scenario === "edited-during-save")
            assert.equal(
              await page.locator("#review-feedback").inputValue(),
              "A newer draft must be preserved.",
            );
          // A failed media check preserves both original attempts and the draft.
          if (audioFailure)
            await expect(page.locator("#review-feedback")).toHaveValue(
              /^Synthetic human review/,
            );
          if (originalDigest) {
            // A deliberate local download must reproduce the verified original,
            // never the failed source, and cannot restore a transcript confirmation.
            const review = page.locator("#response-review");
            const copy = review.locator("a[data-local-recording-copy]");
            await expect(copy).toHaveAttribute("lang", language);
            await expect(copy).toHaveAttribute("href", /^blob:/);
            const [file] = await Promise.all([
              page.waitForEvent("download"),
              copy.click(),
            ]);
            assert.equal(file.suggestedFilename(), "recording.wav");
            assert.equal(
              hash(await readFile(await file.path())),
              originalDigest,
            );
            await expect(
              review.locator("audio + label input[type=checkbox]"),
            ).toHaveCount(0);
          }
          assert.equal(
            events.filter((event) => event.type === "attempt").length,
            audioFailure ? 2 : 1,
          );
          await page.addScriptTag({
            url: `${base}/learning-core/automaticity-v2.js`,
          });
          const reduction = await page.evaluate(
            ({ events, language }) =>
              window.AutomaticityV2.reduceAutomaticityEvents(
                events,
                language,
                new Date().toISOString(),
              ),
            { events, language },
          );
          assert.equal(
            reduction.attempts[0].eligibleForMastery,
            scenario === "approved",
          );
          assert.equal(
            reduction.progress[0].independentSuccesses,
            scenario === "approved" ? 1 : 0,
          );
          assert.deepEqual(errors, []);
          row.status = "passed";
          if (scenario === "approved")
            await page.screenshot({
              path: resolve(folder, `${language}-approved-fixture.png`),
              fullPage: true,
            });
        } catch (error) {
          row.status = "failed";
          row.error = String(error);
          row.url = page.url();
          row.pageErrors = errors;
          // Avoid persisting private workspace HTML in a failed report.
          row.panelPresent =
            (await page.locator("#response-review").count()) === 1;
          throw error;
        } finally {
          await context.close();
        }
      }
    } finally {
      await new Promise((done) => server.close(done));
    }
  }
  report.status = "passed";
} catch (error) {
  report.status = "failed";
  report.error = String(error);
  process.exitCode = 1;
} finally {
  await browser.close();
  await writeFile(
    resolve(folder, "report.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(
    JSON.stringify({
      folder,
      status: report.status,
      cases: report.cases.map(({ language, scenario, status }) => ({
        language,
        scenario,
        status,
      })),
      error: report.error,
    }),
  );
}
