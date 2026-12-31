import { signInAsTestStaff } from "./staff";
import { expect, test } from "@playwright/test";

test("current home and active daily route show one truthful learner state", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(
    page.getByRole("heading", { level: 1, name: "Welcome!" }),
  ).toBeVisible();
  await expect(page.locator(".lh-settings")).toContainText("Practice level A1");
  await expect(
    page.getByText("Saved on this device. Sync is optional."),
  ).toBeVisible();
  await expect(page.locator(".lh-primary")).toHaveAttribute(
    "href",
    /[?&]level=A1(&|$)/,
  );
  await page.goto("/daily");
  await expect(
    page.getByRole("heading", { level: 1, name: "Seven optional activities" }),
  ).toBeVisible();
  await expect(
    page.getByText("Verb be: am/is/are · A1", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByText("0 of 7 activities complete")).toBeVisible();
  await expect(page.locator(".activity")).toHaveCount(7);
  await expect(
    page.getByText("Practice on this device", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/[0-9]+% verified mastery/i)).toHaveCount(0);
});

test("phase-three cards keep their status and CTA inside a narrow desktop layout", async ({
  page,
}) => {
  // The fixed sidebar reduces usable content width long before a browser is
  // mobile-sized. This catches status badges and practice buttons escaping
  // cards 5–7 when the desktop window is narrowed.
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/daily");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

  await expect(page.locator(".cards.three .activity")).toHaveCount(3);
  const escapedControls = await page
    .locator(".cards.three .activity")
    .evaluateAll((cards) =>
      cards.flatMap((card) => {
        const cardBox = card.getBoundingClientRect();
        return [...card.querySelectorAll(".tag, .open")].flatMap((control) => {
          const controlBox = control.getBoundingClientRect();
          return controlBox.left < cardBox.left - 0.5 ||
            controlBox.right > cardBox.right + 0.5 ||
            controlBox.bottom > cardBox.bottom + 0.5
            ? [control.textContent?.trim() ?? "unnamed control"]
            : [];
        });
      }),
    );

  expect(escapedControls).toEqual([]);
});

test("daily navigation headings collapse and reopen only their own group", async ({
  page,
}) => {
  await page.goto("/daily");
  const tools = page.locator("nav details").first();
  const heading = tools.locator("summary");
  const linkedItem = tools.locator('a[href="/daily"]');
  const grammar = page.locator('nav a[href="/grammar"]').first();
  await expect(linkedItem).toBeVisible();
  await heading.click();
  await expect(linkedItem).toBeHidden();
  await expect(grammar).toBeVisible();
  await heading.click();
  await expect(linkedItem).toBeVisible();
  await expect(grammar).toBeVisible();
});

test("Integrated Skills uses the canonical app-shell route", async ({
  page,
}) => {
  await page.goto("/daily");
  await page.locator('nav a[href="/integrated-skills"]').first().click();
  await expect(page).toHaveURL(/\/integrated-skills$/);
});

test("first activity starts the first practice with return context", async ({
  page,
}) => {
  await page.goto("/daily");
  await page.locator(".activity .open").first().click();

  await expect(page).toHaveURL(/\/grammar\?/);
  const destination = new URL(page.url());
  expect(destination.searchParams.get("from")).toBe("daily");
  expect(destination.searchParams.get("activity")).toBe("1");
  expect(destination.searchParams.get("return")).toBe("/daily");
});

test("interactive boxes show hover and focus while language blocks keep direction", async ({
  page,
}) => {
  await page.goto("/daily");
  const menuItem = page.locator('nav a[href="/grammar"]').first();
  const background = () =>
    menuItem.evaluate((element) => getComputedStyle(element).backgroundColor);
  const initial = await background();
  await menuItem.hover();
  await expect.poll(background).not.toBe(initial);
  await menuItem.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(menuItem).toBeFocused();
  expect(
    await menuItem.evaluate(
      (element) => getComputedStyle(element).outlineStyle,
    ),
  ).not.toBe("none");

  const directions = await page.evaluate(() =>
    Object.fromEntries(
      ["en", "de", "fa", "ar"].map((language) => {
        const sample = document.createElement("span");
        sample.lang = language;
        sample.textContent = language;
        document.body.append(sample);
        return [language, getComputedStyle(sample).direction];
      }),
    ),
  );
  expect(directions).toEqual({ en: "ltr", de: "ltr", fa: "rtl", ar: "rtl" });
});

test("local service failure can be retried without reloading the learner page", async ({
  page,
}) => {
  let serviceReady = false;
  await page.route("**/api/health", async (route) => {
    await route.fulfill({
      body: JSON.stringify(
        serviceReady ? { status: "ok" } : { error: "offline" },
      ),
      contentType: "application/json",
      status: serviceReady ? 200 : 503,
    });
  });
  await page.goto("/staff/developer");
  await expect(page).toHaveURL(/\/staff\?returnTo=/);
  await signInAsTestStaff(page, "developer");
  await page.goto("/staff/developer");
  const retry = page.getByRole("button", { name: "Retry local app service" });
  await expect(retry).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(retry).toBeVisible();
  serviceReady = true;
  await retry.click();
  await expect(
    page.getByRole("button", { name: "Local app service ready" }),
  ).toBeVisible();
});

test("microphone failure offers a typing recovery action", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: undefined,
    });
  });
  await page.goto("/studio");
  await page.getByRole("button", { name: "Record", exact: true }).click();

  await expect(
    page.getByRole("button", { name: "Continue by typing" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue by typing" }).click();
  await expect(
    page.getByRole("textbox", { name: "Your transcript" }),
  ).toBeFocused();
});
