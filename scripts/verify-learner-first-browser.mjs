import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const exercise = process.argv.includes("--exercise");
const output =
  process.env.LANGUAGE_FLOW_SCREENSHOTS ?? resolve("artifacts/learner-first");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const reports = [];

try {
  for (const [language, base] of [
    ["en", process.argv[2] ?? "http://127.0.0.1:3202"],
    ["de", process.argv[3] ?? "http://127.0.0.1:3210"],
  ]) {
    for (const width of [390, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        serviceWorkers: "block",
      });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      try {
        await page.goto(`${base}/practice`, { waitUntil: "networkidle" });
        const response = page.locator("#practice-response");
        await expect(response).toBeVisible();
        await expect(page.locator(".practice-preparation button")).toHaveCount(
          2,
        );
        const positions = await page.evaluate(() => ({
          prompt:
            document.querySelector("#practice-prompt").getBoundingClientRect()
              .top + scrollY,
          response:
            document.querySelector("#practice-response").getBoundingClientRect()
              .top + scrollY,
          overflow: document.documentElement.scrollWidth - innerWidth,
        }));
        assert.ok(
          positions.prompt < 540,
          `${language}/${width}: question at ${positions.prompt}`,
        );
        assert.ok(
          positions.response < 750,
          `${language}/${width}: response at ${positions.response}`,
        );
        assert.ok(
          positions.overflow <= 1,
          `${language}/${width}: horizontal overflow`,
        );
        await page.screenshot({
          path: resolve(output, `${language}-practice-${width}.png`),
        });

        let draftUrl;
        let draft;
        if (exercise) {
          const pack = await (
            await page.request.get(
              `${base}/learning-core/curriculum-${language}.json`,
            )
          ).json();
          const taskId = new URL(page.url()).searchParams.get("task");
          const task = pack.units
            .flatMap((unit) => unit.tasks)
            .find((row) => row.id === taskId);
          assert.ok(
            task?.acceptedAnswers.length,
            "The first task has a controlled answer",
          );
          await response.fill(task.acceptedAnswers[0]);
          await page.locator("#practice-root form button[type=submit]").click();
          const next = page.locator(".practice-independent-next");
          await expect(next).toBeVisible();
          await expect(next.locator("button")).toHaveCount(2);
          await next.locator("button.primary").click();
          await expect
            .poll(() => new URL(page.url()).searchParams.get("task"))
            .not.toBe(taskId);
          draftUrl = page.url();
          draft =
            language === "en"
              ? "Keep my personal draft exactly."
              : "Mein eigener Entwurf bleibt erhalten.";
          await response.fill(draft);
          await page.reload({ waitUntil: "networkidle" });
          await expect(response).toHaveValue(draft);
          await expect(
            page.locator(".practice-preparation button"),
          ).toHaveCount(0);
        }

        await page.goto(`${base}/studio`, { waitUntil: "networkidle" });
        if (width === 1280) {
          const rails = await page.locator("aside").evaluateAll(
            (nodes) =>
              nodes.filter((node) => {
                const style = getComputedStyle(node),
                  box = node.getBoundingClientRect();
                return (
                  node.querySelector('a[href="/"]') !== null &&
                  style.display !== "none" &&
                  style.visibility !== "hidden" &&
                  box.width > 100 &&
                  box.height > 200
                );
              }).length,
          );
          assert.equal(
            rails,
            1,
            `${language}: exactly one visible navigation rail`,
          );
          await page.screenshot({
            path: resolve(output, `${language}-studio-${width}.png`),
          });
        }
        if (language === "de") {
          await expect(
            page.getByRole("button", {
              name: /Aufnehmen|شروع ضبط/,
              exact: false,
            }),
          ).toBeVisible();
          await expect(
            page.getByRole("button", { name: /^\s*Record\s*$/, exact: false }),
          ).toHaveCount(0);
        }
        if (exercise) {
          const transcript = page.getByRole("textbox", {
            name:
              language === "en"
                ? "Your transcript"
                : /Dein Transkript|متن گفتار/,
            exact: true,
          });
          const studioDraft = `Keep this ${language} Studio draft exactly.`;
          await transcript.fill(studioDraft);
          await page.goto(base, { waitUntil: "networkidle" });
          await page.goto(`${base}/studio`, { waitUntil: "networkidle" });
          await page.reload({ waitUntil: "networkidle" });
          await expect(transcript).toHaveValue(studioDraft);
        }
        await page.goto(base, { waitUntil: "networkidle" });
        const guide = page.locator("[data-persian-route-guide]");
        await expect(guide).toHaveCount(1);
        assert.equal(await guide.getAttribute("open"), null);
        const action = page.getByRole("link", {
          // The independent task may be supplementary. Only a selected main-path
          // draft should be advertised as the next unfinished exercise.
          name: exercise
            ? /^ادامهٔ تمرین(?: نیمه‌کاره)?$/u
            : /^شروع اولین تمرین$/u,
        });
        await expect(action).toBeInViewport();
        await guide.locator("summary").focus();
        await page.keyboard.press("Enter");
        await expect(guide).toHaveAttribute("open", "");
        await expect(guide).toContainText(
          exercise ? "ادامهٔ تمرین نیمه‌کاره" : "شروع اولین تمرین",
        );
        await expect(guide).toContainText(
          language === "en" ? "Continue my plan" : "Plan fortsetzen",
        );
        if (exercise) {
          const href = await action.getAttribute("href");
          assert.ok(href?.includes("task="));
          if ((await action.innerText()).includes("نیمه‌کاره")) {
            assert.equal(
              new URL(href, base).searchParams.get("task"),
              new URL(draftUrl).searchParams.get("task"),
            );
          }
          await page.goto(draftUrl, { waitUntil: "networkidle" });
          await expect(response).toHaveValue(draft);
        }
        assert.deepEqual(errors, [], `${language}/${width}: runtime errors`);
        reports.push({
          language,
          width,
          positions,
          uniqueNavigation: true,
          compactGuide: true,
          draftCheck: exercise,
        });
      } finally {
        await context.close();
      }
    }
  }
  console.log(JSON.stringify(reports, null, 2));
} finally {
  await browser.close();
}
