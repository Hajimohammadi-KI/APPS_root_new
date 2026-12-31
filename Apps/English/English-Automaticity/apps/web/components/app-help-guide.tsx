"use client";
import { useEffect, useRef, useState } from "react";
import {
  getAppUsageGuide,
  getAppHelpManual,
  readSupportLanguage,
  supportLanguageKey,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
type Target = "en" | "de";
const localName = { en: "English", de: "Deutsch", fa: "فارسی" } as const;
const actionClass =
  "inline-flex min-h-11 items-center rounded-lg border border-[#cfe0e4] px-3 py-1 font-semibold text-[#00676b] underline underline-offset-4 break-words";
const chapterClass = "rounded-xl border border-[#cfe0e4] bg-white p-3 sm:p-4";
const alignChapter = (href: string) => {
  if (!href.startsWith("#")) return;
  const element = document.getElementById(href.slice(1));
  if (element instanceof HTMLDetailsElement) element.open = true;
};
function requestedLanguage(target: Target) {
  const language = new URLSearchParams(window.location.search).get("lang");
  return language === "fa" || language === target ? language : null;
}
function savedLanguage(target: Target) {
  return readSupportLanguage(target) === "fa" ? "fa" : target;
}
/** Help language is intentionally independent from the learner's saved
 * explanation-language preference. Direct links may select either language. */
export function AppHelpGuide({ target }: Readonly<{ target: Target }>) {
  // The recovery boundary mounts the guide on the client. Resolve the
  // language before the first frame so a Persian deep link starts RTL.
  const [language, setLanguage] = useState<SupportLanguage>(() =>
    typeof window === "undefined"
      ? target
      : (requestedLanguage(target) ?? savedLanguage(target)),
  );
  const picked = useRef(false);
  useEffect(() => {
    const refresh = () => {
      const requested = requestedLanguage(target);
      if (requested) setLanguage(requested);
      else if (!picked.current) setLanguage(savedLanguage(target));
    };
    const changed = (event: StorageEvent) => {
      if (!event.key || event.key === supportLanguageKey(target)) refresh();
    };
    refresh();
    window.addEventListener("automaticity:support-language", refresh);
    window.addEventListener("storage", changed);
    const reveal = () => {
      const hash = location.hash;
      if (hash.startsWith("#help-") || hash === "#offline-ready") {
        alignChapter(hash);
        requestAnimationFrame(() =>
          document
            .getElementById(hash.slice(1))
            ?.scrollIntoView({ block: "start" }),
        );
      }
    };
    reveal();
    window.addEventListener("hashchange", realign);
    function realign() {
      alignChapter(location.hash);
    }
    return () => {
      window.removeEventListener("automaticity:support-language", refresh);
      window.removeEventListener("storage", changed);
      window.removeEventListener("hashchange", realign);
    };
  }, [target]);
  function choose(value: Target | "fa") {
    picked.current = true;
    setLanguage(value);
    // Preserve browser history state and the selected chapter; do not write to storage.
    const url = new URL(location.href);
    url.searchParams.set("lang", value);
    history.replaceState(history.state, "", url);
  }
  const guide = getAppUsageGuide(target, language),
    manual = getAppHelpManual(target, language);
  const rtl = language === "fa";
  const selectLabel = target === "en" ? "Help language" : "Sprache der Hilfe";
  return (
    <section
      className="mb-6 min-w-0 rounded-2xl border border-[#cfe0e4] bg-white p-4 shadow-sm sm:p-7"
      data-app-usage-guide
      id="daily-plan"
      lang={language}
      dir={rtl ? "rtl" : "ltr"}
      style={{ scrollMarginTop: 100, overflowWrap: "anywhere" }}
    >
      <div id="user-guide" style={{ scrollMarginTop: 100 }} />
      <fieldset
        className="flex min-w-0 flex-wrap gap-2 border-0 p-0"
        data-help-languages
      >
        {/* Sprachwechsel innerhalb der zweisprachigen Beschriftung markieren. */}
        <legend className="sr-only">
          <span lang={target} dir="ltr">
            {selectLabel}
          </span>
          {" / "}
          <span lang="fa" dir="rtl">
            زبان راهنما
          </span>
        </legend>
        {([target, "fa"] as const).map((locale) => (
          <button
            type="button"
            key={locale}
            lang={locale}
            dir={locale === "fa" ? "rtl" : "ltr"}
            aria-pressed={language === locale}
            data-help-language={locale}
            onClick={() => choose(locale)}
            className={
              "inline-flex min-h-11 items-center rounded-lg border px-4 font-bold " +
              (language === locale
                ? "border-[#00676b] bg-[#00676b] text-white"
                : "border-[#cfe0e4] bg-white text-[#00676b]")
            }
          >
            {localName[locale]}
          </button>
        ))}
      </fieldset>
      <h2 className="mt-4 text-2xl font-bold text-[#08364a]">
        {manual.heading}
      </h2>
      <p className="mt-2 leading-7 text-[#315467]">{manual.description}</p>
      <nav
        aria-label={manual.contents}
        className="mt-4 flex flex-wrap gap-2"
        data-help-toc
      >
        {manual.chapters.map((chapter) => (
          <a
            key={chapter.id}
            href={`#${chapter.id}`}
            className={actionClass}
            onClick={() => alignChapter(`#${chapter.id}`)}
          >
            {chapter.title}
          </a>
        ))}
      </nav>
      <h3 className="mt-6 text-xl font-bold text-[#08364a]">{guide.title}</h3>
      <p className="mt-2 leading-7 text-[#315467]">{guide.intro}</p>
      <ol className="mt-4 grid gap-3 p-0 sm:grid-cols-2">
        {guide.steps.map((step) => (
          <li
            className="list-none rounded-xl border border-[#d8e6e8] bg-[#f1f8f9] p-4"
            key={step.title}
          >
            <h4 className="font-bold text-[#08364a]">{step.title}</h4>
            <p className="mt-2 leading-7">{step.description}</p>
            <a
              className="mt-3 inline-flex min-h-11 items-center font-semibold text-[#00676b] underline underline-offset-4"
              href={step.href}
            >
              {step.linkLabel}
            </a>
          </li>
        ))}
      </ol>
      <div className="mt-5 grid gap-3" data-help-chapters>
        {manual.chapters.map((chapter) => (
          <details
            key={chapter.id}
            id={chapter.id}
            data-help-chapter={chapter.id}
            className={chapterClass}
            style={{ scrollMarginTop: 100 }}
          >
            <summary className="min-h-11 cursor-pointer font-bold text-[#08364a] leading-7">
              {chapter.title}
            </summary>
            <div className="mt-2 grid gap-3 leading-7">
              {chapter.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {chapter.id === "help-skills" ? (
                <div
                  className="grid gap-2 rounded-lg border border-[#cfe0e4] p-3"
                  data-oral-help=""
                >
                  <h4 className="font-bold">
                    {language === "fa"
                      ? "خودکارسازی گرامر هنگام گفتار (آزمایشی)"
                      : language === "de"
                        ? "Grammatik aus dem Gedächtnis sprechen (Pilot)"
                        : "Speak grammar from memory (pilot)"}
                  </h4>
                  <p>
                    {language === "fa"
                      ? "در مربی روزانه یک الگو را انتخاب کن، پیش از دیدن نمونه با صدای بلند پاسخ بده، مقایسه کن، از حافظه تکرار کن و یک موقعیت تازه را امتحان کن. در روز پیشنهادی برگرد. خودارزیابی نمرهٔ گفتار یا تعیین سطح نیست. می‌توانی اختیاری تا ۶۰ ثانیه روی دستگاه ضبط و گوش کنی؛ صدا فقط در حافظهٔ موقت همان تمرین می‌ماند و سپس حذف می‌شود. ارسال، رونویسی، نمره‌دهی، همگام‌سازی و پشتیبان‌گیری انجام نمی‌شود."
                      : language === "de"
                        ? "Wähle im Tagescoach ein Muster, sprich zuerst ohne Beispiel laut, vergleiche, wiederhole aus dem Gedächtnis und probiere eine andere Situation. Komm am empfohlenen Tag wieder. Die Selbstauskunft bewertet weder Aussprache noch Sprachniveau; Optional kannst du bis zu 60 Sekunden lokal aufnehmen und zum Vergleich anhören. Das Audio bleibt nur im Arbeitsspeicher dieser Aufgabe und wird danach gelöscht, ohne Versand, Transkription oder Benotung. Kein Sync oder Backup für den Pilotverlauf."
                        : "Choose one pattern in the Daily coach. Speak aloud before seeing the example, compare, repeat from memory, then try a different setting. Return on the suggested review date. Self-reports are not speaking scores or level assessments; Optional local recording (up to 60 seconds) lets you replay your answer. Audio remains in memory for this task only, then is discarded; no transmission, transcription, or scoring. No pairing or backup for this pilot history."}
                  </p>
                  <a href="/coach#oral-grammar" className={actionClass}>
                    {language === "fa"
                      ? "تمرین گفتار هدفمند"
                      : language === "de"
                        ? "Mündliche Grammatikübung"
                        : "Start oral grammar practice"}
                  </a>
                </div>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {chapter.actions.map((action) => (
                  <a
                    key={action.href}
                    href={action.href}
                    className={actionClass}
                    onClick={() => alignChapter(action.href)}
                  >
                    {action.label}
                  </a>
                ))}
              </div>
            </div>
          </details>
        ))}
      </div>
      <div
        className="mt-5 rounded-xl border border-[#cfe0e4] bg-[#eaf5f6] p-4"
        id="reminder-help"
        style={{ scrollMarginTop: 100 }}
      >
        <h3 className="font-bold text-[#08364a]">{guide.reminder.title}</h3>
        <p className="mt-2 leading-7">{guide.reminder.description}</p>
        <a
          className="mt-3 inline-flex min-h-11 items-center font-semibold text-[#00676b] underline underline-offset-4"
          href={guide.reminder.href}
        >
          {guide.reminder.linkLabel}
        </a>
      </div>
      <h3 className="mt-5 font-bold text-[#08364a]">{guide.otherTitle}</h3>
      <nav aria-label={guide.otherTitle} className="mt-2 flex flex-wrap gap-2">
        {(["grammar", "studio", "progress", "settings"] as const).map(
          (section) => (
            <a
              href={guide.links[section]}
              key={section}
              className={actionClass}
            >
              {guide.otherLabels[section]}
            </a>
          ),
        )}
      </nav>
      <p className="mt-5 leading-7">{guide.limits}</p>
      <p className="mt-2 leading-7">{guide.backup}</p>
    </section>
  );
}
