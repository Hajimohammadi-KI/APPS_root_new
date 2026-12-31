import { expect, type Page } from "@playwright/test";

// Only the isolated, loopback-only browser test servers receive these generated
// credentials. Use the same session endpoint and cookie flow as a real sign-in.
export async function signInAsTestStaff(
  page: Page,
  role: "teacher" | "developer",
) {
  const { origin, hostname } = new URL(page.url());
  if (!["127.0.0.1", "localhost", "[::1]"].includes(hostname))
    throw new Error("The staff test fixture requires the local QA server.");
  const password =
    role === "teacher"
      ? process.env.E2E_TEACHER_PASSWORD
      : process.env.E2E_DEVELOPER_PASSWORD;
  if (!password)
    throw new Error(
      "Run the isolated language browser tests with their test staff credentials.",
    );
  const session = await page.request.post(origin + "/api/staff-session", {
    data: { role, password },
    headers: { origin },
    maxRedirects: 0,
  });
  expect(session.status()).toBe(200);
  expect((await session.json()).role).toBe(role);
}
