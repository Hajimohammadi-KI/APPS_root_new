import { createRequire } from "node:module";
import { resolve, join } from "node:path";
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
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
  ],
});
const bases = process.argv.slice(2);
async function run(base, language, width) {
  const context = await browser.newContext({
    viewport: { width, height: 890 },
    timezoneId: "Europe/Berlin",
    permissions: ["microphone"],
    serviceWorkers: "block",
  });
  const writes = [],
    errors = [];
  try {
    await context.route("**/*", (route) => {
      const req = route.request();
      if (!["GET", "HEAD"].includes(req.method())) writes.push(req.method());
      return new URL(req.url()).origin === new URL(base).origin &&
        ["GET", "HEAD"].includes(req.method())
        ? route.continue()
        : route.abort();
    });
    const p = await context.newPage();
    p.on("pageerror", (err) => errors.push(err.message));
    p.setDefaultTimeout(20000);
    await p.clock.setFixedTime(new Date(Date.UTC(2026, 11, 22, 12)));
    await p.goto(new URL("/coach", base).href, {
      waitUntil: "networkidle",
      timeout: 45000,
    });
    const form = p.locator("[data-coach-form]");
    await form.locator("button[type=submit]").click();
    const c = p.locator("[data-adaptive-coach]");
    await expect(c).toBeVisible();
    await expect(p.locator("[data-coach-plan]")).toHaveAttribute(
      "data-coach-plan",
      "guided45",
    );
    const en = language === "en";
    const good = en
      ? "Then we can find the error."
      : "Dann können wir den Fehler finden.";
    const bad = en
      ? "Then we the error can find."
      : "Dann wir können den Fehler finden.";
    const type = c.locator("[data-response]");
    const next = c.locator("[data-next]");
    const submit = async (s) => {
      await type.fill(s);
      await c.locator("[data-send]").click();
    };
    const fit = async () =>
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    const shot = async (label) => {
      if (process.env.COACH_SCREENSHOTS)
        await c.screenshot({
          path: join(
            process.env.COACH_SCREENSHOTS,
            language + "-" + width + "-" + label + ".png",
          ),
          animations: "disabled",
        });
    };
    await expect(c).toHaveAttribute("data-task", language + "-order-study");
    await expect(c.locator("[data-reference]")).toHaveCount(0);
    await expect(c).not.toContainText(good);
    await expect(c.locator("[data-timing]")).not.toBeChecked();
    await fit();
    await shot("question");
    if (width === 390) {
      await c.locator("[data-short]").click();
      await expect(c.locator("[data-stage-minutes]")).toHaveCount(3);
      await expect(p.locator("[data-coach-plan]")).toHaveAttribute(
        "data-coach-plan",
        "regular10",
      );
    }
    await type.fill("Unfinished draft");
    await expect(c.locator("[data-voice-start]")).toBeDisabled();
    await expect(c.locator("[data-short]")).toBeDisabled();
    await expect(
      p.locator(
        "[data-coach-plan] button:enabled:not([data-run-clock]):not([data-pause-clock])",
      ),
    ).toHaveCount(0);
    await type.clear();
    if (width === 390) {
      await c.locator("[data-voice-start]").click();
      await p.waitForTimeout(700);
      await c.locator("[data-voice-stop]").click();
      await c.locator("[data-transcript]").fill(bad);
      await c.locator("[data-voice-submit]").click();
      await expect(c.locator("[data-transcribed]")).toBeVisible();
    }
    if (width === 1280) {
      await c.locator("[data-timing]").check();
    }
    if (width === 1280) await submit(bad);
    await expect(c.locator("[data-verdict=error]")).toContainText(bad);
    await expect(c).toContainText(good);
    await c.locator("[data-analysis]>summary").click();
    await expect(c.locator("[data-reference]")).toBeVisible();
    await fit();
    await shot("correction");
    await next.click();
    await expect(c).toHaveAttribute("data-phase", "retry");
    await expect(c).not.toContainText(good);
    if (width === 1280) {
      await c.locator("[data-report]>summary").click();
      await Promise.all([
        p.waitForEvent("download"),
        c.locator("[data-download]").click(),
      ]);
      await expect(type).toBeVisible();
      await c.locator("[data-report]>summary").click();
    }
    await submit(good);
    await expect(c.locator("[data-verdict=match]")).toBeVisible();
    await next.click();
    await expect(c).toHaveAttribute("data-phase", "transfer");
    const current = await c.getAttribute("data-task");
    assert.ok(
      current.startsWith(language + "-order-") &&
        current !== language + "-order-study",
    );
    if (width === 1280) await c.locator("[data-timing]").uncheck();
    await c.locator("[data-hint]").click();
    await p.reload({ waitUntil: "networkidle" });
    await expect(c.locator("[data-assisted]")).toBeVisible();
    await submit("Unclassified private answer <script>test</script>.");
    await expect(c.locator("[data-verdict=unrated]")).toBeVisible();
    await next.click();
    if (width === 1280) {
      await c.locator("[data-timing]").check();
      await c.locator("[data-clock-start]").click();
      await submit("Unknown typed sentence.");
      await next.click();
      await c.locator("[data-clock-start]").click();
      await c.locator("[data-voice-start]").click();
      await p.waitForTimeout(920);
      await c.locator("[data-voice-stop]").click();
      await c.locator("[data-voice-submit]").click();
      await expect(c.locator("[data-verdict=unrated]")).toBeVisible();
    }
    await c.locator("[data-report]>summary").click();
    await fit();
    await c.locator(".ac-minutes input").fill("12");
    await c.locator(".ac-minutes [type=submit]").click();
    await expect(c.locator(".ac-minutes [role=status]")).not.toBeEmpty();
    await shot("report");
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      c.locator("[data-download]").click(),
    ]);
    const md = await readFile(await download.path(), "utf8");
    assert.ok(md.includes(bad) && md.includes(good));
    assert.ok(
      !md.includes("Unclassified private") && !md.includes("data:audio"),
    );
    const history = await p.evaluate(
      (lang) =>
        JSON.parse(
          localStorage.getItem("automaticity:v2:" + lang + ":daily-coach"),
        ).training,
      language,
    );
    assert.equal(history.minutes[history.attempts[0].day], 12);
    assert.equal(history.attempts[0].outcome, "error");
    if (width === 390) {
      assert.equal(history.attempts[0].assisted, true);
      assert.equal(history.attempts[0].mode, "text");
      assert.ok(history.attempts[0].durationMs > 0);
    }
    assert.equal(history.attempts[1].phase, "retry");
    assert.equal(history.attempts[2].assisted, true);
    if (width === 1280) {
      assert.equal(history.attempts.at(-1).mode, "speech");
      assert.equal(history.attempts.at(-1).outcome, "unrated");
    }
    await p.clock.setFixedTime(new Date(Date.UTC(2026, 11, 23, 12)));
    await p.reload({ waitUntil: "networkidle" });
    await expect(c).toHaveAttribute("data-task", language + "-order-study");
    await expect(c).toHaveAttribute("data-phase", "review");
    await expect(c).not.toContainText(good);
    if (width === 1280) {
      await c.locator("[data-clock-start]").click();
      await type.pressSequentially(good);
      await c.locator("[data-send]").click();
      const last = await p.evaluate(
        (lang) =>
          JSON.parse(
            localStorage.getItem("automaticity:v2:" + lang + ":daily-coach"),
          ).training.attempts.at(-1),
        language,
      );
      assert.equal(last.outcome, "match");
      assert.equal(last.assisted, false);
      assert.ok(Number.isInteger(last.latencyMs));
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(writes, []);
    console.log(
      language,
      width,
      "adaptive coach, feedback, retry, new domain, assistance, privacy, report passed",
    );
  } finally {
    await context.close();
  }
}
try {
  for (const width of [390, 1280])
    await Promise.all(
      ["en", "de"].map((l, i) =>
        run(bases[i] ?? "http://127.0.0.1:" + (i ? 3210 : 3202), l, width),
      ),
    );
} finally {
  await browser.close();
}
