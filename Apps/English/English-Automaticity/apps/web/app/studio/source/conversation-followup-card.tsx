"use client";

import { useEffect, useRef, useState } from "react";
import {
  conversationFollowup,
  followupContext,
  readFollowupDraft,
  saveFollowupDraft,
  listFollowupDrafts,
  type FollowupDraft,
  type ConversationFollowup,
  readSupportLanguage,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
import { playLocalSpeechReference } from "@automaticity/learning-core/speech";
import { readConversationDraft } from "./conversation-draft";

type Language = "en" | "de";
type Turn = number;
type Question = Pick<FollowupDraft, "context" | "prompt" | "answer"> &
  Pick<ConversationFollowup, "goal" | "goalFa" | "review" | "reviewFa">;
const draftTopic = (topicId: string, turn: number) =>
  `${topicId}:followup:${turn}`;

/** نوبت‌های متنی از متن اصلی مستقل‌اند؛ هیچ پاسخی وارد ارزیابی یا صوت قبلی نمی‌شود. */
export function ConversationFollowupCard({
  language,
  topicId,
  level = "A1",
  topic = "",
  task = "",
  transcript,
  ready,
  voiceLocale,
  supportLanguage,
}: Readonly<{
  language: Language;
  topicId: string;
  level?: string;
  topic?: string;
  task?: string;
  transcript: string;
  ready: boolean;
  voiceLocale: "en-US" | "en-GB" | "de-DE";
  supportLanguage?: SupportLanguage;
}>) {
  const [support, setSupport] = useState<SupportLanguage | null>(null);
  const [storedQuestions, setQuestions] = useState<Question[]>([]);
  const [history, setHistory] = useState<FollowupDraft[]>([]);
  const [legacy, setLegacy] = useState<string[]>([]);
  const [saveError, setSaveError] = useState(false);
  const [voiceError, setVoiceError] = useState(false);
  const voiceRun = useRef(0);
  const voiceAbort = useRef<AbortController | null>(null);
  // سطح، مأموریت و متن اصلی جزئی از مالکیت پیش‌نویس‌اند؛ سابقهٔ قدیمی بازنویسی نمی‌شود.
  const rootContext = JSON.stringify([
    language,
    topicId,
    level,
    topic,
    task,
    transcript,
  ]);
  const questions =
    storedQuestions[0]?.context === followupContext(rootContext, [])
      ? storedQuestions
      : [];
  useEffect(
    () => () => {
      voiceRun.current++;
      voiceAbort.current?.abort();
    },
    [],
  );
  useEffect(() => {
    if (ready) return;
    voiceRun.current++;
    voiceAbort.current?.abort();
    voiceAbort.current = null;
  }, [ready]);
  useEffect(() => {
    const refresh = () => setSupport(readSupportLanguage(language));
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("automaticity:support-language", refresh);
    try {
      const savedAnswer = (turn: number) =>
        readConversationDraft(
          language,
          draftTopic(topicId, turn),
          window.localStorage,
        )?.transcript ?? "";
      setLegacy([
        savedAnswer(1),
        savedAnswer(2),
        savedAnswer(3),
        savedAnswer(4),
      ]);
      setHistory(listFollowupDrafts(window.localStorage, language, topicId));
    } catch {
      setSaveError(true);
    }
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("automaticity:support-language", refresh);
    };
  }, [language, topicId]);
  useEffect(() => {
    voiceRun.current++;
    voiceAbort.current?.abort();
    voiceAbort.current = null;
    setVoiceError(false);
    setQuestions((current) =>
      current[0]?.context === followupContext(rootContext, []) ? current : [],
    );
  }, [rootContext]);
  const fa = (supportLanguage ?? support) === "fa";
  const label = (farsi: string, english: string, german: string) =>
    fa ? farsi : language === "en" ? english : german;
  function save(turn: Turn, value: string) {
    const question = questions[turn];
    if (!question) return;
    setQuestions([...questions.slice(0, turn), { ...question, answer: value }]);
    try {
      setSaveError(
        !saveFollowupDraft(
          window.localStorage,
          language,
          topicId,
          question.context,
          question.prompt,
          value,
          Date.now(),
        ),
      );
      setHistory(listFollowupDrafts(window.localStorage, language, topicId));
    } catch {
      setSaveError(true);
    }
  }
  function ask(response: string, turn: Turn) {
    const previous = questions.slice(0, turn);
    if (previous.length !== turn || turn >= 8) return;
    const next = conversationFollowup(language, response, {
      level,
      topic,
      task,
      previousTurns: previous,
      avoidPrompts: previous.map((q) => q.prompt),
    });
    if (!next) return;
    voiceRun.current++;
    voiceAbort.current?.abort();
    const context = followupContext(rootContext, previous);
    // حتی در صورت بسته‌بودن Storage، سؤال و پاسخ فعلی در حافظهٔ صفحه قابل استفاده‌اند.
    const question: Question = { ...next, context, answer: "" };
    setQuestions([...previous, question]);
    try {
      const answer = readFollowupDraft(
        window.localStorage,
        language,
        topicId,
        context,
        next.prompt,
      );
      setQuestions([...previous, { ...question, answer }]);
    } catch {
      setSaveError(true);
    }
  }
  function listen(question: string) {
    if (!ready) return;
    const run = ++voiceRun.current;
    voiceAbort.current?.abort();
    const controller = new AbortController();
    voiceAbort.current = controller;
    setVoiceError(false);
    const failed = () => {
      if (voiceRun.current === run) setVoiceError(true);
    };
    if (
      !playLocalSpeechReference(question, voiceLocale, failed, undefined, {
        signal: controller.signal,
      })
    )
      failed();
  }
  return (
    <section
      className="conversation-followup-card"
      aria-labelledby="conversation-followup-title"
    >
      <h3 id="conversation-followup-title">
        {label(
          "ادامهٔ گفت‌وگو",
          "Continue the conversation",
          "Gespräch fortsetzen",
        )}
      </h3>
      <p>
        {label(
          "هشت نوبت گفت‌وگوی هدایت‌شده با هدف متناسب با سطح و موضوع. نقش مقابل فرضی است؛ پاسخ‌ها جدا ذخیره می‌شوند و نمره ندارند.",
          "Eight guided turns with goals for your level and topic. The partner is simulated; answers are saved separately and are not scored.",
          "Acht geführte Gesprächsschritte mit Zielen für dein Niveau und Thema. Die Gegenrolle ist simuliert; Antworten werden getrennt gespeichert und nicht bewertet.",
        )}
      </p>
      <p lang={language} dir="ltr">
        <strong>
          {level}
          {topic ? ` · ${topic}` : ""}
        </strong>
      </p>
      {task && (
        <details>
          <summary>
            {label(
              "مأموریت این گفت‌وگو",
              "Conversation task",
              "Gesprächsaufgabe",
            )}
          </summary>
          <p lang={language} dir="ltr">
            {task}
          </p>
        </details>
      )}
      <button
        type="button"
        disabled={
          !ready ||
          !conversationFollowup(language, transcript, { level, topic, task })
        }
        onClick={() => ask(transcript, 0)}
      >
        {label("پرسش پیگیری", "Ask a follow-up", "Rückfrage stellen")}
      </button>
      {questions.map((question, index) => {
        const turn = index as Turn;
        const id = `conversation-followup-${turn + 1}`;
        return (
          <div key={id}>
            <p>
              {label(
                `نوبت ${turn + 1} از ۸`,
                `Turn ${turn + 1} of 8`,
                `Schritt ${turn + 1} von 8`,
              )}
            </p>
            <p lang={language} dir="ltr">
              {question.prompt}
            </p>
            <p lang={fa ? "fa" : language} dir={fa ? "rtl" : "ltr"}>
              {label("هدف پاسخ: ", "Response goal: ", "Antwortziel: ")}
              {fa ? question.goalFa : question.goal}
            </p>
            {question.review && (
              <details>
                <summary>
                  {label(
                    "بازبینی پاسخ قبلی، بدون نمره",
                    "Review the previous answer, without a score",
                    "Vorherige Antwort ohne Bewertung prüfen",
                  )}
                </summary>
                <p lang={fa ? "fa" : language} dir={fa ? "rtl" : "ltr"}>
                  {label(
                    "پاسخ قبلی را با این هدف مقایسه کن و در صورت نیاز همان پاسخ را ویرایش کن: ",
                    "Compare your previous answer with this goal and edit that answer if needed: ",
                    "Vergleiche deine vorherige Antwort mit diesem Ziel und bearbeite sie bei Bedarf: ",
                  )}
                  {fa ? question.reviewFa : question.review}
                </p>
              </details>
            )}
            <button
              type="button"
              disabled={!ready}
              onClick={() => listen(question.prompt)}
            >
              {label(
                `شنیدن پرسش پیگیری ${turn + 1}`,
                `Hear follow-up question ${turn + 1}`,
                `Rückfrage ${turn + 1} anhören`,
              )}
            </button>
            <label htmlFor={id}>
              {label(
                `پاسخ پیگیری ${turn + 1}`,
                `Follow-up response ${turn + 1}`,
                `Antwort auf Rückfrage ${turn + 1}`,
              )}
            </label>
            <textarea
              id={id}
              lang={language}
              dir="ltr"
              value={question.answer}
              rows={3}
              maxLength={5000}
              onChange={(event) => save(turn, event.target.value)}
            />
            {turn < 7 && (
              <button
                type="button"
                disabled={
                  !ready ||
                  !conversationFollowup(language, question.answer, {
                    level,
                    topic,
                    task,
                    previousTurns: questions.slice(0, turn + 1),
                  })
                }
                onClick={() => ask(question.answer, (turn + 1) as Turn)}
              >
                {label(
                  [
                    "پرسش دوم",
                    "پرسش سوم",
                    "پرسش چهارم",
                    "پرسش پنجم",
                    "پرسش ششم",
                    "پرسش هفتم",
                    "پرسش هشتم",
                  ][turn] ?? "پرسش بعدی",
                  [
                    "Ask a second question",
                    "Ask a third question",
                    "Ask a fourth question",
                    "Ask a fifth question",
                    "Ask a sixth question",
                    "Ask a seventh question",
                    "Ask an eighth question",
                  ][turn] ?? "Ask the next question",
                  [
                    "Zweite Rückfrage",
                    "Dritte Rückfrage",
                    "Vierte Rückfrage",
                    "Fünfte Rückfrage",
                    "Sechste Rückfrage",
                    "Siebte Rückfrage",
                    "Achte Rückfrage",
                  ][turn] ?? "Nächste Rückfrage",
                )}
              </button>
            )}
          </div>
        );
      })}
      {questions.length === 8 && questions[7]?.answer.trim() && (
        <p role="status">
          {label(
            "این دور هشت‌نوبتی به پایان رسید. جمع‌بندی خودت را با هدف نوبت هشتم مقایسه کن؛ برای تمرین تازه موضوع دیگری انتخاب کن. تکمیل این دور نمرهٔ مهارت نیست.",
            "You have reached the end of this eight-turn round. Compare your summary with the final goal; choose another topic for a fresh round. Completing a round is not a skill score.",
            "Du bist am Ende dieser Runde mit acht Schritten. Vergleiche deine Zusammenfassung mit dem letzten Ziel und wähle danach ein anderes Thema. Eine abgeschlossene Runde ist keine Kompetenzbewertung.",
          )}
        </p>
      )}
      {history.some(
        (entry) =>
          entry.answer &&
          !questions.some(
            (q) => q.context === entry.context && q.prompt === entry.prompt,
          ),
      ) && (
        <details className="followup-history">
          <summary>
            {label(
              "پاسخ‌های قبلی همراه با سؤال خودشان",
              "Earlier answers with their questions",
              "Frühere Antworten mit ihren Fragen",
            )}
          </summary>
          <p>
            {label(
              "با تغییر پاسخ قبلی یا موضوع، پرسش تازه پیش‌نویس جدا دارد. پاسخ‌های قبلی اینجا حفظ شده‌اند.",
              "Changed context opens a separate draft. Earlier answers stay here.",
              "Ein geänderter Kontext erhält einen eigenen Entwurf. Frühere Antworten bleiben hier.",
            )}
          </p>
          {history
            .filter(
              (entry) =>
                entry.answer &&
                !questions.some(
                  (q) =>
                    q.context === entry.context && q.prompt === entry.prompt,
                ),
            )
            .map((entry) => (
              <blockquote
                key={JSON.stringify([entry.context, entry.prompt])}
                lang={language}
                dir="ltr"
              >
                <p>{entry.prompt}</p>
                <p>{entry.answer}</p>
              </blockquote>
            ))}
        </details>
      )}
      {legacy.some(Boolean) && (
        <details>
          <summary>
            {label(
              "پیش‌نویس‌های قدیمی بدون سؤال ذخیره‌شده",
              "Earlier drafts without a saved question",
              "Ältere Entwürfe ohne gespeicherte Frage",
            )}
          </summary>
          <p>
            {label(
              "این متن‌ها از نسخهٔ قبلی حفظ شده‌اند؛ سؤال آن‌ها ثبت نشده و به سؤال تازه نسبت داده نمی‌شوند.",
              "These drafts are preserved from the previous version. Their questions were not saved, so they are not attached to a new question.",
              "Diese Entwürfe bleiben erhalten. Ihre Fragen wurden nicht gespeichert; sie werden keiner neuen Frage zugeordnet.",
            )}
          </p>
          {legacy.map(
            (answer, index) =>
              answer && (
                <p key={index} lang={language} dir="ltr">
                  {answer}
                </p>
              ),
          )}
        </details>
      )}
      {voiceError && (
        <p role="status">
          {label(
            "صدای مناسب روی این دستگاه در دسترس نیست؛ تنظیمات صدای دستگاه را بررسی کنید.",
            "A matching device voice is unavailable. Check your device voice settings.",
            "Eine passende Gerätestimme ist nicht verfügbar. Prüfe die Spracheinstellungen.",
          )}
        </p>
      )}
      {saveError && (
        <p role="status">
          {label(
            "ذخیرهٔ پیش‌نویس ممکن نشد؛ متن فعلاً فقط در این صفحه است.",
            "This draft could not be saved; it remains on this page for now.",
            "Der Entwurf konnte nicht gespeichert werden und bleibt vorerst nur auf dieser Seite.",
          )}
        </p>
      )}
    </section>
  );
}
