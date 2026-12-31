// Run with Node and two origins. Disposable profiles keep the host's shortcuts,
// student work and installed apps intact. Only loopback receives lesson fixtures.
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

// A Safari reload can restore a finished review at the top. Use a long
// takeaway and the actual authored answer in this isolated, local tab.
async function checkPhoneReview(tab, origin, lang) {
  assert.equal(new URL(origin).hostname, "127.0.0.1");
  const answer =
    lang === "en"
      ? "Although the survey was local, its sample, which was diverse, strengthened the analysis."
      : "Amir berichtet, er sei wieder gesund.";
  const response = await fetch(
    origin + "/learning-core/curriculum-" + lang + ".json",
    {
      redirect: "error",
    },
  );
  assert.equal(response.status, 200);
  const { units } = await response.json();
  const unit = units.find(
    (u) =>
      u.learningCycle &&
      u.tasks.some((t) => t.acceptedAnswers.includes(answer)),
  );
  const taskId = unit.learningCycle.steps.find(
    (s) => s.stage === "retain",
  ).taskId;
  assert(
    unit.tasks.find((t) => t.id === taskId).acceptedAnswers.includes(answer),
  );
  await tab.goto(origin + "/practice?task=" + encodeURIComponent(taskId));
  await tab.locator("#practice-response").fill(answer);
  await tab.locator(".task-panel form button[type=submit]").tap();
  const next = tab.locator("[data-next-lesson]");
  await expect(next).toBeVisible();
  // Use the available page area with browser controls, not just screen size.
  // Both the named destination and the recap must survive a fresh render.
  for (const [width, height] of [
    [390, 664],
    [375, 635],
    [320, 568],
  ]) {
    await tab.setViewportSize({ width, height });
    await tab.reload();
    await expect(tab.locator(".lesson-completion")).toHaveAttribute(
      "data-result",
      "accepted",
    );
    await expect(tab.locator(".completion-skill")).toBeVisible();
    await expect(tab.locator(".completion-progress progress")).toBeVisible();
    await expect(next).toBeInViewport({ ratio: 1 });
    assert(
      await tab.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  }
  const following = units[units.indexOf(unit) + 1];
  const target = new URL(await next.getAttribute("href"), origin);
  assert.equal(target.origin, origin);
  assert.equal(target.pathname, "/practice");
  assert.equal(target.searchParams.get("topic"), following.title);
  // Wait for the new document and curriculum just as on the initial visit.
  await next.tap();
  await tab.waitForURL(target.href, { waitUntil: "domcontentloaded" });
  await expect(tab.locator("#practice-response")).toBeVisible({
    timeout: 20000,
  });
  await expect(tab.locator(".worksheet-lesson-title")).toHaveText(
    following.title,
  );
  await expect(tab.locator("#practice-response")).toBeEditable();
}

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
    // On a fresh document the server renders "other" until the browser
    // identifies this device. Assert detection separately on every load.
    const expectPlatform = () =>
      expect(guide).toHaveAttribute("data-platform", platform, {
        timeout: 23000,
      });
    await expectPlatform();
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
    const devicePicker = guide.locator("select");
    await expect(devicePicker).toHaveValue(platform);
    // Let the browser reserve its own arrow on the correct side. A fixed
    // right-hand image used to cover the selected Persian device name.
    const nativePicker = (picker) =>
      picker.evaluate((node) => {
        const style = getComputedStyle(node);
        return (
          style.appearance !== "none" &&
          style.backgroundImage === "none" &&
          node.getBoundingClientRect().height >= 44
        );
      });
    assert(await nativePicker(devicePicker), "Native device picker in Persian");
    assert.equal(new URL(page.url()).hash, "#install");
    const overflow = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
    assert((await overflow()) <= 1, "page overflow");
    const bottom = await steps.evaluate((el) =>
      Math.round(el.getBoundingClientRect().bottom),
    );

    // A student who opens the shared link in Safari can start the exact
    // recommended lesson without installing or scrolling back to the top.
    const practice = guide.locator("[data-browser-practice]");
    if (["iphone", "ipad", "mac"].includes(platform)) {
      // The phone's hidden action and the tablet's extra sharing menu are
      // distinct. The Persian guide must keep their actual labels legible.
      if (platform !== "mac") {
        await expect(steps).toContainText(
          platform === "ipad" ? "View More" : "Edit Actions",
          { timeout: 1500 },
        );
        await expect(steps).toContainText("Share");
        await expect(steps).toContainText("Open as Web App");
        // Adjacent English words formed a reversed "Share Safari" phrase
        // in WebKit. A Persian verb or preposition separates the commands.
        await expect(steps).not.toContainText(/Safari\s+Share/u);
      }
      await expect(practice).toBeVisible();
      await expect(practice).toHaveAttribute(
        "href",
        await start.getAttribute("href"),
      );
      await expect(practice).toContainText("بدون نصب");
      assert(
        (await practice.boundingBox()).height >= 44,
        "browser practice tap target",
      );
      await expect(guide.locator("[data-install-now]")).toHaveCount(0);
      await guide.locator("select").selectOption("android");
      await expect(practice).toHaveCount(0);
      await guide.locator("select").selectOption(platform);
      await expect(practice).toBeVisible();
      // iPhone SE and split-screen tablets have limited height. A longer
      // support language must not hide the last step or the browser action.
      if (name === "small") {
        const key =
          lang === "en"
            ? "english-explanation-language"
            : "deutsch-automaticity:explanation-language";
        for (const [locale, word] of [
          ["de", "Aktionen bearbeiten"],
          ["en", "Edit Actions"],
          ["fa", "Edit Actions"],
        ]) {
          await page.evaluate(
            ([key, value]) => {
              localStorage.setItem(key, value);
              window.dispatchEvent(new Event("automaticity:support-language"));
            },
            [key, locale],
          );
          await expect(link).toHaveAttribute("lang", locale);
          await expect(steps).toContainText(word);
          await expect(steps).toBeInViewport({ ratio: 0.99 });
          await expect(practice).toBeInViewport({ ratio: 0.99 });
          assert((await overflow()) <= 1, "Apple help overflow");
        }
      }
    } else if (platform === "android") {
      // Android users who decline a prompt still need a direct route to
      // the same activity, including tablets without a native offer.
      await expect(practice).toHaveAttribute(
        "href",
        await start.getAttribute("href"),
      );
      await expect(practice).toBeVisible();
      assert((await practice.boundingBox()).height >= 44);
    } else await expect(practice).toHaveCount(0);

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

    // Real hit testing catches an open guide painted over a sticky toolbar.
    // Checking only target dimensions missed both 44-pixel controls on tablets.
    if (["ipad", "mac", "tablet", "iphone", "phone"].includes(name)) {
      await summary.evaluate((node) => {
        window.dispatchEvent(new Event("touchstart"));
        window.scrollBy(0, node.getBoundingClientRect().top - 9);
      });
      const tools = page.locator(
        "header :is(.mobile-menu,.app-tools > summary,.calm-header-tools > summary,.learner-actions details > summary):visible",
      );
      assert((await tools.count()) > 0);
      await expect
        .poll(
          () =>
            tools.evaluateAll((nodes) =>
              nodes.every((node) => {
                const box = node.getBoundingClientRect();
                return node.contains(
                  document.elementFromPoint(
                    box.x + box.width / 2,
                    box.y + box.height / 2,
                  ),
                );
              }),
            ),
          {
            timeout: 2000,
            message: "The installation panel must stay below the header",
          },
        )
        .toBe(true);
      // A real tap opens the navigation without closing the install guide.
      const menu = page
        .locator("header .mobile-menu[aria-expanded]:visible")
        .first();
      if (profile.hasTouch && (await menu.count())) {
        await menu.tap();
        await expect(menu).toHaveAttribute("aria-expanded", "true");
        await page.keyboard.press("Escape");
        await expect(menu).toHaveAttribute("aria-expanded", "false");
        await expect(guide).toBeVisible();
      }
      await open();
      await expect(summary).toBeFocused();
    }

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
      // The install event fires in the browser tab. It does not open the
      // installed window and must never manufacture a standalone observation.
      const report = page.locator("[data-device-check]");
      await expect(report).toContainText("حالت فعلی این پنجره · مرورگر");
      // After installation offer the address for another device. Do not
      // tell an already installed learner they can practise before installing.
      await expect(guide.locator(".device-direct > p")).toContainText(
        "دستگاه دیگر",
      );
      await expect(page.locator("[data-offline-shortcut]")).toHaveCount(0);
    }
    // Exercise a fresh share link on reload as well as a shortcut click.
    // A real iOS standalone session must still offer cross-device transfer.
    if (name === "iphone" || name === "small" || name === "surface") {
      await page.reload({ waitUntil: "domcontentloaded" });
      await expectPlatform();
      await expect(guide).toBeVisible();
      await expect(steps).toContainText(menu[platform]);
      await expect(steps).toBeInViewport({ ratio: 0.99 });
      await expect(summary).toBeFocused();
      if (name === "small") {
        // A late Home recommendation or translated heading changes the
        // height above the fragment. Reproduce the shift without network
        // timing, using the isolated page and the real WebKit layout.
        await expect(page.locator(".lh-primary[href*=task]")).toHaveCount(1);
        const heading = page.locator(".lh-heading");
        await heading.evaluate((el) => {
          el.style.paddingBottom = "90px";
        });
        await expect
          .poll(async () => (await summary.boundingBox()).y)
          .toBeLessThan(130);
        await expect(practice).toBeInViewport({ ratio: 0.99 });
        // Once the learner scrolls, restoring the height must not take
        // control back. Mobile WebKit has no mouse wheel in Playwright.
        await page.evaluate(() => {
          window.dispatchEvent(new Event("touchstart"));
          window.scrollBy(0, 170);
        });
        await heading.evaluate((el) => {
          el.style.removeProperty("padding-bottom");
        });
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve)),
            ),
        );
        assert((await summary.boundingBox()).y < 0, "respected manual scroll");
      }
      if (name === "iphone") {
        await page.addInitScript(() =>
          Object.defineProperty(navigator, "standalone", { value: true }),
        );
        await page.reload({ waitUntil: "domcontentloaded" });
        await expectPlatform();
        await expect(guide).toHaveAttribute("data-install-state", "installed");
        await expect(link).toHaveCount(0);
        // The installed app should never ask the learner to switch to a browser.
        await expect(practice).toHaveCount(0);
        await expect(guide.locator(".device-transfer a")).toBeVisible();
        // A simulated iOS launch identifies this window only. Workers are
        // blocked here, so the app must not claim that lessons are cached.
        await expect(page.locator("[data-device-check]")).toContainText(
          "حالت فعلی این پنجره · برنامهٔ مستقل",
        );
        const offline = page.locator("[data-offline-shortcut]");
        await expect(offline).toHaveAttribute("href", "#offline-ready");
        await offline.tap();
        await expect(page.locator("#offline-ready")).toBeInViewport();
        await expect(page.locator("[data-lesson-cache]")).toHaveAttribute(
          "data-lesson-cache",
          "unavailable",
          { timeout: 13000 },
        );
        await expect(
          page.locator('[data-observation="offlineLaunch"]'),
        ).toHaveValue("not-tested");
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
        // Switching the support language must keep the menu arrow usable.
        assert(
          await nativePicker(devicePicker),
          "Native device picker in " + preferred,
        );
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
    // Open the lesson by touch or keyboard on a fresh WebKit visit. It must
    // remain usable on the website without submitting a real learner answer.
    if (["ipad", "mac", "iphone", "phone", "tablet"].includes(name)) {
      const tab = await context.newPage();
      try {
        tab.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
        await tab.goto(origin + "/#install", {
          waitUntil: "domcontentloaded",
          timeout: 60000,
        });
        const direct = tab.locator("#install [data-browser-practice]");
        const main = tab.locator(".lh-primary[href*=task]").first();
        await expect(main).toHaveCount(1, { timeout: 20000 });
        await expect(direct).toHaveAttribute(
          "href",
          await main.getAttribute("href"),
        );
        await expect(
          tab.locator('link[rel="apple-touch-icon"]'),
        ).toHaveAttribute("sizes", "180x180");
        const target = new URL(await main.getAttribute("href"), origin);
        assert.equal(target.origin, origin);
        // Continue by touch on Android and iOS, including a phone with
        // no native install prompt. Opening a lesson must not trigger one.
        if (profile.hasTouch) await direct.tap();
        else await direct.press("Enter");
        await tab.waitForURL(target.href);
        await expect(tab.locator("#practice-response")).toBeVisible({
          timeout: 20000,
        });
        assert(
          await tab.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "Direct lesson overflow",
        );
        // Measure the usable window with browser chrome while the keyboard
        // is closed. Keep both the exercise and the check action readable.
        if (name === "iphone" || name === "phone") {
          await tab.setViewportSize(
            name === "iphone"
              ? { width: 390, height: 664 }
              : { width: 360, height: 740 },
          );
          await expect(tab.locator("#practice-prompt")).toBeInViewport({
            ratio: 1,
          });
          await expect(
            tab.locator(".task-panel form button[type=submit]"),
          ).toBeInViewport({ ratio: 1 });
        }
        // Never submit an exercise to a public preview or to a learner account.
        if (name === "iphone" && target.hostname === "127.0.0.1")
          await checkPhoneReview(tab, origin, lang);
      } finally {
        await tab.close();
      }
    }
    // The device report has its own deep link. A focused summary can still
    // be covered by the fixed header, so check the real hit target too.
    const reportTab = await context.newPage();
    try {
      reportTab.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
      await reportTab.goto(origin + "/#device-report", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      const report = reportTab.locator("[data-device-check][open]");
      const heading = report.locator(":scope > summary");
      await expect(heading).toBeFocused({ timeout: 20000 });
      await expect(reportTab.locator(".lh-primary[href*=task]")).toHaveCount(1);
      await reportTab.evaluate(() => document.fonts.ready);
      // Repeating the jump after the lesson loads must leave the entire
      // title reachable on pointer and touch devices, without logging a pass.
      await report.evaluate((node) =>
        node.scrollIntoView({ block: "start", behavior: "instant" }),
      );
      const reachable = await heading.evaluate((node) => {
        const box = node.getBoundingClientRect();
        return [box.top + 2, box.top + box.height / 2].every((y) =>
          node.contains(document.elementFromPoint(box.left + box.width / 2, y)),
        );
      });
      assert(reachable, "Device report heading hidden by the toolbar");
      await expect(
        report.locator('[data-observation="offlineLaunch"]'),
      ).toHaveValue("not-tested");
    } finally {
      await reportTab.close();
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
        ? "https://deutsch-automaticity-learn.vercel.app/"
        : "https://english-automaticity-learn.vercel.app/",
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

// Use a disposable worker cache on loopback. This is independent of
// the optional native prompt, which requires an installed desktop browser.
async function checkOfflineGuide(page, origin) {
  const ctx = page.context();
  const guide = page.locator("#install .device-guide");
  // The first browser visit must cache the real entry page and the
  // guide together. Reload with all network access blocked.
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded", timeout: 45000 });
  await expect(guide.locator("ol")).toContainText(
    "Install this site as an app",
    { timeout: 30000 },
  );
  // Inspect the active worker, still offline. A browser tab must never
  // count as a standalone launch, even when all files are present.
  const panel = page.locator("#offline-ready");
  await panel.locator("summary").click();
  const result = panel.locator("[data-lesson-cache]");
  await expect(result).toHaveAttribute("data-lesson-cache", "ready", {
    timeout: 15000,
  });
  await expect(page.locator('[data-observation="offlineLaunch"]')).toHaveValue(
    "not-tested",
  );
  // Exercise eviction in the disposable loopback profile only. Deleting
  // a single public script must invalidate the previous positive answer.
  if (new URL(origin).hostname === "127.0.0.1") {
    const removed = await page.evaluate(async () => {
      const names = (await caches.keys()).filter((name) =>
        /^(?:english-automaticity|deutschflow)-web-/.test(name),
      );
      if (names.length !== 1) return false;
      return (await caches.open(names[0])).delete("/learning-core/practice.js");
    });
    assert(removed, "missing local test fixture");
    await panel.locator("button").click();
    await expect(result).toHaveAttribute("data-lesson-cache", "missing");
    // Offline recovery cannot pass. With connectivity restored, the
    // explicit repair must recover the script for a second offline launch.
    const repair = panel.locator("[data-restore-lessons]");
    await repair.click();
    await expect(result).toHaveAttribute("data-lesson-cache", "failed", {
      timeout: 16000,
    });
    await ctx.setOffline(false);
    await repair.click();
    await expect(result).toHaveAttribute("data-lesson-cache", "ready", {
      timeout: 26000,
    });
    await ctx.setOffline(true);
    // Open the same recommended task in a new document so an in-memory
    // exercise cannot accidentally pass the offline recovery assertion.
    const lesson = await page
      .locator(".lh-primary[href*=task]")
      .first()
      .getAttribute("href");
    assert(lesson && new URL(lesson, origin).origin === origin);
    await page.goto(new URL(lesson, origin).href, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("#practice-response")).toBeVisible({
      timeout: 15000,
    });
  }
}

async function checkOfflineInstall(browser, origin) {
  assert.equal(new URL(origin).hostname, "127.0.0.1");
  const ctx = await browser.newContext({
    ...windows,
    serviceWorkers: "allow",
    reducedMotion: "reduce",
  });
  try {
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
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
    await checkOfflineGuide(page, origin);
    assert.deepEqual(errors, []);
    console.log(
      origin,
      "offline guide, missing-file warning and restored lesson OK",
    );
  } finally {
    await ctx.close();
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
    if (engine === chromium && process.env.INSTALL_WINDOWS_BROWSERS !== "1") {
      for (const base of bases) {
        const { origin, hostname } = new URL(base);
        if (hostname === "127.0.0.1") {
          try {
            await checkOfflineInstall(browser, origin);
          } catch (error) {
            failures.push([
              origin,
              "offline",
              String(error.stack).slice(0, 620),
            ]);
          }
        }
      }
    }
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
        await checkOfflineGuide(page, origin);
        console.log(channel, origin, "real install offer and offline guide OK");
      } finally {
        await ctx.close();
      }
    }
  }
}
