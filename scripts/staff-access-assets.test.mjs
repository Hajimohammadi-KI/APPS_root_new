import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

test("owner setup, updates and the private manager describe only the configured site", () => {
  const source = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const setup = source("../shared/language-home/staff-owner-setup.tsx");
  const form = source("../shared/language-home/staff-accounts.tsx");
  const manager = source("./manage-language-staff.ts");
  for (const text of [setup, form, manager]) {
    expect(/both apps|either app|beide Apps/iu.test(text)).toBe(false);
  }
  for (const text of [setup, form]) {
    expect(text.includes("this app")).toBe(true);
    expect(text.includes("diese App")).toBe(true);
  }
});

for (const app of [
  "English/English-Automaticity",
  "Deutsch/Deutsch-Automaticity",
]) {
  const teacherPage = app.startsWith("English/")
    ? "app/teacher/page.tsx"
    : "src/app/lehrkraft/page.tsx";
  const studio = readFileSync(
    new URL(`../Apps/${app}/apps/web/${teacherPage}`, import.meta.url),
    "utf8",
  );
  test(`${app}: teacher response review stays inside the authenticated workspace`, () => {
    expect(studio.includes('href="/staff/practice?review=1"')).toBe(true);
    expect(studio.includes('href="/practice?review=1"')).toBe(false);
  });
  test(`${app}: the teacher studio mounts its correction queue`, () => {
    expect(/<AutomaticityEvidenceSummary\s*\/>/.test(studio)).toBe(true);
  });
  const source = readFileSync(
    new URL(`../Apps/${app}/apps/web/public/sw.js`, import.meta.url),
    "utf8",
  );
  function setup() {
    const listeners = new Map();
    runInNewContext(source, {
      URL,
      self: {
        location: { origin: "https://app.test" },
        skipWaiting() {},
        addEventListener: (name, callback) => listeners.set(name, callback),
      },
    });
    return { listeners };
  }
  test(`${app}: service worker does not serve private pages or APIs from caches`, () => {
    const { listeners } = setup();
    for (const path of [
      "/staff/settings",
      "/teacher",
      "/lehrkraft",
      "/roadmap.html",
      "/assessment-benchmarks.html",
      "/assessment-readiness.html",
      "/learning-core/content-review.html",
      "/api/staff-session",
      "/api/learner-feedback/review",
    ]) {
      let intercepted = false;
      listeners.get("fetch")({
        request: {
          method: "GET",
          url: `https://app.test${path}`,
          headers: { get: () => null },
        },
        respondWith: () => (intercepted = true),
      });
      expect(intercepted, path).toBe(false);
    }
  });
}
