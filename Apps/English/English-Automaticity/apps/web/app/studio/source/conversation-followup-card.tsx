"use client";

import { useEffect, useRef, useState } from "react";
import {
  conversationFollowup,
  followupContext,
  readFollowupDraft,
  saveFollowupDraft,
  listFollowupDrafts,
  type FollowupDraft,
  readSupportLanguage,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
import { playLocalSpeechReference } from "@automaticity/learning-core/speech";
import { readConversationDraft } from "./conversation-draft";

type Language = "en" | "de";
type Turn = 0 | 1 | 2 | 3;
const draftTopic = (topicId: string, turn: number) =>
  `${topicId}:followup:${turn}`;

/** نوبت‌های متنی از متن اصلی مستقل‌اند؛ هیچ پاسخی وارد ارزیابی یا صوت قبلی نمی‌شود. */
export function ConversationFollowupCard({
  language,
  topicId,
  transcript,
  ready,
  voiceLocale,
  supportLanguage,
}: Readonly<{
  language: Language;
  topicId: string;
  transcript: string;
  ready: boolean;
  voiceLocale: "en-US" | "en-GB" | "de-DE";
  supportLanguage?: SupportLanguage;
}>) {
  const [support, setSupport] = useState<SupportLanguage | null>(null);
  const [questions, setQuestions] = useState<
    Pick<FollowupDraft, "context" | "prompt" | "answer">[]
  >([]);
  const [history, setHistory] = useState<FollowupDraft[]>([]);
  const [legacy, setLegacy] = useState<string[]>([]);
  const [saveError, setSaveError] = useState(false);
  const [voiceError, setVoiceError] = useState(false);
  const voiceRun = useRef(0);
  const voiceAbort = useRef<AbortController | null>(null);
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
    setQuestions((current) =>
      current[0]?.context === followupContext(transcript, []) ? current : [],
    );
  }, [transcript, language, topicId]);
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
    const next = conversationFollowup(
      language,
      response,
      turn > 0
        ? { avoidPrompts: questions.slice(0, turn).map((q) => q.prompt) }
        : undefined,
    );
    if (!next) return;
    const previous = questions.slice(0, turn);
    if (previous.length !== turn) return;
    const context = followupContext(transcript, previous);
    try {
      const answer = readFollowupDraft(
        window.localStorage,
        language,
        topicId,
        context,
        next.prompt,
      );
      setQuestions([...previous, { context, prompt: next.prompt, answer }]);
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
          "چهار سؤال پیگیری محلی بر اساس متن پاسخ ساخته می‌شود. پاسخ‌ها جدا ذخیره می‌شوند و نمره ندارند.",
          "Four local follow-up prompts depend on your response. Drafts are saved separately and are not scored.",
          "Vier lokale Rückfragen richten sich nach deiner Antwort. Entwürfe werden getrennt gespeichert und nicht bewertet.",
        )}
      </p>
      <button
        type="button"
        disabled={!ready || !conversationFollowup(language, transcript)}
        onClick={() => ask(transcript, 0)}
      >
        {label("پرسش پیگیری", "Ask a follow-up", "Rückfrage stellen")}
      </button>
      {questions.map((question, index) => {
        const turn = index as Turn;
        const id = `conversation-followup-${turn + 1}`;
        return (
          <div key={id}>
            <p lang={language} dir="ltr">
              {question.prompt}
            </p>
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
              onChange={(event) => save(turn, event.target.value)}
            />
            {turn < 3 && (
              <button
                type="button"
                disabled={
                  !ready || !conversationFollowup(language, question.answer)
                }
                onClick={() => ask(question.answer, (turn + 1) as Turn)}
              >
                {label(
                  ["پرسش دوم", "پرسش سوم", "پرسش چهارم"][turn]!,
                  [
                    "Ask a second question",
                    "Ask a third question",
                    "Ask a fourth question",
                  ][turn]!,
                  ["Zweite Rückfrage", "Dritte Rückfrage", "Vierte Rückfrage"][
                    turn
                  ]!,
                )}
              </button>
            )}
          </div>
        );
      })}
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
