// Run with Node on the two filtered, production-mode builds. No account,
// learner profile or public URL is used by this check.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
const require = createRequire(
  resolve("Apps/English/English-Automaticity/package.json"),
);
const { chromium, expect } = require("@playwright/test");
const origins = process.argv.slice(2);
assert.equal(origins.length, 2, "Supply local EN and DE student builds.");
for (const origin of origins) {
  const url = new URL(origin);
  assert(
    url.protocol === "http:" &&
      url.hostname === "127.0.0.1" &&
      url.origin === origin &&
      url.port,
  );
}
const roadmap = JSON.parse(
  await readFile("docs/language-apps-roadmap.json", "utf8"),
);
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  headless: true,
});

async function verify(language, origin) {
  // A hosted student build must never disclose local teacher availability
  // or make a model request, even if a student follows an old local link.
  const get = (path, options = {}) =>
    fetch(origin + path, {
      ...options,
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });
  for (const path of ["/web-release.json", "/release-manifest.json"]) {
    const response = await get(path);
    assert.equal(response.status, 200);
    const meta = await response.json();
    assert.equal(meta.webRelease ?? meta.release, roadmap.release);
    if (path === "/web-release.json") assert.equal(meta.language, language);
  }
  for (const path of [
    "/staff/writing",
    "/roadmap.html",
    "/learning-core/content-review.html",
    "/learning-core/feedback-review.html",
  ]) {
    const res = await get(path);
    assert([307, 401, 403, 404].includes(res.status), path);
    if (res.status === 307)
      assert.equal(
        new URL(res.headers.get("location"), origin).origin +
          new URL(res.headers.get("location"), origin).pathname,
        origin + "/staff",
      );
    assert.match(res.headers.get("cache-control") ?? "", /no-store/);
  }
  const status = await get("/api/writing-pilot");
  assert.deepEqual(await status.json(), { available: false });
  // Inspect the browser code as served. A local or CI build path must
  // never travel with the student's same-origin transcription worker.
  const worker = await get("/local-transcription/worker.js");
  assert.equal(worker.status, 200);
  assert.match(worker.headers.get("content-type") ?? "", /javascript/iu);
  const workerCode = await worker.text();
  assert(
    !/(?:__dirname|__filename)\s*=\s*["'](?:[A-Z]:[\\/]|\/)|(?:[A-Z]:\\+|\/(?:Users|home|vercel)\/)[^"'\n]{1,500}node_modules/iu.test(
      workerCode,
    ),
    language + " transcription worker embeds a build path",
  );
  assert.equal(
    (
      await get("/api/writing-pilot", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: origin },
        body: JSON.stringify({ action: "queue" }),
      })
    ).status,
    404,
  );
  for (const path of [
    "/writing",
    "/learning-core/local-pronunciation-worker.js",
    "/learning-core/local-phoneme/assets/hama.wasm",
    "/learning-core/local-phoneme/assets/asr_waveform.hama",
    "/learning-core/local-phoneme/assets/g2p_vocab.json",
  ]) {
    const res = await get(path);
    assert.equal(res.status, 404, path);
  }
  // An old link for the other language should stay inside the current app.
  const progress = language === "en" ? "/progress" : "/fortschritt";
  const alias = language === "en" ? "/fortschritt" : "/progress";
  const redirect = await get(alias);
  assert.equal(redirect.status, 308);
  assert.equal(
    new URL(redirect.headers.get("location"), origin).href,
    origin + progress,
  );
  // Inspect the actual installed cache. Browsing student pages must leave
  // admin documents, optional voice weights and review requests out of it.
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  try {
    const errors = [];
    await ctx.route("**/*", (route) => {
      const req = route.request();
      if (
        new URL(req.url()).origin !== origin ||
        !["GET", "HEAD"].includes(req.method())
      ) {
        errors.push("unexpected request");
        return route.abort();
      }
      return route.continue();
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(18000);
    p.on("pageerror", (err) => errors.push(err.name));
    await p.goto(origin);
    await expect(p.locator(".lh-primary[href*=task]")).toBeVisible({
      timeout: 18000,
    });
    await p.waitForFunction(
      () => navigator.serviceWorker.controller !== null,
      null,
      { timeout: 60000 },
    );
    const installed = await p.evaluate(async () => {
      const names = await caches.keys(),
        paths = [];
      for (const name of names)
        for (const req of await (await caches.open(name)).keys())
          paths.push(new URL(req.url).pathname);
      return { names, paths };
    });
    assert(installed.names.some((n) => n.endsWith(roadmap.release)));
    assert(
      !installed.paths.some((path) =>
        /^\/(?:api\/|staff(?:\/|$)|roadmap\.html|writing$|learning-core\/(?:local-phoneme|local-pronunciation|content-review|feedback-review))/u.test(
          path,
        ),
      ),
    );
    for (const path of [
      "/",
      "/practice",
      progress,
      "/improvements.html",
      "/learning-core/curriculum-" + language + ".json",
    ])
      assert(installed.paths.includes(path), path);
    // Simulate closing the online tab, then opening a new, offline tab.
    // This is a browser test, separate from a real Apple installation.
    await p.close();
    await ctx.setOffline(true);
    const offline = await ctx.newPage();
    offline.on("pageerror", (err) => errors.push(err.name));
    for (const path of ["/", "/practice", progress, "/improvements.html"]) {
      const response = await offline.goto(origin + path);
      assert(response?.ok() && response.fromServiceWorker(), path);
      if (path === "/")
        await expect(offline.locator(".lh-primary[href*=task]")).toBeVisible({
          timeout: 15000,
        });
      if (path === "/practice")
        await expect(offline.locator("#practice-response")).toBeVisible({
          timeout: 15000,
        });
      await expect(
        offline.locator(
          'a[href^="/staff"]:visible,a[href^="/writing"]:visible',
        ),
      ).toHaveCount(0);
      assert(
        await offline.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        path,
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      language,
      roadmap.release,
      "no model service, private tools protected, offline reopen passed",
      installed.paths.length,
      "cached files",
    );
  } finally {
    await ctx.close();
  }
}
// Each reference is paired with a grammatical change of meaning, so an
// edited curriculum cannot accidentally turn the negative control into
// an unrelated sentence that would trivially pass this check.
const meaningControls = {
  en: [
    ["Maya is at the office.", "Maya is not at the office."],
    [
      "A mechanic is repairing my bicycle at the moment.",
      "A mechanic is not repairing my bicycle at the moment.",
    ],
    [
      "If the parcel arrives today, I will send you a message.",
      "If the parcel arrives today, I will not send you a message.",
    ],
    [
      "If I had seen the forecast, I would have brought an umbrella.",
      "If I had seen the forecast, I would not have brought an umbrella.",
    ],
    [
      "Had the technician checked the cable, she would have found the fault.",
      "Had the technician checked the cable, she would not have found the fault.",
    ],
    [
      "Although the survey was local, its sample, which was diverse, strengthened the analysis.",
      "Although the survey was local, its sample, which was diverse, weakened the analysis.",
    ],
  ],
  de: [
    ["Du bist heute pünktlich.", "Du bist heute nicht pünktlich."],
    [
      "Lea hat vorhin ihre Hausaufgaben gemacht.",
      "Lea hat vorhin ihre Hausaufgaben nicht gemacht.",
    ],
    ["Lea würde gern Klavier lernen.", "Lea würde nicht gern Klavier lernen."],
    [
      "Wenn der Wecker geklingelt hätte, wäre ich früher aufgestanden.",
      "Wenn der Wecker geklingelt hätte, wäre ich nicht früher aufgestanden.",
    ],
    [
      "Amir berichtet, er sei wieder gesund.",
      "Amir berichtet, er sei noch nicht gesund.",
    ],
    [
      "Das neue Verfahren könnte Energie sparen.",
      "Das neue Verfahren könnte keine Energie sparen.",
    ],
  ],
};

// Use a new, empty browser profile for each level. No learner work or
// service requests should be needed to repair, reload or follow Next.
async function checkLessonLevels(lang, origin) {
  const response = await fetch(
    origin + "/learning-core/curriculum-" + lang + ".json",
    { redirect: "error" },
  );
  assert.equal(response.status, 200);
  const { units } = await response.json();
  for (const [i, level] of ["A1", "A2", "B1", "B2", "C1", "C2"].entries()) {
    const [answer, reversal] = meaningControls[lang][i];
    const unit = units.find(
      (u) =>
        u.level === level &&
        u.learningCycle &&
        u.tasks.some((t) => t.acceptedAnswers.includes(answer)),
    );
    assert(unit, lang + " " + level + " requires a current meaning control");
    const step = unit.learningCycle.steps.find((s) => s.stage === "retain");
    const task = unit.tasks.find((t) => t.id === step.taskId);
    assert(
      task.answerPolicy === "closed" && task.acceptedAnswers.includes(answer),
    );
    const ctx = await browser.newContext({
      viewport:
        i % 2 ? { width: 2060, height: 820 } : { width: 390, height: 844 },
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    try {
      const errors = [];
      await ctx.route("**/*", (route) => {
        const request = route.request();
        if (
          new URL(request.url()).origin === origin &&
          ["GET", "HEAD"].includes(request.method())
        )
          return route.continue();
        errors.push(request.method());
        return route.abort();
      });
      const page = await ctx.newPage();
      page.on("pageerror", (e) => errors.push(e.name));
      await page.goto(origin + "/practice?task=" + encodeURIComponent(task.id));
      const input = page.locator("#practice-response"),
        result = page.locator(".lesson-result"),
        next = page.locator("[data-next-lesson]"),
        submit = page.locator(".task-panel form button[type=submit]");
      await expect(input).toBeEditable();
      await expect(page.locator(".worksheet-lesson-title")).toHaveText(
        unit.title,
      );
      // Pin another topic in this disposable profile. A one-off exercise
      // and its next link may not change the stored choice or timestamp.
      const key = "automaticity:v2:" + lang + ":choice";
      const pin = units.find((u) => u.id !== unit.id);
      const choice = JSON.stringify({
        version: 1,
        level: pin.level,
        constructionId: pin.id,
        updatedAt: new Date().toISOString(),
      });
      await page.evaluate(
        ([k, v]) => localStorage.setItem(k, v),
        [key, choice],
      );
      await input.fill(reversal);
      await submit.click();
      await expect(result).toHaveAttribute("data-result", "unscored");
      await expect(next).toHaveCount(0);
      await result.locator("[data-repair-action]").click();
      await expect(input).toHaveValue(reversal);
      // Only the authored answer completes this review. A reload must
      // preserve the correction, the unlocked Next step and the original pin.
      await input.fill(answer);
      await submit.click();
      await expect(result).toHaveAttribute("data-result", "accepted");
      await expect(next).toBeVisible();
      await page.reload();
      await expect(input).toHaveValue(answer);
      await expect(result).toHaveAttribute("data-result", "accepted");
      await expect(next).toBeInViewport({ ratio: 1 });
      await next.press("Enter");
      await expect(page.locator(".worksheet-lesson-title")).toHaveText(
        units[units.indexOf(unit) + 1].title,
      );
      await expect(input).toBeEditable();
      assert.equal(
        await page.evaluate((k) => localStorage.getItem(k), key),
        choice,
      );
      assert.deepEqual(errors, []);
      console.log(
        lang,
        level,
        "meaning reversal ungraded, repair, reload, next and pinned choice passed",
      );
    } finally {
      await ctx.close();
    }
  }
}
try {
  for (const [i, origin] of origins.entries()) {
    const lang = i ? "de" : "en";
    await verify(lang, origin);
    await checkLessonLevels(lang, origin);
  }
} finally {
  await browser.close();
}
