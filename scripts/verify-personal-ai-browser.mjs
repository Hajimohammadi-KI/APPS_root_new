// Node + Playwright. Requests that could bill a provider are always intercepted.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const bases = process.argv.slice(2).map((u) => new URL(u).origin);
if (bases.length !== 2)
  throw Error("Provide English and German base URLs in that order.");
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  headless: true,
});
try {
  const sizes = [320, 390, 1280];
  const key = "sk-proj-synthetic-only-not-a-real-credential";
  const grammar = [
    "/grammar?topic=First%20conditional",
    "/grammatik?topic=wenn%20und%20als",
  ];
  const fa = "اگر فردا باران ببارد، سفرمان را لغو می‌کنیم.";
  const sentences = [
    "If it rains tomorrow, we will not cancel our trip.",
    "Wenn es morgen regnet, sagen wir unsere Reise nicht ab.",
  ];
  const agreement = [
    "If it rain tomorrow, we will cancel our trip.",
    "Wenn es morgen regnet, sagt wir unsere Reise ab.",
  ];
  const good = [
    "If it rains tomorrow, we will cancel our trip.",
    "Wenn es morgen regnet, sagen wir unsere Reise ab.",
  ];
  for (const width of sizes)
    await Promise.all(
      bases.map(async (base, i) => {
        if (!base) return;
        const ctx = await browser.newContext({
          viewport: { width, height: 960 },
          serviceWorkers: "block",
        });
        const page = await ctx.newPage();
        page.setDefaultTimeout(7500);
        const url =
          base + (i ? "/einstellungen" : "/settings") + "#personal-ai";
        const aiCalls = [],
          errors = [],
          unexpected = [];
        let posts = 0;
        page.on("pageerror", (err) => {
          errors.push(err.message.slice(0, 100));
          console.log("error", err.stack?.slice(0, 270));
        });
        await ctx.route("**/*", (route) => {
          const r = route.request(),
            u = new URL(r.url()),
            path = u.pathname;
          if (u.origin !== base) {
            if (/openai|languagetool|central-study/i.test(r.url()))
              unexpected.push(u.host);
            return route.abort();
          }
          if (path.startsWith("/api/ai")) {
            aiCalls.push(r.method());
            if (r.method() === "POST") {
              posts++;
              const body = r.postDataJSON();
              // Try an unsafe change of meaning first, then a constrained
              // agreement repair that leaves the original facts intact.
              const unsafe = posts === 1;
              const category = unsafe ? "meaning" : "grammar";
              const output = {
                verdict: "needs_revision",
                complete: true,
                targetUsed: true,
                correctedSentence: good[i],
                translationFa: fa,
                feedbackPoints: [
                  {
                    type: category,
                    message: unsafe ? "حذف نفی" : "تطابق فعل با فاعل",
                  },
                ],
                issueTypes: [category],
                errors: [
                  {
                    category,
                    original: unsafe
                      ? i
                        ? "nicht"
                        : "not"
                      : i
                        ? "sagt"
                        : "rain",
                    correction: unsafe ? "" : i ? "sagen" : "rains",
                    kind: "error",
                    explanation: "SYNTHETIC_REVIEW",
                  },
                ],
              };
              if (
                !body.personalRequest ||
                !body.consent ||
                body.learnerInput !== (unsafe ? sentences[i] : agreement[i]) ||
                body.learnerIntentFa !== fa ||
                body.targetLanguage !== (i ? "de" : "en")
              )
                unexpected.push("invalid payload");
              return route.fulfill({
                status: 200,
                json: {
                  text: JSON.stringify(output),
                  model: "stub",
                  providerLabel: "Offline stub",
                },
              });
            }
            if (!["PUT", "DELETE", "GET"].includes(r.method()))
              return route.abort();
          } else if (r.method() !== "GET") {
            console.log("blocked", path);
            return route.abort();
          }
          return route.continue();
        });
        const sel = (s) => page.locator(s);
        const ai = sel("#personal-ai");
        const goto = async (u) => {
          await page.goto(u, { waitUntil: "domcontentloaded", timeout: 35000 });
        };
        const measure = async (label) => {
          const over = await page.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          );
          assert(over <= 2, label + " overflow " + over);
        };
        const grammarStep = async () => {
          await goto(base + grammar[i]);
          await sel("#nextBtn").waitFor({ state: "attached" });
          if (i) {
            for (let j = 0; j < 4; j++) await sel("#nextBtn").click();
          } else await sel("#ownWritingBtn").click();
          await sel("#intentInput").fill(fa);
          await sel("#answerInput").fill(sentences[i]);
          await sel("#checkBtn").click();
          await expect(sel("#feedback")).toContainText("معنی کامل");
          await expect(
            sel("#feedback [data-correction-verdict]").first(),
          ).toHaveAttribute("data-correction-verdict", "not_assessed");
          await expect(sel("#feedback")).toContainText("نفی");
          await measure("grammar");
        };
        try {
          await goto(url);
          await ai.waitFor();
          await expect(ai.locator("summary")).toBeVisible();
          await ai.locator("summary").click();
          await measure("settings");
          await sel("#personal-key").fill("invalid");
          await ai.locator("details button").click();
          await expect(ai.getByRole("status")).toContainText("ساختار");
          assert.deepEqual(aiCalls, []);
          await sel("#personal-key").fill(key);
          await ai.locator("details button").click();
          await expect(ai.getByRole("status")).toContainText("آماده شد");
          await expect(ai).toContainText("بررسی باقی مانده");
          await expect(sel("#personal-key")).toHaveValue("");
          assert(
            !(await page.evaluate(
              (k) =>
                [localStorage, sessionStorage].some((s) =>
                  JSON.stringify(s).includes(k),
                ),
              key,
            )),
          );
          const cookies = await ctx.cookies();
          assert(
            cookies.some(
              (c) =>
                c.name.includes("learner-ai") &&
                c.httpOnly &&
                c.sameSite === "Strict" &&
                !c.value.includes(key),
            ),
          );
          // The permission toggle can also refresh the local session status. Neither GET calls OpenAI.
          assert.deepEqual(
            aiCalls.filter((method) => method !== "GET"),
            ["PUT"],
          );
          assert.ok(aiCalls.includes("GET"));
          await page.reload();
          await expect(ai).toContainText("بررسی باقی مانده");
          const other = await ctx.newPage();
          await other.goto(url, {
            waitUntil: "domcontentloaded",
            timeout: 30000,
          });
          await expect(other.locator("#personal-ai")).toBeVisible();
          await expect(other.locator("#personal-ai")).not.toContainText(
            "بررسی باقی مانده",
          );
          await other.close();
          const before = aiCalls.length;
          await grammarStep();
          assert.equal(aiCalls.length, before);
          const paid = sel("[data-personal-check]");
          await expect(paid).toBeVisible();
          page.once("dialog", (d) => d.dismiss());
          await paid.click();
          assert.equal(posts, 0);
          page.once("dialog", (d) => d.accept());
          await paid.click();
          await expect(sel("#feedback")).toContainText("دریافت نشد");
          await expect(sel("#feedback")).not.toContainText("Offline stub");
          assert.equal(posts, 1);
          await expect(sel("#answerInput")).toHaveValue(sentences[i]);
          await sel("#answerInput").fill(agreement[i]);
          await sel("#checkBtn").click();
          await expect(paid).toBeVisible();
          page.once("dialog", (d) => d.accept());
          await paid.click();
          await expect(sel("#feedback")).toContainText("Offline stub");
          await expect(sel("#feedback")).toContainText("SYNTHETIC_REVIEW");
          await expect(sel("#answerInput")).toHaveValue(agreement[i]);
          await expect(
            sel("#feedback [data-correction-verdict]").last(),
          ).toHaveAttribute("data-correction-verdict", "not_assessed");
          assert.equal(posts, 2);
          await measure("feedback");
          await goto(url);
          await expect(ai).toContainText("۱ بررسی");
          await ai.locator("button").first().click();
          await expect(ai.getByRole("status")).toContainText("حالت آفلاین");
          assert(aiCalls.includes("DELETE"));
          const disconnected = aiCalls.length;
          await grammarStep();
          await expect(paid).toHaveCount(0);
          assert.equal(aiCalls.length, disconnected);
          assert.equal(posts, 2);
          assert.deepEqual(unexpected, []);
          assert.deepEqual(errors, []);
          console.log(
            "PASS",
            base,
            width,
            aiCalls.join(" "),
            "simulated review only",
          );
        } catch (e) {
          console.log(
            "FAIL",
            base,
            width,
            aiCalls.join(" "),
            errors,
            unexpected,
            (
              (await ai.count().then((n) => (n ? ai.textContent() : ""))) || ""
            ).slice(-180),
            ((await sel("#feedback").count())
              ? await sel("#feedback").innerText()
              : ""
            ).slice(-180),
          );
          throw e;
        } finally {
          await ctx.close();
        }
      }),
    );
} finally {
  await browser.close();
}
