import type { Language } from "./contracts";
import type { SupportLanguage } from "./support-language";

/** Localize controls, while leaving the exercise and its answer in the target language. */
export function practiceActionCopy(
  language: Language,
  support: SupportLanguage,
) {
  if (support === "fa")
    return {
      checked: "ثبت و بررسی",
      open: "ذخیرهٔ پاسخ",
      assistance: "از منبع دیگر، مترجم یا عبارت پیشنهادی کمک گرفته‌ام",
      explain: "خواندن توضیح و مثال‌ها",
      hint: "نمایش راهنما",
      solution: "نمایش پاسخ نمونه",
    };
  return language === "en"
    ? {
        checked: "Save and check",
        open: "Save response",
        assistance: "I used another source, translator, or suggested wording",
        explain: "Read explanation and examples",
        hint: "Show a hint",
        solution: "Reveal a model",
      }
    : {
        checked: "Speichern und prüfen",
        open: "Antwort speichern",
        assistance:
          "Ich habe eine andere Quelle, Übersetzung oder Formulierungshilfe verwendet",
        explain: "Erklärung und Beispiele lesen",
        hint: "Hinweis anzeigen",
        solution: "Musterlösung zeigen",
      };
}
