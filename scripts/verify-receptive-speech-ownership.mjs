// Offline component regression. Run with Node; fake local speech deliberately emits no cancel event.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, readFile, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const web = join(root, "Apps/Deutsch/Deutsch-Automaticity/apps/web");
const require = createRequire(join(web, "package.json"));
const { chromium } = require("@playwright/test");
const fixture = await mkdtemp(join(tmpdir(), "receptive-speech-ownership-"));
await symlink(
  join(root, "Apps/Deutsch/Deutsch-Automaticity/node_modules"),
  join(fixture, "node_modules"),
  "junction",
);
const longSpoken = `Second sample. ${"Ein weiterer Satz zum vollständigen Hörtext. ".repeat(25)}`;
const entry = `import React from ${JSON.stringify(require.resolve("react"))};import{createRoot}from ${JSON.stringify(require.resolve("react-dom/client"))};import{IntegratedReceptiveSample}from ${JSON.stringify(join(web, "src/components/integrated-receptive-sample.tsx").replaceAll("\\", "/"))};const q={level:'A1',question:'Wann?',questionFa:'کی؟',questionEn:'When?',options:[{id:'a',label:'A'},{id:'b',label:'B'}],correctId:'a',hintFa:'Hint',hintEn:'Hint',hintDe:'Hint',explanationFa:'Text',explanationEn:'Text',explanationDe:'Text'};createRoot(document.getElementById('root')).render(<><IntegratedReceptiveSample sample={{...q,passage:'Erste Aufnahme.',listeningPassage:'First sample'}} language='fa' ordinal={1}/><IntegratedReceptiveSample sample={{...q,passage:'Zweite Aufnahme.',listeningPassage:${JSON.stringify(longSpoken)}}} language='fa' ordinal={2}/></>);`;
await writeFile(join(fixture, "entry.tsx"), entry);
const build = spawnSync(
  "bun",
  [
    "build",
    join(fixture, "entry.tsx"),
    "--target=browser",
    "--outfile",
    join(fixture, "bundle.js"),
  ],
  { cwd: web, encoding: "utf8" },
);
assert.equal(build.status, 0, build.stderr);
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const context = await browser.newContext({ serviceWorkers: "block" });
  await context.setOffline(true);
  const page = await context.newPage();
  await page.setContent('<main id="root"></main>');
  await page.evaluate(() => {
    window.speechRace = { active: null, cancels: 0 };
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: class {
        constructor(text) {
          this.text = text;
        }
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => [{ localService: true, lang: "de-DE" }],
        cancel() {
          window.speechRace.cancels++;
          window.speechRace.active = null;
        },
        speak(utterance) {
          window.speechRace.active = utterance.text;
        },
      },
    });
  });
  await page.addScriptTag({
    content: await readFile(join(fixture, "bundle.js"), "utf8"),
  });
  const samples = page.locator("#root > details");
  for (let index = 0; index < 2; index++) {
    await samples.nth(index).locator(":scope > summary").click();
    await samples
      .nth(index)
      .getByRole("button", { name: "شنیدن", exact: true })
      .click();
    await samples
      .nth(index)
      .getByRole("button", { name: "شنیدن با صدای محلی دستگاه", exact: true })
      .click();
  }
  const before = await page.evaluate(() => window.speechRace);
  assert.equal(
    before.active,
    longSpoken,
    "The entire long listening transcript must be played.",
  );
  await samples.nth(0).locator(":scope > summary").click();
  await page.waitForTimeout(50);
  const after = await page.evaluate(() => window.speechRace);
  assert.equal(
    after.active,
    longSpoken,
    "Collapsing an older sample must not cancel the newer sample's voice.",
  );
  assert.equal(
    after.cancels,
    before.cancels,
    "A stale owner must not issue a global cancel.",
  );
  await samples
    .nth(1)
    .getByRole("button", { name: "توقف صدا", exact: true })
    .click();
  assert.equal(
    (await page.evaluate(() => window.speechRace)).active,
    null,
    "The active sample can stop its own voice.",
  );
  await context.close();
  console.log(
    "PASS: old collapse preserves new playback; active stop works; full long transcript is retained.",
  );
} finally {
  await browser.close();
}
