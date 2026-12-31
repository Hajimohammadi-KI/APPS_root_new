import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";

// Run via verify-language-end-to-end.mjs --staff-accounts. Each site has
// a separate temporary, in-memory store. Never read credentials or clear
// an existing store to prepare this test.
const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect: playwrightExpect } = require("@playwright/test");
const expect = playwrightExpect.configure({ timeout: 20000 });
assert.equal(
  process.argv[2],
  "--isolated",
  "Run verify-language-end-to-end.mjs --staff-accounts",
);
const sites = JSON.parse(process.env.E2E_STAFF_SERVERS ?? "[]");
assert.ok(sites.length === 1 || sites.length === 2);
for (const { lang, web, setup } of sites) {
  assert.ok(["en", "de"].includes(lang));
  assert.match(web, /^http:\/\/127\.0\.0\.1:\d+$/);
  assert.ok(typeof setup === "string" && setup.length === 43);
}
const browser = await chromium.launch({ headless: true });
mkdirSync(resolve(import.meta.dirname, "../artifacts/staff-accounts"), {
  recursive: true,
});
const secrets = sites.map((site) => site.setup);
function temporaryPassword() {
  const value = randomBytes(24).toString("base64url");
  secrets.push(value);
  return value;
}
const nonce = randomBytes(8).toString("hex");
async function login(page, base, email, password, role, initial = false) {
  await page.goto(base + "/staff");
  const form = page
    .locator("form")
    .filter({ has: page.locator('input[name="email"]') });
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(password);
  await form.locator('button[type="submit"]').click();
  if (initial) {
    const change = page
      .locator("form")
      .filter({ has: page.locator('input[name="newPassword"]') });
    await expect(change).toBeVisible();
    await expect(
      page.locator("nav a[href='/staff/developer/accounts']"),
    ).toHaveCount(0);
    const personal = temporaryPassword();
    await change.locator('input[name="currentPassword"]').fill(password);
    await change.locator('input[name="newPassword"]').fill(personal);
    await change.locator('input[name="confirmation"]').fill(personal);
    await change.locator('button[type="submit"]').click();
  }
  // The portal link is also visible while the temporary-password form is
  // submitting. Wait for the new session before testing its permissions.
  await expect(page.locator("html")).toHaveAttribute("data-staff-role", role, {
    timeout: 15000,
  });
  await expect(page.locator('nav[aria-label] a[href="/staff"]')).toBeVisible();
}

async function testSite({ lang, web: base, setup }, previous) {
  const ownerEmail = `owner-${lang}-${nonce}@example.invalid`;
  const teacherEmail = `teacher-${lang}-${nonce}@example.invalid`;
  const developerEmail = `developer-${lang}-${nonce}@example.invalid`;
  const ownerPassword = temporaryPassword(),
    nextPassword = temporaryPassword();
  const teacherPassword = temporaryPassword(),
    developerPassword = temporaryPassword();
  const t = (en, de) => (lang === "en" ? en : de);
  const saved = t("Saved for this app", "Für diese App gespeichert");
  const ownerContext = await browser.newContext({
    viewport: { width: 1280, height: 1000 },
  });
  const page = await ownerContext.newPage();
  page.on("response", async (response) => {
    if (
      response.url().endsWith("/api/staff-accounts") &&
      response.request().method() === "POST" &&
      !response.ok()
    ) {
      const value = await response.json().catch(() => ({}));
      console.log(
        "Account mutation error:",
        response.status(),
        typeof value.error === "string" ? value.error : "unknown",
      );
    }
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(base + "/staff");
  await expect(
    page.getByRole("heading", {
      name: t("Create owner account", "Eigentümerkonto erstellen"),
    }),
  ).toBeVisible();
  await expect(
    page.getByText(t("this app only", "nur für diese App"), { exact: false }),
  ).toBeVisible();
  await page.locator('input[name="email"]').fill(ownerEmail);
  await page.locator('input[name="password"]').fill(ownerPassword);
  await page.locator('input[name="confirmation"]').fill(ownerPassword);
  await page.locator('input[name="setupKey"]').fill(setup);
  await page.locator('button[type="submit"]').click();
  await expect(
    page.locator('a[href="/staff/developer/accounts"]'),
  ).toBeVisible();
  const activated = Date.now();
  const setupAgain = await ownerContext.request.post(
    base + "/api/staff-setup",
    {
      headers: { origin: base },
      data: {
        email: ownerEmail,
        password: ownerPassword,
        setupKey: setup,
      },
    },
  );
  assert.equal(setupAgain.status(), 409);

  // Even after both owners have activated, access stays local to the project.
  if (previous) {
    const denied = await ownerContext.request.post(
      base + "/api/staff-session",
      { headers: { origin: base }, data: previous },
    );
    assert.equal(denied.status(), 401);
  }
  for (const [email, password, role] of [
    [teacherEmail, teacherPassword, "teacher"],
    [developerEmail, developerPassword, "developer"],
  ]) {
    await page.goto(base + "/staff/developer/accounts");
    await page.locator('input[name="email"]').fill(email);
    await page.locator("form select").nth(1).selectOption(role);
    await page.locator('input[name="password"]').fill(password);
    await page.locator('input[name="confirmation"]').fill(password);
    await page.locator('input[name="currentPassword"]').fill(ownerPassword);
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('form [role="status"]')).toContainText(saved);
  }
  const teacherContext = await browser.newContext();
  const teacher = await teacherContext.newPage();
  await login(teacher, base, teacherEmail, teacherPassword, "teacher", true);
  await expect(
    teacher.getByRole("heading", {
      name: t("Teacher menu", "Menü für Lehrkräfte"),
    }),
  ).toBeVisible();
  await expect(
    teacher.locator('a[href="/staff/developer/accounts"]'),
  ).toHaveCount(0);
  const teacherDenied = await teacherContext.request.get(
    base + "/api/staff-accounts",
  );
  assert.equal(teacherDenied.status(), 403);
  const developerContext = await browser.newContext();
  const developer = await developerContext.newPage();
  await login(
    developer,
    base,
    developerEmail,
    developerPassword,
    "developer",
    true,
  );
  assert.equal(
    (await developerContext.request.get(base + "/api/staff-accounts")).status(),
    403,
  );
  await expect(
    developer.locator('a[href="/staff/developer/accounts"]'),
  ).toHaveCount(0);

  // نمایش زبان/جهت و نبود شمارنده در همهٔ اندازه‌ها بررسی می‌شود؛ ذخیرهٔ یادگیرنده هرگز دست‌کاری نمی‌شود.

  for (const width of [390, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
    });
    const guest = await context.newPage();
    await guest.goto(base + "/staff");
    await expect(guest.locator("main.staff-workspace")).toHaveAttribute(
      "lang",
      lang,
    );
    await expect(guest.locator("main.staff-workspace")).toHaveAttribute(
      "dir",
      "ltr",
    );
    assert.ok(
      !/[\u0600-\u06ff]/u.test(
        await guest.locator("main.staff-workspace").innerText(),
      ),
    );
    await guest.goto(base + "/practice?notebook=1");
    const card = guest.locator(".practice-notebook");
    await expect(card).toBeVisible();
    assert.ok(!/\d+\s+(?:von|of)\s+\d+/u.test(await card.innerText()));
    const current = card.getByRole("button", {
      name: /Return to this exercise|Zurück zu dieser Übung|بازگشت به همین تمرین/u,
    });
    await expect(current).toBeVisible();
    const answer = guest.locator("#practice-response");
    const draft = t("My unfinished answer", "Meine unfertige Antwort");
    await answer.fill(draft);
    const original = guest.url();
    await current.click();
    await expect(guest.locator(".practice-prompt-heading")).toBeFocused();
    await expect(answer).toHaveValue(draft);
    assert.equal(guest.url(), original);
    assert.ok(
      await guest.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await guest.screenshot({
      path: resolve(
        import.meta.dirname,
        `../artifacts/staff-accounts/${lang}-${width}.png`,
      ),
    });
    await context.close();
  }
  // Owner activation, role setup and first passwords consume most of
  // the ten writes per minute. Respect the same limit as the real portal.
  const remaining = 60_100 - (Date.now() - activated);
  if (remaining > 0) await wait(remaining);

  // A second browser holds the original owner session across password rotation.
  const secondOwnerContext = await browser.newContext();
  const secondOwner = await secondOwnerContext.newPage();
  await login(secondOwner, base, ownerEmail, ownerPassword, "developer");
  await expect(
    secondOwner.locator('a[href="/staff/developer/accounts"]'),
  ).toBeVisible();
  const metadata = await ownerContext.request.get(base + "/api/staff-accounts");
  const data = await metadata.json();
  assert.ok(!JSON.stringify(data).includes("passwordHash"));
  const ownerId = data.accounts.find(
    (account) => account.email === ownerEmail,
  ).id;
  await page.goto(base + "/staff/developer/accounts");
  await page.locator("form select").first().selectOption("update");
  await page.locator("form select").nth(1).selectOption(ownerId);
  await expect(page.locator('input[name="email"]')).toHaveValue(ownerEmail);
  await page.locator('input[name="password"]').fill(nextPassword);
  await page.locator('input[name="confirmation"]').fill(nextPassword);
  await page.locator('input[name="currentPassword"]').fill(ownerPassword);
  await page.locator('button[type="submit"]').click();
  await expect(page.locator('form [role="status"]')).toContainText(saved);
  const staleSession = await secondOwnerContext.request.get(
    base + "/staff/settings",
    { maxRedirects: 0 },
  );
  assert.equal(staleSession.status(), 307);
  const oldLogin = await ownerContext.request.post(
    base + "/api/staff-session",
    {
      headers: { origin: base },
      data: { email: ownerEmail, password: ownerPassword },
    },
  );
  assert.equal(oldLogin.status(), 401);
  await login(secondOwner, base, ownerEmail, nextPassword, "developer");

  assert.deepEqual(errors, []);
  await ownerContext.close();
  await secondOwnerContext.close();
  await teacherContext.close();
  await developerContext.close();
  console.log(
    lang,
    "Owner setup, role restrictions, first password change, revocation, guest views and notebook passed",
  );
  return { email: ownerEmail, password: nextPassword };
}

try {
  let previous;
  for (const site of sites) previous = await testSite(site, previous);
  if (sites.length === 2)
    console.log(
      "The second site required separate setup and rejected the first site's login.",
    );
} catch (error) {
  let safe =
    error instanceof Error ? (error.stack ?? error.message) : String(error);
  for (const secret of secrets) safe = safe.replaceAll(secret, "[redacted]");
  console.error(safe);
  process.exitCode = 1;
} finally {
  await browser.close();
}
