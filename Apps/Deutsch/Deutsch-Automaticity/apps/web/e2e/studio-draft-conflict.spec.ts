import { expect, test } from "@playwright/test";

test("same-topic Studio drafts survive two tabs and explicit recovery", async ({
  page,
  context,
}) => {
  const second = await context.newPage();
  await Promise.all([page.goto("/studio"), second.goto("/studio")]);
  const input = (p: typeof page) => p.locator("#studio-recording textarea");
  await expect(input(page)).toBeVisible();
  await expect(input(second)).toBeVisible();
  await input(page).fill("Erster eigener Entwurf.");
  await input(second).fill("Zweiter eigener Entwurf.");
  await page.reload();
  await expect(input(page)).toHaveValue("Zweiter eigener Entwurf.");
  const recovery = page.locator("[data-studio-draft-recovery]");
  await expect(recovery).toBeVisible();
  await recovery.locator("summary").click();
  await expect(recovery.locator("textarea").first()).toHaveValue(
    "Erster eigener Entwurf.",
  );
  await recovery
    .getByRole("button", { name: "Entwurf 1 wiederherstellen" })
    .click();
  await expect(input(page)).toHaveValue("Erster eigener Entwurf.");
  await page.reload();
  await expect(input(page)).toHaveValue("Erster eigener Entwurf.");
  await recovery.locator("summary").click();
  await expect(recovery.locator("textarea").first()).toHaveValue(
    "Zweiter eigener Entwurf.",
  );
});
