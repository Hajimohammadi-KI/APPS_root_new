"use client";
import { useState, useRef } from "react";
import {
  completedFollowUp,
  answerPersonal,
  personalEvidence,
  personalProgress,
  personalTitle,
  personalPreference,
  useGuidedDay as chooseGuidedDay,
  postponePersonal,
  resumePersonal,
  personalExamples,
  type CoachState,
  type PersonalPrompt,
  type PersonalPhase,
} from "@automaticity/learning-core/automaticity";
import { requestBackupDownload } from "./backup-download";
import "./personal-check.css";

interface Props {
  state: CoachState;
  day: string;
  save: (change: () => CoachState) => boolean;
  question: PersonalPrompt | null;
  now: number;
  busy?: boolean;
  entry?: "choose" | "started" | null;
}
type Summary = ReturnType<typeof personalProgress>[PersonalPhase];
const labels = {
  en: {
    pre: "Before practice",
    post: "After practice",
    day7: "Day 7",
    day30: "Day 30",
  },
  de: {
    pre: "Vor dem Üben",
    post: "Nach dem Üben",
    day7: "Tag 7",
    day30: "Tag 30",
  },
};
const phases: PersonalPhase[] = ["pre", "post", "day7", "day30"];
const comparisons = ["post", "day7", "day30"] as const;
type Counts = ReturnType<typeof personalEvidence>["counts"];
// Reuse two formatters across long histories and clock refreshes.
const clocks = {
  en: new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }),
  de: new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
  }),
};
function time(at: number, language: "en" | "de") {
  return clocks[language].format(new Date(at));
}
function summary(row: Summary, en: boolean, now: number) {
  if (!row.answered) {
    if (row.missed) return en ? "Missed" : "Verpasst";
    if (row.at === null) return "—";
    return row.at <= now
      ? en
        ? "Due"
        : "Fällig"
      : time(row.at, en ? "en" : "de");
  }
  // A skipped or assisted response must not depress the measured match rate.
  const parts = row.independent
    ? [
        row.matches +
          " / " +
          row.independent +
          " " +
          (en ? "matched independently" : "ohne Hilfe nach Muster"),
      ]
    : [];
  // Use the same observed interval in the downloaded report and in the history.
  if (row.elapsedDays) {
    const { first, last } = row.elapsedDays;
    const days = first === last ? String(first) : first + "–" + last;
    parts.push(en ? "after " + days + " days" : "nach " + days + " Tagen");
  }
  if (row.other) parts.push(row.other + (en ? " unverified" : " ungeprüft"));
  if (row.assisted)
    parts.push(row.assisted + (en ? " assisted" : " mit Hilfe"));
  if (row.skipped) parts.push(row.skipped + (en ? " skipped" : " ausgelassen"));
  if (!row.complete)
    parts.push(
      row.missed
        ? en
          ? "incomplete"
          : "unvollständig"
        : en
          ? "in progress"
          : "offen",
    );
  if (row.change !== null)
    parts.push(
      (row.change > 0 ? "+" : "") +
        row.change +
        (en ? " vs. baseline" : " zum Start"),
    );
  return parts.join(" · ");
}
// Display each comparison against its own starting sample. These paired counts
// describe target matches, without treating unfamiliar forms as learner errors.
function pairedResult(row: Counts["post"], en: boolean) {
  if (!row.pairs)
    return en ? "No comparable pair yet" : "Noch kein vergleichbares Paar";
  const n = row.attemptsPerStage;
  return (
    row.baseline +
    "/" +
    n +
    " → " +
    row.matches +
    "/" +
    n +
    " · " +
    (en ? "Sessions " : "Einheiten ") +
    row.pairs
  );
}
function overviewLines(counts: Counts, en: boolean) {
  const response = counts.independent
    ? counts.matches +
      "/" +
      counts.independent +
      (en
        ? " independent answers matched the target"
        : " selbstständige Antworten entsprechen dem Muster")
    : en
      ? "No independent answers yet"
      : "Noch keine selbstständigen Antworten";
  const exceptions = en
    ? `Unverified ${counts.unverified} · Skipped ${counts.skipped} · Assisted ${counts.assisted}`
    : `Ungeprüft ${counts.unverified} · Ausgelassen ${counts.skipped} · Mit Hilfe ${counts.assisted}`;
  const later = counts.day7.latePairs + counts.day30.latePairs;
  const coverage = en
    ? `Independent baselines ${counts.independentBaselines}/${counts.sessions} · Incomplete stages ${counts.incomplete} · Late pairs ${later}`
    : `Selbstständige Ausgangstests ${counts.independentBaselines}/${counts.sessions} · Offene Phasen ${counts.incomplete} · Späte Paare ${later}`;
  return { response, exceptions, coverage };
}
// Use the same observed counts for the on-screen history and saved daily report.
// Neither the original response nor the answer key is part of the report.
export function personalReportLines(state: CoachState, now: number) {
  const lang = state.language;
  const { counts, reports } = personalEvidence(state, now);
  if (!reports.length) return [];
  const en = lang === "en";
  const overview = overviewLines(counts, en);
  return [
    lang === "en"
      ? "## Personal writing checks"
      : "## Persönliche Schreibchecks",
    overview.response,
    overview.exceptions,
    overview.coverage,
    en
      ? "Before → follow-up in the same sessions. Late pairs are listed separately in the history. Other answers may be valid. Language proficiency and training effects require separate assessment."
      : "Vorher → Folgecheck derselben Einheiten. Späte Paare stehen separat im Verlauf. Andere Antworten können richtig sein. Sprachniveau und Trainingseffekt müssen getrennt geprüft werden.",
    ...comparisons.map(
      (phase) =>
        "- " + labels[lang][phase] + " · " + pairedResult(counts[phase], en),
    ),
    ...reports.flatMap((progress) => {
      return [
        "### " + progress.origin + " · " + personalTitle(state, progress.skill),
        ...phases.map((name) => {
          const row = progress[name];
          return (
            "- " +
            labels[lang][name] +
            " · " +
            summary(row, lang === "en", now) +
            (row.recordedAt === null
              ? ""
              : " · " + new Date(row.recordedAt).toISOString())
          );
        }),
      ];
    }),
  ];
}

function History({ state, now }: { state: CoachState; now: number }) {
  const [failed, setFailed] = useState(false);
  const { counts, reports } = personalEvidence(state, now);
  if (!reports.length) return null;
  const lang = state.language,
    en = lang === "en";
  const overview = overviewLines(counts, en);
  function download() {
    try {
      // Share only aggregate observations. The daily report can include personal goals.
      requestBackupDownload(
        JSON.stringify(
          {
            version: 1,
            language: lang,
            measure: "personal-writing-target-matches",
            counts,
          },
          null,
          2,
        ),
        "writing-checks-" + lang + ".json",
      );
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  return (
    <details data-personal-history="">
      <summary>
        {en ? "My progress" : "Mein Fortschritt"} · {counts.sessions}
      </summary>
      <section
        className="pc-record"
        data-personal-evidence=""
        dir="ltr"
        lang={lang}
      >
        <h3>{en ? "Before → follow-up" : "Vorher → Folgecheck"}</h3>
        <p>
          <strong>{overview.response}</strong>
        </p>
        <dl>
          {comparisons.map((phase) => (
            <div key={phase} data-personal-pair={phase}>
              <dt>{labels[lang][phase]}</dt>
              <dd>{pairedResult(counts[phase], en)}</dd>
            </div>
          ))}
        </dl>
        <p>{overview.exceptions}</p>
        <p data-personal-incomplete="">{overview.coverage}</p>
        <p lang="fa" dir="rtl">
          هر ردیف، تعداد پاسخ‌های مطابق الگو را در شروع و پیگیری همان جلسه‌ها
          نشان می‌دهد. فقط دو پاسخ مستقل در هر مرحله مقایسه می‌شوند. پیگیری
          دیرتر از روز هدف در سابقهٔ پایین می‌ماند. پاسخ متفاوت ممکن است درست
          باشد. این آمار سطح زبان یا اثر قطعی آموزش را تعیین نمی‌کند.
        </p>
        <div className="pc-actions">
          <button type="button" onClick={download} data-personal-export="">
            {en ? "Download counts only" : "Nur Zahlen herunterladen"} (.json)
          </button>
        </div>
        {failed ? (
          <p role="alert">
            {en
              ? "Could not download. Check file permissions."
              : "Download fehlgeschlagen. Prüfe die Dateiberechtigungen."}
          </p>
        ) : null}
      </section>
      {reports.map((info) => {
        const origin = info.origin;
        return (
          <section
            key={origin}
            data-personal-cycle={origin}
            className="pc-record"
          >
            <h3>
              {personalTitle(state, info.skill)} · <bdi>{origin}</bdi>
            </h3>
            <dl>
              {phases.map((name) => {
                const row = info[name];
                return (
                  <div
                    key={name}
                    data-personal-summary={name}
                    data-matches={row.matches}
                  >
                    <dt>{labels[lang][name]}</dt>
                    <dd>
                      {summary(row, en, now)}
                      {row.recordedAt !== null ? (
                        <time dateTime={new Date(row.recordedAt).toISOString()}>
                          {time(row.recordedAt, lang)}
                        </time>
                      ) : null}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>
        );
      })}
    </details>
  );
}
// Keep only the current field in component memory. Paste and explicit help remain
// assisted for this attempt even if the learner edits the copied text.
function Question({
  state,
  day,
  save,
  question: q,
}: {
  state: CoachState;
  day: string;
  save: Props["save"];
  question: PersonalPrompt;
}) {
  const [value, setValue] = useState("");
  const [assisted, setAssisted] = useState(false);
  const pasted = useRef(false);
  const en = state.language === "en";
  const send = (text: string | null) => {
    if (text !== null && !text.trim()) return;
    if (
      save(() =>
        answerPersonal(
          state,
          day,
          Date.now(),
          q.key,
          text,
          pasted.current || assisted,
        ),
      )
    ) {
      requestAnimationFrame(() => {
        // After the pair, return to practice or the report instead of jumping to history.
        const input = document.querySelector<HTMLElement>(
          "[data-personal-answer]",
        );
        const panel = document.getElementById(
          input ? "personal-check" : "coach-focus",
        );
        (input ?? panel)?.focus({ preventScroll: true });
        panel?.scrollIntoView({ block: "start" });
      });
    }
  };
  return (
    <form
      data-personal-phase={q.phase}
      onSubmit={(event) => {
        event.preventDefault();
        send(value);
      }}
      autoComplete="off"
    >
      <div className="pc-top">
        <strong>{labels[state.language][q.phase]}</strong>
        <span>{q.index + 1} / 2</span>
      </div>
      <h2>{personalTitle(state, q.skill)}</h2>
      {Object.entries(state.personal?.cycles ?? {}).some(
        ([d, c]) => d < q.origin && c.skill === q.skill,
      ) ? (
        <small>{en ? "Repeat set" : "Wiederholungsset"}</small>
      ) : null}
      {q.dueAt !== null && q.origin !== day ? (
        <small>
          {en ? "Practice" : "Übung"} · {q.origin} · {en ? "Due" : "Fällig"}{" "}
          {time(q.dueAt, state.language)}
        </small>
      ) : null}
      <p lang="fa" dir="rtl">
        فقط بخش جاافتاده را از حافظه بنویس. نتیجهٔ هر پاسخ خودکار ثبت می‌شود.
      </p>
      <label htmlFor="personal-answer" className="pc-question" dir="ltr">
        <span>{q.item.frame}</span>
        {q.item.cue ? <small>{q.item.cue}</small> : null}
      </label>
      <input
        id="personal-answer"
        data-personal-answer=""
        dir="ltr"
        type="text"
        maxLength={180}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        value={value}
        onChange={(event) => setValue(event.currentTarget.value)}
        onPaste={() => {
          pasted.current = true;
          setAssisted(true);
        }}
        onDrop={() => {
          pasted.current = true;
          setAssisted(true);
        }}
        placeholder={en ? "Missing words" : "Fehlende Wörter"}
      />
      <label className="pc-help">
        <input
          type="checkbox"
          checked={assisted}
          disabled={pasted.current}
          onChange={(e) => setAssisted(e.currentTarget.checked)}
        />
        {en ? "I used help" : "Ich hatte Hilfe"}
      </label>
      <div className="pc-actions">
        <button
          className="dc-main"
          type="submit"
          data-personal-submit=""
          disabled={!value.trim()}
        >
          {en ? "Save answer" : "Antwort speichern"}
        </button>
        <button type="button" data-personal-skip="" onClick={() => send(null)}>
          {en ? "Skip question" : "Frage auslassen"}
        </button>
        <button
          type="button"
          data-personal-defer=""
          onClick={() => save(() => postponePersonal(state, day))}
        >
          {en ? "Practise without the check" : "Ohne Check üben"}
        </button>
      </div>
    </form>
  );
}

export function PersonalCheck({
  state,
  day,
  question,
  now,
  save,
  busy = false,
  entry = null,
}: Props) {
  const en = state.language === "en",
    log = state.personal;
  const title = en ? "Personal progress" : "Persönlicher Fortschritt";
  const deferred = log?.deferred === day;
  // Show only completed examples. A pending question or later phase never has a solution in the DOM.
  const recent = Object.keys(log?.cycles ?? {})
    .sort()
    .reverse()
    .flatMap((origin) => {
      const info = personalProgress(state, origin, now);
      return phases.map((name) => ({ origin, row: info[name], info }));
    });
  const last = recent
    .filter((record) => record.row.complete)
    .sort((a, b) => (b.row.recordedAt ?? 0) - (a.row.recordedAt ?? 0))[0];
  const next = recent
    .filter(
      ({ row }) =>
        (row.name === "day7" || row.name === "day30") &&
        !row.complete &&
        !row.missed &&
        row.at !== null,
    )
    .sort((a, b) => (a.row.at ?? 0) - (b.row.at ?? 0))[0];
  // Keep the keyboard and viewport on the linked panel when the next action
  // replaces a button. Choosing a day plan is separate from opting in.
  const update = (change: () => CoachState) => {
    if (save(change))
      requestAnimationFrame(() => {
        const panel = document.getElementById("personal-check");
        panel?.focus({ preventScroll: true });
        panel?.scrollIntoView({ block: "start" });
      });
  };
  return (
    <section
      id="personal-check"
      className="pc-box"
      data-personal-enabled={!!log?.enabled}
      tabIndex={-1}
      aria-label={title}
    >
      {entry ? (
        <div className="pc-invite">
          {entry === "started" ? (
            <p data-personal-started="" role="status" dir="rtl" lang="fa">
              تمرین امروز شروع شده است. برای پیش‌آزمون، فردا پیش از شروع تمرین
              برنامهٔ ۴۵ دقیقه‌ای را انتخاب کن. تمرین امروزت را ادامه بده.
            </p>
          ) : (
            <>
              <div>
                <p dir="rtl" lang="fa">
                  پیش‌آزمون در برنامهٔ ۴۵ دقیقه‌ای است. فقط برنامهٔ امروز تغییر
                  می‌کند.
                </p>
                {busy ? (
                  <p role="status" dir="rtl" lang="fa">
                    هنگام پاسخ‌دادن یا اجرای زمان‌سنج، برنامه تغییر نمی‌کند.
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                disabled={busy}
                data-personal-plan=""
                onClick={() => update(() => chooseGuidedDay(state, day))}
              >
                {en ? "45 min today" : "Heute 45 Min."}
              </button>
            </>
          )}
        </div>
      ) : null}
      {question ? (
        <Question
          key={question.key}
          question={question}
          state={state}
          day={day}
          save={save}
        />
      ) : !log?.enabled ? (
        entry ? null : (
          <div className="pc-invite">
            {/* Leave room for the first practice field on small phones. */}
            <div>
              <p dir="rtl" lang="fa">
                هر بار ۲ سؤال کوتاه، پیش و پس از تمرین و روزهای ۷ و ۳۰. فقط
                نتیجه و زمان ثبت می‌شود.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              data-personal-enable=""
              onClick={() => update(() => personalPreference(state, true))}
            >
              {en ? "Enable personal checks" : "Meine Checks aktivieren"}
            </button>
          </div>
        )
      ) : (
        <>
          <div className="pc-top">
            <strong>{title}</strong>
            {deferred ? (
              <button
                type="button"
                data-personal-resume=""
                disabled={busy}
                onClick={() => save(() => resumePersonal(state))}
              >
                {en ? "Resume checks" : "Checks fortsetzen"}
              </button>
            ) : null}
          </div>
          <div role="status">
            {last ? (
              <p data-personal-last="">
                {labels[state.language][last.row.name]} · {last.origin} ·{" "}
                {summary(last.row, en, now)}
              </p>
            ) : null}
            {next?.row.at != null ? (
              <p data-personal-due="">
                {en ? "Next check" : "Nächster Check"} ·{" "}
                {labels[state.language][next.row.name]} ·{" "}
                <time dateTime={new Date(next.row.at).toISOString()}>
                  {time(next.row.at, state.language)}
                </time>
              </p>
            ) : null}
            {deferred ? (
              <p dir="rtl" lang="fa">
                آزمون‌ها امروز متوقف‌اند. بعد از شروع تمرین، پیش‌آزمون همان جلسه
                قابل جبران نیست.
              </p>
            ) : log.cycles[day]?.pre.length === 2 &&
              !log.cycles[day]?.endedAt &&
              (!state.days[day] || state.days[day]?.plan === "guided45") ? (
              <p dir="rtl" lang="fa">
                پیش‌آزمون ثبت شد. تمرین را ادامه بده. پس‌آزمون با ورود به مرحلهٔ
                گزارش باز می‌شود.
              </p>
            ) : completedFollowUp(state, day) ? (
              <p dir="rtl" lang="fa">
                آزمون پیگیری امروز ثبت شد. تمرین عادی را ادامه بده. اگر پیگیری
                دیگری مانده باشد، در روز بعد نمایش داده می‌شود.
              </p>
            ) : !log.cycles[day] && !entry ? (
              <p dir="rtl" lang="fa">
                آزمون‌های شخصی فعال‌اند. پیش‌آزمون در شروع جلسهٔ ۴۵ دقیقه‌ای
                برای مهارتی که هنوز در چرخهٔ پیگیری نیست باز می‌شود.
              </p>
            ) : null}
          </div>
          {last ? (
            <details className="pc-examples" key={last.origin + last.row.name}>
              <summary>
                {en ? "Possible answers" : "Mögliche Antworten"} ·{" "}
                {labels[state.language][last.row.name]}
              </summary>
              {personalExamples(state, last.origin, last.row.name).map(
                (example) => (
                  <p key={example}>{example}</p>
                ),
              )}
            </details>
          ) : null}
        </>
      )}
      {!question ? <History state={state} now={now} /> : null}
      {log?.enabled && !question ? (
        <details className="pc-controls">
          <summary>{en ? "Check settings" : "Check-Einstellungen"}</summary>
          <p dir="rtl" lang="fa">
            آزمون‌های بعدی هنگام باز کردن مربی نمایش داده می‌شوند. خاموش کردن
            آزمون‌ها سابقه را پاک نمی‌کند.
          </p>
          <button
            type="button"
            onClick={() => update(() => personalPreference(state, false))}
            data-personal-disable=""
          >
            {en ? "Turn off checks" : "Checks ausschalten"}
          </button>
        </details>
      ) : null}
    </section>
  );
}
