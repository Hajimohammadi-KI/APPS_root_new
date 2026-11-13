import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile, readdir } from "node:fs/promises";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const web = join(root, "Apps/English/English-Automaticity/apps/web");
const require = createRequire(join(web, "package.json"));
const { chromium } = require("@playwright/test");
const rendered = spawnSync(
  "bun",
  [
    "-e",
    `import {createElement} from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {ScreenHeading} from './features/components/screen-heading';console.log(renderToStaticMarkup(createElement(ScreenHeading,{title:'Integrated Skills Path',description:'Listening, speaking, reading and writing.',eyebrow:'Original curriculum · 6 CEFR levels · 288 skill paths'})));`,
  ],
  { cwd: web, encoding: "utf8" },
);
assert.equal(rendered.status, 0, rendered.stderr);
const staticRoot = join(web, ".next/static");
const sheets = (await readdir(staticRoot, { recursive: true })).filter((p) =>
  p.endsWith(".css"),
);
assert.ok(sheets.length, "Build the English app once to obtain its styles.");
const css = (
  await Promise.all(sheets.map((p) => readFile(join(staticRoot, p), "utf8")))
).join("\n");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const context = await browser.newContext();
  await context.setOffline(true);
  const page = await context.newPage();
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 850 });
    await page.setContent(
      `<style>${css}</style><main style="padding:16px">${rendered.stdout}</main>`,
    );
    const bounds = await page.evaluate(() => {
      const badge = document.querySelector(
        "header .learning-page-intro-copy > span",
      );
      if (!badge) throw Error("Eyebrow missing");
      return { client: badge.clientWidth, scroll: badge.scrollWidth };
    });
    assert.ok(
      bounds.scroll <= bounds.client + 1,
      `Eyebrow clips at ${width}px: ${JSON.stringify(bounds)}`,
    );
  }
  console.log("Offline heading layout passed at 320, 390 and 768 pixels.");
} finally {
  await browser.close();
}
