import { createRequire } from "node:module";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const { chromium, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
const bases = process.argv.slice(2);
async function run(lang, url, width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    permissions: ["microphone"],
    serviceWorkers: "block",
    timezoneId: "Europe/Berlin",
  });
  const errors = [],
    writes = [];
  try {
    await context.route("**/*", (route) => {
      const req = route.request();
      if (!["GET", "HEAD"].includes(req.method())) writes.push(req.method());
      return new URL(req.url()).origin === new URL(url).origin &&
        ["GET", "HEAD"].includes(req.method())
        ? route.continue()
        : route.abort();
    });
    const p = await context.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(18000);
    await p.clock.setFixedTime(new Date(Date.UTC(2026, 11, 22, 12)));
    await p.goto(new URL("/coach", url).href, {
      waitUntil: "networkidle",
      timeout: 40000,
    });
    const fit = async (label) => {
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      if (process.env.COACH_SCREENSHOTS)
        await p.screenshot({
          path: resolve(
            process.env.COACH_SCREENSHOTS,
            lang + "-" + width + "-stage-" + label + ".png",
          ),
          animations: "disabled",
        });
    };
    const c = p.locator("[data-adaptive-coach]");
    const bar = c.locator("[data-guided]");
    const phase = async (name) =>
      await expect(bar).toHaveAttribute("data-guided", name);
    const setup = p.locator("[data-coach-form]");
    const get = async () =>
      await p.evaluate(
        (lang) =>
          JSON.parse(
            localStorage.getItem("automaticity:v2:" + lang + ":daily-coach"),
          ),
        lang,
      );
    if (width === 390) await setup.locator("[name=minutes]").selectOption("30");
    await setup.locator("[type=submit]").click();
    if (width === 390) {
      const draft = p.locator("#coach-writing [name=draft]");
      await draft.fill("Keep my unsaved draft");
      await c.locator("[data-full-day]").click();
      await expect(draft).toHaveValue("Keep my unsaved draft");
    }
    await phase("retrieve");
    await expect(bar.locator("[data-stage-minutes]")).toHaveCount(5);
    assert.deepEqual(
      await bar
        .locator("[data-stage-minutes]")
        .evaluateAll((nodes) =>
          nodes.map((el) => Number(el.dataset.stageMinutes)),
        ),
      [5, 10, 15, 10, 5],
    );
    const advance = bar.locator("[data-advance]");
    await expect(advance).toBeDisabled();
    await bar.locator("[data-run-clock]").click();
    assert.equal((await get()).days["2026-12-22"].elapsed[0], 0);
    await p.waitForTimeout(2450);
    await bar.locator("[data-pause-clock]").click();
    const saved = await get();
    assert.equal(saved.prefs.minutes, width === 390 ? 30 : 45);
    const seconds = saved.days["2026-12-22"].elapsed[0];
    assert.ok(seconds >= 2 && seconds < 30);
    assert.equal(saved.training?.attempts?.length ?? 0, 0);
    await p.reload({ waitUntil: "networkidle" });
    await expect(bar.locator("[data-run-clock]")).toBeVisible();
    assert.equal((await get()).days["2026-12-22"].elapsed[0], seconds);
    await fit("start");
    const resume = bar.locator("[data-run-clock]");
    if (lang === "de" && width === 390) {
      assert.equal(
        await resume.evaluate((button) => {
          const text = Array.from(button.childNodes).find(
            (n) => n.nodeType === Node.TEXT_NODE,
          );
          const range = document.createRange();
          range.selectNodeContents(text);
          return range.getClientRects().length;
        }),
        1,
        "German resume should fit on one line",
      );
    }
    const write = async (answer) => {
      await c.locator("[data-response]").fill(answer);
      await expect(advance).toBeDisabled();
      await c.locator("[data-send]").click();
    };
    const wrong =
      lang === "en"
        ? "Then we the error can find."
        : "Dann wir können den Fehler finden.";
    const correct =
      lang === "en"
        ? "Then we can find the error."
        : "Dann können wir den Fehler finden.";
    await write(wrong);
    await expect(c.locator("[data-verdict=error]")).toBeVisible();
    await advance.click();
    await phase("automate");
    await expect(c).not.toContainText(correct);
    await write(correct);
    await advance.click();
    await phase("spontaneous");
    await expect(c.locator("[data-conversation]")).toBeVisible();
    await fit("speak");
    if (width === 390) {
      await c.locator("[data-conversation-response]").fill(correct);
      await c.locator("[data-conversation-send]").click();
    } else {
      await c.locator("[data-voice-start]").click();
      await p.waitForTimeout(600);
      await c.locator("[data-voice-stop]").click();
      await c.locator("[data-voice-submit]").click();
    }
    const open = (await get()).training.attempts.at(-1);
    assert.equal(open.conversation, true);
    assert.equal(open.outcome, "unrated");
    await c.locator("[data-next]").click();
    await expect(c.locator("[data-conversation]")).toBeVisible();
    await advance.click();
    await phase("revisePattern");
    await expect(c).toHaveAttribute("data-task", lang + "-order-study");
    await expect(c).not.toContainText(correct);
    await write(correct);
    await advance.click();
    await phase("dailyReport");
    await expect(c.locator("[data-download]")).toBeVisible();
    await expect(c.locator("[data-response]")).toHaveCount(0);
    await fit("report");
    await advance.click();
    await phase("complete");
    await expect(c.locator("[data-session-finished]")).toBeVisible();
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      c.locator("[data-download]").click(),
    ]);
    const md = await readFile(await download.path(), "utf8");
    assert.ok(md.includes(correct) && md.includes(wrong));
    await p.reload({ waitUntil: "networkidle" });
    await phase("complete");
    const s = await get();
    assert.equal(s.days["2026-12-22"].done.length, 5);
    assert.equal(s.training.attempts.length, 4);
    assert.equal(s.training.minutes["2026-12-22"], undefined);
    assert.equal(
      s.days["2026-12-22"].elapsed.reduce((a, b) => a + b),
      seconds,
    );
    await p.clock.setFixedTime(new Date(Date.UTC(2026, 11, 23, 12)));
    await p.reload({ waitUntil: "networkidle" });
    await expect(p.locator("[data-coach-plan]")).toHaveAttribute(
      "data-coach-plan",
      width === 390 ? "regular30" : "guided45",
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(writes, []);
    console.log(
      lang,
      width,
      "5 steps, pause/resume, open conversation, repair, private report, next day passed",
    );
  } finally {
    await context.close();
  }
}
try {
  for (const width of [390, 1280])
    await Promise.all(
      ["en", "de"].map((lang, i) =>
        run(lang, bases[i] ?? "http://127.0.0.1:" + (i ? 3210 : 3202), width),
      ),
    );
} finally {
  await browser.close();
}
