// Run against the two local production builds. Only GETs to loopback are
// forwarded. A simulated secure origin also exercises the static HTTPS path.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, webkit, expect } = require("@playwright/test");
const engine = process.argv.includes("--webkit") ? webkit : chromium;
const browser = await engine.launch({ headless: true });
const failures = [];
const deadline = { timeout: 15000 };
async function verify(language, base, path, mode) {
  const name = [engine.name(), language, path, mode].join(" ");
  const origin = "https://learner.test";
  const issues = [];
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  try {
    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin || route.request().method() !== "GET")
        return route.abort();
      try {
        const response = await context.request.get(
          base + url.pathname + url.search,
          // A reused local HTTP socket can close between these GET requests.
          { maxRedirects: 0, maxRetries: 1 },
        );
        await route.fulfill({ response });
      } catch (error) {
        issues.push(url.pathname + " " + error.message.split("\n")[0]);
        await route.abort();
      }
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => issues.push(e.message));
    await page.addInitScript((scenario) => {
      const registration = new EventTarget();
      const service = new EventTarget();
      window.activateFromAnotherTab = () =>
        service.dispatchEvent(new Event("controllerchange"));
      const block = () => {
        throw new DOMException("Offline access is disabled", "SecurityError");
      };
      service.controller = {};
      service.register =
        scenario === "registration" ? block : async () => registration;
      const waiting = {
        postMessage() {
          if (scenario === "retired")
            throw new DOMException("Worker is redundant", "InvalidStateError");
          if (scenario === "unresponsive" || scenario === "deferred") return;
          throw Error("No update was requested in this case");
        },
      };
      if (scenario === "installing") {
        const worker = new EventTarget();
        worker.state = "installing";
        registration.installing = worker;
        registration.waiting = null;
        window.finishInstall = () => {
          registration.installing = null;
          registration.waiting = waiting;
          worker.state = "installed";
          worker.dispatchEvent(new Event("statechange"));
        };
      } else registration.waiting = waiting;
      Object.defineProperty(navigator, "serviceWorker", {
        configurable: true,
        get: scenario === "access" ? block : () => service,
      });
    }, mode);
    await page.goto(origin + path, {
      waitUntil: "networkidle",
      timeout: 45000,
    });
    assert.deepEqual(issues, []);
    if (path === "/studio") {
      const input = page.locator("#studio-recording textarea");
      await expect(input).toBeVisible(deadline);
      await input.fill("Keep this draft when an update fails.");
      if (language === "en") {
        const dialog = page.locator(".app-update-notice");
        if (mode === "installing")
          await page.evaluate(() => window.finishInstall());
        if (["access", "registration"].includes(mode)) {
          await expect(dialog).toHaveCount(0);
        } else {
          await expect(dialog).toBeVisible(deadline);
          if (mode === "installing") {
            await dialog.getByRole("button", { name: "Later" }).click();
          } else {
            await dialog.getByRole("button", { name: "Update now" }).click();
            if (mode !== "deferred")
              await expect(dialog.getByRole("alert")).toBeVisible(deadline);
            await dialog.getByRole("button", { name: "Later" }).click();
            await page.evaluate(() => {
              window.sameEditor = true;
              window.activateFromAnotherTab();
            });
            await page.evaluate(
              () =>
                new Promise((resolve) =>
                  requestAnimationFrame(() =>
                    requestAnimationFrame(() => resolve()),
                  ),
                ),
            );
            assert.equal(await page.evaluate(() => window.sameEditor), true);
          }
          await expect(dialog).toHaveCount(0);
        }
      }
      await expect(input).toHaveValue("Keep this draft when an update fails.");
    } else if (path === "/practice") {
      const field = page.locator("#practice-response");
      await expect(field).toBeEditable(deadline);
      await field.fill("Unfinished response");
      await expect(field).toHaveValue("Unfinished response");
      await expect(page.locator("html")).toHaveAttribute(
        "data-offline-setup",
        "unavailable",
        deadline,
      );
    } else {
      await expect(page.locator("html")).toHaveAttribute(
        "data-offline-setup",
        "unavailable",
        deadline,
      );
      await expect(page.locator("#exercisePrompt")).toBeVisible(deadline);
      await expect(
        page.locator("header.topbar,header.standalone-learning-header").first(),
      ).toBeVisible(deadline);
    }
    await context.unrouteAll({ behavior: "wait" });
    assert.deepEqual(issues, []);
    console.log("pass", name);
  } catch (e) {
    failures.push(name);
    console.error(
      "failed",
      name,
      issues.join(",").slice(0, 200),
      e.message.split("\n").filter(Boolean).slice(0, 4).join(" ").slice(0, 230),
    );
  } finally {
    await context.unrouteAll({ behavior: "wait" });
    await context.close();
  }
}
try {
  for (const [language, url] of [
    ["en", process.argv[2] ?? "http://127.0.0.1:3202"],
    ["de", process.argv[3] ?? "http://127.0.0.1:3210"],
  ]) {
    const base = new URL(url);
    assert.ok(["127.0.0.1", "localhost"].includes(base.hostname));
    for (const mode of ["access", "registration"]) {
      for (const path of [
        "/studio",
        "/practice",
        language === "en" ? "/grammar" : "/grammatik",
      ])
        await verify(language, base.origin, path, mode);
    }
    if (language === "en")
      for (const mode of ["retired", "unresponsive", "installing", "deferred"])
        await verify(language, base.origin, "/studio", mode);
  }
} finally {
  await browser.close();
}
assert.deepEqual(failures, []);
