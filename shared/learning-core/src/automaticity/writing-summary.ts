import type { CorrectionFeedback } from "../correction-feedback";
import { alignAnswers, markedAnswer } from "./answer-alignment";

// Honest limits belong next to the proposal. Missing evidence, an ambiguous
// reading and feedback supplied by a teacher require different treatment.
export function writingSummary(report: CorrectionFeedback) {
  if (
    report.verdict !== "not_assessed" ||
    !["bounded", "unavailable"].includes(report.source) ||
    report.draftHint ||
    report.spellingChoice ||
    report.requestAlternative ||
    (!report.correction &&
      (report.usageNote ||
        report.meaningIssues?.length ||
        report.meaningQuestion))
  )
    return null;
  const help = report.supportLanguage;
  if (!report.correction) {
    return {
      kind: "unverified" as const,
      label: {
        fa: "هنوز پیشنهاد مطمئنی ندارم. معنی جمله و شکل فعل‌ها را دوباره بررسی کن.",
        en: "No reliable suggestion yet. Check the meaning and verb forms once more.",
        de: "Noch kein sicherer Vorschlag. Prüfe noch einmal die Bedeutung und die Verbformen.",
      }[help],
      parts: [],
    };
  }
  // Compute offsets on the *proposed* text. Removing a word has no visible
  // span here. Reordering the whole sentence and long drafts are left plain.
  // The comparison table retains every supplied explanation in either case.
  const proposal = report.correction;
  const spans = alignAnswers(proposal, report.response)
    .filter((edit) => edit.end > edit.start && edit.type !== "order")
    .map((edit) => ({
      start: edit.start,
      end: edit.end,
      explanation: edit.original,
    }));
  return {
    kind: "partial" as const,
    label: {
      // Link this notice to the visible revision and keep the original
      // source explicit for the older on-device model.
      fa: report.offlineModel
        ? "پیشنهاد مدل آفلاین را بررسی کن. شاید خطاهای دیگری باقی مانده باشد."
        : "این پیشنهاد را بررسی کن. شاید خطاهای دیگری باقی مانده باشد.",
      en: report.offlineModel
        ? "Offline model suggestion. Other errors may remain."
        : "Suggested revision. Other errors may remain.",
      de: report.offlineModel
        ? "Vorschlag des Offline-Modells. Weitere Fehler sind möglich."
        : "Änderungsvorschlag. Weitere Fehler sind möglich.",
    }[help],
    parts: markedAnswer(proposal, spans),
  };
}

// The disabled input above the feedback already shows the original answer.
// Retain the full original and every comparison in the keyboard disclosure.
export function presentWritingSummary(
  card: Element,
  details: HTMLDetailsElement,
  lesson: CorrectionFeedback,
) {
  const summary = writingSummary(lesson);
  const firstLook = !!(
    lesson.draftHint ||
    lesson.spellingChoice ||
    lesson.usageNote ||
    lesson.meaningIssues?.length ||
    lesson.meaningQuestion ||
    lesson.requestAlternative
  );
  if (!summary && !firstLook) return false;
  const original = card.querySelector(".correction-original");
  if (original) details.append(original);
  const prior = card.querySelector(".correction-summary");
  if (prior) details.append(prior);
  // Keep the actual disambiguation question visible even if it is the only
  // useful result. Never replace a choice of meaning with a generic notice.
  if (!summary) return true;
  const scope =
    card.querySelector<HTMLElement>(".correction-source") ??
    document.createElement("p");
  scope.classList.add("correction-source");
  scope.lang = lesson.supportLanguage;
  scope.dir = scope.lang === "fa" ? "rtl" : "ltr";
  scope.dataset.writingScope = summary.kind;
  scope.textContent = summary.label;
  card.prepend(scope);
  const proposal = card.querySelector<HTMLElement>(
    ".correction-sentence > span",
  );
  // Only decorate a plain LTR proposal with identical text. A mixed-language
  // span already has bidi isolation that must not be stripped or reordered.
  if (
    proposal &&
    proposal.dir === "ltr" &&
    proposal.childElementCount === 0 &&
    proposal.textContent === lesson.correction &&
    summary.parts.some((p) => p.note)
  ) {
    proposal.replaceChildren(
      ...summary.parts.map((part) => {
        if (!part.note) return part.text;
        const mark = document.createElement("mark");
        mark.textContent = part.text;
        return mark;
      }),
    );
  }
  return firstLook;
}
