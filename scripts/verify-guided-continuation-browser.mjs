import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const bases = {
  en: process.argv[2] ?? "http://127.0.0.1:3202",
  de: process.argv[3] ?? "http://127.0.0.1:3210",
};
const roots = {
  en: [
    "The participants were children, and the intervention was banned.",
    "The participants were adults, and the intervention was mandatory.",
  ],
  de: [
    "Die Teilnehmenden waren Kinder. Die Maßnahme war verboten.",
    "Die Teilnehmenden waren Erwachsene. Die Maßnahme war verpflichtend.",
  ],
};
const labels = [
  "پرسش پیگیری",
  "پرسش دوم",
  "پرسش سوم",
  "پرسش چهارم",
  "پرسش پنجم",
  "پرسش ششم",
  "پرسش هفتم",
  "پرسش هشتم",
];
const results = [];
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["en", "de"])
    for (const width of [390, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        serviceWorkers: "block",
      });
      await context.route("**/*", (route) =>
        ["GET", "HEAD"].includes(route.request().method())
          ? route.continue()
          : route.abort(),
      );
      await context.addInitScript(
        (lang) =>
          localStorage.setItem(
            lang === "en"
              ? "english-explanation-language"
              : "deutsch-automaticity:explanation-language",
            lang === "en" ? "fa" : "فارسی",
          ),
        language,
      );
      try {
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        async function openLevel(navigate) {
          if (navigate)
            await page.goto(`${bases[language]}/studio`, {
              waitUntil: "networkidle",
            });
          const picker = page.locator(".studio-options");
          if (!(await picker.evaluate((element) => element.open)))
            await picker.locator(":scope > summary").click();
          await picker.locator("select").first().selectOption("C2");
        }
        async function ask(turn) {
          await page
            .getByRole("button", { name: labels[turn], exact: true })
            .click();
          await expect(
            page.locator(`#conversation-followup-${turn + 1}`),
          ).toBeVisible();
        }
        await openLevel(true);
        const root = page.locator("#studio-recording textarea");
        await root.fill(roots[language][0]);
        await ask(0);
        const first = await page
          .locator("[data-response-cue]")
          .first()
          .innerText();
        await root.fill(roots[language][1]);
        await ask(0);
        const other = await page
          .locator("[data-response-cue]")
          .first()
          .innerText();
        assert.notEqual(
          first,
          other,
          "different learner statements need different grounded cues",
        );
        assert.ok(first.includes(language === "en" ? "children" : "Kinder"));
        assert.ok(other.includes(language === "en" ? "adults" : "Erwachsene"));

        const sourceClaims =
          language === "en"
            ? [
                "Reliable knowledge comes from repeatable experiments.",
                "Reliable knowledge comes from expert testimony.",
              ]
            : [
                "Verlässliches Wissen stammt aus wiederholbaren Experimenten.",
                "Verlässliches Wissen stammt aus den Aussagen von Fachleuten.",
              ];
        const sourceQuestions = [];
        for (const claim of sourceClaims) {
          await root.fill(claim);
          await ask(0);
          sourceQuestions.push(
            await page.locator("[data-response-cue]").first().innerText(),
          );
        }
        assert.match(
          sourceQuestions[0],
          language === "en"
            ? /experiments can be repeated/iu
            : /Experimente wiederholbar/iu,
        );
        assert.match(
          sourceQuestions[1],
          language === "en"
            ? /expert's independence/iu
            : /Unabhängigkeit.*Fachleute/iu,
        );
        await root.fill(
          language === "en"
            ? "Might an expert be mistaken?"
            : "Könnte ein Experte irren?",
        );
        await ask(0);
        await expect(page.locator("[data-response-cue]").first()).toContainText(
          language === "en" ? "qualifications" : "Qualifikation",
        );

        await root.fill(
          'The detail is <img src=x onerror="window.syntheticInjection=1">.',
        );
        await ask(0);
        await expect(page.locator("[data-response-cue] img")).toHaveCount(0);
        assert.equal(
          await page.evaluate(() => window.syntheticInjection),
          undefined,
        );

        await root.fill(roots[language][0]);
        await ask(0);
        const last =
          language === "en"
            ? "The last answer concerns our final plan."
            : "Meine letzte Antwort betrifft unseren Plan.";
        for (let turn = 0; turn < 8; turn++) {
          if (turn) await ask(turn);
          await page
            .locator(`#conversation-followup-${turn + 1}`)
            .fill(turn === 7 ? last : `Practice response ${turn + 1}.`);
        }
        const previousJournal = await page.evaluate(
          (lang) =>
            Object.keys(localStorage)
              .filter((key) =>
                key.startsWith(`automaticity:v3:${lang}:followups:`),
              )
              .flatMap((key) => JSON.parse(localStorage.getItem(key)).entries),
          language,
        );
        assert.ok(previousJournal.some((entry) => entry.answer === last));
        await page
          .getByRole("button", { name: "ادامه با دور تازه", exact: true })
          .click();
        await expect(page.locator("#conversation-followup-1")).toHaveCount(0);
        await ask(0);
        await expect(page.locator("[data-response-cue]").first()).toContainText(
          last,
        );
        const later = "Second round answer stays attached.";
        await page.locator("#conversation-followup-1").fill(later);
        await page.reload({ waitUntil: "networkidle" });
        await openLevel(false);
        await root.fill(roots[language][0]);
        await ask(0);
        await expect(page.locator("#conversation-followup-1")).toHaveValue(
          later,
        );
        await expect(page.locator("[data-response-cue]").first()).toContainText(
          last,
        );
        const history = page.locator(".followup-history");
        await expect(history).toContainText(last);
        const roundRecords = await page.evaluate(
          (lang) =>
            Object.keys(localStorage).filter((key) =>
              key.startsWith(`automaticity:v3:${lang}:followup-rounds:`),
            ).length,
          language,
        );
        assert.equal(roundRecords, 1);

        // آسیب در دفتر انتخاب دور نباید با ذخیرهٔ موفق یک پاسخ پنهان شود.
        for (let turn = 1; turn < 8; turn++) {
          await ask(turn);
          await page
            .locator(`#conversation-followup-${turn + 1}`)
            .fill(`More practice ${turn}.`);
        }
        const roundKey = await page.evaluate(
          (lang) =>
            Object.keys(localStorage).find((key) =>
              key.startsWith(`automaticity:v3:${lang}:followup-rounds:`),
            ),
          language,
        );
        assert.ok(roundKey);
        await page.evaluate(
          (key) => localStorage.setItem(key, "synthetic unreadable choice"),
          roundKey,
        );
        await page
          .getByRole("button", { name: "ادامه با دور تازه", exact: true })
          .click();
        await expect(
          page.getByText(
            "ذخیرهٔ پیش‌نویس ممکن نشد؛ متن فعلاً فقط در این صفحه است.",
          ),
        ).toBeVisible();
        await ask(0);
        await page
          .locator("#conversation-followup-1")
          .fill("An unsaved new-round choice.");
        await expect(
          page.getByText(
            "ذخیرهٔ پیش‌نویس ممکن نشد؛ متن فعلاً فقط در این صفحه است.",
          ),
        ).toBeVisible();
        assert.equal(
          await page.evaluate((key) => localStorage.getItem(key), roundKey),
          "synthetic unreadable choice",
        );
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth + 1,
          ),
          false,
        );
        assert.deepEqual(errors, []);
        results.push({
          language,
          width,
          groundedCues: true,
          continuedFromLast: true,
          reloaded: true,
          previousAnswersPreserved: true,
        });
      } finally {
        await context.close();
      }
    }
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
