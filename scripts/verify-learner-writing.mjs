// Real task submissions, isolated profiles, synthetic answers and loopback
// origins only. Opening a disclosure or editing a draft must not submit it.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { chromium, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(bases.length, 2);
const samples = {
  en: [
    ["A2", "I prefer tea than coffee.", "I prefer tea to coffee.", ["to"]],
    [
      "B1",
      "I have been in London yesterday.",
      "I was in London yesterday.",
      ["was"],
    ],
    [
      "B2",
      "She have a new bicycle, but the brakes doesn't work.",
      "She has a new bicycle, but the brakes don't work.",
      ["has", "don't"],
    ],
    [
      "C1",
      "If the train had left on time, we would arrived before dark.",
      null,
      "time",
    ],
    [
      "C2",
      "I received some useful advice from my colleagues yesterday.",
      null,
      "unverified",
    ],
  ],
  de: [
    ["A2", "Gestern habe ich die Prüfung gesitzt.", null, "exam"],
    [
      "B1",
      "Er hat mir gestern besucht.",
      "Er hat mich gestern besucht.",
      ["mich"],
    ],
    [
      "B2",
      "Die Ergebnisse der Studie zeigt, dass die Methode zuverlässig sind.",
      "Die Ergebnisse der Studie zeigen, dass die Methode zuverlässig ist.",
      ["zeigen", "ist"],
    ],
    [
      "C1",
      "Der Bericht, den die Mitglieder geschrieben haben, zeigen viele Probleme.",
      "Der Bericht, den die Mitglieder geschrieben haben, zeigt viele Probleme.",
      ["zeigt"],
    ],
    [
      "C2",
      "Ich habe gestern mit meinen Freunden gesprochen.",
      null,
      "unverified",
    ],
  ],
};
const browser = await chromium.launch({ channel: "msedge", headless: true });
const errors = [];
try {
  await Promise.all(
    bases.map(async (base, i) => {
      const lang = i ? "de" : "en",
        url = new URL(base);
      assert.ok(
        url.protocol === "http:" &&
          ["127.0.0.1", "localhost"].includes(url.hostname),
      );
      const { origin } = url;
      const pack = await (
        await fetch(origin + "/learning-core/curriculum-" + lang + ".json", {
          redirect: "error",
        })
      ).json();
      for (const support of ["fa", lang])
        for (const [level, before, after, kind] of samples[lang]) {
          // A fresh origin for each input keeps a previously saved answer from
          // becoming a hidden dependency of the next case.
          const ctx = await browser.newContext({
            viewport: { width: 2060, height: 820 },
            reducedMotion: "reduce",
            serviceWorkers: "block",
          });
          try {
            await ctx.route("**/*", (route) => {
              const req = route.request(),
                u = new URL(req.url());
              if (u.origin === origin && ["GET", "HEAD"].includes(req.method()))
                return route.continue();
              errors.push(
                lang + " unexpected request " + req.method() + " " + u.pathname,
              );
              return route.abort();
            });
            const key = i
              ? "deutsch-automaticity:explanation-language"
              : "english-explanation-language";
            await ctx.addInitScript(
              ([key, support]) => {
                if (localStorage.getItem(key) === null)
                  localStorage.setItem(key, support);
              },
              [key, support],
            );
            const page = await ctx.newPage();
            page.on("pageerror", (err) => errors.push(err.message));
            const cutConnection = level === "A2" && support === "fa";
            if (cutConnection)
              await page.addInitScript(() => {
                const fetchOnline = window.fetch.bind(window);
                window.fetch = (url, options) => {
                  if (url !== "/api/learner-feedback" || options?.method)
                    return fetchOnline(url, options);
                  window.reviewStatusTest = "waiting";
                  return new Promise((_, reject) => {
                    options.signal.addEventListener(
                      "abort",
                      () => {
                        window.reviewStatusTest = "aborted";
                        reject(new DOMException("Offline", "AbortError"));
                      },
                      { once: true },
                    );
                  });
                };
              });
            const task = pack.units
              .find((u) => u.learningCycle && u.level === level)
              .learningCycle.steps.find((s) => s.stage === "produce").taskId;
            await page.goto(
              origin + "/practice?task=" + encodeURIComponent(task),
              { waitUntil: "domcontentloaded" },
            );
            const input = page.locator("#practice-response"),
              card = page.locator(".correction-feedback").first();
            await expect(input).toBeEditable();
            if (cutConnection)
              assert.equal(
                await page.evaluate(() => window.reviewStatusTest),
                "waiting",
              );
            await ctx.setOffline(true);
            if (cutConnection)
              await expect
                .poll(() => page.evaluate(() => window.reviewStatusTest), {
                  timeout: 1500,
                })
                .toBe("aborted");
            await input.fill(before);
            await page.locator(".task-panel form button[type=submit]").click();
            await expect(card).toHaveAttribute(
              "data-correction-verdict",
              "not_assessed",
            );
            await expect(page.locator(".lesson-result")).toHaveAttribute(
              "data-result",
              "unscored",
            );
            await expect(input).toHaveValue(before);
            const scope = card.locator("[data-writing-scope]");
            const needsHint = kind === "time" || kind === "exam";
            if (needsHint) {
              // A question about meaning has priority over the optional workshop.
              const hint = card.locator("[data-draft-hint]");
              await expect(hint).toBeVisible();
              const choices =
                kind === "exam"
                  ? ["abgelegt", "geschrieben"]
                  : ["would arrive", "would have arrived"];
              for (const choice of choices)
                await expect(hint).toContainText(choice);
              await expect(card.locator(".correction-sentence")).toHaveCount(0);
            } else {
              await expect(scope).toBeVisible();
              await expect(scope).toHaveAttribute("lang", support);
              await expect(scope).toHaveAttribute(
                "dir",
                support === "fa" ? "rtl" : "ltr",
              );
              await expect(scope).toHaveAttribute(
                "data-writing-scope",
                after ? "partial" : "unverified",
              );
              if (after) {
                const proposed = card.locator(".correction-sentence");
                await expect(proposed).toHaveText(after);
                await expect(proposed).toHaveCSS("direction", "ltr");
                assert.deepEqual(
                  await proposed.locator("mark").allTextContents(),
                  kind,
                );
              } else {
                await expect(card.locator(".correction-sentence")).toHaveCount(
                  0,
                );
              }
            }
            // Check the whole primary exercise before manually scrolling. The
            // keyboard path to expanded details and editing is tested below.
            await page.evaluate(() => document.fonts.ready);
            for (const [width, height] of [
              [2060, 820],
              [3218, 1260],
              // Small laptops have less vertical space than a desktop
              // browser. Their Next button must still be fully visible.
              [1366, 768],
              [320, 760],
              [390, 844],
            ]) {
              await page.setViewportSize({ width, height });
              // Chromium can deliver resize before the short laptop media
              // query finishes reflow. Require all bounds on the same frame.
              await expect(async () => {
                const geometry = await page.evaluate(async () => {
                  await new Promise((done) =>
                    requestAnimationFrame(() => requestAnimationFrame(done)),
                  );
                  const bounds = (sel) =>
                    document.querySelector(sel)?.getBoundingClientRect();
                  // Use the actual sticky header of both lesson shells.
                  return {
                    meter: bounds(".lesson-meter")?.top,
                    header: bounds(".calm-practice-topbar")?.bottom,
                    bottom: bounds("[data-lesson-next]")?.bottom,
                    overflow: document.documentElement.scrollWidth - innerWidth,
                    scroll: window.scrollY,
                  };
                });
                assert(geometry.overflow <= 1, JSON.stringify(geometry));
                if (width >= 1366) {
                  assert(
                    geometry.meter >= geometry.header - 1 &&
                      geometry.bottom <= height + 1 &&
                      geometry.scroll <= 1,
                    JSON.stringify({ lang, support, level, width, geometry }),
                  );
                }
              }).toPass({ intervals: [50, 100, 150], timeout: 1500 });
              if (
                process.env.LESSON_SNAPSHOT &&
                support === "fa" &&
                [2060, 390].includes(width)
              ) {
                await page.screenshot({
                  path: resolve(
                    process.env.LESSON_SNAPSHOT,
                    lang + "-" + level + "-" + width + ".png",
                  ),
                });
              }
            }
            const more = card.locator(".lesson-feedback-details > summary");
            if (await more.count()) {
              await more.press("Enter");
              await expect(card.locator(".correction-original")).toContainText(
                before,
              );
              if (after)
                await expect(card.locator("tbody tr").first()).toBeVisible();
              await more.press("Enter");
            }
            await page.locator("[data-repair-action]").press("Enter");
            await expect(input).toBeEditable();
            await expect(input).toHaveValue(before);
            // Repeat the same answer at phone width. Resizing an already
            // completed desktop page cannot verify automatic focus on submit.
            await page.locator(".task-panel form button[type=submit]").click();
            await expect(page.locator(".lesson-result")).toHaveAttribute(
              "data-result",
              "unscored",
            );
            const firstLine = needsHint
              ? card.locator("[data-draft-hint]")
              : scope;
            await expect(firstLine).toBeInViewport({ ratio: 1 });
            await expect(input).toHaveValue(before);
            const onPhone = await firstLine.evaluate((element) => ({
              top: element.getBoundingClientRect().top,
              bar: document
                .querySelector(".calm-practice-topbar")
                .getBoundingClientRect().bottom,
              overflow:
                document.documentElement.scrollWidth - window.innerWidth,
            }));
            assert(
              onPhone.top >= onPhone.bar - 1 && onPhone.overflow <= 1,
              JSON.stringify(onPhone),
            );
            // Short LTR alternatives must not wrap into two disconnected
            // parts between guillemets in a right-to-left question.
            if (kind === "time" && support === "fa") {
              const phrase = firstLine
                .locator("bdi")
                .filter({ hasText: "would have arrived" });
              await expect(phrase).toHaveCount(1);
              assert.equal(
                await phrase.evaluate((node) => node.getClientRects().length),
                1,
              );
            }
            if (process.env.LESSON_SNAPSHOT && support === "fa") {
              await page.screenshot({
                path: resolve(
                  process.env.LESSON_SNAPSHOT,
                  lang + "-" + level + "-phone.png",
                ),
              });
            }
            assert.equal(
              await page.evaluate((key) => localStorage.getItem(key), key),
              support,
            );
            console.log(
              lang,
              support,
              level,
              "ungraded, original intact, five sizes",
            );
          } catch (error) {
            errors.push([lang, support, level, error.message].join(" "));
          } finally {
            await ctx.close();
          }
        }
    }),
  );
} finally {
  await browser.close();
}
assert.deepEqual(errors, []);
