import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium, webkit, expect } = require("@playwright/test");
const useWebKit = process.argv.includes("--webkit");
const browser = useWebKit
  ? await webkit.launch({ headless: true })
  : await chromium.launch({ channel: "msedge", headless: true });
const errors = [];
try {
  for (const [lang, rel, pageNames] of [
    ["en", "Apps/English/English-Automaticity", ["grammar", "daily"]],
    ["de", "Apps/Deutsch/Deutsch-Automaticity", ["grammatik", "heute"]],
  ]) {
    const publicDir = resolve(root, rel, "apps/web/public");
    const server = createServer(async (req, res) => {
      const path = new URL(req.url, "http://localhost").pathname;
      const file = pageNames.includes(path.slice(1))
        ? "replacements/" + lang + path + ".html"
        : path.slice(1);
      const target = resolve(publicDir, file);
      if (!target.startsWith(publicDir + sep)) {
        res.writeHead(403);
        return res.end();
      }
      try {
        const data = await readFile(target);
        res.setHeader(
          "content-type",
          {
            ".html": "text/html",
            ".css": "text/css",
            ".js": "application/javascript",
            ".json": "application/json",
          }[extname(target)] || "application/octet-stream",
        );
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end();
      }
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    const base = "http://127.0.0.1:" + server.address().port;
    try {
      for (const width of useWebKit ? [390, 820] : [390, 1280]) {
        for (const name of pageNames) {
          const context = await browser.newContext({
            viewport: { width, height: 900 },
            serviceWorkers: "block",
          });
          await context.route("**/*", async (route) => {
            const url = new URL(route.request().url());
            if (url.origin !== base || url.pathname.startsWith("/api/"))
              return route.abort();
            if (
              /overview\.js|curriculum-(en|de)\.json|support-language\.js|grammar-runtime\.js|grammar-curriculum\.js/.test(
                url.pathname,
              )
            )
              await new Promise((r) => setTimeout(r, 700));
            return route.continue();
          });
          const page = await context.newPage();
          await page.addInitScript(() => {
            window.__shifts = null;
            if (
              !globalThis.PerformanceObserver?.supportedEntryTypes?.includes(
                "layout-shift",
              )
            )
              return;
            window.__shifts = [];
            new PerformanceObserver((list) => {
              for (const e of list.getEntries())
                if (!e.hadRecentInput)
                  window.__shifts.push({
                    value: e.value,
                    sources: e.sources.map((s) => ({
                      node: s.node?.nodeName,
                      id: s.node?.id,
                      cls: String(s.node?.className || ""),
                      dy: Math.round(s.currentRect.y - s.previousRect.y),
                    })),
                  });
            }).observe({ type: "layout-shift", buffered: true });
          });
          try {
            await page.goto(base + "/" + name, { waitUntil: "commit" });
            const daily = name === pageNames[1];
            const loading = page.locator("[data-startup-status]");
            await expect(loading).toBeVisible({ timeout: 10000 });
            await expect(loading.locator("a[href='/practice']")).toBeVisible();
            if (daily) {
              const root = page.locator("[data-learning-path-daily]");
              await expect(root).toBeHidden();
              const initial = await loading.innerText();
              const final = page.locator(
                "a[data-learning-path-primary][href*='task=']",
              );
              await expect(final).toBeVisible({ timeout: 15000 });
              const box = await final.boundingBox();
              assert.ok(
                box && box.height >= 44,
                "The start action must have a usable touch target",
              );
              console.log(
                lang,
                width,
                name,
                "initial:",
                initial.slice(0, 100),
                "button y:",
                box.y,
              );
              if (!initial.trim())
                errors.push(
                  lang + " " + width + " " + name + " empty start panel",
                );
              if (box.y + box.height > 900)
                errors.push(
                  lang + " " + width + " " + name + " primary below fold",
                );
            } else {
              await expect(page.locator("#exercisePrompt")).toBeHidden();
              await expect(page.locator("#exercisePrompt")).toBeVisible({
                timeout: 15000,
              });
              await page.waitForLoadState("load");
            }
            await expect(loading).toBeHidden({ timeout: 15000 });
            await page.waitForTimeout(1700);
            const shifts = await page.evaluate(() => window.__shifts);
            if (shifts === null) {
              console.log(
                lang,
                width,
                name,
                "start controls verified; layout-shift API unavailable",
              );
              continue;
            }
            const cls = shifts.reduce((a, b) => a + b.value, 0);
            console.log(
              lang,
              width,
              name,
              "CLS",
              cls.toFixed(3),
              JSON.stringify(shifts),
            );
            if (cls > 0.1)
              errors.push(lang + " " + width + " " + name + " CLS " + cls);
          } catch (e) {
            errors.push(lang + " " + width + " " + name + " " + e.message);
          } finally {
            await context.close();
          }
        }
      }

      // A missing catalog is an explicit fallback, not an incorrect recommendation.
      const context = await browser.newContext({
        viewport: { width: 390, height: 900 },
        serviceWorkers: "block",
      });
      await context.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (
          url.origin !== base ||
          url.pathname.startsWith("/api/") ||
          url.pathname.includes("curriculum-" + lang + ".json")
        )
          return route.abort();
        return route.continue();
      });
      const page = await context.newPage();
      try {
        await page.goto(base + "/" + pageNames[1]);
        const fallback = page.locator(
          "[data-learning-path-daily] a[data-learning-path-primary]",
        );
        await expect(fallback).toBeVisible({ timeout: 15000 });
        await expect(fallback).toHaveAttribute("href", "/practice");
        await expect(fallback).toHaveText(
          lang === "en" ? "Open practice" : "Übungen öffnen",
        );
        await expect(page.locator("[data-startup-status]")).toBeHidden();
        console.log(lang, "catalog failure: explicit practice fallback");
      } catch (e) {
        errors.push(lang + " catalog failure " + e.message);
      } finally {
        await context.close();
      }
    } finally {
      await new Promise((r) => server.close(r));
    }
  }
} finally {
  await browser.close();
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
}
