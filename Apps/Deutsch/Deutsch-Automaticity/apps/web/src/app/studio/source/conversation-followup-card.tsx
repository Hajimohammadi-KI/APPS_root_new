"use client";

import { useEffect, useRef, useState } from "react";
import {
  conversationFollowup,
  readSupportLanguage,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
import { playLocalSpeechReference } from "@automaticity/learning-core/speech";
import {
  readConversationDraft,
  saveConversationDraft,
} from "./conversation-draft";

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
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<[string, string, string, string]>([
    "",
    "",
    "",
    "",
  ]);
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
      setAnswers([
        savedAnswer(1),
        savedAnswer(2),
        savedAnswer(3),
        savedAnswer(4),
      ]);
    } catch {
      setSaveError(true);
    }
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("automaticity:support-language", refresh);
    };
  }, [language, topicId]);
  const fa = (supportLanguage ?? support) === "fa";
  const label = (farsi: string, english: string, german: string) =>
    fa ? farsi : language === "en" ? english : german;
  function save(turn: Turn, value: string) {
    setAnswers((previous) => {
      const next: [string, string, string, string] = [...previous];
      next[turn] = value;
      return next;
    });
    try {
      setSaveError(
        !saveConversationDraft(
          language,
          draftTopic(topicId, turn + 1),
          value,
          false,
          window.localStorage,
        ),
      );
    } catch {
      setSaveError(true);
    }
  }
  function ask(response: string, turn: Turn) {
    const next = conversationFollowup(
      language,
      response,
      turn > 0 ? { avoidPrompts: questions.slice(0, turn) } : undefined,
    );
    if (!next) return;
    setQuestions((previous) =>
      turn === 0
        ? [next.prompt]
        : previous.length >= turn
          ? [...previous.slice(0, turn), next.prompt]
          : previous,
    );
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
              {question}
            </p>
            <button
              type="button"
              disabled={!ready}
              onClick={() => listen(question)}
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
              value={answers[turn]}
              rows={3}
              onChange={(event) => save(turn, event.target.value)}
            />
            {turn < 3 && (
              <button
                type="button"
                disabled={
                  !ready || !conversationFollowup(language, answers[turn])
                }
                onClick={() => ask(answers[turn], (turn + 1) as Turn)}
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
