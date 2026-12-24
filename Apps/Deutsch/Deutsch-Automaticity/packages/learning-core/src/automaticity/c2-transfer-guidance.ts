import { alignAnswers } from "./answer-alignment";
import { c2SpecificFactObservation } from "./writing-task-guidance";

/** Task-specific self-review only: none of these descriptions grades a response. */
export interface C2TransferGuidance {
  fa: string;
  target: string;
  twoVersions?: true;
}

// The identifiers and version guard keep guidance attached to the authored
// replacement, never to a retired task with different wording.
const guidance: Record<string, C2TransferGuidance> = {
  "en.c.071": {
    fa: "نتیجه را با عبارت آغازینِ داده‌شده و به لحن رسمی بازنویسی کن؛ ترتیب بررسی داده‌ها و روشن‌شدن نتیجه را حفظ کن.",
    target:
      "Does your formal finding begin with the requested phrase and preserve the order of the data check and the finding?",
  },
  "en.c.072": {
    fa: "روش شفاف و محدودیت نمونه را با ساختارهای خواسته‌شده ترکیب کن و بگو بررسی بعدی چیست.",
    target:
      "Does your recommendation include both the transparent method and the narrow sample, the requested clause types, and a next check?",
  },
  "en.c.073": {
    fa: "هر دو موقعیت گذشته را طوری شرح بده که مشخص شود چه کسی چتر را همراه آورد و چه کسی نیاورد.",
    target:
      "Have you described both situations and made clear who actually brought an umbrella?",
  },
  "en.c.074": {
    fa: "درخواستی مؤدبانه و محتاطانه برای بررسی پیش‌نویس بساز و زمان پاسخ را به انتخاب همکار بگذار.",
    target:
      "Is the request tentative and does the colleague have a real choice about when to respond?",
  },
  "en.c.075": {
    fa: "در دو جملهٔ مرتبط توضیح بده دو محدودیت نظرسنجی چگونه نتیجه را تضعیف می‌کنند و با یک عبارت اسمی به آن‌ها اشاره کن.",
    target:
      "Do two connected sentences explain both limitations and refer back to them with a clear noun phrase?",
  },
  "en.c.076": {
    fa: "علت واقعی و علت ردشدهٔ تأخیر را با ساختارهای موازی مقایسه کن و پیامد آن را توضیح بده.",
    target:
      "Does the sentence contrast the actual and rejected reasons in parallel clauses, followed by the consequence?",
  },
  "en.c.077": {
    fa: "دو واقعیت دربارهٔ مدل را در یک جملهٔ فشرده با ساختار وصفی خواسته‌شده ترکیب کن؛ فاعل دوم اضافه نکن.",
    target:
      "Does your report combine both facts with a participial modifier and avoid adding a second subject?",
  },
  "en.c.078": {
    fa: "هزینهٔ طرح را بپذیر، اما با ساختار خواسته‌شده یک دلیل برای بررسی مزایای آن بیاور.",
    target:
      "Do you acknowledge the cost, use a concession, and give a reason to consider the benefits?",
  },
  "en.c.079": {
    fa: "دو نسخه با دو معنی روشن بنویس: در یکی پژوهشگر و در دیگری سرپرست گزارش را تأیید کرده باشد؛ ترتیب رویدادها را حفظ کن.",
    target:
      "Have you written two versions, clearly identifying a different person as approving the report in each, while keeping the event order?",
    twoVersions: true,
  },
  "en.c.080": {
    fa: "یک یافته را در دو نسخهٔ دوستانه و رسمی بیان کن؛ شواهد و معنی را تغییر نده.",
    target:
      "Are there two versions of the same finding, one friendly and one formal, with unchanged evidence and meaning?",
    twoVersions: true,
  },
  "en.c.081": {
    fa: "نتیجهٔ امیدوارکننده و قطعی‌نبودن شواهد را با واژهٔ ربط خواسته‌شده در تضاد قرار بده.",
    target:
      "Does your response contrast the promising result with inconclusive evidence using the requested connector?",
  },
  "en.c.082": {
    fa: "توصیه را برای ایمیل رسمی طبیعی بازنویسی کن و یک دلیل بیاور؛ موضوع توصیه را تغییر نده.",
    target:
      "Is the recommendation natural and formal, does it keep the same action, and does it include a reason?",
  },
  "en.c.083": {
    fa: "همان واقعیت‌ها را در دو نسخه بنویس: درخواست تأمین مالی و جملهٔ گزارش خنثی؛ هدف را حفظ کن.",
    target:
      "Are there two versions, a funding request and a neutral report, with the same facts and purpose?",
    twoVersions: true,
  },
  "en.c.084": {
    fa: "کارهای تمام‌شده را از برنامهٔ آینده جدا کن و یک محدودیت یا پرسش بعدی اضافه کن.",
    target:
      "Does the update distinguish completed work from the future plan and include a limitation or next question?",
  },
  "de.c.071": {
    fa: "دربارهٔ مزیت احتمالی با احتیاط نظر بده و یک اطلاعاتِ هنوز نامعلوم برای تصمیم را نام ببر.",
    target:
      "Ist die Einschätzung vorsichtig, und nennt sie eine für die Entscheidung fehlende Information?",
  },
  "de.c.072": {
    fa: "نتیجهٔ موقت را در آغاز برجسته کن، یک توضیح میان‌جمله‌ای بیاور و دلیل احتیاط را بگو.",
    target:
      "Steht das vorläufige Ergebnis am Anfang, enthält der Text einen Einschub und begründet er die Vorsicht?",
  },
  "de.c.073": {
    fa: "شفافیت مطالعه، امکان تکرار و کوچکی نمونه را با بند خواسته‌شده پیوند بده و محدودیت نتیجه را توضیح بده.",
    target:
      "Sind Transparenz, Wiederholbarkeit und kleine Stichprobe verbunden und die Grenze der Aussage erklärt?",
  },
  "de.c.074": {
    fa: "تفاوت نظر دو گروه را کوتاه و بدون تکرار غیرضروری فعل بیان کن و گام بعدی را بگو.",
    target:
      "Ist der Gegensatz beider Gruppen klar, ohne unnötige Verbwiederholung, und ist der nächste Schritt genannt?",
  },
  "de.c.075": {
    fa: "تفاوت اندازه و ترکیب نمونه را با ساختارهای موازی بیان کن و کوتاه دلیل بیاور.",
    target:
      "Wird der Gegensatz zwischen Größe und Zusammensetzung parallel formuliert und kurz begründet?",
  },
  "de.c.076": {
    fa: "دو نسخه با دو معنی روشن بنویس: در یکی پژوهشگر و در دیگری شرکت‌کننده انتخاب شده باشد؛ مرجع را در هر نسخه روشن کن.",
    target:
      "Gibt es zwei Fassungen, in denen jeweils eindeutig eine andere Person ausgewählt wurde?",
    twoVersions: true,
  },
  "de.c.077": {
    fa: "تصمیم تیم و مسئولیت پیامدهای آن را با ترکیب‌های مناسب در یک اعلام کوتاه بیان کن.",
    target:
      "Nennt die Ankündigung sowohl den Beschluss als auch die Verantwortung mit passenden Verbindungen?",
  },
  "de.c.078": {
    fa: "همان واقعیت‌ها را در دو نسخهٔ درخواست مؤدبانه و گزارش خنثی بنویس؛ هدف و زمان‌بندی یکسان بماند.",
    target:
      "Gibt es zwei Fassungen als höflicher Antrag und neutraler Bericht mit gleichem Zweck und Zeitplan?",
    twoVersions: true,
  },
  "de.c.079": {
    fa: "زمان انتشار، استنادها و نتیجهٔ مطالعه را خلاصه کن و یک محدودیت یافته را اضافه کن.",
    target:
      "Sind Veröffentlichungszeit, Zitierungen und Ergebnis enthalten und wird eine Grenze genannt?",
  },
  "de.c.080": {
    fa: "برای دریافت مدارک تا جمعه درخواستی مؤدبانه با حق انتخاب و یک تشکر کوتاه بنویس.",
    target:
      "Enthält die Bitte die Frist, eine Wahlmöglichkeit und einen kurzen Dank?",
  },
  "de.c.081": {
    fa: "کارآمدی، هزینه و پیشنهاد آزمون محدود را با نشان‌دادن تضاد به هم وصل کن.",
    target:
      "Sind Effizienz, Kosten und begrenzter Test verbunden und ist der Gegensatz deutlich?",
  },
  "de.c.082": {
    fa: "تاریخ را از دوشنبه به سه‌شنبه روشن اصلاح کن و زمان دریافت تأیید را بگو.",
    target:
      "Ist die Korrektur von Montag auf Dienstag klar und der Zeitpunkt der Bestätigung genannt?",
  },
  "de.c.083": {
    fa: "علاقه‌ات به همکاری پژوهشی را طبیعی بیان کن و مؤدبانه دربارهٔ گام بعدی بپرس.",
    target:
      "Sind Interesse und höfliche Frage nach dem weiteren Vorgehen natürlich formuliert?",
  },
  "de.c.084": {
    fa: "تحلیل و گزارش انجام‌شده را از بررسی برنامه‌ریزی‌شده برای هفتهٔ بعد جدا کن.",
    target:
      "Trennt die Aktualisierung die abgeschlossene Analyse und den versendeten Bericht vom späteren Plan?",
  },
  "de.c.135": {
    fa: "در دو جمله زمان و مکان تصمیم گذشته را از زمان و مکان گزارش امروز جدا کن.",
    target:
      "Unterscheiden zwei Sätze die damalige und heutige Zeit sowie beide Orte?",
  },
  "de.c.136": {
    fa: "رابطهٔ گفت‌وگو و اندازه‌گیری را بازنویسی کن تا شخصِ تکرارکنندهٔ اندازه‌گیری روشن باشد.",
    target:
      "Ist eindeutig, welche Person die Messung wiederholte, ohne mehrdeutige Referenz?",
  },
  "de.c.137": {
    fa: "روشن کن سه نتیجه معنادار و دو نتیجه غیرمعنادار بوده‌اند؛ تفاوت را کوتاه توضیح بده.",
    target:
      "Sind drei signifikante und zwei nicht signifikante Ergebnisse korrekt unterschieden und erklärt?",
  },
  "de.c.138": {
    fa: "شکست مطالعهٔ دوم را بدون ادعای بی‌پایه دربارهٔ اولی بیان کن و انتخاب واژه را توضیح بده.",
    target:
      "Bleibt das Ergebnis der ersten Studie offen, und ist die Wortwahl erklärt?",
  },
  "de.c.139": {
    fa: "همان اطلاعات را یک‌بار فشرده و یک‌بار در دو جملهٔ خواناتر بیان کن؛ واقعیت تازه اضافه نکن.",
    target:
      "Gibt es zwei Fassungen, eine verdichtete und eine mit zwei lesbaren Sätzen, ohne zusätzliche Fakten?",
    twoVersions: true,
  },
  "de.c.140": {
    fa: "یک گزارش خنثی بساز و توضیح بده شکل‌های رایج گذشتهٔ نقلی در منطقه‌ها متفاوت‌اند؛ هیچ گونهٔ منطقه‌ای را به‌طور کلی غلط نخوان.",
    target:
      "Enthält der Bericht die Situation und beschreibt er regionale Perfektvarianten ohne eine pauschale Fehlerwertung?",
  },
  "de.c.141": {
    fa: "نتیجهٔ احتمالی را محتاطانه بیان کن و منبع این برآورد را نام ببر.",
    target:
      "Ist die Schlussfolgerung vorsichtig und die Quelle der Einschätzung genannt?",
  },
  "de.c.142": {
    fa: "یک عمل را در دو نسخهٔ پیام شخصی و گزارش روش بیان کن؛ انجام‌دهنده در هر دو روشن بماند.",
    target:
      "Gibt es zwei Fassungen als persönliche Nachricht und sachlicher Bericht, und bleibt der Handelnde erkennbar?",
    twoVersions: true,
  },
  "de.c.143": {
    fa: "نظر اصلی و پرسش‌های باز را در جمله‌ای خوانا بدون فاصلهٔ طولانی میان بخش‌های فعل بیان کن و مهم‌ترین پرسش را اضافه کن.",
    target:
      "Ist der Satz lesbar, bleiben die Verbteile gut verbunden und wird die wichtigste offene Frage genannt?",
  },
  "de.c.144": {
    fa: "جملهٔ گزارش را هدفمند اصلاح کن و توضیح بده کدام واژه‌ها باید با هم هماهنگ باشند؛ معنی حفظ شود.",
    target:
      "Ist der Satz gezielt überarbeitet, die Übereinstimmung erklärt und die Aussage erhalten?",
  },
};

export function c2TransferGuidance(taskId: string): C2TransferGuidance | null {
  const match =
    /^((?:en|de)\.c\.\d{3})\.transfer\..*\.c2-transfer-20261112$/u.exec(taskId);
  return match ? (guidance[match[1]!] ?? null) : null;
}

function appearsToBeOneSentence(text: string): boolean {
  const parts = text
    .trim()
    .split(/(?:[.!?]+\s+|\n+)/u)
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length === 1;
}

/** Sentence count is an uncertain prompt for checking, never a verdict. */
export function c2OneSentenceNotice(
  language: "en" | "de",
  text: string,
): string {
  if (!appearsToBeOneSentence(text)) return "";
  return language === "en"
    ? "Your answer appears to contain one sentence; check whether both versions are present. This rough count does not judge meaning or grammar."
    : "Dein Text scheint aus einem Satz zu bestehen; prüfe, ob beide Fassungen enthalten sind. Diese grobe Zählung bewertet weder Bedeutung noch Grammatik.";
}

/** Reports a few bounded text observations, never general semantic correctness. */
export function c2WrittenObservation(
  taskId: string,
  text: string,
  language: "fa" | "en" | "de",
  options: { readonly includeSpecificFacts?: boolean } = {},
): string | null {
  const item = c2TransferGuidance(taskId);
  if (!item || !text.trim()) return null;
  const specificFact =
    options.includeSpecificFacts === false
      ? null
      : c2SpecificFactObservation(taskId, text, language);
  if (specificFact) return specificFact;
  if (
    taskId.startsWith("de.c.137.") &&
    [
      /^(?:(?:insgesamt\s+(?:waren|sind)\s+alle\s+(?:fünf|5)\s+ergebnisse)|(?:alle\s+(?:fünf|5)\s+ergebnisse\s+(?:waren|sind)))\s+nicht\s+signifikant(?:,\s+wie\s+die\s+studie\s+zeigt)?[.!]?$/iu,
      /^(?:keines|kein\s+einziges)\s+der\s+(?:fünf|5)\s+ergebnisse\s+(?:war|ist)\s+signifikant[.!]?$/iu,
    ].some((pattern) => pattern.test(text.trim().normalize("NFC")))
  ) {
    return language === "fa"
      ? "در این جمله هر پنج نتیجه غیرمعنادار معرفی شده‌اند، اما صورت سؤال سه نتیجهٔ معنادار و دو نتیجهٔ غیرمعنادار دارد. جمله را با اطلاعات سؤال مقایسه کن؛ این مشاهده بقیهٔ پاسخ را ارزیابی نمی‌کند."
      : language === "en"
        ? "This sentence says all five results were non-significant; the task states that three were significant and two were not. Compare the sentence with the task. This observation does not assess the rest."
        : "Dieser Satz bezeichnet alle fünf Ergebnisse als nicht signifikant; in der Aufgabe sind drei signifikant und zwei nicht. Vergleiche den Satz mit der Aufgabe. Der übrige Text wird nicht bewertet.";
  }
  if (!item.twoVersions) return null;
  const lines = text
    .trim()
    .split(/\r?\n+/u)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) =>
      line
        .replace(
          /^(?:\(?[12][.)]|[AB][.):]|(?:version|fassung)\s*[12AB]\s*[:.)-])\s+/iu,
          "",
        )
        .trim(),
    );
  if (lines.length !== 2 || lines.some((line) => !line)) {
    return language === "fa"
      ? "برای مقایسهٔ متنی، هر نسخه را در یک خط جدا بنویس. برنامه از این شکل نمی‌تواند با اطمینان دو نسخه را جدا کند."
      : language === "en"
        ? "For a text comparison, put each version on a separate line. The app cannot reliably separate versions in this format."
        : "Schreibe für einen Textvergleich jede Fassung in eine eigene Zeile. In dieser Form kann die App die Fassungen nicht zuverlässig trennen.";
  }
  const [first, second] = lines as [string, string];
  const reversedOrder =
    taskId.startsWith("en.c.079.") &&
    !/\b(?:if|unless|false|incorrect|wrong|not|never|hypothetical|suppose)\b|[“”"]/iu.test(
      text,
    ) &&
    lines.some((line) =>
      [
        /^(?:the\s+)?researcher\s+met\s+(?:the\s+)?supervisor\s+before\s+(?:the\s+)?(?:researcher|supervisor)\s+(?:had\s+)?approved\s+(?:the\s+)?report[.!]?$/iu,
        /^(?:the\s+)?report\s+(?:was|had\s+been)\s+approved\s+by\s+(?:the\s+)?(?:researcher|supervisor)\s+after\s+(?:the\s+)?meeting[.!]?$/iu,
        /^after\s+(?:the\s+)?meeting,?\s+(?:the\s+)?(?:researcher|supervisor)\s+approved\s+(?:the\s+)?report[.!]?$/iu,
        /^(?:the\s+)?researcher\s+approved\s+(?:the\s+)?report\s+after\s+meeting\s+(?:the\s+)?supervisor[.!]?$/iu,
      ].some((pattern) => pattern.test(line.normalize("NFC"))),
    );
  const orderNotice = reversedOrder
    ? language === "fa"
      ? " در دست‌کم یک خط، ملاقات پیش از تأیید گزارش آمده است؛ صورت سؤال ترتیب برعکس را می‌خواهد. این مشاهده بقیهٔ پاسخ را ارزیابی نمی‌کند."
      : language === "en"
        ? " At least one line places the meeting before the report was approved; the task states the opposite order. This observation does not assess the rest."
        : " In mindestens einer Zeile findet das Treffen vor der Genehmigung des Berichts statt; die Aufgabe nennt die umgekehrte Reihenfolge. Der übrige Text wird nicht bewertet."
    : "";
  if (first.normalize("NFC") === second.normalize("NFC")) {
    return (
      (language === "fa"
        ? "دو خط پس از حذف شماره‌گذاری یکسان‌اند؛ بررسی کن آیا تفاوت خواسته‌شده را نشان داده‌ای. این مشاهده صحت معنی و دستور را نمی‌سنجد."
        : language === "en"
          ? "The two lines are identical after removing numbering; check the requested distinction. This observation does not assess meaning or grammar."
          : "Die beiden Zeilen sind nach Entfernen der Nummerierung identisch; prüfe den gefragten Unterschied. Diese Beobachtung bewertet weder Bedeutung noch Grammatik.") +
      orderNotice
    );
  }
  const substitutions =
    first.length <= 1500 && second.length <= 1500
      ? alignAnswers(first, second)
          .filter(
            (edit) =>
              edit.type === "replace" &&
              /[\p{L}\p{N}]/u.test(edit.original) &&
              /[\p{L}\p{N}]/u.test(edit.expected),
          )
          .slice(0, 3)
          .map(
            (edit) =>
              `«${edit.original.slice(0, 40)}» ↔ «${edit.expected.slice(0, 40)}»`,
          )
      : [];
  const changes = substitutions.length ? `: ${substitutions.join("؛ ")}.` : ".";
  return (
    (language === "fa"
      ? `تفاوت نوشتاری دو خط${changes} بررسی کن که تفاوت خواسته‌شده روشن است و واقعیت‌ها حفظ شده‌اند؛ این مقایسه صحت معنی و دستور را نمی‌سنجد.`
      : language === "en"
        ? `Text differences between the two lines${changes} Check the requested distinction and retained facts; this comparison does not assess meaning or grammar.`
        : `Textunterschiede zwischen den beiden Zeilen${changes} Prüfe den gefragten Unterschied und die beibehaltenen Fakten; dieser Vergleich bewertet weder Bedeutung noch Grammatik.`) +
    orderNotice
  );
}

/** A learner-initiated local handoff; it contains no profile, history or audio. */
export function makeC2TeacherReview(
  task: Readonly<{
    id: string;
    prompt: string;
    modality: "writing" | "speaking";
    answerPolicy: "closed" | "open" | "reflection";
  }>,
  response: string,
): string | null {
  const item = c2TransferGuidance(task.id);
  if (
    !item ||
    task.modality !== "writing" ||
    task.answerPolicy !== "open" ||
    !response.trim()
  )
    return null;
  return [
    "بازبینی نوشتار C2 / C2 writing review",
    "این پاسخ ارزیابی خودکار نشده است / This response is not automatically assessed.",
    `Task ID: ${task.id}`,
    "",
    "صورت سؤال / Task:",
    task.prompt,
    "",
    "پاسخ انتخاب‌شده / Selected response:",
    response,
    "",
    "معیار بازبینی / Review criterion:",
    item.fa,
    item.target,
    "",
    "Only the selected task and response are included. No profile, history or audio is included.",
  ].join("\n");
}

export function c2PersianSelfReview(
  taskId: string,
  text: string,
  modality: "writing" | "speaking" = "writing",
): string | null {
  const item = c2TransferGuidance(taskId);
  if (!item) return null;
  const count =
    item.twoVersions && modality === "writing" && appearsToBeOneSentence(text)
      ? " پاسخ ظاهراً یک جمله دارد؛ بررسی کن هر دو نسخه را آورده باشی. این شمارش، معنی یا دستور را ارزیابی نمی‌کند."
      : "";
  const observation =
    modality === "writing" ? c2WrittenObservation(taskId, text, "fa") : null;
  return `خودبازبینی بدون نمره: ${item.fa}${count}${observation ? ` ${observation}` : ""}`;
}
