// Run the supplementary English mission in a fresh profile with a simulated
// microphone. Usage: node scripts/automaticity-flow-check.mts [base-url]
import { chromium, expect, type Page } from "@playwright/test";

const base = (process.argv[2] ?? "http://127.0.0.1:3202").replace(/\/$/, "");
const browser = await chromium.launch({
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
  ],
});

async function checkMission(page: Page, width: number) {
  // Scope all actions to the disclosure that owns this mission. The page also
  // has an unrelated progress dashboard, and the card heading can change.
  const mission = page.locator("#mission");
  const section = page.locator("details").filter({ has: mission });
  const steps = section.locator("button[aria-pressed]");
  const message = mission.locator('[aria-live="polite"]');
  const progress = mission.getByText(/^\d+% complete$/);
  await page.goto(base + "/progress", { waitUntil: "domcontentloaded" });
  await section.locator(":scope > summary").click();
  await expect(mission).toBeVisible();
  await expect(progress).toHaveText("0% complete");
  await expect(steps).toHaveCount(3);

  // The initial load is the only part that needs a server. Real assessments
  // and speech recognition must not be started by this offline practice run.
  await page.context().setOffline(true);
  await steps.nth(0).click();
  const practice = section.locator("#daily-activity-1");
  const inputs = practice.getByRole("textbox");
  const check = practice.getByRole("button", { name: "Check all three" });
  const models = practice.getByText(/^Model: /);
  const correct = practice.getByText("Correct", { exact: true });
  await expect(inputs).toHaveCount(3);
  for (const input of await inputs.all()) await input.fill("wrong");
  await check.click();
  await expect(models).toHaveCount(3);
  await expect(correct).toHaveCount(0);
  const answers = (await models.allInnerTexts()).map((line) =>
    line.replace(/^Model: /, ""),
  );

  // Pair the value with its own label, so a nearby 100% cannot mask a stale
  // recognition result. Completing one exercise must not finish the mission.
  const label = section.getByText("Recognition practice", { exact: true });
  const recognition = (value: string) =>
    label.locator("..").getByText(value, { exact: true });
  await expect(label).toBeVisible();
  await expect(recognition("0%")).toBeVisible();
  await inputs.nth(0).fill(answers[0]!);
  await check.click();
  await expect(correct).toHaveCount(1);
  await expect(models).toHaveCount(2);
  await expect(recognition("33%")).toBeVisible();
  await expect(progress).toHaveText("0% complete");
  for (const [index, answer] of answers.entries())
    await inputs.nth(index).fill(answer);
  await check.click();
  await expect(correct).toHaveCount(3);
  await expect(models).toHaveCount(0);
  await expect(message).toContainText("Controlled practice complete");
  await expect(recognition("100%")).toBeVisible();
  await expect(progress).toHaveText("33% complete");
  console.log(
    `PASS  ${width}px recognition 0% → 33% → 100% for zero, one and three correct answers`,
  );

  // A saved local draft is useful feedback, but earns no verified credit.
  await steps.nth(1).click();
  const writing = section.locator("#daily-activity-2");
  const journal =
    "I have lived in this city for three years. I have made many friends here. I have never visited the old harbour. My sister has just moved to Berlin.";
  await writing.getByRole("textbox").fill(journal);
  await writing
    .getByRole("button", { name: "Analyse and save writing" })
    .click();
  await expect(writing.getByText("Unassessed", { exact: true })).toBeVisible();
  await expect(message).toContainText("Draft saved");
  await expect(progress).toHaveText("33% complete");

  // Wait for the recorder itself, not a sleep that can race a slow device.
  await steps.nth(2).click();
  const speaking = section.locator("#daily-activity-3");
  const stage = speaking.getByRole("button", { name: /^Stage 1\b/ });
  await stage.click();
  await expect(stage.locator("svg.lucide-check")).toBeVisible();
  // Recording is independent of the optional browser transcription consent.
  const consent = speaking.getByRole("checkbox", {
    name: /Optional browser speech-to-text/,
  });
  await expect(consent).toBeVisible();
  await expect(consent).not.toBeChecked();
  const record = speaking.getByRole("button", { name: "Record", exact: true });
  const stop = speaking.getByRole("button", { name: "Stop", exact: true });
  await record.click();
  await expect(stop).toBeEnabled();
  await expect(speaking.getByText(/^[1-9]\d*s$/)).toBeVisible({
    timeout: 10000,
  });
  await stop.click();
  await expect(message).toContainText("Recording stopped");
  await expect(record).toBeEnabled();

  // A short recording and a typed transcript must not count as mastery.
  const transcript =
    "I have worked here since last year and I have learned a lot.";
  await speaking.getByRole("textbox").fill(transcript);
  await speaking
    .getByRole("button", { name: "Analyse and save speaking" })
    .click();
  await expect(speaking.getByText("Unassessed", { exact: true })).toBeVisible();
  await expect(message).toContainText(
    "Speaking practice saved locally without verified credit",
  );
  await expect(progress).toHaveText("33% complete");
  console.log(
    `PASS  ${width}px offline writing, shadowing, simulated recording and unassessed speaking`,
  );

  // Reset clears the visible feedback while keeping the learner's work.
  await section.getByRole("button", { name: "Start another review" }).click();
  await expect(message).toContainText("Review reset");
  await expect(speaking.getByText("Unassessed", { exact: true })).toHaveCount(
    0,
  );
  await expect(speaking.getByRole("textbox")).toHaveValue(transcript);
  await steps.nth(1).click();
  await expect(writing.getByRole("textbox")).toHaveValue(journal);
  await expect(writing.getByText("Unassessed", { exact: true })).toHaveCount(0);
  await expect(progress).toHaveText("33% complete");

  // Check persistence as well as the fields in the current React tree. An
  // offline save must leave both attempts unverified, even after review reset.
  await expect
    .poll(() =>
      page.evaluate(() =>
        JSON.parse(
          localStorage.getItem("grammar-automaticity:v27") ?? "{}",
        ).attempts?.slice(-2),
      ),
    )
    .toMatchObject([
      { mode: "writing", inputText: journal, verified: false, passed: false },
      {
        mode: "speaking",
        inputText: transcript,
        verified: false,
        passed: false,
      },
    ]);
  console.log(
    `PASS  ${width}px reset keeps both drafts and only the completed step`,
  );
}

// Fresh contexts make the first-attempt assertions independent of test order.
// Always close the fake microphone and browser, including on an assertion failure.
try {
  // Exercise the tablet layout in between the phone and desktop breakpoints.
  for (const width of [390, 768, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      permissions: ["microphone"],
      serviceWorkers: "block",
    });
    try {
      const errors: string[] = [];
      const page = await context.newPage();
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("request", (request) => {
        if (new URL(request.url()).pathname === "/api/assessment")
          errors.push("Unexpected online assessment request");
      });
      await checkMission(page, width);
      expect(errors, `${width}px browser and offline checks`).toEqual([]);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
console.log("All automaticity checks passed");
