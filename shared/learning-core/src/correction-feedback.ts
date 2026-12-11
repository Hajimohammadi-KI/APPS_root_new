import { alignAnswers } from "./automaticity/answer-alignment";

export interface CorrectionPoint {
  readonly category: string;
  readonly original: string;
  readonly corrected: string;
  readonly explanation: string;
  readonly kind?: "error" | "style";
}
export interface CorrectionFeedbackInput {
  readonly language: "en" | "de";
  readonly supportLanguage?: "fa" | "en" | "de";
  readonly response: string;
  readonly verdict: "needs_repair" | "not_assessed" | "pass";
  readonly correction?: string | null;
  /** Explicitly supplied translation, never inferred from the learner's intent. */
  readonly translationFa?: string;
  readonly intendedMeaningFa?: string;
  readonly rule?: string;
  readonly topic?: string;
  readonly feedback?: string;
  readonly points?: readonly CorrectionPoint[];
  readonly reminders?: readonly string[];
  readonly nextExercise?: string;
  /** An AI suggestion remains a suggestion and never changes the verdict. */
  readonly source?: "ai" | "human";
}
export interface CorrectionFeedback {
  readonly language: "en" | "de";
  readonly supportLanguage: "fa" | "en" | "de";
  readonly verdict: CorrectionFeedbackInput["verdict"];
  readonly response: string;
  readonly correction: string | null;
  readonly meaningFa: string | null;
  readonly intendedMeaningFa: string | null;
  readonly feedback: string;
  readonly points: readonly CorrectionPoint[];
  readonly rule: string;
  readonly reminders: readonly string[];
  readonly nextExercise: string;
  readonly source: "ai" | "human" | "bounded" | "reference" | "unavailable";
}

const text = (value: unknown, limit = 12_000) =>
  typeof value === "string" ? value.trim().slice(0, limit) : "";
const escape = (value: string) =>
  value.replace(
    /[&<>"']/gu,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ]!,
  );

const copy = {
  fa: {
    errors: "تحلیل خطاها",
    category: "بخش",
    original: "اشتباه شما",
    corrected: "اصلاح",
    why: "چرا؟",
    style: "پیشنهاد سبکی",
    missing: "حذف شده",
    remove: "حذف شود",
    noCorrection:
      "هنوز اصلاح قابل اتکایی برای این پاسخ در دسترس نیست؛ جمله‌ات ممکن است درست باشد و به بازبینی نیاز دارد.",
    noErrors: "در این بررسی، خطای مشخص و قابل توضیحی ثبت نشده است.",
    noTranslation: "ترجمهٔ فارسیِ اصلاح هنوز در دسترس نیست.",
    intent: "معنی موردنظر تو",
    response: "پاسخ اولیهٔ تو",
    noRule: "ابتدا باید خطای مشخص و قاعدهٔ مرتبط با همین جمله بازبینی شود.",
    reminder: "معنی اصلی را حفظ کن و پاسخ خودت را پس از بازخورد دوباره بساز.",
    next: "با همین ساختار، یک جملهٔ تازه دربارهٔ موقعیتی متفاوت بنویس.",
    reference:
      "این بخش را با صورت پذیرفته‌شدهٔ همین تمرین مقایسه کن؛ تفاوت با نمونه به‌تنهایی دلیل یک خطای عمومی دستوری نیست.",
    order: "ترتیب واژه‌ها با پاسخ پذیرفته‌شدهٔ همین تمرین متفاوت است.",
    ai: "اصلاح پیشنهادی هوش مصنوعی؛ معنی و توضیح را بررسی کن. این بازخورد، نمرهٔ تأییدشدهٔ تسلط نیست.",
    bounded: "راهنمای محدود برای همین جمله؛ این توضیح نمره یا تأیید تسلط نیست.",
  },
  en: {
    errors: "Error analysis",
    category: "Area",
    original: "Your wording",
    corrected: "Correction",
    why: "Why?",
    style: "Style suggestion",
    missing: "Missing",
    remove: "Remove",
    noCorrection:
      "A reliable correction is not available yet. This wording may be correct and needs a suitable review.",
    noErrors:
      "No specific, explained error has been established by this check.",
    noTranslation:
      "A Persian translation of the correction is not available yet.",
    intent: "Your intended meaning",
    response: "Your original response",
    noRule:
      "The specific issue and the rule relevant to this sentence still need review.",
    reminder:
      "Keep the intended meaning and revise your own response using the feedback.",
    next: "Write one new sentence using this pattern in a different situation.",
    reference:
      "Compare this part with the accepted form for this task. A difference from a model alone does not establish a general grammar error.",
    order: "The word order differs from the accepted form for this task.",
    ai: "AI correction suggestion: check the meaning and explanation. This feedback is not a verified mastery score.",
    bounded:
      "Bounded guidance for this sentence; this is not a score or confirmation of mastery.",
  },
  de: {
    errors: "Fehleranalyse",
    category: "Bereich",
    original: "Deine Formulierung",
    corrected: "Korrektur",
    why: "Warum?",
    style: "Stilvorschlag",
    missing: "Fehlt",
    remove: "Entfällt",
    noCorrection:
      "Eine verlässliche Korrektur liegt noch nicht vor. Die Formulierung kann richtig sein und benötigt eine passende Prüfung.",
    noErrors:
      "Diese Prüfung hat keinen bestimmten, erklärten Fehler festgestellt.",
    noTranslation:
      "Eine persische Übersetzung der Korrektur liegt noch nicht vor.",
    intent: "Deine beabsichtigte Bedeutung",
    response: "Deine ursprüngliche Antwort",
    noRule:
      "Der konkrete Fehler und die passende Regel müssen noch geprüft werden.",
    reminder:
      "Bewahre die beabsichtigte Bedeutung und überarbeite deine eigene Antwort mit dem Feedback.",
    next: "Schreibe mit diesem Muster einen neuen Satz über eine andere Situation.",
    reference:
      "Vergleiche diesen Teil mit der zulässigen Form dieser Aufgabe. Eine Abweichung vom Beispiel allein belegt keinen allgemeinen Grammatikfehler.",
    order: "Die Wortfolge weicht von der zulässigen Form dieser Aufgabe ab.",
    ai: "KI-Korrekturvorschlag: Prüfe Bedeutung und Erklärung. Dieses Feedback ist kein bestätigter Beherrschungswert.",
    bounded:
      "Begrenzte Hilfe zu diesem Satz; dies ist keine Bewertung oder Bestätigung der Beherrschung.",
  },
} as const;

/** An authored explanation of one reported sentence, never a grading rule. */
function teilnehmenExample(input: CorrectionFeedbackInput): boolean {
  return (
    input.language === "de" &&
    text(input.response).replace(/\s+/gu, " ").replace(/\.$/u, "") ===
      "Ich bin bis B2 in Deutschkurs teilgenommen" &&
    !input.source
  );
}

/** Only this literal present-tense statement; no rewriting of other tenses. */
function agreeExample(input: CorrectionFeedbackInput): boolean {
  return (
    input.language === "en" &&
    text(input.response).replace(/\s+/gu, " ").replace(/\.$/u, "") ===
      "I am agree" &&
    !input.source
  );
}

/** Presentation only: does not write storage, accept answers or change a verdict. */
export function buildCorrectionFeedback(
  input: CorrectionFeedbackInput,
): CorrectionFeedback {
  const supportLanguage = input.supportLanguage ?? "fa";
  const labels = copy[supportLanguage];
  const teilnehmen = teilnehmenExample(input);
  const agree = agreeExample(input);
  const authored = teilnehmen || agree;
  const supplied = text(input.correction);
  const correction = teilnehmen
    ? "Ich habe an einem Deutschkurs bis zum Niveau B2 teilgenommen."
    : agree
      ? "I agree."
      : supplied && (input.verdict !== "not_assessed" || input.source)
        ? supplied
        : null;
  const points: CorrectionPoint[] = [];
  if (input.verdict !== "pass" && correction) {
    if (teilnehmen && supportLanguage === "fa") {
      points.push(
        {
          category: "فعل کمکی",
          original: "Ich bin … teilgenommen",
          corrected: "Ich habe … teilgenommen",
          explanation:
            "فعل teilnehmen در Perfekt با haben ساخته می‌شود: ich habe teilgenommen.",
          kind: "error",
        },
        {
          category: "حرف اضافه",
          original: "in Deutschkurs",
          corrected: "an einem Deutschkurs",
          explanation:
            "برای شرکت‌کردن در یک دوره، teilnehmen با an + Dativ می‌آید؛ انتخاب حرف اضافه را از ساختار آلمانی بگیر، نه ترجمهٔ واژه‌به‌واژهٔ «در».",
          kind: "error",
        },
        {
          category: "آرتیکل و حالت",
          original: "Deutschkurs",
          corrected: "einem Deutschkurs",
          explanation:
            "Deutschkurs مذکر است. برای یک دورهٔ نامشخص با این فعل، an حالت Dativ می‌خواهد و ein به einem تبدیل می‌شود.",
          kind: "error",
        },
        {
          category: "بیان سطح",
          original: "bis B2",
          corrected: "bis zum Niveau B2",
          explanation:
            "bis B2 در بیان کوتاه قابل فهم است؛ bis zum Niveau B2 در این جمله روشن‌تر است. این یک پیشنهاد سبکی است، نه الزام دستوری.",
          kind: "style",
        },
      );
    } else if (agree) {
      points.push({
        category:
          supportLanguage === "fa"
            ? "فعل اصلی"
            : supportLanguage === "en"
              ? "Main verb"
              : "Vollverb",
        original: "am agree",
        corrected: "agree",
        explanation:
          supportLanguage === "fa"
            ? "agree خودش فعل است؛ در این جملهٔ مثبتِ حال ساده با I مستقیماً agree می‌آید و am لازم نیست."
            : supportLanguage === "en"
              ? "agree is already a verb. In this affirmative simple-present statement, I takes agree without am."
              : "agree ist bereits ein Verb. In dieser bejahten Aussage im Simple Present steht I agree ohne am.",
        kind: "error",
      });
    } else if (Array.isArray(input.points) && input.points.length) {
      for (const point of input.points.slice(0, 12)) {
        if (!point || !text(point.explanation)) continue;
        points.push({
          category: text(point.category, 100),
          original: text(point.original),
          corrected: text(point.corrected),
          explanation: text(point.explanation, 2000),
          kind: point.kind === "style" ? "style" : "error",
        });
      }
    } else if (input.verdict === "needs_repair") {
      for (const edit of alignAnswers(text(input.response), correction).slice(
        0,
        12,
      )) {
        points.push({
          category: labels.corrected,
          original: edit.original,
          corrected: edit.expected,
          explanation: edit.type === "order" ? labels.order : labels.reference,
          kind: "error",
        });
      }
    }
  }
  const sampleRule = agree
    ? supportLanguage === "fa"
      ? "agree در حال ساده فعل اصلی است: I agree. برای گفتن اینکه با چه کسی یا چه پیشنهادی موافقی از agree with استفاده کن. I am agree درست نیست؛ شکل استمراری، در بافت مناسب، به agreeing نیاز دارد."
      : supportLanguage === "en"
        ? "agree is a main verb: I agree. Use agree with to name the person or proposal. I am agree is not a valid form; a continuous form would require agreeing in a suitable context."
        : "agree ist ein Vollverb: I agree. Mit agree with benennst du die Person oder den Vorschlag. I am agree ist keine gültige Form; eine Verlaufsform benötigt agreeing in einem passenden Kontext."
    : supportLanguage === "fa"
      ? "teilnehmen فعلی جداشدنی است: Ich nehme … teil. در Perfekt: Ich habe … teilgenommen. برای شرکت در دوره یا رویداد: teilnehmen an + Dativ؛ مانند an einem Kurs، an einer Konferenz و an dem Seminar."
      : supportLanguage === "en"
        ? "teilnehmen is separable: Ich nehme … teil. Its perfect is Ich habe … teilgenommen. Participation in an event or course takes an + Dativ: an einem Kurs, an einer Konferenz, an dem Seminar."
        : "teilnehmen ist trennbar: Ich nehme … teil. Das Perfekt lautet Ich habe … teilgenommen. Die Teilnahme an einem Kurs oder einer Veranstaltung steht mit an + Dativ: an einem Kurs, an einer Konferenz, an dem Seminar.";
  const reminders = Array.isArray(input.reminders)
    ? input.reminders
        .map((line) => text(line, 2000))
        .filter(Boolean)
        .slice(0, 5)
    : [];
  return {
    language: input.language,
    supportLanguage,
    verdict: input.verdict,
    response: text(input.response),
    correction,
    meaningFa: correction
      ? text(input.translationFa) ||
        (teilnehmen
          ? "من در یک دورهٔ زبان آلمانی تا سطح B2 شرکت کرده‌ام."
          : agree
            ? "من موافقم."
            : null)
      : null,
    intendedMeaningFa: text(input.intendedMeaningFa) || null,
    feedback: text(input.feedback, 4000),
    points,
    rule: authored ? sampleRule : text(input.rule, 4000) || labels.noRule,
    reminders: reminders.length
      ? reminders
      : agree
        ? [
            supportLanguage === "fa"
              ? "در همین جملهٔ حال ساده: I agree؛ نه I am agree."
              : "Simple present: I agree, not I am agree.",
            "agree with + person / proposal",
          ]
        : teilnehmen
          ? [
              "teilnehmen → haben + an + Dativ",
              supportLanguage === "fa"
                ? "ساختار «شرکت‌کردن در» را در آلمانی با an … teilnehmen بساز."
                : "teilnehmen an einem Kurs / an einer Konferenz",
            ]
          : [labels.reminder],
    nextExercise:
      text(input.nextExercise, 4000) ||
      (agree
        ? supportLanguage === "fa"
          ? "یک جمله بنویس که بگوید با کدام پیشنهاد برای پروژه موافقی و یک دلیل کوتاه بیاور. از agree with استفاده کن.\nمثال فارسی برای راهنمایی: «من با تغییر زمان جلسه موافقم، چون فرصت بیشتری برای آماده‌شدن داریم.»"
          : supportLanguage === "en"
            ? "Write one sentence saying which proposal for a project you agree with and give one short reason. Use agree with."
            : "Schreibe einen englischen Satz darüber, welchem Projektvorschlag du zustimmst, und nenne einen kurzen Grund. Verwende agree with."
        : teilnehmen
          ? supportLanguage === "fa"
            ? "یک جمله بنویس که بگوید در کدام سمینار یا کنفرانس علمی شرکت کرده‌ای. از teilgenommen و an + Dativ استفاده کن.\nمثال فارسی برای راهنمایی: «من در یک سمینار درباره یادگیری ماشین شرکت کرده‌ام.»"
            : supportLanguage === "en"
              ? "Write one sentence about a seminar or conference you attended. Use teilgenommen and an + Dativ."
              : "Schreibe einen Satz über ein Seminar oder eine Konferenz, an der du teilgenommen hast. Verwende teilgenommen und an + Dativ."
          : labels.next),
    source:
      input.source ??
      (authored ? "bounded" : correction ? "reference" : "unavailable"),
  };
}

/** All response/model text is escaped; headings and table order are shared by both apps. */
export function renderCorrectionFeedback(report: CorrectionFeedback): string {
  const labels = copy[report.supportLanguage];
  const german = report.language === "de";
  const title = german ? "Korrektur" : "Correction";
  const rule = german ? "Grammatikregel" : "Grammar rule";
  const remember = german ? "Merke" : "Remember";
  const next = german ? "Nächste Übung" : "Next exercise";
  const section = (name: string, heading: string, content: string) =>
    `<section data-correction-section="${name}"><h3>${escape(heading)}</h3>${content}</section>`;
  const sentence = (value: string) =>
    `<span lang="${report.language}" dir="ltr">${escape(value)}</span>`;
  const correction =
    (report.response
      ? `<p class="correction-original"><strong>${escape(labels.response)}:</strong> ${sentence(report.response)}</p>`
      : "") +
    (report.correction
      ? `<p class="correction-sentence">${sentence(report.correction)}</p><p class="correction-translation" lang="fa" dir="rtl">${escape(report.meaningFa ?? labels.noTranslation)}</p>`
      : `<p>${escape(labels.noCorrection)}</p>`);
  const sourceNotice =
    report.source === "ai" || report.source === "bounded"
      ? `<p class="correction-source">${escape(labels[report.source])}</p>`
      : "";
  const table = report.points.length
    ? `<div class="correction-table-wrap" tabindex="0" role="region" aria-label="${escape(labels.errors)}"><table><thead><tr>${[labels.category, labels.original, labels.corrected, labels.why].map((heading) => `<th scope="col">${escape(heading)}</th>`).join("")}</tr></thead><tbody>${report.points.map((point) => `<tr data-correction-kind="${point.kind === "style" ? "style" : "error"}"><th scope="row">${escape(point.category)}${point.kind === "style" ? `<br><small>${escape(labels.style)}</small>` : ""}</th><td>${sentence(point.original || labels.missing)}</td><td>${sentence(point.corrected || labels.remove)}</td><td>${escape(point.explanation)}</td></tr>`).join("")}</tbody></table></div>`
    : `<p>${escape(labels.noErrors)}</p>`;
  return `<div class="correction-feedback" lang="${report.supportLanguage}" dir="${report.supportLanguage === "fa" ? "rtl" : "ltr"}" data-correction-verdict="${report.verdict}">${report.feedback ? `<p class="correction-summary">${escape(report.feedback)}</p>` : ""}${sourceNotice}${section("correction", title, correction + (report.intendedMeaningFa ? `<p lang="fa" dir="rtl"><strong>${escape(labels.intent)}:</strong> ${escape(report.intendedMeaningFa)}</p>` : ""))}${section("errors", labels.errors, table)}${section("rule", rule, `<p>${escape(report.rule)}</p>`)}${section("remember", remember, `<ul>${report.reminders.map((line) => `<li>${escape(line)}</li>`).join("")}</ul>`)}${section("next", next, `<p>${escape(report.nextExercise)}</p>`)}</div>`;
}
