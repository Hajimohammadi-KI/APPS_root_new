// Run with Node and Playwright's WebKit + Chromium. No real microphone or learner profile.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { strict as assert } from "node:assert";
const { chromium, webkit, devices, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const bases = [
  process.argv[2] ?? process.env.EN_URL ?? "http://127.0.0.1:3202",
  process.argv[3] ?? process.env.DE_URL ?? "http://127.0.0.1:3210",
];
const failures = [];
async function exercise(browser, profile, lang, base) {
  const device = devices[profile];
  const { origin } = new URL(base);
  const context = await browser.newContext({
    ...device,
    serviceWorkers: "block",
    timezoneId: "Europe/Berlin",
  });
  const prefix = lang + " " + profile;
  const problems = [];
  try {
    // Keep tests read-only on the production origins, too.
    await context.route("**/*", (route) => {
      const req = route.request();
      const readOnly = ["GET", "HEAD"].includes(req.method());
      if (!readOnly) problems.push("unexpected " + req.method());
      return readOnly && new URL(req.url()).origin === origin
        ? route.continue()
        : route.abort();
    });
    await context.addInitScript(() => {
      if (navigator.mediaDevices)
        Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
          value: async () => {
            throw new DOMException(
              "Test permission refusal",
              "NotAllowedError",
            );
          },
        });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(18000);
    page.setDefaultNavigationTimeout(40000);
    await page.clock.setFixedTime(new Date(Date.UTC(2026, 11, 22, 12)));
    const open = async (path, ready) => {
      const response = await page.goto(origin + path, {
        waitUntil: "domcontentloaded",
      });
      assert.equal(response.status(), 200, path);
      await page.locator(ready).first().waitFor();
    };
    const activate = async (target) => {
      if (device.hasTouch) await target.tap();
      else {
        await target.focus();
        await target.press("Enter");
      }
    };
    const check = async (label, actions = "") => {
      const issues = await page.evaluate(
        async ({ touch, actions, width }) => {
          await document.fonts.ready;
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
          const errors = [];
          const viewport =
            document.querySelector("meta[name=viewport]")?.content ?? "";
          if (
            !viewport.includes("width=device-width") ||
            /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1\b/i.test(viewport)
          )
            errors.push("viewport disables zoom");
          if (document.documentElement.scrollWidth > width + 1)
            errors.push(
              "overflow " +
                document.documentElement.scrollWidth +
                " > " +
                width,
            );
          if (touch) {
            if (!viewport.includes("viewport-fit=cover"))
              errors.push("viewport-fit missing");
            const fields = document.querySelectorAll(
              "textarea,select,input[type=text],input[type=time]",
            );
            for (const el of fields) {
              if (!el.getBoundingClientRect().width) continue;
              const size = parseFloat(getComputedStyle(el).fontSize);
              if (size < 16)
                errors.push(
                  (el.id || el.className || el.tagName) +
                    " font " +
                    size +
                    "px",
                );
            }
            if (actions)
              for (const el of document.querySelectorAll(actions)) {
                const { width, height } = el.getBoundingClientRect();
                if (width > 0 && Math.min(width, height) < 44)
                  errors.push(
                    (el.id || el.tagName) + " target " + width + "×" + height,
                  );
              }
          }
          return [...new Set(errors)];
        },
        { touch: device.hasTouch, actions, width: page.viewportSize().width },
      );
      if (issues.length) problems.push(label + " " + issues.join(", "));
    };
    const homeLink = page.locator(".lh-coach-link");
    await open("/", ".lh-coach-link");
    await check("home", ".lh-coach-link");
    await activate(homeLink);
    const start = page.locator("[data-coach-form] [type=submit]");
    await start.waitFor();
    await check("setup", "[data-coach-form] [type=submit]");
    await activate(start);
    const answer = page.locator("[data-response]");
    const voice = page.locator("[data-coach-voice]");
    await answer.waitFor();
    await voice.waitFor();
    await check(
      "coach",
      "[data-run-clock],[data-send],[data-voice-start],.ac-actions label,.ac-foot label",
    );
    if ((await voice.getAttribute("data-voice-state")) !== "unsupported") {
      await activate(voice.locator("[data-voice-start]"));
      await expect(voice).toHaveAttribute("data-voice-state", "error");
    }
    const wrong =
      lang === "en"
        ? "Then we the error can find."
        : "Dann wir können den Fehler finden.";
    if (device.hasTouch) await answer.tap();
    else await answer.focus();
    await expect(answer).toBeFocused();
    await page.keyboard.insertText(wrong);
    if (device.hasTouch) {
      const { width, height } = device.viewport;
      await page.setViewportSize({ width: height, height: width });
      await check("rotated coach", "[data-send]");
      await expect(answer).toHaveValue(wrong);
    }
    await activate(page.locator("[data-send]"));
    await expect(page.locator("[data-verdict=error]")).toBeVisible();
    await check("feedback");
    for (const [path, ready, actions] of [
      [
        "/practice?task=" +
          lang +
          ".c.001.cycle-202611042.transfer.writing&from=learning-path&level=A1",
        "#practice-response",
        "#practice-response",
      ],
      [
        lang === "en" ? "/grammar" : "/grammatik",
        "#checkBtn",
        "#previousBtn,#checkBtn,#nextBtn",
      ],
      ["/studio", "textarea[data-no-context-help]", "summary"],
    ]) {
      await page.setViewportSize(device.viewport);
      await open(path, ready);
      await check(path.split("?")[0], actions);
      if (profile === "iPad Pro 11") {
        const { width, height } = device.viewport;
        await page.setViewportSize({ width: height, height: width });
        await check("landscape " + path.split("?")[0], actions);
      }
    }
  } catch (error) {
    problems.push(error.message.slice(0, 600));
  } finally {
    await context.close();
  }
  if (problems.length) failures.push(prefix + " " + problems.join(" | "));
  else console.log(prefix, "passed");
}
for (const [engine, profiles] of [
  [webkit, ["iPhone SE", "iPhone 13", "iPad Pro 11", "Desktop Safari"]],
  [chromium, ["Pixel 7"]],
]) {
  const browser = await engine.launch({ headless: true });
  try {
    for (const profile of profiles) {
      await Promise.all(
        bases.map((base, index) =>
          exercise(browser, profile, index ? "de" : "en", base),
        ),
      );
    }
  } finally {
    await browser.close();
  }
}
if (failures.length) throw Error(failures.join("\n"));
