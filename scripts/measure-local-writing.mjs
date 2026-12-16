// Run with Node. Pass an optional previously built text.js for a paired comparison.
// This measures exact output on small constructed examples, not human proficiency.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { pathToFileURL } from "node:url";
import { performance } from "node:perf_hooks";
import assert from "node:assert/strict";
export const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
// Each prompt has one proposed minimal edit. Its corrected counterpart is
// separately assessed as a negative control. No sentence goes into the trainer.
export const cases = {
  en: [
    [
      "I go to shcool every day.|shcool|school",
      "He work in a shop.|work|works",
      "My sister is good in playing chess.|good in|good at",
      "She is a engineer.|a engineer|an engineer",
    ],
    [
      "We arrived yesteday.|yesteday|yesterday",
      "She didn't went to the station.|went|go",
      "I bought a orange on my way home.|a orange|an orange",
      "He has wrote a letter to his grandmother.|wrote|written",
    ],
    [
      "We are interested on learning Spanish.|interested on|interested in",
      "She can drives home alone.|drives|drive",
      "I have an appointmnet at nine.|appointmnet|appointment",
      "I look forward to meet your parents.|meet|meeting",
    ],
    [
      "The decision depends of the budget.|depends of|depends on",
      "We discussed the advantages and disadvantgaes of moving.|disadvantgaes|disadvantages",
      "Despite of the storm, the team arrived on time.|Despite of|Despite",
      "I wish I would know the answer.|would know|knew",
    ],
    [
      "Had they took my advice, they would have avoided the loss.|took|taken",
      "The committee had chose a different approach.|chose|chosen",
      "We lack sufficent evidence to justify an exception.|sufficent|sufficient",
      "There is a strong link among the two indicators.|among|between",
    ],
    [
      "The author may have drew the wrong conclusion.|drew|drawn",
      "Although the evidence is limited, the argumet seems plausible.|argumet|argument",
      "Had she wrote the report earlier, we could have responded.|wrote|written",
      "The analysis fails to take into account for the varying costs.|account for|account",
    ],
  ],
  de: [
    [
      "Ich habe einen Bruedr.|Bruedr|Bruder",
      "Ich gehen oft ins Kino.|gehen|gehe",
      "Sie fährt mit die Bahn.|mit die|mit der",
      "Ich möchte ein Kaffee.|ein Kaffee|einen Kaffee",
    ],
    [
      "Wir haben gesterrn zusammen gelernt.|gesterrn|gestern",
      "Er fährt mit dem Auto zu die Schule.|zu die|zur",
      "Heute wir fahren nach Wien.|wir fahren|fahren wir",
      "Ich habe gestern nach Berlin gefahren.|habe|bin",
    ],
    [
      "Sie lernt Deutsch, weil sie ist neu hier.|ist neu hier|neu hier ist",
      "Ich interessiere mich an Geschichte.|mich an|mich für",
      "Ich habe meine Hausaufgben vergessen.|Hausaufgben|Hausaufgaben",
      "Ich freue mich für das kommende Wochenende.|für|auf",
    ],
    [
      "Die Entscheidung hängt von die Zustimmung ab.|von die|von der",
      "Die Frau, der hier arbeitet, kommt aus Wien.|der hier|die hier",
      "Wir müssen die Ergebnise sorgfältig vergleichen.|Ergebnise|Ergebnisse",
      "Es ist wichtig, die Folgen berücksichtigen.|Folgen berücksichtigen|Folgen zu berücksichtigen",
    ],
    [
      "Die Ergebnisse sprechen gegen dem Vorschlag.|gegen dem|gegen den",
      "Der Bericht enthält eine ausführliche Begrüdung für diese Entscheidung.|Begrüdung|Begründung",
      "Es ist klar, dass wir sollten handeln.|sollten handeln|handeln sollten",
      "Trotz des Regens, blieben wir draußen.|Regens,|Regens",
    ],
    [
      "Hätte ich früher angekommen, hätte ich noch eingreifen können.|Hätte|Wäre",
      "Die Behauptung steht im Widerspruch mit den Daten.|Widerspruch mit|Widerspruch zu",
      "Die Schlussfolgerung beruht auf einer falschen Annhame.|Annhame|Annahme",
      "Je genauer wir hinsahen, umso wir entdeckten mehr.|umso wir entdeckten mehr|umso mehr entdeckten wir",
    ],
  ],
};
export function expand(row) {
  const [wrong, from, to] = row.split("|");
  assert.ok(wrong.includes(from));
  return [wrong, wrong.replace(from, to)];
}
export function perturb(text) {
  const w = [...text.matchAll(/\b[a-zA-ZäöüÄÖÜß]{6,}\b/gu)].sort(
    (a, b) => b[0].length - a[0].length,
  )[0];
  if (!w) return;
  const middle = w.index + Math.floor(w[0].length / 2);
  if (text[middle] === text[middle + 1]) return;
  return (
    text.slice(0, middle) +
    text[middle + 1] +
    text[middle] +
    text.slice(middle + 2)
  );
}
// A second set written after freezing the model. Includes errors outside
// the covered patterns. Don't tune on these and still call the set unseen.
const additional = {
  en: [
    [
      "My mother have a red car.|have|has",
      "I work in a restuarant.|restuarant|restaurant",
      "He is eight year old.|year|years",
      "She lives in a small vllage.|vllage|village",
    ],
    [
      "They was at the bus stop.|was|were",
      "Did you saw my keys?|saw|see",
      "I went to the libary after lunch.|libary|library",
      "My parents arrived in Friday.|in Friday|on Friday",
    ],
    [
      "She is afraid from spiders.|afraid from|afraid of",
      "I enjoy to swim in the sea.|to swim|swimming",
      "We needed more informaiton about the trip.|informaiton|information",
      "I live here since 2019.|live|have lived",
    ],
    [
      "He may visits us tomorrow.|visits|visit",
      "The decision was particularly importnat for us.|importnat|important",
      "Our plan depends of their cooperation.|depends of|depends on",
      "She suggested me to wait outside.|suggested me to|suggested that I",
    ],
    [
      "The team could have took a different route.|took|taken",
      "Despite of the evidence, they refused to act.|Despite of|Despite",
      "The proposal raises a fundamental quesiton.|quesiton|question",
      "Rarely we encounter such resistance.|we encounter|do we encounter",
    ],
    [
      "Had they spoke sooner, we might have reconsidered.|spoke|spoken",
      "The proposal requires a careful assessmnet of risk.|assessmnet|assessment",
      "The findings may have gave rise to speculation.|gave|given",
      "Not until Friday he acknowledged the discrepancy.|he acknowledged|did he acknowledge",
    ],
  ],
  de: [
    [
      "Ich sein aus Bonn.|sein|bin",
      "Ich kaufe ein Apfel.|ein Apfel|einen Apfel",
      "Ich suche die Bibilothek.|Bibilothek|Bibliothek",
      "Wir lernen Detsuch.|Detsuch|Deutsch",
    ],
    [
      "Morgen ich gehe ins Kino.|ich gehe|gehe ich",
      "Ich gehe mit er zum Arzt.|mit er|mit ihm",
      "Sie hat einen Temrin beim Arzt.|Temrin|Termin",
      "Wir hat keine Zeit.|hat|haben",
    ],
    [
      "Er kommt später, weil er hat Hunger.|hat Hunger|Hunger hat",
      "Sie fährt mit die Straßenbahn.|mit die|mit der",
      "Die Nachircht war wichtig.|Nachircht|Nachricht",
      "Ich lerne Deutsch seit zwei Jahr.|Jahr|Jahren",
    ],
    [
      "Die Frau, der dort wohnt, ist Ärztin.|der dort|die dort",
      "Ich interessiere mich an Literatur.|mich an|mich für",
      "Wir sollten die Möglcihkeiten prüfen.|Möglcihkeiten|Möglichkeiten",
      "Ich habe vergessen das Fenster zu schließen.|vergessen das|vergessen, das",
    ],
    [
      "Ich bezweifle, dass wir können kommen.|können kommen|kommen können",
      "Die Entscheidung ist von die Entwicklung abhängig.|von die|von der",
      "Der Bericht enthält mehrere Widersrpüche.|Widersrpüche|Widersprüche",
      "Obwohl es regnete, wir gingen spazieren.|wir gingen|gingen wir",
    ],
    [
      "Hätte ich früher angekommen, hätte ich das noch verhindern können.|Hätte|Wäre",
      "Die Ergebnisse stehen gegen dem Beschluss.|gegen dem|gegen den",
      "Der Vergleich erfordert eine genaue Untersuhcung.|Untersuhcung|Untersuchung",
      "Wäre das Ziel klar gewesen, wir hätten früher reagiert.|wir hätten|hätten wir",
    ],
  ],
};

// Optional WRITING_CORPUS points to the same TSV snapshot as the trainer.
// Only the excluded IDs are used. The untouched originals are not a gold
// standard. Report alert counts separately from recovery of character swaps.
function withheld(directory, language, check) {
  const code = language === "en" ? "eng" : "deu";
  const data = readFileSync(resolve(directory, code + "_sentences.tsv"), "utf8")
    .split("\n")
    .filter((r) => parseInt(r, 10) % 23 === 0);
  const seen = new Set();
  let alerts = 0,
    k = 0,
    exact = 0,
    other = 0;
  for (let i = 0; i < 20000; i++) {
    const text = data[Math.floor((i * data.length) / 20000)]
      .split("\t")[2]
      ?.trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    if (check(text)) alerts++;
    const bad = perturb(text);
    if (i % 3 === 0 && bad && text.includes(" ") && k < 2000) {
      k++;
      const pred = check(bad);
      if (pred === text) exact++;
      else if (pred) other++;
    }
  }
  console.log(
    "withheld",
    JSON.stringify({ language, n: seen.size, alerts, k, exact, other }),
  );
}
function run(file) {
  const box = {};
  runInNewContext(readFileSync(file, "utf8"), box);
  const core = box.AutomaticityText;
  for (const language of ["en", "de"]) {
    const project =
      language === "en"
        ? "English/English-Automaticity"
        : "Deutsch/Deutsch-Automaticity";
    const pack = JSON.parse(
      readFileSync(
        new URL(
          "../Apps/" +
            project +
            "/apps/web/public/learning-core/curriculum-" +
            language +
            ".json",
          import.meta.url,
        ),
      ),
    );
    const check = (response) => {
      const r = core.buildCorrectionFeedback({
        language,
        response,
        openWriting: true,
        verdict: "not_assessed",
      });
      assert.equal(r.verdict, "not_assessed");
      assert.equal(r.response, response.trim());
      return r.correction;
    };
    const first = performance.now();
    check(
      language === "en"
        ? "They spent the weekend together."
        : "Wir verbringen das Wochenende zusammen.",
    );
    console.log(
      language,
      "first call ms",
      (performance.now() - first).toFixed(2),
    );
    const all = new Set(),
      controlAlerts = [];
    for (const [i, level] of levels.entries()) {
      const fixed = cases[language][i].map(expand);
      const forms = [
        ...new Set(
          pack.units
            .filter((u) => u.level === level)
            .flatMap((u) => [
              ...u.examples,
              ...u.tasks.flatMap((t) => t.acceptedAnswers),
            ]),
        ).values(),
      ].filter(Boolean);
      const extra = [];
      for (const good of forms) {
        if (!all.has(good)) {
          all.add(good);
          const correction = check(good);
          if (correction) controlAlerts.push([good, correction]);
        }
        const bad = perturb(good);
        if (bad && good.includes(" ") && extra.length < 30)
          extra.push([bad, good]);
      }
      const stats = (list) => {
        const m = { n: list.length, exact: 0, other: 0, cleanChanges: 0 };
        for (const [bad, ok] of list) {
          const r = check(bad);
          if (r === ok) m.exact++;
          else if (r) m.other++;
          if (check(ok)) m.cleanChanges++;
          if (process.env.WRITING_DETAILS && r !== ok)
            console.log(language, level, bad, "=>", r);
        }
        return m;
      };
      const times = [];
      for (let repeat = 0; repeat < 40; repeat++)
        for (const [bad, good] of fixed)
          for (const text of [bad, good]) {
            const t = performance.now();
            check(text);
            times.push(performance.now() - t);
          }
      times.sort((a, b) => a - b);
      console.log(
        JSON.stringify({
          language,
          level,
          curated: stats(fixed),
          additional: stats(additional[language][i].map(expand)),
          transpositions: stats(extra),
          p50: times[160].toFixed(3),
          p95: times[303].toFixed(3),
        }),
      );
    }
    console.log(
      language,
      "unique curriculum forms",
      all.size,
      "changed",
      controlAlerts.length,
      controlAlerts.slice(0, 7),
    );
    if (controlAlerts.length) process.exitCode = 1;
    if (process.env.WRITING_CORPUS)
      withheld(process.env.WRITING_CORPUS, language, check);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  run(
    process.argv[2] ||
      new URL("../shared/learning-core/browser/text.js", import.meta.url),
  );
