import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const bases = process.argv.slice(2, 4);
if (!bases.length) bases.push("http://127.0.0.1:3202", "http://127.0.0.1:3210");
assert.equal(bases.length, 2);
const browser = await chromium.launch({ channel: "msedge", headless: true });
const failures = [];
try {
  await Promise.all(
    bases.map(async (base, index) => {
      const url = new URL(base).origin,
        lang = index ? "de" : "en";
      const marker = await (await fetch(url + "/web-release.json")).json();
      for (const width of [390, 1280]) {
        const context = await browser.newContext({
          viewport: { width, height: 844 },
          serviceWorkers: "block",
          acceptDownloads: true,
        });
        const page = await context.newPage(),
          errors = [],
          writes = [];
        const remote = url.startsWith("https://");
        page.setDefaultTimeout(remote ? 30000 : 7500);
        page.setDefaultNavigationTimeout(32000);
        await context.route("**/*", (route) => {
          const req = route.request();
          if (!["GET", "HEAD"].includes(req.method()))
            writes.push(req.method());
          if (
            !["GET", "HEAD"].includes(req.method()) ||
            new URL(req.url()).origin !== url
          )
            return route.abort();
          return route.continue();
        });
        page.on("pageerror", (e) => errors.push(e.message));
        const open = async (route) => {
          const r = await page.goto(url + route, {
            waitUntil: "domcontentloaded",
          });
          assert.equal(r.status(), 200);
        };
        const verify = async (name, check) => {
          try {
            await check();
            console.log(lang, width, name, "pass");
          } catch (e) {
            failures.push([lang, width, name, e.message.slice(0, 320)]);
          }
        };
        try {
          await verify("advisory grammar", async () => {
            await open(
              "/practice?task=" +
                lang +
                ".c.001.cycle-202611042.transfer.writing&from=learning-path&level=A1",
            );
            const input = page.locator("#practice-response");
            const [source, target] = index
              ? width === 390
                ? [
                    "Sattt zu lerenn, sah sie fern.",
                    "Statt zu lernen, sah sie fern.",
                  ]
                : [
                    "Wir fahren mit den Zug nach Hamburg.",
                    "Wir fahren mit dem Zug nach Hamburg.",
                  ]
              : width === 390
                ? [
                    "My sister work at a bakery near the station.",
                    "My sister works at a bakery near the station.",
                  ]
                : [
                    "The information you sent me were helpful.",
                    "The information you sent me was helpful.",
                  ];
            await input.fill(source);
            await open("/");
            const optional = page.locator("[data-optional-draft]");
            await page
              .locator("[data-learning-path-primary]")
              .first()
              .waitFor();
            await expect(optional).toBeVisible({ timeout: 3500 });
            await expect(
              page.locator("[data-learning-path-primary]").first(),
            ).not.toHaveAttribute("href", /transfer\.writing/);
            await optional.click();
            await input.waitFor();
            await expect(input).toHaveValue(source);
            await page.locator(".task-panel form button[type=submit]").click();
            await expect(input).toBeDisabled();
            await expect(page.locator(".lesson-result")).toContainText(
              "بدون نمره",
            );
            await expect(
              page.locator(".correction-sentence").first(),
            ).toHaveText(target, { timeout: 2500 });
            await expect(input).toHaveValue(source);
            // A completed daily step advances on general re-entry. Reopen
            // this specific task to check the original submitted response.
            await open(
              "/practice?task=" +
                lang +
                ".c.001.cycle-202611042.transfer.writing",
            );
            await input.waitFor();
            await expect(input).toHaveValue(source);
          });
          await verify("history at entry", async () => {
            await open(index ? "/fortschritt" : "/progress");
            await page
              .getByRole("link", {
                name: /Review saved responses|Gespeicherte Antworten prüfen/i,
              })
              .first()
              .click();
            const history = page.locator("#practice-history");
            // The hosted practice bundle is loaded after navigation. Keep
            // the focus and position checks tied to the rendered history.
            await history.waitFor({ state: "attached" });
            await expect(history).toHaveJSProperty("open", true);
            const summary = history.locator(":scope > summary");
            await expect(summary).toBeInViewport({ ratio: 0.9, timeout: 2800 });
            await expect(summary).toBeFocused();
            const y = (await summary.boundingBox()).y;
            assert.ok(y >= 54 && y < 635, "heading not readable at " + y);
            assert.ok(
              (await history.innerText()).includes(
                index ? "Prüfung ausstehend" : "Awaiting review",
              ),
            );
          });
          await verify("backup visible above settings panels", async () => {
            await open(index ? "/einstellungen" : "/settings");
            const link = page.locator('a[href="#backup"]');
            await expect(link).toBeInViewport({ ratio: 1 });
            await link.press("Enter");
            await expect(page.locator("button#backup")).toBeFocused();
            await expect(page.locator("button#backup")).toBeInViewport({
              ratio: 1,
            });
          });
          await verify("privacy matches options", async () => {
            await open("/privacy");
            const text = await page.locator("main").first().innerText();
            assert.match(text, /OpenAI/u);
            assert.match(text, /LanguageTool/u);
            assert.doesNotMatch(text, /Distribution owners/u);
            await expect(
              page.locator('a[href="/support#local-report"]').first(),
            ).toBeVisible();
          });
          await verify(
            "local report without a network or learner data",
            async () => {
              await open("/support#local-report");
              // Visibility alone passed even with the form four screens
              // below the link. Verify the destination after hydration.
              const heading = page.locator("#contact-title");
              await expect(heading).toBeFocused({ timeout: 7500 });
              // The preferred help language can change the height of the
              // preceding guide. Check the settled layout, not a transient frame.
              await page.waitForLoadState("networkidle");
              await page.evaluate(() => document.fonts.ready.then(() => true));
              await expect(heading).toBeInViewport({ ratio: 1 });
              await expect
                .poll(async () => {
                  const y = (await heading.boundingBox())?.y ?? -1;
                  return y >= 56 && y <= 180;
                })
                .toBe(true);
              await page.keyboard.press("Tab");
              await expect(page.locator("#contact-category")).toBeFocused();
              // A 44px select can be visually empty when a desktop style
              // consumes its entire height with padding on a small screen.
              assert(
                await page.locator("#contact-category").evaluate((select) => {
                  const s = getComputedStyle(select);
                  const height =
                    select.clientHeight -
                    parseFloat(s.paddingTop) -
                    parseFloat(s.paddingBottom);
                  const width =
                    select.clientWidth -
                    parseFloat(s.paddingLeft) -
                    parseFloat(s.paddingRight);
                  const canvas = document
                    .createElement("canvas")
                    .getContext("2d");
                  canvas.font = s.fontSize + " " + s.fontFamily;
                  return (
                    height >= parseFloat(s.fontSize) &&
                    Array.from(select.options).every(
                      (item) => canvas.measureText(item.text).width <= width,
                    )
                  );
                }),
              );
              const message = page.locator("#contact-message");
              await expect(message).toBeVisible({ timeout: 2600 });
              await page.waitForLoadState("networkidle");
              const save = page.locator("#download-feedback");
              await expect(save).toBeDisabled();
              const note = "آزمون محلی • Rückmeldung & feedback";
              await page.locator("#contact-category").selectOption("content");
              await message.fill(note);
              await expect(save).toBeEnabled();
              await context.setOffline(true);
              try {
                const pending = page.waitForEvent("download");
                await save.click();
                const download = await pending;
                const text = await readFile(await download.path(), "utf8");
                assert.ok(text.includes(marker.release));
                assert.ok(text.includes(note));
                assert.ok(
                  text.includes(index ? "DeutschFlow" : "English Automaticity"),
                );
                assert.ok(
                  text.includes(index ? "Inhaltsproblem" : "Content problem"),
                );
                assert.ok(
                  !/Sattt|My sister|mit den Zug|information you sent|task=|https?:|@/u.test(
                    text,
                  ),
                );
                await expect(message).toHaveValue(note);
                assert.equal(
                  await page.evaluate(
                    () => document.documentElement.scrollWidth > innerWidth + 1,
                  ),
                  false,
                );
              } finally {
                await context.setOffline(false);
              }
            },
          );
          if (errors.length || writes.length)
            failures.push([lang, width, errors, writes]);
        } finally {
          await context.close();
        }
      }
    }),
  );
} finally {
  await browser.close();
}
if (failures.length) {
  console.error(JSON.stringify(failures, null, 2));
  process.exitCode = 1;
}
