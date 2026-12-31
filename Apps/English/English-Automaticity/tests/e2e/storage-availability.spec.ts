import { expect, test } from "@playwright/test";

test("Home defers startup requests while leaving and resumes on Back", async ({
  page,
}) => {
  // A fast second navigation can start before React mounts. Hold just the
  // scripts so the same order is deterministic even on a fast local server.
  let resume!: () => void;
  const scripts = new Promise<void>((done) => {
    resume = done;
  });
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (
      /\/(?:curriculum-(?:de|en)|scheduler-pilot-(?:de|en)|release-manifest)\.json$/.test(
        path,
      )
    )
      requests.push(path);
  });
  await page.route("**/_next/static/**", async (route) => {
    if (route.request().resourceType() === "script") await scripts;
    await route.continue();
  });
  try {
    await page.goto("/", { waitUntil: "commit" });
    await page.waitForFunction(
      () => document.body && document.querySelector("#install-offer"),
    );
    const allowed = await page.evaluate(() => {
      const leaving = new Event("beforeunload", { cancelable: true });
      const allowed = window.dispatchEvent(leaving);
      window.dispatchEvent(
        new PageTransitionEvent("pagehide", { persisted: true }),
      );
      return allowed;
    });
    expect(allowed).toBe(true);
  } finally {
    resume();
  }
  await page.waitForLoadState("networkidle");
  expect(requests).toEqual([]);
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    ),
  );
  await expect(page.locator(".lh-primary")).toHaveAttribute("href", /task=/);
  expect(requests.filter((path) => path.includes("curriculum-"))).toHaveLength(
    1,
  );
  expect(
    requests.filter((path) => path.includes("scheduler-pilot-")),
  ).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("help defers the catalog and imports earlier work on return", async ({
  page,
}) => {
  const sample = "An earlier answer kept on this device.";
  const key = "english-automaticity:grammar-open-responses:v1";
  const bytes = JSON.stringify([
    { inputText: sample, createdAt: "2026-01-03T08:30:00Z" },
  ]);
  const catalog = "/learning-core/curriculum-en.json";
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      url.pathname === catalog ||
      (url.pathname === "/" && url.searchParams.has("_rsc"))
    )
      requests.push(url.pathname);
  });
  await page.addInitScript(
    ({ key, bytes }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, bytes);
    },
    { key, bytes },
  );
  const imported = () =>
    page.evaluate(
      (sample) =>
        Object.keys(localStorage)
          .filter((k) => k.startsWith("automaticity:v2:en:event:"))
          .map((k) => JSON.parse(localStorage.getItem(k) ?? "null"))
          .filter(
            (row) => row?.type === "attempt" && row.response?.text === sample,
          ).length,
      sample,
    );
  await page.goto("/support?lang=fa#help-skills");
  await expect(page.locator("[data-help-chapter]")).toHaveCount(8);
  await page.waitForLoadState("networkidle");
  await expect
    .poll(() => page.evaluate((k) => localStorage.getItem(k), key))
    .toBe(bytes);
  expect(requests).toEqual([]);
  expect(await imported()).toBe(0);
  await page.locator('main a[href="/"]').first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect.poll(imported, { timeout: 20000 }).toBe(1);
  expect(requests.filter((path) => path === catalog)).toHaveLength(1);
  await page.reload();
  await expect(page.locator(".lh-primary")).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(await imported()).toBe(1);
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(bytes);
  expect(errors).toEqual([]);
});

const daily = "/daily";
const grammar = "/grammar";
const duration = '[data-min="20"]';

for (const mode of ["denied", "full"] as const) {
  test(
    "daily practice stays usable when local storage is " + mode,
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript((type) => {
        if (type === "denied") {
          for (const key of ["localStorage", "sessionStorage"]) {
            Object.defineProperty(window, key, {
              configurable: true,
              get() {
                throw new DOMException("Storage denied", "SecurityError");
              },
            });
          }
        } else {
          Storage.prototype.setItem = () => {
            throw new DOMException("Storage full", "QuotaExceededError");
          };
        }
      }, mode);
      await page.goto(daily, { waitUntil: "domcontentloaded" });
      await expect(page.locator(".activity")).toHaveCount(7);
      await expect(page.locator(".activity").first()).toBeVisible();
      await page
        .locator(duration)
        .first()
        .evaluate((button) => (button as HTMLElement).click());
      await expect(page.locator(duration).first()).toHaveClass(/active/);
      await expect(page.locator("[data-storage-warning]")).toBeVisible();
      await expect(page.locator("[data-daily-reminder]")).toBeAttached();
      await page
        .locator("[data-daily-reminder-save]")
        .evaluate((button) => (button as HTMLElement).click());
      expect(errors).toEqual([]);

      await page.goto(grammar, { waitUntil: "domcontentloaded" });
      await expect(page.locator("#checkBtn")).toBeVisible();
      if (mode === "denied")
        await expect(page.locator("[data-storage-warning]")).toBeVisible();
      await expect(page.locator("#nextBtn")).toBeVisible();
      expect(errors).toEqual([]);
    },
  );
}

test("a malformed duration and level do not break daily practice or overwrite the saved choices", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("english-daily-minutes", "constructor");
    localStorage.setItem("english-cefr-level", "__proto__");
  });
  await page.goto(daily);
  await expect(page.locator('[data-min="15"]').first()).toHaveClass(/active/);
  await expect(page.locator("#cefr-level")).toHaveValue("A1");
  expect(
    await page.evaluate(() => localStorage.getItem("english-daily-minutes")),
  ).toBe("constructor");
  expect(
    await page.evaluate(() => localStorage.getItem("english-cefr-level")),
  ).toBe("__proto__");
});

for (const mode of ["denied", "unreadable", "database"] as const) {
  test(
    "startup protects learner data when storage is " + mode,
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript((type) => {
        if (type === "unreadable") {
          Storage.prototype.getItem = () => {
            throw new DOMException("Storage read blocked", "SecurityError");
          };
          return;
        }
        Object.defineProperty(
          window,
          type === "database" ? "indexedDB" : "localStorage",
          {
            configurable: true,
            get() {
              throw new DOMException("Storage denied", "SecurityError");
            },
          },
        );
      }, mode);
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const recovery = page.locator("main[role=alert]");
      await expect(recovery).toContainText("Allow site data");
      await expect(recovery.getByRole("button")).toBeEnabled();
      if (mode !== "denied") {
        // A pending restore may still own the writable local data.
        await expect(recovery.getByRole("link")).toHaveCount(0);
      } else {
        const practice = recovery.getByRole("link");
        await expect(practice).toHaveAttribute("href", daily);
        await practice.click();
        await expect(page.locator(".activity")).toHaveCount(7);
        await expect(page.locator("[data-storage-warning]")).toBeVisible();
      }
      expect(errors).toEqual([]);
    },
  );
}
