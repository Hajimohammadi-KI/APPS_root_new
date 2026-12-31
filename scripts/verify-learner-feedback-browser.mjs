// Node + Playwright. Learner comments on a checked answer, against the static
// practice page with a simulated /api/learner-feedback; no GitHub request.
// Usage: node scripts/verify-learner-feedback-browser.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, relative, isAbsolute } from "node:path";
const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium } = require("@playwright/test");

const copy = {
  en: {
    check: /save and check/i,
    summary: "Comment on this check",
    repair: "Try again as a repair",
    category: "My answer is correct",
    send: "Send comment",
    receipts: "My comments",
    status: "Check status",
    withdraw: "Withdraw",
    accepted: "Your answer was accepted as correct",
  },
  de: {
    check: /speichern und prüfen/i,
    summary: "Kommentar zu dieser Prüfung",
    repair: "Als Korrektur erneut versuchen",
    category: "Meine Antwort ist richtig",
    send: "Kommentar senden",
    receipts: "Meine Kommentare",
    status: "Status prüfen",
    withdraw: "Zurückziehen",
    accepted: "Deine Antwort wurde als richtig angenommen",
  },
};
const browser = await chromium.launch();
const results = [];
try {
  for (const language of ["en", "de"]) {
    const t = copy[language];
    const publicRoot = resolve(
      root,
      `Apps/${language === "en" ? "English/English-Automaticity" : "Deutsch/Deutsch-Automaticity"}/apps/web/public`,
    );
    const server = createServer(async (req, res) => {
      try {
        const path = new URL(req.url, "http://localhost").pathname;
        const file =
          path === "/practice"
            ? resolve(
                root,
                `shared/learning-core/browser/practice-${language}.html`,
              )
            : resolve(publicRoot, "." + path);
        const inside = relative(publicRoot, file);
        if (
          path !== "/practice" &&
          (isAbsolute(inside) || inside.startsWith(".."))
        )
          throw Error("Outside public assets");
        const data = await readFile(file);
        res.setHeader(
          "Content-Type",
          file.endsWith(".js")
            ? "text/javascript"
            : file.endsWith(".json")
              ? "application/json"
              : file.endsWith(".css")
                ? "text/css"
                : "text/html",
        );
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end();
      }
    });
    await new Promise((done) => server.listen(0, "127.0.0.1", done));
    const base = `http://127.0.0.1:${server.address().port}`;
    const studentBase = process.argv[language === "en" ? 2 : 3] ?? base;
    assert.equal(new URL(studentBase).hostname, "127.0.0.1");
    const pack = JSON.parse(await readFile(resolve(publicRoot, `learning-core/curriculum-${language}.json`), "utf8"));
    const task = pack.units.flatMap(unit => unit.tasks.filter(task => !unit.retiredTasks?.some(retired => retired.taskId === task.id))).find(task => task.modality === "writing" && task.answerPolicy === "closed" && task.stage === "retrieve");
    assert.ok(task, "A current closed writing task is required");
    const answer = async (page, text) => {
      // Explicitly choose the language used by the expected labels and a
      // current closed task (the default route and default Persian UI can change).
      await page.addInitScript(lang => localStorage.setItem(lang === "en" ? "english-explanation-language" : "deutsch-automaticity:explanation-language", lang), language);
      await page.goto(`${studentBase}/practice?task=${encodeURIComponent(task.id)}`, { waitUntil: "networkidle" });
      await page.locator("#practice-response").fill(text);
      await page.getByRole("button", { name: t.check }).first().click();
      await page.locator("[data-repair-action]").first().waitFor();
      await page.waitForLoadState("networkidle");
    };
    try {
      // 1. Without the service, the panel stays hidden and nothing is sent.
      const off = await browser.newContext({ serviceWorkers: "block" });
      const offPage = await off.newPage();
      await offPage.route("**/*", route => new URL(route.request().url()).origin === studentBase && ["GET","HEAD"].includes(route.request().method()) ? route.continue() : route.abort());
      await offPage.route("**/api/learner-feedback**", route => route.fulfill({ json: { available: false } }));
      const offPosts = [];
      offPage.on(
        "request",
        (r) =>
          r.method() === "POST" &&
          r.url().includes("learner-feedback") &&
          offPosts.push(r.url()),
      );
      await answer(offPage, "A synthetic answer that is not stored.");
      assert.equal(
        await offPage.getByText(t.summary, { exact: true }).first().isVisible(),
        false,
      );
      assert.equal(
        await offPage.locator("#learner-feedback-receipts").isVisible(),
        false,
      );
      assert.equal(offPosts.length, 0);
      await off.close();

      // 2. With the service: exact preview, fresh consent, receipt, status, withdrawal.
      const context = await browser.newContext({ serviceWorkers: "block" });
      const page = await context.newPage();
      const posted = [];
      const deleted = [];
      let finishPost, finishGet, getStarted;
      let holdGet = false;
      let failGetOnce = false;
      await page.route("**/*", route => new URL(route.request().url()).origin === studentBase && ["GET","HEAD"].includes(route.request().method()) ? route.continue() : route.abort());
      await page.route("**/api/learner-feedback**", async (route) => {
        const request = route.request();
        console.log(language, "mock learner-feedback", request.method(), new URL(request.url()).pathname);
        const url = new URL(request.url());
        if (request.method() === "POST") {
          posted.push(JSON.parse(request.postData()));
          await new Promise(resolve => { finishPost = resolve; });
          return route.fulfill({
            status: 201,
            json: {
              receipt: { id: 42, token: "s".repeat(43) },
              state: "received",
            },
          });
        }
        if (request.method() === "DELETE") {
          deleted.push(url.search);
          return route.fulfill({ json: { state: "withdrawn" } });
        }
        if (url.searchParams.get("id")) {
          if(failGetOnce) {failGetOnce=false; return route.fulfill({status:503,json:{error:"mock unavailable"}}); }
          if (holdGet) await new Promise(resolve => { finishGet=resolve; getStarted(); });
          return route.fulfill({
            json: {
              state: "answer_accepted",
              reply: "Thanks, that is correct.",
            },
          });
        }
        return route.fulfill({ json: { available: true } });
      });
      const text = "A synthetic answer for review.";
      await answer(page, text);
      // The feedback panel is inside the existing Lesson notes disclosure.
      await page.locator("details.lesson-notes:not([open]) > summary").first().click();
      await page.locator("details.learner-feedback:not([hidden]) > summary").first().click({timeout:10000});
      const send = page.getByRole("button", { name: t.send });
      await send.waitFor();
      assert.equal(await send.isDisabled(), true, "no category and no consent");
      await page.getByLabel(t.category).check();
      assert.equal(await send.isDisabled(), true, "no consent yet");
      const consent = page.locator(
        'input[type="checkbox"][id^="learner-feedback-consent-"]',
      );
      await consent.check();
      assert.equal(await send.isDisabled(), false);
      // A changed category changes the exact consented preview.
      await page.locator('input[type="radio"][value="other"]').check();
      assert.equal(await consent.isChecked(), false, "changing category withdraws consent");
      assert.equal(await send.isDisabled(), true);
      await page.getByLabel(t.category).check();
      await consent.check();
      await page
        .locator('textarea[id^="learner-feedback-comment-"]')
        .fill("Comment written after consent.");
      assert.equal(
        await consent.isChecked(),
        false,
        "editing withdraws the consent",
      );
      assert.match(
        await page.locator(".learner-feedback pre").innerText(),
        /Comment written after consent\./,
      );
      await consent.check();
      // A partially damaged older receipt must not crash or be discarded.
      const receiptKey = `automaticity:v2:${language}:learner-feedback:receipts`;
      const old = [{ id: 43, token: "r".repeat(43) }, { legacy: "keep these original bytes" }];
      await page.evaluate(({key, rows}) => localStorage.setItem(key, JSON.stringify(rows)), {key:receiptKey, rows:old});
      await send.click();
      await page.waitForFunction(() => document.querySelector(".learner-feedback fieldset")?.disabled);
      assert.equal(await send.isDisabled(), true);
      assert.equal(await consent.isDisabled(), true);
      assert.equal(await page.locator('textarea[id^="learner-feedback-comment-"]').isDisabled(), true);
      for(let i=0; !finishPost && i<100; i++) await new Promise(resolve => setTimeout(resolve,30));
      assert.equal(typeof finishPost, "function", "mock send started");
      finishPost();
      await page.getByText("#42").first().waitFor();
      assert.equal(posted.length, 1);
      const body = posted[0];
      assert.equal(body.response, text);
      assert.equal(body.category, "answer_correct");
      assert.equal(body.comment, "Comment written after consent.");
      assert.equal(body.language, language);
      assert.deepEqual(Object.keys(body).sort(), [
        "category",
        "check",
        "comment",
        "consent",
        "contentVersion",
        "kind",
        "language",
        "release",
        "response",
        "task",
        "version",
      ]);
      const receipts = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)),
        `automaticity:v2:${language}:learner-feedback:receipts`,
      );
      assert.deepEqual(receipts.slice(0, 2), old);
      assert.equal(receipts[2].id, 42);

      // Receipts are now shown in Saved responses rather than on every task.
      await page.goto(`${studentBase}/practice?review=1`, { waitUntil: "networkidle" });
      const list = page.locator("#learner-feedback-receipts");
      await list.evaluate((node) => {
        for (
          let el = node;
          el;
          el = el.parentElement?.closest("details") ?? null
        )
          el.setAttribute("open", "");
      });
      // Both the recoverable old receipt and the current one are visible.
      await list.getByText("#43", {exact:false}).first().waitFor();
      const current = list.locator("li").filter({hasText:"#42"});
      failGetOnce = true;
      await current.getByRole("button", { name: t.status }).click();
      await current.getByText(/could not be checked|konnte nicht geprüft werden/).waitFor();
      assert.equal(await current.getByRole("button", {name:t.status}).isDisabled(),false);
      await current.getByRole("button", { name: t.status }).click();
      await list.getByText(t.accepted).waitFor();
      await list.getByText("Thanks, that is correct.").waitFor();
      // An older request in tab A must not resurrect the receipt withdrawn in B.
      holdGet = true;
      const started = new Promise(resolve => {getStarted = resolve;});
      await current.getByRole("button", { name: t.status }).click();
      await Promise.race([started,new Promise((_,reject)=>setTimeout(()=>reject(Error("held GET not started")),10000))]);
      assert.equal(await current.getByRole("button", { name: t.withdraw }).isDisabled(), true);
      const second = await context.newPage();
      await second.route("**/*", route => new URL(route.request().url()).origin === studentBase && ["GET","HEAD"].includes(route.request().method()) ? route.continue() : route.abort());
      await second.route("**/api/learner-feedback**", route => {
        if(route.request().method() === "DELETE") {
          deleted.push(new URL(route.request().url()).search);
          return route.fulfill({ json: { state: "withdrawn" } });
        }
        return route.fulfill({ json: { available: true } });
      });
      await second.goto(`${studentBase}/practice?review=1`, {waitUntil:"networkidle"});
      const secondList = second.locator("#learner-feedback-receipts");
      await secondList.evaluate(node => { for(let el=node; el; el=el.parentElement?.closest("details") ?? null) el.setAttribute("open", ""); });
      second.once("dialog", dialog => dialog.accept());
      await secondList.locator("li").filter({hasText:"#42"}).getByRole("button", {name:t.withdraw}).click();
      await secondList.locator("li").filter({hasText:"#42"}).getByText(/Withdrawn|Zurückgezogen/).waitFor();
      finishGet();
      await page.waitForLoadState("networkidle");
      await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).find(row=>row.id===42)?.state === "withdrawn",receiptKey);
      await page.waitForTimeout(300);
      const finalRows = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),receiptKey);
      assert.equal(finalRows[2].state,"withdrawn","delayed status must not undo withdrawal");
      assert.equal(finalRows[2].reply,"","withdrawal removes local reply");
      assert.deepEqual(finalRows.slice(0,2),old);
      await second.close();
      await list
        .getByText(/Withdrawn|Zurückgezogen/)
        .first()
        .waitFor();
      assert.equal(deleted.length, 1);
      assert.match(deleted[0], /id=42&token=s{43}/);
      await context.close();

      // Actual app smoke test is learner-only; staff review requires a separate authenticated fixture.
      if (process.argv.length >= 4) {
        results.push({ language, status: "pass", scope: "learner consent, send, receipt, status, withdrawal (mocked service)" });
        console.log(`${language}: learner feedback lifecycle passed`);
        continue;
      }
      // 3. The owner's review page shows learner text literally and records a decision.
      const review = await browser.newContext({ serviceWorkers: "block" });
      const reviewPage = await review.newPage();
      await reviewPage.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
      // Only the in-memory review profile on this loopback server has the
      // developer session needed to reach the independent review-key check.
      await reviewPage.route(base + "/api/staff-session", (route) =>
        route.fulfill({ json: { role: "developer", configured: true } }),
      );
      const decisions = [];
      await reviewPage.route(
        "**/api/learner-feedback/review",
        async (route) => {
          const request = route.request();
          if (request.headers()["x-review-key"] !== "owner-key-for-this-check")
            return route.fulfill({
              status: 401,
              json: { error: "The review key is not valid." },
            });
          if (request.method() === "POST") {
            decisions.push(JSON.parse(request.postData()));
            return route.fulfill({ json: { state: "answer_rejected" } });
          }
          return route.fulfill({
            json: {
              items: [
                {
                  number: 7,
                  url: null,
                  createdAt: "2026-11-01T10:00:00Z",
                  feedback: {
                    ...body,
                    response: '<img src=x onerror="window.injected=1">',
                  },
                },
              ],
            },
          });
        },
      );
      await reviewPage.goto(`${base}/learning-core/feedback-review.html`, {
        waitUntil: "networkidle",
      });
      await reviewPage
        .locator('input[type="password"]')
        .fill("owner-key-for-this-check");
      await reviewPage
        .getByRole("button", { name: "بارگذاری کامنت‌ها" })
        .click();
      await reviewPage.getByText("#7", { exact: false }).first().waitFor();
      assert.equal(await reviewPage.locator("article img").count(), 0);
      assert.equal(await reviewPage.evaluate(() => window.injected), undefined);
      await reviewPage.locator("article select").selectOption("known_wrong");
      await reviewPage
        .locator("article textarea")
        .first()
        .fill("Explained for later learners.");
      await reviewPage.getByRole("button", { name: "ثبت تصمیم" }).click();
      await reviewPage.getByText("ثبت شد", { exact: false }).waitFor();
      assert.equal(decisions[0].issue, 7);
      assert.equal(decisions[0].decision, "known_wrong");
      assert.equal(decisions[0].explanation, "Explained for later learners.");
      await review.close();
      results.push({ language, status: "pass" });
    } finally {
      server.close();
    }
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify(results));
