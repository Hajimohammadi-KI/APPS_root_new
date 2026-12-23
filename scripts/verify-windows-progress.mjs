import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve, join, basename, dirname } from "node:path";
import { realpathSync, readFileSync, writeFileSync } from "node:fs";
const root = resolve(import.meta.dirname, "..");
const { _electron, expect } = createRequire(
  join(root, "Apps/English/English-Automaticity/package.json"),
)("@playwright/test");
const [, , product, phase] = process.argv;
assert.ok(["English", "German"].includes(product));
assert.ok(["seed", "read"].includes(phase));
const en = product === "English",
  lang = en ? "en" : "de",
  prefix = en ? "ENGLISH_GRAMMAR" : "DEUTSCHFLOW";
const origin = "http://127.0.0.1:" + (en ? 3202 : 3210);
const isolated = realpathSync(process.env[prefix + "_USER_DATA_ROOT"]);
const scope = dirname(isolated);
const bin = join(
  scope,
  "install",
  en ? "English Grammar Automaticity.exe" : "DeutschFlow.exe",
);
// Refuse a real profile, even if an operator invokes this probe outside the cycle script.
assert.equal(
  dirname(scope),
  realpathSync(join(root, "artifacts/installer-cycle")),
);
assert.match(
  basename(scope),
  new RegExp("^" + product + "-\\d{8}-\\d{6}-[a-f0-9]{8}$"),
);
assert.equal(isolated, join(scope, "data"));
assert.equal(realpathSync(process.env[prefix + "_INSTALL_ROOT"]), dirname(bin));
assert.equal(realpathSync(bin), bin);
assert.equal(process.env[prefix + "_NO_SHORTCUTS"], "1");
assert.equal(process.env[prefix + "_DISABLE_UPDATE_CHECK"], "1");
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
const app = await _electron.launch({
  executablePath: bin,
  cwd: dirname(bin),
  env,
  timeout: 60000,
});
try {
  assert.equal(
    realpathSync(await app.evaluate(({ app }) => app.getPath("userData"))),
    isolated,
  );
  const context = app.context();
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["file:", "data:", "blob:"].includes(url.protocol) ||
      url.hostname === "127.0.0.1"
      ? route.continue()
      : route.abort();
  });
  const page = await app.firstWindow({ timeout: 60000 });
  await page.waitForURL(origin + "/**", {
    timeout: 120000,
    waitUntil: "domcontentloaded",
  });
  await page.goto(origin + "/coach", { waitUntil: "domcontentloaded" });
  const editor = page.locator("[data-response]");
  const draft = "Synthetic lesson " + lang;
  const file = join(scope, "synthetic-coach-prefs.json");
  const key = "automaticity:v2:" + lang + ":";
  const preferences = () =>
    page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)).prefs,
      key + "daily-coach",
    );
  if (phase === "seed") {
    // A reset to defaults must fail even when the answer text survives.
    await page
      .locator("[data-coach-form] [name=goal]")
      .fill("Synthetic goal " + lang);
    await page.locator("[data-coach-form] [name=time]").fill("09:47");
    await page.locator("[data-coach-form] [type=submit]").click();
    await editor.fill(draft);
    await page.waitForFunction(
      ([k, d]) => localStorage.getItem(k)?.includes(d),
      [key + "coach-draft", draft],
    );
    const prefs = await preferences();
    assert.equal(prefs.goal, "Synthetic goal " + lang);
    assert.equal(prefs.time, "09:47");
    writeFileSync(file, JSON.stringify(prefs), { flag: "wx" });
  } else {
    // Read the real resumed editor without pressing Start or re-seeding any value.
    await expect(editor).toHaveValue(draft, { timeout: 15000 });
    assert.deepEqual(
      await preferences(),
      JSON.parse(readFileSync(file, "utf8")),
    );
  }
  // A separate IndexedDB sentinel exercises the origin's on-disk database without
  // introducing artificial attempts in the application's progress calculations.
  const value = await page.evaluate(
    (seed) =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open("isolated-upgrade-probe", 1);
        open.onupgradeneeded = () => {
          if (seed) open.result.createObjectStore("progress");
          else open.transaction.abort();
        };
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result,
            tx = db.transaction("progress", seed ? "readwrite" : "readonly"),
            store = tx.objectStore("progress");
          if (seed) store.add("synthetic-progress", "before");
          const result = store.get("before");
          tx.onabort = () => reject(tx.error);
          tx.oncomplete = () => {
            db.close();
            resolve(result.result);
          };
        };
      }),
    phase === "seed",
  );
  assert.equal(value, "synthetic-progress");
  console.log(
    product,
    phase,
    "coach draft, preferences and IndexedDB verified",
  );
} finally {
  await app.close();
}
