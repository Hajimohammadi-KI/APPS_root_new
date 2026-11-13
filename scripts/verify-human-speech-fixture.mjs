import assert from "node:assert/strict";
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  unlinkSync,
  rmdirSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";

// Synthetic microphone data tests lifecycle only. Actual WAV decode has its own app check.
const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  join(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium, expect } = require("@playwright/test");
const scratch = mkdtempSync(join(tmpdir(), "human-speech-fixture-"));
const entry = join(scratch, "fixture.ts");
const output = join(scratch, "fixture.js");
const source = (file) =>
  JSON.stringify(
    join(root, "shared/learning-core/src/automaticity", file).replaceAll(
      "\\",
      "/",
    ),
  );
writeFileSync(
  entry,
  `
import {mountHumanSpeechPractice} from ${source("human-speech-panel.ts")};
import {HUMAN_SPEECH_LESSONS} from ${source("human-speech.ts")};
import {saveSupportLanguage} from ${source("support-language.ts")};
const params=new URLSearchParams(location.search);
const language=params.get('lang')==='de'?'de':'en';
saveSupportLanguage(language,params.get('support')==='fa'?'fa':'en');
const mount=()=>mountHumanSpeechPractice(document.querySelector('main')!,{language});
Object.assign(window,{lessons:HUMAN_SPEECH_LESSONS.filter(x=>x.language===language),disposePanel:mount(),remountPanel(){window.disposePanel();window.disposePanel=mount();},setSupport(value){saveSupportLanguage(language,value);window.dispatchEvent(new Event('automaticity:support-language'));}});
`,
);
const build = spawnSync(
  "bun",
  ["build", "--target=browser", "--format=esm", `--outfile=${output}`, entry],
  { cwd: root, encoding: "utf8", timeout: 60_000 },
);
if (build.status !== 0)
  throw new Error(`Human fixture build failed: ${build.stderr}`);
const bundle = readFileSync(output, "utf8");
const lessons = JSON.parse(
  readFileSync(
    join(root, "shared/learning-core/src/automaticity/human-speech-data.json"),
    "utf8",
  ),
);
const assets = new Map(
  lessons.flatMap((lesson) =>
    lesson.clips.map((clip) => [
      clip.path,
      readFileSync(
        join(
          root,
          "shared/learning-core/browser",
          clip.path.replace("/learning-core/", ""),
        ),
      ),
    ]),
  ),
);
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  for (const lang of ["en", "de"])
    for (const width of [390, 1280])
      for (const support of ["en", "fa"]) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
        });
        const page = await context.newPage();
        const errors = [];
        const audioRequests = [];
        let holdNextAudio = false;
        let releaseAudio;
        page.on("pageerror", (error) => errors.push(error.message));
        await page.addInitScript(() => {
          Object.assign(window, {
            micStops: 0,
            created: [],
            revoked: [],
            failSave: false,
            playCalls: 0,
          });
          const set = Storage.prototype.setItem;
          Storage.prototype.setItem = function (key, value) {
            if (window.failSave)
              throw new DOMException("quota", "QuotaExceededError");
            return set.call(this, key, value);
          };
          const create = URL.createObjectURL.bind(URL),
            revoke = URL.revokeObjectURL.bind(URL);
          URL.createObjectURL = (blob) => {
            const url = create(blob);
            window.created.push(url);
            return url;
          };
          URL.revokeObjectURL = (url) => {
            window.revoked.push(url);
            revoke(url);
          };
          Object.defineProperty(navigator, "mediaDevices", {
            value: {
              getUserMedia: () =>
                new Promise((resolve) => {
                  window.grantMic = () =>
                    resolve({
                      getTracks: () => [{ stop: () => window.micStops++ }],
                    });
                }),
            },
          });
          window.MediaRecorder = class {
            state = "inactive";
            mimeType = "audio/webm";
            start() {
              this.state = "recording";
            }
            stop() {
              this.state = "inactive";
              this.ondataavailable?.({
                data: new Blob(["synthetic-test-audio"], {
                  type: "audio/webm",
                }),
              });
              this.onstop?.();
            }
          };
          HTMLMediaElement.prototype.play = async function () {
            window.playCalls++;
            this.dispatchEvent(new Event("play"));
          };
        });
        await page.route("**/*", async (route) => {
          const path = new URL(route.request().url()).pathname;
          if (path === "/fixture.js")
            return route.fulfill({
              contentType: "text/javascript",
              body: bundle,
            });
          if (assets.has(path)) {
            audioRequests.push({
              method: route.request().method(),
              range: route.request().headers().range,
            });
            if (holdNextAudio) {
              holdNextAudio = false;
              await new Promise((resolve) => {
                releaseAudio = resolve;
              });
            }
            try {
              return await route.fulfill({
                status: 200,
                contentType: "audio/wav",
                body: assets.get(path),
              });
            } catch {
              return;
            }
          }
          if (path === "/")
            return route.fulfill({
              contentType: "text/html",
              body: '<!DOCTYPE html><html><body><main></main><script type="module" src="/fixture.js"></script></body></html>',
            });
          return route.abort();
        });
        await page.goto(
          `http://127.0.0.1:3997/?lang=${lang}&support=${support}`,
        );
        const panel = page.locator("[data-human-speech]");
        await expect(panel).toHaveAttribute("lang", support);
        await expect(panel).toHaveAttribute(
          "dir",
          support === "fa" ? "rtl" : "ltr",
        );
        await expect(panel.getByRole("heading")).toHaveText(
          support === "fa"
            ? "شنیدن صدای انسانی و تمرین مقایسه"
            : "Human recordings and listening practice",
        );
        assert.equal(await panel.locator("audio[src]").count(), 0);
        assert.equal(audioRequests.length, 0);
        assert.equal(
          await panel.locator("details").first().getAttribute("open"),
          null,
        );
        const meta = await page.evaluate(() => window.lessons[0]);
        const first = panel.locator("fieldset").first();
        const wrong = meta.checks[0].options.find(
          (option) => option.id !== meta.checks[0].correctId,
        ).id;
        await first.locator(`input[value="${wrong}"]`).check();
        await first.getByRole("button").click();
        const level = panel.locator('select[id$="-level"]');
        await level.focus();
        await level.selectOption("C2");
        await expect(level).toBeFocused();
        await level.selectOption("A1");
        await expect(
          panel.locator("fieldset").first().locator(`input[value="${wrong}"]`),
        ).toBeChecked();
        const sample = panel.locator('select[id$="-sample"]');
        await sample.focus();
        const otherSupport = support === "fa" ? "en" : "fa";
        await page.evaluate((value) => window.setSupport(value), otherSupport);
        await expect(panel).toHaveAttribute("lang", otherSupport);
        await expect(sample).toBeFocused();
        await page.evaluate((value) => window.setSupport(value), support);
        await expect(panel).toHaveAttribute("lang", support);
        await panel
          .locator("fieldset")
          .first()
          .locator(`input[value="${meta.checks[0].correctId}"]`)
          .check();
        await panel.locator("fieldset").first().getByRole("button").click();
        const journal = await page.evaluate(
          (language) =>
            JSON.parse(
              localStorage.getItem(
                `automaticity:v1:${language}:receptive-practice`,
              ),
            ),
          lang,
        );
        assert.equal(journal.records[0].attempts.length, 2);
        assert.ok(journal.records[0].dueAt > Date.now());
        await page.evaluate(() => {
          window.failSave = true;
        });
        const secondValue = meta.checks[1].options[1].id;
        await panel
          .locator("fieldset")
          .nth(1)
          .locator(`input[value="${secondValue}"]`)
          .check();
        await panel.locator("fieldset").nth(1).getByRole("button").click();
        await level.selectOption("B2");
        await level.selectOption("A1");
        await expect(
          panel
            .locator("fieldset")
            .nth(1)
            .locator(`input[value="${secondValue}"]`),
        ).toBeChecked();
        await expect(
          panel.locator("fieldset").nth(1).getByRole("status").last(),
        ).not.toBeEmpty();
        await page.evaluate(() => {
          window.failSave = false;
        });
        const recording = panel.locator("details[data-human-recording]");
        const action = (name) =>
          recording.locator(`[data-human-record-action="${name}"]`);
        await recording.locator("summary").click();
        await action("record").click();
        await action("cancel").click();
        await page.evaluate(() => window.grantMic());
        await expect.poll(() => page.evaluate(() => window.micStops)).toBe(1);
        for (const iteration of [0, 1]) {
          await action("record").click();
          await page.evaluate(() => window.grantMic());
          await action("stop").click();
          await expect(recording.locator("audio")).toHaveCount(
            iteration === 0 ? 1 : 2,
          );
          if (iteration === 0) await action("keep").click();
        }
        const takes = await recording
          .locator("audio")
          .evaluateAll((nodes) => nodes.map((node) => node.src));
        assert.notEqual(takes[0], takes[1]);
        await panel.locator('[data-play-human-voice="1"]').click();
        await expect(
          panel.locator("[data-human-audio-status]"),
        ).toHaveAttribute("data-offline-available", "true");
        assert.equal(audioRequests.length, 1);
        assert.deepEqual(audioRequests[0], { method: "GET", range: undefined });
        holdNextAudio = true;
        await panel.locator('[data-play-human-voice="2"]').click();
        await expect.poll(() => !!releaseAudio).toBe(true);
        await panel.locator('[data-play-human-voice="1"]').click();
        releaseAudio();
        await expect(
          panel.locator("[data-human-audio-status]"),
        ).toHaveAttribute("data-offline-available", "true");
        assert.deepEqual(
          await recording
            .locator("audio")
            .evaluateAll((nodes) => nodes.map((node) => node.src)),
          takes,
        );
        // A delayed reference must be cancelled before microphone capture starts.
        holdNextAudio = true;
        releaseAudio = undefined;
        await panel.locator('[data-play-human-voice="2"]').click();
        await expect.poll(() => !!releaseAudio).toBe(true);
        const playsBeforeMic = await page.evaluate(() => window.playCalls);
        await action("record").click();
        releaseAudio();
        await expect(panel.locator("[data-human-audio-status]")).toBeEmpty();
        await expect(
          panel.locator("[data-human-audio-status]"),
        ).not.toHaveAttribute("data-offline-available", /.+/);
        await expect(
          panel.locator('[data-play-human-voice="1"]'),
        ).toBeDisabled();
        await page.evaluate(() => window.grantMic());
        await expect(action("stop")).toBeVisible();
        assert.equal(
          await page.evaluate(() => window.playCalls),
          playsBeforeMic,
        );
        await action("stop").click();
        await recording.locator("summary").click();
        await expect(recording.locator("audio")).toHaveCount(0);
        await recording.locator("summary").click();
        await page.clock.install();
        await action("record").click();
        await page.evaluate(() => window.grantMic());
        await expect(action("stop")).toBeVisible();
        await page.clock.runFor(30_001);
        await expect(recording.locator("audio")).toHaveCount(1);
        await action("keep").click();
        await page.evaluate(() => {
          Object.defineProperty(document, "hidden", {
            configurable: true,
            value: true,
          });
          document.dispatchEvent(new Event("visibilitychange"));
        });
        await expect(recording.locator("audio")).toHaveCount(0);
        await page.evaluate(() => {
          Object.defineProperty(document, "hidden", {
            configurable: true,
            value: false,
          });
        });
        const beforeOffline = audioRequests.length;
        await context.setOffline(true);
        await page.evaluate(() => window.remountPanel());
        await expect(panel.locator("audio[src]")).toHaveCount(0);
        await panel.locator('[data-play-human-voice="1"]').click();
        await expect(
          panel.locator("[data-human-audio-status]"),
        ).toHaveAttribute("data-offline-available", "true");
        assert.equal(audioRequests.length, beforeOffline);
        await page.evaluate(() => window.disposePanel());
        await expect(panel).toHaveCount(0);
        const blobs = await page.evaluate(() => ({
          created: window.created,
          revoked: window.revoked,
        }));
        assert.deepEqual(new Set(blobs.created), new Set(blobs.revoked));
        assert.deepEqual(errors, []);
        results.push({
          lang,
          width,
          support,
          focus: true,
          choices: true,
          quota: true,
          lateGrant: true,
          compare: true,
          abortKeepsTakes: true,
          autoStop: true,
          offline: true,
          cleanup: true,
        });
        await context.close();
      }
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
  unlinkSync(entry);
  unlinkSync(output);
  rmdirSync(scratch);
}
