import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const urls = {
  en: process.argv[2] ?? "http://127.0.0.1:3202",
  de: process.argv[3] ?? "http://127.0.0.1:3210",
};
const widths = (process.env.EDU_TEST_WIDTHS ?? "390,1280")
  .split(",")
  .map(Number);
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
let failures = 0;

async function run(name, language, width, test) {
  if (process.env.EDU_TEST_ONLY && !name.includes(process.env.EDU_TEST_ONLY))
    return;
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    serviceWorkers: "block",
  });
  const origin = new URL(urls[language]).origin;
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await test(page, urls[language]);
    assert.deepEqual(errors, [], "No page errors are expected");
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      false,
      "The page must fit the viewport",
    );
    results.push({ name, language, width, passed: true });
  } catch (error) {
    failures += 1;
    results.push({
      name,
      language,
      width,
      passed: false,
      error: String(error),
    });
  } finally {
    await context.close();
  }
}

for (const width of widths) {
  for (const language of ["en", "de"]) {
    await run(
      "local recording preserves typed words",
      language,
      width,
      async (page, base) => {
        await page.addInitScript(() => {
          window.__speechStarts = 0;
          class FakeRecognition {
            start() {
              window.__speechStarts += 1;
              window.__recognition = this;
            }
            stop() {}
          }
          class FakeMediaRecorder extends EventTarget {
            state = "inactive";
            mimeType = "audio/webm";
            start() {
              this.state = "recording";
            }
            stop() {
              this.state = "inactive";
              this.onstop?.();
              this.dispatchEvent(new Event("stop"));
            }
          }
          Object.defineProperty(window, "SpeechRecognition", {
            configurable: true,
            value: FakeRecognition,
          });
          Object.defineProperty(window, "webkitSpeechRecognition", {
            configurable: true,
            value: FakeRecognition,
          });
          Object.defineProperty(window, "MediaRecorder", {
            configurable: true,
            value: FakeMediaRecorder,
          });
          Object.defineProperty(navigator, "mediaDevices", {
            configurable: true,
            value: {
              getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }),
            },
          });
        });
        await page.goto(
          `${base}${language === "en" ? "/progress" : "/automatik"}`,
        );
        if (language === "en") {
          await page
            .getByText("Additional practice & earlier learning tools", {
              exact: true,
            })
            .click();
          await page
            .getByRole("button", { name: /Speak freely & transfer/ })
            .click();
        } else {
          await page
            .getByRole("button", { name: /Frei sprechen & übertragen/ })
            .click();
        }
        const transcript = page.getByLabel(
          language === "en" ? "Speaking transcript" : "Sprechtranskript",
        );
        const draft = "A learner's existing typed draft.";
        await transcript.fill(draft);
        await page
          .getByRole("button", {
            name: language === "en" ? "Record" : "Aufnehmen",
            exact: false,
          })
          .last()
          .click();
        await expect
          .poll(() => page.evaluate(() => window.__speechStarts))
          .toBe(0);
        await expect(transcript).toHaveValue(draft);
        await expect(
          page.getByText(/local transcription|رونویسی محلی/i).first(),
        ).toBeVisible();
        await page
          .getByRole("button", {
            name: language === "en" ? "Stop" : "Stoppen",
            exact: true,
          })
          .click();
        await page.locator('input[name="browserSpeechToText"]').check();
        await transcript.fill("");
        await page
          .getByRole("button", {
            name: language === "en" ? "Record" : "Aufnehmen",
            exact: false,
          })
          .last()
          .click();
        await expect
          .poll(() => page.evaluate(() => window.__speechStarts))
          .toBe(1);
        const lateCallback = await page.evaluate(() => {
          window.__lateSpeech = window.__recognition.onresult;
          return Boolean(window.__lateSpeech);
        });
        assert.equal(lateCallback, true);
        await page.evaluate(() => {
          const result = [{ transcript: "heard words", confidence: 0.95 }];
          result.isFinal = true;
          window.__lateSpeech({ resultIndex: 0, results: [result] });
        });
        await expect(transcript).toHaveValue("heard words");
        await transcript.fill("A new manual edit.");
        await page.evaluate(() => {
          const result = [{ transcript: "stale recognition" }];
          result.isFinal = true;
          window.__lateSpeech({ resultIndex: 0, results: [result] });
        });
        await expect(transcript).toHaveValue("A new manual edit.");
      },
    );
  }

  await run(
    "free responses are clearly unassessed",
    "en",
    width,
    async (page, base) => {
      await page.goto(`${base}/integrated-skills`);
      await expect(
        page.getByText(/not automatically checked for correctness or meaning/i),
      ).toBeVisible();
      await page
        .getByLabel("Integrated skills evidence")
        .fill("blue banana zebra");
      await page
        .getByRole("button", { name: "Save response and continue" })
        .click();
      await expect(
        page.getByText(/saved without a correctness check/i),
      ).toBeVisible();
      await expect(
        page.getByRole("progressbar", { name: /stages recorded/i }),
      ).toBeVisible();
      await page.reload();
      await expect(
        page.getByText("Step 2 of 7", { exact: true }),
      ).toBeVisible();
    },
  );

  await run(
    "reading is available without an extension",
    "en",
    width,
    async (page, base) => {
      await page.goto(`${base}/flashcards`);
      await page
        .getByRole("link", { name: "Practise reading and listening" })
        .click();
      await expect(page).toHaveURL(/\/integrated-skills/);
      await expect(
        page.getByRole("heading", { name: "Integrated Skills Path" }),
      ).toBeVisible();
    },
  );

  await run(
    "integrated dictation requires informed opt-in",
    "en",
    width,
    async (page, base) => {
      await page.addInitScript(() => {
        window.__speechStarts = 0;
        class FakeRecognition {
          start() {
            window.__speechStarts += 1;
            window.__recognition = this;
          }
          stop() {}
        }
        Object.defineProperty(window, "SpeechRecognition", {
          configurable: true,
          value: FakeRecognition,
        });
        Object.defineProperty(window, "webkitSpeechRecognition", {
          configurable: true,
          value: FakeRecognition,
        });
      });
      await page.goto(`${base}/integrated-skills`);
      const consent = page.locator('input[name="integratedBrowserSpeech"]');
      await expect(consent).not.toBeChecked();
      await expect(
        page.getByRole("button", { name: "Dictate instead of typing" }),
      ).toBeDisabled();
      await expect(
        page.getByText(/may send your voice to the browser provider/i),
      ).toBeVisible();
      await consent.check();
      await page
        .getByRole("button", { name: "Dictate instead of typing" })
        .click();
      await expect
        .poll(() => page.evaluate(() => window.__speechStarts))
        .toBe(1);
      await page.evaluate(() => {
        window.__lateSpeech = window.__recognition.onresult;
      });
      const transcript = page.getByLabel("Integrated skills evidence");
      await transcript.fill("My own words stay here.");
      await page.evaluate(() => {
        const result = [{ transcript: "late browser result" }];
        result.isFinal = true;
        window.__lateSpeech({ resultIndex: 0, results: [result] });
      });
      await expect(transcript).toHaveValue("My own words stay here.");
    },
  );

  await run(
    "German receptive practice checks the selected answer",
    "de",
    width,
    async (page, base) => {
      await page.addInitScript(() => {
        window.__voices = [{ lang: "de-DE", localService: false }];
        window.__spoken = 0;
        Object.defineProperty(window, "SpeechSynthesisUtterance", {
          configurable: true,
          value: class {
            constructor(text) {
              this.text = text;
            }
          },
        });
        Object.defineProperty(window, "speechSynthesis", {
          configurable: true,
          value: {
            getVoices: () => window.__voices,
            cancel: () => {},
            speak: () => {
              window.__spoken += 1;
            },
          },
        });
      });
      await page.goto(`${base}/fertigkeiten`);
      await page.locator('[data-level="A1"] > summary').click();
      const firstSample = page
        .locator('[data-level="A1"] [data-receptive-sample]')
        .first();
      await firstSample.locator("summary").first().click();
      await expect(
        firstSample.getByText(/این تمرین‌ها تعیین سطح نیستند/),
      ).toBeVisible();
      const switchTo = (name) =>
        firstSample.getByRole("button", { name, exact: true }).click();
      await switchTo("شنیدن");
      await firstSample
        .getByRole("button", { name: "شنیدن با صدای محلی دستگاه" })
        .click();
      await expect(
        firstSample.getByText(/صدای محلی آلمانی در دسترس نیست/),
      ).toBeVisible();
      assert.equal(await page.evaluate(() => window.__spoken), 0);
      await page.evaluate(() => {
        window.__voices = [{ lang: "de-DE", localService: true }];
      });
      await firstSample
        .getByRole("button", { name: "شنیدن با صدای محلی دستگاه" })
        .click();
      assert.equal(await page.evaluate(() => window.__spoken), 1);
      await switchTo("خواندن");
      const reading = (sample) =>
        sample
          .locator('[data-receptive-mode="reading"] [data-receptive-question]')
          .first();
      const basic = reading(firstSample);
      await basic.getByLabel("Um neun Uhr").check();
      await basic.getByRole("button", { name: "بررسی پاسخ" }).click();
      await expect(
        basic.getByText("هنوز درست نیست؛ شواهد متن را دوباره بررسی کن."),
      ).toBeVisible();
      await basic.getByLabel("Um zehn Uhr").check();
      await basic.getByRole("button", { name: "بررسی پاسخ" }).click();
      await expect(
        basic.getByText("درست است؛ پاسخ از متن به دست می‌آید."),
      ).toBeVisible();
      await switchTo("شنیدن");
      await expect(
        firstSample.locator('[data-receptive-mode="listening"] input:checked'),
      ).toHaveCount(0);
      await switchTo("خواندن");
      await expect(basic.getByLabel("Um zehn Uhr")).toBeChecked();

      await page.getByText("Lernpfad auswählen", { exact: true }).click();
      await page.getByLabel("Niveau C2 anzeigen").check();
      await page.getByRole("button", { name: "Auswahl anwenden" }).click();
      const advanced = page.locator('[data-level="C2"]');
      await advanced.locator("summary").first().click();
      await advanced
        .getByText("نمونهٔ خواندن و شنیدن", { exact: true })
        .click();
      const c2 = reading(advanced);
      await c2
        .getByLabel(
          "Die praktische Wirksamkeit ist an allen Standorten nachgewiesen.",
        )
        .check();
      await c2.getByRole("button", { name: "بررسی پاسخ" }).click();
      await expect(
        c2.getByText("هنوز درست نیست؛ شواهد متن را دوباره بررسی کن."),
      ).toBeVisible();
      await expect(
        c2.getByText(
          "اطلاعات هر بخش را مقایسه کن؛ نتیجه‌ای فراتر از متن نگیر.",
        ),
      ).toBeVisible();
      await c2
        .getByLabel(
          "Der Entwurf ist plausibel; praktische Wirksamkeit und Übertragbarkeit bleiben offen.",
        )
        .check();
      await c2.getByRole("button", { name: "بررسی پاسخ" }).click();
      await expect(
        c2.getByText("درست است؛ پاسخ از متن به دست می‌آید."),
      ).toBeVisible();
      await expect(
        c2.getByText(
          "طرح معقول و تجربهٔ نخست مثبت است، اما سنجش منظم و تعمیم به محل‌های دیگر هنوز وجود ندارد.",
        ),
      ).toBeVisible();
    },
  );

  await run(
    "German practice respects saved support language",
    "de",
    width,
    async (page, base) => {
      await page.addInitScript(() =>
        localStorage.setItem(
          "deutsch-automaticity:explanation-language",
          "English",
        ),
      );
      await page.goto(`${base}/fertigkeiten`);
      await page.locator('[data-level="A1"] > summary').click();
      await expect(
        page.getByText("Reading and listening sample", { exact: true }),
      ).toBeVisible();
      assert.equal(
        await page.evaluate(() =>
          localStorage.getItem("deutsch-automaticity:explanation-language"),
        ),
        "English",
      );
    },
  );
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
if (failures) process.exitCode = 1;
