// Run with Node and two public or localhost origins. All browser writes are local.
// Each language uses an isolated profile. No key, online grading or learner data.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { levels, cases, expand } from "./measure-local-writing.mjs";
const { chromium, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(bases.length, 2);
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  await Promise.all(
    bases.map(async (base, j) => {
      const language = j ? "de" : "en",
        origin = new URL(base).origin;
      const pack = await (
        await fetch(
          origin + "/learning-core/curriculum-" + language + ".json",
          { redirect: "error" },
        )
      ).json();
      const ctx = await browser.newContext({
        serviceWorkers: "block",
        reducedMotion: "reduce",
      });
      const calls = [];
      await ctx.route("**/*", (route) => {
        const req = route.request(),
          url = new URL(req.url());
        // The separate "report exercise" widget probes availability on load.
        // Block even this static GET. Any query, payload or other API fails.
        if (
          req.method() === "GET" &&
          !req.postData() &&
          url.href === origin + "/api/learner-feedback"
        )
          return route.abort();
        if (
          req.method() !== "GET" ||
          url.origin !== origin ||
          url.pathname.startsWith("/api/")
        ) {
          calls.push(req.method() + " " + url.pathname);
          return route.abort();
        }
        return route.continue();
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(16000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      for (const [index, level] of levels.entries()) {
        const unit = pack.units.find(
          (u) => u.learningCycle && u.level === level,
        );
        const task = unit.learningCycle.steps.find(
          (s) => s.stage === "produce",
        ).taskId;
        const [before, after] = expand(
          cases[language][index][
            (j ? [2, 0, 1, 0, 0, 2] : [0, 0, 0, 0, 2, 0])[index]
          ],
        );
        await page.setViewportSize({
          width: [320, 1280, 390, 1280, 320, 1280][index],
          height: 880,
        });
        await ctx.setOffline(false);
        await page.goto(origin + "/practice?task=" + encodeURIComponent(task), {
          waitUntil: "domcontentloaded",
          timeout: 40000,
        });
        const input = page.locator("#practice-response");
        await expect(input).toBeEnabled();
        await ctx.setOffline(true);
        const plan = page.locator("#practice-meaning");
        if (index === 1) {
          await expect(plan).toHaveAttribute("dir", "rtl");
          await plan.fill(
            j ? "ما دیروز با هم درس نخواندیم." : "ما دیروز نرسیدیم.",
          );
        }
        await input.fill(before);
        const tick = await page.evaluate(() => performance.now());
        await page.locator(".task-panel form button[type=submit]").click();
        const card = page.locator(".correction-feedback").first();
        await expect(card).toHaveAttribute(
          "data-correction-verdict",
          "not_assessed",
        );
        await expect(card.locator(".correction-sentence")).toHaveText(after);
        await expect(card.locator(".correction-sentence")).toHaveCSS(
          "direction",
          "ltr",
        );
        await expect(card.locator(".correction-source")).toContainText(
          /مدل آفلاین|Offline model|Offline-Modells/u,
        );
        await expect(card.locator(".correction-original")).toContainText(
          before,
        );
        const uiMs = await page.evaluate(
          (start) => Math.round(performance.now() - start),
          tick,
        );
        if (index === 1) {
          await expect(
            card.locator('[data-meaning-kind="polarity"]'),
          ).toBeVisible();
          await expect(card.locator(".meaning-evidence")).toHaveCSS(
            "direction",
            "ltr",
          );
        } else await expect(card.locator(".meaning-review")).toHaveCount(0);
        await card.locator("summary").first().click();
        await expect(card.locator("tbody tr").first()).toBeVisible();
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 2,
          ),
          "overflow " + language + level,
        );
        console.log(
          "practice",
          language,
          level,
          uiMs,
          "ms including Playwright actions",
        );
      }
      await ctx.setOffline(false);
      await page.goto(
        origin +
          (j
            ? "/grammatik?topic=wenn%20und%20als"
            : "/grammar?topic=First%20conditional"),
        { waitUntil: "domcontentloaded", timeout: 50000 },
      );
      if (j) for (let k = 0; k < 4; k++) await page.locator("#nextBtn").click();
      else await page.locator("#ownWritingBtn").click();
      await ctx.setOffline(true);
      const measurements = await page.evaluate(
        ({ language, tests }) => {
          const core = window.AutomaticityText;
          const check = (response) =>
            core.buildCorrectionFeedback({
              language,
              response,
              verdict: "not_assessed",
              openWriting: true,
            });
          const start = performance.now();
          check(language === "de" ? "Ich lese oft." : "I read a lot.");
          const cold = performance.now() - start;
          const rows = tests.map((pairs) => {
            let exact = 0,
              cleanChanges = 0;
            for (const [input, expected] of pairs) {
              const r = check(input);
              if (r.verdict !== "not_assessed" || r.response !== input)
                throw Error("unexpected grade or draft");
              if (r.correction === expected) exact++;
              if (check(expected).correction) cleanChanges++;
            }
            const batches = [];
            for (let i = 0; i < 15; i++) {
              const t = performance.now();
              for (let n = 0; n < 5; n++)
                for (const [input, expected] of pairs) {
                  check(input);
                  check(expected);
                }
              batches.push((performance.now() - t) / (pairs.length * 10));
            }
            batches.sort((a, b) => a - b);
            return {
              exact,
              cleanChanges,
              medianMs: Number(batches[7].toFixed(4)),
            };
          });
          return { cold, rows };
        },
        { language, tests: cases[language].map((set) => set.map(expand)) },
      );
      console.log("model", language, JSON.stringify(measurements));
      assert.equal(
        measurements.rows.reduce((n, r) => n + r.cleanChanges, 0),
        0,
      );
      const [answer, correction] = expand(cases[language][1][0]);
      await page
        .locator("#intentInput")
        .fill(j ? "ما دیروز با هم درس خواندیم." : "ما دیروز رسیدیم.");
      await page.locator("#answerInput").fill(answer);
      await page.locator("#checkBtn").click();
      const result = page.locator("#feedback .correction-feedback").first();
      await expect(result.locator(".correction-sentence")).toHaveText(
        correction,
      );
      await expect(result).toHaveAttribute(
        "data-correction-verdict",
        "not_assessed",
      );
      await expect(page.locator("#answerInput")).toHaveValue(answer);
      for (const [plan, wrong, valid, kind] of [
        [
          "ما این هفته دو بسته فرستادیم.",
          j
            ? "Wir haben diese Woche zwei Pakete erhalten."
            : "We received two parcels this week.",
          j
            ? "Wir haben diese Woche zwei Pakete geschickt."
            : "We sent two parcels this week.",
          "action",
        ],
        [
          "اگر به چیزی نیاز نداری، لازم نیست چیزی بخری.",
          j
            ? "Wenn du nichts brauchst, darfst du nichts kaufen."
            : "If you don't need anything, you're not allowed to buy anything.",
          j
            ? "Wenn du nichts brauchst, musst du nichts kaufen."
            : "If you don't need anything, you don't have to buy anything.",
          "obligation",
        ],
        [
          "در پایان دوره فقط ۳۲ درصد از شرکت‌کنندگان ماندند.",
          j
            ? "Am Ende des Kurses blieben nur 23 Prozent der Teilnehmer."
            : "Only 23 percent of participants stayed until the end of the course.",
          j
            ? "Am Ende des Kurses blieben nur 32 Prozent der Teilnehmer."
            : "Only 32 percent of participants stayed until the end of the course.",
          "quantity",
        ],
        [
          "من پیش از صبحانه کار کردم.",
          j
            ? "Ich habe nach dem Frühstück gearbeitet."
            : "I worked after breakfast.",
          j
            ? "Vor dem Frühstück habe ich gearbeitet."
            : "Before breakfast I worked.",
          "time",
        ],
        [
          "ما دیشب تلویزیون تماشا نکردیم.",
          j
            ? "Wir haben gestern Abend ferngesehen."
            : "We watched TV last night.",
          j
            ? "Gestern Abend haben wir nicht ferngesehen."
            : "We didn't watch TV last night.",
          "polarity",
        ],
        [
          "بعید است که اجرای طرح به تنهایی مشکل را حل کند.",
          j
            ? "Die Umsetzung des Plans allein wird das Problem mit Sicherheit lösen."
            : "Implementing the plan alone is certain to resolve the problem.",
          j
            ? "Es ist unwahrscheinlich, dass die Umsetzung des Plans allein das Problem löst."
            : "The plan alone is unlikely to resolve the problem.",
          "certainty",
        ],
        [
          "مینا از علی خواست فردا بیاید.",
          j
            ? "Ali bat Mina, morgen zu kommen."
            : "Ali asked Mina to come tomorrow.",
          j
            ? "Mina bat Ali, morgen zu kommen."
            : "Ali was asked by Mina to come tomorrow.",
          "roles",
        ],
        [
          "اگر باران نبارد، می‌رویم.",
          j ? "Wenn es regnet, gehen wir." : "We'll go if it rains.",
          j ? "Wir gehen, wenn es nicht regnet." : "We'll go unless it rains.",
          "polarity",
        ],
        [
          "اگر پرونده را ذخیره کرده بودم، کارم را از دست نمی‌دادم.",
          j
            ? "Hätte ich die Datei gespeichert, hätte ich meine Arbeit verloren."
            : "If I had saved the file, I would have lost my work.",
          j
            ? "Hätte ich die Datei gespeichert, hätte ich meine Arbeit nicht verloren."
            : "Had I saved the file, I would not have lost my work.",
          "polarity",
        ],
      ]) {
        await page.locator("#intentInput").fill(plan);
        for (const candidate of [wrong, valid]) {
          await page.locator("#answerInput").fill(candidate);
          await page.locator("#checkBtn").click();
          await expect(result).toHaveAttribute(
            "data-correction-verdict",
            "not_assessed",
          );
          await expect(result.locator(".correction-original")).toContainText(
            candidate,
          );
          if (candidate === wrong)
            await expect(
              result.locator('[data-meaning-kind="' + kind + '"]'),
            ).toBeVisible();
          else await expect(result.locator(".meaning-review")).toHaveCount(0);
          await expect(page.locator("#answerInput")).toHaveValue(candidate);
        }
      }
      await page
        .locator("#intentInput")
        .fill("علی به رضا گفت که او دیر می‌رسد.");
      const ambiguous = j
        ? "Ali sagte Reza, dass er spät ankommt."
        : "Ali told Reza that he would arrive late.";
      await page.locator("#answerInput").fill(ambiguous);
      await page.locator("#checkBtn").click();
      await expect(
        result.locator("[data-meaning-clarification]"),
      ).toContainText("رضا");
      await expect(result.locator("[data-meaning-kind]")).toHaveCount(0);
      await expect(result).toHaveAttribute(
        "data-correction-verdict",
        "not_assessed",
      );
      await expect(page.locator("#answerInput")).toHaveValue(ambiguous);
      const negative = j ? "Niemand kam." : "Nobody came.";
      await page.locator("#intentInput").fill("همه نیامدند.");
      await page.locator("#answerInput").fill(negative);
      await page.locator("#checkBtn").click();
      await expect(
        result.locator("[data-meaning-clarification]"),
      ).toContainText("هیچ‌کس");
      await expect(result.locator("[data-meaning-kind]")).toHaveCount(0);
      await expect(result).toHaveAttribute(
        "data-correction-verdict",
        "not_assessed",
      );
      await expect(page.locator("#answerInput")).toHaveValue(negative);
      if (j) {
        const draft = "Ich habe vergessen das Licht zu löschen.";
        await page
          .locator("#intentInput")
          .fill("فراموش کردم چراغ را خاموش کنم.");
        await page.locator("#answerInput").fill(draft);
        await page.locator("#checkBtn").click();
        await expect(result.locator(".correction-sentence")).toHaveText(
          "Ich habe vergessen, das Licht zu löschen.",
        );
        await expect(page.locator("#answerInput")).toHaveValue(draft);
        await expect(result).toHaveAttribute(
          "data-correction-verdict",
          "not_assessed",
        );
      } else {
        const input = page.locator("#answerInput");
        const plan = page.locator("#intentInput");
        const action = "She insisted that he goes there in person.";
        await plan.fill("او اصرار کرد که او شخصاً به آنجا برود.");
        await input.fill(action);
        await page.locator("#checkBtn").click();
        await expect(result.locator(".correction-sentence")).toHaveText(
          "She insisted that he go there in person.",
        );
        await expect(result.locator(".correction-sentence")).toHaveCSS(
          "direction",
          "ltr",
        );
        await expect(result).toContainText("اگر منظور درخواست است");
        await expect(
          result.locator('[data-correction-kind="style"]'),
        ).toHaveCount(1);
        await expect(
          result.locator('[data-correction-kind="error"]'),
        ).toHaveCount(0);
        await expect(result).toHaveAttribute(
          "data-correction-verdict",
          "not_assessed",
        );
        await expect(input).toHaveValue(action);
        await plan.fill("او تأکید کرد که او شخصاً به آنجا می‌رود.");
        await page.locator("#checkBtn").click();
        await expect(result.locator(".correction-sentence")).toHaveCount(0);
        await expect(result).not.toContainText("اگر منظور درخواست است");
        await expect(input).toHaveValue(action);
        const split =
          "The argument is coherent. Nevertheles s, the claim remains unproven.";
        await plan.fill(
          "استدلال منسجم است. با این حال ادعا هنوز ثابت نشده است.",
        );
        await input.fill(split);
        await page.locator("#checkBtn").click();
        await expect(result.locator(".correction-sentence")).toHaveText(
          "The argument is coherent. Nevertheless, the claim remains unproven.",
        );
        await expect(result).toContainText("فاصله");
        await expect(result).toHaveAttribute(
          "data-correction-verdict",
          "not_assessed",
        );
        await expect(input).toHaveValue(split);
      }
      const draftInput = page.locator("#answerInput");
      await page
        .locator("#intentInput")
        .fill(
          j
            ? "می‌خواهم بدانم قطار چه زمانی حرکت می‌کند."
            : "می‌خواهم بدانم چه وقت شروع می‌شود.",
        );
      const question = j
        ? "Ich möchte wissen, wann fährt der Zug."
        : "I want to know when does it start.";
      const revision = j
        ? "Ich möchte wissen, wann der Zug fährt."
        : "I want to know when it starts.";
      await draftInput.fill(question);
      await page.locator("#checkBtn").click();
      await expect(result.locator(".correction-sentence")).toHaveText(revision);
      await expect(result.locator(".correction-sentence")).toHaveCSS(
        "direction",
        "ltr",
      );
      await expect(result).toHaveAttribute(
        "data-correction-verdict",
        "not_assessed",
      );
      await expect(draftInput).toHaveValue(question);
      await draftInput.fill(revision);
      await page.locator("#checkBtn").click();
      await expect(result.locator(".correction-sentence")).toHaveCount(0);
      await expect(draftInput).toHaveValue(revision);
      // A word can receive spelling help. It is not a completed sentence.
      await page.locator("#intentInput").fill("فقط املای واژه را بررسی کن.");
      for (const [bad, good] of j
        ? [
            ["Fruend", "Freund"],
            ["Prufung", "Prüfung"],
            ["Wettbewerbsfähgikeit", "Wettbewerbsfähigkeit"],
          ]
        : [
            ["freind", "friend"],
            ["recieve", "receive"],
            ["accomodation", "accommodation"],
          ]) {
        await draftInput.fill(bad);
        await page.locator("#checkBtn").click();
        await expect(result).toHaveAttribute(
          "data-correction-verdict",
          "not_assessed",
        );
        await expect(result.locator(".correction-sentence")).toHaveText(good);
        await expect(result.locator(".correction-sentence")).toHaveCSS(
          "direction",
          "ltr",
        );
        await expect(draftInput).toHaveValue(bad);
        await draftInput.fill(good);
        await page.locator("#checkBtn").click();
        await expect(
          page.locator("#feedback .correction-sentence"),
        ).toHaveCount(0);
        await expect(draftInput).toHaveValue(good);
      }
      // Ask for the intended sense instead of accepting an unscored guess.
      const [ambiguousSpelling, wordA, wordB, glossA, glossB] = j
        ? ["Schue", "Schule", "Schuhe", "مدرسه", "کفش‌ها"]
        : ["kitcen", "kitchen", "kitten", "آشپزخانه", "بچه‌گربه"];
      await draftInput.fill(ambiguousSpelling);
      await page.locator("#checkBtn").click();
      const choices = result.locator("[data-spelling-choice]");
      await expect(choices).toBeVisible();
      for (const token of [wordA, wordB])
        await expect(choices.getByText(token, { exact: true })).toHaveCSS(
          "direction",
          "ltr",
        );
      await expect(result.locator(".correction-sentence")).toHaveCount(0);
      for (const [gloss, word] of [
        [glossA, wordA],
        [glossB, wordB],
      ]) {
        await page.locator("#intentInput").fill(gloss);
        await page.locator("#checkBtn").click();
        await expect(result.locator(".correction-sentence")).toHaveText(word);
        await expect(choices).toHaveCount(0);
        await expect(result).toHaveAttribute(
          "data-correction-verdict",
          "not_assessed",
        );
        await expect(draftInput).toHaveValue(ambiguousSpelling);
      }
      // Short and mixed fragments must not be mistaken for assessed answers.
      const reviewIntent = "می‌خواهم دستور و املای جمله‌ام را بررسی کنم.";
      await page.locator("#intentInput").fill(reviewIntent);
      const note = result.locator("[data-usage-note] .usage-example");
      for (const [draft, example, fix] of j
        ? [
            ["Ein rotes Buch.", "das rote Buch"],
            [
              "منظورم die Farbe ein kleinen ein kleinen Buch",
              "eines kleinen Buches",
            ],
            ["Stuhl, tisch.", "der Stuhl", "Stuhl, Tisch."],
            [
              "Ich möchte meine Übung weiter machen oder beenden.",
              "weitermachen",
            ],
            [
              "Heute bis 17 Uhr oder morgen bis 10 Uhr.",
              "bis 17 Uhr oder morgen bis 10 Uhr",
            ],
          ]
        : [
            ["They are sitting on a table.", "on a chair"],
            ["I went to the library.", "room"],
            ["We would be grateful if you share the details.", "could share"],
          ]) {
        await draftInput.fill(draft);
        await page.locator("#checkBtn").click();
        await expect(result).toHaveAttribute(
          "data-correction-verdict",
          "not_assessed",
        );
        await expect(note).toBeVisible();
        await expect(note).toContainText(example);
        await expect(note).toHaveCSS("direction", "ltr");
        await expect(result.locator("[data-usage-note]")).toHaveCSS(
          "direction",
          "rtl",
        );
        if (fix)
          await expect(result.locator(".correction-sentence")).toHaveText(fix);
        else
          await expect(result.locator(".correction-sentence")).toHaveCount(0);
        await expect(draftInput).toHaveValue(draft);
        await expect(page.locator("#intentInput")).toHaveValue(reviewIntent);
      }
      await draftInput.fill(
        j ? "Ich bin auf der Toilette." : "We are sitting at the table.",
      );
      await page.locator("#checkBtn").click();
      await expect(note).toHaveCount(0);
      await expect(page.locator("#feedback .correction-sentence")).toHaveCount(
        0,
      );
      // More than three changes must survive a complete UI round trip.
      const multiCases = j
        ? [
            [
              "Er versucht, jeden Tag früh zu aufstehen.",
              "Er versucht, jeden Tag früh aufzustehen.",
            ],
            ["Er plant, morgen zu losfahren.", "Er plant, morgen loszufahren."],
            [
              "Mein Brduer hat seine Hausaufgben in der Bibilothek am Mitwoch gemahct.",
              "Mein Bruder hat seine Hausaufgaben in der Bibliothek am Mittwoch gemacht.",
            ],
            [
              "In der Hoffung auf eine Antwort warf sie mir einen wissbeigergen Blick zu.",
              "In der Hoffnung auf eine Antwort warf sie mir einen wissbegierigen Blick zu.",
            ],
            ["Wir speilen heute im Graten.", "Wir spielen heute im Garten."],
          ]
        : [
            [
              "Every moring my techer eats breakfest at the libary.",
              "Every morning my teacher eats breakfast at the library.",
            ],
            [
              "My freind says the kitcen tble is clean.",
              "My friend says the kitchen table is clean.",
            ],
          ];
      for (const [typed, expected] of multiCases) {
        await draftInput.fill(typed);
        await page.locator("#checkBtn").click();
        const revision = result.locator(".correction-sentence");
        await expect(revision).toHaveText(expected);
        await expect(revision).toHaveCSS("direction", "ltr");
        await expect(result).toHaveAttribute(
          "data-correction-verdict",
          "not_assessed",
        );
        await expect(draftInput).toHaveValue(typed);
        await draftInput.fill(expected);
        await page.locator("#checkBtn").click();
        await expect(revision).toHaveCount(0);
      }
      if (j) {
        // A German construction can support a local preview even when
        // there are too few function words to identify the language.
        for (const clean of [
          "Wann fährt der letzte Zug?",
          "Wann beginnt der Kurs am Montag?",
          "Er versucht, jeden Tag früh ins Bett zu gehen.",
        ]) {
          await draftInput.fill(clean);
          await page.locator("#checkBtn").click();
          await expect(result).toHaveAttribute(
            "data-correction-verdict",
            "not_assessed",
          );
          await expect(result.locator(".correction-sentence")).toHaveCount(0);
          await expect(draftInput).toHaveValue(clean);
        }
        await draftInput.fill("Er versucht, the work zu aufstehen.");
        await page.locator("#checkBtn").click();
        await expect(
          page.locator("#feedback .correction-sentence"),
        ).toHaveCount(0);
        await expect(
          page.locator('#feedback [data-correction-verdict="pass"]'),
        ).toHaveCount(0);
      }
      const disputed = j
        ? "Eine Fasche und eine Tasce vor der Schuhle."
        : "My freind saw a kitcen and a priate near the libary.";
      await draftInput.fill(disputed);
      await page.locator("#checkBtn").click();
      // W29 corrects only the unambiguous words. A partial preview must
      // retain both unresolved spellings and let the learner choose.
      await expect(result.locator(".correction-sentence")).toHaveText(
        j
          ? "Eine Fasche und eine Tasce vor der Schule."
          : "My friend saw a kitcen and a priate near the library.",
      );
      await expect(result).toContainText("فقط بخش‌های مطمئن");
      await expect(result).toHaveAttribute(
        "data-correction-verdict",
        "not_assessed",
      );
      for (const token of j
        ? ["Flasche", "Tasche", "Tasse", "Taste", "Schule"]
        : ["kitchen", "kitten", "pirate", "private", "friend", "library"])
        await expect(result).toContainText(token);
      await expect(draftInput).toHaveValue(disputed);
      assert.deepEqual(errors, []);
      assert.deepEqual(calls, []);
      console.log(
        "PASS",
        language,
        "A1-C2 and Grammar Lab, offline, no text sent or requests to AI",
      );
      await ctx.close();
    }),
  );
} finally {
  await browser.close();
}
