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
      assistance: "از مترجم یا راهنمای بیرونی کمک گرفتم",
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

/** Presentation only. Reordering can change meaning. Never use this for scoring. */
export function reorderedAnswer(response: string, reference: string): boolean {
  const words = (s: string) =>
    s
      .normalize("NFC")
      .toLowerCase()
      .match(/[\p{L}\p{M}\d'’]+/gu) ?? [];
  const a = words(response),
    b = words(reference);
  if (a.length < 2 || a.length !== b.length || a.every((v, i) => v === b[i]))
    return false;
  b.sort();
  return a.sort().every((v, i) => v === b[i]);
}

export function firstVerbCue(
  language: Language,
  response: string,
  accepted: readonly string[],
): string | null {
  const answer = response.trim();
  if (
    language === "en" &&
    /^I (?:is|are|be)\b/iu.test(answer) &&
    accepted.some((x) => x.startsWith("I am "))
  )
    return "برای زمان حال با «I» از «am» استفاده کن. جمله را یک بار دیگر بنویس.";
  if (
    language === "de" &&
    /^Ich (?:sein|bist|ist|sind|seid)\b/iu.test(answer) &&
    accepted.some((x) => x.startsWith("Ich bin "))
  )
    return "در زمان حال، شکل «sein» برای «Ich» می‌شود «bin». دوباره امتحان کن.";
  return null;
}
