// UI coverage only. Open responses use synthetic examples and cannot establish mastery.
import { resolve } from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const urls = process.argv.slice(2);
if (urls.length !== 2) throw Error("Supply two local URLs (English, German)");
const b = await chromium.launch({ channel: "msedge", headless: true });
let issues = 0;
try {
  await Promise.all(
    urls.map(async (base, i) => {
      if (new URL(base).hostname !== "127.0.0.1") throw Error("Local only");
      const lang = i ? "de" : "en",
        ctx = await b.newContext({
          viewport: { width: 360, height: 800 },
          serviceWorkers: "block",
          reducedMotion: "reduce",
        });
      await ctx.route("**/*", (r) =>
        new URL(r.request().url()).origin === base &&
        r.request().method() === "GET" &&
        !new URL(r.request().url()).pathname.startsWith("/api/")
          ? r.continue()
          : r.abort(),
      );
      const page = await ctx.newPage();
      page.setDefaultTimeout(7500);
      page.on("pageerror", (e) => {
        issues++;
        if (issues <= 3) console.log(lang, e.message.slice(0, 100));
      });
      await page.goto(base + (i ? "/grammatik" : "/grammar"));
      await page.locator("#exercisePrompt").waitFor();
      const total = await page.locator(".catalog .topic").count(),
        counts = {
          total,
          expected: 0,
          checked: 0,
          shortHints: 0,
          open: 0,
          overflows: 0,
          bad: 0,
        };
      if (!total) throw Error("No library topics");
      console.log(lang, "total", total);
      for (let index = 0; index < total; index++) {
        const r = await page.evaluate(
          async ({ index, i }) => {
            const $ = (s) => document.querySelector(s),
              wait = (ms) => new Promise((r) => setTimeout(r, ms)),
              fill = (el, v) => {
                el.value = v;
                el.dispatchEvent(new Event("input", { bubbles: true }));
              };
            if ($("#catalogToggle").getAttribute("aria-expanded") !== "true")
              $("#catalogToggle").click();
            const target = document.querySelectorAll(".catalog .topic")[index],
              u = i
                ? window.GERMAN_GRAMMAR_UNITS[+target.dataset.index]
                : window.__ENGLISH_GRAMMAR_UNITS__.find(
                    (u) =>
                      u.title === target.dataset.topic &&
                      u.level === target.dataset.level,
                  );
            target.closest("details")?.setAttribute("open", "");
            target.click();
            await wait(40);
            const stats = {
                expected: u.exercises.length,
                checked: 0,
                shortHints: 0,
                open: 0,
                overflows: 0,
                bad: 0,
                issues: [],
              },
              issue = (type, n, t = "") =>
                stats.issues.push([u.level, index, n, type, t.slice(0, 110)]);
            for (const [n, [question, model, meta]] of u.exercises.entries()) {
              const prompt = $("#exercisePrompt"),
                input = $("#answerInput"),
                intent = $("#intentInput"),
                guide = $("#library-task-instructions"),
                next = $("#nextBtn"),
                button = $("#checkBtn");
              const raw = i ? prompt.dataset.sourcePrompt : prompt.innerText;
              const norm = (s) => s?.replaceAll(/\s/g, "");
              if (norm(raw) !== norm(question)) {
                issue("prompt", n, (raw || "") + " | " + question);
                break;
              }
              if (
                !guide ||
                guide.hidden ||
                !guide.textContent.trim() ||
                !input.offsetWidth ||
                !button.offsetWidth
              )
                issue("hidden", n);
              if (
                document.documentElement.scrollWidth > innerWidth + 2 ||
                prompt.scrollWidth > prompt.clientWidth + 3
              ) {
                stats.overflows++;
                issue("overflow", n, question);
              }
              if (intent?.offsetWidth) {
                fill(intent, "می‌خواهم منظور این مثال را بیان کنم.");
                stats.open++;
              }
              let value = model || u.examples[0];
              if (intent?.offsetWidth && i) {
                const longer = {
                  "Ich bin Studentin.": "Ich bin hier Studentin.",
                  "Ich lerne Deutsch.": "Ich lerne jeden Tag Deutsch.",
                  "Wo wohnst du?": "Wo wohnst du jetzt?",
                  "Kommst du morgen?": "Kommst du morgen mit?",
                  "Ich war krank.": "Ich war gestern krank.",
                };
                if (longer[value]) {
                  fill(input, value);
                  button.click();
                  // The minimum-word hint is also returned only after the
                  // answer history has been stored. Wait before editing.
                  for (let j = 0; j < 300 && (button.disabled || !$("#feedback").innerText.trim()); j++) await wait(12);
                  if (
                    !$("#feedback").innerText.includes("۴ کلمه") ||
                    !$("#answerLabel").innerText.includes("۴ کلمه") ||
                    $("#feedback").classList.contains("good")
                  )
                    issue("minimum word hint", n, $("#feedback").innerText);
                  stats.shortHints++;
                  value = longer[value];
                }
                const fragments = {
                  "wegen des Wetters; das Ende des Kurses":
                    "Wegen des Wetters musste der Kurs früher enden.",
                  "ein gutes Buch; der gute Kurs; mit einem guten Lehrer":
                    "Ich lese im Kurs ein gutes Buch.",
                  "die Durchführung der Studie; nach Abschluss der Arbeit":
                    "Nach Abschluss der Arbeit stellen wir die Studie vor.",
                  "mit dem Studenten; ich sehe den Kollegen":
                    "Ich spreche mit dem Studenten über das Projekt.",
                  "die wartenden Gäste; die geschlossene Tür":
                    "Die wartenden Gäste stehen vor der geschlossenen Tür.",
                  "eine Entscheidung treffen; in Betracht ziehen":
                    "Wir müssen diese Woche eine Entscheidung treffen.",
                  "die im Rahmen der Studie erhobenen Daten":
                    "Wir prüfen die im Rahmen der Studie erhobenen Daten.",
                  "planen, durchführen und auswerten":
                    "Wir wollen die Studie planen, durchführen und auswerten.",
                  "eine Entscheidung treffen, Verantwortung übernehmen":
                    "Die Leitung muss eine Entscheidung treffen und Verantwortung übernehmen.",
                };
                value = fragments[value] ?? value;
                const count = value
                  .split(/[.!?\n]+/)
                  .filter((t) => t.trim()).length;
                const remaining = (meta?.minimumSentences || 1) - count;
                if (remaining > 0)
                  value +=
                    " " +
                    [
                      "Wir sprechen im Team darüber.",
                      "Daher prüfen wir die nächsten Schritte gemeinsam.",
                    ]
                      .slice(0, remaining)
                      .join(" ");
              }
              fill(input, value);
              button.click();
              // Saving an immutable response and progress may wait for a
              // Web Lock. A click is not proof that feedback has rendered.
              const fb = $("#feedback");
              for (let j = 0; j < 300 && (button.disabled || !fb.innerText.trim() || (n < u.exercises.length - 1 && next.disabled && !fb.classList.contains("bad"))); j++) await wait(12);
              stats.checked++;
              if (button.disabled || !fb.innerText.trim())
                issue("missing feedback", n);
              if (fb.classList.contains("bad")) {
                stats.bad++;
                issue("bad", n, fb.innerText);
              }
              if (n < u.exercises.length - 1) {
                if (next.disabled) {
                  issue("blocked", n, fb.innerText);
                  break;
                }
                next.click();
                // Let the newly rendered task and input bindings settle.
                await wait(40);
              }
            }
            return stats;
          },
          { index, i },
        );
        for (const k of Object.keys(counts))
          if (k !== "total") counts[k] += r[k];
        issues += r.issues.length;
        if (r.issues.length && issues < 32)
          console.log(lang, JSON.stringify(r.issues.slice(0, 2)));
        if ((index + 1) % 36 === 0)
          console.log(lang, index + 1, counts.checked, "issues", issues);
      }
      if (
        counts.expected !== counts.checked ||
        !counts.expected ||
        (i && !counts.shortHints)
      )
        issues++;
      console.log(lang, JSON.stringify(counts));
      await ctx.close();
    }),
  );
} finally {
  await b.close();
}
console.log("issues", issues);
if (issues) process.exitCode = 1;
