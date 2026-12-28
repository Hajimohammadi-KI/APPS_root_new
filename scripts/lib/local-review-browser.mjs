// Static browser fixtures do not run the Next server. Give only those
// throwaway loopback servers a synthetic teacher, never a real session.
import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
export function serveReviewFixture(req, res) {
  if (req.method !== "GET" || req.url !== "/api/staff-session") return false;
  assert.equal(req.socket.localAddress, "127.0.0.1");
  res.writeHead(200, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify({ role: "teacher", configured: true }));
  return true;
}

// The installed check uses a real login on the two private pilot ports.
// Never follow a redirect with credentials or print a request/response body.
export async function prepareReviewBrowser(page, base, language, installed) {
  const origin = new URL(base);
  assert.equal(origin.origin, base);
  assert.equal(origin.hostname, "127.0.0.1");
  assert.equal(origin.protocol, "http:");
  await page
    .context()
    .route("**/*", (route) =>
      new URL(route.request().url()).origin === base
        ? route.continue()
        : route.abort(),
    );
  // Select the native-language controls only in this test's fresh profile.
  await page.addInitScript((lang) => {
    const key =
      lang === "en"
        ? "english-explanation-language"
        : "deutsch-automaticity:explanation-language";
    if (localStorage.getItem(key) === null) localStorage.setItem(key, lang);
  }, language);
  if (!installed) return;
  assert.equal(origin.port, language === "en" ? "3202" : "3210");
  const noRedirect = { maxRedirects: 0 };
  const guarded = await page.request.get(base + "/staff/practice", noRedirect);
  assert.equal(
    guarded.status(),
    307,
    "An anonymous visitor must not enter the teacher workspace",
  );
  const status = await page.request.get(
    base + "/api/writing-pilot",
    noRedirect,
  );
  assert.equal(
    (await status.json()).available,
    true,
    "Start the private local pilot before checking an installed review",
  );
  const password = (
    await readFile(
      resolve(
        process.env.LOCALAPPDATA,
        "AutomaticityWritingPilot",
        "teacher.local",
      ),
      "utf8",
    )
  ).trim();
  assert(password.length > 0);
  const auth = await page.request.post(base + "/api/staff-session", {
    ...noRedirect,
    headers: { Origin: base },
    data: { role: "teacher", password, returnTo: "/staff/practice" },
  });
  assert(auth.ok(), "The dedicated local teacher could not sign in");
  const session = await page.request.get(
    base + "/api/staff-session",
    noRedirect,
  );
  assert.equal((await session.json()).role, "teacher");
}
