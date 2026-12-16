// Only GETs for the local or canonical apps. Each run has an isolated profile.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { mkdir } from "node:fs/promises";
const { chromium, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const bases = process.argv.slice(2, 4);
if (bases.length !== 2) throw Error("Supply English and German origins");
const browser = await chromium.launch({ channel: "msedge", headless: true });
const photos = process.env.SUPPORT_PREVIEWS;
if (photos) await mkdir(photos, { recursive: true });
let failures = 0;
try {
  for (const width of [360, 1280, 320]) {
    await Promise.all(
      bases.map(async (origin, i) => {
        const base = new URL(origin).origin;
        const lang = i ? "de" : "en",
          key = "automaticity:v2:" + lang + ":learning-support",
          pref = i ? "GrammarAutomaticityV11_de" : "grammar-automaticity:v27";
        const ctx = await browser.newContext({
          viewport: { width, height: width === 320 ? 660 : 850 },
          serviceWorkers: "block",
          reducedMotion: "reduce",
        });
        await ctx.route("**/*", (route) =>
          route.request().method() === "GET" &&
          new URL(route.request().url()).origin === base &&
          !new URL(route.request().url()).pathname.startsWith("/api/")
            ? route.continue()
            : route.abort(),
        );
        const page = await ctx.newPage(),
          errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.setDefaultTimeout(7500);
        const snap = async (label) => {
          if (photos)
            await page.screenshot({
              path: resolve(photos, lang + "-" + width + "-" + label + ".png"),
            });
        };
        const fits = async () =>
          expect(
            await page.evaluate(
              () =>
                document.documentElement.scrollWidth <= innerWidth + 1 &&
                [...document.querySelectorAll("dialog[open],.ls-body")].every(
                  (e) => e.scrollWidth <= e.clientWidth + 1,
                ),
            ),
          ).toBe(true);
        const read = () =>
          page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
        const open = page.locator("[data-support-open]"),
          box = page.locator("dialog[data-learning-support]"),
          save = box.locator("[data-apply-support]");
        const patch = async () => {
          await open.click();
          await expect(box).toBeVisible();
        };
        try {
          await page.goto(base);
          await page.locator(".lh-primary").waitFor();
          await snap("home");
          await expect(open).toBeVisible({ timeout: 4000 });
          expect(await read()).toBe(null);
          await open.press("Enter");
          await expect(box).toBeVisible();
          const inputs = box.locator('input[type="checkbox"]');
          await expect(inputs).toHaveCount(15);
          await fits();
          await inputs.first().check();
          await page.keyboard.press("Escape");
          await expect(open).toBeFocused();
          expect(await read()).toBe(null);
          await patch();
          for (const el of await inputs.all()) await el.check();
          await box.locator('input[value="3"]').check();
          await box.locator(".ls-body").evaluate((x) => (x.scrollTop = 0));
          await snap("choices");
          await fits();
          await save.click();
          await expect(box).not.toBeVisible();
          expect((await read()).aids).toHaveLength(15);
          expect((await read()).minutes).toBe(3);
          await page.reload();
          await expect(page.locator("html")).toHaveAttribute(
            "data-learning-aids",
            /reading/,
          );
          await fits();
          await snap("saved");
          await page.goto(base + (i ? "/einstellungen" : "/settings"));
          await patch();
          await expect(box.locator("input:checked")).toHaveCount(16);
          await fits();
          await box.locator('input[value="large"]').uncheck();
          await box.locator('input[value="5"]').check();
          await save.click();
          const saved = await read();
          expect(saved.aids).toHaveLength(14);
          expect(saved.aids).not.toContain("large");
          expect(saved.minutes).toBe(5);
          const before = await page.evaluate(
            (k) =>
              JSON.parse(localStorage.getItem(k) || "{}").settings?.textScale,
            pref,
          );
          if (width === 360) await page.clock.install();
          await page.goto(
            base +
              "/practice?task=" +
              lang +
              ".c.001.vary.pattern-20261002.speaking",
          );
          const answer = page.locator("#practice-response");
          await expect(answer).toBeEditable();
          // With text preferred, a learner must reach the answer before the mic.
          expect(
            await answer.evaluate((node) =>
              Boolean(
                node.compareDocumentPosition(
                  document.querySelector(".recording button"),
                ) & Node.DOCUMENT_POSITION_FOLLOWING,
              ),
            ),
            "Answer precedes microphone",
          ).toBe(true);
          await expect(
            page.locator('label[for="practice-response"]'),
          ).toContainText("بدون میکروفون");
          await expect(page.locator("[data-support-tools]")).toBeVisible();
          await fits();
          await snap("practice");
          const tools = page.locator("[data-support-tools]");
          await tools.locator("summary").first().click();
          await fits();
          await snap("tools");
          for (const action of [
            "read",
            "chunk",
            "review",
            "return",
            "situation",
            "pause",
            "connection",
            "steps",
          ])
            await expect(
              tools.locator('[data-aid-action="' + action + '"]'),
            ).toBeVisible();
          await tools.locator('[data-aid-action="chunk"]').click();
          await expect(tools.locator("[data-phrase]")).not.toBeEmpty();
          await tools.locator('[data-aid-action="pause"]').click();
          await expect(
            tools.locator('[data-aid-action="pause"]'),
          ).toHaveAttribute("aria-pressed", "true");
          const rest = page.locator(".ls-rest");
          if (width === 360) {
            await page.clock.fastForward(310000);
            await expect(rest).toBeHidden();
          }
          await tools.locator('[data-aid-action="pause"]').click();
          if (width === 360) {
            await page.clock.fastForward(301000);
            await expect(rest).toBeVisible();
            await expect(answer).toBeEditable();
            await rest.locator("button").click();
            await expect(rest).toBeHidden();
          }
          const text = i ? "Ich bin bereit." : "I am ready.";
          await answer.fill(text);
          if (width === 1280) {
            // Updating in another tab must not discard an in-progress response.
            const other = await ctx.newPage();
            await other.goto(base + (i ? "/einstellungen" : "/settings"));
            for (const prefer of [false, true]) {
              await other.locator("[data-support-open]").click();
              await other
                .locator('dialog input[value="text"]')
                .setChecked(prefer);
              await other.locator("[data-apply-support]").click();
              await expect
                .poll(() =>
                  answer.evaluate((node) =>
                    Boolean(
                      node.compareDocumentPosition(
                        document.querySelector(".recording button"),
                      ) & Node.DOCUMENT_POSITION_FOLLOWING,
                    ),
                  ),
                )
                .toBe(prefer);
              await expect(answer).toHaveValue(text);
            }
            await other.close();
          }
          await page.reload();
          await expect(answer).toHaveValue(text);
          await expect(page.locator(".recording button").first()).toBeEnabled();
          await page.locator(".task-panel form button[type=submit]").click();
          await expect(page.locator(".lesson-result")).toContainText("فقط متن");
          await expect(page.locator("[data-encouragement]")).toBeVisible();
          await page.locator("[data-lesson-next]").click();
          await expect(answer).toHaveValue("");
          await fits();
          await page.goto(base + (i ? "/grammatik" : "/grammar"));
          await expect(page.locator("html")).toHaveAttribute(
            "data-learning-aids",
            /reading/,
          );
          await fits();
          await page.goto(base + (i ? "/einstellungen" : "/settings"));
          await patch();
          await box.locator("[data-clear-support]").click();
          await save.click();
          expect((await read()).aids).toEqual([]);
          await expect(page.locator("html")).not.toHaveAttribute(
            "data-learning-aids",
            /reading/,
          );
          expect(
            await page.evaluate(
              (k) =>
                JSON.parse(localStorage.getItem(k) || "{}").settings?.textScale,
              pref,
            ),
          ).toBe(before);
          expect(errors).toEqual([]);
          console.log(
            lang,
            width,
            "15 modes, edit, reload, keyboard, text fallback, draft, reset OK",
          );
        } catch (e) {
          failures++;
          console.error(lang, width, e.message.slice(0, 395));
          await snap("failed");
        } finally {
          await ctx.close();
        }
      }),
    );
    if (failures) break;
  }
} finally {
  await browser.close();
}
if (failures) process.exitCode = 1;
