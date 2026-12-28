import type { PracticeTask } from "./curriculum";

type Language = "en" | "de" | "fa";
type Task = Pick<
  PracticeTask,
  "id" | "version" | "prompt" | "sourceId" | "modality" | "answerPolicy"
>;
const local = (language: Language, en: string, de: string, fa: string) =>
  language === "fa" ? fa : language === "en" ? en : de;

// These strings are also in saved assessment events. Share the originals
// with the renderer so a Persian help setting can translate the stock
// notice without parsing a teacher comment or changing stored evidence.
export const openPracticeStatus = {
  en: "Saved for practice. This open response needs a suitable grammar review before it can count as checked evidence.",
  de: "Als Übung gespeichert. Diese offene Antwort benötigt eine passende Grammatikprüfung, bevor sie als geprüfter Nachweis zählt.",
  fa: "پاسخت به‌عنوان تمرین و بدون نمره ذخیره شد. برای ارزیابی کامل، دستور زبان آن باید جداگانه بررسی شود.",
} as const;
export const openPracticeCheck = {
  en: "Check whether your message answers the task and uses the requested pattern.",
  de: "Prüfe, ob deine Antwort zur Aufgabe passt und das gefragte Muster verwendet.",
  fa: "بررسی کن که به سؤال پاسخ داده باشی و ساختار خواسته‌شده را به کار برده باشی.",
} as const;

/** قاعده به نسخه، منشأ و متن تألیفی بسته است؛ هیچ خروجی نمره نمی‌سازد. */
const authored = [
  [
    "en.c.001.cycle-202611042.transfer.writing",
    "2026-11-04.2",
    "authored-learning-cycle-2026-11-04.2:en.c.001",
    "A visitor is looking for the right room. Write a short welcome message explaining who you are, where the group is and whether everyone is ready to start.",
  ],
  [
    "en.c.015.cycle-202611042.transfer.writing",
    "2026-11-04.2",
    "authored-learning-cycle-2026-11-04.2:en.c.015",
    "You cannot join an online meeting yet because there is an interruption at home. Send the organiser a brief update about the situation and say what you will do next.",
  ],
  [
    "en.c.029.transfer.0.writing.clarity-202611064",
    "2026-11-06.4",
    "authored-prompt-clarity-2026-11-06.4:en.c.029.transfer.0.writing",
    "You are sending a short message to a new classmate. Choose an event or plan from your daily life. Write two connected sentences using “Present perfect”. Give enough context for your classmate to understand. Give the message itself, not a claim about your grammar ability.",
  ],
  [
    "en.c.043.transfer.0.writing.clarity-202611064",
    "2026-11-06.4",
    "authored-prompt-clarity-2026-11-06.4:en.c.043.transfer.0.writing",
    "You are sending a short message to a new classmate. Choose an event or plan from your daily life. Write two connected sentences using “Present perfect continuous”. Give enough context for your classmate to understand. Give the message itself, not a claim about your grammar ability.",
  ],
  [
    "en.c.057.transfer.0.writing.clarity-202611064",
    "2026-11-06.4",
    "authored-prompt-clarity-2026-11-06.4:en.c.057.transfer.0.writing",
    "You are sending a short message to a new classmate. Choose an event or plan from your daily life. Write two connected sentences using “Cleft sentences”. Give enough context for your classmate to understand. Give the message itself, not a claim about your grammar ability.",
  ],
  [
    "en.c.080.transfer.0.writing.clarity-202611064.c2-transfer-20261112",
    "2026-11-12.4",
    "authored-c2-transfer-2026-11-12.4:en.c.080.transfer.0.writing.clarity-202611064",
    "Write your response in English: A policy review found that the original plan had failed. Convey the same finding twice: first in a friendly message to a colleague, then in a formal report. Keep the evidence and meaning the same while changing the register.",
  ],
  [
    "de.c.001.cycle-202611042.transfer.writing",
    "2026-11-04.2",
    "authored-learning-cycle-2026-11-04.2:de.c.001",
    "Eine neue Kollegin sucht euer Team. Schreibe eine kurze Begrüßung: Wer seid ihr, wo seid ihr und ist die Gruppe bereit anzufangen?",
  ],
  [
    "de.c.015.representative.transfer.writing",
    "2026-09-05.5",
    "representative:de.temporal",
    "Erzähle von zwei abgeschlossenen Aufgaben aus deinem Alltag. Verwende das Perfekt und passende Zeitangaben.",
  ],
  [
    "de.c.029.transfer.0.writing.clarity-202611064",
    "2026-11-06.4",
    "authored-prompt-clarity-2026-11-06.4:de.c.029.transfer.0.writing",
    "Du schickst einem neuen Kursmitglied eine kurze Nachricht. Wähle ein Ereignis oder einen Plan aus deinem Alltag. Schreibe zwei zusammenhängende Sätze. Verwende dabei „Präteritum in Erzählungen“. Gib genug Kontext, damit die andere Person dich versteht. Formuliere die Nachricht selbst, keine Aussage über dein Grammatikkönnen.",
  ],
  [
    "de.c.043.cycle-202611042.transfer.writing",
    "2026-11-04.2",
    "authored-learning-cycle-2026-11-04.2:de.c.043",
    "Eine Kollegin fragt, warum ihr eine Besprechung verpasst habt. Der Termin wurde euch zu spät mitgeteilt. Erkläre den möglichen anderen Verlauf sachlich und schlage eine Verbesserung für die nächste Einladung vor.",
  ],
  [
    "de.c.057.cycle-202611042.transfer.writing",
    "2026-11-04.2",
    "authored-learning-cycle-2026-11-04.2:de.c.057",
    "Du schreibst ein neutrales Sitzungsprotokoll. Die Projektleiterin kündigt an, dass die Lieferung pünktlich ankommt; eine Bestätigung fehlt noch. Berichte ihre Ankündigung und benenne die offene Prüfung, ohne selbst die Pünktlichkeit zu garantieren.",
  ],
  [
    "de.c.138.transfer.0.writing.clarity-202611064.c2-transfer-20261112",
    "2026-11-12.4",
    "authored-c2-transfer-2026-11-12.4:de.c.138.transfer.0.writing.clarity-202611064",
    "Schreibe deine Antwort auf Deutsch: Die zweite Studie scheiterte. Über das Ergebnis der ersten Studie liegen keine Informationen vor. Formuliere eine Nachricht, die keine unbelegte Aussage über die erste Studie voraussetzt, und erkläre deine Wortwahl.",
  ],
] as const;

/** فقط گزاره‌های مستقیم در قاب‌های زیر؛ متن نقل‌شده، فرضی یا نامرتبط تفسیر نمی‌شود. */
export function c2SpecificFactObservation(
  taskId: string,
  response: string,
  language: Language,
): string | null {
  const text = response.trim().normalize("NFC");
  if (!text || text.length > 4000 || /[“”"„«»]/u.test(text)) return null;
  if (taskId === authored[5][0]) {
    const lines = text
      .split(/\r?\n+/u)
      .map((line) =>
        line
          .replace(
            /^(?:(?:friendly|formal)(?:\s+(?:version|message|report))?\s*:|[12][.)])\s*/iu,
            "",
          )
          .trim(),
      );
    const success =
      /^(?:(?:our|the)(?:\s+policy)?\s+review\s+(?:showed|found|established)(?:\s+that)?\s+(?:the\s+)?original\s+plan\s+(?:had\s+been|was|has\s+been)\s+successful|the\s+policy\s+review\s+established\s+the\s+success\s+of\s+the\s+original\s+plan|(?:the\s+)?original\s+plan\s+(?:was|had\s+been)\s+successful|(?:great\s+news:\s*)?our\s+first\s+plan\s+worked\s+(?:very\s+)?well|the\s+initial\s+proposal\s+achieved\s+its\s+goals(?:,\s*according\s+to\s+the\s+review)?|the\s+original\s+plan\s+was\s+a\s+triumph|the\s+original\s+proposal\s+was\s+remarkably\s+effective)[.!]?$/iu;
    const failure =
      /^(?:(?:our|the)(?:\s+policy)?\s+review\s+(?:showed|found|established)(?:\s+that)?\s+)?(?:the\s+)?original\s+plan\s+(?:had\s+)?failed[.!]?$/iu;
    if (
      lines.length <= 2 &&
      lines.every((line) => success.test(line) || failure.test(line)) &&
      lines.some((line) => success.test(line))
    )
      return local(
        language,
        "This wording states success for the original plan; the task says the original plan had failed. Keep that failure in both registers, then check the evidence and tone. This bounded observation does not assess the rest of your writing.",
        "Diese Formulierung behauptet einen Erfolg des ursprünglichen Plans; laut Aufgabe war er gescheitert. Behalte dieses Scheitern in beiden Registern bei und prüfe Belege und Ton. Der übrige Text wird nicht bewertet.",
        "در این عبارت، طرح اولیه موفق معرفی شده است؛ صورت سؤال می‌گوید طرح اولیه شکست خورده بود. شکست طرح را در هر دو لحن حفظ کن و سپس شواهد و لحن را بازبینی کن. این مشاهدهٔ محدود بقیهٔ نوشتار را ارزیابی نمی‌کند.",
      );
  }
  if (
    taskId === authored[11][0] &&
    /^die\s+erste\s+studie\s+war\s+ebenfalls\s+erfolgreich\.\s+die\s+zweite\s+studie\s+ist\s+fehlgeschlagen[.!]?$/iu.test(
      text,
    )
  )
    return local(
      language,
      "This wording states that the first study succeeded, but the task gives no result for it. The second study's failure is stated; leave the first result open and explain your word choice. This observation does not assess the rest of the response.",
      "Diese Formulierung behauptet einen Erfolg der ersten Studie. Das Ergebnis der ersten Studie ist unbekannt; das Scheitern der zweiten ist genannt. Lass das erste Ergebnis offen und erkläre deine Wortwahl. Der übrige Text wird nicht bewertet.",
      "این عبارت موفقیت مطالعهٔ اول را بیان می‌کند، اما صورت سؤال دربارهٔ نتیجهٔ آن اطلاعی نمی‌دهد. شکست مطالعهٔ دوم گفته شده است؛ نتیجهٔ اولی را باز بگذار و انتخاب واژه را توضیح بده. این مشاهده بقیهٔ پاسخ را ارزیابی نمی‌کند.",
    );
  if (
    taskId === authored[11][0] &&
    /^(?:beide\s+studien\s+waren\s+erfolgreich|die\s+erste\s+und\s+die\s+zweite\s+studie\s+waren\s+erfolgreich|die\s+zweite\s+studie\s+war\s+erfolgreich|die\s+ergebnisse\s+der\s+zweiten\s+(?:untersuchung|studie)\s+zeigen\s+einen\s+(?:deutlichen|klaren)\s+erfolg\.\s+auch\s+die\s+erste\s+(?:untersuchung|studie)\s+war\s+ein\s+erfolg)[.!]?$/iu.test(
      text,
    )
  )
    return local(
      language,
      "This wording asserts success; the task says the second study failed and gives no result for the first. Report the second study's failure and leave the first result open, then explain the word choice. This is a bounded observation, not a general meaning assessment.",
      "Diese Formulierung behauptet Erfolg; die zweite Studie scheiterte laut Aufgabe, und das Ergebnis der ersten ist unbekannt. Berichte das Scheitern der zweiten Studie, lass das erste Ergebnis offen und erkläre die Wortwahl. Dies ist keine allgemeine Bedeutungsprüfung.",
      "در این عبارت ادعای موفقیت آمده است؛ صورت سؤال شکست مطالعهٔ دوم را می‌گوید و دربارهٔ نتیجهٔ اولی اطلاعاتی ندارد. شکست دومی را گزارش کن، نتیجهٔ اولی را باز بگذار و انتخاب واژه را توضیح بده. این مشاهده ارزیابی عمومی معنی نیست.",
    );
  return null;
}

/** ورودی فقط برای همان تکلیف نوشتاریِ آزاد پذیرفته می‌شود؛ خروجی نمره یا رأی صحت نیست. */
export function openWritingObservation(
  task: Task,
  response: string,
  language: Language,
): string | null {
  if (
    task.modality !== "writing" ||
    task.answerPolicy !== "open" ||
    !response.trim() ||
    response.length > 10000
  )
    return null;
  const index = authored.findIndex(
    ([id, version, sourceId, prompt]) =>
      task.id === id &&
      task.version === version &&
      task.sourceId === sourceId &&
      task.prompt === prompt,
  );
  if (index < 0) return null;
  const text = response.trim().normalize("NFC");
  const fact = c2SpecificFactObservation(task.id, text, language);
  if (fact) return fact;
  if (
    (index === 0 && /^we\s+are\s+ready[.!]?$/iu.test(text)) ||
    (index === 6 && /^wir\s+sind\s+bereit[.!]?$/iu.test(text))
  )
    return local(
      language,
      "You have supplied readiness. Add who you are and where the group is so the visitor can find you. This is a task checklist, not a grammar verdict.",
      "Die Bereitschaft ist genannt. Ergänze, wer ihr seid und wo die Gruppe ist, damit die Kollegin euch findet. Das ist eine Aufgabencheckliste, kein Grammatikurteil.",
      "آمادگی را نوشته‌ای. اضافه کن شما چه کسانی هستید و گروه کجاست تا فرد تازه بتواند شما را پیدا کند؛ این فهرستِ خواسته‌های تکلیف است و نمرهٔ دستور نیست.",
    );
  if (
    index === 1 &&
    /^i\s+am\s+joining\s+the\s+meeting\s+now[.!](?:\s+there\s+is\s+no\s+interruption\s+at\s+home[.!]?)?$/iu.test(
      text,
    )
  )
    return local(
      language,
      "This direct update says you are joining now; the task says you cannot join yet because of an interruption at home. Keep the interruption and delayed joining, then add your next action. This observation does not check the rest of the message.",
      "Diese direkte Nachricht sagt, dass du jetzt teilnimmst; laut Aufgabe kannst du wegen einer Unterbrechung zu Hause noch nicht teilnehmen. Behalte die Unterbrechung bei und ergänze deinen nächsten Schritt.",
      "این پیام می‌گوید همین حالا وارد جلسه می‌شوی؛ صورت سؤال می‌گوید به علت وقفه‌ای در خانه هنوز نمی‌توانی وارد شوی. وقفه و تأخیر ورود را حفظ کن و اقدام بعدی را بنویس.",
    );
  if (
    index === 2 &&
    !/\b(?:have|has|haven['’]t|hasn['’]t)\b|\p{L}['’](?:ve|s)\b/iu.test(text)
  )
    return local(
      language,
      "I could not find a have/has auxiliary or its contraction for the requested present perfect. Choose a completed event linked to now, use have/has + past participle, and connect the second sentence. This text cue does not establish grammatical correctness.",
      "Ein Hilfsverb have/has oder seine Kurzform für das verlangte Present perfect wurde nicht gefunden. Verwende have/has + Partizip und verbinde den zweiten Satz. Dieser Texthinweis bewertet keine grammatische Richtigkeit.",
      "در این بررسی متنی، فعل کمکی have/has یا شکل کوتاهش برای حال کامل پیدا نشد. رویدادی مرتبط با اکنون انتخاب کن، have/has و شکل سوم فعل را بیاور و جملهٔ دوم را به آن وصل کن؛ این نشانه، صحت دستور را تأیید نمی‌کند.",
    );
  if (
    index === 3 &&
    !/(?:\b(?:have|has|haven['’]t|hasn['’]t)\b|\p{L}['’](?:ve|s)\b)\s+(?:not\s+)?been\b/iu.test(
      text,
    )
  )
    return local(
      language,
      "I could not find have/has been (including contracted forms), the auxiliary sequence requested for present perfect continuous. Describe the ongoing activity with have/has been + -ing and give its duration or present result. This is a structural cue, not a grade.",
      "Die verlangte Folge have/has been wurde nicht gefunden. Beschreibe die fortdauernde Tätigkeit mit have/has been + -ing und ergänze Dauer oder heutige Auswirkung. Dies ist ein Strukturhinweis, keine Bewertung.",
      "زنجیرهٔ have/has been، از جمله شکل کوتاه آن، در متن پیدا نشد. فعالیت ادامه‌دار را با این ساختار و فعل ingدار بیان کن و مدت یا اثر امروزش را اضافه کن؛ این راهنما نمره نیست.",
    );
  if (
    index === 4 &&
    !/\bit\s+(?:is|was)\b[^.!?]{1,160}\b(?:that|who|which)\b|\bit['’]s\b[^.!?]{1,160}\b(?:that|who|which)\b|\bwhat\b[^.!?]{1,160}\b(?:is|was)\b/iu.test(
      text,
    )
  )
    return local(
      language,
      "I could not find the common cleft frames It was … that/who … or What … was … in this text. Choose the information to emphasise, recast it with one of these frames, then connect your second sentence. Other valid patterns need human review; this is not a grammar verdict.",
      "Die üblichen Spaltsatzmuster It was … that/who … oder What … was … wurden nicht gefunden. Wähle die betonte Information, formuliere sie mit einem dieser Muster und verbinde den zweiten Satz. Andere gültige Muster benötigen eine Prüfung.",
      "قالب‌های رایج جملهٔ شکافته مانند It was … that/who … یا What … was … در این جست‌وجو پیدا نشد. بخش مورد تأکید را انتخاب کن و با یکی از این قالب‌ها بازنویسی کن؛ ساختارهای معتبر دیگر به بازبینی نیاز دارند.",
    );
  if (
    index === 7 &&
    !/\b(?:habe|hast|hat|haben|habt|bin|bist|ist|sind|seid)\b/iu.test(text)
  )
    return local(
      language,
      "I could not find a finite haben/sein auxiliary for the requested Perfekt. For each completed activity, choose haben or sein and its past participle, with a time expression. This structural cue does not grade the sentence.",
      "Ein finites Hilfsverb haben/sein für das verlangte Perfekt wurde nicht gefunden. Wähle für jede abgeschlossene Tätigkeit das passende Hilfsverb und Partizip II und ergänze eine Zeitangabe. Dieser Strukturhinweis ist keine Bewertung.",
      "فعل کمکی صرف‌شدهٔ haben/sein برای گذشتهٔ نقلی در این جست‌وجو پیدا نشد. برای هر کار تمام‌شده، فعل کمکی مناسب، Partizip II و زمان را بیاور؛ این راهنما نمره نیست.",
    );
  if (
    index === 8 &&
    /^heute\s+gehe\s+ich\s+ins\s+kino\.\s+danach\s+treffe\s+ich\s+meine\s+freunde[.!]?$/iu.test(
      text,
    )
  )
    return local(
      language,
      "These two clauses describe present activities. The task requests a past narrative: choose a past time and use Präteritum for both events, keeping the connection. This observation covers only these clauses.",
      "Diese beiden Teilsätze beschreiben gegenwärtige Tätigkeiten. Gefragt ist Präteritum in einer Erzählung: Wähle einen vergangenen Zeitpunkt und erzähle beide Ereignisse in der Vergangenheit. Nur diese Teilsätze sind beschrieben, nicht der gesamte Text bewertet.",
      "این دو بند فعالیت‌های اکنون را بیان می‌کنند؛ تکلیف روایت گذشته می‌خواهد. یک زمان گذشته انتخاب کن، هر دو رویداد را با گذشتهٔ ساده بیان کن و ارتباطشان را نگه دار؛ این مشاهده فقط همین بندها را پوشش می‌دهد.",
    );
  if (
    index === 9 &&
    /^der\s+termin\s+wurde\s+rechtzeitig\s+mitgeteilt[.!](?:\s+wir\s+hätten\s+trotzdem\s+nicht\s+teilgenommen[.!]?)?$/iu.test(
      text,
    )
  )
    return local(
      language,
      "This direct statement says the meeting was announced in time; the task says it was announced too late. Preserve the late invitation, describe the alternative past outcome, and add a concrete improvement for the next invitation.",
      "Diese direkte Aussage nennt eine rechtzeitige Mitteilung; laut Aufgabe wurde der Termin zu spät mitgeteilt. Behalte die verspätete Einladung bei, beschreibe den möglichen anderen Verlauf und ergänze eine Verbesserung für die nächste Einladung.",
      "این ادعا اطلاع‌رسانی را به‌موقع می‌داند؛ صورت سؤال می‌گوید اطلاع‌رسانی دیر بوده است. دیر رسیدن دعوت را حفظ کن، نتیجهٔ احتمالی دیگر را توضیح بده و بهبودی برای دعوت بعدی پیشنهاد کن.",
    );
  if (
    index === 10 &&
    /^die\s+lieferung\s+kommt\s+garantiert\s+pünktlich\s+an[.!](?:\s+weitere\s+prüfungen\s+sind\s+nicht\s+nötig[.!]?)?$/iu.test(
      text,
    )
  )
    return local(
      language,
      "This direct statement guarantees punctual delivery. The task says confirmation is still missing. Attribute the announcement to the project lead and identify the check that remains open; do not turn the report into your own guarantee.",
      "Diese direkte Aussage garantiert die pünktliche Lieferung; eine Bestätigung fehlt laut Aufgabe noch. Ordne die Ankündigung der Projektleiterin zu und benenne die offene Prüfung, ohne die Pünktlichkeit selbst zu garantieren.",
      "این عبارت تحویل به‌موقع را تضمین می‌کند؛ در صورت سؤال تأیید هنوز موجود نیست. اعلام را به مدیر پروژه نسبت بده و بررسی باز را نام ببر، بدون آنکه خودت زمان تحویل را تضمین کنی.",
    );
  return null;
}
