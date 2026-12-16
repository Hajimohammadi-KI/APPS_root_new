// Isolated learner profiles. The recording fixture is a public human WAV
// supplied to MediaRecorder's normal callbacks, not a synthetic transcript.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { mkdir } from "node:fs/promises";
const { chromium, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const pairs = {
  en: [
    ["She have a bike.", "She has a bike."],
    [
      "I bought a umbrella. He don't work here.",
      "I bought an umbrella. He doesn't work here.",
    ],
    ["She can speaks English.", "She can speak English."],
    ["I look forward to hear from you.", "I look forward to hearing from you."],
    [
      "Despite of the delay, we finished the analysis.",
      "Despite the delay, we finished the analysis.",
    ],
    [
      "Had I knew about the risks, I would have reconsidered.",
      "Had I known about the risks, I would have reconsidered.",
    ],
  ],
  de: [
    ["Ich gehe mit du.", "Ich gehe mit dir."],
    [
      "Ich habe nach Hause gegangen. Heute ich lerne Deutsch.",
      "Ich bin nach Hause gegangen. Heute lerne ich Deutsch.",
    ],
    ["Ich bleibe, weil ich bin müde.", "Ich bleibe, weil ich müde bin."],
    [
      "Die Frau, der hier wohnt, ist nett.",
      "Die Frau, die hier wohnt, ist nett.",
    ],
    [
      "Ich bin der Meinung, dass wir sollten handeln.",
      "Ich bin der Meinung, dass wir handeln sollten.",
    ],
    [
      "Hätte ich früher angekommen, hätte ich den Zug erreicht.",
      "Wäre ich früher angekommen, hätte ich den Zug erreicht.",
    ],
  ],
};
const bases = process.argv.slice(2);
assert.equal(bases.length, 2);
const destination = process.env.FEEDBACK_PREVIEWS;
if (destination) await mkdir(destination, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const failures = [];
try {
  await Promise.all(
    bases.map(async (base, index) => {
      const language = index ? "de" : "en";
      const origin = new URL(base).origin;
      const pack = await (
        await fetch(
          origin + "/learning-core/curriculum-" + language + ".json",
          { redirect: "error" },
        )
      ).json();
      const units = pack.units
        .filter((u) => u.learningCycle)
        .sort((a, b) => a.level.localeCompare(b.level));
      assert.deepEqual(
        units.map((u) => u.level),
        ["A1", "A2", "B1", "B2", "C1", "C2"],
      );
      for (const [i, unit] of units.entries()) {
        const [response, expected] = pairs[language][i];
        const width = [390, 1280, 320, 1280, 390, 1280][i];
        const context = await browser.newContext({
          viewport: { width, height: 844 },
          serviceWorkers: "block",
          reducedMotion: "reduce",
        });
        const page = await context.newPage();
        page.setDefaultTimeout(14000);
        const errors = [],
          posts = [];
        page.on("pageerror", (error) =>
          errors.push(error.message.slice(0, 200)),
        );
        await context.route("**/*", (route) => {
          const request = route.request(),
            url = new URL(request.url());
          if (!["GET", "HEAD"].includes(request.method()))
            posts.push(url.pathname);
          if (
            url.origin !== origin ||
            url.pathname.startsWith("/api/") ||
            !["GET", "HEAD"].includes(request.method())
          )
            return route.abort();
          return route.continue();
        });
        await context.addInitScript(() => {
          window.sentKeys = [];
          const NativeWorker = window.Worker;
          window.Worker = class extends NativeWorker {
            postMessage(msg, ...args) {
              if (msg.type === "analyse")
                window.sentKeys.push(Object.keys(msg).sort());
              return super.postMessage(msg, ...args);
            }
          };
          Object.defineProperty(navigator, "mediaDevices", {
            configurable: true,
            value: { getUserMedia: async () => new MediaStream() },
          });
          window.MediaRecorder = class {
            mimeType = "audio/wav";
            state = "inactive";
            start() {
              this.state = "recording";
            }
            stop() {
              this.state = "inactive";
              this.ondataavailable({ data: window.fixture });
              this.onstop();
            }
          };
        });
        const input = page.locator("#practice-response");
        const submit = page.locator(".task-panel form button[type=submit]");
        const open = async (task) => {
          await page.goto(
            origin + "/practice?task=" + encodeURIComponent(task.id),
          );
          await expect(input).toBeEnabled();
        };
        const preview = async (locator, name) => {
          if (destination && i < 3)
            await locator.screenshot({
              path: resolve(destination, unit.id + "-" + name + ".png"),
            });
        };
        const fits = async () =>
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 2,
            ),
            "horizontal page overflow",
          );
        try {
          const active = unit.tasks.filter(
            (t) => !(unit.retiredTasks ?? []).some((x) => x.taskId === t.id),
          );
          const task = active.find(
            (t) =>
              t.id ===
              unit.learningCycle.steps.find((s) => s.stage === "produce")
                .taskId,
          );
          assert.equal(task.answerPolicy, "open");
          await open(task);
          await input.fill(response);
          await submit.click();
          const card = page.locator(".correction-feedback").first();
          await expect(card).toHaveAttribute(
            "data-correction-verdict",
            "not_assessed",
          );
          await expect(card.locator(".correction-sentence")).toHaveText(
            expected,
          );
          await expect(card.locator(".correction-sentence")).toHaveCSS(
            "direction",
            "ltr",
          );
          await expect(card.locator(".correction-source")).toBeVisible();
          await card.locator("summary").first().click();
          await expect(card.locator("tbody tr")).toHaveCount(i === 1 ? 2 : 1);
          await expect(
            card.locator('[data-correction-section="rule"] p'),
          ).toHaveCSS("direction", "ltr");
          await expect(
            card.locator("tbody tr td:last-child").first(),
          ).toHaveCSS("direction", "rtl");
          await fits();
          await preview(card, "writing");
          await page.reload();
          await expect(input).toHaveValue(response);
          await expect(card.locator(".correction-sentence")).toHaveText(
            expected,
          );
          await open(
            active.find(
              (t) => t.modality === "speaking" && t.stage === "retrieve",
            ),
          );
          await page.evaluate(
            async (path) => {
              const wav = await fetch(path);
              if (!wav.ok) throw Error("Missing speech fixture");
              window.humanAudio = await wav.arrayBuffer();
              window.fixture = new Blob([window.humanAudio], {
                type: "audio/wav",
              });
            },
            "/learning-core/human-speech/" +
              language +
              "/" +
              unit.level.toLowerCase() +
              "-1.wav",
          );
          const mic = page.locator(".recording button").first();
          const panel = page.locator(".recording-review");
          const take = async () => {
            await mic.click();
            await expect(mic).toHaveText("پایان ضبط");
            await mic.click();
            await expect(mic).toBeEnabled();
            await panel.locator("summary").click();
          };
          await take();
          await expect(panel).toHaveAttribute("data-signal", "review");
          const start = panel.locator("[data-local-sounds]");
          if (!i) {
            await start.click();
            await start.click();
            await expect(panel.locator(".review-sounds")).toHaveCount(0);
          }
          await start.click();
          const sounds = panel.locator(".review-sounds button");
          await expect(sounds.first()).toBeVisible({ timeout: 45000 });
          await expect(sounds.first()).toHaveCSS("direction", "ltr");
          await fits();
          await preview(panel, "sound");
          const keys = await page.evaluate(() => window.sentKeys);
          assert.equal(keys.length, i ? 1 : 2);
          for (const entry of keys)
            assert.deepEqual(entry, [
              "requestId",
              "sampleRate",
              "samples",
              "type",
            ]);
          await sounds.first().click();
          await expect
            .poll(() =>
              page.locator(".recording audio").evaluate((el) => el.currentTime),
            )
            .toBeGreaterThan(0);
          if (!i) {
            await page.evaluate(() => {
              const copy = window.humanAudio.slice(0);
              new Uint8Array(copy).fill(0, 44);
              window.fixture = new Blob([copy], { type: "audio/wav" });
            });
            await take();
            await expect(panel).toHaveAttribute("data-signal", "quiet");
            await expect(sounds).toHaveCount(0);
            await expect(start).toHaveCount(0);
            await page.evaluate(() => {
              window.fixture = new Blob([window.humanAudio], {
                type: "audio/wav",
              });
            });
            await take();
            await expect(panel).toHaveAttribute("data-signal", "review");
          }
          await input.fill(expected);
          await submit.click();
          await expect(page.locator(".lesson-result")).toHaveAttribute(
            "data-result",
            "unscored",
          );
          await expect(input).toHaveValue(expected);
          assert.deepEqual(posts, []);
          assert.deepEqual(errors, []);
          console.log(
            "OK",
            unit.id,
            unit.level,
            width,
            "open writing, restored original, waveform, local phonemes, replay, unscored, no POST",
          );
        } catch (error) {
          failures.push([
            unit.id,
            error.message.slice(0, 410),
            errors,
            await page
              .locator(".recording-review")
              .innerText({ timeout: 400 })
              .catch(() => ""),
          ]);
          console.error("FAILED", ...failures.at(-1));
          if (destination)
            await page
              .screenshot({
                path: resolve(destination, unit.id + "-error.png"),
              })
              .catch(() => {});
        } finally {
          await context.close();
        }
      }
    }),
  );
} finally {
  await browser.close();
}
assert.deepEqual(failures, []);
