"use client";

import { personalReportLines } from "./personal-check";
import { useState } from "react";
import {
  addDays,
  coachBank,
  coachDay,
  coachReport,
  currentQuestion,
  hint,
  independentCoachAttemptIds,
  savePracticeMinutes,
  sessionProgress,
  type CoachState,
  type CoachSkill,
} from "@automaticity/learning-core/automaticity";

type Props = {
  state: CoachState;
  day: string;
  save: (change: () => CoachState) => boolean;
  finalStage?: boolean;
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

function clock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

function practiceWeek(state: CoachState, day: string) {
  const attempts = state.training?.attempts ?? [];
  const assessed = independentCoachAttemptIds(
    coachBank.filter((task) => task.language === state.language),
    attempts,
    day,
  );
  const progress = sessionProgress(state, day);
  const rows = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(day, index - 6);
    // Historical plans cannot be reconstructed from today's preferences.
    const known = date === day || Boolean(state.days[date]);
    const planned = known
      ? coachDay(state, date).blocks.reduce(
          (sum, block) => sum + block[1] * 60,
          0,
        )
      : 0;
    const tracked =
      date === day
        ? progress.total
        : known
          ? sessionProgress(state, date).total
          : 0;
    const records = attempts.filter((a) => a.day === date);
    const graded = records.filter((a) => assessed.has(a.id));
    const correct = graded.filter((a) => a.outcome === "match").length;
    return {
      date,
      planned,
      time: known ? clock(tracked) : "—",
      attempts: records.length,
      score: graded.length ? `${correct}/${graded.length}` : "—",
    };
  });
  const today = rows[6];
  return {
    rows,
    daily: `${clock(progress.total)} / ${clock(today?.planned ?? 0)}`,
    weekly: `${clock(progress.weeklySeconds)} / ${clock(rows.reduce((sum, row) => sum + row.planned, 0))}`,
    attempts: today?.attempts ?? 0,
  };
}

export function CoachProgress(props: Props) {
  return (
    <ReportDisclosure
      key={props.finalStage ? "final" : "practice"}
      {...props}
    />
  );
}

function ReportDisclosure(props: Props) {
  const [open, setOpen] = useState(props.finalStage ?? false);
  return (
    <details
      id="coach-report"
      data-report
      open={open}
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

function ReportBody({ state, day, save, finalStage }: Props) {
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
              "Alle Situationen geübt. Beim nächsten Termin wiederholen.",
              "All situations seen. Review again when due.",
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
  const history = practiceWeek(state, day);
  const times = t(
    "Gespeicherte Zeit / Plan (min:s)",
    "Saved time / plan (min:s)",
  );
  const totals = t("Versuche", "Attempts");
  const explanation = t(
    "Der Timer zählt die Zeit im Vordergrund, auch kurze Denkpausen. Der Wochenplan umfasst heute und die gespeicherten Tagespläne der letzten sechs Tage. Manuelle Angaben bleiben getrennt.",
    "The timer counts foreground time, including brief pauses. The weekly plan includes today and saved plans from the past six days. Manual entries stay separate.",
  );
  const dailySummary = [
    [times, history.daily],
    [totals, String(history.attempts)],
    [
      t(
        "Selbstständig richtig / gewertet",
        "Correct / assessed independent attempts",
      ),
      ratio({ matches: r.correct, count: r.independent }),
    ],
    [
      t("Manuell eingetragene Lernzeit", "Manually logged study time"),
      r.minutes === null ? noData : `${r.minutes} min`,
    ],
  ];
  const columns = [
    t("Datum", "Date"),
    t("Timer", "Timer"),
    totals,
    t("Richtig / gewertet", "Correct / assessed"),
  ];
  const independence = t(
    "Die letzte Spalte zählt nur selbstständige, bewertbare Antworten.",
    "The last column counts only assessable independent answers.",
  );
  const items = [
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
  // The screen and downloaded report share observed denominators and active days.
  const windows = ([7, 30] as const).map((days) => {
    const span = days === 7 ? r.windows.week : r.windows.month;
    return [
      t(`Eigenständig · ${days} Tage`, `Independent · ${days} days`),
      ratio(span) +
        " · " +
        span.days +
        t(" Übungstage", " active days") +
        " · " +
        span.transfers +
        t(" richtige Transfers", " correct transfers"),
    ];
  });
  const metrics = [
    ...windows,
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
  const next = `${t("Ziel für morgen", "Tomorrow’s goal")} · ${r.next}`;
  const due = skills.flatMap((s) => (s.due ? [s.due] : [])).sort()[0];
  const dueText = !due
    ? t("Noch kein Termin", "Not scheduled yet")
    : due <= day
      ? finalStage
        ? t("Fällig · in der nächsten Einheit", "Due · next session")
        : `${today} · ${day}`
      : due;
  const nextReview = `${t("Nächste Wiederholung", "Next review")} · ${dueText}`;
  const chunks = t("Redemittel", "Useful phrases");
  const words = t("Neue Wörter", "New words");
  const showHelp =
    !finalStage &&
    (question.phase === "retry" ||
      r.errors.some(({ task }) => task.id === question.task.id) ||
      r.phrases.includes(question.task.chunk) ||
      r.newWords.includes(
        [
          question.task.vocabulary.de,
          question.task.vocabulary.en,
          question.task.vocabulary.fa,
        ].join(" · "),
      ));
  const [saved, setSaved] = useState(false);
  function download() {
    if (showHelp && !save(() => hint(state, day, question.task))) return;
    const entries = (pairs: string[][]) =>
      pairs.map(([label, value]) => `- ${label} · ${value}`).join("\n");
    downloadReport(`coach-${state.language}-${day}.md`, [
      `# ${today} · ${day}`,
      `${goal} · ${safeGoal(r.goal)}`,
      entries(dailySummary),
      next,
      nextReview,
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
      `${times} · ${history.weekly}`,
      explanation,
      independence,
      [
        `| ${columns.join(" | ")} |`,
        "| --- | --- | --- | --- |",
        ...history.rows.map(
          (row) =>
            `| ${row.date} | ${row.time} | ${row.attempts} | ${row.score} |`,
        ),
      ].join("\n"),
      caveat,
      entries(metrics),
      start,
      initial,
      `## ${review}`,
      schedule,
      ...skills.flatMap((s) => [summary(s), explanations[s.cause]]),
      // Keep timed personal observations separate from the rolling practice totals.
      ...personalReportLines(state, Date.now()),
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
      <strong data-tomorrow="">{next}</strong>
      <p data-next-review="">{nextReview}</p>
      {scores(dailySummary)}
      <p>
        {goal} · <bdi>{r.goal}</bdi>
      </p>
      <p>
        {practice} · {r.topics.join(" · ") || "—"}
      </p>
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
      {scores(items)}
      {r.errors.length > 0 && (
        <>
          <h4>{mistakes}</h4>
          <ol className="ac-skill-list">
            {r.errors.map(({ task, count }) => (
              // Distinguish variants at the end, but never show a model while a retry is open.
              <li key={`${task.id}-${task.wrong}`}>
                {task.title} × {count}
                {finalStage ? (
                  <p lang={task.language} dir="ltr">
                    <s>{task.wrong}</s> → {task.answer}
                  </p>
                ) : null}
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
      <strong data-week-total="">
        {times} · {history.weekly}
      </strong>
      <p className="ac-help">{explanation}</p>
      <table>
        <caption>{independence}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {history.rows.map((row) => (
            <tr
              key={row.date}
              data-report-day={row.date}
              aria-current={row.date === day ? "date" : undefined}
            >
              <th scope="row">
                <time dateTime={row.date}>
                  {row.date.slice(8)}.{row.date.slice(5, 7)}.
                </time>
                {row.date === day ? (
                  <>
                    <br />
                    <strong className="ac-kicker">{today}</strong>
                  </>
                ) : null}
              </th>
              <td>{row.time}</td>
              <td>{row.attempts}</td>
              <td>{row.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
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
