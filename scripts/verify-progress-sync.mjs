// node scripts/verify-progress-sync.mjs <English origin> <German origin>
// Only static reads reach the apps. Each language gets a fresh in-memory store.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const { chromium, webkit, devices, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const origins = process.argv.slice(2).map((value) => new URL(value).origin);
assert.equal(origins.length, 2, "Supply the English and German origins");
const timeout = 20000;

function mockStore(origin) {
  const rows = new Map();
  const offline = new Set();
  const requests = [];
  const errors = [];
  let version = 0;
  const handle = async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname !== "/api/progress-sync") {
      if (["GET", "HEAD"].includes(request.method())) return route.continue();
      errors.push("Unexpected write outside the sync endpoint");
      return route.abort();
    }
    // Playwright route.fulfill can still respond while a context is offline.
    if (offline.has(request.frame().page()))
      return route.abort("internetdisconnected");
    const send = (status, json) => route.fulfill({ status, json });
    const headers = request.headers();
    const token = headers.authorization;
    requests.push(JSON.stringify([url.href, headers, request.postData()]));
    if (request.method() !== "POST" || !/^Bearer [\w-]{43}$/.test(token)) {
      errors.push("Expected authenticated sync POST");
      return send(401, {});
    }
    const { action, etag, payload } = request.postDataJSON();
    const previous = rows.get(token);
    if (action !== "create" && !previous) return send(404, {});
    if (action === "read") return send(200, previous);
    if (action === "create" ? previous : etag !== previous.etag)
      return send(409, {});
    if (action === "delete") return send(200, { deleted: rows.delete(token) });
    if (
      !["create", "write"].includes(action) ||
      !/^[\w-]{39,}$/.test(payload)
    ) {
      errors.push("Expected only encrypted progress on create or write");
      return send(400, {});
    }
    const next = { etag: '"' + ++version + '"', payload };
    rows.set(token, next);
    return send(200, { etag: next.etag });
  };
  return { handle, rows, requests, errors, offline, version: () => version };
}

async function openPanel(page) {
  const panel = page.locator("[data-progress-sync]");
  await expect(panel).toBeVisible({ timeout });
  if (!(await panel.locator("details").evaluate((el) => el.open)))
    await panel.locator("[data-sync-toggle]").click();
  return panel;
}

async function run(lang, origin, desktop, tablet) {
  const cloud = mockStore(origin);
  const contexts = [];
  const coachKey = "automaticity:v2:" + lang + ":daily-coach";
  const coach = (page) =>
    page.evaluate((key) => JSON.parse(localStorage.getItem(key)), coachKey);
  const go = (page, path) =>
    page.goto(origin + path, { waitUntil: "networkidle" });
  const online = (page) =>
    page.evaluate(() => window.dispatchEvent(new Event("online")));
  const ready = (page) =>
    expect(page.locator("[data-progress-sync]")).toHaveAttribute(
      "data-status",
      "ready",
      { timeout },
    );
  const resume = async (page) => {
    const link = page.locator("[data-sync-resume]");
    await expect(link).toHaveAttribute("href", "/coach", { timeout });
    await link.click();
    await expect(
      page.locator("[data-adaptive-coach] [data-response]"),
    ).toBeVisible({ timeout });
  };
  async function device(browser, profile) {
    const context = await browser.newContext({
      ...devices[profile],
      serviceWorkers: "block",
      timezoneId: "Europe/Berlin",
    });
    contexts.push(context);
    await context.route("**/*", cloud.handle);
    const page = await context.newPage();
    page.on("pageerror", (e) => cloud.errors.push(e.message));
    page.setDefaultTimeout(timeout);
    page.setDefaultNavigationTimeout(45000);
    await page.clock.setFixedTime(new Date(Date.UTC(2026, 11, 22, 12)));
    return page;
  }
  try {
    const topics = await device(desktop, "Desktop Chrome");
    await go(topics, "/studio");
    await expect(topics.locator("[data-studio-topic]")).toHaveAttribute(
      "data-studio-topic",
      /.+/,
    );
    if (lang === "de") {
      await go(topics, "/grammatik?unit=0&exercise=1");
      await expect(topics.locator("html")).toHaveAttribute(
        "data-sync-exercise",
        "1",
      );
      await expect(topics.locator("#previousBtn")).toBeEnabled();
    }
    await topics.close();
    const first = await device(desktop, "Desktop Chrome");
    const second = await device(tablet, "iPad Pro 11");
    await Promise.all([go(first, "/coach"), go(second, "/")]);
    const setup = first.locator("[data-coach-form]");
    await setup.locator("[name=minutes]").selectOption("30");
    await setup.locator("[type=submit]").click();
    await expect(first.locator("[data-response]")).toBeVisible();
    const unfinished =
      lang === "en" ? "My next thought" : "Mein nächster Gedanke";
    await first.locator("[data-response]").fill(unfinished);
    const start = await coach(first);
    assert.equal(start.prefs.minutes, 30);
    await go(first, "/");
    const home = await openPanel(first);
    const join = await openPanel(second);
    assert.equal(await coach(second), null);
    assert.equal(cloud.requests.length, 0, "sync must be opt-in");
    await home.locator("[data-sync-create]").click();
    await ready(first);
    await expect(home.locator("[data-sync-code]")).toHaveCount(0);
    await home.locator("[data-sync-reveal]").click();
    const code = await home.locator("[data-sync-code]").inputValue();
    assert.ok(/^[\w-]{32}$/.test(code), "Invalid pairing code format");
    await home.locator("[data-sync-reveal]").click();
    await join.locator("[data-sync-input]").fill(code);
    await join.locator("[data-sync-join]").click();
    await ready(second);
    // A site move must work even when the only starting point is a code.
    // Keep the source online copy, then import into a separate browser profile.
    const settings = lang === "en" ? "/settings" : "/einstellungen";
    await go(second, settings + "#backup");
    const [download] = await Promise.all([
      second.waitForEvent("download"),
      second.locator("#backup").click(),
    ]);
    const file = await download.path();
    const backup = await readFile(file, "utf8");
    assert(!backup.includes(code), "The private sync code must not migrate");
    assert(backup.includes(unfinished), "Backup lost the synced draft");
    const clean = await device(desktop, "Pixel 7");
    await go(clean, "/#recover-progress");
    const guide = clean.locator("#recovery-steps");
    await expect(guide).toBeVisible();
    await expect(clean.locator("#recover-progress")).toBeFocused();
    await expect(guide.locator("a").first()).toBeInViewport();
    await expect(clean.locator("#recover-progress")).toBeInViewport({
      ratio: 1,
    });
    await guide.locator('a[href$="#import-backup"]').click();
    await expect(clean.locator("#import-backup")).toBeFocused();
    const chooseFile = async () => {
      const [picker] = await Promise.all([
        clean.waitForEvent("filechooser"),
        clean.locator("#import-backup").click(),
      ]);
      await picker.setFiles({
        name: "test-backup.json",
        mimeType: "application/json",
        buffer: Buffer.from(backup),
      });
    };
    clean.once("dialog", (dialog) => dialog.dismiss());
    await chooseFile();
    await expect(
      clean.getByText(/Restore cancelled|Wiederherstellung abgebrochen/),
    ).toBeVisible();
    assert.equal(await coach(clean), null);
    clean.once("dialog", (dialog) => dialog.accept());
    await chooseFile();
    await expect(
      clean.getByText(/Backup imported|Sicherung importiert/),
    ).toBeVisible({ timeout });
    assert.deepEqual(await coach(clean), start);
    await expect(clean.locator("[data-progress-sync]")).toHaveAttribute(
      "data-connected",
      "false",
    );
    await go(clean, "/coach");
    await expect(clean.locator("[data-response]")).toHaveValue(unfinished);
    await clean.close();
    await go(second, "/");
    await ready(second);
    await openPanel(second);
    await resume(second);
    await expect(second.locator("[data-response]")).toHaveValue(unfinished);
    await second.locator("[data-response]").fill("");
    assert.deepEqual(
      await coach(second),
      start,
      "Coach settings must survive pairing",
    );

    // Work without a network, then let the ordinary online handler upload the
    // new attempt. The desktop must continue at the next stage on its own.
    const before = cloud.version();
    cloud.offline.add(second);
    await second.context().setOffline(true);
    const panel = second.locator("[data-adaptive-coach]");
    await panel.locator("[data-full-day]").click();
    const answer =
      lang === "en"
        ? "Then we the error can find."
        : "Dann wir können den Fehler finden.";
    await panel.locator("[data-response]").fill(answer);
    await panel.locator("[data-send]").click();
    await expect(panel.locator("[data-verdict=error]")).toBeVisible();
    await panel.locator("[data-advance]").click();
    await expect(panel.locator("[data-guided=automate]")).toBeVisible();
    const next = await coach(second);
    assert.equal(next.prefs.minutes, 30);
    assert.equal(next.training.attempts.length, 1);
    assert.equal(cloud.version(), before);
    cloud.offline.delete(second);
    await second.context().setOffline(false);
    await expect.poll(cloud.version, { timeout }).toBeGreaterThan(before);
    await online(first);
    await first.waitForFunction(
      (key) =>
        JSON.parse(localStorage.getItem(key))?.training?.attempts?.length === 1,
      coachKey,
    );
    await ready(first);
    await resume(first);
    assert.deepEqual(await coach(first), next);
    await expect(first.locator("[data-guided=automate]")).toBeVisible();
    await go(first, "/");
    await ready(first);
    await openPanel(first);
    // Permission may be revoked after a successful pairing. Keep the code
    // hidden and require a verified retry before reporting a local unlink.
    const denyPairRead = () =>
      first.evaluate((language) => {
        const read = Storage.prototype.getItem;
        Storage.prototype.getItem = function (key) {
          if (key === "study-pair:secret:v1:" + language)
            throw new DOMException("Storage blocked", "SecurityError");
          return read.call(this, key);
        };
        window.restorePairRead = () => {
          Storage.prototype.getItem = read;
          delete window.restorePairRead;
        };
      }, lang);
    await home.locator("[data-sync-reveal]").click();
    await expect(home.locator("[data-sync-code]")).toBeVisible();
    const versionBeforeEdit = cloud.version();
    await denyPairRead();
    await first.evaluate(() =>
      document.dispatchEvent(new Event("input", { bubbles: true })),
    );
    await expect(home).toHaveAttribute("data-status", "error", {
      timeout: 5000,
    });
    await expect(home.locator("[data-sync-code]")).toHaveCount(0);
    assert.equal(cloud.version(), versionBeforeEdit);
    await first.evaluate(() => window.restorePairRead());
    await online(first);
    await ready(first);
    await denyPairRead();
    await home.locator("[data-sync-reveal]").click();
    await expect(home).toHaveAttribute("data-status", "error");
    await expect(home.locator("[data-sync-code]")).toHaveCount(0);
    await home.locator("[data-sync-unlink]").click();
    await expect(home).toHaveAttribute("data-connected", "true");
    await first.evaluate(() => window.restorePairRead());
    assert.ok(
      await first.evaluate(
        (language) =>
          !!localStorage.getItem("study-pair:secret:v1:" + language),
        lang,
      ),
      "A failed unlink must preserve the pairing",
    );
    await home.locator("[data-sync-unlink]").click();
    await expect(home).toHaveAttribute("data-connected", "false");
    assert.deepEqual(await coach(first), next);
    assert.equal(cloud.rows.size, 1, "Unlink must preserve the online copy");
    await go(second, "/");
    await ready(second);
    await openPanel(second);
    await join.locator("[data-sync-erase]").click();
    await join.locator("[data-sync-cancel]").click();
    assert.equal(cloud.rows.size, 1);
    await join.locator("[data-sync-erase]").click();
    await join.locator("[data-sync-confirm]").click();
    await expect(join).toHaveAttribute("data-connected", "false");
    assert.equal(cloud.rows.size, 0);
    assert.deepEqual(await coach(second), next);
    for (const secret of [code, answer, unfinished, coachKey]) {
      assert.ok(
        !cloud.requests.some((request) => request.includes(secret)),
        "Plaintext sync leak",
      );
    }
    assert.deepEqual(cloud.errors, []);
    console.log(
      lang,
      "opt-in, encrypted pairing, offline coach handoff, revoked access, unlink and erase passed",
    );
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
}

const desktop = await chromium.launch();
try {
  const tablet = await webkit.launch();
  try {
    for (const [i, origin] of origins.entries())
      await run(i ? "de" : "en", origin, desktop, tablet);
  } finally {
    await tablet.close();
  }
} finally {
  await desktop.close();
}
