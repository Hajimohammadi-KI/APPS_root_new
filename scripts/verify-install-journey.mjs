// Run with Node and two origins. A fresh, read-only browser profile per
// device keeps the host's shortcuts, student work and installed apps intact.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { chromium, webkit, devices, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(bases.length, 2, "Supply the English and German origins");

// Use touch and desktop input separately. An iPad can request the desktop
// site. An Android tablet does not always include Mobile in its browser ID.
const desktop = devices["Desktop Chrome"];
const windows = {
  ...desktop,
  userAgent:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0",
};
const tablet = {
  ...devices["Pixel 7"],
  userAgent:
    "Mozilla/5.0 (Linux; Android 14; Tablet) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36",
};
const cases = [
  [
    chromium,
    [
      ["pc", windows, "windows", 1440, 900],
      ["surface", { ...windows, hasTouch: true }, "windows", 820, 1080],
      ["phone", devices["Pixel 7"], "android", 360, 800],
      ["tablet", tablet, "android", 800, 1024],
    ],
  ],
  [
    webkit,
    [
      ["mac", devices["Desktop Safari"], "mac", 1366, 820],
      ["ipad", devices["iPad Pro 11"], "ipad", 834, 1112],
      ["iphone", devices["iPhone 13"], "iphone", 390, 844],
      ["small", devices["iPhone SE"], "iphone", 320, 568],
    ],
  ],
];
const menu = {
  iphone: /Home Screen/,
  ipad: /Home Screen/,
  mac: /Add to Dock/,
  android: /Install and create shortcut/,
  windows: /Install this site as an app/,
};

async function journey(
  browser,
  [name, profile, platform, width, height],
  origin,
  lang,
) {
  const context = await browser.newContext({
    ...profile,
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const errors = [];
  try {
    // No browser profile writes back to any account. Restrict resource loads
    // to the tested app even when a test runs on a public production origin.
    await context.route("**/*", (route) => {
      const r = route.request();
      return ["GET", "HEAD"].includes(r.method()) &&
        new URL(r.url()).origin === origin
        ? route.continue()
        : route.abort();
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message.slice(0, 200)));
    page.setDefaultNavigationTimeout(60000);
    page.setDefaultTimeout(15500);
    await page.goto(origin + "/", { waitUntil: "domcontentloaded" });
    const guide = page.locator("#install .device-guide");
    await expect(guide).toHaveAttribute("data-platform", platform, {
      timeout: 23000,
    });
    const link = page.locator('.lh-heading a[href="#install"]');
    const summary = page.locator("#install > summary");
    const steps = guide.locator("ol");
    const start = page.locator(".lh-primary").first();
    await expect(link).toBeInViewport({ ratio: 1, timeout: 6000 });
    // A real page reads its explanation language after the server renders.
    await expect(link).toHaveText("نصب");
    await expect(start).toBeInViewport({ ratio: 1 });
    const top = Math.round((await link.boundingBox()).y);
    assert((await link.boundingBox()).height >= 44, "install touch area");
    const open = () => (profile.hasTouch ? link.tap() : link.press("Enter"));
    await open();
    await expect(guide).toBeVisible();
    await expect(summary).toBeFocused();
    await expect(steps).toContainText(menu[platform]);
    await expect(steps).toHaveAttribute("dir", "rtl");
    // On touch devices the shell already reserves the safe area. Repeating
    // the same offset put the last Apple action below a short phone's fold.
    const summaryTop = (await summary.boundingBox()).y;
    assert(
      summaryTop >= 60 && summaryTop <= 130,
      name + " install header offset " + summaryTop,
    );
    await expect(steps).toBeInViewport({ ratio: 0.99 });
    for (const command of await steps.locator("bdi").all()) {
      // Short menu labels must not break apart across two RTL lines.
      if (/^\(.*\)$/.test((await command.textContent()).trim()))
        assert.equal(
          await command.evaluate((node) => node.getClientRects().length),
          1,
        );
    }
    await expect(guide.locator("select")).toHaveValue(platform);
    assert.equal(new URL(page.url()).hash, "#install");
    const overflow = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
    assert((await overflow()) <= 1, "page overflow");
    const bottom = await steps.evaluate((el) =>
      Math.round(el.getBoundingClientRect().bottom),
    );

    // The same anchor should work again after manually closing it, including
    // when the learner opened the shared link with #install in the first place.
    await summary.press("Enter");
    await expect(guide).toBeHidden();
    await open();
    await expect(guide).toBeVisible();
    await expect(summary).toBeFocused();
    if (process.env.INSTALL_SCREENSHOTS)
      await page.screenshot({
        path: resolve(
          process.env.INSTALL_SCREENSHOTS,
          lang + "-" + name + ".png",
        ),
      });

    // Inject only a simulated, single-use browser prompt. This never triggers
    // the operating system, and an accepted choice alone cannot claim success.
    if (name === "pc" || name === "phone") {
      const offer = (outcome) =>
        page.evaluate((choice) => {
          window.simulatedInstalls = 0;
          const event = Object.assign(
            new Event("beforeinstallprompt", { cancelable: true }),
            {
              prompt: async () => {
                window.simulatedInstalls++;
                if (choice === "failed") throw Error("expired prompt");
              },
              userChoice: Promise.resolve({ outcome: choice }),
            },
          );
          window.dispatchEvent(event);
          return event.defaultPrevented;
        }, outcome);
      const button = guide.locator("[data-install-now]");
      for (const outcome of ["dismissed", "failed", "accepted"]) {
        assert(await offer(outcome));
        await expect(button).toBeVisible();
        const select = guide.locator("select");
        await select.selectOption("ipad");
        await expect(button).toHaveCount(0);
        await expect(steps).toContainText(menu.ipad);
        await select.selectOption(platform);
        await button.click();
        await expect(guide).toHaveAttribute("data-install-state", outcome);
        await expect(button).toHaveCount(0);
        assert.equal(await page.evaluate(() => window.simulatedInstalls), 1);
        await expect(steps).toBeVisible();
      }
      await page.evaluate(() =>
        window.dispatchEvent(new Event("appinstalled")),
      );
      await expect(guide).toHaveAttribute("data-install-state", "installed");
      await expect(steps).toHaveCount(0);
      await expect(link).toHaveCount(0);
    }
    // Exercise a fresh share link on reload as well as a shortcut click.
    // A real iOS standalone session must still offer cross-device transfer.
    if (name === "iphone" || name === "small" || name === "surface") {
      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(guide).toBeVisible();
      await expect(steps).toContainText(menu[platform]);
      await expect(steps).toBeInViewport({ ratio: 0.99 });
      await expect(summary).toBeFocused();
      if (name === "iphone") {
        await page.addInitScript(() =>
          Object.defineProperty(navigator, "standalone", { value: true }),
        );
        await page.reload({ waitUntil: "domcontentloaded" });
        await expect(guide).toHaveAttribute("data-install-state", "installed");
        await expect(link).toHaveCount(0);
        await expect(guide.locator(".device-transfer a")).toBeVisible();
        await guide.locator("select").selectOption("android");
        await expect(steps).toContainText(menu.android);
      }
    }
    // Switch help languages in the isolated test profile. The installation
    // guide must respect that selection and leave the device picker intact.
    if (name === "tablet" || name === "mac") {
      const key =
        lang === "en"
          ? "english-explanation-language"
          : "deutsch-automaticity:explanation-language";
      await guide.locator("select").selectOption("windows");
      for (const preferred of ["en", "de", "fa"]) {
        await page.evaluate(
          ([k, val]) => {
            localStorage.setItem(k, val);
            window.dispatchEvent(new Event("automaticity:support-language"));
          },
          [key, preferred],
        );
        await expect(link).toHaveAttribute("lang", preferred);
        await expect(guide.locator("select")).toHaveValue("windows");
        await expect(steps).toContainText(
          preferred === "de" ? "Weitere Tools" : "More tools",
        );
        await expect(steps).toHaveAttribute(
          "dir",
          preferred === "fa" ? "rtl" : "ltr",
        );
        assert.equal(
          await page.evaluate((k) => localStorage.getItem(k), key),
          preferred,
        );
        assert((await overflow()) <= 1, "translated overflow");
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      lang,
      name,
      "install link top",
      top,
      "steps bottom",
      bottom,
      "height",
      height,
      "OK",
    );
  } finally {
    await context.close();
  }
}

// A teacher's chat link must show a safe way out of embedded browsers. Stub
// the clipboard in this private context so tests never touch the user's data.
async function messageLink(browser, base, i) {
  const origin = new URL(base).origin;
  const profile = devices["Pixel 7"];
  const context = await browser.newContext({
    ...profile,
    userAgent: profile.userAgent.replace("Android", "Android; wv"),
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  try {
    await context.route("**/*", (route) =>
      ["GET", "HEAD"].includes(route.request().method()) &&
      new URL(route.request().url()).origin === origin
        ? route.continue()
        : route.abort(),
    );
    const page = await context.newPage();
    await page.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (url) => {
            if (window.copiedURL) throw Error("permission denied");
            window.copiedURL = url;
          },
        },
      }),
    );
    await page.goto(origin + "/?from=sample#install", {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    const guide = page.locator("#install .device-guide");
    const copy = guide.locator(
      ".device-direct:first-child [data-copy-address]",
    );
    await expect(copy).toBeInViewport({ ratio: 1, timeout: 16000 });
    await copy.tap();
    await expect(guide.locator(".device-direct [role=status]")).toContainText(
      "کپی شد",
    );
    assert.equal(
      await page.evaluate(() => window.copiedURL),
      i
        ? "https://deutschflow-grammar.vercel.app/"
        : "https://english-grammar-automaticity-pwa.vercel.app/",
    );
    await copy.tap();
    await expect(guide.locator(".device-direct [role=status]")).toContainText(
      "انتخاب کن",
    );
    console.log(
      i ? "de" : "en",
      "message link, canonical address only, clipboard fallback OK",
    );
  } finally {
    await context.close();
  }
}

// Collect both languages' failures, including the small-screen profiles,
// rather than masking a platform-specific regression behind the first one.
const failures = [];
for (const [engine, profiles] of cases) {
  const browser = await engine.launch();
  try {
    // Both courses can be shared in the same messenger, each with its own address.
    if (engine === chromium)
      await Promise.all(bases.map((base, i) => messageLink(browser, base, i)));
    for (const spec of profiles)
      await Promise.all(
        bases.map(async (base, i) => {
          try {
            await journey(browser, spec, new URL(base).origin, i ? "de" : "en");
          } catch (error) {
            failures.push([
              i ? "de" : "en",
              spec[0],
              String(error.stack).slice(0, 620),
            ]);
          }
        }),
      );
  } finally {
    await browser.close();
  }
}
assert.deepEqual(failures, []);

// Optional Windows gate. A regular, disposable browser profile is necessary
// because an incognito context cannot offer installation. Do not press the
// native action or create any operating-system shortcuts in this check.
if (process.env.INSTALL_WINDOWS_BROWSERS === "1") {
  for (const channel of ["msedge", "chrome"]) {
    for (const base of bases) {
      const { origin } = new URL(base);
      const ctx = await chromium.launchPersistentContext("", {
        channel,
        headless: true,
        serviceWorkers: "allow",
        reducedMotion: "reduce",
      });
      try {
        const page = await ctx.newPage();
        const cdp = await ctx.newCDPSession(page);
        await cdp.send("Page.enable");
        // Observe native offers before hydration. This listener does not
        // call preventDefault, mock the offer, or change the page's timing.
        await page.addInitScript(() => {
          window.addEventListener("beforeinstallprompt", (event) => {
            window.observedOffer = event;
          });
        });
        await page.goto(origin + "/#install", {
          waitUntil: "domcontentloaded",
          timeout: 60000,
        });
        const guide = page.locator("#install .device-guide");
        await expect(guide).toBeVisible({ timeout: 30000 });
        await page.waitForFunction(
          () => navigator.serviceWorker.controller?.state === "activated",
          null,
          { timeout: 120000 },
        );
        const manifest = await cdp.send("Page.getAppManifest");
        assert.deepEqual(manifest.errors, []);
        assert.equal(JSON.parse(manifest.data).start_url, "/");
        const errors = await cdp.send("Page.getInstallabilityErrors");
        assert.deepEqual(errors.installabilityErrors, []);
        await page.waitForFunction(() => !!window.observedOffer, null, {
          timeout: 20000,
        });
        assert(
          await page.evaluate(() => window.observedOffer.defaultPrevented),
          "Install offer lost",
        );
        await expect(guide.locator("[data-install-now]")).toBeVisible();
        await expect(guide).toHaveAttribute("data-install-state", "ready");
        // The first browser visit must cache the real entry page and the
        // guide together. Reload with all network access blocked.
        await ctx.setOffline(true);
        await page.reload({ waitUntil: "domcontentloaded", timeout: 45000 });
        await expect(guide.locator("ol")).toContainText(
          "Install this site as an app",
          { timeout: 30000 },
        );
        console.log(channel, origin, "real install offer and offline guide OK");
      } finally {
        await ctx.close();
      }
    }
  }
}
