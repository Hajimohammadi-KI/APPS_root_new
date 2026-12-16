"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  Clock3,
  Eye,
  MessagesSquare,
  Sprout,
} from "lucide-react";
import {
  MINUTES,
  optionsKey,
  optionsFor,
  parseOptions,
  readSupportLanguage,
  saveOptions,
  watchLearnerOptions,
  OPTIONS_CHANGE,
  type LearnerOptions,
  type LearnerAid,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";

type Language = "en" | "de";
type Words = readonly [string, string, string];
const labels: Record<LearnerAid, readonly [Words, Words]> = {
  focus: [
    ["حواسم پرت می‌شود", "I get distracted", "Ich bin leicht abgelenkt"],
    [
      "یک کار در هر مرحله، با امکان نمایش بقیه",
      "One task at a time, with an option to show more",
      "Eine Aufgabe im Blick, mehr auf Wunsch",
    ],
  ],
  reading: [
    ["خط را گم می‌کنم", "I lose my place", "Ich verliere die Zeile"],
    [
      "فاصلهٔ بیشتر و خواندن سؤال با صدا",
      "More spacing and a read-aloud tool",
      "Mehr Abstand und Vorlesen",
    ],
  ],
  large: [
    ["متن درشت می‌خواهم", "I need larger text", "Ich brauche größere Schrift"],
    [
      "سؤال و پاسخ درشت‌تر",
      "Larger questions and answers",
      "Größere Aufgaben und Antworten",
    ],
  ],
  contrast: [
    [
      "رنگ‌ها را سخت تشخیص می‌دهم",
      "Colours are hard to distinguish",
      "Farben sind schwer zu unterscheiden",
    ],
    [
      "کنتراست بیشتر و نشانه‌های متنی",
      "Stronger contrast and text cues",
      "Mehr Kontrast und Texthinweise",
    ],
  ],
  motor: [
    [
      "زدن دکمه‌ها سخت است",
      "Small controls are difficult",
      "Kleine Tasten sind schwierig",
    ],
    [
      "دکمه‌های بزرگ‌تر و نشانگر واضح صفحه‌کلید",
      "Bigger targets and a clear keyboard outline",
      "Größere Ziele und deutlicher Tastaturfokus",
    ],
  ],
  breaks: [
    ["زود خسته می‌شوم", "I tire quickly", "Ich werde schnell müde"],
    [
      "یادآوری استراحت، بدون قطع تمرین",
      "A break reminder without stopping your work",
      "Pausenhinweis ohne Unterbrechung",
    ],
  ],
  resume: [
    ["وقت کمی دارم", "I have little time", "Ich habe wenig Zeit"],
    [
      "خروج سریع و ادامه از پیش‌نویس",
      "A quick way to stop and resume your draft",
      "Schnell aufhören und am Entwurf weiterüben",
    ],
  ],
  calm: [
    [
      "از اشتباه یا زمان می‌ترسم",
      "Mistakes or timing make me anxious",
      "Fehler oder Zeitdruck belasten mich",
    ],
    [
      "تمرین آرام بدون ثبت زمان پاسخ",
      "Practise without tracking response time",
      "In Ruhe ohne Messung der Antwortzeit",
    ],
  ],
  confidence: [
    [
      "پیشرفتم را نمی‌بینم",
      "I lose sight of my progress",
      "Ich sehe meine Fortschritte nicht",
    ],
    [
      "دیدن قدم‌های انجام‌شده بعد از هر پاسخ",
      "See what you’ve done after each response",
      "Nach jeder Antwort sehen, was geschafft ist",
    ],
  ],
  guide: [
    [
      "نمی‌دانم از کجا شروع کنم",
      "I need help getting started",
      "Ich brauche Hilfe beim Einstieg",
    ],
    [
      "راهنمای قدم‌به‌قدم برای هر سؤال",
      "Step-by-step directions for each task",
      "Schritt für Schritt durch jede Aufgabe",
    ],
  ],
  voice: [
    [
      "گفتن جمله برایم سخت است",
      "Speaking is difficult",
      "Sprechen fällt mir schwer",
    ],
    [
      "شمرده گوش بده و بخش‌به‌بخش تکرار کن",
      "Listen slowly and repeat in small parts",
      "Langsam hören und in Teilen nachsprechen",
    ],
  ],
  text: [
    [
      "به جای صدا متن می‌خواهم",
      "I prefer text to audio",
      "Ich bevorzuge Text statt Ton",
    ],
    [
      "متن همراه صدا و تمرین بدون میکروفون",
      "Text alongside audio and a way to type instead",
      "Mitlesen und ohne Mikrofon tippen",
    ],
  ],
  memory: [
    ["زود فراموش می‌کنم", "I forget easily", "Ich vergesse schnell"],
    [
      "بازیابی از حافظه و دسترسی به مرورهای موعددار",
      "Recall cues and quick access to due reviews",
      "Abrufhilfen und fällige Wiederholungen",
    ],
  ],
  everyday: [
    ["در ذهنم ترجمه می‌کنم", "I translate in my head", "Ich übersetze im Kopf"],
    [
      "یک موقعیت واقعی برای جواب دادن به زبان درس",
      "Respond directly to an everyday situation",
      "Direkt in einer Alltagssituation antworten",
    ],
  ],
  offline: [
    [
      "اینترنتم ضعیف است",
      "My connection is unreliable",
      "Mein Internet ist instabil",
    ],
    [
      "وضعیت اتصال و بررسی آمادگی تمرین آفلاین",
      "Connection and offline practice readiness",
      "Verbindung und Offline-Verfügbarkeit prüfen",
    ],
  ],
};
const groups = [
  {
    icon: Eye,
    heading: ["خواندن و تمرکز", "Reading and focus", "Lesen und Fokus"],
    ids: ["focus", "reading", "large", "contrast", "motor"],
  },
  {
    icon: Clock3,
    heading: ["وقت و انرژی", "Time and energy", "Zeit und Energie"],
    ids: ["breaks", "resume", "calm", "confidence"],
  },
  {
    icon: MessagesSquare,
    heading: ["گفتن و یادگیری", "Speech and learning", "Sprechen und Lernen"],
    ids: ["voice", "text", "memory", "everyday"],
  },
  {
    icon: Sprout,
    heading: ["راهنما و دسترسی", "Help and access", "Hilfe und Zugang"],
    ids: ["guide", "offline"],
  },
] as const;

export function SupportDisplay({ language }: { language: Language }) {
  useEffect(() => watchLearnerOptions(language), [language]);
  return null;
}
export function LearningSupport({ language }: { language: Language }) {
  const ref = useRef<HTMLDialogElement>(null),
    initial = useRef<string | null>(null);
  const title = useId(),
    intro = useId();
  const [stored, setStored] = useState<LearnerOptions>(() => optionsFor([], 5));
  const [draft, setDraft] = useState(stored),
    [failed, setFailed] = useState(false),
    [confirmed, setConfirmed] = useState(false);
  const [locale, setLocale] = useState<SupportLanguage>(language);
  useEffect(() => {
    const refresh = () => setLocale(readSupportLanguage(language));
    refresh();
    const off = watchLearnerOptions(language, setStored);
    window.addEventListener("automaticity:support-language", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      off();
      window.removeEventListener("automaticity:support-language", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [language]);
  const fa = locale === "fa",
    idx = fa ? 0 : locale === "de" ? 2 : 1;
  const tr = (...words: Words) => words[idx];
  const num = (n: number) => n.toLocaleString(locale);
  const count = stored.aids.length;
  function show() {
    try {
      initial.current = localStorage.getItem(optionsKey(language));
    } catch {
      initial.current = null;
    }
    setDraft(parseOptions(initial.current) ?? optionsFor([], 5));
    setFailed(false);
    setConfirmed(false);
    ref.current?.showModal();
    ref.current?.querySelector(".ls-body")?.scrollTo(0, 0);
  }
  function apply() {
    if (!saveOptions(language, draft, undefined, initial.current)) {
      setFailed(true);
      return;
    }
    window.dispatchEvent(new Event(OPTIONS_CHANGE));
    setConfirmed(true);
    ref.current?.close();
  }
  function choose(key: LearnerAid, checked: boolean) {
    setDraft((prev) =>
      optionsFor(
        checked ? [...prev.aids, key] : prev.aids.filter((a) => a !== key),
        prev.minutes,
      ),
    );
  }
  const minutes = tr("دقیقه", "min", "Min.");
  const close = tr(
    "بستن بدون تغییر",
    "Close without saving",
    "Ohne Speichern schließen",
  );
  return (
    <div
      className="ls-host"
      id="learning-support"
      dir={fa ? "rtl" : "ltr"}
      lang={locale}
    >
      <button
        className="ls-open"
        data-support-open=""
        type="button"
        onClick={show}
        aria-haspopup="dialog"
      >
        <span className="ls-mark">
          <SlidersHorizontal aria-hidden="true" />
        </span>
        <span>
          <strong>
            {count
              ? tr(
                  "کمک‌های یادگیری من",
                  "My learning tools",
                  "Meine Lernhilfen",
                )
              : tr(
                  "چطور راحت‌تر یاد می‌گیری؟",
                  "What helps you learn?",
                  "Was hilft dir beim Lernen?",
                )}
          </strong>
          <small>
            {count
              ? tr(
                  `${num(count)} انتخاب · تغییر کمک‌ها`,
                  `${count} selected · Edit tools`,
                  `${count} gewählt · Ändern`,
                )
              : tr(
                  "کمک‌های دلخواهت را انتخاب کن",
                  "Choose your learning tools",
                  "Lernhilfen auswählen",
                )}
          </small>
        </span>
        {fa ? (
          <ChevronLeft aria-hidden="true" />
        ) : (
          <ChevronRight aria-hidden="true" />
        )}
      </button>
      <span className="ls-sr" role="status">
        {confirmed
          ? tr(
              "انتخاب‌ها ذخیره شد.",
              "Preferences saved.",
              "Auswahl gespeichert.",
            )
          : ""}
      </span>
      <dialog
        data-learning-support=""
        className="ls-modal"
        ref={ref}
        aria-labelledby={title}
        aria-describedby={intro}
      >
        <div className="ls-inner">
          <header className="ls-head">
            <h2 id={title}>
              {tr(
                "چه چیزی کمکت می‌کند؟",
                "What helps you learn?",
                "Was hilft dir beim Lernen?",
              )}
            </h2>
            <button
              className="ls-icon"
              type="button"
              aria-label={close}
              onClick={() => ref.current?.close()}
            >
              <X aria-hidden="true" />
            </button>
          </header>
          <div className="ls-body">
            <p id={intro}>
              {tr(
                "هر چند مورد که می‌خواهی انتخاب کن. بعداً در تنظیمات تغییرشان بده. انتخاب‌ها روی همین دستگاه می‌مانند.",
                "Pick any combination. Change it in Settings anytime. Choices stay on this device.",
                "Wähle mehrere Hilfen aus. Du kannst sie in den Einstellungen ändern. Die Auswahl bleibt auf diesem Gerät.",
              )}
            </p>
            {groups.map(({ heading, ids, icon: Icon }) => (
              <fieldset key={heading[1]}>
                <legend>
                  <Icon aria-hidden="true" />
                  {heading[idx]}
                </legend>
                <div className="ls-choices">
                  {ids.map((key) => (
                    <label key={key} className="ls-choice">
                      <input
                        type="checkbox"
                        value={key}
                        checked={draft.aids.includes(key)}
                        onChange={(event) =>
                          choose(key, event.currentTarget.checked)
                        }
                      />
                      <span>
                        <strong>{tr(...labels[key][0])}</strong>
                        <small>{tr(...labels[key][1])}</small>
                      </span>
                    </label>
                  ))}
                </div>
                {ids.some((id) => id === "breaks") &&
                draft.aids.includes("breaks") ? (
                  <fieldset className="ls-time">
                    <legend>
                      {tr("استراحت بعد از", "Remind me after", "Pause nach")}
                    </legend>
                    <div>
                      {MINUTES.map((n) => (
                        <label key={n}>
                          <input
                            type="radio"
                            name="support-minutes"
                            value={n}
                            checked={draft.minutes === n}
                            onChange={() =>
                              setDraft((prev) => ({ ...prev, minutes: n }))
                            }
                          />
                          {num(n)} {minutes}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ) : null}
              </fieldset>
            ))}
            <button
              className="ls-clear"
              data-clear-support=""
              type="button"
              onClick={() => setDraft(optionsFor([], 5))}
            >
              {tr(
                "برداشتن همهٔ انتخاب‌ها",
                "Clear all choices",
                "Alle abwählen",
              )}
            </button>
          </div>
          <div className="ls-foot">
            {failed ? (
              <p role="alert">
                {tr(
                  "ذخیره نشد. پنجره را ببند و فضای ذخیره یا تغییر در برگهٔ دیگر را بررسی کن.",
                  "Could not save. Reopen to check for changes in another tab or check device storage.",
                  "Speichern fehlgeschlagen. Prüfe andere Tabs oder den Gerätespeicher.",
                )}
              </p>
            ) : null}
            <span aria-live="polite">
              {tr(
                `${num(draft.aids.length)} انتخاب`,
                `${draft.aids.length} selected`,
                `${draft.aids.length} gewählt`,
              )}
            </span>
            <button
              type="button"
              className="ls-apply"
              data-apply-support=""
              onClick={apply}
            >
              <Check aria-hidden="true" />
              {tr("ذخیره", "Save", "Speichern")}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
