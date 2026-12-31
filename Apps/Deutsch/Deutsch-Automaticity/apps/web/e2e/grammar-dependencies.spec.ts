import { expect, test } from "@playwright/test";

const route = "/grammatik";
for (const asset of [
  "grammar-catalog.js",
  "writing.js",
  "grammar-drafts.js",
  "text.js",
  "grammar-tutor.js",
]) {
  test("grammar remains usable without " + asset, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/" + asset + "*", (r) => r.abort());
    await page.goto(route + "?topic=Practice%20%3Ctest%3E");
    const notice = page.locator("p[data-grammar-fallback]");
    await expect(notice).toBeVisible();
    await expect(page.locator("#exercisePrompt")).toContainText(
      "Practice <test>",
    );
    await expect(page.locator("#exercisePrompt test")).toHaveCount(0);
    const snapshots = () =>
      page.evaluate(() =>
        Object.entries(localStorage).filter(([key]) =>
          /grammar-progress|daily-session|grammar-open-responses/i.test(key),
        ),
      );
    const before = await snapshots();
    const response = page.locator("#answerInput");
    await response.fill("My private draft");
    await page.locator("#checkBtn").click();
    await expect(page.locator("#feedback")).toBeVisible();
    await expect(page.locator("#feedback")).not.toHaveClass(/\bgood\b/);
    await expect(response).toHaveValue("My private draft");
    await expect(page.locator("#dailyCompleteDialog")).not.toBeVisible();
    expect(await snapshots()).toEqual(before);
    expect(errors).toEqual([]);
  });
}

for (const asset of ["mobile-drawer.js", "page-chrome.js"]) {
  test("grammar opens with missing " + asset, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/" + asset + "*", (r) => r.abort());
    await page.goto(route);
    await expect(page.locator("#answerInput")).toBeVisible();
    await expect(page.locator("p[data-grammar-fallback]")).toHaveCount(0);
    await page.locator("#answerInput").fill("Test");
    await page.locator("#checkBtn").click();
    await expect(page.locator("#feedback")).toBeVisible();
    expect(errors).toEqual([]);
  });
}
