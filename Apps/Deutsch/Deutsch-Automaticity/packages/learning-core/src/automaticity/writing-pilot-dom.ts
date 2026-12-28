import { isRecord, type Language } from "./contracts";
import { readSupportLanguage } from "./support-language";
import { changedWords } from "./writing-pilot-client";
import type { WritingCategory } from "../writing-pilot-contract";

// Reviewer guidance follows the course, even on a shared device. Only the
// learner document reads the saved explanation preference. Neither writes it.
export const language: Language =
  document.documentElement.lang === "de" ? "de" : "en";
export const support =
  document.body.dataset.mode === "teacher"
    ? language
    : readSupportLanguage(language);
export const t = (en: string, de: string, fa: string) =>
  support === "fa" ? fa : support === "de" ? de : en;
export const root = document.querySelector<HTMLElement>("#writing")!;
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text = "",
  name = "",
) {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (text) node.textContent = text;
  return node;
}
export function action(label: string, name = "") {
  const node = el("button", label, name);
  node.type = "button";
  return node;
}
export function caption(forId: string, text: string) {
  const label = el("label", text);
  label.htmlFor = forId;
  return label;
}
export function textBlock(text: string, original?: string) {
  const node = el("p", "", "manuscript");
  node.dir = "ltr";
  node.lang = language;
  if (original === undefined) node.textContent = text;
  else
    for (const part of changedWords(original, text))
      node.append(
        part.changed
          ? el("mark", part.value)
          : document.createTextNode(part.value),
      );
  return node;
}
export function announcement() {
  const node = el("p", "", "notice");
  node.setAttribute("role", "status");
  node.setAttribute("aria-live", "polite");
  return node;
}
export function notice(node: HTMLElement, text: string, error = false) {
  if (node.textContent !== text) node.textContent = text;
  node.classList.toggle("error", error);
}
export const categoryLabels: Record<WritingCategory, string> = {
  agreement: t("Agreement", "Kongruenz", "مطابقت دستوری"),
  form: t("Word or verb form", "Wort- oder Verbform", "شکل واژه یا فعل"),
  wordOrder: t("Word order", "Wortstellung", "ترتیب واژه‌ها"),
  spelling: t("Spelling", "Rechtschreibung", "املا"),
  punctuation: t("Punctuation", "Zeichensetzung", "نشانه‌گذاری"),
  meaning: t(
    "Meaning and nuance",
    "Bedeutung und Nuancen",
    "معنی و ظرافت بیان",
  ),
  other: t("Other point", "Weiterer Hinweis", "نکتهٔ دیگر"),
};
export const connectionProblem = t(
  "Local review is unavailable. Try again on this device.",
  "Lokale Prüfung nicht verfügbar. Versuche es auf diesem Gerät erneut.",
  "بازبینی محلی در دسترس نیست. روی همین دستگاه دوباره تلاش کن.",
);

// All pilot requests are bounded, same-origin and non-cacheable. Never retry
// the submission automatically, place a capability in a URL or fall back online.
export async function send(command: Record<string, unknown>) {
  try {
    const result = await fetch("/api/writing-pilot", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(10000),
    });
    const body: unknown = await result.json();
    if (!isRecord(body)) throw Error("Invalid");
    return { status: result.status, body };
  } catch {
    return { status: 503, body: {} as Record<string, unknown> };
  }
}

// The language setting affects the interface only. Brand names and original
// text remain isolated left-to-right even when the surrounding UI is Persian.
export function heading(teacher: boolean) {
  document.documentElement.lang = support;
  document.documentElement.dir = support === "fa" ? "rtl" : "ltr";
  const back = document.querySelector<HTMLAnchorElement>("#back")!;
  back.textContent = teacher
    ? t("Staff menu", "Teammenü", "منوی مدرس")
    : t("Home", "Start", "خانه");
  const name = document.querySelector<HTMLElement>(".brand")!;
  name.dir = "ltr";
  name.lang = language;
  const intro = el("div", "", "intro");
  const tag = el(
    "p",
    t(
      "Local pilot · No grade",
      "Lokaler Test · Ohne Note",
      "آزمایش محلی · بدون نمره",
    ),
    "eyebrow",
  );
  const title = el(
    "h1",
    teacher
      ? t("Review writing", "Texte prüfen", "بازبینی نوشته‌ها")
      : t(
          "Writing with a teacher",
          "Schreiben mit Feedback",
          "نوشتن با بازخورد مدرس",
        ),
  );
  const sub = el(
    "p",
    teacher
      ? t(
          "Read the original before comparing suggestions. Only your final feedback is shared.",
          "Lies zuerst das Original. Nur deine abschließende Rückmeldung wird geteilt.",
          "ابتدا متن اصلی را بخوان. فقط بازخورد نهایی تو به زبان‌آموز نشان داده می‌شود.",
        )
      : t(
          "Try a complex sentence or a short paragraph. Your original stays intact.",
          "Probiere einen komplexen Satz oder einen kurzen Absatz. Dein Original bleibt erhalten.",
          "یک جملهٔ پیچیده یا یک بند کوتاه بنویس. متن اصلی‌ات دست‌نخورده می‌ماند.",
        ),
  );
  intro.append(tag, title, sub);
  root.replaceChildren(intro);
}
