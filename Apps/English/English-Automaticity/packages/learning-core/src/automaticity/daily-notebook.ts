import type { Language } from "./contracts";
import type { CurriculumPack } from "./curriculum";
import { reduceAutomaticityEvents } from "./evidence";
import {
  DAILY_NOTEBOOK_GOAL,
  RECENT_GERMAN_NOTEBOOK_VERSION,
  notebookCopy,
  notebookProgress,
} from "./notebook-practice";
import { loadCurriculumPack } from "./overview";
import { readAutomaticityEvents } from "./storage";
import { readSupportLanguage } from "./support-language";
import { initializeStaffWorkspace } from "./staff-interface";

/** The daily plan's notebook entry links to the next item at its selected level.
 * Progress counters and methodology are shown only in the staff workspace. */
export function mountDailyNotebook(
  root: HTMLElement,
  language: Language,
): () => void {
  const t = (en: string, de: string) => (language === "en" ? en : de);
  let pack: CurriculumPack | null = null;
  let staff = false;
  const node = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    text: string,
  ) => {
    const value = document.createElement(tag);
    value.textContent = text;
    return value;
  };
  const link = (
    text: string,
    href: string,
    textLanguage: Language | "fa" = language,
  ) => {
    const value = node("a", text);
    value.href = staff ? href.replace(/^\/practice/u, "/staff/practice") : href;
    value.lang = textLanguage;
    value.dir = textLanguage === "fa" ? "rtl" : "ltr";
    value.style.cssText =
      "justify-self:start;display:inline-flex;min-height:40px;align-items:center;padding:8px 16px;border-radius:12px;background:#007f83;color:#fff;font-weight:700;text-decoration:none";
    return value;
  };
  root.style.cssText =
    "display:grid;gap:8px;margin:16px 0;padding:18px 20px;border:1px solid #eddfb8;border-left:4px solid #d6b54d;border-radius:18px;background:#fff5d7;color:#08364a;line-height:1.55;overflow-wrap:anywhere";
  const render = () => {
    if (!pack) return;
    const level = root.dataset.level || "A1";
    const now = new Date().toISOString();
    const reduced = reduceAutomaticityEvents(
      readAutomaticityEvents(localStorage, language).events,
      language,
      now,
    );
    const progress = notebookProgress(pack, reduced.attempts, { level, now });
    const recent =
      language === "de"
        ? notebookProgress(pack, reduced.attempts, {
            sourceVersion: RECENT_GERMAN_NOTEBOOK_VERSION,
            now,
          })
        : null;
    const persian = language === "de" && readSupportLanguage(language) === "fa";
    const recentNode = <K extends keyof HTMLElementTagNameMap>(
      tag: K,
      german: string,
      farsi: string,
    ) => {
      const value = node(tag, persian ? farsi : german);
      if (persian) {
        value.lang = "fa";
        value.dir = "rtl";
      }
      return value;
    };
    const recentNodes: HTMLElement[] = recent?.total
      ? [
          recentNode(
            "h3",
            `Neue Übungen vom 6. November${staff ? ` · ${recent.total} kurze Aufgaben` : ""}`,
            `تمرین‌های تازهٔ ۶ نوامبر${staff ? ` · ${recent.total} تمرین کوتاه` : ""}`,
          ),
          recentNode(
            "p",
            `${staff ? `${recent.passed} von ${recent.total} bestanden. ` : ""}1. Schreibe den ganzen Satz ohne Vorlage. 2. Prüfe und verbessere ihn. 3. Sage einen ähnlichen Satz mit anderen Wörtern laut. 4. Wiederhole die Übung später. Das Sprechen hier wird nicht bewertet.`,
            `${staff ? `${recent.passed} از ${recent.total} تمرین درست بوده است. ` : ""}۱. جملهٔ کامل را بدون دیدن الگو به آلمانی بنویس. ۲. پاسخ را بررسی و اصلاح کن. ۳. جمله‌ای مشابه را با واژه‌های دیگر با صدای بلند بگو. ۴. روز دیگری دوباره تمرین کن. گفتن جمله در این بخش نمره ندارد.`,
          ),
          recent.next
            ? link(
                persian
                  ? "شروع یا ادامهٔ تمرین‌های تازه"
                  : "Neue Übungen beginnen oder fortsetzen",
                `/practice?notebook=${encodeURIComponent(RECENT_GERMAN_NOTEBOOK_VERSION)}`,
                persian ? "fa" : "de",
              )
            : recentNode(
                "p",
                "Alle neuen Übungen bearbeitet.",
                "همهٔ تمرین‌های تازه انجام شده‌اند.",
              ),
        ]
      : [];
    const copy = notebookCopy(language);
    const heading = node("h3", `${copy.todayTitle} · ${level}`);
    heading.style.margin = "0";
    root.hidden = false;
    if (!progress.total) {
      root.replaceChildren(
        ...recentNodes,
        heading,
        node("p", copy.noneAt(level)),
        link(
          t("Practise another level", "Ein anderes Niveau üben"),
          "/practice?notebook=1",
        ),
      );
      return;
    }
    root.replaceChildren(
      ...recentNodes,
      heading,
      ...(staff
        ? [
            node(
              "p",
              `${t(`Today: ${progress.today} of ${DAILY_NOTEBOOK_GOAL} exercises`, `Heute: ${progress.today} von ${DAILY_NOTEBOOK_GOAL} Übungen`)} · ${t(`${progress.passed} of ${progress.total} passed at ${level}`, `${progress.passed} von ${progress.total} auf ${level} bestanden`)}.`,
            ),
          ]
        : []),
      progress.next
        ? link(
            staff && progress.today >= DAILY_NOTEBOOK_GOAL
              ? t(
                  "Daily goal reached · practise one more",
                  "Tagesziel erreicht · noch eine üben",
                )
              : t("Practise the next exercise", "Nächste Übung machen"),
            `/practice?notebook=1&level=${encodeURIComponent(level)}`,
          )
        : node(
            "p",
            t(
              `All ${level} exercises passed. They return with the learning path's reviews.`,
              `Alle Übungen auf ${level} bestanden. Sie kommen mit den Wiederholungen des Lernwegs wieder.`,
            ),
          ),
    );
    if (staff)
      root.append(node("p", copy.source), node("p", copy.progressBasis));
  };
  const changed = () => {
    try {
      render();
    } catch {
      root.hidden = true;
    }
  };
  // The daily page sets data-level when the learner picks another level.
  const observer = new MutationObserver(changed);
  observer.observe(root, { attributes: true, attributeFilter: ["data-level"] });
  window.addEventListener("storage", changed);
  window.addEventListener("focus", changed);
  window.addEventListener("pageshow", changed);
  void Promise.all([loadCurriculumPack(language), initializeStaffWorkspace()])
    .then(([value, role]) => {
      pack = value;
      staff = !!role;
      changed();
    })
    .catch(() => {
      root.hidden = true;
    });
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", changed);
    window.removeEventListener("focus", changed);
    window.removeEventListener("pageshow", changed);
    root.replaceChildren();
  };
}
