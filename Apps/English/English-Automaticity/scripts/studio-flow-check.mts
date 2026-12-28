// Exercise Conversation Studio with a fake microphone and a local provider
// fixture. Usage: node scripts/studio-flow-check.mts [base-url]
import { chromium, expect, type Page } from "@playwright/test";
// Use the app's record shape to check audio retention in the test profile.
import type { StoredConversationSession } from "../apps/web/app/studio/source/conversation-storage";

const base = (process.argv[2] ?? "http://127.0.0.1:3202").replace(/\/$/, "");
const origin = new URL(base).origin;
const browser = await chromium.launch({
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
  ],
});

// Keep the original and the suggested edit different so swapping them or
// dropping the explanation is detectable without sending a real transcript.
const original =
  "I usually visits my family at the weekend and we cook together.";
const corrected = original.replace("visits", "visit");
const issue = {
  message: "Use the base form after I in the simple present.",
  offset: original.indexOf("visits"),
  length: "visits".length,
  replacements: ["visit"],
  ruleId: "TEST_AGREEMENT",
  category: "Grammar",
};

// A fresh profile defaults to Persian. A second profile starts with English
// already selected. Never write a language preference into the learner's app.
const steps = {
  fa: [
    "بشنو",
    "پاسخ بده",
    "دوباره گوش کن",
    "بررسی کن",
    "اصلاح کن",
    "بهتر کن",
    "ذخیره کن",
  ],
  en: ["Listen", "Answer", "Replay", "Review", "Correct", "Improve", "Save"],
} as const;
type Guide = keyof typeof steps;

async function withStudio(
  width: number,
  guide: Guide,
  path: string,
  run: (page: Page, requests: unknown[]) => Promise<void>,
) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    permissions: ["microphone"],
    serviceWorkers: "block",
    storageState: {
      cookies: [],
      origins:
        guide === "fa"
          ? []
          : [
              {
                origin,
                localStorage: [
                  { name: "english-explanation-language", value: guide },
                ],
              },
            ],
    },
  });
  const errors: string[] = [];
  const requests: unknown[] = [];
  try {
    // Intercept before navigation, including the first click without consent.
    // Only the expected retry can receive the synthetic successful result.
    await context.route("**/*", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (
        url.origin === origin &&
        url.pathname === "/api/conversation/evaluate" &&
        request.method() === "POST"
      ) {
        const payload = request.postDataJSON();
        requests.push(payload);
        if (
          requests.length !== 2 ||
          payload?.text !== original ||
          payload?.language !== "en" ||
          payload?.consent !== true
        ) {
          return route.fulfill({
            status: 503,
            json: { error: "Unavailable in test" },
          });
        }
        return route.fulfill({
          json: {
            original,
            corrected,
            provider: "LanguageTool",
            checkedAt: new Date().toISOString(),
            issues: [issue],
          },
        });
      }
      // Never let an unexpected submission or a remote check escape the test.
      if (url.origin !== origin || request.method() !== "GET") {
        errors.push(`Unexpected ${request.method()} ${url.pathname}`);
        return route.abort();
      }
      return route.continue();
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    await expect(page.locator(".studio-main h1")).toBeVisible({
      timeout: 20000,
    });
    const picker = page.locator(".studio-step-picker");
    await expect(picker).toHaveAttribute("lang", guide);
    await expect(picker).toHaveAttribute("dir", guide === "fa" ? "rtl" : "ltr");
    await run(page, requests);
    expect(errors, `${width}px ${guide} ${path}`).toEqual([]);
  } finally {
    await context.close();
  }
}

async function checkStudio(page: Page, guide: Guide, requests: unknown[]) {
  // Assert the number, localized action and selected button together. An
  // unrelated number elsewhere on the page cannot satisfy this check.
  const picker = page.locator(".studio-step-picker");
  const summary = picker.locator("summary");
  async function checkStep(n: number) {
    const prefix = guide === "fa" ? `گام ${n} از 7` : `Step ${n} / 7`;
    const action = steps[guide][n - 1]!;
    await expect(summary).toBeVisible();
    await expect(summary).toHaveText(`${prefix} · ${action}`);
    await expect(picker.locator("button.active")).toContainText(action);
  }
  await checkStep(2);
  await summary.click();
  await picker.getByRole("button").first().click();
  await checkStep(1);
  await picker.getByRole("button").nth(1).click();
  await checkStep(2);
  await summary.click();

  // Check mode changes before recording and wait for actual recorder state
  // transitions rather than sleeping for an assumed device startup time.
  const timer = page.locator(".record-main strong");
  await expect(timer).toHaveText("0:00 / 2:00");
  await page.locator(".studio-options > summary").click();
  const modes = page.locator(".mode-cards button");
  await modes.nth(1).click();
  await expect(timer).toHaveText("0:00 / 1:00");
  await modes.first().click();
  await expect(timer).toHaveText("0:00 / 2:00");
  const controls = page.locator(".record-controls");
  const state = page.locator(".record-main .ready");
  await controls.getByRole("button", { name: "Record", exact: true }).click();
  await expect(state).toHaveText("Listening");
  await expect(timer).toHaveText(/^0:0[1-9] \/ 2:00$/, { timeout: 10000 });
  await controls.getByRole("button", { name: /Pause/ }).click();
  await expect(state).toHaveText("Paused");
  await controls.getByRole("button", { name: /Resume/ }).click();
  await expect(state).toHaveText("Listening");
  await controls.getByRole("button", { name: /Stop/ }).click();
  await checkStep(3);
  await expect(page.locator(".audio-player")).toBeVisible();
  await expect(page.locator(".replay-panel audio")).toHaveAttribute(
    "src",
    /^blob:/,
  );

  // The consent prompt must appear before the first request. Simulate an
  // outage and ensure neither an unverified save nor loss of text is possible.
  const transcript = page.locator(".transcript textarea");
  const evaluate = controls.locator("button.primary");
  const consent = page.locator(".online-consent");
  const openSave = page.locator("footer button.save-lite");
  const save = page.locator(".save-panel button.primary");
  await transcript.fill(original);
  await evaluate.click();
  await expect(consent).toBeVisible();
  expect(requests).toEqual([]);
  await consent.click();
  await expect(page.locator(".mic-error")).toContainText(
    "LanguageTool is unavailable",
  );
  // Compare the entire request. Permission to check text does not include
  // permission to send a recording or unrelated learner data.
  const expected = {
    text: original,
    language: "en",
    variant: "en-US",
    consent: true,
  };
  expect(requests).toEqual([expected]);
  await openSave.click();
  await checkStep(7);
  await expect(save).toBeDisabled();
  await expect(transcript).toHaveValue(original);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("automaticity:learning-evidence:v1"),
    ),
  ).toBeNull();

  // Retry the same draft. Check both versions and the explanation, then
  // verify that one local save cannot be submitted twice.
  await evaluate.click();
  await checkStep(4);
  await page.locator(".review-panel button.primary").click();
  await checkStep(5);
  await expect(
    page.locator(".correct-panel .correction-grid article p"),
  ).toHaveText([original, corrected]);
  await expect(page.locator(".correction-grid mark")).toHaveText("visits");
  await expect(page.locator(".correct-panel .issue-list")).toContainText(
    issue.message,
  );
  await page.locator(".correct-panel button.primary").click();
  await checkStep(6);
  await expect(
    page.locator(".improve-panel .improve-compare article p"),
  ).toHaveText([original, corrected]);
  await openSave.click();
  await checkStep(7);
  await expect(save).toBeEnabled();
  await save.click();
  await expect(page.locator(".mic-error")).toContainText(
    "Session saved on this device without the recording",
  );
  await expect(save).toBeDisabled();
  expect(requests).toEqual([expected, expected]);

  // Read the stored record as well as the toast. The default profile opted
  // into a text check only, so the session must not contain a recording.
  const sessions = await page.evaluate(
    () =>
      new Promise<unknown[]>((resolve, reject) => {
        const open = indexedDB.open("conversation-studio");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          try {
            const rows = db
              .transaction("sessions", "readonly")
              .objectStore("sessions")
              .getAll();
            rows.onerror = () => reject(rows.error);
            rows.onsuccess = () =>
              resolve(
                rows.result.map(
                  ({
                    transcript,
                    corrected,
                    audio,
                  }: StoredConversationSession) => ({
                    transcript,
                    corrected,
                    noAudio: audio === null,
                  }),
                ),
              );
          } catch (error) {
            reject(error);
          } finally {
            db.close();
          }
        };
      }),
  );
  expect(sessions).toEqual([
    { transcript: original, corrected, noAudio: true },
  ]);

  // Both disclosures remain reachable after the final save.
  await page.locator(".studio-results > summary").click();
  await expect(page.locator(".studio-results .panel.feedback h3")).toHaveText(
    "Recording and transcript feedback",
  );
  await page.locator(".studio-saved-evidence > summary").click();
  await expect(page.locator(".studio-saved-evidence")).toHaveAttribute(
    "open",
    "",
  );
}

try {
  // Run the default RTL guide and the explicit English choice independently.
  for (const width of [390, 1280]) {
    for (const guide of ["fa", "en"] as const) {
      await withStudio(width, guide, "/studio", (page, requests) =>
        checkStudio(page, guide, requests),
      );
      console.log(
        `PASS  ${width}px ${guide} seven steps, fake recording, consent, simulated outage, retry, correction and save`,
      );
    }
  }

  // Entry links should select the right lesson without initiating a check.
  await withStudio(
    1280,
    "fa",
    "/studio?from=daily&activity=2&level=A2",
    async (page, requests) => {
      await expect(page.locator(".daily-context-bar")).toContainText(
        "activity 2",
      );
      await expect(page.locator(".studio-options > summary span")).toHaveText(
        /^A2/,
      );
      expect(requests).toEqual([]);
    },
  );
  await withStudio(
    1280,
    "en",
    "/studio?source=integrated-skills&unit=a1-introductions&level=A1",
    async (page, requests) => {
      const bar = page.locator(".daily-context-bar");
      await expect(bar).toContainText("A1 · Unit 1");
      await expect(bar.locator("button").first()).toContainText(
        "Integrated Skills",
      );
      expect(requests).toEqual([]);
    },
  );
  console.log("PASS  Daily and Integrated Skills links");
} finally {
  await browser.close();
}
console.log("All studio checks passed");
