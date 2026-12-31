// Exercise every active definition in an isolated browser. Open responses and
// transcripts are synthetic UI fixtures, never human or pronunciation evidence.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const { chromium } = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
)("@playwright/test");
const full = process.argv.includes("--all"),
  errors = [];
const browser = await chromium.launch({ channel: "msedge", headless: true });
const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
try {
  for (const [index, lang] of ["en", "de"].entries()) {
    const base = new URL(
      process.argv[2 + index] ?? "http://127.0.0.1:" + (index ? 3210 : 3202),
    ).origin;
    if (full)
      assert.equal(
        new URL(base).hostname,
        "127.0.0.1",
        "Use a local build for the complete run",
      );
    const path = "/learning-core/curriculum-" + lang + ".json";
    const raw = await readFile(
      resolve(
        root,
        index
          ? "Apps/Deutsch/Deutsch-Automaticity"
          : "Apps/English/English-Automaticity",
        "apps/web/public" + path,
      ),
    );
    const remote = await fetch(base + path);
    assert.ok(remote.ok && raw.equals(Buffer.from(await remote.arrayBuffer())));
    const { units } = JSON.parse(raw);
    const cases = [];
    for (const unit of units) {
      const retired = new Set(unit.retiredTasks?.map((row) => row.taskId));
      const active = unit.tasks.filter((task) => !retired.has(task.id));
      for (const task of active) {
        if (
          !full &&
          (!unit.learningCycle ||
            !(
              (task.stage === "vary" && task.modality === "speaking") ||
              (task.stage === "transfer" &&
                task.modality === "writing" &&
                unit.learningCycle.steps.some(
                  (step) => step.taskId === task.id,
                ))
            ))
        )
          continue;
        cases.push({
          task,
          level: unit.level,
          sample: unit.examples[0] ?? unit.rule,
          hasNext: !["retain", "transfer"].includes(task.stage),
        });
      }
    }
    const total = cases.length;
    const counts = {
      submitted: 0,
      writing: 0,
      speaking: 0,
      teaching: 0,
      closed: 0,
      reviewedRepairs: 0,
      unscored: 0,
      overflow: 0,
      next: 0,
      levels: {},
    };
    let cursor = 0;
    // Each cold start parses the complete curriculum. Leave a core for the
    // web server on small machines and keep all three viewport sizes.
    const workers = full
      ? Math.min(6, Math.max(3, availableParallelism() - 1))
      : 2;
    await Promise.all(
      Array.from({ length: workers }, async (_, worker) => {
        const ctx = await browser.newContext({
          viewport: {
            width: worker % 3 === 0 ? 360 : worker % 3 === 1 ? 1280 : 320,
            height: 844,
          },
          serviceWorkers: "block",
          reducedMotion: "reduce",
        });
        try {
          await ctx.route("**/*", (route) =>
            new URL(route.request().url()).origin === base &&
            ["GET", "HEAD"].includes(route.request().method())
              ? route.continue()
              : route.abort(),
          );
          const page = await ctx.newPage();
          page.setDefaultTimeout(15000);
          page.on("pageerror", (error) =>
            errors.push([page.url(), error.message.slice(0, 100)]),
          );
          await page.addInitScript(() => {
            localStorage.clear();
          });
          while (cursor < total) {
            const { task, level, sample, hasNext } = cases[cursor++];
            try {
              await page.goto(
                base + "/practice?task=" + encodeURIComponent(task.id),
                { waitUntil: "domcontentloaded" },
              );
              const check = await page.evaluate(
                async ({ task, sample, hasNext, lang }) => {
                  const one = (sel) => document.querySelector(sel);
                  const waitFor = async (fn, timeout = 6500) => {
                    if (fn()) return;
                    await new Promise((ok, fail) => {
                      const watcher = new MutationObserver(() => {
                        if (fn()) {
                          watcher.disconnect();
                          clearTimeout(timer);
                          ok();
                        }
                      });
                      const timer = setTimeout(() => {
                        watcher.disconnect();
                        fail(Error("Missing " + String(fn).slice(0, 110)));
                      }, timeout);
                      watcher.observe(document.body, {
                        subtree: true,
                        attributes: true,
                        childList: true,
                      });
                    });
                  };
                  const answer = () => one("#practice-response");
                  const verify = (condition, why) => {
                    if (!condition) throw Error(why);
                  };
                  await waitFor(() => answer() && !answer().disabled, 20000);
                  const prompt = one("#practice-prompt");
                  verify(
                    prompt?.textContent.trim() &&
                      one("#practice-task-brief")?.textContent.trim(),
                    "missing prompt or Persian brief",
                  );
                  const overflow = () =>
                    document.documentElement.scrollWidth > innerWidth + 1;
                  let clipped = overflow();
                  const speak = task.modality === "speaking";
                  if (speak)
                    verify(
                      !/بنویس|نوشتن/u.test(
                        one("#practice-task-instructions").textContent,
                      ),
                      "Persian speech instructions still ask for writing",
                    );
                  const mismatched =
                    speak &&
                    /(?:^|[.?!] | and )(?:write |rewrite |schreibe )| und schreibe (?:den|die|beide) /iu.test(
                      prompt.textContent,
                    );
                  verify(
                    !!one(".recording button") === speak,
                    "recording mode",
                  );
                  const toggle = one(".practice-instructions-toggle");
                  if (toggle) {
                    const initial = prompt.textContent;
                    toggle.click();
                    await waitFor(
                      () => toggle.getAttribute("aria-expanded") === "true",
                    );
                    verify(
                      prompt.textContent === task.prompt,
                      "full instructions lost text",
                    );
                    clipped ||= overflow();
                    toggle.click();
                    await waitFor(
                      () => toggle.getAttribute("aria-expanded") === "false",
                    );
                    verify(
                      prompt.textContent === initial,
                      "collapsed prompt changed",
                    );
                  }
                  const note = one("#practice-meaning");
                  verify(
                    !!note ===
                      (task.prompt.includes("Bedeutung auf Persisch") ||
                        (task.modality === "writing" &&
                          task.answerPolicy === "open")),
                    "meaning field",
                  );
                  if (note) {
                    note.value = "یادداشت جداگانه";
                    note.dispatchEvent(new Event("input", { bubbles: true }));
                    verify(!answer().value, "meaning must stay separate");
                  }
                  const submit = async (value) => {
                    const input = answer();
                    input.value = value;
                    input.dispatchEvent(new Event("input", { bubbles: true }));
                    one(".task-panel form button[type=submit]").click();
                    await waitFor(
                      () =>
                        one(".lesson-result") &&
                        !one(".task-panel").hasAttribute("aria-busy"),
                    );
                    const session = JSON.parse(
                      localStorage.getItem(
                        "automaticity:v2:" + lang + ":session",
                      ),
                    );
                    verify(
                      session.taskId === task.id && session.submittedId,
                      "different task or missing submission",
                    );
                    const events = Object.keys(localStorage)
                      .filter((k) =>
                        k.startsWith("automaticity:v2:" + lang + ":event:"),
                      )
                      .map((k) => JSON.parse(localStorage.getItem(k)));
                    const attempt = events.find(
                      (r) => r.id === session.submittedId,
                    );
                    verify(
                      attempt?.response.text === value,
                      "response changed",
                    );
                    if (note)
                      verify(
                        session.meaningFa === note.value &&
                          !JSON.stringify(attempt).includes(note.value),
                        "meaning entered answer history",
                      );
                    const verdict = events.find(
                      (r) =>
                        r.type === "assessment" && r.attemptId === attempt.id,
                    )?.verdict;
                    verify(!!one("[data-lesson-home]"), "no finish");
                    clipped ||= overflow();
                    return verdict;
                  };
                  const rejected = task.rejectedAnswers ?? [];
                  for (const { answer: wrong } of rejected) {
                    const result = await submit(wrong);
                    verify(
                      result !== "pass" && !one("[data-lesson-next]"),
                      "reviewed error advanced",
                    );
                    one("[data-repair-action]").click();
                    await waitFor(
                      () =>
                        answer() &&
                        !answer().disabled &&
                        answer().value === wrong,
                    );
                  }
                  const verdict = await submit(
                    task.acceptedAnswers[0] || task.solution || sample,
                  );
                  if (
                    task.answerPolicy === "closed" ||
                    (!speak &&
                      task.constructionAssessment?.route === "bounded_rule")
                  )
                    verify(
                      verdict === "pass",
                      "expected controlled answer did not pass: " + verdict,
                    );
                  else
                    verify(
                      verdict === "not_assessed",
                      "unverified output received a verdict",
                    );
                  if (speak)
                    verify(
                      one(".lesson-result").textContent.includes("فقط متن"),
                      "missing text-only notice",
                    );
                  const advance = one("[data-lesson-next]");
                  const target = advance?.dataset.lessonNext;
                  if (advance) {
                    verify(hasNext && target !== "retain", "premature review");
                    advance.click();
                    await waitFor(
                      () =>
                        answer() &&
                        !answer().disabled &&
                        one("#practice-prompt") !== prompt,
                    );
                    verify(
                      !!one(".recording button") === speak,
                      "switched modality",
                    );
                    verify(
                      one("#practice-prompt").getBoundingClientRect().top >= 0,
                      "question out of view",
                    );
                  }
                  return {
                    clipped,
                    mismatched,
                    missing:
                      hasNext &&
                      !advance &&
                      ["pass", "not_assessed"].includes(verdict),
                    next: !!advance,
                    verdict,
                    repair: rejected.length,
                  };
                },
                { task, sample, hasNext, lang },
              );
              for (const key of ["clipped", "mismatched", "missing"])
                if (check[key]) errors.push([task.id, key]);
              counts.submitted++;
              counts[task.modality]++;
              counts.levels[level] = (counts.levels[level] || 0) + 1;
              if (task.answerPolicy === "closed") counts.closed++;
              if (task.partition === "teaching") counts.teaching++;
              counts.reviewedRepairs += check.repair;
              if (check.verdict === "not_assessed") counts.unscored++;
              if (check.next) counts.next++;
              if (check.clipped) counts.overflow++;
              if (counts.submitted % 200 === 0)
                console.log(
                  lang,
                  counts.submitted,
                  "/",
                  total,
                  "issues",
                  errors.length,
                  errors.slice(0, 2),
                );
            } catch (e) {
              errors.push([task.id, e.message.slice(0, 170)]);
              console.error(errors.at(-1));
            }
          }
        } finally {
          await ctx.close();
        }
      }),
    );
    console.log(lang, total, JSON.stringify(counts));
    assert.ok(levels.every((level) => cases.some((c) => c.level === level)));
  }
} finally {
  await browser.close();
}
if (errors.length) {
  console.error(errors.length, errors.slice(0, 15));
  process.exitCode = 1;
}
