import { expect, test } from "@playwright/test";
import { createServer } from "node:http";

const readerOrigin = process.env.READER_EXTERNAL_BASE_URL ?? "http://127.0.0.1:4332";

function hostPage() {
  return `<!doctype html><html><body>
    <script>window.readerEvents = []; window.addEventListener('message', event => window.readerEvents.push(event.data));</script>
    <iframe id="reader" src="${readerOrigin}/?embed=1" title="Reader"></iframe>
  </body></html>`;
}

async function seedMark(page: import("@playwright/test").Page) {
  await page.addInitScript((origin) => {
    if (location.origin === origin) {
      localStorage.setItem("research-pdf-studio:marks:v2", JSON.stringify({
        sample: [{ id: "private-mark", text: "Private research note", note: "Private annotation", page: 1, tone: "yellow", type: "highlight", createdAt: "2026-01-01T00:00:00.000Z" }],
      }));
    }
  }, readerOrigin);
}

test("an untrusted parent cannot read annotations or control the embedded reader", async ({ page }) => {
  await seedMark(page);
  const server = createServer((_request, response) => {
    response.writeHead(200, { "content-type": "text/html" });
    response.end(hostPage());
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test host did not start");
  try {
    await page.goto(`http://127.0.0.1:${address.port}/`);
    const reader = page.frameLocator("#reader");
    await expect(reader.getByText("PDF öffnen und direkt bearbeiten")).toBeVisible();
    await page.evaluate((origin) => {
      const frame = document.querySelector<HTMLIFrameElement>("#reader")!;
      frame.contentWindow!.postMessage({ type: "research-pdf-studio:set-selection", payload: "Injected by untrusted parent" }, origin);
    }, readerOrigin);
    await page.waitForTimeout(500);
    const events = await page.evaluate(() => (window as unknown as { readerEvents: unknown[] }).readerEvents);
    expect(events).toEqual([]);
    await expect(reader.getByRole("button", { name: "Panel öffnen" })).toBeVisible();
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test("a same-origin parent can still exchange the documented reader events", async ({ page }) => {
  await seedMark(page);
  await page.route(`${readerOrigin}/__test_reader_host`, route => route.fulfill({ contentType: "text/html", body: hostPage() }));
  await page.goto(`${readerOrigin}/__test_reader_host`);
  const reader = page.frameLocator("#reader");
  await expect(reader.getByText("PDF öffnen und direkt bearbeiten")).toBeVisible();
  await page.evaluate((origin) => {
    const frame = document.querySelector<HTMLIFrameElement>("#reader")!;
    frame.contentWindow!.postMessage({ type: "research-pdf-studio:set-selection", payload: "Trusted excerpt" }, origin);
  }, readerOrigin);
  await expect(reader.getByPlaceholder("Markiere Text im PDF …")).toHaveValue("Trusted excerpt");
  await expect.poll(() => page.evaluate(() => (window as unknown as { readerEvents: { type?: string }[] }).readerEvents.some(event => event.type === "research-pdf-studio:marks"))).toBe(true);
});

test("an explicitly configured external parent can exchange reader events", async ({ page }) => {
  const configuredOrigin = process.env.READER_TEST_CONFIGURED_PARENT;
  test.skip(!configuredOrigin, "Run with a reader built for READER_TEST_CONFIGURED_PARENT");
  const host = new URL(configuredOrigin!);
  const server = createServer((_request, response) => {
    response.writeHead(200, { "content-type": "text/html" });
    response.end(hostPage());
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(Number(host.port), host.hostname, resolve);
  });
  try {
    await page.goto(configuredOrigin!);
    const reader = page.frameLocator("#reader");
    await expect(reader.getByText("PDF öffnen und direkt bearbeiten")).toBeVisible();
    await page.evaluate((origin) => {
      document.querySelector<HTMLIFrameElement>("#reader")!.contentWindow!.postMessage(
        { type: "research-pdf-studio:set-selection", payload: "Configured host excerpt" }, origin,
      );
    }, readerOrigin);
    await expect(reader.getByPlaceholder("Markiere Text im PDF …")).toHaveValue("Configured host excerpt");
    await expect.poll(() => page.evaluate(() => (window as unknown as { readerEvents: { type?: string }[] }).readerEvents.some(event => event.type === "research-pdf-studio:marks"))).toBe(true);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test("passes the selected source language in the translation request", async ({ page }) => {
  let payload: Record<string, unknown> | null = null;
  await page.route("**/api/translate", async route => {
    payload = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({ json: { translation: "Guten Morgen" } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Panel öffnen" }).click();
  await page.getByRole("button", { name: "Übersetzung" }).click();
  await page.getByLabel("Ausgangssprache").selectOption({ label: "Englisch" });
  await page.locator(".panel-content textarea").fill("Good morning");
  await page.getByRole("button", { name: "Mit DeepL übersetzen" }).click();
  await expect(page.getByText("Guten Morgen")).toBeVisible();
  expect(payload).toMatchObject({ text: "Good morning", source: "EN", target: "DE" });
});

test("shows a translation failure as an error, not a savable translation", async ({ page }) => {
  await page.route("**/api/translate", route => route.fulfill({ status: 503, json: { message: "Übersetzung momentan nicht verfügbar." } }));
  await page.goto("/");
  await page.getByRole("button", { name: "Panel öffnen" }).click();
  await page.getByRole("button", { name: "Übersetzung" }).click();
  await page.locator(".panel-content textarea").fill("Good morning");
  await page.getByRole("button", { name: "Mit DeepL übersetzen" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Übersetzung momentan nicht verfügbar." })).toBeVisible();
  await expect(page.locator(".panel-content .result-card")).toHaveCount(0);
});

test("keeps a previous successful translation when a later request fails", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/translate", route => {
    calls += 1;
    return calls === 1
      ? route.fulfill({ json: { translation: "Guten Morgen" } })
      : route.fulfill({ status: 503, json: { message: "Übersetzung momentan nicht verfügbar." } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Panel öffnen" }).click();
  await page.getByRole("button", { name: "Übersetzung" }).click();
  await page.getByLabel("Originaltext").fill("Good morning");
  await page.getByRole("button", { name: "Mit DeepL übersetzen" }).click();
  await expect(page.getByText("Guten Morgen")).toBeVisible();
  await page.getByRole("button", { name: "Mit DeepL übersetzen" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Übersetzung momentan nicht verfügbar." })).toBeVisible();
  await expect(page.getByText("Vorherige Übersetzung")).toBeVisible();
  await expect(page.getByText("Guten Morgen")).toBeVisible();
  await expect(page.getByRole("button", { name: "Mit Markierung speichern" })).toBeDisabled();
});

test("shows an AI failure as an error, not a savable answer", async ({ page }) => {
  await page.route("**/api/ai", route => route.fulfill({ status: 503, json: { message: "KI momentan nicht verfügbar." } }));
  await page.goto("/");
  await page.getByRole("button", { name: "Panel öffnen" }).click();
  await page.getByLabel("Ausgewählter Text").fill("Example excerpt");
  await page.getByRole("button", { name: "Erklären" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "KI momentan nicht verfügbar." })).toBeVisible();
  await expect(page.locator(".panel-content .result-card")).toHaveCount(0);
});
