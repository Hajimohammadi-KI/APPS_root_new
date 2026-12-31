import { expect, test } from "@playwright/test";

const legacyUrl = process.env.E2E_LEGACY_URL ?? "http://localhost:3301";
const migratedUrl = process.env.E2E_BASE_URL ?? "http://localhost:3201";

test("keeps the legacy archive loadable as the migration source of truth", async ({
  page,
}) => {
  const failedAssets: string[] = [];
  page.on("response", (response) => {
    if (response.status() >= 400) {
      failedAssets.push(`${response.status()} ${response.url()}`);
    }
  });

  await page.goto(`${legacyUrl}/legacy/index.html`);
  await expect(
    page.getByRole("heading", { name: "English Grammar Automaticity" }),
  ).toBeVisible();
  await expect(page.locator(".nav")).toHaveCount(8);
  expect(failedAssets).toEqual([]);
});

test("preserves legacy content while applying the shared accessible theme", async ({
  page,
}) => {
  await page.goto(`${legacyUrl}/legacy/index.html`);
  const legacyTheme = await page.evaluate(() => {
    const styles = getComputedStyle(document.documentElement);
    return {
      background: styles.getPropertyValue("--bg").trim(),
      card: styles.getPropertyValue("--card").trim(),
      foreground: styles.getPropertyValue("--text").trim(),
      muted: styles.getPropertyValue("--muted").trim(),
      border: styles.getPropertyValue("--line").trim(),
      primary: styles.getPropertyValue("--primary").trim(),
    };
  });
  await page.screenshot({
    fullPage: true,
    path: "test-results/parity-legacy-dashboard.png",
  });

  await page.goto(migratedUrl);
  await expect(
    page.getByRole("heading", { name: "Welcome!", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Practice level A1 · Change your level/ }),
  ).toBeVisible();
  await expect(
    page.getByText("One sentence to start", { exact: true }),
  ).toBeVisible();
  // Wait for the curriculum to replace the first-paint welcome with the lesson.
  await expect(
    page.locator("#lh-next-title [data-learning-path-focus]"),
  ).toHaveText("Verb be: am/is/are");
  await expect(page.locator("a.lh-primary")).toHaveAttribute(
    "href",
    /^\/practice\?task=en\./,
  );
  await expect(
    page.getByText("Next 3 tasks", { exact: true }),
  ).not.toBeAttached();

  const migratedTheme = await page.evaluate(() => {
    const styles = getComputedStyle(document.documentElement);
    return {
      background: styles.getPropertyValue("--background").trim(),
      card: styles.getPropertyValue("--card").trim(),
      foreground: styles.getPropertyValue("--foreground").trim(),
      muted: styles.getPropertyValue("--muted-foreground").trim(),
      border: styles.getPropertyValue("--border").trim(),
      primary: styles.getPropertyValue("--primary").trim(),
    };
  });
  expect(legacyTheme).toEqual({
    background: "#f4f7fb",
    border: "#dce4ee",
    card: "#fff",
    foreground: "#182238",
    muted: "#697386",
    primary: "#1760df",
  });
  expect(migratedTheme).toEqual({
    background: "#fff",
    border: "#dce9e8",
    card: "#fff",
    foreground: "#08364a",
    muted: "#526a73",
    primary: "#00686b",
  });
  await page.screenshot({
    fullPage: true,
    path: "test-results/parity-migrated-dashboard.png",
  });
});

test("keeps every legacy surface, catalog, and primary control available", async ({
  page,
}) => {
  await page.goto(`${legacyUrl}/legacy/index.html`);
  await expect(page.locator("html")).toHaveAttribute("data-selftest", "PASS");
  await expect(page.locator(".nav")).toHaveCount(8);
  await expect(page.locator(".controlAction")).toHaveCount(6);
  await expect(page.locator("#dailySteps .dailyExercise")).toHaveCount(7);
  await expect(page.locator("#grammarList .grammarBtn")).toHaveCount(84);
  await expect(page.locator("#resourceGrid .learningCard")).toHaveCount(43);

  await page.addInitScript(() =>
    localStorage.setItem("english-explanation-language", "en"),
  );
  await page.goto(migratedUrl);
  const navigation = page.getByRole("navigation", {
    name: "Learning navigation",
  });
  await expect(navigation.getByRole("link")).toHaveCount(8);
  await navigation.locator("summary").click();
  await expect(navigation.getByRole("link")).toHaveCount(15);
  for (const label of [
    "Conversation",
    "Daily activities",
    "Grammar",
    "Error workshop",
    "Audio library",
    "Learning resources",
  ]) {
    await expect(
      navigation.getByRole("link", { name: label, exact: true }),
    ).toBeVisible();
  }

  await page.goto(`${migratedUrl}/studio`);
  await page
    .locator("summary")
    .filter({ hasText: "Topic & practice mode" })
    .click();
  for (const label of ["Level", "Skill", "Category", "Topic"]) {
    await expect(
      page.getByRole("combobox", { name: label, exact: true }),
    ).toBeVisible();
  }
  await expect(page.getByLabel("Topic").locator("option")).toHaveCount(72);
  await page
    .locator("summary")
    .filter({ hasText: "Session details & feedback" })
    .click();
  for (const name of [
    "Grammar correction",
    "Recording and transcript feedback",
  ]) {
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  }
  await expect(
    page.getByRole("button", { name: "Record", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Pause/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Stop/ })).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Check transcript grammar/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Save practice/ }),
  ).toBeVisible();
  await expect(page.locator(".record-controls button")).toHaveCount(5);
  await page.screenshot({
    fullPage: true,
    path: "test-results/parity-migrated-conversation.png",
  });

  await page.goto(`${migratedUrl}/daily`);
  await expect(page.locator(".activity")).toHaveCount(7);
  for (const title of [
    "Activate & use accurately",
    "Automate aloud",
    "Speak freely & transfer",
    "Review & save evidence",
  ]) {
    await expect(page.getByText(title, { exact: true }).first()).toBeVisible();
  }

  await page.goto(`${migratedUrl}/grammar`);
  await expect(
    page.getByText("112 CEFR-aligned units · 706 tracked exercises"),
  ).toBeVisible();
  await page.locator("#catalogToggle").click();
  await expect(page.locator("#topicSearch")).toBeVisible();
  for (const [selector, label] of [
    ["#checkBtn", "Check answer"],
    ["#hintBtn", "Hint"],
    ["#nextBtn", "Next task"],
    ["[data-action=use-today]", "Use today"],
  ] as const) {
    await expect(page.locator(selector)).toBeVisible();
    await expect(page.locator(selector)).toContainText(label);
  }
  await page.screenshot({
    fullPage: true,
    path: "test-results/parity-migrated-grammar.png",
  });

  await page.goto(`${migratedUrl}/?screen=resources`);
  await expect(page.locator(".resource-card")).toHaveCount(17);

  await page.goto(`${migratedUrl}/?screen=errors`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Error Workshop" }),
  ).toBeVisible();

  await page.goto(`${migratedUrl}/?screen=library`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Audio Library" }),
  ).toBeVisible();

  await page.goto(`${migratedUrl}/settings`);
  for (const label of [
    "Reading style",
    "Text size",
    "Require correct spelling for grammar mastery",
    "Allow online feedback when I request a check",
    "Export data",
    "Choose backup folder",
  ]) {
    await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
  }
});
