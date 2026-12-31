import { signInAsTestStaff } from "./staff";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

function navigation(page: Page) {
  return page.getByRole("navigation", { name: "Learning navigation" });
}

async function tools(page: Page) {
  const panel = page.locator("details.app-tools").first();
  if (!(await panel.evaluate((el) => (el as HTMLDetailsElement).open)))
    await panel.locator("summary").click();
  return panel;
}

async function studioOptions(page: Page) {
  await page
    .locator("summary")
    .filter({ hasText: "Topic & practice mode" })
    .click();
}

async function expectDailyCardsToContainLongLabels(page: Page) {
  // Stress the production card structure with realistic translated copy; this
  // catches clipped states and actions that ordinary short fixtures miss.
  await page.locator(".activity").evaluateAll((cards) => {
    cards.forEach((card) => {
      const title = card.querySelector(".act-head b");
      const status = card.querySelector(".tag");
      const action = card.querySelector(".open");
      if (title)
        title.textContent =
          "Review, correct and save your complete learning evidence";
      if (status) status.textContent = "Not started — feedback required";
      if (action) action.textContent = "Open complete practice activity";
    });
  });
  const overflow = await page.locator(".activity").evaluateAll((cards) =>
    cards.flatMap((card, index) => {
      const cardBox = card.getBoundingClientRect();
      return Array.from(
        card.querySelectorAll(".act-head b, .tag, .minutes, .open"),
      ).flatMap((element) => {
        const box = element.getBoundingClientRect();
        const node = element as HTMLElement;
        return box.left < cardBox.left - 1 ||
          box.right > cardBox.right + 1 ||
          node.scrollWidth > node.clientWidth + 1 ||
          node.scrollHeight > node.clientHeight + 1
          ? [`card ${index + 1}: ${element.className || element.tagName}`]
          : [];
      });
    }),
  );
  expect(overflow).toEqual([]);
  const pageWidth = await page.locator("body").evaluate((body) => ({
    client: body.clientWidth,
    scroll: body.scrollWidth,
  }));
  expect(pageWidth.scroll).toBeLessThanOrEqual(pageWidth.client);
}

test.beforeEach(async ({ page }) => {
  // Start every test from a clean slate — but only once per test, not once
  // per navigation within a test: the sessionStorage flag stops later
  // in-test page.goto() calls from wiping state the test itself just set up.
  await page.addInitScript(() => {
    if (!window.sessionStorage.getItem("english-e2e-initialized")) {
      window.localStorage.clear();
      window.indexedDB.deleteDatabase("grammar-automaticity-audio");
      window.sessionStorage.setItem("english-e2e-initialized", "true");
    }
  });
  await page.goto("/");
});

test("loads the focused dashboard and complete product navigation", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { level: 1, name: "Welcome!" }),
  ).toBeVisible();
  const nav = navigation(page);
  await expect(nav).toBeVisible();
  for (const href of [
    "/",
    "/practice",
    "/grammar",
    "/studio",
    "/progress",
    "/settings",
    "/support",
    "/privacy",
  ])
    await expect(nav.locator('a[href="' + href + '"]')).toBeVisible();
  await nav.locator("summary").click();
  for (const href of [
    "/daily",
    "/flashcards",
    "/notebook",
    "/integrated-skills",
    "/resources",
    "/errors",
    "/library",
  ])
    await expect(nav.locator('a[href="' + href + '"]')).toBeVisible();
  await expect(
    nav.getByRole("link", { name: /Daily Training|Automaticity Mission/ }),
  ).toHaveCount(0);
  await tools(page);
  await page.getByRole("button", { name: "Open help" }).click();
  const help = page.getByRole("dialog", {
    name: "How to use English Automaticity",
  });
  await expect(help).toBeVisible();
  await expect(
    help.getByText(/progress is automatically saved on this device/i),
  ).toBeVisible();
  await help.getByRole("button", { name: "Close help" }).click();

  await page.screenshot({
    fullPage: true,
    path: "test-results/dashboard-desktop.png",
  });
});

test("progress views separate app signals from teacher verification", async ({
  page,
}) => {
  await page.goto("/?screen=progress");
  await expect(page).toHaveURL(/\/progress$/);
  await expect(
    page.getByText("These are practice results, not proof of mastery."),
  ).toBeVisible();
  await expect(page.getByText(/Teacher-verified mastery:/)).toHaveCount(0);
  await page
    .locator("summary")
    .filter({ hasText: "Additional practice & earlier learning tools" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Supplementary Automaticity Mission" }),
  ).toBeVisible();
  await expect(page.getByText("0% complete", { exact: true })).toBeVisible();
});

test("shows one explained next action and continues the learner's plan", async ({
  page,
}) => {
  await expect(page.locator(".lh-settings")).toContainText("Practice level A1");
  const next = page.locator("a.lh-primary");
  await expect(next).toHaveCount(1);
  await expect(next).toHaveAttribute(
    "href",
    /^\/practice\?task=en\..*&level=A1&from=learning-path/,
  );
  const target = new URL((await next.getAttribute("href"))!, page.url());
  await next.click();
  await expect(page).toHaveURL(target.href);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Use grammar in your own words",
    }),
  ).toBeVisible();
});

test("daily cards contain long labels at all roadmap widths", async ({
  page,
}) => {
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/daily");
    await expect(page.locator(".activity")).toHaveCount(7);
    await expectDailyCardsToContainLongLabels(page);
  }
});

// Opens every in-app destination from its canonical route. The PDF reader is
// covered separately because it is a connected local service on port 4332.
test("opens every current product surface", async ({ page }) => {
  const surfaces = [
    ["/", "Welcome!"],
    ["/daily", "Seven optional activities"],
    ["/studio", "Speaking Studio"],
    ["/grammar", "Verb be: am/is/are"],
    ["/?screen=resources", "Learning resources"],
    ["/?screen=integrated-skills", "Integrated Skills Path"],
    ["/errors", "Error Workshop"],
    ["/?screen=progress", "Practice progress"],
    ["/?screen=library", "Audio Library"],
    ["/flashcards", "Vocabulary & Flashcards"],
    ["/settings", "Settings"],
    ["/staff", "Teacher and developer workspace"],
  ] as const;

  for (const [route, heading] of surfaces) {
    await page.goto(route);
    await expect(
      page.getByRole("heading", { name: heading, level: 1 }),
    ).toBeVisible();
  }
});

test("teacher review queue turns saved evidence into a next action", async ({
  page,
}) => {
  await signInAsTestStaff(page, "teacher");
  // Seed the destination before it hydrates. The outgoing page may still
  // be saving its initial state when the staff session is established.
  await page.addInitScript(() => {
    if (location.pathname !== "/teacher") return;
    const state = JSON.parse(
      localStorage.getItem("grammar-automaticity:v27") || "{}",
    );
    state.learner = { ...(state.learner || {}), displayName: "Elahe" };
    state.errors = [
      {
        id: "error-teacher-test",
        grammarTitle: "Present perfect",
        topic: "Life experience",
        errorClass: "auxiliary",
        originalText: "I have went.",
        correctedText: "I have gone.",
        explanation: "Use the past participle.",
        occurrenceCount: 2,
        repairStatus: "new",
        nextRepairAt: 0,
        lastSeenAt: new Date().toISOString(),
      },
    ];
    state.reviews = [];
    localStorage.setItem("grammar-automaticity:v27", JSON.stringify(state));
  });
  await page.goto("/teacher");

  await expect(
    page.getByRole("heading", { name: "Act on learner evidence" }),
  ).toBeVisible();
  await expect(page.getByText("1 to review", { exact: true })).toBeVisible();
  const queueItem = page.getByRole("listitem");
  await expect(queueItem.getByText("Elahe", { exact: true })).toBeVisible();
  await expect(
    queueItem.getByText("Correction record", { exact: true }),
  ).toBeVisible();
  await expect(queueItem.getByText(/automated signal/i)).toBeVisible();
  await expect(
    queueItem.getByText("I have went. → I have gone.", { exact: true }),
  ).toBeVisible();
  await expect(
    queueItem.getByRole("link", { name: "Open evidence and act" }),
  ).toHaveAttribute("href", "/errors");
});

test("teacher composes a reviewed local assignment with plain instructions", async ({
  page,
}) => {
  await signInAsTestStaff(page, "teacher");
  await page.goto("/teacher");
  await page.getByLabel("CEFR level").first().selectOption("B1");
  await page.getByLabel("Skill").selectOption("speaking");
  await page
    .getByLabel("Topic")
    .selectOption({ label: "Clarify a work deadline" });
  await expect(
    page.getByText("Could we check the original message?", { exact: false }),
  ).toBeVisible();
  await page
    .getByLabel("Plain-language learner instructions")
    .fill(
      "Record four sentences. State the deadline, ask for confirmation, and check your verb forms before saving.",
    );
  const saveAssignment = page.getByRole("button", {
    name: "Save assignment for review",
  });
  await expect(saveAssignment).toBeDisabled();
  await page
    .getByLabel(
      "I reviewed this original app content and the learner instructions.",
    )
    .check();
  await saveAssignment.click();

  await expect(
    page.getByText("Assignment saved locally as Ready for review."),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Assignment · Clarify a work deadline" }),
  ).toBeVisible();
});

test("teacher reviews evidence and prepares one focused repair assignment within ten minutes", async ({
  page,
}) => {
  await signInAsTestStaff(page, "teacher");
  const startedAt = Date.now();
  // Seed the destination before it hydrates. The outgoing page may still
  // be saving its initial state when the staff session is established.
  await page.addInitScript(() => {
    if (location.pathname !== "/teacher") return;
    const state = JSON.parse(
      localStorage.getItem("grammar-automaticity:v27") || "{}",
    );
    state.errors = [
      {
        id: "error-focused-workflow",
        grammarTitle: "Present perfect",
        topic: "Life experience",
        errorClass: "auxiliary",
        originalText: "I have went.",
        correctedText: "I have gone.",
        explanation: "Use the past participle.",
        occurrenceCount: 2,
        repairStatus: "new",
        nextRepairAt: 0,
        lastSeenAt: new Date().toISOString(),
      },
    ];
    localStorage.setItem("grammar-automaticity:v27", JSON.stringify(state));
  });
  await page.goto("/teacher");
  await expect(
    page.getByText("I have went. → I have gone.", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("CEFR level").first().selectOption("B1");
  await page.getByLabel("Skill").selectOption("speaking");
  await page
    .getByLabel("Topic")
    .selectOption({ label: "Clarify a work deadline" });
  await page
    .getByLabel("Plain-language learner instructions")
    .fill(
      "Repair the verb, then record four sentences about one completed experience.",
    );
  await page
    .getByLabel(
      "I reviewed this original app content and the learner instructions.",
    )
    .check();
  await page
    .getByRole("button", { name: "Save assignment for review" })
    .click();
  await expect(
    page.getByText("Assignment saved locally as Ready for review."),
  ).toBeVisible();

  // The automated journey enforces the product's ten-minute ceiling; a real
  // teacher observation remains a separate roadmap evidence requirement.
  expect(Date.now() - startedAt).toBeLessThan(10 * 60 * 1000);
});

// Guards the catalog's actual size (72 speaking topics, 112 authored grammar
// units with 706 tracked exercises, 17 resources), exercises search +
// deep-link + reload, and
// confirms the retired "thesis" screen has no surviving nav link.
test("preserves catalog counts and supports grammar practice", async ({
  page,
}) => {
  await navigation(page).locator('a[href="/studio"]').click();
  await expect(page.getByLabel("Topic").locator("option")).toHaveCount(72);

  await page.goto("/grammar");
  await expect(
    page.getByText("112 CEFR-aligned units · 706 tracked exercises"),
  ).toBeVisible();
  // Search narrows the list down to exactly one matching unit...
  await page.locator("#catalogToggle").click();
  await expect(page.locator("button.topic")).toHaveCount(112);
  await expect(page.locator("button.topic").first()).toContainText("0/8");
  await page.getByLabel("Search topics").fill("Verb be: am/is/are");
  await expect(page.locator(".topic:visible")).toHaveCount(1);
  await page.getByRole("button", { name: /Verb be: am\/is\/are/ }).click();
  // ...and opening it updates the URL to a deep link that identifies the
  // exact topic, so it can be reloaded or shared directly.
  await expect(page).toHaveURL(
    /\/grammar\?topic=Verb(?:\+|%20)be%3A(?:\+|%20)am%2Fis%2Fare&level=A1&exercise=1#grammar-topic$/,
  );
  await expect(page.locator("#grammar-topic")).toBeInViewport();
  // A hard reload from that deep link must land back on the same unit —
  // not just an animated scroll within one page session.
  await page.reload();
  await expect(
    page.getByRole("heading", {
      level: 3,
      name: "Correct the sentence: I am agree.",
    }),
  ).toBeVisible();
  await expect(page.locator("#lessonTitle")).toHaveText("Verb be: am/is/are");

  // Answer the first practice item correctly and confirm real feedback.
  const answer = page.locator("#answerInput");
  await answer.fill("I agree.");
  await page.locator("#checkBtn").click();
  await expect(page.locator("#feedback")).toContainText("Correct stored form");

  await page.goto("/?screen=resources");
  await expect(page.getByText("17 resources", { exact: true })).toBeVisible();

  // The old "thesis" screen was retired — its nav link must be gone, not
  // just hidden or broken.
  await page.goto("/");
  await expect(
    page
      .getByRole("navigation", { name: "Learning navigation" })
      .locator('a[href*="screen=thesis"]'),
  ).toHaveCount(0);
});

// At a phone-sized viewport, the sidebar nav must start hidden and only
// appear via the explicit "Open navigation" toggle — otherwise it would
// eat most of a small screen permanently.
test("is usable through the compact mobile navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const nav = navigation(page);
  await expect(
    page.getByRole("heading", { name: "Welcome!", level: 1 }),
  ).toBeVisible();
  await expect(page.locator(".lh-primary")).toBeVisible();
  await page.screenshot({
    fullPage: true,
    path: "test-results/dashboard-mobile.png",
  });
  await expect(nav).not.toBeVisible();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(nav).toBeVisible();
  const daily = nav.locator('a[href="/daily"]');
  if (!(await daily.isVisible())) await nav.locator("summary").click();
  await page.screenshot({
    animations: "disabled",
    path: "test-results/accordion-mobile.png",
  });
  await daily.click();
  await expect(
    page.getByRole("heading", { name: "Seven optional activities" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/daily$/);
});

test("provides accordion navigation and cross-platform installation", async ({
  page,
  request,
}) => {
  const nav = navigation(page);
  const toggle = nav.locator("summary");
  const daily = nav.locator('a[href="/daily"]');
  await expect(daily).toBeHidden();
  await toggle.focus();
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(daily).toBeVisible();
  await toggle.press("Enter");
  await expect(daily).toBeHidden();
  await expect(nav.locator('a[href="/"]')).toBeVisible();
  await tools(page);

  // The install dialog must not mention infra the learner never sets up
  // themselves (Slack, Vercel) — it should read as consumer software.
  await page
    .getByRole("button", { name: "Open installation guide" })
    .press("Enter");
  const guide = page.getByRole("dialog", {
    name: "Install English Automaticity",
  });
  await expect(guide).toBeVisible();
  await expect(guide.locator('a[href*="slack.com"]')).toHaveCount(0);
  await expect(
    guide.getByRole("heading", { name: "Choose a backup folder (optional)" }),
  ).toBeVisible();
  await expect(
    guide.getByText(/The operating system chooses the install location/),
  ).toBeVisible();
  const devices = guide.getByRole("combobox", {
    name: /^(Choose a device|Device)$/,
  });
  for (const device of [
    "Windows PC or tablet",
    "Android phone or tablet",
    "iPhone",
    "iPad",
    "Mac",
  ]) {
    await devices.selectOption({ label: device });
    await expect(guide.getByRole("listitem").first()).toBeVisible();
  }
  await page.screenshot({
    animations: "disabled",
    path: "test-results/install-guide-desktop.png",
  });
  await guide.getByRole("button", { name: "Close installation guide" }).click();
  await expect(guide).not.toBeVisible();

  // Same dialog, reachable from a differently-labeled trigger at mobile
  // width — confirms both entry points open the same install flow.
  await page.setViewportSize({ width: 390, height: 844 });
  await tools(page);
  await page
    .getByRole("button", { name: "Install English Automaticity" })
    .press("Enter");
  await expect(guide).toBeVisible();
  await page.screenshot({
    animations: "disabled",
    path: "test-results/install-guide-mobile.png",
  });
  await guide.getByRole("button", { name: "Close installation guide" }).click();

  // Below: the actual PWA files a browser/OS needs to offer "install as
  // app" — the dialog above is just UI, this is what makes install real.
  const manifestResponse = await request.get("/manifest.webmanifest");
  expect(manifestResponse.ok()).toBeTruthy();
  const manifest = await manifestResponse.json();
  expect(manifest).toMatchObject({
    display: "standalone",
    id: "/",
    scope: "/",
    start_url: "/",
  });
  expect(manifest.theme_color).toBe("#075f54");
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        src: "/icons/automaticity.svg",
        type: "image/svg+xml",
      }),
      expect.objectContaining({
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      }),
      expect.objectContaining({
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      }),
    ]),
  );
  for (const icon of manifest.icons)
    expect((await request.get(icon.src)).ok()).toBe(true);
  expect(manifest.shortcuts).toHaveLength(4);

  // The service worker's cache-version string changing is how a stale
  // installed copy knows to update — and these specific strings confirm it
  // actually serves the daily-practice route it's meant to.
  const serviceWorkerResponse = await request.get("/sw.js");
  expect(serviceWorkerResponse.ok()).toBeTruthy();
  const serviceWorker = await serviceWorkerResponse.text();
  const marker = await (await request.get("/web-release.json")).json();
  expect(serviceWorker).toContain("english-automaticity-web-" + marker.release);
  expect(serviceWorker).toContain('"/daily"');
  expect(serviceWorker).toContain("SKIP_WAITING");
});

// The real File System Access API needs a user gesture and a native folder
// picker Playwright can't drive directly, so this fakes
// `showDirectoryPicker` with one backed by the Origin Private File System
// (an in-browser virtual filesystem) — real enough to prove export actually
// writes bytes to the chosen folder.
test("writes progress backups to the folder selected during setup", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "showDirectoryPicker", {
      configurable: true,
      value: async () => {
        const storage = navigator.storage as StorageManager & {
          getDirectory: () => Promise<{
            getDirectoryHandle: (
              name: string,
              options: { create: boolean },
            ) => Promise<FileSystemDirectoryHandle>;
          }>;
        };
        const root = await storage.getDirectory();
        return root.getDirectoryHandle("Grammar Backups", { create: true });
      },
    });
  });
  await page.reload();
  await tools(page);
  await page.getByRole("button", { name: "Open installation guide" }).click();
  const guide = page.getByRole("dialog", {
    name: "Install English Automaticity",
  });
  await guide.getByRole("button", { name: "Choose folder" }).click();
  await expect(
    guide.getByText("Grammar Backups", { exact: true }),
  ).toBeVisible();
  await guide.getByRole("button", { name: "Close installation guide" }).click();

  await page.goto("/settings");
  await page.getByRole("button", { name: "Export data" }).click();
  await expect(
    page.getByText('Complete backup saved to "Grammar Backups".', {
      exact: true,
    }),
  ).toBeVisible();

  const backup = await page.evaluate(async () => {
    const storage = navigator.storage as StorageManager & {
      getDirectory: () => Promise<FileSystemDirectoryHandle>;
    };
    const root = await storage.getDirectory();
    const directory = await root.getDirectoryHandle("Grammar Backups");
    const handle = await directory.getFileHandle(
      "grammar-automaticity-v27-backup.json",
    );
    return JSON.parse(await (await handle.getFile()).text()) as {
      kind: string;
      version: number;
      language: string;
      localStorage: [string, string][];
    };
  });
  expect(backup).toMatchObject({
    kind: "automaticity.complete-backup",
    version: 2,
    language: "en",
  });
  const data = new Map(backup.localStorage);
  expect(JSON.parse(data.get("grammar-automaticity:v27") ?? "{}").version).toBe(
    27,
  );
});

test("explains local backups and restores a validated file with keyboard access", async ({
  page,
}) => {
  await page.goto("/settings");
  await expect(
    page.getByText("1. Export a copy", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/does not upload it to a cloud service/i),
  ).toBeVisible();
  await expect(
    page.getByText("3. Import to restore", { exact: true }),
  ).toBeVisible();
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }

  const currentState = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("grammar-automaticity:v27") || "{}"),
  );
  const backup = {
    kind: "automaticity.learning-data-export",
    schemaVersion: "1.0.0",
    exportedAt: "2026-08-30T08:00:00.000Z",
    language: "en",
    learnerState: {
      ...currentState,
      learner: {
        ...(currentState.learner || {}),
        displayName: "Restored learner",
      },
    },
    learningEvidence: {
      schemaVersion: "1.0.0",
      contentUnits: [],
      dailyPlans: [],
      responses: [],
      evidence: [],
      events: [],
    },
  };
  page.on("dialog", (dialog) => dialog.accept());
  const importButton = page.getByRole("button", { name: "Import a backup" });
  await expect(importButton).toBeEnabled();
  await importButton.focus();
  await expect(importButton).toBeFocused();
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    importButton.press("Enter"),
  ]);
  await chooser.setFiles({
    name: "english-automaticity-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  });

  await expect(
    page.getByRole("status").filter({ hasText: "Backup imported" }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const state = JSON.parse(
          localStorage.getItem("grammar-automaticity:v27") || "{}",
        );
        return state.learner?.displayName;
      }),
    )
    .toBe("Restored learner");
});

// Confirms the browser's own Back/Forward buttons work correctly across
// screen changes — a common regression when routing is driven by client-side
// state instead of real history entries.
test("deep-links every screen and preserves browser navigation", async ({
  page,
}) => {
  await page.goto("/grammar");
  await expect(page).toHaveURL(/\/grammar(?:\?|$)/);
  // A hard reload on this URL must land on the same screen, not the home
  // screen — proves the route is real, not just client-side navigation state.
  await page.reload();
  await expect(page.locator("#lessonTitle")).toBeVisible();

  await page.goto("/settings");
  await expect(page).toHaveURL(/\/settings$/);
  await page.goBack();
  await expect(page.locator("#lessonTitle")).toBeVisible();
  await page.goForward();
  await expect(
    page.getByRole("heading", { level: 1, name: "Settings" }),
  ).toBeVisible();
});

// A "thesis" screen and its local-storage keys used to exist and have since
// been retired. This simulates a learner who still has that old data saved
// on their device and confirms visiting the dead route both redirects them
// home instead of erroring, and cleans up the leftover data rather than
// leaving it orphaned forever.
test("retires the private route and removes its old local data", async ({
  page,
}) => {
  // Seed localStorage exactly as an old build would have left it.
  await page.evaluate(() => {
    const current = JSON.parse(
      localStorage.getItem("grammar-automaticity:v27") ?? "{}",
    );
    localStorage.setItem(
      "grammar-automaticity:v27",
      JSON.stringify({
        ...current,
        thesis: { selected: "private-unit", units: { "private-unit": {} } },
      }),
    );
    localStorage.setItem("thesis-b2-sprint-v24", '{"selected":"private-unit"}');
  });

  await page.goto("/?screen=thesis");
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Welcome!" }),
  ).toBeVisible();

  // The cleanup may not be synchronous with the redirect, so poll instead
  // of a single immediate assertion.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const current = JSON.parse(
          localStorage.getItem("grammar-automaticity:v27") ?? "{}",
        );
        return {
          retired: localStorage.getItem("thesis-b2-sprint-v24"),
          hasPrivateState: Object.hasOwn(current, "thesis"),
        };
      }),
    )
    .toEqual({ retired: null, hasPrivateState: false });
});

test("persists optional online grammar feedback and keeps repair available", async ({
  page,
}) => {
  await page.goto("/settings");
  await page.getByLabel(/Allow online feedback when I request a check/).check();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const state = JSON.parse(
          localStorage.getItem("grammar-automaticity:v27") ?? "{}",
        ) as { settings?: { onlineFeedback?: boolean } };
        return state.settings?.onlineFeedback;
      }),
    )
    .toBe(true);

  await page.goto("/errors");
  await expect(
    page.getByRole("heading", { level: 1, name: "Error Workshop" }),
  ).toBeVisible();
});

test("connects to the Nest assessment API", async ({ request }) => {
  const apiUrl = process.env.E2E_API_URL ?? "http://localhost:4201";
  const health = await request.get(`${apiUrl}/api/health`);
  expect(health.ok()).toBeTruthy();
  await expect(health.json()).resolves.toMatchObject({
    service: "grammar-automaticity-api",
    status: "ok",
  });

  const assessment = await request.post(`${apiUrl}/api/assessment`, {
    data: {
      language: "en-US",
      text: "She don't work here.",
    },
  });
  expect(assessment.ok()).toBeTruthy();
  await expect(assessment.json()).resolves.toMatchObject({
    corrected: "She doesn't work here.",
    online: true,
  });
});

test("records a speaking answer and creates a playable local recording", async ({
  page,
}) => {
  await page.addInitScript(() => {
    class TestUtterance {
      lang = "";
      onboundary: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onstart: (() => void) | null = null;
      rate = 1;
      constructor(public text: string) {}
    }
    class TestMediaRecorder {
      mimeType = "audio/webm";
      ondataavailable: ((event: BlobEvent) => void) | null = null;
      onstop: (() => void) | null = null;
      state: RecordingState = "inactive";
      private stopListeners: Array<() => void> = [];

      addEventListener(
        type: string,
        listener: EventListenerOrEventListenerObject,
      ) {
        if (type !== "stop") return;
        this.stopListeners.push(() => {
          if (typeof listener === "function") listener(new Event("stop"));
          else listener.handleEvent(new Event("stop"));
        });
      }

      pause() {
        this.state = "paused";
      }

      resume() {
        this.state = "recording";
      }

      start() {
        this.state = "recording";
      }

      stop() {
        this.state = "inactive";
        this.ondataavailable?.({
          data: new Blob(["recorded English answer"], { type: this.mimeType }),
        } as BlobEvent);
        this.onstop?.();
        this.stopListeners.forEach((listener) => listener());
      }
    }

    Object.defineProperty(window, "MediaRecorder", {
      configurable: true,
      value: TestMediaRecorder,
    });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => ({
          getTracks: () => [{ stop: () => undefined }],
        }),
      },
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: TestUtterance,
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        cancel: () => undefined,
        speak: (utterance: TestUtterance) => utterance.onstart?.(),
      },
    });
  });
  await page.evaluate(() =>
    localStorage.setItem("english-explanation-language", "en"),
  );
  await page.goto("/studio");
  await studioOptions(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Speaking Studio" }),
  ).toBeVisible();
  await expect(page.getByLabel("Topic").locator("option")).toHaveCount(72);
  const chunkBank = page.locator(".spoken-chunk-bank");
  await chunkBank.locator("summary").click();
  await expect(
    chunkBank.getByRole("heading", { name: "Build your answer with chunks" }),
  ).toBeVisible();
  await expect(chunkBank.locator("li")).toHaveCount(4);
  await expect(chunkBank).toContainText("Let me think.");
  await expect(chunkBank.getByText("0/4 used", { exact: true })).toBeVisible();
  await expect(
    navigation(page).getByRole("link", { name: "Home", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Record", exact: true }).click();
  await expect(page.getByLabel("Level")).toBeDisabled();
  await expect(page.getByText("Listening", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Stop/ }).click();
  await expect(page.getByLabel("Level")).toBeEnabled();

  const recording = page.getByLabel("Recorded answer");
  await expect(recording).toBeVisible();
  await recording.dispatchEvent("play");
  await expect(
    page.getByRole("heading", { name: "Listen to your real recording" }),
  ).toBeVisible();

  await page
    .getByLabel("Your transcript")
    .fill("Let me think. For example, I usually practise on the train.");
  await expect(chunkBank.getByText("2/4 used", { exact: true })).toBeVisible();
  await expect(chunkBank.getByText("✓ Used", { exact: true })).toHaveCount(2);

  await page
    .getByLabel("Your transcript")
    .fill("This text belongs only to the first attempt.");
  await page.getByRole("button", { name: "Record again" }).click();
  await page.getByRole("button", { name: /Stop/ }).click();
  // Preserve typed text but never treat it as evidence for another take.
  await expect(page.getByLabel("Your transcript")).toHaveValue(
    "This text belongs only to the first attempt.",
  );
  await expect(
    page.getByRole("button", { name: "Confirm transcript for this recording" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Check transcript grammar" }),
  ).toBeDisabled();
});

test("keeps long Conversation Studio content inside a compact desktop window", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  await page.setViewportSize({ width: 1266, height: 813 });
  await page.evaluate(() =>
    localStorage.setItem("english-explanation-language", "en"),
  );
  await page.goto("/studio");
  await studioOptions(page);
  await page.getByLabel("Category").selectOption({ label: "Law" });

  await expect(page.getByLabel("Topic")).toHaveValue(/.+/);
  await expect(
    page.getByRole("heading", {
      name: "Regulation, proportionality and unintended effects",
    }),
  ).toBeVisible();

  const layout = await page.evaluate(() => {
    const root = document.documentElement;
    const tracked = [
      ".conversation-filter",
      ".conversation-filter-grid",
      ".mode-cards",
      ".workspace",
      ".steps",
      ".coach-card",
      ".evidence",
    ];
    const clipped = tracked.flatMap((selector) =>
      [...document.querySelectorAll<HTMLElement>(selector)]
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          return rect.left < -1 || rect.right > root.clientWidth + 1;
        })
        .map((element) => element.className),
    );
    const overflowingSteps = [
      ...document.querySelectorAll<HTMLElement>(".steps button"),
    ]
      .filter(
        (button) =>
          button.scrollWidth > button.clientWidth + 1 ||
          button.scrollHeight > button.clientHeight + 1,
      )
      .map((button) => button.textContent?.trim());

    return {
      documentOverflow: root.scrollWidth - root.clientWidth,
      clipped,
      overflowingSteps,
      filterColumns: getComputedStyle(
        document.querySelector<HTMLElement>(".conversation-filter-grid")!,
      ).gridTemplateColumns.split(" ").length,
      workspaceColumns: getComputedStyle(
        document.querySelector<HTMLElement>(".workspace")!,
      ).gridTemplateColumns.split(" ").length,
    };
  });

  expect(layout).toEqual({
    documentOverflow: 0,
    clipped: [],
    overflowingSteps: [],
    filterColumns: 4,
    workspaceColumns: 2,
  });
  expect(consoleErrors).toEqual([]);
  await page.screenshot({
    path: "test-results/design-qa-studio-1266x813.png",
    fullPage: false,
  });
});
