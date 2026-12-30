import {
  spellingExplanation,
  spellingHint,
} from "./automaticity/spelling-feedback";
import type { SpellingChoice } from "./spelling-context";
import { usageNote, type UsageNote } from "./writing-guidance";
// Refine open word choices only inside the existing ungraded review gate.
import { reviewLocalContext } from "./contextual-review";
// The same wording identifies the default open practice notice in old attempts.
import {
  openPracticeStatus,
  openPracticeCheck,
} from "./automaticity/writing-task-guidance";
// The spelling comparison comes from the same offline engine as the rewrite.
import { predictLocalEdits } from "./local-writing";
import { compatibleTutorEdits } from "./writing-conflicts";
import { reviewIntentFeedback, type MeaningIssue } from "./intent-review";
import { alignAnswers, type AnswerEdit } from "./automaticity/answer-alignment";

export interface CorrectionPoint {
  readonly category: string;
  readonly original: string;
  readonly corrected: string;
  readonly explanation: string;
  readonly kind?: "error" | "style" | "comparison";
  readonly checkName?: boolean;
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
  readonly openWriting?: boolean;
  /** Existing task context only affects examples, never grammar or grading. */
  readonly domain?: "study" | "thesis" | "work" | "life";
  readonly comparison?: readonly AnswerEdit[];
  readonly reminders?: readonly string[];
  readonly nextExercise?: string;
  /** An AI suggestion remains a suggestion and never changes the verdict. */
  readonly source?: "ai" | "human";
}
export interface CorrectionFeedback {
  // Offer optional self-practice only for a new unassessed open draft.
  readonly selfReview?: boolean;
  // An intermediate draft for comparison only. Never an accepted answer.
  readonly spellingRevision?: string;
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
  readonly example?: string;
  readonly exampleMeaningFa?: string;
  readonly graphRelations?: readonly {
    from: string;
    to: string;
    rule: string;
  }[];
  readonly offlineModel?: boolean;
  readonly draftHint?: string;
  readonly usageNote?: UsageNote;
  readonly spellingChoice?: SpellingChoice;
  readonly otherSpellings?: readonly SpellingChoice[];
  readonly requestAlternative?: boolean;
  readonly meaningIssues?: readonly MeaningIssue[];
  readonly meaningQuestion?: string;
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
      "هنوز نمی‌توان درستی این جمله را تأیید کرد. برای بررسی دقیق‌تر به بازبینی نیاز است.",
    noErrors: "خطای مشخصی تأیید نشد. این به معنی درست بودن تمام جمله نیست.",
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
  // A stale or contradictory AI summary must not survive in its error
  // table or example either. Re-evaluate the untouched draft locally.
  if (
    input.source === "ai" &&
    !compatibleTutorEdits(
      input.response,
      input.correction ?? undefined,
      (input.points ?? []).map((p) => ({
        original: p.original,
        correction: p.corrected,
      })),
      input.language,
      input.verdict === "pass",
    )
  ) {
    return buildCorrectionFeedback({
      language: input.language,
      response: input.response,
      supportLanguage,
      verdict: "not_assessed",
      openWriting: true,
      ...(input.intendedMeaningFa
        ? { intendedMeaningFa: input.intendedMeaningFa }
        : {}),
    });
  }
  const labels = copy[supportLanguage];
  const teilnehmen = teilnehmenExample(input);
  const agree = agreeExample(input);
  const authored = teilnehmen || agree;
  const supplied = text(input.correction);
  const candidate =
    !input.openWriting && !input.source && input.verdict !== "pass"
      ? spellingHint(text(input.response), input.language)
      : null;
  // Do not override a supplied assessment or manufacture an open-task model.
  const spelling =
    candidate &&
    (input.verdict === "not_assessed" ||
      !supplied ||
      supplied === candidate.correction)
      ? candidate
      : null;
  const mayReview =
    input.openWriting &&
    input.verdict === "not_assessed" &&
    !input.source &&
    !supplied &&
    !authored &&
    !input.comparison &&
    !input.points;
  const local = mayReview
    ? reviewLocalContext(
        input.response,
        input.language,
        supportLanguage,
        input.intendedMeaningFa,
        input.domain === "life" ? "everyday" : input.domain,
      )
    : null;
  const correction = local
    ? local.correction
    : spelling
      ? spelling.correction
      : teilnehmen
        ? "Ich habe an einem Deutschkurs bis zum Niveau B2 teilgenommen."
        : agree
          ? "I agree."
          : supplied && (input.verdict !== "not_assessed" || input.source)
            ? supplied
            : null;
  const points: CorrectionPoint[] = [];
  const meaning =
    input.openWriting &&
    input.verdict === "not_assessed" &&
    !input.source &&
    !supplied &&
    !input.comparison &&
    input.intendedMeaningFa
      ? reviewIntentFeedback(
          input.intendedMeaningFa,
          input.response,
          input.language,
        )
      : {};
  const note =
    mayReview &&
    !meaning.meaningQuestion &&
    !meaning.meaningIssues?.length &&
    !(
      local &&
      ("draftHint" in local ||
        "spellingChoice" in local ||
        "requestAlternative" in local)
    )
      ? usageNote(correction ?? input.response, input.language, supportLanguage)
      : undefined;
  if (
    input.verdict !== "pass" &&
    (correction || (local && "spellingChoice" in local && local.spellingChoice))
  ) {
    if (spelling) {
      points.push({
        category:
          supportLanguage === "fa"
            ? "املا"
            : supportLanguage === "de"
              ? "Rechtschreibung"
              : "Spelling",
        original: spelling.original,
        corrected: spelling.corrected,
        explanation: spellingExplanation(
          spelling.original,
          spelling.corrected,
          supportLanguage,
        ),
        kind: "error",
      });
      if (local) points.push(...local.points);
    } else if (local) {
      points.push(...local.points);
    } else if (teilnehmen && supportLanguage === "fa") {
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
    } else if (correction && input.verdict === "needs_repair") {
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
  if (
    input.verdict === "not_assessed" &&
    !correction &&
    !input.source &&
    input.comparison
  ) {
    for (const edit of input.comparison.slice(0, 12))
      points.push({
        kind: "comparison",
        category:
          supportLanguage === "fa"
            ? "تفاوت"
            : supportLanguage === "de"
              ? "Unterschied"
              : "Difference",
        original: text(edit.original),
        corrected: text(edit.expected),
        explanation: edit.type === "order" ? labels.order : labels.reference,
      });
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
        (input.language === "de" &&
        correction === "Ich stehe jeden Morgen um sieben Uhr auf."
          ? "من هر روز صبح ساعت هفت از خواب بلند می‌شوم."
          : null) ||
        (input.language === "en" &&
        correction === "My friend drinks coffee every morning."
          ? "دوستم هر روز صبح قهوه می‌نوشد."
          : null) ||
        (teilnehmen
          ? "من در یک دورهٔ زبان آلمانی تا سطح B2 شرکت کرده‌ام."
          : agree
            ? "من موافقم."
            : null)
      : null,
    intendedMeaningFa: text(input.intendedMeaningFa) || null,
    feedback: text(input.feedback, 4000),
    ...(local && "spellingChoice" in local && local.spellingChoice
      ? {
          spellingChoice: local.spellingChoice,
          ...(local.otherSpellings.length
            ? { otherSpellings: local.otherSpellings }
            : {}),
        }
      : {}),
    ...(local && "draftHint" in local && local.draftHint
      ? { draftHint: local.draftHint }
      : {}),
    // A missing local correction is never a successful assessment.
    ...(mayReview &&
    !local &&
    !note &&
    text(input.response) &&
    !meaning.meaningIssues?.length &&
    !meaning.meaningQuestion
      ? { selfReview: true }
      : {}),
    ...(local?.model ? { offlineModel: true } : {}),
    // Only show a spelling pass when all of its changes also appear
    // in the ungraded full suggestion, even if capitalization came first.
    ...(local?.model &&
    correction &&
    !("spellingChoice" in local && local.spellingChoice) &&
    input.language === "en" &&
    points.length > 1 &&
    !meaning.meaningQuestion &&
    !meaning.meaningIssues?.length
      ? spellingComparison(
          input.response,
          correction,
          points,
          supportLanguage,
          input.intendedMeaningFa,
        )
      : {}),
    ...(local && "requestAlternative" in local && local.requestAlternative
      ? { requestAlternative: true }
      : {}),
    ...meaning,
    ...(note ? { usageNote: note } : {}),
    points,
    ...(local?.example && local.example !== correction
      ? { example: local.example }
      : {}),
    ...(local && "graphRelations" in local
      ? {
          graphRelations: local.graphRelations,
          exampleMeaningFa: local.exampleMeaningFa,
        }
      : {}),
    // Free writing can start from an unrelated lesson. Explain the actual
    // edit or abstain. A provided assessment or fixed task keeps its own rule.
    rule: authored
      ? sampleRule
      : mayReview
        ? local?.points[0]?.explanation || labels.noRule
        : text(input.rule, 4000) ||
          local?.points[0]?.explanation ||
          labels.noRule,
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
      (local && "followup" in local ? local.followup : undefined) ||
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
      (authored ||
      local ||
      note ||
      (spelling && input.verdict === "not_assessed")
        ? "bounded"
        : correction
          ? "reference"
          : "unavailable"),
  };
}

/** Preserve logical order and escape each piece exactly once. A Persian note
 * can start with an English verb or contain a formula such as an + Dativ. */
function correctionText(target: "de" | "en") {
  const language = (value: string) =>
    /\p{Script=Arabic}/u.test(value) ? "fa" : target;
  const attrs = (lang: string) =>
    `lang="${lang}" dir="${lang === "fa" ? "rtl" : "ltr"}"`;
  const inline = (value: string) => {
    if (language(value) !== "fa") return escape(value);
    return value
      .split(
        /([\p{Script=Latin}][\p{Script=Latin}\p{N}\p{M}'’.,?!:+/·–…()→ -]*)/gu,
      )
      .map((part, i) => {
        if (i % 2 === 0) return escape(part);
        const word = part.trimEnd();
        return `<bdi ${attrs(target)}>${escape(word)}</bdi>${escape(part.slice(word.length))}`;
      })
      .join("");
  };
  const block = (tag: "p" | "li", value: string, cls = "") =>
    `<${tag}${cls ? ` class="${cls}"` : ""} ${attrs(language(value))}>${value
      .split("\n")
      .map((line) =>
        language(line) === language(value)
          ? inline(line)
          : `<bdi ${attrs(language(line))}>${inline(line)}</bdi>`,
      )
      .join("<br>")}</${tag}>`;
  return { attrs, inline, block, language };
}

// Recheck the original words only for mixed drafts. Reusing the complete
// rewrite here would silently include grammar changes in the spelling view.
function spellingComparison(
  response: string,
  correction: string,
  points: readonly CorrectionPoint[],
  support: "en" | "de" | "fa",
  intent?: string,
) {
  const spelling = predictLocalEdits(response, "en", support, intent);
  if (
    !spelling?.correction ||
    !spelling.spellingOnly ||
    spelling.correction === correction ||
    spelling.points.length >= points.length ||
    points.some((p) => p.checkName)
  )
    return {};
  // Matching both sides prevents a second reading of the same word from
  // appearing as an extra correction in the spelling-only disclosure.
  const remaining = [...points];
  for (const s of spelling.points) {
    const index = remaining.findIndex(
      (p) => p.original === s.original && p.corrected === s.corrected,
    );
    if (index < 0) return {};
    remaining.splice(index, 1);
  }
  return { spellingRevision: spelling.correction };
}

// An order-only correction has all the same words, so a sentence-level
// alignment calls the whole draft one move. Mark only the short groups in
// the reviewer's explanation. Replay them in order and require the complete
// result to match before returning any markup, including for repeated words.
function movedGroups(report: CorrectionFeedback, proposal: string) {
  if (
    report.verdict !== "not_assessed" ||
    report.source !== "bounded" ||
    report.offlineModel ||
    report.points.length === 0 ||
    report.points.length > 6 ||
    /[\p{Script=Arabic}\p{Bidi_Control}]/u.test(proposal)
  )
    return;
  let sourceAt = 0;
  let targetAt = 0;
  let html = "";
  for (const { original, corrected } of report.points) {
    // Limit this to small, verified word permutations. Keep the existing
    // renderer for punctuation, substitutions, long groups and deletions.
    if (
      !original ||
      !corrected ||
      corrected.length > 120 ||
      original.length > 120 ||
      alignAnswers(corrected, original)[0]?.type !== "order"
    )
      return;
    let at = report.response.indexOf(original, sourceAt);
    while (at >= 0 && !proposal.startsWith(corrected, targetAt + at - sourceAt))
      at = report.response.indexOf(original, at + 1);
    if (at < 0) return;
    const context = report.response.slice(sourceAt, at);
    if (!proposal.startsWith(context, targetAt)) return;
    // Keep every learner-controlled character escaped, even outside the mark.
    html += escape(context) + "<mark>" + escape(corrected) + "</mark>";
    sourceAt = at + original.length;
    targetAt += context.length + corrected.length;
  }
  const rest = report.response.slice(sourceAt);
  if (proposal.slice(targetAt) !== rest) return;
  return html + escape(rest);
}

/** All response/model text is escaped; headings and table order are shared by both apps. */
export function renderCorrectionFeedback(
  report: CorrectionFeedback,
  // Optional lesson example for the practice view only. Other callers
  // keep their contextual prompts and saved assessment objects unchanged.
  practiceExample?: string,
): string {
  const support = report.supportLanguage,
    labels = copy[support],
    german = report.language === "de";
  const { attrs, inline, block, language } = correctionText(report.language);
  const tr = (fa: string, en: string, de: string) =>
    support === "fa" ? fa : support === "en" ? en : de;
  // Support prose written in English or German cannot be identified
  // by script alone. Preserve the course language for examples and the
  // original sentence, and Persian for genuine right-to-left passages.
  const proseLanguage = (value: string) =>
    language(value) === "fa"
      ? "fa"
      : support === "fa"
        ? report.language
        : support;
  const guide = (value: string, cls = "") =>
    "<p" +
    (cls ? ' class="' + cls + '"' : "") +
    " " +
    attrs(proseLanguage(value)) +
    ">" +
    inline(value) +
    "</p>";
  const confirmName = report.points.some((point) => point.checkName);
  const compare = report.points.some(
    (point) => point.kind === "comparison" && !point.checkName,
  );
  // An ungraded comparison against the Persian plan is not a grammar
  // correction. Name the task in the selected support language, and
  // reserve the rewrite heading for an actual proposed sentence.
  const meaningOnly =
    report.verdict === "not_assessed" &&
    !report.correction &&
    !compare &&
    Boolean(report.meaningIssues?.length || report.meaningQuestion);
  const comparisonTitle = tr(
    "مقایسه با منظورت",
    "Check your meaning",
    "Bedeutung prüfen",
  );
  const title = report.requestAlternative
    ? tr(
        "اگر منظور درخواست است",
        "If this is a demand",
        "Wenn eine Forderung gemeint ist",
      )
    : report.source === "bounded"
      ? tr("پیشنهاد بازنویسی", "Suggested revision", "Änderungsvorschlag")
      : compare
        ? german
          ? "Vergleich"
          : "Comparison"
        : german
          ? "Korrektur"
          : "Correction";
  // The learner's support setting controls the headings of open practice.
  // Leave the actual example and the original response in the target language.
  const ungraded =
    report.verdict === "not_assessed" &&
    (report.source === "bounded" || report.source === "unavailable");
  // Translate the exact stock notice, including between English and German.
  // Leave teacher comments, task-specific wording and saved evidence intact.
  const standardNotice =
    ungraded &&
    report.feedback ===
      openPracticeStatus[report.language] +
        " " +
        openPracticeCheck[report.language];
  const summaryHtml = standardNotice
    ? guide(
        openPracticeStatus[support] + " " + openPracticeCheck[support],
        "correction-summary",
      )
    : report.feedback
      ? block("p", report.feedback, "correction-summary")
      : "";
  const headingLanguage = ungraded ? support : report.language;
  const rule = ungraded
      ? tr("نکتهٔ دستوری", "Grammar rule", "Grammatikregel")
      : german
        ? "Grammatikregel"
        : "Grammar rule",
    remember = ungraded
      ? tr("یادت بماند", "Remember", "Merke")
      : german
        ? "Merke"
        : "Remember",
    next = ungraded
      ? tr("تمرین بعدی", "Next exercise", "Nächste Übung")
      : german
        ? "Nächste Übung"
        : "Next exercise";
  const section = (
    name: string,
    heading: string,
    content: string,
    // Section defaults apply to the practice headings, never to the draft.
    lang: "en" | "de" | "fa" = headingLanguage,
  ) =>
    `<section data-correction-section="${name}"><h3 ${attrs(lang)}>${escape(heading)}</h3>${content}</section>`;
  // Mark only proposals. Original text, Persian isolates and teacher
  // feedback retain their existing safe rendering.
  const sentence = (value: string, proposal = false) => {
    const marked = proposal ? movedGroups(report, value) : undefined;
    return `<span ${attrs(language(value))}>${marked ?? inline(value)}</span>`;
  };
  const note = report.usageNote;
  const noteTitle =
    note?.kind === "style"
      ? labels.style
      : note?.kind === "grammar"
        ? tr("راهنمای گرامر", "Grammar guidance", "Grammatikhilfe")
        : note?.kind === "meaning"
          ? tr("تفاوت معنی", "Compare meanings", "Bedeutungen vergleichen")
          : note?.kind === "clarify"
            ? tr("منظورت چیست؟", "What did you mean?", "Was meinst du?")
            : tr("یک نمونه برای تمرین", "Practice example", "Übungsbeispiel");
  const usage = note
    ? '<aside class="meaning-review" data-usage-note="' +
      escape(note.kind) +
      '" ' +
      attrs(support) +
      ">" +
      "<p " +
      attrs(support) +
      ">" +
      inline(note.message) +
      "</p>" +
      '<p class="usage-example" ' +
      attrs(report.language) +
      ">" +
      escape(note.example) +
      "</p></aside>"
    : "";
  if (note && !report.correction) {
    const original =
      '<p class="correction-original"><strong>' +
      escape(labels.response) +
      "</strong>" +
      sentence(report.response) +
      "</p>";
    const status = tr(
      "این نمونه نمره ندارد. متن خودت را با توجه به منظورت بازبینی کن.",
      "This is an ungraded example. Check it against what you meant.",
      "Dieses Beispiel ist unbewertet. Vergleiche es mit deiner Absicht.",
    );
    return (
      '<div class="correction-feedback" ' +
      attrs(support) +
      ' data-correction-verdict="' +
      report.verdict +
      '">' +
      summaryHtml +
      section(
        "correction",
        noteTitle,
        original + usage + block("p", status),
        support,
      ) +
      "</div>"
    );
  }
  const comparisonNote = usage
    ? section("usage", noteTitle, usage, support)
    : "";
  // A grammar question can coexist with a warning about the intended meaning.
  // Prepare the shared, escaped comparison before the early return.
  const intent = report.intendedMeaningFa
    ? `<p ${attrs("fa")}><strong ${attrs(support)}>${escape(labels.intent)}</strong> ${inline(report.intendedMeaningFa)}</p>`
    : "";
  const meaning = report.meaningIssues?.length
    ? '<aside class="meaning-review" lang="fa" dir="rtl"><strong>بازبینی معنی روی دستگاه</strong>' +
      report.meaningIssues
        .map(
          (issue) =>
            '<div data-meaning-kind="' +
            escape(issue.kind) +
            '">' +
            block("p", issue.note) +
            '<p class="meaning-evidence" ' +
            attrs(report.language) +
            ">" +
            escape(issue.evidence) +
            "</p>" +
            (issue.alternative
              ? '<p lang="fa" dir="rtl">گزینه‌ای برای مقایسه</p><p class="meaning-option" ' +
                attrs(report.language) +
                ">" +
                escape(issue.alternative) +
                "</p>"
              : "") +
            "</div>",
        )
        .join("") +
      "</aside>"
    : report.meaningQuestion
      ? '<aside class="meaning-review" data-meaning-clarification lang="fa" dir="rtl"><strong>یک سؤال برای روشن شدن معنی</strong>' +
        block("p", report.meaningQuestion) +
        "</aside>"
      : "";
  if (report.draftHint) {
    const original =
      '<p class="correction-original"><strong>' +
      escape(labels.response) +
      "</strong>" +
      sentence(report.response) +
      "</p>";
    const help =
      '<aside class="meaning-review" data-draft-hint ' +
      attrs(support) +
      ">" +
      // Clarifying questions belong to the selected support language.
      guide(report.draftHint) +
      guide(
        tr(
          "این راهنما نمره را تغییر نمی‌دهد.",
          "Your score is unchanged.",
          "Die Bewertung bleibt unverändert.",
        ),
      ) +
      "</aside>";
    return (
      '<div class="correction-feedback" ' +
      attrs(support) +
      ' data-correction-verdict="' +
      report.verdict +
      '">' +
      section(
        "correction",
        tr("یک قدم کوتاه", "One small step", "Ein kleiner Schritt"),
        // Keep the unresolved tense and the independent warning visible together.
        original + (meaning ? intent + meaning : "") + help,
        support,
      ) +
      "</div>"
    );
  }
  const question = report.spellingChoice;
  const fullReadings =
    question?.options.every((o) => o.sentence) &&
    !report.otherSpellings?.length;
  const choiceList = (entry: SpellingChoice) =>
    fullReadings
      ? "<strong>" +
        tr(
          "دو معنی ممکن است. جمله‌ها را با منظورت مقایسه کن.",
          "Compare these two possible meanings.",
          "Vergleiche die beiden möglichen Bedeutungen.",
        ) +
        "</strong><ul>" +
        entry.options
          .map(
            (o) =>
              "<li " +
              attrs(support) +
              ">" +
              escape(o.meaning || o.word) +
              "<p data-spelling-reading " +
              attrs(report.language) +
              ">" +
              escape(o.sentence!) +
              "</p></li>",
          )
          .join("") +
        "</ul>"
      : "<strong>" +
        tr(
          "منظورت کدام است؟",
          "Which meaning did you intend?",
          "Welche Bedeutung meinst du?",
        ) +
        " <bdi " +
        attrs(report.language) +
        ">" +
        escape(entry.original) +
        "</bdi>" +
        "</strong><ul>" +
        entry.options
          .map(
            ({ word, meaning }) =>
              "<li " +
              attrs(support) +
              "><bdi " +
              attrs(report.language) +
              ">" +
              escape(word) +
              "</bdi>" +
              (meaning ? " · " + escape(meaning) : "") +
              "</li>",
          )
          .join("") +
        "</ul>";
  const options = question
    ? '<aside class="meaning-review" data-spelling-choice ' +
      attrs(support) +
      ">" +
      [question, ...(report.otherSpellings ?? [])].map(choiceList).join("") +
      block(
        "p",
        fullReadings
          ? tr(
              "این‌ها پیشنهادند. متن و نمره‌ات تغییر نکرده‌اند.",
              "These are suggestions. Your text and score are unchanged.",
              "Das sind Vorschläge. Dein Text und deine Bewertung bleiben unverändert.",
            )
          : tr(
              "واژهٔ مناسب را در متن خودت بنویس و دوباره بررسی کن. نمره تغییر نکرد.",
              "Type the word you mean and check again. Your score is unchanged.",
              "Schreib das passende Wort und prüfe erneut. Die Bewertung bleibt unverändert.",
            ),
      ) +
      "</aside>"
    : "";
  // Native disclosure keeps the main revision prominent and leaves
  // the partial example out of the editor and all assessment actions.
  const spellingOnly =
    report.verdict === "not_assessed" &&
    report.source === "bounded" &&
    report.spellingRevision &&
    report.correction &&
    !question
      ? '<details class="correction-spelling-only"><summary>' +
        escape(
          tr(
            "فقط تغییرات املایی",
            "Spelling changes only",
            "Nur Rechtschreibänderungen",
          ),
        ) +
        "</summary>" +
        block("p", report.spellingRevision, "correction-spelling-draft") +
        "</details>"
      : "";
  // The explanatory paragraph is written in the support language. A
  // Latin alphabet alone cannot tell an English reader from a German one.
  const emptyNotice = compare
    ? tr(
        "این تفاوت با یک پاسخ پذیرفته‌شدهٔ تمرین است. پاسخ تو هنوز نمره نگرفته است.",
        "This compares your wording with one accepted answer. Your response is unscored.",
        "Vergleich mit einer zulässigen Lösung. Deine Antwort bleibt unbewertet.",
      )
    : report.meaningIssues?.length || report.meaningQuestion
      ? tr(
          "معنی را با منظورت مقایسه کن. این پیشنهاد نمره نیست.",
          "Check the meaning against your intention. This comparison is ungraded.",
          "Vergleiche die Aussage mit deiner Absicht. Dafür gibt es keine Note.",
        )
      : labels.noCorrection;
  const correction =
    (report.response
      ? `<p class="correction-original"><strong>${escape(labels.response)}</strong>${sentence(report.response)}</p>`
      : "") +
    (question
      ? (report.correction && !fullReadings
          ? `<p class="correction-sentence" ${attrs(language(report.correction))}>${sentence(report.correction, true)}</p>` +
            guide(
              tr(
                "فقط بخش‌های مطمئن اصلاح شده‌اند. واژهٔ زیر هنوز همان است که نوشته‌ای.",
                "Only the certain parts are corrected. The word below is still as you wrote it.",
                "Nur die sicheren Stellen sind korrigiert. Das Wort unten steht noch so, wie du es geschrieben hast.",
              ),
            )
          : "") + options
      : report.correction
        ? `<p class="correction-sentence" ${attrs(language(report.correction))}>${sentence(report.correction, true)}</p>` +
          spellingOnly +
          (report.meaningFa
            ? block("p", report.meaningFa, "correction-translation")
            : "")
        : `<p ${attrs(support)}>${inline(emptyNotice)}</p>`);
  // Only a proposed sentence may label this section as a correction
  // when the learner is comparing the meaning of an ungraded draft.
  const correctionSection = section(
    "correction",
    meaningOnly ? comparisonTitle : title,
    correction + intent + meaning,
    meaningOnly || report.source === "bounded" ? support : report.language,
  );
  const nameNotice = confirmName
    ? '<aside class="meaning-review" data-name-check ' +
      attrs(support) +
      ">" +
      block(
        "p",
        tr(
          "نام خانوادگی پیشنهادی را حتماً بررسی کن. ممکن است املای خودت درست باشد.",
          "Please check the suggested surname. Your spelling may be correct.",
          "Prüfe den vorgeschlagenen Nachnamen. Deine Schreibweise kann richtig sein.",
        ),
      ) +
      "</aside>"
    : "";
  // The checker can miss an error in the sentence it has just revised. Keep
  // this in the one source line, which the practice page replaces as a whole.
  const incomplete =
    ungraded && report.source === "bounded" && report.correction
      ? " " +
        tr(
          "شاید خطای دیگری هم مانده باشد.",
          "Other errors may remain.",
          "Weitere Fehler sind möglich.",
        )
      : "";
  const sourceNotice = report.offlineModel
    ? block(
        "p",
        tr(
          "پیشنهاد مدل آفلاین • معنی جمله را خودت بررسی کن. نمره تغییر نکرد.",
          "Offline model suggestion. Check the meaning. Your score is unchanged.",
          "Vorschlag des Offline-Modells. Prüfe die Bedeutung. Deine Bewertung bleibt unverändert.",
        ) + incomplete,
        "correction-source",
      )
    : report.source === "ai" || report.source === "bounded"
      ? guide(labels[report.source] + incomplete, "correction-source")
      : "";
  // A diagnostic gap should lead to one concrete check, never three
  // empty error sections. Keep any task-specific next step and reminders.
  const checking = report.selfReview || meaningOnly;
  if (
    checking &&
    !report.points.length &&
    !report.correction &&
    !question &&
    ungraded
  ) {
    const more = report.reminders.filter((line) => line !== labels.reminder);
    const personal = more.length
      ? section(
          "remember",
          remember,
          "<ul>" + more.map((line) => block("li", line)).join("") + "</ul>",
          support,
        )
      : "";
    const retry = (suggested: string) =>
      section(
        "next",
        next,
        report.nextExercise !== labels.next
          ? block("p", report.nextExercise)
          : guide(suggested),
        support,
      );
    // Specific lessons present their note with the draft itself. The
    // normal summary stays in place for other contexts and meaning checks.
    const wrap = (content: string, preface = summaryHtml) =>
      '<div class="correction-feedback" ' +
      attrs(support) +
      ' data-correction-verdict="not_assessed">' +
      preface +
      content +
      "</div>";

    // Keep an actual discrepancy more prominent than a generic practice
    // example. The intended meaning stays separate from the learner's text.
    if (meaningOnly)
      return wrap(
        correctionSection +
          personal +
          retry(
            tr(
              "اول منظورت را انتخاب کن. فقط همان بخش را دوباره بنویس و زمان، مقدار و منفی بودن جمله را با منظورت مقایسه کن.",
              "Decide what you meant. Rewrite just that part and check the time, quantity and any negation against your intention.",
              "Entscheide, was du meinst. Formuliere nur diese Stelle neu und prüfe Zeit, Menge und Verneinung.",
            ),
          ),
      );
    // A structural cue selects an optional rehearsal, never an analysis
    // of correctness. Use an unrelated example to avoid supplying an answer.
    const embedded = german
      ? /[, ](?:ob|wann|wo|warum|wie|wer|was|wieso|weshalb|inwieweit) /u.test(
          report.response,
        )
      : /\b(?:whether|(?:ask|asks|asked|know|knew|wonder|wondered|tell|understand|explain|remember)(?: me| us| them)? (?:if|what|when|where|why|who|how))\b/iu.test(
          report.response,
        );
    const practice = embedded
      ? german
        ? {
            example: "Ich weiß nicht, wann der Zug abfährt.",
            prompt: tr(
              "پرسش Wann beginnt der Kurs? را با Ich möchte wissen بازنویسی کن. در این پرسش غیرمستقیم، فعل صرف‌شده را در پایان بند بگذار.",
              "Embed Wann beginnt der Kurs? after Ich möchte wissen. Put the finite verb at the end of this indirect question.",
              "Leite Wann beginnt der Kurs? mit Ich möchte wissen ein. Setze das finite Verb ans Ende der indirekten Frage.",
            ),
          }
        : {
            example: "Do you know where the train stops?",
            prompt: tr(
              "پرسش Where does the bus stop? را با Do you know شروع کن. در بخش دوم، فاعل را پیش از فعل بگذار.",
              "Start Where does the bus stop? with Do you know. Put the subject before the verb in the embedded question.",
              "Beginne Where does the bus stop? mit Do you know. Stelle in der eingebetteten Frage das Subjekt vor das Verb.",
            ),
          }
      : german
        ? {
            example: "Die Liste der Termine liegt auf dem Tisch.",
            prompt: tr(
              "فاعل و فعل صرف‌شده را پیدا کن. در مثال، اگر از Die Listen شروع کنی، شکل فعل چطور عوض می‌شود؟",
              "Find the subject and its finite verb. In the example, how would the verb change if you began with Die Listen?",
              "Finde Subjekt und finites Verb. Wie ändert sich im Beispiel das Verb, wenn du mit Die Listen beginnst?",
            ),
          }
        : {
            example: "The list of dates is on the desk.",
            prompt: tr(
              "فاعل و فعل را پیدا کن. در مثال، اگر از The lists شروع کنی، شکل فعل چطور عوض می‌شود؟",
              "Find the subject and its verb. What changes in the example if you begin with The lists?",
              "Finde das Subjekt und das zugehörige Verb. Was ändert sich im Beispiel, wenn du mit The lists beginnst?",
            ),
          };
    // Bold only the lesson author's paired markers. Learner text never
    // enters this formatter and even marked segments remain escaped.
    const parts =
      typeof practiceExample === "string" ? practiceExample.split("*") : [];
    const targeted =
      parts.length >= 3 &&
      parts.length % 2 === 1 &&
      parts.every((part, i) => i % 2 === 0 || part.trim().length > 0);
    const example = targeted
      ? parts
          .map((part, i) =>
            i % 2 ? "<strong>" + escape(part) + "</strong>" : escape(part),
          )
          .join("")
      : escape(practice.example);
    // Let the learner try the pattern without asking them to replace
    // correct wording. retry() still prefers an explicit next exercise.
    const step = targeted
      ? tr(
          "به بخش‌های پررنگ مثال دقت کن. با همین الگو یک جملهٔ تازه بساز. در نوشتهٔ خودت فقط جایی را تغییر بده که به روشن‌تر شدن منظورت کمک می‌کند.",
          "Notice the bold parts. Try the pattern in a new sentence. Only revise your draft if it helps you express what you mean.",
          "Achte auf die fett gedruckten Stellen. Probiere das Muster in einem neuen Satz aus. Ändere deinen Text nur, wenn deine Aussage dadurch klarer wird.",
        )
      : practice.prompt;
    const original =
      '<p class="correction-original"><strong>' +
      escape(labels.response) +
      "</strong>" +
      sentence(report.response) +
      "</p>";
    // The completion screen moves generic summaries to the top. Keep a
    // lesson-specific message with its original instead. Only the exact
    // stock notice can be shortened, never a teacher or exercise comment.
    const draftNote = !targeted
      ? ""
      : standardNotice
        ? guide(openPracticeStatus[support])
        : report.feedback
          ? block("p", report.feedback)
          : "";
    const scope = guide(
      tr(
        "برای این نوشته اصلاح مطمئنی ندارم. این مثال برای تمرین است و درست یا غلط بودن پاسخت را مشخص نمی‌کند.",
        "There is no reliable correction for this draft. This practice example does not tell you whether your response is right or wrong.",
        "Für diesen Entwurf gibt es keine sichere Korrektur. Das Übungsbeispiel bewertet deine Antwort nicht.",
      ),
    );
    return wrap(
      section(
        "correction",
        tr("خودت بررسی کن", "Check your draft", "Prüfe deinen Entwurf"),
        original + intent + scope + draftNote,
        support,
      ) +
        section(
          "rule",
          tr("مثال تمرینی", "Practice example", "Übungsbeispiel"),
          "<p data-self-review " +
            attrs(report.language) +
            ">" +
            example +
            "</p>",
          support,
        ) +
        personal +
        retry(step),
      targeted ? "" : summaryHtml,
    );
  }
  const analysis = report.requestAlternative
    ? tr("تفاوت دو معنی", "Two possible meanings", "Zwei mögliche Bedeutungen")
    : compare
      ? tr(
          "تفاوت با نمونه",
          "Comparison with the reference",
          "Vergleich mit der Vorlage",
        )
      : labels.errors;
  const headers = report.requestAlternative
    ? [
        labels.category,
        tr("متن تو", "Your wording", "Dein Text"),
        tr("برای درخواست", "For a demand", "Für eine Forderung"),
        labels.why,
      ]
    : compare
      ? [
          labels.category,
          tr("متن تو", "Your wording", "Dein Text"),
          tr("متن نمونه", "Reference", "Vorlage"),
          labels.why,
        ]
      : [labels.category, labels.original, labels.corrected, labels.why];
  function cell(pos: number, content: string, lang: string = support) {
    const tag = pos ? "td" : "th";
    return `<${tag}${pos ? "" : ' scope="row"'} ${attrs(lang)}><span class="correction-cell-label" ${attrs(support)} aria-hidden="true">${escape(headers[pos]!)}</span>${content}</${tag}>`;
  }
  const table = report.points.length
    ? `<div class="correction-table-wrap" tabindex="0" role="region" aria-label="${escape(analysis)}"><table><thead><tr>${headers.map((h) => `<th scope="col">${escape(h)}</th>`).join("")}</tr></thead><tbody>${report.points
        .map((point) => {
          const kind =
            point.kind === "style"
              ? "style"
              : point.kind === "comparison"
                ? "comparison"
                : "error";
          return `<tr data-correction-kind="${kind}">${cell(0, inline(point.category) + (kind === "style" ? `<br><small>${escape(labels.style)}</small>` : ""), report.source === "bounded" ? proseLanguage(point.category) : language(point.category))}${cell(1, sentence(point.original || labels.missing), language(point.original || labels.missing))}${cell(2, sentence(point.corrected || labels.remove), language(point.corrected || labels.remove))}${cell(3, inline(point.explanation), report.source === "bounded" ? proseLanguage(point.explanation) : language(point.explanation))}</tr>`;
        })
        .join("")}</tbody></table></div>`
    : block("p", labels.noErrors);
  if (question)
    return `<div class="correction-feedback" ${attrs(support)} data-correction-verdict="${report.verdict}">${section("correction", fullReadings ? tr("مقایسهٔ جمله‌ها", "Compare sentences", "Sätze vergleichen") : tr("املای واژه", "Word spelling", "Schreibweise"), correction + meaning, support)}${report.points.length ? section("errors", report.offlineModel && report.points.every((point) => /^(?:املا|Spelling|Schreibung)$/u.test(point.category)) ? tr("پیشنهاد املایی دیگر", "Other spelling suggestions", "Weitere Schreibvorschläge") : tr("اصلاح‌های دیگر", "Other corrections", "Weitere Korrekturen"), table, support) : ""}</div>`;
  // Keep the source words in their own direction, even within Persian help.
  const proof = report.graphRelations?.length
    ? '<ul data-graph-relations="">' +
      report.graphRelations
        .map(
          (row) =>
            "<li><bdi " +
            attrs(report.language) +
            ">" +
            escape(row.from) +
            " → " +
            escape(row.to) +
            "</bdi>" +
            block("p", row.rule) +
            "</li>",
        )
        .join("") +
      "</ul>"
    : "";
  const illustration = report.example
    ? block("p", report.example) +
      (report.exampleMeaningFa ? block("p", report.exampleMeaningFa) : "")
    : "";
  return `<div class="correction-feedback" ${attrs(support)} data-correction-verdict="${report.verdict}">${summaryHtml}${sourceNotice}${nameNotice}${correctionSection}${comparisonNote}${section("errors", analysis, table, support)}${report.example ? section("rule", tr("نمونهٔ مشابه", "Similar example", "Ähnliches Beispiel"), proof + illustration, support) : section("rule", rule, block("p", report.rule))}${section("remember", remember, `<ul>${report.reminders.map((line) => block("li", line)).join("")}</ul>`)}${section("next", next, report.source === "bounded" && !report.nextExercise.includes("\n") ? guide(report.nextExercise) : block("p", report.nextExercise))}</div>`;
}
