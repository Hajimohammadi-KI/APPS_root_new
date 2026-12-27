import { readFile, writeFile, copyFile, mkdir } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { loadRepresentativeRuntime } from "./lib/representative-model-candidate";
import { deriveAssessmentCoverage } from "./lib/assessment-readiness";
import {
  parseReviewLedger,
  validateReleaseReviews,
} from "./lib/automaticity-release-reviews";
import { activePracticeTasks } from "../shared/learning-core/src/automaticity/curriculum";
import { missingGrammarScopeFiles } from "./lib/installed-coverage";
import { personalStudyReadiness } from "./lib/personal-study-setup";

const root = resolve(import.meta.dir, ".."),
  runtime = await loadRepresentativeRuntime(root);
const ledgerPath = resolve(root, "docs/automaticity-release-reviews.json");
let ledger;
try {
  ledger = JSON.parse(await readFile(ledgerPath, "utf8"));
} catch (error) {
  if ((error as { code?: string }).code !== "ENOENT") throw error;
  ledger = { schemaVersion: 1, reviews: [] };
  await writeFile(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", {
    flag: "wx",
  });
}
const reviews = parseReviewLedger(ledger);
const cells = deriveAssessmentCoverage(runtime.packs, reviews);
const verified = await validateReleaseReviews(
  root,
  cells,
  new Map(runtime.packs.map((pack) => [pack.language, pack])),
  reviews,
);
async function save(relative: string, contents: string) {
  const path = resolve(root, relative);
  try {
    const old = await readFile(path, "utf8");
    if (old === contents) return;
    const backup = resolve(
      root,
      "backups/language-assessment-20261003/generated",
      relative,
    );
    await mkdir(dirname(backup), { recursive: true });
    try {
      await copyFile(path, backup, 1);
    } catch (error) {
      if ((error as { code?: string }).code !== "EEXIST") throw error;
    }
  } catch (error) {
    if ((error as { code?: string }).code !== "ENOENT") throw error;
  }
  await writeFile(path, contents);
}
const report = {
  schemaVersion: 1,
  cells,
  summary: {
    constructions: runtime.packs.reduce((n, pack) => n + pack.units.length, 0),
    cells: cells.length,
    reviewed: verified.reviewedCells,
    releaseEligible: verified.evaluatorApprovedCells,
  },
};
const missingExpandedScopeFiles = await missingGrammarScopeFiles(root);
await save(
  "docs/automaticity-coverage.json",
  JSON.stringify(report, null, 2) + "\n",
);
await save(
  "docs/automaticity-coverage-backlog.json",
  JSON.stringify(
    cells.filter((cell) => !cell.releaseEligible),
    null,
    2,
  ) + "\n",
);
const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );
for (const pack of runtime.packs) {
  const app =
    pack.language === "en"
      ? "Apps/English/English-Automaticity"
      : "Apps/Deutsch/Deutsch-Automaticity";
  const units = pack.units.map((unit) => ({
    id: unit.id,
    title: unit.title,
    level: unit.level,
    modes: (["writing", "speaking"] as const).map((modality) => {
      const tasks = activePracticeTasks(unit).filter(
        (task) => task.modality === modality,
      );
      const approved = new Set(
        cells
          .filter(
            (cell) =>
              cell.constructionId === unit.id &&
              cell.modality === modality &&
              cell.releaseEligible,
          )
          .flatMap((cell) => cell.taskIds),
      );
      return {
        modality,
        tasks: tasks.length,
        contentReviewed: tasks.filter(
          (task) => task.contentReview === "human_reviewed",
        ).length,
        evaluatorApproved: tasks.filter((task) => approved.has(task.id)).length,
      };
    }),
  }));
  const selectedCycleReviewLinks = pack.units
    .filter((unit) => unit.learningCycle)
    .map((unit) => ({
      unitId: unit.id,
      title: unit.title,
      level: unit.level,
      url: `/learning-core/content-review.html?unit=${unit.id}&focus=cycle`,
    }));
  const contentReviewedTasks = units.reduce(
    (sum, unit) =>
      sum + unit.modes.reduce((n, mode) => n + mode.contentReviewed, 0),
    0,
  );
  const evaluatorApprovedTasks = units.reduce(
    (sum, unit) =>
      sum + unit.modes.reduce((n, mode) => n + mode.evaluatorApproved, 0),
    0,
  );
  const reviewReadiness = {
    status: "awaiting_human_evidence",
    contentReviewedTasks,
    evaluatorApprovedTasks,
    missingExpandedScopeFiles,
    selectedCycleReviewLinks,
  };
  const data = {
    language: pack.language,
    contentVersion: pack.version,
    units,
    reviewReadiness,
    personalStudyPreparation: personalStudyReadiness(),
  };
  await save(
    `${app}/apps/web/public/assessment-readiness.json`,
    JSON.stringify(data, null, 2) + "\n",
  );
  // Reviewer instructions belong to this curriculum, independent of the
  // learner's support language. Keep every link inside the existing staff gate.
  const text = (english: string, german: string) =>
    pack.language === "de" ? german : english;
  const title = text("English lesson review", "Deutschlektionen prüfen");
  const heading = text("Review a lesson", "Eine Lektion prüfen");
  const study = text("Prepare the writing study", "Schreibstudie vorbereiten");
  const reportHeading = text(
    "Writing and speaking by topic",
    "Schreiben und Sprechen nach Thema",
  );
  const links = selectedCycleReviewLinks
    .map(
      (link) =>
        `<li><a href="${escape(link.url)}"><strong>${escape(link.level)}</strong><span>${escape(link.title)}</span></a></li>`,
    )
    .join("");
  const directions = [
    text(
      "Open a lesson below. Enter your name, role and qualifications. Check the goals and the exercises against a reliable grammar reference. Record specific examples.",
      "Öffne eine Lektion und gib deinen Namen, deine Rolle und deine Qualifikation an. Prüfe die Lernziele und Aufgaben anhand einer verlässlichen Grammatik. Notiere konkrete Beispiele.",
    ),
    text(
      "Use the seven steps to report issues. Before approving a topic, check all its active writing and speaking tasks, including the additional tasks.",
      "Melde Probleme aus den sieben Schritten. Prüfe vor der Freigabe eines Themas alle aktiven Schreib- und Sprechaufgaben, auch die zusätzlichen Aufgaben.",
    ),
    text(
      "Download the JSON file and return it privately to the app owner. The draft stays in this browser. Downloading the file sends and publishes nothing.",
      "Lade die JSON-Datei herunter und gib sie vertraulich an die für die App verantwortliche Person weiter. Der Entwurf bleibt in diesem Browser. Beim Download wird nichts verschickt oder veröffentlicht.",
    ),
  ];
  // Keep the four study windows and consent requirements distinct from the
  // review of a lesson. Never embed an answer, future task or real observation.
  const phases = [
    text("Before practice", "Vor dem Üben"),
    text("After practice", "Nach dem Üben"),
    text("Day 7", "Tag 7"),
    text("Day 30", "Tag 30"),
  ];
  const descriptions = [
    text(
      "Record the learner’s starting point and prior practice.",
      "Halte den Ausgangsstand und die bisherigen Übungen fest.",
    ),
    text(
      "Use a different form with a new situation and prompt.",
      "Nutze einen anderen Bogen mit einer neuen Situation und Aufgabe.",
    ),
    text(
      "Give the next unseen form in the agreed time window after the course ends.",
      "Gib den nächsten unbekannten Bogen im vereinbarten Zeitfenster nach Kursende aus.",
    ),
    text(
      "Give the final form. Include the day 7 test and any practice since then when interpreting the result.",
      "Gib den letzten Bogen aus. Berücksichtige bei der Auswertung den Test an Tag 7 und alle Übungen seitdem.",
    ),
  ];
  const guide = `<section class="guide" aria-labelledby="review">
    <h2 id="review">${heading}</h2>
    <ol>${directions.map((line) => `<li>${line}</li>`).join("")}</ol>
    <ul class="cycles">${links}</ul>
    <p>${text("To evaluate correction accuracy, two independent reviewers must assess a separate set of previously unseen answers.", "Für die Prüfung der Korrekturgenauigkeit müssen zwei unabhängige Prüfpersonen einen gesonderten Satz bisher unbekannter Antworten beurteilen.")}</p>
  </section>`;
  const prep = `<section aria-labelledby="study">
    <h2 id="study">${study}</h2>
    <p>${text("There is no active study and no observations have been recorded. This study covers writing only.", "Es gibt keine aktive Studie. Bisher liegen keine Beobachtungen vor. Die Studie betrifft nur das Schreiben.")}</p>
    <details><summary>${text("Study protocol", "Studienablauf")}</summary>
      <p>${text("Prepare four private, unseen forms and have them reviewed for grammar, meaning and fit to the situation. Obtain separate consent and assign a participant code. Finalise the plan before starting. Start only after the task bank has been reviewed.", "Bereite vier vertrauliche, bisher unbekannte Bögen vor. Lass Grammatik, Bedeutung und Angemessenheit für die Situation prüfen. Hole eine gesonderte Einwilligung ein und vergib ein Pseudonym. Lege den Plan verbindlich fest. Beginne erst nach Prüfung der Aufgabenbank.")}</p>
      <ol>${phases.map((phase, i) => `<li><strong>${phase}</strong> — ${descriptions[i]}</li>`).join("")}</ol>
      <p>${text("Release only the form that is due. A teacher must confirm the timing because the device clock alone is insufficient. Keep the first answer alongside any feedback. Record help, practice between tests and absences. Obtain separate consent before sharing results or recordings.", "Gib nur den jeweils fälligen Bogen aus. Eine Lehrkraft muss den Zeitpunkt bestätigen, da die Geräteuhr allein nicht ausreicht. Bewahre die erste Antwort zusammen mit dem Feedback auf. Dokumentiere Hilfen, Übungen zwischen den Tests und Fehlzeiten. Hole vor der Weitergabe von Ergebnissen oder Aufnahmen eine gesonderte Einwilligung ein.")}</p>
      <p>${text("A single learner’s progress cannot establish a general or causal effect. No mastery is awarded automatically. Writing results do not measure speaking ability.", "Der Fortschritt einer einzelnen Person belegt keine allgemeine Wirkung oder Ursache. Es gibt keine automatische Bestätigung der Beherrschung. Ergebnisse beim Schreiben sagen nichts über die Sprechleistung aus.")}</p>
    </details>
  </section>`;
  // Report only the counts derived above. A completed exercise never
  // substitutes for a human review of content or of the assessment method.
  const scope = missingExpandedScopeFiles.length
    ? text(
        `${missingExpandedScopeFiles.length} scope files are missing. Checking installed tasks cannot clear the whole curriculum.`,
        `${missingExpandedScopeFiles.length} Dateien zum Prüfbereich fehlen. Die Prüfung installierter Aufgaben reicht nicht für die Freigabe des gesamten Lehrplans aus.`,
      )
    : text(
        "The scope files are present. Independent review is still required.",
        "Die Unterlagen zum Prüfbereich liegen vor. Eine unabhängige Prüfung steht noch aus.",
      );
  const inventory = units
    .map((unit) => {
      const modes = unit.modes
        .map((mode) => {
          const label =
            mode.modality === "writing"
              ? text("Writing", "Schreiben")
              : text("Speaking", "Sprechen");
          if (!mode.tasks)
            return `<p><strong>${label}</strong> — ${text("No active tasks.", "Keine aktiven Aufgaben.")}</p>`;
          return `<p><strong>${label}</strong> — ${text(`Active tasks ${mode.tasks}. Content reviewed ${mode.contentReviewed}. Assessment method approved ${mode.evaluatorApproved}.`, `Aktive Aufgaben ${mode.tasks}. Inhalt geprüft ${mode.contentReviewed}. Bewertungsverfahren freigegeben ${mode.evaluatorApproved}.`)}</p>`;
        })
        .join("");
      return `<article><details><summary>${escape(unit.level + " · " + unit.title)}</summary>${modes}<small>${escape(unit.id)}</small></details></article>`;
    })
    .join("\n");
  // Compact links stay usable on mobile and retain the original staff guard.
  const html = `<!doctype html><html lang="${pack.language}" dir="ltr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><script defer src="/learning-core/staff-guard.js"></script>
<title>${title}</title><style>
*{box-sizing:border-box}body{margin:0;background:#f8f8f2;color:#123442;font:16px/1.55 system-ui,sans-serif}
main{max-width:976px;margin:auto;padding:16px clamp(14px,3vw,32px) 48px;overflow-wrap:anywhere}
nav{display:flex;flex-wrap:wrap;gap:0 20px}a{color:#006052;text-underline-offset:3px}
nav a,summary,.cycles a{min-height:44px;padding:10px 0}
a:focus-visible,summary:focus-visible{outline:3px solid #1855a1;outline-offset:3px}
h1,h2{line-height:1.25}h1{font-size:clamp(1.55rem,4vw,2rem);margin:.65em 0 .25em}h2{font-size:1.19rem;margin:0 0 12px}
section{margin-top:20px;border-top:1px solid #ccdcd5;padding-top:18px}
.guide{background:white;border:1px solid #ccded7;border-radius:16px;padding:clamp(14px,3vw,24px)}
p,ol{max-width:78ch;margin:8px 0 12px}ol{padding-left:24px}li+li{margin-top:8px}
small,.meta{color:#455d66}summary{cursor:pointer;font-weight:650;color:#005d52}
article{border-top:1px solid #d5e0dc;padding:4px 0}article p{margin:4px 0}
.cycles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px;padding:0;list-style:none;margin:20px 0}
.cycles li{margin:0}.cycles a{display:flex;gap:10px;height:100%;align-items:center;background:#e6f4ee;padding:10px 12px;border-radius:9px}
.cycles a:hover{background:#d6eee4}.cycles strong{flex:none}.cycles span{min-width:0}
</style></head>
<body><main><nav aria-label="${text("Review navigation", "Navigation zur Prüfung")}">
<a href="/staff">${text("Staff menu", "Menü für Lehrkräfte")}</a>
<a href="#topics">${text("All topics", "Alle Themen")}</a>
<a href="#study">${study}</a>
<a href="/practice">${text("Back to practice", "Zurück zum Üben")}</a>
<a href="/microphone-check.html">${text("Microphone check", "Mikrofon testen")}</a>
</nav>
<h1>${title}</h1>
<p class="meta">${units.length} ${text("topics", "Themen")} · ${text("Content version", "Inhaltsversion")} ${escape(pack.version)}</p>
${guide}${prep}
<section aria-labelledby="topics"><h2 id="topics">${reportHeading}</h2>
<p>${text(`Tasks with reviewed content ${contentReviewedTasks}. Tasks with an approved assessment method ${evaluatorApprovedTasks}. Zero means no approval has been recorded.`, `Aufgaben mit geprüftem Inhalt ${contentReviewedTasks}. Aufgaben mit freigegebenem Bewertungsverfahren ${evaluatorApprovedTasks}. Null bedeutet, dass keine Freigabe vorliegt.`)}</p>
<p>${text("For speaking, compare the original recording with an accurate transcript. A transcript alone cannot establish pronunciation or fluency. General feedback and self-assessment do not demonstrate 90% accuracy.", "Vergleiche bei Sprechaufgaben die Originalaufnahme mit einer genauen Abschrift. Die Abschrift allein belegt weder Aussprache noch Sprechflüssigkeit. Allgemeine Hinweise und Selbsteinschätzungen belegen keine Genauigkeit von 90 %.")}</p>
<p class="meta">${scope}</p>${inventory}</section>
</main></body></html>\n`;
  await save(`${app}/apps/web/public/assessment-readiness.html`, html);
}
console.log(JSON.stringify(report.summary));
