import { expect, test } from "@playwright/test";

test("the recording preference survives leaving settings immediately in either direction", async ({
  page,
}) => {
  const settings = "/einstellungen";
  const key = "GrammarAutomaticityV11_de";
  await page.goto(settings);
  const preference = page.getByRole("checkbox", {
    name: /Eigene Aufnahmen lokal speichern/,
  });
  await expect(preference).not.toBeChecked();
  const choice = () =>
    page.evaluate(
      (name) =>
        JSON.parse(localStorage.getItem(name) || "{}").settings?.saveAudio,
      key,
    );
  const profile = () =>
    page.evaluate(
      () =>
        JSON.parse(
          localStorage.getItem("study-suite:learner-profile:v1") || "{}",
        ).privacy?.storeAudio,
    );
  await expect.poll(profile).toBe(false);
  for (const enabled of [true, false]) {
    await preference.setChecked(enabled);
    await expect.poll(choice).toBe(enabled);
    await page.goto("/studio");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect.poll(profile).toBe(enabled);
    await page.goto(settings);
    await expect(preference).toBeChecked({ checked: enabled });
    expect(await choice()).toBe(enabled);
  }
});

test("turning off recording storage reaches another open tab", async ({
  page,
  context,
}) => {
  const settings = "/einstellungen";
  const label = /Eigene Aufnahmen lokal speichern/;
  await page.goto(settings);
  const preference = page.getByRole("checkbox", { name: label });
  await preference.check();
  const second = await context.newPage();
  await second.goto(settings);
  const other = second.getByRole("checkbox", { name: label });
  await expect(other).toBeChecked();
  await preference.uncheck();
  await expect(other).not.toBeChecked();
  await second.reload();
  await expect(other).not.toBeChecked();
});
