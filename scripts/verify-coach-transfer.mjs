import { createRequire } from "node:module";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const { chromium, webkit, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(bases.length, 2);
// The anonymous browser profile is disposable. Only the synthetic microphone is
// enabled, and no response or recording may leave the test browser.
async function exercise(browser, base, de, voice, scenario) {
  const context = await browser.newContext({
    serviceWorkers: "block",
    viewport: { width: voice ? 390 : 820, height: 970 },
    ...(voice ? { permissions: ["microphone"] } : {}),
  });
  try {
    const errors = [];
    await context.route("**/*", (route) => {
      const req = route.request();
      if (!["GET", "HEAD"].includes(req.method())) errors.push(req.method());
      return new URL(req.url()).origin === new URL(base).origin &&
        ["GET", "HEAD"].includes(req.method())
        ? route.continue()
        : route.abort();
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(18000);
    await page.goto(new URL("/coach", base).href, {
      waitUntil: "networkidle",
      timeout: 50000,
    });
    await page.locator("[data-coach-form] [type=submit]").click();
    const coach = page.locator("[data-adaptive-coach]");
    const next = coach.locator("[data-next]");
    const advance = coach.locator("[data-advance]");
    async function write(text) {
      // The exercise moves focus on the next frame. Tap the editor as a learner
      // would so WebKit dispatches the first input to the controlled field.
      const editor = coach.locator("[data-response]");
      const send = coach.locator("[data-send]");
      await expect(editor).toBeEditable();
      await editor.click();
      await editor.fill(text);
      await expect(editor).toHaveValue(text);
      await expect(send).toBeEnabled();
      await send.click();
      await advance.click();
    }
    async function answer(text) {
      await coach.locator("[data-conversation-response]").fill(text);
      await coach.locator("[data-conversation-send]").click();
    }
    // Keep audio-only coverage separate from a learner's optional transcription.
    async function record(transcript = "") {
      await coach.locator("[data-voice-start]").click();
      await expect(coach.locator("[data-voice-stop]")).toBeVisible();
      await page.waitForTimeout(650);
      await coach.locator("[data-voice-stop]").click();
      if (transcript) await coach.locator("[data-transcript]").fill(transcript);
      await coach.locator("[data-voice-submit]").click();
    }
    const answer1 = de
      ? "Dann können wir jetzt den Fehler finden."
      : "Then we can now find the error.";
    await write(
      de
        ? "Dann wir können jetzt den Fehler finden."
        : "Then we the error can find now.",
    );
    await write(answer1);
    const question = coach.locator("[data-conversation]");
    await expect(question).toHaveAttribute("data-turn", "first");
    if (scenario === "graph" || scenario === "terms") {
      // An example can explain a correction, but must never teach the
      // answer before submission or become the target of blind recall.
      // Technical subjects exercise agreement with the full noun phrase in
      // both the text editor and a learner-confirmed transcript.
      const technical = scenario === "terms";
      const request = technical
        ? de
          ? "Die Sprachmodelle erkennt die Entitäten."
          : "The knowledge graph show the conflict."
        : de
          ? "Kannst du den Algorithmus erklärst?"
          : "Can you explains the algorithm?";
      const correction = technical
        ? de
          ? "Die Sprachmodelle erkennen die Entitäten."
          : "The knowledge graph shows the conflict."
        : de
          ? "Kannst du den Algorithmus erklären?"
          : "Can you explain the algorithm?";
      const graph = coach.locator("[data-writing-graph]");
      await expect(graph).toHaveCount(0);
      if (voice) await record(request);
      else await answer(request);
      const first = coach.locator("[data-turn-review=first]");
      await expect(first).toHaveAttribute("data-comparison", "unrated");
      const advice = first.locator("[data-writing-advice]");
      await expect(advice).toContainText(correction);
      const summary = graph.locator("summary");
      await expect(summary).toBeVisible();
      const example = graph.locator("[data-writing-example]");
      await expect(example).toBeHidden();
      await summary.click();
      await expect(example).toBeVisible();
      await expect(example).toHaveAttribute("dir", "ltr");
      await expect(example).toHaveAttribute("lang", de ? "de" : "en");
      const sample = (await example.textContent()).trim();
      assert.ok(sample.length > 10);
      assert.notEqual(sample, correction);
      await expect(
        graph.locator("[data-writing-meaning][dir=rtl][lang=fa]"),
      ).toHaveText(/\p{Script=Arabic}/u);
      await expect(
        graph.locator("[data-writing-transfer][dir=rtl][lang=fa]"),
      ).toHaveText(/\p{Script=Arabic}/u);
      const relation = graph.locator("[data-writing-relation]").first();
      await expect(relation).toBeVisible();
      if (technical)
        await expect(relation.locator("bdi").first()).toHaveText(
          de ? "Die Sprachmodelle" : "The knowledge graph",
        );
      await expect(relation.locator("bdi[dir=ltr]")).toHaveCount(2);
      await expect(relation.locator("[dir=rtl][lang=fa]")).toHaveText(
        /\p{Script=Arabic}/u,
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await advice.locator("[data-writing-practise]").click();
      await expect(graph).toHaveCount(0);
      await expect(coach).not.toContainText(sample);
      await expect(coach).not.toContainText(correction);
      await advice.locator("[data-writing-recall]").fill(correction);
      await advice.locator("button").click();
      await expect(summary).toBeVisible();
      await next.click();
      await expect(question).toHaveAttribute("data-turn", "retry");
      await expect(graph).toHaveCount(0);
      await expect(coach).not.toContainText(sample);
      await expect(coach).not.toContainText(correction);
      await answer(correction);
      await expect(coach.locator("[data-turn-review=retry]")).toHaveAttribute(
        "data-comparison",
        "same",
      );
      await expect(graph).toHaveCount(0);
      assert.deepEqual(errors, []);
      console.log(
        de ? "de" : "en",
        voice ? "manual transcript" : "typed",
        scenario,
        "bilingual example and blind recall passed",
      );
      return;
    }
    if (scenario === "questions") {
      // The same word order can be wrong inside a request and correct on its own.
      // A manually supplied transcript can receive grammar advice but no voice score.
      const request = de
        ? "Kannst du mir sagen, wo ist der Bahnhof?"
        : "Could you tell me where is the station?";
      const expected = de
        ? "Kannst du mir sagen, wo der Bahnhof ist?"
        : "Could you tell me where the station is?";
      const direct = de ? "Wo ist der Bahnhof?" : "Where is the station?";
      await expect(question).not.toContainText(expected);
      if (voice) await record(request);
      else await answer(request);
      const first = coach.locator("[data-turn-review=first]");
      await expect(first).toHaveAttribute("data-comparison", "unrated");
      await expect(first).toContainText(request);
      await expect(first.locator("[data-no-script]")).toHaveCount(0);
      await expect(first.locator("[data-writing-advice]")).toContainText(
        expected,
      );
      await next.click();
      await expect(question).toHaveAttribute("data-turn", "retry");
      await expect(coach).not.toContainText(expected);
      await answer(direct);
      const retry = coach.locator("[data-turn-review=retry]");
      await expect(retry).toHaveAttribute("data-comparison", "different");
      await expect(retry.locator("[data-writing-advice]")).toHaveCount(0);
      await next.click();
      await expect(question).toHaveAttribute("data-turn", "transfer");
      // Reordering alone would leave the subject and verb in conflict. Both a
      // safe repair and withholding the suggestion are reasonable outcomes.
      await answer(
        de
          ? "Ich weiß nicht, wann kommt wir."
          : "Do you know where is they going?",
      );
      const transfer = coach.locator("[data-turn-review=transfer]");
      await expect(transfer).toHaveAttribute("data-comparison", "unrated");
      await expect(transfer).not.toContainText(
        de ? "wir kommt" : "they is going",
      );
      assert.deepEqual(errors, []);
      console.log(
        de ? "de" : "en",
        voice ? "manual transcript" : "typed questions",
        "request, direct alternative and agreement guard passed",
      );
      return;
    }
    const initial = await question.getAttribute("data-domain");
    const original = de
      ? "Ich weiß nicht, was sollte ich machen."
      : "I don't know what should I do.";
    const corrected = de
      ? "Ich weiß nicht, was ich machen sollte."
      : "I don't know what I should do.";
    await expect(question).not.toContainText(corrected);
    await answer(original);
    await expect(coach.locator("[data-writing-advice]")).toContainText(
      corrected,
    );
    await next.click();
    await expect(question).toHaveAttribute("data-turn", "retry");
    await expect(coach).not.toContainText(corrected);
    await expect(coach).not.toContainText(original);
    await answer(corrected);
    await expect(coach.locator("[data-turn-review=retry]")).toHaveAttribute(
      "data-comparison",
      "same",
    );
    await next.click();
    await expect(question).toHaveAttribute("data-turn", "transfer");
    assert.notEqual(await question.getAttribute("data-domain"), initial);
    if (voice) {
      await record();
      await expect(coach.locator("[data-no-script]")).not.toBeChecked();
      await coach.locator("[data-no-script]").check();
      await expect(
        coach.locator("[data-turn-review=transfer]"),
      ).toHaveAttribute("data-comparison", "unrated");
    } else {
      await answer(
        de
          ? "Heute ich vergleiche die Ergebnisse."
          : "Today I the results am comparing.",
      );
      await expect(
        coach.locator("[data-turn-review=transfer]"),
      ).toHaveAttribute("data-comparison", "error");
    }
    await advance.click();
    await write(answer1);
    const trend = coach.locator("[data-transfer-trend]");
    await trend.locator("summary").click();
    await expect(trend).toContainText("چرخهٔ ناتمام 0");
    await expect(trend).toContainText("بازگویی یکسان با پیشنهاد 1 از 1");
    await expect(trend).toContainText("نمونهٔ گفتار مستقل " + (voice ? 1 : 0));
    await expect(trend).toContainText(
      "تطابق کتبی در انتقال " + (voice ? "سنجیده نشد" : "0 از 1"),
    );
    const marks = await page.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith("coach-transfer:v1:"))
        .map((k) => localStorage.getItem(k)),
    );
    assert.equal(marks.length, 3);
    assert.ok(!JSON.stringify(marks).includes(original));
    assert.ok(!JSON.stringify(marks).includes(corrected));
    const erase = trend.locator("button").first();
    await erase.click();
    await erase.click();
    await expect(trend.locator("[data-transfer-day]")).toHaveCount(0);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      true,
    );
    assert.deepEqual(errors, []);
    console.log(
      de ? "de" : "en",
      voice ? "voice fixture" : "text fixture",
      "blind retry, transfer and local trend passed",
    );
  } finally {
    await context.close();
  }
}
for (const voice of [false, true]) {
  const browser = voice
    ? await chromium.launch({
        args: [
          "--use-fake-device-for-media-stream",
          "--use-fake-ui-for-media-stream",
        ],
      })
    : await webkit.launch();
  try {
    // Isolate each scenario so a previous turn cannot supply the recall target.
    for (const scenario of ["graph", "terms", "transfer", "questions"]) {
      await Promise.all(
        bases.map((base, index) =>
          exercise(browser, base, index === 1, voice, scenario),
        ),
      );
    }
  } finally {
    await browser.close();
  }
}
