import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
// Keep assertions in sync with the real storage and backup contracts.
import type { LearningEvidenceLedger } from "../../packages/learning-core/src/index";
import type { CompleteBackup } from "../../packages/learning-core/src/automaticity/backup";

// Requests for these synthetic drafts are handled in Playwright. A service
// worker must not be able to bypass the fixture and contact an assessment API.
test.use({ serviceWorkers: "block" });

// Four correct uses can meet the grammar target while two sentences are
// still missing. Keep both drafts so the length boundary is explicit.
const shortJournal =
  "I have worked on my project today. I have written two notes. I have never used this method before. My friend has given me advice.";
const journal =
  shortJournal + " The advice is useful. I feel more confident now.";
// The success fixture isolates evidence persistence from the vocabulary
// coverage of countPerfectUses. The original, broader paragraph is still
// exercised below with both a simulated result and a provider outage.
const delayedTransfer =
  "My teacher has given me a project. We have already made a plan. I have written a short report. My friends have read the first draft. Their comments are useful. I feel ready to share it.";
const projectTransfer =
  "I have joined a new project. My manager has shared the goals. We have planned the first sprint. The team has created a prototype. Today the work feels clearer. This experience helps me communicate.";

// Use the actual setting in a fresh test profile. Only the known, valid
// samples receive a successful simulated check. Never accept arbitrary input.
async function useTestAssessment(page: Page, available: boolean) {
  const submitted: string[] = [];
  await page.route("**/api/assessment", async (route) => {
    const { text } = route.request().postDataJSON() as { text: string };
    submitted.push(text);
    if (
      !available ||
      ![shortJournal, journal, delayedTransfer, projectTransfer].includes(text)
    ) {
      await route.fulfill({ status: 503 });
      return;
    }
    await route.fulfill({
      json: {
        original: text,
        corrected: text,
        changed: false,
        online: true,
        matches: [],
      },
    });
  });
  await page.goto("/settings");
  const consent = page.getByRole("checkbox", {
    name: /Allow online feedback when I request a check/,
  });
  await expect(consent).not.toBeChecked();
  await consent.check();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("grammar-automaticity:v27") ?? "{}")
            .settings?.onlineFeedback,
      ),
    )
    .toBe(true);
  return submitted;
}

// The topic picker contains hidden duplicates. Select the visible lesson and
// check the saved choice before navigating away from Grammar.
async function selectTopic(page: Page, title: string) {
  await page.goto(
    "/grammar?topic=" + encodeURIComponent(title) + "#grammar-topic",
  );
  const topic = page.locator("#grammar-topic");
  await expect(topic.locator("#lessonTitle")).toHaveText(title);
  // Grammar saves synchronously, then assigns location.href. Wait for the
  // selected Daily lesson to load before another navigation can interrupt it
  // in WebKit. A storage write alone is not proof of a successful handoff.
  await Promise.all([
    page.waitForURL(
      (url) =>
        url.pathname === "/daily" &&
        url.searchParams.get("from") === "grammar" &&
        url.searchParams.get("topic") === title,
      { waitUntil: "domcontentloaded" },
    ),
    topic.getByRole("button", { name: "Use today", exact: true }).click(),
  ]);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("grammar-automaticity:v27") ?? "{}")
            .todayGrammar?.title,
      ),
    )
    .toBe(title);
}

// Progress now opens on the dashboard. Use the same disclosure a learner uses,
// including after a reload where a browser may retain the native open state.
async function openMission(page: Page, title: string) {
  await expect(page).toHaveURL(/\/progress\/?$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Practice progress",
      exact: true,
    }),
  ).toBeVisible();
  const mission = page.locator("#mission");
  const section = page.locator("details").filter({ has: mission });
  const summary = section.locator(":scope > summary");
  await expect(summary).toBeVisible();
  if ((await section.getAttribute("open")) === null) await summary.click();
  await expect(
    section.getByRole("heading", { name: /Automaticity Mission$/ }),
  ).toBeVisible();
  await expect(mission.getByText(title, { exact: true })).toBeVisible();
  return section;
}

// Follow the review created by "Use today". Only the disposable browser's
// clock advances. Never rewrite a saved due date or invent a pending review.
async function openDueReview(page: Page) {
  const dueAt = await page.evaluate(() => {
    const state = JSON.parse(
      localStorage.getItem("grammar-automaticity:v27") ?? "{}",
    );
    const reviews: Array<{
      sourceType: string;
      sourceId: string;
      status: string;
      dueAt: number;
    }> = state.reviews;
    return reviews.find(
      (row) =>
        row.sourceType === "grammar_topic" &&
        row.sourceId === "Present perfect" &&
        row.status === "pending",
    )?.dueAt;
  });
  if (!dueAt || !Number.isFinite(dueAt))
    throw new Error("Missing Present perfect review");
  await expect(page.locator("#delayed-transfer")).toHaveCount(0);
  await page.clock.setFixedTime(dueAt + 1000);
  await page.reload();
  const section = await openMission(page, "Present perfect");
  await expect(section.locator("#delayed-transfer")).toBeVisible();
  return section;
}

// Read what the browser actually saved, independently of the visible message.
function readLedger(page: Page): Promise<LearningEvidenceLedger> {
  return page.evaluate(() =>
    JSON.parse(
      localStorage.getItem("automaticity:learning-evidence:v1") ?? "{}",
    ),
  );
}

function lastAttempt(page: Page) {
  return page.evaluate(() => {
    const state = JSON.parse(
      localStorage.getItem("grammar-automaticity:v27") ?? "{}",
    );
    return state.attempts?.at(-1) as
      | { mode: string; inputText: string; verified: boolean; passed: boolean }
      | undefined;
  });
}

test("automaticity mission saves writing evidence and restores it", async ({
  page,
}) => {
  await page.goto("/daily");
  await expect(page).toHaveURL(/\/daily$/);
  const submitted = await useTestAssessment(page, true);
  await selectTopic(page, "Present perfect");
  // Exercise the existing bookmark as well as the canonical mobile route below.
  await page.goto("/?screen=progress");
  const evidence = await openMission(page, "Present perfect");
  const answers = [
    "I have worked on this project since May",
    "She has already written the report",
    "I have never tried shadowing before",
  ];
  // Restrict the three inputs to the exercise, not search or other fields.
  const controlledAnswers = evidence
    .locator("#daily-activity-1")
    .getByRole("textbox");
  await expect(controlledAnswers).toHaveCount(3);
  for (const [index, answer] of answers.entries()) {
    await controlledAnswers.nth(index).fill(answer);
  }
  await evidence.getByRole("button", { name: "Check all three" }).click();
  await expect(
    evidence.getByText("Controlled practice complete."),
  ).toBeVisible();
  await evidence.getByRole("button", { name: /2\. Automate & write/ }).click();

  await evidence.getByLabel("Present perfect journal").fill(journal);
  await evidence
    .getByRole("button", { name: "Analyse and save writing" })
    .click();
  await expect(evidence.getByText("Journal saved.")).toBeVisible();

  // A single saved journal entry is not a long-term mastery claim.
  const written = await readLedger(page);
  expect(written.contentUnits.at(-1)?.cefrLevel).toBe("B1");
  expect(written.responses.at(-1)).toMatchObject({
    mode: "writing",
    inputText: journal,
  });
  expect(written.evidence.at(-1)).toMatchObject({
    automaticityClaim: "insufficient-longitudinal-evidence",
    verification: { status: "verified", provider: "online" },
  });
  expect(written.events.map((event) => event.type)).toEqual([
    "learning.response.submitted.v1",
    "learning.evidence.recorded.v1",
  ]);

  await page.reload();
  const restoredEvidence = await openMission(page, "Present perfect");
  await restoredEvidence
    .getByRole("button", { name: /2\. Automate & write/ })
    .click();
  await expect(
    restoredEvidence.getByLabel("Present perfect journal"),
  ).toHaveValue(journal);
  await expect(restoredEvidence.locator("#mission")).toContainText(
    "66% complete",
  );

  const review = await openDueReview(page);
  await review
    .getByLabel("Delayed Present perfect transfer")
    .fill(delayedTransfer);
  await review.getByRole("button", { name: "Save delayed transfer" }).click();
  // A due review alone cannot establish independent recall or a new context.
  // Check that the summary and the exported evidence respect those limits.
  await expect(review.locator("#mission [aria-live]")).toContainText(
    /Review complete\b/,
  );
  await expect(review.locator("#delayed-transfer")).toHaveCount(0);
  const recorded = await readLedger(page);
  expect(recorded.events.map((event) => event.type)).toEqual([
    "learning.response.submitted.v1",
    "learning.evidence.recorded.v1",
    "learning.response.submitted.v1",
    "learning.evidence.recorded.v1",
  ]);
  expect(recorded.evidence.at(-1)).toMatchObject({
    mode: "transfer",
    verification: { status: "verified", provider: "online" },
    gates: {
      targetDemonstrated: true,
      delayedRecall: false,
      novelTransfer: false,
    },
    masteryEligible: false,
    automaticityClaim: "insufficient-longitudinal-evidence",
  });

  // Confirm both responses reached the simulated provider exactly once.
  expect(submitted).toEqual([journal, delayedTransfer]);
  await page.goto("/settings");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export data" }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  expect(downloadPath).not.toBeNull();
  // The full backup now stores the evidence ledger alongside the other
  // localStorage entries. Inspect the downloaded bytes, not in-memory state.
  const backup = JSON.parse(
    await readFile(downloadPath!, "utf8"),
  ) as CompleteBackup;
  expect(backup).toMatchObject({
    kind: "automaticity.complete-backup",
    version: 2,
    language: "en",
  });
  const ledger = new Map(backup.localStorage).get(
    "automaticity:learning-evidence:v1",
  );
  expect(ledger).toBeDefined();
  const exported = JSON.parse(ledger!) as LearningEvidenceLedger;
  expect(exported.contentUnits.at(-1)?.version).toBe("27.3.13-b1-runtime");
  expect(
    exported.responses.map(({ mode, inputText }) => [mode, inputText]),
  ).toEqual([
    ["writing", journal],
    ["transfer", delayedTransfer],
  ]);
  expect(exported).toEqual(recorded);
});

// The lesson used to request four sentences and quietly require six. Check
// the visible instructions and a real four-to-six sentence revision.
test("the present perfect goal explains why a four-sentence journal stays open", async ({
  page,
}) => {
  const submitted = await useTestAssessment(page, true);
  await selectTopic(page, "Present perfect");
  await page.goto("/progress");
  const section = await openMission(page, "Present perfect");
  const step = section.getByRole("button", { name: /2\. Automate & write/ });
  await step.click();
  const writing = section.locator("#daily-activity-2");
  const field = writing.getByLabel("Present perfect journal");
  const save = writing.getByRole("button", {
    name: "Analyse and save writing",
  });
  await field.fill(shortJournal);
  await save.click();
  await expect
    .poll(() => lastAttempt(page))
    .toMatchObject({
      inputText: shortJournal,
      verified: true,
      passed: false,
    });
  await expect(writing).toContainText("Add 2 more sentences to reach 6.");
  await expect(step).toContainText("6 sentences");
  const goal =
    "Write at least 6 connected sentences. Use the present perfect at least 4 times.";
  await expect(writing).toContainText(goal);
  await expect(section.locator("#mission")).toContainText("0% complete");
  await expect(field).toHaveValue(shortJournal);

  // The learner can revise in place, and the reminder clears on success.
  await field.fill(journal);
  await save.click();
  await expect(section.locator("#mission")).toContainText("Journal saved.");
  await expect(writing).not.toContainText("Add 2 more sentences");
  await expect(section.locator("#mission")).toContainText("33% complete");
  expect(submitted).toEqual([shortJournal, journal]);
  const due = await openDueReview(page);
  await expect(due.locator("#delayed-transfer")).toContainText(goal);
});

// Regression for the original transfer paragraph. The local pattern counter
// can miss valid constructions. A missed threshold is not a grammar error.
test("a valid transfer paragraph never triggers an unsupported repair instruction", async ({
  page,
}) => {
  const submitted = await useTestAssessment(page, true);
  await selectTopic(page, "Present perfect");
  await page.goto("/progress");
  await openMission(page, "Present perfect");
  const section = await openDueReview(page);
  await section
    .getByLabel("Delayed Present perfect transfer")
    .fill(projectTransfer);
  await section.getByRole("button", { name: "Save delayed transfer" }).click();
  const status = section.locator("#mission [aria-live]");
  // Do not mistake a failed service call for a pattern-counter limitation.
  // If vocabulary coverage improves, the displayed result must still agree
  // with the stored decision and the actual availability of the retry.
  await expect
    .poll(() => lastAttempt(page))
    .toMatchObject({
      inputText: projectTransfer,
      mode: "transfer",
      verified: true,
    });
  expect(submitted).toEqual([projectTransfer]);
  const attempt = await lastAttempt(page);
  await expect(status).not.toContainText(
    /needs repair|separate evidence events/i,
  );
  await expect(status).toContainText(
    attempt?.passed ? /review complete/i : /review stays open/i,
  );
  await expect(section.locator("#delayed-transfer")).toHaveCount(
    attempt?.passed ? 0 : 1,
  );
});

// A failed check must still keep the learner's text. A saved draft is not
// evidence of success even when the response happens to be well formed.
test("unavailable assessment keeps the draft without credit", async ({
  page,
}) => {
  const submitted = await useTestAssessment(page, false);
  await selectTopic(page, "Present perfect");
  await page.goto("/progress");
  const section = await openMission(page, "Present perfect");
  await section.getByRole("button", { name: /2\. Automate & write/ }).click();
  await section.getByLabel("Present perfect journal").fill(journal);
  await section
    .getByRole("button", { name: "Analyse and save writing" })
    .click();
  await expect(section.getByText("Unassessed", { exact: true })).toBeVisible();
  await expect(section.locator("#mission")).toContainText(
    "does not count as verified progress",
  );
  expect(submitted).toEqual([journal]);
  await page.reload();
  const restored = await openMission(page, "Present perfect");
  await restored.getByRole("button", { name: /2\. Automate & write/ }).click();
  await expect(restored.getByLabel("Present perfect journal")).toHaveValue(
    journal,
  );
  await expect(restored.locator("#mission")).toContainText("0% complete");
  const attempt = await lastAttempt(page);
  expect(attempt).toMatchObject({
    mode: "writing",
    inputText: journal,
    verified: false,
    passed: false,
  });

  // A 503 during recall must not consume the scheduled review or drop the text.
  const due = await openDueReview(page);
  await due
    .getByLabel("Delayed Present perfect transfer")
    .fill(projectTransfer);
  await due.getByRole("button", { name: "Save delayed transfer" }).click();
  await expect(due.locator("#mission")).toContainText("review remains due");
  await expect(
    due.locator("#delayed-transfer").getByText("Unassessed", { exact: true }),
  ).toBeVisible();
  expect(submitted).toEqual([journal, projectTransfer]);
  await page.reload();
  const after = await openMission(page, "Present perfect");
  await expect(after.locator("#delayed-transfer")).toBeVisible();
  const transfer = await lastAttempt(page);
  expect(transfer).toMatchObject({
    mode: "transfer",
    inputText: projectTransfer,
    verified: false,
    passed: false,
  });
});

// A narrow browser can have no page overflow even when two labels overlap
// or the assessment status wraps in the middle of a word. Inspect the text.
test("offline feedback fits a narrow phone and keeps the selected writing goal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const submitted = await useTestAssessment(page, false);
  await selectTopic(page, "Present perfect");
  await page.goto("/progress");
  const section = await openMission(page, "Present perfect");
  await section.getByRole("button", { name: /2\. Automate & write/ }).click();
  const writing = section.locator("#daily-activity-2");
  const draft = "I have worked here.";
  await writing.getByLabel("Present perfect journal").fill(draft);
  await writing
    .getByRole("button", { name: "Analyse and save writing" })
    .click();
  const status = writing.getByText("Unassessed", { exact: true });
  await expect(status).toBeVisible();
  expect(submitted).toEqual([draft]);
  // Measure actual line boxes, since bounding the parent alone misses breaks.
  expect(
    await status.evaluate((node) => {
      const text = document.createRange();
      text.selectNodeContents(node);
      return text.getClientRects().length;
    }),
  ).toBe(1);
  await expect(writing.getByText("sentence", { exact: true })).toBeVisible();
  await expect(writing.getByText("target use", { exact: true })).toBeVisible();
  await expect(writing).not.toContainText(
    "Write at least 4 complete sentences",
  );
  await expect(writing).toContainText("6 complete sentences");
  await expect(writing).toContainText("16 words");
  await expect(writing.getByLabel("Present perfect journal")).toHaveValue(
    draft,
  );
  await expect(section.locator("#mission")).toContainText("0% complete");
});

test("automaticity mission remains usable on a phone viewport", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  // Choose the topic through the phone UI once instead of overwriting storage
  // on every document navigation.
  await selectTopic(page, "Present perfect");
  await page.goto("/progress");
  const section = await openMission(page, "Present perfect");
  await expect(
    section.getByRole("button", { name: "Open supplementary activities" }),
  ).toBeVisible();
  await section.getByRole("button", { name: /2\. Automate & write/ }).click();
  const field = section.getByLabel("Present perfect journal");
  await expect(field).toBeVisible();
  // An ordinary six-sentence response should fit without nested scrolling.
  // A much longer draft must remain editable without pushing controls away.
  await field.fill(journal);
  const fits = (el: HTMLElement) => el.scrollHeight <= el.clientHeight + 1;
  await expect.poll(() => field.evaluate(fits)).toBe(true);
  await expect(field).toHaveAccessibleDescription(
    /at least 6 connected sentences/,
  );
  await field.fill((journal + " ").repeat(12));
  expect(await field.evaluate((el) => el.clientHeight)).toBeLessThanOrEqual(
    422,
  );
  await expect(field).toHaveValue((journal + " ").repeat(12));

  // The due-review field has the same sizing and spoken instructions.
  const due = await openDueReview(page);
  const transfer = due.getByLabel("Delayed Present perfect transfer");
  await transfer.fill(projectTransfer);
  await expect.poll(() => transfer.evaluate(fits)).toBe(true);
  await expect(transfer).toHaveAccessibleDescription(
    /present perfect at least 4 times/,
  );
  await expect(
    page.locator(
      "[data-nextjs-dialog], .vite-error-overlay, #webpack-dev-server-client-overlay",
    ),
  ).toHaveCount(0);
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(hasHorizontalOverflow).toBe(false);
  expect(consoleErrors).toEqual([]);
});

// A different, non-default topic catches a silent fallback to the first
// grammar lesson or to the Present perfect fixture used by the other tests.
test("automaticity mission follows the lesson selected in Grammar Lab", async ({
  page,
}) => {
  const title = "Present continuous";
  await selectTopic(page, title);
  await page.goto("/?screen=progress");
  const section = await openMission(page, title);
  await section.getByRole("button", { name: /2\. Automate & write/ }).click();
  await expect(section.getByLabel(`${title} journal`)).toBeVisible();
  // The present-perfect threshold must not leak into unrelated A2 lessons.
  await expect(
    section.getByRole("button", { name: /2\. Automate & write/ }),
  ).toContainText("4 sentences");
  await expect(section.locator("#daily-activity-2")).toContainText(
    "Write at least 4 connected sentences.",
  );
});

test("an interrupted history write keeps the journal and permits one clean retry", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const historyKey = "automaticity:learning-evidence:v1";
  const stateKey = "grammar-automaticity:v27";
  await useTestAssessment(page, true);
  await selectTopic(page, "Present perfect");
  await page.goto("/progress");
  const section = await openMission(page, "Present perfect");
  await section.getByRole("button", { name: /2\. Automate & write/ }).click();
  const field = section.getByLabel("Present perfect journal");
  const save = section.getByRole("button", {
    name: "Analyse and save writing",
  });
  const text = journal;
  await field.fill(text);
  const attempts = () =>
    page.evaluate(
      (key) =>
        JSON.parse(localStorage.getItem(key) ?? "{}").attempts?.length ?? 0,
      stateKey,
    );
  const previous = await attempts();
  await page.evaluate((key) => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (
        name === key &&
        sessionStorage.getItem("test-release-write") !== "yes"
      )
        throw new DOMException("Test quota", "QuotaExceededError");
      return write.call(this, name, value);
    };
  }, historyKey);
  await save.click();
  await expect(
    page.getByText(/Practice history could not be saved/),
  ).toBeVisible();
  expect(await attempts()).toBe(previous);
  await expect(field).toHaveValue(text);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), historyKey),
  ).toBeNull();
  await page.evaluate(() =>
    sessionStorage.setItem("test-release-write", "yes"),
  );
  await save.click();
  await expect(page.getByText(/Journal saved/).first()).toBeVisible();
  await expect.poll(attempts).toBe(previous + 1);
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? "{}").responses.length,
      historyKey,
    ),
  ).toBe(1);
  expect(errors).toEqual([]);
});
