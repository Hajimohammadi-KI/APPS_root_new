// Real IndexedDB and localStorage in disposable browsers. Synthetic data only.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const { chromium, webkit } = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
)("@playwright/test");
const bundle = await readFile(
  resolve(root, "shared/learning-core/browser/automaticity-v2.js"),
);
const server = createServer((req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.url === "/core.js") {
    res.setHeader("Content-Type", "text/javascript; charset=utf-8");
    res.end(bundle);
  } else {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(
      '<!doctype html><html lang="en"><title>Synthetic backup QA</title><body><main>Disposable fixture only</main><script src="/core.js"></script></body></html>',
    );
  }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
let total = 0,
  passed = 0;
try {
  for (const [name, engine, options] of [
    ["chromium", chromium, process.env.PLAYWRIGHT_CHROMIUM_CHANNEL === "chromium-headless-shell" ? {} : { channel: "msedge" }],
    ["webkit", webkit, {}],
  ]) {
    const browser = await engine.launch(options);
    try {
      for (const lang of ["en", "de"]) {
        const ctx = await browser.newContext();
        try {
          const page = await ctx.newPage();
          await page.goto(`http://127.0.0.1:${server.address().port}`);
          await page.waitForFunction(() => !!window.AutomaticityV2);
          const cases = await page.evaluate(async (lang) => {
            const api = window.AutomaticityV2;
            const checks = [];
            const check = (name, value) =>
              checks.push({ name, passed: !!value });
            const old =
              lang === "en"
                ? "grammar-automaticity:v27"
                : "GrammarAutomaticityV11_de";
            const added = `automaticity:v2:${lang}:placement`;
            const independent = `automaticity:v2:${lang}:event:new-independent`;
            const other = `automaticity:v2:${lang === "en" ? "de" : "en"}:level`;
            const emptyName =
              lang === "en"
                ? "GrammarAutomaticityV27"
                : "GrammarAutomaticityV11_de";
            const otherDb =
              lang === "en"
                ? "english-automaticity-teacher-content"
                : "deutsch-automaticity-teacher-content";
            const open = (name, store) =>
              new Promise((ok, no) => {
                const q = indexedDB.open(name, 1);
                q.onupgradeneeded = () => {
                  if (store) q.result.createObjectStore(store);
                };
                q.onsuccess = () => ok(q.result);
                q.onerror = () => no(q.error);
              });
            const real = { storage: localStorage, indexedDB };
            const backup = async (entries, databases = []) => {
              const data = {
                kind: "automaticity.complete-backup",
                version: 2,
                language: lang,
                createdAt: new Date().toISOString(),
                localStorage: entries,
                databases,
              };
              return {
                ...data,
                sha256: await api.sha256(JSON.stringify(data)),
              };
            };
            const storeWith = (
              set,
              remove = (key) => localStorage.removeItem(key),
            ) => ({
              get length() {
                return localStorage.length;
              },
              key: (i) => localStorage.key(i),
              getItem: (k) => localStorage.getItem(k),
              setItem: set,
              removeItem: remove,
            });
            localStorage.setItem(old, "original");
            localStorage.setItem(other, "unrelated");
            const input = await backup([
              [added, "incoming placement"],
              [old, "incoming original"],
            ]);
            const failing = storeWith((key, value) => {
              if (key === old && value === "incoming original") {
                localStorage.setItem(independent, "independent");
                throw new Error("Synthetic quota failure");
              }
              localStorage.setItem(key, value);
            });
            let refused = false;
            try {
              await api.restoreCompleteBackup(
                { storage: failing, indexedDB },
                input,
                lang,
              );
            } catch {
              refused = true;
            }
            check(
              "failed import restores original and removes introduced placement",
              refused &&
                localStorage.getItem(old) === "original" &&
                localStorage.getItem(added) === null,
            );
            check(
              "rollback preserves independent and other-language keys",
              localStorage.getItem(independent) === "independent" &&
                localStorage.getItem(other) === "unrelated",
            );
            check(
              "successful rollback clears recovery journal",
              !(await api.recoverInterruptedRestore(real, lang)),
            );
            const interrupted = storeWith(
              (key, value) => {
                if (key === old && value === "incoming original")
                  throw new Error("synthetic interruption");
                localStorage.setItem(key, value);
              },
              (key) => {
                if (key === added) throw new Error("interrupted removal");
                localStorage.removeItem(key);
              },
            );
            refused = false;
            try {
              await api.restoreCompleteBackup(
                { storage: interrupted, indexedDB },
                input,
                lang,
              );
            } catch (e) {
              refused = e.message.includes("recovery copy");
            }
            check(
              "interrupted rollback leaves recovery journal",
              refused && localStorage.getItem(added) === "incoming placement",
            );
            check(
              "startup replay removes introduced placement",
              (await api.recoverInterruptedRestore(real, lang)) &&
                localStorage.getItem(added) === null &&
                localStorage.getItem(old) === "original",
            );
            check(
              "startup replay is idempotent",
              !(await api.recoverInterruptedRestore(real, lang)),
            );
            localStorage.setItem(added, "existing placement");
            await api.restoreCompleteBackup(
              real,
              await backup([[old, "restored older backup"]]),
              lang,
            );
            check(
              "ordinary old backup still preserves newer placement",
              localStorage.getItem(added) === "existing placement" &&
                localStorage.getItem(old) === "restored older backup",
            );
            // Actual mixed-age backup: keep both independently completed placement checks.
            localStorage.removeItem(added);
            const completeRound = (variant) => {
              let round = { variant, method: "extended-v1", answers: [] };
              let item = api.placementStep(lang, round);
              while (item) {
                round = { ...round, answers: [...round.answers, item.correct] };
                item = api.placementStep(lang, round);
              }
              return round;
            };
            const emptyPlacement = api.readPlacement(localStorage, lang);
            const first = { ...emptyPlacement, completed: completeRound(0) };
            const second = { ...emptyPlacement, completed: completeRound(1) };
            const firstId = "00000000-0000-4000-8000-000000000001",
              secondId = "00000000-0000-4000-8000-000000000002";
            const firstKey = api.placementAttemptPrefix(lang) + firstId;
            api.savePlacementWithHistory(localStorage, emptyPlacement, first, {
              at: "2026-12-29T12:00:00.000Z",
              id: firstId,
            });
            const older = await api.captureCompleteBackup(real, lang);
            api.savePlacementWithHistory(localStorage, first, second, {
              at: "2027-01-29T12:00:00.000Z",
              id: secondId,
            });
            const survey = `automaticity:v2:${lang}:learning-survey`;
            localStorage.setItem(survey, "synthetic local survey");
            await api.restoreCompleteBackup(real, older, lang);
            check(
              "older backup retains both date-stamped placement histories and local survey",
              api.readPlacementHistory(localStorage, lang).attempts.length ===
                2 && localStorage.getItem(survey) === "synthetic local survey",
            );
            const firstRaw = localStorage.getItem(firstKey);
            const changed = JSON.stringify({
              ...JSON.parse(firstRaw),
              completedAt: "2026-12-30T12:00:00.000Z",
            });
            let conflict = false;
            try {
              await api.restoreCompleteBackup(
                real,
                await backup([[firstKey, changed]]),
                lang,
              );
            } catch {
              conflict = true;
            }
            check(
              "conflicting history identity is refused before replacing saved evidence",
              conflict && firstRaw === localStorage.getItem(firstKey),
            );
            const blank = await open(emptyName);
            blank.close();
            let snapshot = null;
            try {
              snapshot = await api.captureCompleteBackup(real, lang);
            } catch {}
            check(
              "empty IndexedDB does not prevent complete export",
              snapshot?.databases.some(
                (d) => d.name === emptyName && d.stores.length === 0,
              ),
            );
            let restored = false;
            try {
              if (snapshot) {
                await api.restoreCompleteBackup(real, snapshot, lang);
                restored = true;
              }
            } catch {}
            check(
              "empty IndexedDB snapshot restores without empty transaction",
              restored && localStorage.getItem(old) === "restored older backup",
            );
            // Explicit erasure, only in this throwaway profile. A second DB that
            // remains open proves timeout does not mean previous data is intact.
            const held = await open(otherDb, "synthetic");
            let message = "";
            try {
              await api.deleteCompleteLearnerData(real, lang, 100);
            } catch (e) {
              message = e.message;
            }
            check(
              "blocked erase reports partial/pending deletion accurately",
              lang === "en"
                ? message.includes("may have been deleted") &&
                    message.includes("Local text progress")
                : message.includes("bereits gelöscht") &&
                    message.includes("Textfortschritt"),
            );
            check(
              "blocked erase leaves local text and other-language data",
              localStorage.getItem(old) === "restored older backup" &&
                localStorage.getItem(other) === "unrelated",
            );
            held.close();
            return checks;
          }, lang);
          for (const row of cases) {
            total++;
            if (row.passed) passed++;
            console.log(row.passed ? "PASS" : "FAIL", name, lang, row.name);
          }
        } finally {
          await ctx.close();
        }
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  await new Promise((ok) => server.close(ok));
}
console.log(`Backup edge cases ${passed}/${total}`);
assert.equal(passed, total);
