// Run with Node and both local previews. Only synthetic lesson answers and
// new browser profiles enter the pilot. The live test never contacts a teacher.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
const project = resolve(import.meta.dirname, "..");
const { chromium, webkit, expect, devices } = createRequire(
  resolve(project, "Apps/English/English-Automaticity/package.json"),
)("@playwright/test");
const local = { en: "http://127.0.0.1:3202", de: "http://127.0.0.1:3210" };
const live = process.argv.includes("--live");
const folder = process.env.WRITING_QA_SCREENSHOTS;
const failures = [];
if (folder) await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const tablet = live ? null : await webkit.launch();

// Network and console errors are summarized without writing any response,
// access token, password or user-provided text to test output.
async function session(l, width, lang = l) {
  const engine = width === 768 ? tablet : browser;
  const ctx = await engine.newContext({
    ...(width === 768 ? devices["iPad Pro 11"] : {}),
    viewport: { width, height: width > 2000 ? 1260 : 890 },
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  const key =
    l === "en"
      ? "english-explanation-language"
      : "deutsch-automaticity:explanation-language";
  // Browser-created blank frames have an opaque origin and no storage access.
  // Seed only the first real document, so navigation cannot mask a reset.
  await ctx.addInitScript(
    ({ key, lang, base }) => {
      if (
        window !== window.top ||
        location.origin !== base ||
        localStorage.getItem("pilot-test-sentinel")
      )
        return;
      localStorage.setItem(key, lang);
      localStorage.setItem("pilot-test-sentinel", "keep");
    },
    { key, lang, base: local[l] },
  );
  await ctx.route("**/*", (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== local[l]) {
      failures.push("remote request blocked");
      return route.abort();
    }
    if (
      !["GET", "HEAD"].includes(route.request().method()) &&
      !["/api/writing-pilot", "/api/staff-session"].includes(u.pathname)
    ) {
      failures.push("unexpected write on " + u.pathname);
      return route.abort();
    }
    return route.continue();
  });
  const pg = await ctx.newPage();
  ctx.on("page", (other) =>
    other.on("pageerror", (error) => failures.push(error.name)),
  );
  pg.on("pageerror", (e) => failures.push(e.name));
  pg.setDefaultTimeout(15000);
  return { l, ctx, pg, base: local[l], key, lang };
}
async function inspect(pg, label) {
  assert.ok(
    await pg.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    label + " overflow",
  );
  // Inline source injected by the browser's isolated execution environment,
  // without disabling the product's Content Security Policy.
  const axe = await readFile(
    resolve(
      project,
      "Apps/Deutsch/Deutsch-Automaticity/node_modules/axe-core/axe.min.js",
    ),
    "utf8",
  );
  await pg.evaluate(axe);
  const v = await pg.evaluate(async () =>
    (
      await window.axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
      })
    ).violations.map((item) => [
      item.id,
      item.nodes.slice(0, 2).map((n) => n.target),
    ]),
  );
  if (v.length) failures.push([label, v]);
  // A staff list can contain other people's writing. Never capture that list,
  // even during an explicitly requested local screenshot run.
  if (folder && !label.startsWith("teacher-"))
    await pg.screenshot({
      path: resolve(folder, label + ".png"),
      fullPage: true,
    });
}
async function checkChoice(s) {
  assert.deepEqual(
    await s.pg.evaluate(
      (key) => [
        localStorage.getItem(key),
        localStorage.getItem("pilot-test-sentinel"),
      ],
      s.key,
    ),
    [s.lang, "keep"],
  );
}
async function profile(s) {
  return s.pg.evaluate(() =>
    JSON.stringify(Object.entries(localStorage).sort()),
  );
}
async function login(s) {
  // Use only the dedicated local credential under this account's private profile.
  const secret = (
    await readFile(
      resolve(
        process.env.LOCALAPPDATA,
        "AutomaticityWritingPilot",
        "teacher.local",
      ),
      "utf8",
    )
  ).trim();
  await s.pg.goto(s.base + "/staff/writing");
  await expect(s.pg.locator("select[name=role]")).toHaveValue("teacher");
  // Use only the isolated pilot identity. Keep its value out of screenshots.
  await s.pg.locator("input[name=password]").fill(secret);
  await s.pg.locator("form button[type=submit]").first().click();
  await s.pg.waitForURL(s.base + "/staff/writing");
  await expect(s.pg.locator(".inbox")).toBeAttached();
}
async function layouts(l) {
  for (const [w, lang] of [
    [320, "fa"],
    [375, l],
    [768, "fa"],
    [1440, l],
    [3218, "fa"],
  ]) {
    const s = await session(l, w, lang),
      { pg, base, ctx } = s;
    try {
      const sent = [];
      pg.on("request", (r) => {
        if (r.method() === "POST") sent.push(new URL(r.url()).pathname);
      });
      const response = await pg.goto(base + "/writing?level=C1");
      assert.equal(response.status(), 200);
      assert.match(response.headers()["cache-control"], /no-store/);
      await expect(pg.locator("#level-C1")).toBeChecked();
      await expect(pg.locator("html")).toHaveAttribute(
        "dir",
        lang === "fa" ? "rtl" : "ltr",
      );
      const field = pg.locator("#writing-text");
      await expect(field).toHaveAttribute("dir", "ltr");
      await expect(field).toHaveAttribute("lang", l);
      await field.fill(
        l === "de"
          ? "Obwohl die Daten vorliegen, bleiben zwei Fragen offen."
          : "Although we have the data, two questions remain open.",
      );
      await expect(pg.locator("#writing-request")).toBeDisabled();
      await pg.locator("#writing-consent").check();
      await expect(pg.locator("#writing-request")).toBeEnabled();
      await inspect(pg, "writer-" + l + "-" + w);
      await field.fill("x".repeat(1501));
      await expect(field).toHaveValue("x".repeat(1501));
      await expect(pg.locator("#writing-request")).toBeDisabled();
      await checkChoice(s);
      assert.deepEqual(sent, []);
      // Exercise read-only levels and the feedback screen offline. Intercept
      // this fixture in the test browser so the default run starts no model.
      const sample = probes.find(
        ([language, level]) => language === l && level === "C1",
      );
      const [, , text, suggestion] = sample;
      const note =
        l === "de" ? "Das Subjekt ist die Zahl." : "The subject is the number.";
      await pg.route(base + "/api/writing-pilot", (route) => {
        const command = route.request().postDataJSON();
        if (command.action === "withdraw")
          return route.fulfill({ json: { removed: true } });
        return route.fulfill({
          json: {
            stage: "reviewed",
            level: "C1",
            text,
            expires: Date.now() + 3600000,
            feedback: {
              decision: "suggest",
              category: "agreement",
              note,
              suggestion,
            },
          },
        });
      });
      if (w > 1200) await pg.setViewportSize({ width: 1366, height: 768 });
      await field.fill(text);
      await pg.locator("#writing-request").click();
      await expect(pg.locator("#writing-feedback")).toContainText(note);
      await expect(pg.getByRole("radio")).toHaveCount(1);
      await expect(pg.getByRole("radio", { name: "C1" })).toBeChecked();
      await expect(field).toHaveValue(text);
      await inspect(pg, "feedback-" + l + "-" + w);
      if (w > 1200) {
        const bottom = await pg
          .locator("#writing-withdraw")
          .evaluate((b) => b.getBoundingClientRect().bottom + scrollY);
        assert.ok(
          bottom <= pg.viewportSize().height,
          "compact feedback action below fold",
        );
      }
      await pg.locator("#writing-withdraw").click();
      await expect(pg.getByRole("radio")).toHaveCount(3);
      await expect(field).toBeEditable();
      await expect(field).toHaveValue(text);
      await expect(pg.locator("#writing-consent")).not.toBeChecked();
      await checkChoice(s);
    } finally {
      await ctx.close();
    }
  }
  const s = await session(l, 1366),
    { pg, base, ctx } = s;
  try {
    // Exercise an actual open exercise, keyboard handoff, absence on the lower
    // levels and strict preservation of the already typed lesson draft.
    const source = await ctx.request.get(
      base + "/learning-core/curriculum-" + l + ".json",
    );
    const pack = await source.json();
    const task = (level, policy) =>
      pack.units
        .filter((u) => u.level === level)
        .flatMap((u) =>
          u.tasks.filter(
            (t) =>
              !u.retiredTasks?.some((r) => r.taskId === t.id) &&
              t.modality === "writing" &&
              t.answerPolicy === policy &&
              t.partition === "practice",
          ),
        )
        .find((t) => t.stage === "transfer" || policy === "closed");
    for (const [level, policy] of [
      ["B1", "open"],
      ["C1", "closed"],
      ["B2", "open"],
      ["C1", "open"],
      ["C2", "open"],
    ]) {
      const chosen = task(level, policy);
      assert.ok(chosen, l + level + policy);
      await pg.goto(base + "/practice?task=" + encodeURIComponent(chosen.id));
      await expect(pg.locator("#practice-response")).toBeAttached();
      const link = pg.locator(".writing-pilot-link");
      if (policy === "closed" || level === "B1") {
        await expect(link).toHaveCount(0);
        continue;
      }
      await expect(link).toBeVisible();
      if (level !== "C2") continue;
      const text =
        l === "de"
          ? "Die Ergebnisse sind vorläufig, auch wenn sie überzeugend wirken."
          : "The results remain preliminary, however persuasive they may seem.";
      await pg.locator("#practice-response").fill(text);
      await link.focus();
      const [tab] = await Promise.all([
        ctx.waitForEvent("page"),
        pg.keyboard.press("Enter"),
      ]);
      await expect(tab.locator("#writing-text")).toHaveValue(text);
      await expect(tab.locator("#level-C2")).toBeChecked();
      await expect(tab.locator("#writing-consent")).not.toBeChecked();
      assert.equal(tab.url(), base + "/writing?level=C2");
      await tab.close();
      await expect(pg.locator("#practice-response")).toHaveValue(text);
      await checkChoice(s);
    }
    await pg.goto(base + "/");
    const more = pg.locator(".lh-more");
    // Wait for the local availability check before activating the hydrated disclosure.
    await more
      .locator('a[href^="/writing"]')
      .first()
      .waitFor({ state: "attached" });
    await more.locator("summary").click();
    await expect(more.locator('a[href^="/writing"]')).toBeVisible();
    const cookieFree = await ctx.request.post(base + "/api/writing-pilot", {
      headers: { origin: base },
      data: { action: "queue" },
    });
    assert.equal(cookieFree.status(), 403);
    const cross = await ctx.request.post(base + "/api/writing-pilot", {
      headers: { origin: local[l === "de" ? "en" : "de"] },
      data: { action: "availability" },
    });
    assert.equal(cross.status(), 403);
    console.log(
      l,
      "five writing layouts, no automatic requests, controls, RTL, course transfer, profile and access checks passed",
    );
  } finally {
    await ctx.close();
  }
}

// These fixed pairs include a meaning trap and an acceptable clean sentence.
// A browser-controlled teacher demonstrates the release mechanism only. This
// is not independent linguistic evidence or a human review for a real learner.
const probes = [
  [
    "en",
    "B2",
    "The keys that Amir left in the kitchen was still on the table when I got home.",
    "The keys that Amir left in the kitchen were still on the table when I got home.",
  ],
  [
    "de",
    "B2",
    "Die Unterlagen, die Frau Koch gestern geschickt hat, ist bereits angekommen.",
    "Die Unterlagen, die Frau Koch gestern geschickt hat, sind bereits angekommen.",
  ],
  [
    "en",
    "C1",
    "The number of applications that Maya received this year have exceeded our initial estimate.",
    "The number of applications that Maya received this year has exceeded our initial estimate.",
  ],
  [
    "de",
    "C1",
    "Die Zahl der Anträge, die bis Ende Mai eingegangen sind, haben sich verdoppelt.",
    "Die Zahl der Anträge, die bis Ende Mai eingegangen sind, hat sich verdoppelt.",
  ],
  [
    "en",
    "C2",
    "Had the committee accepted the preliminary findings, the proposed change might have appeared more convincing than it actually was.",
    "keep",
  ],
  [
    "de",
    "C2",
    "Die im Jahr 2014 verfasste Gutachten, auf die sich der Senat berief, liegt inzwischen vollständig vor.",
    "hold",
  ],
  // Both fixed the verb, but one gratuitously punctuated a British title.
  // The teacher can explain the rule while the mismatched rewrite is withheld.
  [
    "en",
    "C2",
    "The proposal, along with the objections raised by Dr Malik, remain under review.",
    "variant",
  ],
  [
    "de",
    "C2",
    "Die Frage, inwieweit die Befunde auf andere Regionen übertragbar sind, bleiben vorerst offen.",
    "Die Frage, inwieweit die Befunde auf andere Regionen übertragbar sind, bleibt vorerst offen.",
  ],
];
async function oneBatch(probes, teachers) {
  const begun = Date.now();
  const sessions = await Promise.all(
    probes.map(async ([l, level, text, expected], i) => {
      const s = await session(l, i % 2 ? 390 : 1440, i === 1 ? "fa" : l);
      await s.pg.goto(s.base + "/writing?level=" + level);
      await s.pg.locator("#writing-text").fill(text);
      await s.pg.locator("#writing-consent").check();
      return { ...s, level, text, expected, before: await profile(s) };
    }),
  );
  try {
    await Promise.all(
      sessions.map((s) => s.pg.locator("#writing-request").click()),
    );
    await Promise.all(
      sessions.map(async (s, i) => {
        const { pg } = s;
        await expect(
          pg.locator('.stages li[aria-current="step"] span'),
        ).toBeVisible();
        await expect(pg.locator(".stages li").nth(1)).toHaveAttribute(
          "aria-current",
          "step",
        );
        if (!i) {
          await pg.reload();
          await expect(pg.locator("#writing-text")).toHaveValue(s.text);
        }
        await expect(pg.locator("#writing-feedback")).toBeHidden();
        await expect(pg.locator(".stages li").nth(2)).toHaveAttribute(
          "aria-current",
          "step",
          { timeout: 370000 },
        );
        await expect(pg.locator("#writing-feedback")).toBeHidden();
        await expect(pg.locator("#writing-text")).toHaveValue(s.text);
      }),
    );
    console.log(
      "Both local models finished a batch of",
      sessions.length,
      "in",
      Math.round((Date.now() - begun) / 1000),
      "seconds",
    );
    for (const s of sessions) {
      const { l, level, pg, text, expected } = s;
      const teacher = teachers[l].pg;
      const row = teacher.locator("article.review").filter({ hasText: text });
      await expect(row).toHaveCount(1);
      await expect(row.locator(".proposals")).toHaveCount(0);
      await expect(
        teachers[l === "de" ? "en" : "de"].pg
          .locator("article.review")
          .filter({ hasText: text }),
      ).toHaveCount(0);
      await row
        .locator(
          '[data-first="' + (expected === "keep" ? "keep" : "edit") + '"]',
        )
        .click();
      await expect(row.locator(".proposals")).toBeVisible();
      const hold = ["hold", "keep", "variant"].includes(expected);
      const allow = (await row.locator('input[value="suggest"]').count()) > 0;
      assert.equal(allow, !hold, l + " " + level + " action eligibility");
      if (allow) {
        const candidates = await row
          .locator(".proposal .manuscript")
          .allTextContents();
        assert.deepEqual(candidates, [expected, expected]);
      }
      if (hold) await expect(row.locator(".gate.held")).toBeVisible();
      if (expected === "variant") {
        // Pin both observed outputs, including punctuation. A generic model
        // outage or unsupported output is not evidence that the veto worked.
        const verbOnly = text.replace("remain under", "remains under");
        const candidates = await row
          .locator(".proposal .manuscript")
          .allTextContents();
        assert.deepEqual(candidates, [
          verbOnly,
          verbOnly.replace("Dr Malik", "Dr. Malik"),
        ]);
        await expect(row.locator(".gate.held")).toContainText(
          "The two suggestions differ.",
        );
      }
      await expect(pg.locator("#writing-feedback")).toBeHidden();
      await row
        .locator(
          'input[value="' +
            (expected === "keep" ? "keep" : hold ? "clarify" : "suggest") +
            '"]',
        )
        .check();
      await row
        .locator("select")
        .selectOption(hold && expected !== "variant" ? "meaning" : "agreement");
      const note =
        expected === "hold"
          ? "Meinst du ein oder mehrere Gutachten?"
          : expected === "keep"
            ? "The uncertainty of the claim is clear."
            : expected === "variant"
              ? "Which word controls the verb here, proposal or objections? Keep your spelling of Dr."
              : l === "en"
                ? "Match the verb to the head of the subject."
                : "Achte auf den Kern des Subjekts und die Verbform.";
      await row.locator("textarea").fill(note);
      await expect(row.locator("[data-send-feedback]")).toBeDisabled();
      await row.locator("input[type=checkbox]").check();
      await inspect(
        teacher,
        "teacher-" + l + "-" + level + "-" + (hold ? "held" : "proposed"),
      );
      await row.locator("[data-send-feedback]").click();
      await expect(pg.locator("#writing-feedback")).toContainText(note);
      await expect(pg.locator("#writing-text")).toHaveValue(text);
      if (allow)
        await expect(pg.locator("#writing-feedback .manuscript")).toHaveText(
          expected,
        );
      else
        await expect(pg.locator("#writing-feedback .manuscript")).toHaveCount(
          0,
        );
      // A concise review should fit with the original and the edit control on
      // desktop. Longer passages must remain available by scrolling normally.
      if (pg.viewportSize().width >= 1200) {
        const bottom = await pg
          .locator("#writing-withdraw")
          .evaluate((b) => b.getBoundingClientRect().bottom + scrollY);
        assert.ok(
          bottom <= pg.viewportSize().height,
          "review action below fold",
        );
      }
      await inspect(
        pg,
        "reviewed-" + l + "-" + level + "-" + (hold ? expected : "proposed"),
      );
      assert.equal(await profile(s), s.before);
      await pg.locator("#writing-withdraw").click();
      await expect(pg.locator("#writing-text")).toBeEditable();
      await expect(pg.locator("#writing-text")).toHaveValue(text);
      await expect(pg.locator("#writing-feedback")).toBeHidden();
      await checkChoice(s);
      console.log(
        l,
        level,
        hold ? expected : "teacher suggestion",
        "original and course profile intact",
      );
    }
  } finally {
    // Withdraw only this test tab's capability, including when an assertion fails.
    for (const s of sessions) {
      await s.pg
        .evaluate(async (lang) => {
          const token = sessionStorage.getItem("writing-review:" + lang);
          if (token)
            await fetch("/api/writing-pilot", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "withdraw", token }),
            });
        }, s.l)
        .catch(() => {});
      await s.ctx.close();
    }
  }
}
try {
  if (!live) for (const l of ["en", "de"]) await layouts(l);
  else {
    const teachers = {
      en: await session("en", 1366),
      de: await session("de", 390, "fa"),
    };
    try {
      for (const s of Object.values(teachers)) await login(s);
      for (let i = 0; i < probes.length; i += 4)
        await oneBatch(probes.slice(i, i + 4), teachers);
      for (const s of Object.values(teachers)) {
        await s.pg.locator(".quiet").click();
        await s.pg.waitForURL(/\/staff(?:\?|$)/u);
        const denied = await s.ctx.request.post(s.base + "/api/writing-pilot", {
          headers: { origin: s.base },
          data: { action: "queue" },
        });
        assert.equal(denied.status(), 403);
      }
    } finally {
      for (const s of Object.values(teachers)) await s.ctx.close();
    }
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
  await tablet?.close();
}
