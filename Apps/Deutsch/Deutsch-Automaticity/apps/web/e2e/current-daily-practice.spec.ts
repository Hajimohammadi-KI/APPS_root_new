import { signInAsTestStaff } from "./staff";
import { expect, test } from "@playwright/test";

test("Startseite und aktiver Tagesweg zeigen denselben ehrlichen Lernstand", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(
    page.getByRole("heading", { level: 1, name: "Willkommen!" }),
  ).toBeVisible();
  await expect(page.locator(".lh-settings")).toContainText("Übungsniveau A1");
  await expect(
    page.getByText("Auf diesem Gerät gespeichert. Abgleich ist optional."),
  ).toBeVisible();
  await expect(page.locator(".lh-primary")).toHaveAttribute(
    "href",
    /[?&]level=A1(&|$)/,
  );
  await page.goto("/heute");
  await expect(
    page.getByRole("heading", { level: 1, name: "Sieben zusätzliche Übungen" }),
  ).toBeVisible();
  await expect(
    page.getByText("Personalpronomen und sein · A1", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByText("0 von 7 Aktivitäten erledigt")).toBeVisible();
  await expect(page.locator(".activity")).toHaveCount(7);
  await expect(
    page.getByText("Üben auf diesem Gerät", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/[0-9]+% geprüfte Beherrschung/i)).toHaveCount(0);
});

test("Phase drei hält Status und Öffnen-Aktion im schmalen Desktop-Kartenrahmen", async ({
  page,
}) => {
  // The sidebar narrows the usable desktop space before mobile media queries
  // apply. Catch escaped German status labels and CTA controls in cards 5–7.
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/heute");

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
            ? [control.textContent?.trim() ?? "unbenanntes Steuerelement"]
            : [];
        });
      }),
    );

  expect(escapedControls).toEqual([]);
});

test("Navigationsüberschriften falten nur ihre eigene Linkgruppe", async ({
  page,
}) => {
  await page.goto("/heute");
  const tools = page.locator("nav details").first();
  const heading = tools.locator("summary");
  const linkedItem = tools.locator('a[href="/heute"]');
  const grammar = page.locator('nav a[href="/grammatik"]').first();
  await expect(linkedItem).toBeVisible();
  await heading.click();
  await expect(linkedItem).toBeHidden();
  await expect(grammar).toBeVisible();
  await heading.click();
  await expect(linkedItem).toBeVisible();
  await expect(grammar).toBeVisible();
});

test("Integrierte Fertigkeiten verwendet den kanonischen App-Pfad", async ({
  page,
}) => {
  await page.goto("/heute");
  await page.locator('nav a[href="/fertigkeiten"]').first().click();
  await expect(page).toHaveURL(/\/fertigkeiten$/);
});

test("Gesprächsstudio kehrt ohne Verlaufsschleife zum Tageskontext zurück", async ({
  page,
}) => {
  await page.goto("/heute");
  await page.evaluate(() =>
    window.location.assign(
      "/studio?from=daily&activity=2&return=%2Fheute&level=A1&topic=Vorstellung",
    ),
  );
  await page.waitForURL(/\/studio\?/);
  await expect(
    page.getByText("Heutige Sprechübung · Aktivität 2"),
  ).toBeVisible();

  const historyLength = await page.evaluate(() => window.history.length);
  await page.getByRole("button", { name: "Zum heutigen Training" }).click();

  await expect(page).toHaveURL(/\/heute$/);
  await expect(
    page.getByRole("heading", { name: "Sieben zusätzliche Übungen" }),
  ).toBeVisible();
  expect(await page.evaluate(() => window.history.length)).toBe(historyLength);
});

test("Interaktive Kästen zeigen Hover und Fokus bei korrekter Schreibrichtung", async ({
  page,
}) => {
  await page.goto("/heute");
  const menuItem = page.locator('nav a[href="/grammatik"]').first();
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

test("Lokaler Dienst kann ohne Seitenverlust erneut geprüft werden", async ({
  page,
}) => {
  let serviceReady = false;
  await page.route("**/api/v1/health", async (route) => {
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
  const retry = page.getByRole("button", {
    name: "Lokalen App-Dienst erneut prüfen",
  });
  await expect(retry).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(retry).toBeVisible();
  serviceReady = true;
  await retry.click();
  await expect(
    page.getByRole("button", { name: "Lokaler App-Dienst bereit" }),
  ).toBeVisible();
});

test("Mikrofonfehler bietet Tippen als Wiederherstellung an", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: undefined,
    });
  });
  await page.addInitScript(() =>
    localStorage.setItem(
      "deutsch-automaticity:explanation-language",
      "Deutsch",
    ),
  );
  await page.goto("/studio");
  await page.getByRole("button", { name: "Aufnehmen", exact: true }).click();

  await expect(
    page.getByRole("button", { name: "Durch Tippen fortfahren" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Durch Tippen fortfahren" }).click();
  await expect(
    page.getByRole("textbox", { name: "Dein Transkript" }),
  ).toBeFocused();
});
