import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { webkit, chromium, devices, expect } = createRequire(
  resolve("Apps/English/English-Automaticity/package.json"),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(bases.length, 2);
const samples = [
  [
    [
      "My supervisor can reviews the thesis.",
      "My supervisor can review the thesis.",
    ],
    ["The model detect the conflict.", "The model detects the conflict."],
    [
      "The knowledge graph show the conflict.",
      "The knowledge graph shows the conflict.",
    ],
    ["The knowledge graphs show the conflict.", null],
    ["My parents lives in Tehran.", "My parents live in Tehran."],
    ["If it will rain, we will stay home.", "If it rains, we will stay home."],
    ["We arrived to the sound of music.", null],
    ["People is friendly.", "People are friendly."],
    ["The cats was hungry.", "The cats were hungry."],
    ["People is a magazine.", null],
    ["My supervisor read the thesis.", null],
    ["I was interested for a whole week, but then I lost interest.", null],
    ["I was interested for a couple of long summer days.", null],
    ["I was afraid from dawn to dusk.", null],
    ["I am proud from the bottom of my heart.", null],
    ["She is afraid from spiders.", "She is afraid of spiders."],
    [
      "The project started in 2021.",
      null,
      null,
      "پروژه در سال ۲۰۲۰ شروع شد.",
      "سال شروع",
      "2021",
    ],
    ["The course began in 2021.", null, null, "پروژه در سال ۲۰۲۰ شروع شد."],
    [
      "The meeting lasted three hours.",
      null,
      null,
      "جلسه دو ساعت طول کشید.",
      "مدت",
      "three hours",
    ],
    [
      "We are interested on visiting Portugal.",
      "We are interested in visiting Portugal.",
    ],
    [
      "I am interested on learning how to cook.",
      "I am interested in learning how to cook.",
    ],
    ["We became interested on visiting Portugal.", null],
    ["Then can finds.", null, "find"],
    ["Then he can finds.", "Then he can find."],
    [
      "I am interested for the project this year.",
      "I am interested in the project this year.",
    ],
  ],
  [
    [
      "Ich kann der Algorithmus erklären.",
      "Ich kann den Algorithmus erklären.",
    ],
    ["Das Modell erkennen den Konflikt.", "Das Modell erkennt den Konflikt."],
    [
      "Das Sprachmodell finden den Fehler.",
      "Das Sprachmodell findet den Fehler.",
    ],
    ["Die Entitäten erkennt das Sprachmodell.", null],
    ["Das Buch gefällt mich.", "Das Buch gefällt mir."],
    ["Ich bin älter wie du.", "Ich bin älter als du."],
    ["Die Kinder spielt ein Schauspieler.", null],
    ["Er antwortet mich.", "Er antwortet mir."],
    ["Ich versuche zu lerne Deutsch.", "Ich versuche, Deutsch zu lernen."],
    ["Ich nehme teil an den Kursen.", null],
    ["Die Ergebnisse erklärt der Professor.", null],
    ["Wir müssen die Daten evaluieren.", null],
    ["Dann kann er sagen, wer den Fehler sucht.", null],
    ["Ich interessiere mich an Wochenenden für Musik.", null],
    ["Er interessiert sich an freien Tagen für Geschichte.", null],
    ["Ich interessiere mich an Musik.", "Ich interessiere mich für Musik."],
    [
      "Das Projekt begann im Jahr 2021.",
      null,
      null,
      "پروژه در سال ۲۰۲۰ شروع شد.",
      "سال شروع",
      "2021",
    ],
    ["Der Kurs begann 2021.", null, null, "پروژه در سال ۲۰۲۰ شروع شد."],
    [
      "Die Sitzung dauerte drei Stunden.",
      null,
      null,
      "جلسه دو ساعت طول کشید.",
      "مدت",
      "drei Stunden",
    ],
    [
      "Sie interessiert sich an moderne Architektur.",
      "Sie interessiert sich für moderne Architektur.",
    ],
    ["Sie interessiert sich an freien Tagen für moderne Architektur.", null],
    [
      "Ich interessiere mich an Biologie.",
      "Ich interessiere mich für Biologie.",
    ],
    ["Dann kann sucht.", null, "suchen"],
    ["Dann kann er sucht.", "Dann kann er suchen."],
    [
      "Ich weiß nicht, was sollte ich machen.",
      "Ich weiß nicht, was ich machen sollte.",
    ],
  ],
];
// Start every response in a clean local profile. No prior answer, cloud write
// or remote grammar provider can influence the candidate shown by the app.
// The two engines are independent and run side by side.
async function verify([type, device]) {
  const browser = await type.launch();
  try {
    await Promise.all(
      bases.map(async (base, i) => {
        const lang = i ? "de" : "en";
        for (const [draft, correction, cue, plan, label, evidence] of samples[
          i
        ]) {
          const ctx = await browser.newContext({
            ...device,
            serviceWorkers: "block",
          });
          try {
            await ctx.route("**/*", (route) =>
              ["GET", "HEAD"].includes(route.request().method()) &&
              new URL(route.request().url()).origin === new URL(base).origin
                ? route.continue()
                : route.abort(),
            );
            const p = await ctx.newPage();
            p.setDefaultTimeout(20000);
            const errors = [];
            p.on("pageerror", (err) => errors.push(err.message));
            const r = await p.goto(
              new URL(
                "/practice?task=" +
                  lang +
                  ".c.001.cycle-202611042.transfer.writing&from=learning-path&level=A1",
                base,
              ).href,
              { waitUntil: "domcontentloaded" },
            );
            assert.equal(r.status(), 200);
            const editor = p.locator("#practice-response");
            // Never disclose a worked example before the learner's attempt.
            await expect(p.locator("[data-graph-relations]")).toHaveCount(0);
            if (plan) await p.locator("#practice-meaning").fill(plan);
            await editor.fill(draft);
            await p.locator(".task-panel form button[type=submit]").click();
            await expect(editor).toBeDisabled({ timeout: 15000 });
            await expect(editor).toHaveValue(draft);
            const result = p.locator(".lesson-result");
            await expect(result).toContainText("بدون نمره");
            if (cue)
              await expect(p.locator("[data-draft-hint]")).toContainText(cue);
            const proposed = p.locator(".correction-sentence");
            if (correction)
              await expect(proposed.first()).toHaveText(correction);
            else await expect(proposed).toHaveCount(0);
            if (
              correction &&
              /^(?:My supervisor|The model|The knowledge graph|Das Modell|Das Sprachmodell|Ich kann der)/u.test(
                draft,
              )
            ) {
              const details = p.locator(".lesson-feedback-details");
              await details.locator("summary").first().click();
              const evidenceList = details.locator("[data-graph-relations]");
              await expect(evidenceList).toBeVisible();
              await expect(evidenceList.locator("bdi").first()).toHaveAttribute(
                "dir",
                "ltr",
              );
              await expect(evidenceList).toContainText(/\p{Script=Arabic}/u);
              await expect(
                details.locator(
                  '[data-correction-section="rule"] > p[dir="rtl"]',
                ),
              ).toContainText(/\p{Script=Arabic}/u);
            }
            // A mismatch belongs to meaning review, outside the grammar verdict.
            // No date or duration may be silently substituted for the learner.
            if (plan) {
              const notes = p.locator("[data-meaning-kind]");
              await expect(notes).toHaveCount(label ? 1 : 0);
              if (label) {
                await expect(notes).toHaveAttribute(
                  "data-meaning-kind",
                  "time",
                );
                await expect(notes).toContainText(label);
                await expect(notes.locator(".meaning-evidence")).toHaveText(
                  evidence,
                );
                await expect(notes.locator(".meaning-option")).toHaveCount(0);
              }
            }
            assert.deepEqual(errors, []);
            console.log(lang, type.name(), draft, "passed");
          } finally {
            await ctx.close();
          }
        }
      }),
    );
  } finally {
    await browser.close();
  }
}
await Promise.all(
  [
    [webkit, devices["iPad Pro 11"]],
    [chromium, devices["Pixel 7"]],
  ].map(verify),
);
