import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const { chromium, webkit, devices, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(
  bases.length,
  2,
  "Usage: node scripts/verify-review-evidence.mjs enUrl deUrl",
);

// Use the actual TypeScript exporters under Bun and leave browser automation
// to Node. A 100 ms silent WAV avoids microphones and real research records.
const fixtures = JSON.parse(
  execFileSync(
    "bun",
    [
      "-e",
      `
  import { makePronunciationSheet } from "./shared/learning-core/src/review-sheet.ts";
  import { makeStandardReview } from "./shared/learning-core/src/standard-review.ts";
  const header = Buffer.from("UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAAA=", "base64");
  const audioBase64 = Buffer.concat([header, Buffer.alloc(800, 128)]).toString("base64");
  const result = {};
  for (const language of ["en", "de"]) {
    result[language] = {
      speech: await makePronunciationSheet({
        language, audioBase64, audioMime: "audio/wav",
        intendedWords: "QA_PRIVATE target", focus: "QA_PRIVATE question"
      }),
      standard: await makeStandardReview(language)
    };
  }
  console.log(JSON.stringify(result));
`,
    ],
    { cwd: new URL("../", import.meta.url), encoding: "utf8" },
  ),
);

// These in-memory files only exercise the importer. Their ratings must never
// be collected as teacher feedback or evidence about actual speakers.
function packet(language, html, kind) {
  const speech = kind === "speech";
  const ids = [...html.matchAll(/<article data-id="([a-f0-9]{64})">/gu)].map(
    (match) => match[1],
  );
  assert.equal(new Set(ids).size, speech ? 1 : 12);
  const answer = (reviewer) => ({
    name: reviewer + ".json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        language,
        kind,
        reviewer,
        format: "language-review-v1",
        independent: true,
        exposure: speech ? "played" : "opened",
        qualification: "QA_PRIVATE synthetic reviewer",
        rows: ids.map((id) => ({
          id,
          verdict: speech ? "clear" : "revise",
          observation: "QA_PRIVATE observation",
          next: "QA_PRIVATE follow-up",
        })),
      }),
    ),
  });
  return [
    { name: "source.html", mimeType: "text/html", buffer: Buffer.from(html) },
    answer("S01"),
    answer("S02"),
  ];
}

async function download(page, control) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    control.click(),
  ]);
  // Playwright removes the temporary download when its isolated context closes.
  return readFile(await file.path(), "utf8");
}

async function fits(page) {
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    )
    .toBeLessThanOrEqual(1);
}

async function writing(page, language) {
  // Loading from the public link should reveal the packet without requiring
  // a learner response, an account or a previous studio level selection.
  const button = page.locator("[data-standard-download]");
  await expect(button).toBeVisible();
  const html = await download(page, button);
  // A reviewer can open the download without this app's localization settings.
  assert.ok(html.includes('<html lang="' + language + '" dir="ltr">'));
  assert.doesNotMatch(html, /lang="fa"|dir="rtl"|\p{Script=Arabic}/u);
  const main = (text) =>
    text.replaceAll("\r\n", "\n").match(/<main>[\s\S]*<\/main>/u)?.[0];
  assert.ok(
    main(html) && main(html) === main(fixtures[language].standard),
    "Expected all current C1/C2 cases and choices",
  );
  for (const level of ["C1", "C2"])
    assert.equal(html.split(" · " + level + "</h2>").length - 1, 6);
  assert.doesNotMatch(html, / checked|data:audio/iu);
  await page.locator("[data-open-pair]").click();
  const pair = page.locator("[data-review-pair][open]");
  const chooser = pair.locator("input[type=file]");
  const files = packet(language, html, "discourse");
  // Reproduce unavailable local storage on just one synthetic file. Toggling
  // WebKit's offline flag also blocks unrelated in-memory files and downloads.
  await chooser.evaluate((input) => {
    input.addEventListener(
      "change",
      () => {
        Object.defineProperty(input.files[0], "text", {
          value: async () => {
            throw new DOMException("QA_PRIVATE", "NotReadableError");
          },
        });
      },
      { once: true },
    );
  });
  await chooser.setInputFiles(files);
  const alert = pair.locator('[role="alert"]');
  await expect(alert).toContainText(
    language === "en" ? "could not read" : "nicht lesen",
  );
  await expect(alert).not.toContainText(/QA_PRIVATE|\p{Script=Arabic}/u);
  await expect(pair.locator("[data-pair-report]")).toHaveCount(0);
  // A duplicated return is a different problem. It cannot stand in for
  // a second review, even if the two files have different names.
  await chooser.setInputFiles([
    files[0],
    files[1],
    { ...files[1], name: "copy.json" },
  ]);
  await expect(alert).toContainText(
    language === "en"
      ? "different reviewer codes"
      : "unterschiedlichen Kürzeln",
  );
  await expect(pair.locator("[data-pair-report]")).toHaveCount(0);
  // Distinct disagreements must stay unresolved, even if only one
  // reviewer flags a suggestion as misleading. No real judgment is used.
  const dispute = JSON.parse(files[2].buffer.toString("utf8"));
  dispute.rows[0].verdict = "useful";
  dispute.rows[1].verdict = "misleading";
  await chooser.setInputFiles([
    files[0],
    files[1],
    { ...files[2], buffer: Buffer.from(JSON.stringify(dispute)) },
  ]);
  const open = pair.locator("[data-pair-report][data-unresolved='2']");
  await expect(open).toBeVisible();
  await expect(open).toContainText(
    language === "en" ? "reviewers disagree" : "Urteile weichen ab",
  );
  await expect(open).toContainText(
    language === "en"
      ? "Potentially misleading"
      : "Möglicherweise irreführender",
  );
  await expect(open).not.toContainText(/QA_PRIVATE|\p{Script=Arabic}/u);
  await fits(page);
  // The same verified files must be selectable again without a reload.
  await chooser.setInputFiles(files);
  await expect(alert).toHaveCount(0);
  // Agreement on a correction still requires action on every item.
  const report = pair.locator(
    "[data-pair-report][data-action-required='12'][data-standard='true']",
  );
  await expect(report).toBeVisible();
  await expect(report).toHaveAttribute("data-unresolved", "0");
  await expect(open).toHaveCount(0);
  await expect(report.locator("[data-review-level]")).toHaveCount(2);
  await expect(report.locator("[data-case-number]")).toHaveCount(12);
  await expect(report).not.toContainText("QA_PRIVATE");
  await fits(page);
}

async function dates(page) {
  // Move the start date twice so stale placeholder times cannot satisfy the test.
  const schedule = page.locator("[data-review-dates]");
  const input = schedule.locator("input[type=datetime-local]");
  const times = schedule.locator("time");
  const values = () =>
    times.evaluateAll((nodes) =>
      nodes.map((t) => t.dateTime || t.textContent.trim()),
    );
  await input.fill("2025-01-08T10:00");
  await expect(times).toHaveCount(2);
  const before = await values();
  assert.ok(before.every(Boolean) && before[0] !== before[1]);
  await input.fill("2025-01-10T10:00");
  await expect
    .poll(
      async () =>
        (await values()).filter((value, i) => value && value !== before[i])
          .length,
    )
    .toBe(2);
  await fits(page);
}

async function speech(page, language) {
  const intake = page.locator("[data-intake]");
  await intake.locator(":scope > summary").click();
  const add = intake.locator("form[data-add-intake]");
  const status = intake.locator("[data-reviewed]");
  const files = packet(language, fixtures[language].speech, "speech");
  async function submit(originals) {
    await add.locator("[name=speakerId]").fill("P01");
    await add.locator("[name=split]").selectOption("calibration");
    await add.locator("[name=adjudication]").selectOption("correct");
    await add.locator("[name=files]").setInputFiles(originals);
    // Confirm only after the final file and participant selection.
    await add.locator("[name=consent]").check();
    await add.locator("button[type=submit]").click();
  }
  await expect(status).toHaveAttribute("data-reviewed", "0");
  // An incomplete selection cannot change a speaker's log or carry consent
  // forward. Include the local file instructions in the course language.
  await submit(files.slice(0, 2));
  await expect(intake.locator('[role="alert"]')).toContainText(
    language === "en" ? "on this device" : "auf diesem Gerät",
  );
  await expect(status).toHaveAttribute("data-reviewed", "0");
  await expect(add.locator("[name=consent]")).not.toBeChecked();
  await submit(files);
  await expect(status).toHaveAttribute("data-reviewed", "1");
  await expect(add.locator("[name=consent]")).not.toBeChecked();
  const json = await download(page, intake.locator("[data-index-download]"));
  const index = JSON.parse(json);
  assert.equal(index.language, language);
  assert.equal(index.records.length, 1);
  assert.equal(index.records[0].speakerId, "P01");
  assert.doesNotMatch(
    json,
    /QA_PRIVATE|data:audio|UklGRkQD|audioId|observation|qualification|intendedWords/iu,
  );

  // Rename every file to ensure duplicate detection recognizes the actual
  // recording and does not rely on a filename collision.
  await submit(files.map((file) => ({ ...file, name: "again-" + file.name })));
  await expect(intake.locator("[role=alert]")).toBeVisible();
  await expect(add.locator("[name=consent]")).not.toBeChecked();
  await expect(status).toHaveAttribute("data-reviewed", "1");
  await fits(page);
  page.once("dialog", (dialog) => dialog.accept());
  await intake.locator("[data-remove-sample]").click();
  await expect(status).toHaveAttribute("data-reviewed", "0");
  await expect(intake.locator("[data-remove-sample]")).toHaveCount(0);

  // Reopening the index requires the three originals and renewed consent.
  await intake
    .locator("details:has(form[data-restore-intake]) > summary")
    .click();
  const restore = intake.locator("form[data-restore-intake]");
  await restore.locator("[name=index]").setInputFiles({
    name: "index.json",
    mimeType: "application/json",
    buffer: Buffer.from(json),
  });
  await restore.locator("[name=originals]").setInputFiles(files);
  await restore.locator("[name=consent]").check();
  await restore.locator("button[type=submit]").click();
  await expect(status).toHaveAttribute("data-reviewed", "1");
  await expect(intake.locator("[role=alert]")).toHaveCount(0);
  assert.deepEqual(
    JSON.parse(await download(page, intake.locator("[data-index-download]"))),
    index,
  );
  await fits(page);
}

async function exercise(browser, profile, base, language) {
  // Use fresh profiles and permit only read-only same-origin traffic, even
  // when pointed at production. No storage, media, or downloads are retained.
  const context = await browser.newContext({
    ...devices[profile],
    serviceWorkers: "block",
  });
  try {
    const origin = new URL(base).origin;
    await context.route("**/*", (route) => {
      const request = route.request();
      return new URL(request.url()).origin === origin &&
        ["GET", "HEAD"].includes(request.method())
        ? route.continue()
        : route.abort();
    });
    // Seed a fresh learner choice exactly once. Reloading must not mask a reset.
    const key =
      language === "en"
        ? "english-explanation-language"
        : "deutsch-automaticity:explanation-language";
    await context.addInitScript(
      ({ key, origin }) => {
        if (
          top !== self ||
          location.origin !== origin ||
          localStorage.getItem("test-review-start")
        )
          return;
        localStorage.setItem(key, "fa");
        localStorage.setItem("test-review-start", "once");
      },
      { key, origin },
    );
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    for (const [hash, run] of [
      ["review-writing", writing],
      ["review-days", dates],
      ["review-speech", speech],
    ]) {
      // Check each cold deep link independently of the previous disclosure state.
      await page.goto("about:blank");
      await page.goto(new URL("/studio#" + hash, base).href, {
        waitUntil: "domcontentloaded",
        timeout: 50000,
      });
      await expect(page.locator("details#review-evidence[open]")).toBeVisible({
        timeout: 20000,
      });
      await run(page, language);
      // Check changing states as well as the initial server-rendered summary.
      for (const selector of [
        "#review-evidence",
        "[data-review-pair]",
        ".human-speech-review",
      ]) {
        const section = page.locator(selector);
        await expect(section).toHaveAttribute("lang", language);
        await expect(section).toHaveAttribute("dir", "ltr");
        await expect(section).not.toContainText(/\p{Script=Arabic}/u);
      }
      assert.equal(
        await page.evaluate((k) => localStorage.getItem(k), key),
        "fa",
      );
      assert.deepEqual(errors, []);
    }
    console.log(
      language,
      profile,
      "teacher review, dates, duplicate rejection and private restore passed",
    );
  } finally {
    await context.close();
  }
}

// Cover desktop and narrow touch layouts on each rendering engine.
for (const [engine, profiles] of [
  [chromium, ["Desktop Chrome", "Pixel 7"]],
  [webkit, ["Desktop Safari", "iPhone 13"]],
]) {
  const browser = await engine.launch();
  try {
    for (const profile of profiles) {
      for (const [i, base] of bases.entries())
        await exercise(browser, profile, base, i ? "de" : "en");
    }
  } finally {
    await browser.close();
  }
}
