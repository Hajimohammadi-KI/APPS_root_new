import { useEffect, useRef, useState } from "react";
import type {
  CoachAttempt,
  CoachResponse,
  CoachTask,
  CoachState,
  coachDraftSlot,
} from "@automaticity/learning-core/automaticity";
import { CoachVoice, useAnswerError } from "./coach-voice";
import type { transferTurn } from "./coach-transfer-model";
import type { SoundTiming } from "./coach-recorder";

type Domain = CoachTask["domain"];
type Turn = { de: string; en: string; fa: string };
type Scenario = {
  de: string;
  en: string;
  turns: readonly [Turn, Turn, Turn, Turn, Turn];
};

const scenarios: Record<Domain, Scenario> = {
  study: {
    de: "Mündliche Prüfung",
    en: "Oral exam",
    turns: [
      {
        de: "Ein Pfeil von Kurs A zu Kurs B bedeutet, dass A Voraussetzung für B ist. Wie liest du den Weg A → B → C?",
        en: "An arrow from course A to course B means A is a prerequisite for B. How would you explain the path A → B → C?",
        fa: "در امتحان شفاهی، ترتیب پیش‌نیازهای این سه درس را توضیح بده.",
      },
      {
        de: "Im Diagramm steht jetzt auch ein Pfeil von C zu A. Was bedeutet das für die Kurswahl?",
        en: "The diagram now has an arrow from C back to A. What does that mean for a student choosing courses?",
        fa: "یک پیکان برگشتی اضافه شده است. پیامدش را برای انتخاب درس توضیح بده.",
      },
      {
        de: "Die Tabelle nennt A als Voraussetzung für B, der Graph zeigt aber B → A. Wie würdest du den Widerspruch klären?",
        en: "The table says A is required for B, but the graph shows B → A. How would you resolve that conflict?",
        fa: "داده‌های جدول و نمودار با هم سازگار نیستند. روش بررسی‌ات را شرح بده.",
      },
      {
        de: "Die Universität hat 500 Kurse. Wie würde dein Algorithmus eine mögliche Reihenfolge ermitteln?",
        en: "There are 500 courses. How would your algorithm find a possible order?",
        fa: "روش پیدا کردن ترتیب درس‌ها را گام‌به‌گام شرح بده.",
      },
      {
        de: "Ein Team plant ein Softwareprojekt. Wie würdest du ihm mit derselben Idee erklären, welche Aufgabe zuerst kommt?",
        en: "A team is planning a software project. How would you use the same idea to explain which task comes first?",
        fa: "همان الگوی زبانی را برای توضیح ترتیب کارهای یک پروژه به کار ببر.",
      },
    ],
  },
  thesis: {
    de: "Gespräch mit der Betreuungsperson",
    en: "Meeting your supervisor",
    turns: [
      {
        de: "Dein Sprachmodell soll Widersprüche in Texten erkennen. Wie erklärst du deine Forschungsfrage an einem Beispiel?",
        en: "Your language model is meant to detect contradictions in texts. How would you explain your research question with an example?",
        fa: "پرسش پژوهش دربارهٔ تشخیص تناقض را با یک مثال کوتاه توضیح بده.",
      },
      {
        de: "Deine Betreuerin schlägt eine einfache Wortsuche vor. Wie begründest du die Wahl deiner Methode?",
        en: "Your supervisor suggests a simple keyword search. How would you justify your choice of method?",
        fa: "در برابر پیشنهاد جست‌وجوی سادهٔ واژه‌ها، دلیل انتخاب روشت را بگو.",
      },
      {
        de: "Das Modell erkennt acht von zehn Widersprüchen. Welche Aussage lässt dieses Ergebnis zu?",
        en: "The model detects eight out of ten contradictions. What conclusion can you draw from that result?",
        fa: "نتیجهٔ این آزمون کوچک را با توجه به محدودیت داده‌ها تفسیر کن.",
      },
      {
        de: "Zwei Personen bewerten denselben Text unterschiedlich. Wie gehst du damit in der Auswertung um?",
        en: "Two people disagree about the same text. How would you handle that in your evaluation?",
        fa: "برای اختلاف نظر دو ارزیاب در تحلیل نتایج راهی پیشنهاد بده.",
      },
      {
        de: "Eine Redaktion will das Modell für Nachrichten nutzen. Wie erklärst du ihr die Grenzen des Tests?",
        en: "A newsroom wants to use the model for news articles. How would you explain the limits of the test to the editors?",
        fa: "همان الگوی زبانی را برای توضیح محدودیت آزمون به یک گروه غیردانشگاهی به کار ببر.",
      },
    ],
  },
  work: {
    de: "Vorstellungsgespräch",
    en: "Job interview",
    turns: [
      {
        de: "Du bewirbst dich bei einem Softwareteam. Wie würdest du neue Supportanfragen automatisch nach Dringlichkeit sortieren?",
        en: "You are interviewing for a software job. How would you sort incoming support requests by urgency automatically?",
        fa: "در مصاحبهٔ شغلی روشت را برای اولویت‌بندی خودکار درخواست‌ها شرح بده.",
      },
      {
        de: "Ein Kunde meldet einen Ausfall, ohne das Wort „dringend“ zu verwenden. Wie sollte das System reagieren?",
        en: "A customer reports an outage without using the word “urgent”. What should the system do?",
        fa: "برای یک درخواست مهم که نشانهٔ معمول فوریت را ندارد راهکار بده.",
      },
      {
        de: "Eine Kollegin möchte alle Anfragen von Hand prüfen. Wie vergleichst du die beiden Verfahren?",
        en: "A colleague wants to review every request by hand. How would you compare the two approaches?",
        fa: "مزایا و محدودیت‌های بررسی دستی و خودکار را مقایسه کن.",
      },
      {
        de: "Die erste Version stuft eine wichtige Nachricht falsch ein. Wie würdest du den Fehler im Team besprechen?",
        en: "The first version gives an important message the wrong priority. How would you discuss the mistake with your team?",
        fa: "خطا را برای همکارانت شرح بده و گام بعدی را پیشنهاد کن.",
      },
      {
        de: "Du leitest jetzt ein Hochschulprojekt. Wie würdest du die Aufgaben bei knapper Zeit verteilen?",
        en: "You are now leading a university project. How would you divide up the work with very little time left?",
        fa: "این بار همان الگوی زبانی را برای تقسیم کار یک پروژهٔ دانشگاهی به کار ببر.",
      },
    ],
  },
  life: {
    de: "Unterwegs mit der Bahn",
    en: "Travelling by train",
    turns: [
      {
        de: "Dein Zug hat zwanzig Minuten Verspätung. Wie erklärst du am Telefon, dass du es nicht rechtzeitig zum Termin schaffst?",
        en: "Your train is twenty minutes late. How would you explain over the phone that you will miss your appointment?",
        fa: "تلفنی توضیح بده چرا به‌موقع به قرار نمی‌رسی.",
      },
      {
        de: "Die Praxis bietet dir einen Termin am Freitag an, aber du hast eine Prüfung. Wie bittest du um einen anderen Termin?",
        en: "The clinic offers you a Friday appointment, but you have an exam. How would you ask for another time?",
        fa: "برای گرفتن وقت دیگری مؤدبانه درخواستت را مطرح کن.",
      },
      {
        de: "Am Bahnhof gibt es zwei widersprüchliche Durchsagen zum Gleis. Wie fragst du am Schalter nach?",
        en: "Two station announcements give different platform numbers. How would you ask the ticket clerk for clarification?",
        fa: "از کارمند ایستگاه بخواه ابهام شمارهٔ سکو را برطرف کند.",
      },
      {
        de: "Du kannst den Bus nehmen oder auf den nächsten Zug warten. Wie begründest du deine Entscheidung?",
        en: "You can take a bus or wait for the next train. How would you explain your choice?",
        fa: "دو راه را مقایسه کن و دلیل انتخابت را بگو.",
      },
      {
        de: "Auf dem Weg zu einem wichtigen Kundentermin fällt dein Zug aus. Wie schlägst du eine Alternative vor?",
        en: "Your train to a client meeting is cancelled. How would you suggest an alternative to the client?",
        fa: "همان الگوی زبانی را برای پیشنهاد جایگزین به یک مشتری به کار ببر.",
      },
    ],
  },
};
const domains: readonly Domain[] = ["study", "thesis", "work", "life"];

// Use a follow-up only within the current scenario. A new setting starts
// with its own question, and repeated cues must not trap a learner in a loop.
const followUps: Record<NonNullable<CoachAttempt["cue"]>, Turn> = {
  uncertain: {
    de: "Welche Information würdest du zuerst klären, um sicherer zu sein?",
    en: "What information would you clarify first to feel more certain?",
    fa: "برای اطمینان بیشتر اول کدام نکته را روشن می‌کنی؟",
  },
  reason: {
    de: "Mit welchem Beispiel kannst du deine Begründung stützen?",
    en: "What example would support your reasoning?",
    fa: "با چه مثالی می‌توانی از دلیلت پشتیبانی کنی؟",
  },
  compare: {
    de: "Welcher Unterschied ist für deine Entscheidung am wichtigsten?",
    en: "Which difference matters most for your decision?",
    fa: "کدام تفاوت برای تصمیمت مهم‌تر است؟",
  },
  condition: {
    de: "Was würdest du tun, wenn diese Voraussetzung wegfiele?",
    en: "What would you do if that condition no longer applied?",
    fa: "اگر این شرط برقرار نبود چه می‌کردی؟",
  },
};
interface Props {
  // The guided sequence reuses the same draft and microphone as free conversation.
  sequence?: ReturnType<typeof transferTurn>;
  cue?: CoachAttempt["cue"];
  task: CoachTask;
  source?: { state: CoachState; slot: () => ReturnType<typeof coachDraftSlot> };
  round: number;
  onBusy: (busy: boolean) => void;
  onAnswer: (response: CoachResponse, sound?: SoundTiming | null) => boolean;
}
export function CoachConversation({
  sequence,
  task,
  round,
  cue,
  onAnswer,
  onBusy,
  source,
}: Props) {
  const turn = Math.max(0, Math.floor(round));
  const domain =
    sequence?.domain ??
    domains[
      (domains.indexOf(task.domain) + Math.floor(turn / 5)) % domains.length
    ] ??
    task.domain;
  const scenario = scenarios[domain];
  const prompt =
    sequence?.prompt ??
    (cue && turn % 5 !== 0
      ? followUps[cue]
      : (scenario.turns[turn % 5] ?? scenario.turns[0]));
  const language = task.language,
    en = language === "en";
  const label = en
    ? { study: "Studies", thesis: "Thesis", work: "Work", life: "Daily life" }
    : {
        study: "Studium",
        thesis: "Bachelorarbeit",
        work: "Beruf",
        life: "Alltag",
      };
  const stage = en
    ? {
        first: "1/3 · Free response",
        retry: "2/3 · From memory",
        transfer: "3/3 · New setting",
      }
    : {
        first: "1/3 · Frei sprechen",
        retry: "2/3 · Aus dem Gedächtnis",
        transfer: "3/3 · Neue Situation",
      };
  return (
    <section
      className="ac-stack"
      data-conversation=""
      data-turn={sequence?.step}
      data-domain={domain}
      lang={language}
      dir="ltr"
      aria-labelledby="conversation-question"
    >
      <div className="ac-intro">
        <span className="ac-kicker">
          {sequence
            ? `${label[domain]} · ${stage[sequence.step]}`
            : `${scenario[language]} · ${(turn % 5) + 1}/5`}
        </span>
        <span>{task.title}</span>
      </div>
      <div className="ac-prompt">
        {/* Give keyboard users a stable starting point for the new scenario. */}
        <h2 id="conversation-question" data-coach-heading="" tabIndex={-1}>
          {prompt[language]}
        </h2>
        <p lang="fa" dir="rtl">
          {prompt.fa}
        </p>
      </div>
      <p>
        {sequence?.step === "retry"
          ? en
            ? "Rephrase one sentence without looking back."
            : "Formuliere einen Satz neu, ohne nachzusehen."
          : sequence?.step === "transfer"
            ? en
              ? "Use the same pattern independently in this setting."
              : "Nutze dasselbe Muster jetzt selbstständig in dieser Situation."
            : en
              ? "Aim for two minutes of free speech. Try the pattern once. The recorder stops after three minutes. No grade."
              : "Ziel sind zwei Minuten freies Sprechen. Nutze das Muster einmal. Die Aufnahme stoppt nach drei Minuten. Ohne Bewertung."}
      </p>
      {sequence?.step === "first" ? (
        <small lang="fa" dir="rtl">
          بدون متن آماده پاسخ بده. مرحله، نتیجهٔ مقایسه و تأیید اختیاری‌ات
          دربارهٔ گفتار بدون متن در یادداشت محلی می‌ماند. در گزارش پایانی
          می‌توانی این یادداشت‌ها را پاک کنی.
        </small>
      ) : null}
      <OpenResponse
        key={`${task.id}-${turn}`}
        allowSoundTiming={Boolean(sequence && sequence.step !== "retry")}
        language={language}
        source={source}
        onAnswer={onAnswer}
        onBusy={onBusy}
      />
    </section>
  );
}

function OpenResponse({
  allowSoundTiming,
  language,
  source,
  onAnswer,
  onBusy,
}: Pick<Props, "onAnswer" | "onBusy"> & {
  language: CoachTask["language"];
  allowSoundTiming: boolean;
  source: Props["source"];
}) {
  const en = language === "en";
  const [slot] = useState(() => {
    try {
      return source?.slot();
    } catch {
      return null;
    }
  });
  const [problem, setProblem] = useState(slot === null);
  const [recover, setRecover] = useState(!!slot?.differentPrompt);
  const error = useAnswerError("conversation-question");
  const [draft, setDraft] = useState(
    slot?.differentPrompt ? "" : (slot?.draft?.text ?? ""),
  );
  const pasted = useRef(slot?.draft?.pasted ?? false);
  // Keep sound summaries separate from answers and their synced drafts.
  function confirm(response: CoachResponse, sound: SoundTiming | null = null) {
    if (!slot) return onAnswer(response, sound);
    try {
      return slot.confirm(() => onAnswer(response, sound));
    } catch {
      setProblem(true);
      return false;
    }
  }
  const [recording, setRecording] = useState(false);
  const busy = useRef(onBusy);
  useEffect(() => {
    busy.current = onBusy;
  }, [onBusy]);
  useEffect(() => {
    busy.current(Boolean(slot?.draft?.text));
    return () => busy.current(false);
  }, [slot]);
  // A pre-upgrade draft answered a different question. Let the learner recover
  // it explicitly and treat reuse as assistance, never a new unaided response.
  if (recover && slot?.draft && source) {
    const recoveredText = slot.draft.text;
    function resolveDraft(text: string) {
      if (!slot || !source) return;
      try {
        slot.write(source.state, text, Boolean(text), false);
        pasted.current = Boolean(text);
        setDraft(text);
        busy.current(Boolean(text));
        setRecover(false);
        setProblem(false);
      } catch {
        setProblem(true);
      }
    }
    return (
      <section data-recover-turn="" className="ac-stack">
        <p lang="fa" dir="rtl">
          این پیش‌نویس از سؤال نسخهٔ قبلی مانده است. اگر آن را برای سؤال جدید
          استفاده کنی، پاسخ کمکی محسوب می‌شود. در صورت نیاز پیش از حذف، آن را
          کپی کن.
        </p>
        <p className="ac-quote" dir="auto">
          {recoveredText}
        </p>
        <div className="ac-actions">
          <button type="button" onClick={() => resolveDraft(recoveredText)}>
            {en ? "Reuse this draft" : "Entwurf übernehmen"}
          </button>
          <button type="button" onClick={() => resolveDraft("")}>
            {en ? "Discard and start fresh" : "Verwerfen und neu beginnen"}
          </button>
        </div>
        {problem ? (
          <p role="alert" lang="fa" dir="rtl">
            ذخیره ممکن نشد. متن را کپی کن و صفحه را دوباره باز کن.
          </p>
        ) : null}
      </section>
    );
  }
  return (
    <div className="ac-inputs">
      <CoachVoice
        language={language}
        purpose="conversation"
        allowSoundTiming={allowSoundTiming}
        disabled={draft.length > 0}
        onBusy={(value) => {
          setRecording(value);
          busy.current(value || !!draft);
        }}
        onSubmit={(durationMs, text, sound) =>
          confirm(
            text.trim()
              ? {
                  mode: "text",
                  text,
                  transcribedMs: durationMs,
                  latencyMs: null,
                }
              : { mode: "speech", durationMs },
            sound,
          )
        }
      />
      <form
        className="ac-stack"
        onSubmit={(event) => {
          event.preventDefault();
          if (recording || !draft.trim()) return;
          if (
            confirm({
              mode: "text",
              text: draft,
              pasted: pasted.current,
              latencyMs: null,
            })
          ) {
            setDraft("");
            busy.current(false);
          }
        }}
      >
        <label htmlFor="conversation-response">
          {en ? "Or write your response" : "Oder antworte schriftlich"}
        </label>
        <textarea
          data-conversation-response=""
          id="conversation-response"
          {...error.attributes}
          rows={4}
          maxLength={2000}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          value={draft}
          readOnly={recording}
          onPaste={() => {
            pasted.current = true;
          }}
          onDrop={() => {
            pasted.current = true;
          }}
          onChange={(event) => {
            const value = event.currentTarget.value;
            if (
              ["insertFromPaste", "insertFromDrop"].includes(
                (event.nativeEvent as InputEvent).inputType,
              )
            )
              pasted.current = true;
            setDraft(value);
            busy.current(value.length > 0);
            if (source && slot) {
              try {
                slot.write(source.state, value, pasted.current, false);
                setProblem(false);
              } catch {
                setProblem(true);
              }
            }
          }}
        />
        {error.message}
        {problem ? (
          <p role="alert" dir="rtl" lang="fa">
            ذخیرهٔ پیش‌نویس ممکن نشد. برای حفظ متن، آن را کپی کن و صفحه را
            دوباره باز کن.
          </p>
        ) : null}
        <button
          className="dc-main"
          type="submit"
          data-conversation-send=""
          disabled={recording || !draft.trim()}
        >
          {en ? "Finish this turn" : "Beitrag abschließen"}
        </button>
      </form>
    </div>
  );
}
