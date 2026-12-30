import { expect, test } from "@playwright/test";

const draft =
  "Ich sehe der Mann. Ich gehe heute in die Stadt und lerne Deutsch. Das Wetter ist schön und ich lese am Abend ein Buch.";
test("local transcript guidance is available without consent and after provider outage without grading", async ({
  page,
}) => {
  let onlineRequests = 0;
  await page.route("**/api/conversation/evaluate", async (route) => {
    onlineRequests++;
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "synthetic provider outage" }),
    });
  });
  await page.goto("/studio");
  const input = page.locator("#studio-recording textarea");
  const check = page.locator("#studio-recording .record-controls .primary");
  await input.fill(draft);
  await check.click();
  const advice = page.locator("[data-local-studio-advice]");
  await expect(advice).toBeVisible();
  await expect(advice).toContainText("Ich sehe den Mann.");
  await expect(advice).toContainText("ohne Bewertung");
  expect(onlineRequests).toBe(0);
  await page.locator("#studio-recording .online-consent").click();
  await expect.poll(() => onlineRequests).toBe(1);
  await expect(advice).toBeVisible();
  await expect(input).toHaveValue(draft);
  await expect(advice).toContainText("kein Aussprache- oder Lernnachweis");
  await input.fill("Ich habe einen anderen selbst geschriebenen Text.");
  await expect(advice).toHaveCount(0);
});
