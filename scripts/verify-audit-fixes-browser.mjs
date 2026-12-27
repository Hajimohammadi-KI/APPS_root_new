import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  join(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium, expect } = require("@playwright/test");
const folder = await mkdtemp(join(tmpdir(), "language-audit-fixed-"));
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
  ],
});
try {
  for (const width of process.env.AUDIT_WIDTH
    ? [Number(process.env.AUDIT_WIDTH)]
    : [390, 1280])
    for (const [lang, base] of [
      ["en", process.argv[2] ?? "http://127.0.0.1:3202"],
      ["de", process.argv[3] ?? "http://127.0.0.1:3210"],
    ].filter(
      ([lang]) =>
        !process.env.AUDIT_LANGUAGE || lang === process.env.AUDIT_LANGUAGE,
    )) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        serviceWorkers: "block",
        permissions: ["microphone"],
      });
      const origin = new URL(base).origin;
      const external = [];
      const posts = [];
      await context.route("**/*", (r) => {
        if (r.request().method() === "POST") posts.push(r.request().url());
        if (new URL(r.request().url()).origin !== origin) {
          external.push(r.request().url());
          return r.abort();
        }
        return r.continue();
      });
      await context.addInitScript((lang) => {
        localStorage.setItem(
          lang === "en"
            ? "english-explanation-language"
            : "deutsch-automaticity:explanation-language",
          lang === "en" ? "fa" : "فارسی",
        );
        localStorage.setItem("private-qa-canary", "never-export-this");
        window.Worker = class {
          constructor() {
            throw Error("QA: local model intentionally unavailable");
          }
        };
      }, lang);
      const page = await context.newPage();
      page.setDefaultTimeout(20000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const task =
        lang === "en"
          ? "en.c.079.transfer.0.writing.clarity-202611064.c2-transfer-20261112"
          : "de.c.137.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
      await page.goto(base + "/practice?task=" + task, {
        waitUntil: "networkidle",
      });
      const c2 =
        lang === "en"
          ? "The report was approved by the researcher after the meeting.\nThe report was approved by the supervisor after the meeting."
          : "Keines der fünf Ergebnisse war signifikant.";
      await page.locator("#practice-response").fill(c2);
      await page
        .getByRole("button", { name: "ذخیرهٔ پاسخ", exact: true })
        .click();
      await expect(page.locator(".feedback")).toContainText(
        lang === "en" ? "ملاقات پیش از تأیید گزارش" : "سه نتیجه",
      );
      await expect(
        page.locator('[data-feedback-category="unscored"]'),
      ).toBeVisible();
      await page.reload({ waitUntil: "networkidle" });
      await expect(page.locator("#practice-response")).toHaveValue(c2);
      await page.goto(base + "/studio", { waitUntil: "networkidle" });
      const transcript = page.locator("#studio-recording textarea");
      await transcript.fill(
        lang === "en"
          ? "I am a nurse. How about you?"
          : "Ich arbeite als Krankenpflegerin. Und du?",
      );
      await page
        .getByRole("button", { name: "پرسش پیگیری", exact: true })
        .click();
      const earlier =
        lang === "en"
          ? "I care for patients in a hospital."
          : "Ich betreue Patienten im Krankenhaus.";
      await page.locator("#conversation-followup-1").fill(earlier);
      await transcript.fill(
        lang === "en"
          ? "I live in Berlin. How about you?"
          : "Ich wohne in Berlin. Und du?",
      );
      await page
        .getByRole("button", { name: "پرسش پیگیری", exact: true })
        .click();
      await expect(page.locator("#conversation-followup-1")).toHaveValue("");
      await page.locator(".followup-history > summary").click();
      await expect(page.locator(".followup-history")).toContainText(earlier);
      await page
        .locator("#conversation-followup-1")
        .fill(
          lang === "en"
            ? "My neighborhood has a library."
            : "In meiner Umgebung gibt es eine Bibliothek.",
        );
      await page.getByRole("button", { name: "پرسش دوم", exact: true }).click();
      await page
        .locator("#conversation-followup-2")
        .fill("My second saved answer.");
      await page.reload({ waitUntil: "networkidle" });
      await page
        .getByRole("button", { name: "پرسش پیگیری", exact: true })
        .click();
      await page.getByRole("button", { name: "پرسش دوم", exact: true }).click();
      await expect(page.locator("#conversation-followup-2")).toHaveValue(
        "My second saved answer.",
      );
      await page
        .locator("#conversation-followup-1")
        .fill("A changed earlier response.");
      await expect(page.locator("#conversation-followup-2")).toHaveCount(0);
      await page.locator(".followup-history > summary").click();
      await expect(page.locator(".followup-history")).toContainText(
        "My second saved answer.",
      );
      if (width === 1280) {
        const recorder = page.locator("#studio-recording");
        const start = recorder.getByRole("button", {
          name: lang === "en" ? /^Record$/ : "شروع ضبط",
          exact: true,
        });
        const stop = recorder.getByRole("button", {
          name: lang === "en" ? /Stop$/ : /توقف ضبط/u,
          exact: true,
        });
        await start.click();
        await expect(stop).toBeEnabled();
        await page.waitForTimeout(500);
        await stop.click();
        await page.locator(".speech-practice-disclosure > summary").click();
        const human = page.locator(".human-speech-review");
        // The learner's recording controls above keep their own language.
        await expect(human).toHaveAttribute("lang", lang);
        await expect(human).toHaveAttribute("dir", "ltr");
        await human.locator("summary").click();
        await human.locator("textarea").fill("Please review word stress.");
        const downloadPromise = page.waitForEvent("download");
        await human
          .getByRole("button", {
            name:
              lang === "de"
                ? "Paket für die Lehrkraft herunterladen"
                : "Download audio review packet",
          })
          .click();
        const downloaded = await downloadPromise;
        const html = await readFile(await downloaded.path(), "utf8");
        assert.ok(html.includes("data:audio/"));
        // Quoted notes are independent of the language used for instructions.
        assert.ok(html.includes("Please review word stress."));
        assert.doesNotMatch(html, /lang="fa"|dir="rtl"|\p{Script=Arabic}/u);
        assert.ok(!html.includes("never-export-this"));
      }
      if (lang === "en") {
        await page.goto(
          base + "/integrated-skills?unit=a1-family&skill=listening",
          { waitUntil: "networkidle" },
        );
        await expect(
          page.getByRole("heading", { name: "Talk about family and friends" }),
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Show support", exact: true }),
        ).toBeVisible();
        // The family lesson now has two checks. Keep the saved answer and
        // its feedback tied to the same question even if the order changes.
        const check = page
          .getByRole("region", { name: "Check one detail" })
          .filter({
            has: page.getByRole("group", {
              name: "When do Sara and her sibling visit their parents?",
              exact: true,
            }),
          });
        await expect(check).toHaveCount(1);
        await check.getByLabel("On Sunday").check();
        await check.getByRole("button", { name: "Check detail" }).click();
        await expect(check.getByRole("status")).toContainText("Not yet");
        await page.reload({ waitUntil: "networkidle" });
        await expect(check.getByLabel("On Sunday")).toBeChecked();
        await expect(check.getByRole("status")).toContainText("Not yet");
        await check.getByLabel("On Saturday").check();
        await check.getByRole("button", { name: "Check detail" }).click();
        await page.reload({ waitUntil: "networkidle" });
        await expect(check.getByLabel("On Saturday")).toBeChecked();
        await expect(check.getByRole("status")).toContainText("Correct.");
        // The six vocabulary notes use their own textareas. Only the mission
        // answer should affect the stage count tested below.
        await page
          .getByRole("textbox", {
            name: "Integrated skills evidence",
            exact: true,
          })
          .fill("blue banana zebra");
        await page
          .getByRole("button", {
            name: "Save response and continue",
            exact: true,
          })
          .click();
        await expect(page.locator("#active-mission")).toContainText(
          "14% stages recorded",
        );
        await page.locator(".integrated-navigator > summary").click();
        await expect(page.locator(".integrated-navigator")).toContainText(
          "Recorded practice",
        );
        await expect(page.locator(".integrated-navigator")).not.toContainText(
          "Level quality gate",
        );
        await page.goto(
          base + "/integrated-skills?unit=c2-multisource&skill=reading",
          { waitUntil: "networkidle" },
        );
        await expect(
          page.getByRole("heading", {
            name: "Reconstruct a multi-source account",
          }),
        ).toBeVisible();
        await expect(
          page.getByRole("region", { name: "Check one detail" }),
        ).toHaveCount(2);
        const support = page.getByRole("button", {
          name: "Show support",
          exact: true,
        });
        if (await support.isVisible()) await support.click();
        await expect(page.locator("#active-mission")).toContainText(
          "Decision log:",
        );
      } else {
        await page.goto(base + "/fertigkeiten?level=A1", {
          waitUntil: "networkidle",
        });
        const level = page.locator('[data-level="A1"]');
        await level.locator("summary").first().click();
        // Mina's reading and listening checks share options, but their saved
        // selections must remain independent across a reload.
        const sampleA1 = level
          .getByText("نمونهٔ دوم خواندن و شنیدن", { exact: true })
          .locator("..");
        const card = sampleA1.locator("[data-receptive-question]").filter({
          has: page.getByRole("group", {
            name: "An welchem Tag hat Mina den Termin?",
            exact: true,
          }),
        });
        await sampleA1.locator("summary").first().click();
        await expect(card).toHaveCount(1);
        await card.getByLabel("Am Montag").check();
        await card.getByRole("button", { name: "بررسی پاسخ" }).click();
        await expect(card.getByRole("status")).toContainText("هنوز درست نیست");
        await page.reload({ waitUntil: "networkidle" });
        await level.locator("summary").first().click();
        await sampleA1.locator("summary").first().click();
        await expect(card.getByLabel("Am Montag")).toBeChecked();
        await expect(card.getByRole("status")).toContainText("هنوز درست نیست");
        await card.getByLabel("Am Dienstag").check();
        await card.getByRole("button", { name: "بررسی پاسخ" }).click();
        await page.reload({ waitUntil: "networkidle" });
        await level.locator("summary").first().click();
        await sampleA1.locator("summary").first().click();
        await expect(card.getByLabel("Am Dienstag")).toBeChecked();
        await expect(card.getByRole("status")).toContainText("درست است");
        await page.goto(base + "/fertigkeiten?level=C2", {
          waitUntil: "networkidle",
        });
        const c2level = page.locator('[data-level="C2"]');
        await c2level.locator("summary").first().click();
        const sample = c2level
          .getByText("نمونهٔ خواندن و شنیدن", { exact: true })
          .locator("..");
        await sample.locator("summary").first().click();
        await sample
          .getByText("نمایش متن برای خواندن", { exact: true })
          .click();
        await expect(sample).toContainText("Öffentliche Zusammenfassung:");
        await expect(
          c2level.getByText("نمونهٔ خواندن و شنیدن · 4", { exact: true }),
        ).toBeVisible();
      }
      await page.goto(base + (lang === "en" ? "/progress" : "/fortschritt"), {
        waitUntil: "networkidle",
      });
      const reviews = page.locator(".receptive-review-summary");
      await reviews.locator("summary").first().click();
      await expect(reviews).toContainText(
        lang === "en" ? "When do Sara" : "An welchem Tag",
      );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      );
      assert.equal(overflow, false);
      assert.deepEqual(errors, []);
      assert.deepEqual(posts, []);
      assert.deepEqual(external, []);
      await page.screenshot({
        path: join(folder, `${lang}-${width}.png`),
        fullPage: true,
      });
      console.log(
        `${lang} ${width}: C2, question-bound drafts, durable receptive review, activity labels${width === 1280 ? " and original-audio handoff" : ""} passed.`,
      );
      await context.close();
    }
  console.log(`Screenshots: ${folder}`);
} finally {
  await browser.close();
}
