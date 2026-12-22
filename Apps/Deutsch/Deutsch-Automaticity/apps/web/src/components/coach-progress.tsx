"use client";

import { useState } from "react";
import {
  coachBank,
  coachReport,
  currentQuestion,
  hint,
  savePracticeMinutes,
  type CoachState,
  type CoachSkill,
} from "@automaticity/learning-core/automaticity";

type Props = {
  state: CoachState;
  day: string;
  save: (change: () => CoachState) => boolean;
};
type Ratio = { matches: number; count: number };

const explanations: Record<CoachSkill["cause"], string> = {
  unknown: "هنوز شواهد کافی برای حدس علت نداریم.",
  knowledge: "شاید به مرور قاعده نیاز باشد.",
  retrieval: "بازیابی بدون راهنما را دوباره امتحان کنیم.",
  fluency:
    "شروع تایپ کمی زمان برد. از این زمان نمی‌توان دربارهٔ گفتار نتیجه گرفت.",
  lexical: "شاید انتخاب واژه به تمرین بیشتری نیاز داشته باشد.",
  transfer: "همین ساختار را در موقعیتی تازه دوباره امتحان کنیم.",
  slip: "ممکن است لغزشی گذرا بوده باشد.",
};

function safeGoal(value: string) {
  return value
    .replace(/\s+/gu, " ")
    .replace(/[\u202A-\u202E\u2066-\u2069]/gu, "")
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/[\\*_[\]()|~#!\x60]/gu, "\\$&");
}

function downloadReport(name: string, lines: string[]) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([lines.join("\n\n")], { type: "text/markdown;charset=utf-8" }),
  );
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function CoachProgress(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <details
      id="coach-report"
      data-report
      tabIndex={-1}
      className="ac-report"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        {props.state.language === "de"
          ? "Tagesbericht und Wochenvergleich"
          : "Daily report and weekly progress"}
      </summary>
      {open && <ReportBody key={props.day} {...props} />}
    </details>
  );
}

function ReportBody({ state, day, save }: Props) {
  const de = state.language === "de";
  const t = (german: string, english: string) => (de ? german : english);
  const r = coachReport(state, day, coachBank);
  const { week, baseline } = r;
  const question = currentQuestion(state, day, coachBank);
  const noData = t("Keine Daten", "No data");
  const ratio = ({ matches, count }: Ratio) =>
    count
      ? matches +
        "/" +
        count +
        " · " +
        ((matches * 100) / count).toLocaleString(de ? "de-DE" : "en-GB", {
          maximumFractionDigits: 1,
        }) +
        " %"
      : noData;
  const seconds = (value: number | null) =>
    value === null
      ? noData
      : `${(value / 1000).toLocaleString(de ? "de-DE" : "en-GB", {
          maximumFractionDigits: 2,
        })} s`;
  const stages = de
    ? ["Nicht gelernt", "Verstanden", "Abrufbar", "Anwendbar", "Automatisiert"]
    : ["Not learned", "Understood", "Retrievable", "Applicable", "Automatic"];
  const skills = r.skills.filter(
    (s) => s.due || s.independent || s.errors || s.stage,
  );
  const summary = (s: CoachSkill) =>
    [
      s.title,
      stages[s.stage],
      ...(r.exhausted.includes(s.skill)
        ? [
            t(
              "Alle Situationen geübt. Für den Transfer fehlt eine neue Aufgabe.",
              "All situations seen. Transfer needs a fresh task.",
            ),
          ]
        : []),
      ratio({ matches: s.matches, count: s.independent }),
      t("Fehler ", "Errors ") + s.errors,
      t("Wiederholung ", "Review ") + (s.due ?? "—"),
    ].join(" · ");
  const today = t("Heute", "Today");
  const title = t("Die letzten 7 Tage", "Last 7 days");
  const goal = t("Lernziel", "Goal");
  const items = [
    [
      t("Lernzeit", "Study time"),
      r.minutes === null ? noData : `${r.minutes} min`,
    ],
    [
      t(
        "Selbstständig richtig / gewertet",
        "Correct / assessed independent attempts",
      ),
      ratio({ matches: r.correct, count: r.independent }),
    ],
    [t("Mit Hilfe", "With help"), String(r.assisted)],
    [t("Zweite Versuche", "Retries"), String(r.retries)],
    [t("Ohne Wertung", "Unrated"), String(r.unrated)],
    [
      t("Aufnahmen mit Pausen", "Recordings including pauses"),
      seconds(r.recordingMs),
    ],
  ];
  const verbs = t("Übungen zur Verbposition", "Verb position exercises");
  const endings = t(
    "Übungen zu Artikeln und Endungen",
    "Article and ending exercises",
  );
  const start = `${t("Ausgangswert", "Baseline")} · ${baseline.day ?? "—"}`;
  const metrics = [
    [`${verbs} · 90 %`, ratio(week.verb)],
    [`${endings} · 85 %`, ratio(week.inflection)],
    [
      t(
        "Erster Tastendruck bei bekannten Aufgaben im Schnitt · unter 3 s",
        "Mean time to first keystroke on familiar tasks · under 3 s",
      ),
      `${seconds(r.latencyMs)} (n = ${r.latencyCount})`,
    ],
    [
      t("Freies Sprechen · 2 min", "Unscripted speech · 2 min"),
      t("Nicht gemessen", "Unmeasured"),
    ],
    [
      t("Wiederholte Fehler / Versuche", "Recurring errors / attempts"),
      ratio(week.repeated),
    ],
    [t("In den 7 Tagen davor", "Previous 7 days"), ratio(week.previous)],
  ];
  const initial =
    verbs +
    " " +
    ratio(baseline.verb) +
    " · " +
    endings +
    " " +
    ratio(baseline.inflection);
  const caveat = t(
    "Die Ziele dienen zur Orientierung. Die optionale Tippzeit misst keinen Sprechbeginn. Freies Sprechen wird nicht bewertet.",
    "Targets are suggestions. Optional typing times measure keyboard input only. Spontaneous speech remains ungraded.",
  );
  const practice = t("Geübte Themen", "Practised topics");
  const mistakes = t(
    "Häufigste bestätigte Fehler",
    "Most frequent confirmed errors",
  );
  const review = t(
    "Lernstand und nächste Wiederholung",
    "Progress and next review",
  );
  const schedule = t(
    "Wiederholung in der Sitzung, dann nach 1, 3, 7, 14 und 30 Tagen. Fehler verkürzen den Abstand.",
    "Review in this session, then after 1, 3, 7, 14 and 30 days. Errors shorten the interval.",
  );
  const next = `${t("Nächstes Ziel", "Next goal")} · ${r.next}`;
  const chunks = t("Redemittel", "Useful phrases");
  const words = t("Neue Wörter", "New words");
  const showHelp =
    question.phase === "retry" ||
    r.errors.some(({ task }) => task.id === question.task.id) ||
    r.phrases.includes(question.task.chunk) ||
    r.newWords.includes(
      [
        question.task.vocabulary.de,
        question.task.vocabulary.en,
        question.task.vocabulary.fa,
      ].join(" · "),
    );
  const [saved, setSaved] = useState(false);
  function download() {
    if (showHelp && !save(() => hint(state, day, question.task))) return;
    const entries = (pairs: string[][]) =>
      pairs.map(([label, value]) => `- ${label} · ${value}`).join("\n");
    downloadReport(`coach-${state.language}-${day}.md`, [
      `# ${today} · ${day}`,
      `${goal} · ${safeGoal(r.goal)}`,
      entries(items),
      `${practice} · ${r.topics.join(" · ") || "—"}`,
      `## ${mistakes}`,
      ...r.errors.flatMap(({ task, count }) => [
        `### ${task.title} × ${count}`,
        task.wrong,
        task.wrongFa,
        `→ ${task.answer}`,
        task.answerFa,
        task.whyFa,
      ]),
      `## ${chunks}`,
      ...r.phrases,
      `## ${words}`,
      "Deutsch · English · فارسی",
      ...r.newWords,
      `## ${title}`,
      caveat,
      entries(metrics),
      start,
      initial,
      `## ${review}`,
      schedule,
      ...skills.flatMap((s) => [summary(s), explanations[s.cause]]),
      next,
    ]);
  }
  function scores(rows: string[][]) {
    return (
      <dl className="ac-metrics">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <div dir="ltr" lang={state.language} className="ac-report-body">
      <h3>
        {today} · {day}
      </h3>
      <p>
        {goal} · <bdi>{r.goal}</bdi>
      </p>
      <p>
        {practice} · {r.topics.join(" · ") || "—"}
      </p>
      {scores(items)}
      <form
        className="ac-minutes"
        onSubmit={(event) => {
          event.preventDefault();
          const minutes = Number(
            new FormData(event.currentTarget).get("minutes"),
          );
          setSaved(save(() => savePracticeMinutes(state, day, minutes)));
        }}
      >
        <label>
          {t(
            "Tatsächliche Lernzeit heute in Minuten",
            "Actual study minutes today",
          )}
          <input
            type="number"
            name="minutes"
            min={1}
            max={1440}
            required
            defaultValue={r.minutes ?? ""}
            onChange={() => setSaved(false)}
          />
        </label>
        <button type="submit">{t("Zeit speichern", "Save time")}</button>
        <span role="status">{saved ? t("Gespeichert", "Saved") : ""}</span>
      </form>
      {r.errors.length > 0 && (
        <>
          <h4>{mistakes}</h4>
          <ol className="ac-skill-list">
            {r.errors.map(({ task, count }) => (
              <li key={task.id}>
                {task.title} × {count}
              </li>
            ))}
          </ol>
        </>
      )}
      {!showHelp && r.phrases.length > 0 && (
        <>
          <h4>{chunks}</h4>
          <ul className="ac-skill-list">
            {r.phrases.map((chunk) => (
              <li key={chunk}>{chunk}</li>
            ))}
          </ul>
        </>
      )}
      {!showHelp && r.newWords.length > 0 && (
        <>
          <h4>
            {words} · Deutsch | English |{" "}
            <bdi lang="fa" dir="rtl">
              فارسی
            </bdi>
          </h4>
          <ul className="ac-skill-list">
            {r.newWords.map((word) => {
              const [german, english, persian] = word.split(" · ");
              return (
                <li key={word}>
                  <span lang="de">{german}</span> |{" "}
                  <span lang="en">{english}</span> |{" "}
                  <bdi lang="fa" dir="rtl">
                    {persian}
                  </bdi>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <h3>{title}</h3>
      <p className="ac-help">{caveat}</p>
      {scores(metrics)}
      <h4>{start}</h4>
      <p>{initial}</p>
      <h3>{review}</h3>
      <p className="ac-help">{schedule}</p>
      <ul className="ac-skill-list">
        {skills.map((s) => (
          <li key={s.skill}>
            {summary(s)}
            <p dir="rtl" lang="fa">
              {explanations[s.cause]}
            </p>
          </li>
        ))}
      </ul>
      <strong>{next}</strong>
      <p className="ac-help">
        {t(
          "Die Markdown-Datei enthält Korrekturen und lässt sich in Notion importieren. Es wird nichts gesendet.",
          "The Markdown file includes corrections and can be imported into Notion. Nothing is sent.",
        )}
      </p>
      {showHelp && (
        <p className="ac-help">
          {t(
            "Der Download enthält Hinweise zur laufenden Aufgabe und zählt als Hilfe.",
            "The download includes clues to the current task and counts as help.",
          )}
        </p>
      )}
      <button
        className="ac-download"
        type="button"
        data-download
        onClick={download}
      >
        {t("Bericht herunterladen", "Download report")} (.md)
      </button>
    </div>
  );
}
