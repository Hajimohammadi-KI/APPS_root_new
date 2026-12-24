import { useState, useMemo } from "react";
import {
  buildCorrectionFeedback,
  coachSentence,
} from "@automaticity/learning-core/automaticity";
import type {
  CoachAttempt,
  CoachTask,
  CoachResponse,
  CoachDecision,
} from "@automaticity/learning-core/automaticity";
import { CoachReference } from "./coach-reference";

export interface Feedback {
  task: CoachTask;
  attempt: CoachAttempt;
  response: CoachResponse;
}
function NounNote({ noun: n }: { noun: NonNullable<CoachTask["noun"]> }) {
  const cases = {
    Nom: "Nominativ",
    Akk: "Akkusativ",
    Dat: "Dativ",
    Gen: "Genitiv",
  };
  const parts = n.phrase.split(" ");
  const ending = n.ending;
  const index = ending
    ? parts.findIndex((w) => w !== n.used && w.endsWith(ending))
    : -1;
  return (
    <p className="ac-noun" lang="de">
      <strong>
        {parts.map((w, i) => (
          <span key={w}>
            {i ? " " : ""}
            {w === n.used ? (
              <span data-gender={n.gender}>{w}</span>
            ) : ending && index === i ? (
              <>
                {w.slice(0, -ending.length)}
                <span className="ac-ending">{ending}</span>
              </>
            ) : (
              w
            )}
          </span>
        ))}
      </strong>
      {" · "}
      <span data-gender={n.gender}>
        {n.article} → {n.used === "—" ? "ohne Artikel" : n.used}
      </span>
      {" · "}
      <span data-case={n.grammaticalCase}>{cases[n.grammaticalCase]}</span>
      {" · "}
      {n.gender === "p" ? "Plural" : "Singular"}{" "}
      <bdi dir="rtl" lang="fa">
        ({n.meaningFa})
      </bdi>
    </p>
  );
}
// Offer one bounded local suggestion after submission. A free rewrite is
// private rehearsal, never an additional grade or an automatic correction.
export function WritingAdvice({
  feedback,
  domain = feedback.task.domain,
}: {
  feedback: Feedback;
  domain?: CoachTask["domain"];
}) {
  const { task, attempt, response } = feedback;
  const [retry, setRetry] = useState(false);
  const [rewrite, setRewrite] = useState("");
  const language = task.language;
  const en = language === "en";
  // A rewrite is private practice. Rechecking it on every keystroke would also disrupt typing.
  const advice = useMemo(
    () =>
      response.mode === "text" && attempt.outcome === "unrated"
        ? buildCorrectionFeedback({
            language,
            // The current setting helps select a familiar example without
            // reading personal goals or changing the learner's profile.
            domain,
            openWriting: true,
            verdict: "not_assessed",
            supportLanguage: "fa",
            response: response.text,
          })
        : null,
    [attempt.outcome, domain, language, response],
  );
  // Clarification is a question, not a verdict. Do not invent a correction for ambiguous intent.
  if (advice?.draftHint)
    return (
      <p data-writing-clarify="" lang="fa" dir="rtl">
        {advice.draftHint}
      </p>
    );
  if (
    advice?.source !== "bounded" ||
    !advice.correction ||
    !advice.points.length ||
    advice.meaningQuestion ||
    advice.points.some((p) => p.checkName)
  )
    return null;
  const style = advice.points.every((p) => p.kind === "style");
  return (
    <div
      className="ac-prompt ac-stack"
      data-writing-advice=""
      lang={language}
      dir="ltr"
    >
      <strong>
        {style
          ? en
            ? "Optional wording"
            : "Stilvorschlag"
          : en
            ? "Suggestion · no score"
            : "Vorschlag · ohne Wertung"}
      </strong>
      {retry ? (
        <>
          <label>
            {en ? "Rewrite from memory" : "Aus dem Gedächtnis neu formulieren"}
            <textarea
              data-writing-recall=""
              value={rewrite}
              maxLength={2000}
              rows={2}
              autoCorrect="off"
              spellCheck={false}
              onChange={(event) => setRewrite(event.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={!coachSentence(rewrite)}
            onClick={() => setRetry(false)}
          >
            {en ? "Compare" : "Vergleichen"}
          </button>
        </>
      ) : (
        <>
          {rewrite ? <p className="ac-quote">{rewrite}</p> : null}
          <p className="ac-quote">{advice.correction}</p>
          <p lang="fa" dir="rtl">
            {advice.points[0]?.explanation}
          </p>
          {/* Keep optional evidence and the fresh example off the screen
              and out of the accessibility tree during unaided recall. */}
          {advice.example && advice.exampleMeaningFa ? (
            <details data-writing-graph="">
              <summary lang="fa" dir="rtl">
                نمونهٔ مشابه و تمرین تازه
              </summary>
              <div className="ac-stack">
                {advice.graphRelations?.map(({ from, to, rule }) => (
                  <div
                    key={JSON.stringify([from, to, rule])}
                    data-writing-relation=""
                  >
                    <p lang={language} dir="ltr">
                      <bdi dir="ltr">{from}</bdi> → <bdi dir="ltr">{to}</bdi>
                    </p>
                    <p lang="fa" dir="rtl">
                      {rule}
                    </p>
                  </div>
                ))}
                <p
                  className="ac-quote"
                  data-writing-example=""
                  lang={language}
                  dir="ltr"
                >
                  {advice.example}
                </p>
                <p data-writing-meaning="" lang="fa" dir="rtl">
                  {advice.exampleMeaningFa}
                </p>
                <p data-writing-transfer="" lang="fa" dir="rtl">
                  <strong>نوبت تو</strong> · {advice.nextExercise}
                </p>
              </div>
            </details>
          ) : null}
          <button
            type="button"
            data-writing-practise=""
            onClick={() => {
              setRewrite("");
              setRetry(true);
            }}
          >
            {en ? "Practise from memory" : "Aus dem Gedächtnis üben"}
          </button>
        </>
      )}
    </div>
  );
}
export function CoachAnalysis({
  feedback,
  decision,
  onNext,
}: {
  feedback: Feedback;
  decision: CoachDecision;
  onNext: () => void;
}) {
  const { task, attempt, response } = feedback;
  const { outcome } = attempt;
  const en = task.language === "en";
  const v = task.vocabulary;
  const error = outcome === "error",
    style = outcome === "style",
    match = outcome === "match";
  const category = {
    grammar: en ? "Grammar" : "Grammatik",
    word: en ? "Word choice" : "Wortwahl",
    spelling: en ? "Spelling" : "Rechtschreibung",
    style: en ? "Style" : "Stil",
  }[task.errorType];
  const next =
    decision.phase === "retry"
      ? en
        ? "Try again from memory"
        : "Aus dem Gedächtnis wiederholen"
      : decision.phase === "transfer"
        ? en
          ? "Try a new situation"
          : "Neue Situation ausprobieren"
        : en
          ? "Next exercise"
          : "Nächste Übung";
  return (
    <div data-verdict={outcome} className="ac-stack">
      {/* Announce the verdict before the learner navigates the correction details. */}
      <h2 data-coach-heading="" tabIndex={-1}>
        {error
          ? category
          : match
            ? en
              ? "The pattern fits"
              : "Das Muster passt"
            : style
              ? en
                ? "Optional wording"
                : "Stilvorschlag"
              : en
                ? "For comparison only"
                : "Nur zum Vergleich"}
      </h2>
      <WritingAdvice feedback={feedback} />
      <div className="ac-pair">
        <div>
          <h3>{en ? "Your sentence" : "Dein Satz"}</h3>
          {response.mode === "text" ? (
            <p className="ac-quote">{response.text}</p>
          ) : (
            <p>
              {(response.durationMs / 1000).toFixed(1)} s ·{" "}
              {en ? "Recording including pauses" : "Aufnahme mit Pausen"}
            </p>
          )}
          <p dir="rtl" lang="fa">
            {error || style
              ? task.wrongFa
              : match
                ? task.answerFa
                : response.mode === "speech"
                  ? "مدت ضبط ثبت شد. درستی گفتار و تلفظ ارزیابی نشده‌اند."
                  : "این عبارت را با اطمینان نمی‌توانم ارزیابی کنم. پاسخ‌های دیگری هم ممکن است درست باشند."}
          </p>
        </div>
        <div>
          <h3>
            {error
              ? en
                ? "Correction"
                : "Korrektur"
              : style
                ? "Alternative"
                : en
                  ? "One possible answer"
                  : "Eine mögliche Antwort"}
          </h3>
          <p className="ac-quote">{task.answer}</p>
          <p lang="fa" dir="rtl">
            {task.answerFa}
          </p>
        </div>
      </div>
      {error || style ? (
        <p dir="rtl" lang="fa">
          {style ? "این پیشنهاد سبکی است و خطای دستوری محسوب نمی‌شود. " : ""}
          {task.whyFa}
        </p>
      ) : null}
      {response.mode === "text" && response.transcribedMs !== undefined ? (
        <p data-transcribed="" dir="rtl" lang="fa">
          بازخورد فقط برای متنی است که پس از شنیدن ضبط نوشتی. این تلاش در امتیاز
          مستقل یا ارزیابی گفتار حساب نمی‌شود.
        </p>
      ) : attempt.assisted ? (
        <p lang="fa" dir="rtl">
          این پاسخ با کمک ثبت شد.
        </p>
      ) : null}
      <details data-analysis="">
        <summary>
          {error
            ? en
              ? "Error analysis"
              : "Fehleranalyse"
            : en
              ? "Explore the pattern"
              : "Muster ansehen"}{" "}
          · {en ? "Rule & vocabulary" : "Regel & Wortschatz"}
        </summary>
        <div className="ac-stack">
          {error ? (
            <table>
              <thead>
                <tr>
                  <th scope="col">{en ? "My mistake" : "Mein Fehler"}</th>
                  <th scope="col">{en ? "Correction" : "Korrektur"}</th>
                  <th scope="col">{en ? "Why?" : "Warum?"}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{response.mode === "text" ? response.text : ""}</td>
                  <td>{task.answer}</td>
                  <td lang="fa" dir="rtl">
                    {task.whyFa}
                  </td>
                </tr>
              </tbody>
            </table>
          ) : null}
          <h3>
            {en ? "Grammar rule" : "Grammatikregel"} · {task.title}
          </h3>
          <p>{task.rule}</p>
          {task.noun ? (
            <div>
              <strong>Nominalgruppe im Beispiel</strong>
              <NounNote noun={task.noun} />
            </div>
          ) : null}
          <strong>{task.chunk}</strong>
          <table>
            <thead>
              <tr>
                <th scope="col" lang="de">
                  Deutsch
                </th>
                <th scope="col" lang="en">
                  English
                </th>
                <th scope="col" lang="fa" dir="rtl">
                  فارسی
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td lang="de">{v.de}</td>
                <td lang="en">{v.en}</td>
                <td lang="fa" dir="rtl">
                  {v.fa}
                </td>
              </tr>
            </tbody>
          </table>
          <p>{v.forms}</p>
          <p>{v.example}</p>
          <CoachReference language={task.language} />
        </div>
      </details>
      <button type="button" className="dc-main" data-next="" onClick={onNext}>
        {next} →
      </button>
    </div>
  );
}
