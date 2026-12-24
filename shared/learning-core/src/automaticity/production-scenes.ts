import type { Modality } from "./contracts";

// Keep each Persian cue with its task so speaking and writing practise the
// same situation before the learner transfers the pattern to another one.
const scenes: Record<string, { prompt: string; fa: string }> = {
  "de.c.015": {
    prompt:
      "Deine Aufgaben für ein Seminar sind erledigt. Gestern: Daten sammeln. Heute: eine Grafik erstellen. Berichte im Perfekt, was du wann erledigt hast.",
    fa: "برای یک سمینار دیروز داده جمع کردی و امروز یک نمودار ساختی. با زمان پرفکت توضیح بده هر کار را چه زمانی انجام دادی.",
  },
  "de.c.022": {
    prompt:
      "Du wählst für dein Referat ein Thema, das dich besonders interessiert. Erkläre deiner Lerngruppe mit einem weil-Satz, warum du dieses Thema wählst.",
    fa: "برای ارائه‌ات موضوعی را انتخاب می‌کنی که به آن علاقه داری. با یک جملهٔ وابسته با weil دلیل انتخابت را برای گروه مطالعه‌ات توضیح بده.",
  },
  "de.c.039": {
    prompt:
      "Der Zug hatte Verspätung. Deine Freundin hat den Anschluss erreicht. Verbinde die beiden Informationen mit obwohl.",
    fa: "قطار تأخیر داشت، ولی دوستت به قطار بعدی رسید. این دو نکته را با obwohl به هم وصل کن.",
  },
  "de.c.041": {
    prompt:
      "Im Fundbüro stehen mehrere Rucksäcke. Deiner ist schwarz, der Anhänger ist rot. Erkläre mit den Wörtern suchen und mit, welchen Rucksack du meinst. Verwende für beide Dinge den bestimmten Artikel und die passende Farbe.",
    fa: "در بخش اشیای گمشده چند کوله‌پشتی هست. مال تو سیاه است و آویز قرمز دارد. با suchen و mit توضیح بده کدام را می‌خواهی. برای هر دو اسم از حرف تعریف معین و رنگ مربوط به آن استفاده کن.",
  },
  "de.c.044": {
    prompt:
      "Eine Bibliothek führt neue Regeln ein. Die pünktliche Rückgabe der Bücher ist Pflicht. Eine Verlängerung ist online möglich. Formuliere beide Regeln im Passiv mit passenden Modalverben.",
    fa: "کتابخانه دو قانون تازه دارد. بازگرداندن کتاب‌ها در موعد مقرر الزامی است و تمدید مهلت به‌صورت آنلاین امکان دارد. هر دو را به شکل مجهول با فعل‌های مدال مناسب بیان کن.",
  },
  "de.c.127": {
    prompt:
      "Deine Projektnotizen lauten: Montag – erste Anfrage an den Datenschutzbeauftragten. Dienstag – Gespräch mit der Projektleiterin. Berichte dem Forschungsteam in der Ich-Form über beide Schritte. Verwende kontaktieren und sprechen.",
    fa: "در یادداشت‌هایت برای دوشنبه اولین درخواست از مسئول حفاظت از داده‌ها و برای سه‌شنبه گفت‌وگو با مدیر پروژه ثبت شده است. با فعل‌های kontaktieren و sprechen هر دو مرحله را از زبان خودت برای تیم پژوهش توضیح بده.",
  },
  "en.c.007": {
    prompt:
      "You and your sister help at home. In two sentences, describe one thing you do every morning and one thing she does. Use the present simple.",
    fa: "تو و خواهرت در خانه کمک می‌کنید. با دو جمله در زمان حال ساده توضیح بده هر صبح تو چه کاری انجام می‌دهی و خواهرت چه کاری انجام می‌دهد.",
  },
  "en.c.030": {
    prompt:
      "Update your family on the holiday plans. Hotel booking: just completed. Train tickets: purchased last Friday. Use the present perfect for the recent news and the past simple for the dated event.",
    fa: "خانواده‌ات را در جریان برنامهٔ سفر بگذار. همین الان هتل را رزرو کردی و جمعهٔ گذشته بلیت قطار خریدی. برای خبر تازه از حال کامل و برای رویداد دارای تاریخ از گذشتهٔ ساده استفاده کن.",
  },
  "en.c.040": {
    prompt:
      "At the library, a tutor tells you, “I need your notes today.” Report this to a classmate using a present reporting verb. Make clear whose notes the tutor needs.",
    fa: "در کتابخانه، مدرس به تو می‌گوید که امروز به یادداشت‌هایت نیاز دارد. حرف او را با فعل گزارش در زمان حال برای هم‌کلاسی‌ات نقل کن. معلوم باشد یادداشت‌ها متعلق به چه کسی است.",
  },
  "en.c.053": {
    prompt:
      "A conference requires speakers to submit an abstract by Friday. They may also include a diagram. Announce both conditions using the modal passive.",
    fa: "سخنرانان همایش باید تا جمعه چکیده بفرستند. افزودن نمودار اختیاری است. هر دو شرط را به شکل مجهول با فعل مدال بیان کن.",
  },
  "en.c.092": {
    prompt:
      "A café was nearly empty, but the service was slow. Describe the unexpected contrast in a short review using although or despite.",
    fa: "کافه تقریباً خالی بود اما سرویس‌دهی کند بود. در یک نقد کوتاه با although یا despite این تضاد غیرمنتظره را بیان کن.",
  },
  "en.c.102": {
    prompt:
      "A research team needs a technician to check the sensors before each experiment. Explain the team's dependence on the technician using the verb rely.",
    fa: "گروه پژوهشی نیاز دارد که یک تکنسین پیش از هر آزمایش حسگرها را بررسی کند. با فعل rely وابستگی گروه به تکنسین را توضیح بده.",
  },
};

export const productionVersion = "2026-12-23.1";
export function productionScene(unitId: string, modality: Modality) {
  const scene = scenes[unitId];
  if (!scene) return null;
  const family = unitId + ".representative.produce.scene-20261223";
  const action = unitId.startsWith("de.")
    ? modality === "speaking"
      ? "Sprich deine Antwort und nimm sie auf. "
      : "Schreibe deine Antwort auf Deutsch. "
    : modality === "speaking"
      ? "Record your answer aloud. "
      : "Write your answer in English. ";
  return {
    id: family + "." + modality,
    family,
    prompt: action + scene.prompt,
    fa: scene.fa,
  };
}
