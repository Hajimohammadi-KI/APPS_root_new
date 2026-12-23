import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
const source = (p: string) => readFileSync(p, "utf8");
const home = (name: string) => source("shared/language-home/" + name + ".tsx");
const data = JSON.parse(source("docs/language-apps-roadmap.json"));
const reviews = [
  ...data.items,
  ...data.work.batches.flatMap((b: { items: unknown[] }) => b.items),
].filter((x) => x.review);
test("Each quality goal has acceptance evidence separate from initial estimates in both apps", () => {
  expect(reviews).toHaveLength(10);
  for (const a of reviews) {
    expect(a.review.target).toBe(10);
    expect(a.review.criteria.length).toBeGreaterThan(35);
    expect(a.review.score).toBeLessThan(10);
  }
  for (const app of ["Deutsch/Deutsch", "English/English"]) {
    const html = source(
      "Apps/" + app + "-Automaticity/apps/web/public/improvements.html",
    );
    expect(html.match(/data-goal="10"/g)).toHaveLength(10);
    expect(html).not.toContain("data-score=");
  }
});
test("R04: one main route can resume an unfinished coach without hiding an explicit exercise", () => {
  const h = home("learning-home");
  expect(h).toContain("loadCoach(");
  expect(h).toContain("data-resume-coach");
  expect(h).toMatch(/<details className="lh-more"/);
  expect(h.match(/data-learning-path-primary/g)).toHaveLength(1);
});
test("R10, R14, R36: optional field checks distinguish reports from automatic evidence, never upload identifiers", () => {
  const h = home("device-guide");
  expect(h).toContain("DeviceCheck");
  const d = home("device-check");
  expect(d).toContain("requestBackupDownload");
  expect(d).toContain("not-tested");
  expect(d).not.toMatch(/fetch\(|sendBeacon|\.userAgent|syncCode|\.getItem\(/);
});
test("W04: separate automatic time classification and a visible local measurement", () => {
  const s = home("coach-session");
  expect(s).toContain("data-effort");
  expect(s).toContain("data-analysis");
  expect(s).toContain("performance.now()");
});
test("W32: separate unfinished, skipped and independent paired checks", () => {
  expect(home("personal-check")).toContain("data-personal-incomplete");
});

test("R04: do not infer a live coach draft from a stale key or count hidden questions as production", () => {
  expect(home("learning-home")).toContain("coachDraftSlot(");
  expect(home("coach-session")).toContain("[data-clock-start]");
  expect(home("coach-conversation")).toContain("data-recover-turn");
});

test("The direct Windows installation opens one EXE and older ZIPs remain explained separately", () => {
  expect(data.install.at(-1).steps[0]).toContain("فقط فایل نصب");
  expect(data.install.at(-1).steps[0]).toContain("بسته‌های قدیمی");
});

test("public areas without pending issues have no empty indented markers", () => {
  for (const a of ["Deutsch/Deutsch", "English/English"])
    expect(
      /[ \t]+$/m.test(
        source("Apps/" + a + "-Automaticity/apps/web/public/improvements.html"),
      ),
    ).toBeFalse();
});
