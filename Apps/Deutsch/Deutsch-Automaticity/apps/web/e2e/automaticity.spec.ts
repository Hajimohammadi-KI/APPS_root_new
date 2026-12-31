import { expect, test, type Page } from "@playwright/test";

const JOURNAL =
  "Ich übe heute, weil ich sicherer sprechen möchte. Ich schreibe Beispiele, weil ich die Regel behalten will. Ich höre zu, weil gute Aussprache wichtig ist. Ich wiederhole den Text, weil mir das Rhythmus gibt. Danach spreche ich frei. Morgen mache ich weiter.";

async function selectWeilMission(page: Page) {
  await page.addInitScript(() => {
    if (localStorage.getItem("GrammarAutomaticityV11_de")) return;
    localStorage.setItem(
      "GrammarAutomaticityV11_de",
      JSON.stringify({
        learningLevel: "A2",
        todayGrammar: {
          date: new Date().toISOString().slice(0, 10),
          level: "A2",
          title: "Nebensatz mit weil",
        },
      }),
    );
  });
}

test("Automatik-Mission speichert den Schreibnachweis dauerhaft", async ({
  page,
}) => {
  await selectWeilMission(page);
  await page.goto("/automatik");

  await expect(
    page.getByRole("heading", { name: "Dein nächster Schritt im Lernweg" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /2\. Automatisieren & schreiben/ })
    .click();
  await page.getByLabel("Nebensatz mit weil-Tagebuch").fill(JOURNAL);
  await page
    .getByRole("button", { name: "Schreiben analysieren und speichern" })
    .click();
  await expect(page.getByText("100%", { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/Tagebuch gespeichert/)).toBeVisible();

  await page.reload({ waitUntil: "networkidle" });
  const writingStep = page.getByRole("button", {
    name: /2\. Automatisieren & schreiben/,
  });
  await writingStep.click();
  await expect(writingStep).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Nebensatz mit weil-Tagebuch")).toHaveValue(
    JOURNAL,
  );
});

test("Automatik-Mission bleibt auf dem Smartphone bedienbar", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    // Browser-only CI intentionally runs without the optional local companion API.
    if (
      message.type() === "error" &&
      !message.text().includes("net::ERR_CONNECTION_REFUSED")
    ) {
      consoleErrors.push(message.text());
    }
  });
  await selectWeilMission(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/automatik");

  await expect(page).toHaveURL(/\/automatik$/);
  await expect(
    page.getByRole("heading", { name: "Dein nächster Schritt im Lernweg" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Übung starten" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /2\. Automatisieren & schreiben/ }),
  ).toBeVisible();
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

test("an interrupted history write keeps the journal and permits one clean retry", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const historyKey = "automaticity:learning-evidence:v1";
  const stateKey = "GrammarAutomaticityV11_de";
  await selectWeilMission(page);
  await page.goto("/automatik");
  await page
    .getByRole("button", { name: /2\. Automatisieren & schreiben/ })
    .click();
  const field = page.getByLabel("Nebensatz mit weil-Tagebuch");
  const save = page.getByRole("button", {
    name: "Schreiben analysieren und speichern",
  });
  const text = JOURNAL;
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
    page.getByText(/Übungsverlauf konnte nicht gespeichert werden/),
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
  await expect(page.getByText(/Tagebuch gespeichert/).first()).toBeVisible();
  await expect.poll(attempts).toBe(previous + 1);
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? "{}").responses.length,
      historyKey,
    ),
  ).toBe(1);
  expect(errors).toEqual([]);
});
