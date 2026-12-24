import { tokenizeText } from "../text";
import type { ReceptiveQuestion } from "./receptive-practice";

type Language = "en" | "de";
export interface ContextVocabularyEntry {
  readonly language: Language;
  readonly word: string;
  readonly meaning: string;
  readonly meaningFa: string;
  readonly collocation: string;
  readonly example: string;
}
type Row = readonly [string, string, string, string, string];
// واژه‌نامهٔ کوچک تألیفی است؛ برای واژهٔ ناشناخته معنی یا قبولی حدس نمی‌زند.
const rows: Record<Language, readonly Row[]> = {
  en: [
    [
      "name",
      "what a person or thing is called",
      "نام؛ آنچه شخص یا چیز را با آن می‌شناسیم",
      "first name",
      "Please write your first name on the form.",
    ],
    [
      "live",
      "have your home in a place",
      "زندگی کردن و ساکن بودن",
      "live nearby",
      "I live nearby, so I can walk to class.",
    ],
    [
      "ticket",
      "a document allowing travel or entry",
      "بلیت؛ مجوز سفر یا ورود",
      "a return ticket",
      "A return ticket covers the journey there and back.",
    ],
    [
      "appointment",
      "an arranged meeting at a particular time",
      "قرار از پیش تعیین‌شده",
      "make an appointment",
      "Please make an appointment before visiting the office.",
    ],
    [
      "available",
      "free to be used or able to meet",
      "در دسترس یا آزاد برای ملاقات",
      "available on Friday",
      "The room is available on Friday but not on Thursday.",
    ],
    [
      "move",
      "change the place where you live",
      "نقل مکان کردن",
      "move to a new flat",
      "We moved to a new flat closer to work.",
    ],
    [
      "budget",
      "a plan for how much money can be spent",
      "بودجه؛ برنامهٔ هزینه‌ها",
      "stay within a budget",
      "We chose the bus to stay within our budget.",
    ],
    [
      "source",
      "where information comes from",
      "منبع اطلاعات",
      "check the source",
      "Check the source before sharing the story.",
    ],
    [
      "claim",
      "a statement presented as true",
      "ادعا؛ گفته‌ای که درست معرفی می‌شود",
      "support a claim",
      "One positive comment cannot support a claim about every learner.",
    ],
    [
      "evidence",
      "information used to support or challenge a conclusion",
      "شواهد برای تأیید یا به چالش کشیدن نتیجه",
      "independent evidence",
      "We need independent evidence before accepting that explanation.",
    ],
    [
      "limitation",
      "a restriction on what a result can establish",
      "محدودیت در دامنهٔ اعتبار نتیجه",
      "acknowledge a limitation",
      "The report acknowledges that its small sample is a limitation.",
    ],
    [
      "compromise",
      "an agreement in which each side gives up something",
      "مصالحه؛ توافق با تعدیل خواسته‌های دو طرف",
      "reach a compromise",
      "Both teams changed their plans to reach a compromise.",
    ],
    [
      "assumption",
      "something taken as true without establishing it",
      "فرض؛ چیزی که بدون اثبات درست گرفته می‌شود",
      "question an assumption",
      "The reviewer questioned the assumption that every visitor owned a phone.",
    ],
    [
      "implication",
      "a possible consequence or indirectly suggested meaning",
      "پیامد یا معنای ضمنی",
      "a practical implication",
      "A practical implication is that staff will need more training.",
    ],
    [
      "corroborate",
      "support an account with additional evidence",
      "تأیید کردن یک روایت با شواهد بیشتر",
      "corroborate an account",
      "An independently dated receipt may corroborate an account of the visit.",
    ],
    [
      "ambiguity",
      "more than one reasonable interpretation",
      "ابهام؛ امکان بیش از یک برداشت معقول",
      "resolve an ambiguity",
      "The signed record may resolve the ambiguity about who approved the plan.",
    ],
    [
      "proportionate",
      "appropriate in scale to the purpose or risk",
      "متناسب با هدف یا خطر",
      "a proportionate response",
      "The committee asked whether collecting every journey was a proportionate response.",
    ],
    [
      "counterexample",
      "a case that challenges a general statement",
      "نمونهٔ نقض یک ادعای کلی",
      "offer a counterexample",
      "One village without a bus offers a counterexample to the claim of universal access.",
    ],
    [
      "consent",
      "freely given agreement to a specific action",
      "رضایت آزادانه به یک اقدام مشخص",
      "give informed consent",
      "Participants can give informed consent after reading what will be recorded.",
    ],
    [
      "retention",
      "keeping something for a period of time",
      "نگهداری برای مدتی مشخص",
      "data retention",
      "Shorter data retention reduces how long identifiable records remain available.",
    ],
    [
      "library",
      "a place where people can read or borrow books",
      "کتابخانه؛ محل خواندن یا امانت‌گرفتن کتاب",
      "visit the library",
      "I visit the library after my class.",
    ],
    [
      "weather",
      "conditions outside such as rain, wind or sunshine",
      "وضعیت هوا، مانند باران یا آفتاب",
      "check the weather",
      "We check the weather before our walk.",
    ],
    [
      "journey",
      "travel from one place to another",
      "سفر یا مسیر رفتن از جایی به جای دیگر",
      "a long journey",
      "The long journey takes four hours by train.",
    ],
    [
      "schedule",
      "a plan showing the times of activities",
      "برنامهٔ زمانی فعالیت‌ها",
      "a work schedule",
      "Her work schedule changes each week.",
    ],
    [
      "cancelled",
      "called off and no longer planned to happen",
      "لغوشده؛ دیگر قرار نیست برگزار شود",
      "a cancelled meeting",
      "The cancelled meeting will be arranged again.",
    ],
    [
      "receipt",
      "a written record that something was paid for",
      "رسید پرداخت یا خرید",
      "keep the receipt",
      "Keep the receipt in case you need to return the item.",
    ],
    [
      "postpone",
      "move an event to a later time",
      "به زمان بعد موکول کردن",
      "postpone a meeting",
      "They postpone the meeting until Friday.",
    ],
    [
      "reliable",
      "able to be trusted or depended on",
      "قابل اتکا یا قابل اعتماد",
      "a reliable source",
      "Check whether a reliable source supports the report.",
    ],
    [
      "outcome",
      "the result of an action or event",
      "پیامد یا نتیجهٔ یک اقدام",
      "the outcome of a trial",
      "The outcome of the trial is still being evaluated.",
    ],
    [
      "preliminary",
      "not final and subject to further examination",
      "مقدماتی و هنوز نهایی‌نشده",
      "a preliminary finding",
      "A preliminary finding needs further checks before a firm conclusion.",
    ],
  ],
  de: [
    [
      "Bibliothek",
      "ein Ort zum Lesen und Ausleihen von Büchern",
      "کتابخانه؛ محل خواندن و امانت کتاب",
      "in der Bibliothek",
      "In der Bibliothek kann Lea das Buch ausleihen.",
    ],
    [
      "geöffnet",
      "für Besucher zugänglich",
      "باز و قابل مراجعه",
      "heute geöffnet",
      "Das Büro ist heute bis zwölf Uhr geöffnet.",
    ],
    [
      "Brot",
      "ein gebackenes Lebensmittel aus Mehl",
      "نان؛ خوراک پخته‌شده از آرد",
      "Brot kaufen",
      "Amir kauft Brot, weil zu Hause keines mehr ist.",
    ],
    [
      "Milch",
      "ein meist weißes Getränk, etwa von Kühen",
      "شیر؛ نوشیدنی سفید مانند شیر گاو",
      "Milch holen",
      "Im ersten Geschäft gibt es keine Milch.",
    ],
    [
      "Termin",
      "ein vereinbarter Zeitpunkt für ein Treffen",
      "زمان تعیین‌شده برای ملاقات",
      "einen Termin vereinbaren",
      "Wir vereinbaren einen Termin für Freitag.",
    ],
    [
      "verschieben",
      "auf einen anderen Zeitpunkt verlegen",
      "به زمان دیگری موکول کردن",
      "eine Sitzung verschieben",
      "Die Leitung muss die Sitzung auf Montag verschieben.",
    ],
    [
      "ausfallen",
      "nicht wie geplant stattfinden",
      "لغو شدن و طبق برنامه برگزار نشدن",
      "ein Zug fällt aus",
      "Wenn ein Zug ausfällt, braucht Nora eine andere Verbindung.",
    ],
    [
      "Einladung",
      "eine Bitte, an etwas teilzunehmen",
      "دعوت برای شرکت در کاری",
      "eine Einladung erhalten",
      "Die Einladung kam erst nach dem Treffen an.",
    ],
    [
      "Parkplätze",
      "Flächen zum Abstellen von Fahrzeugen",
      "محل‌های پارک خودرو",
      "weniger Parkplätze",
      "Einige Anwohner befürchten weniger Parkplätze.",
    ],
    [
      "vergleichen",
      "Gemeinsamkeiten und Unterschiede untersuchen",
      "مقایسه و بررسی شباهت‌ها و تفاوت‌ها",
      "Ergebnisse vergleichen",
      "Wir vergleichen beide Ergebnisse, bevor wir entscheiden.",
    ],
    [
      "Versuch",
      "eine zeitlich begrenzte Erprobung",
      "آزمایش یا اجرای آزمایشی محدود",
      "einen Versuch verlängern",
      "Das Team will den Versuch verlängern, um weitere Daten zu sammeln.",
    ],
    [
      "langfristig",
      "über einen langen Zeitraum hinweg",
      "در طول زمان طولانی؛ بلندمدت",
      "langfristige Folgen",
      "Vier Wochen reichen nicht, um langfristige Folgen zu beurteilen.",
    ],
    [
      "begrenzen",
      "den Umfang von etwas einschränken",
      "محدود کردن دامنهٔ چیزی",
      "die Aussage begrenzen",
      "Der Bericht muss die Aussage auf die untersuchte Gruppe begrenzen.",
    ],
    [
      "nachweisen",
      "mit überprüfbaren Belegen zeigen",
      "با شواهد بررسی‌پذیر اثبات کردن",
      "eine Wirkung nachweisen",
      "Zufriedenheit allein kann eine Wirkung auf die Leistung nicht nachweisen.",
    ],
    [
      "Quelle",
      "der Ursprung einer Information",
      "منبع یا منشأ اطلاعات",
      "eine Quelle prüfen",
      "Prüfe die Quelle und das Datum der Meldung.",
    ],
    [
      "Ursache",
      "der Grund, durch den etwas entsteht",
      "علت پدیدآمدن چیزی",
      "die Ursache klären",
      "Die Verschiebung ist bestätigt, doch ihre Ursache ist noch offen.",
    ],
    [
      "bestätigen",
      "die Richtigkeit einer Angabe bekräftigen",
      "درستی اطلاعاتی را تأیید کردن",
      "einen Zeitpunkt bestätigen",
      "Das Protokoll kann den Zeitpunkt bestätigen, nicht aber die Ursache.",
    ],
    [
      "Voraussetzung",
      "eine Bedingung, die vorher erfüllt sein muss",
      "پیش‌شرط لازم برای رخ دادن کاری",
      "eine Voraussetzung erfüllen",
      "Die Zustimmung ist eine Voraussetzung für die Aufnahme.",
    ],
    [
      "Einschränkung",
      "eine Grenze der Gültigkeit oder Möglichkeit",
      "محدودیت اعتبار یا امکان",
      "eine Einschränkung nennen",
      "Die Autorin nennt die geringe Teilnehmerzahl als Einschränkung.",
    ],
    [
      "Aussage",
      "etwas, das jemand behauptet oder mitteilt",
      "گفته یا ادعای مطرح‌شده",
      "eine Aussage überprüfen",
      "Wir müssen die Aussage anhand der Originalquelle überprüfen.",
    ],
    [
      "Wohnung",
      "Räume, in denen jemand wohnt",
      "آپارتمان یا واحد محل سکونت",
      "eine Wohnung mieten",
      "Neda möchte eine Wohnung in der Nähe mieten.",
    ],
    [
      "Heizung",
      "eine Anlage zum Wärmen von Räumen",
      "سامانه یا وسیلهٔ گرم‌کردن فضا",
      "die Heizung prüfen",
      "Ein Techniker soll die Heizung prüfen.",
    ],
    [
      "Techniker",
      "eine Fachperson, die technische Geräte prüft oder repariert",
      "تعمیرکار یا متخصص فنی",
      "den Techniker erwarten",
      "Neda erwartet den Techniker am Mittwoch.",
    ],
    [
      "Teilnehmende",
      "Personen, die an einem Angebot mitmachen",
      "افراد شرکت‌کننده در یک برنامه",
      "viele Teilnehmende",
      "Viele Teilnehmende lernen nach der Arbeit.",
    ],
    [
      "Auswertung",
      "eine systematische Prüfung gesammelter Angaben",
      "بررسی و تحلیل داده‌های گردآوری‌شده",
      "eine Auswertung durchführen",
      "Das Team führt nach dem Versuch eine Auswertung durch.",
    ],
    [
      "Rückmeldung",
      "eine Antwort oder Einschätzung zu einem Angebot",
      "بازخورد یا نظر دربارهٔ یک کار",
      "eine Rückmeldung geben",
      "Die Besucher können eine Rückmeldung geben.",
    ],
    [
      "Eingang",
      "eine Stelle, an der man ein Gebäude betritt",
      "ورودی ساختمان",
      "vor dem Eingang",
      "Marco wartet vor dem Eingang auf seine Freundin.",
    ],
    [
      "Abendöffnung",
      "Öffnung eines Angebots am Abend",
      "بازبودن یک مکان در ساعت‌های عصر",
      "die Abendöffnung erproben",
      "Die Bibliothek möchte die Abendöffnung drei Monate erproben.",
    ],
    [
      "Zugang",
      "die Möglichkeit, etwas zu erreichen oder zu nutzen",
      "دسترسی یا امکان استفاده",
      "den Zugang verbessern",
      "Der neue Weg soll den Zugang zur Bibliothek verbessern.",
    ],
    [
      "Kurse",
      "mehrere organisierte Angebote zum Lernen",
      "دوره‌های آموزشی",
      "kostenlose Kurse",
      "Die Schule bietet am Abend kostenlose Kurse an.",
    ],
  ],
};
const entries = (language: Language): ContextVocabularyEntry[] =>
  rows[language].map(([word, meaning, meaningFa, collocation, example]) => ({
    language,
    word,
    meaning,
    meaningFa,
    collocation,
    example,
  }));
export function vocabularyEntry(
  word: string,
  language: Language,
): ContextVocabularyEntry | null {
  return (
    entries(language).find(
      (e) =>
        e.word.toLocaleLowerCase(language) ===
        word.trim().toLocaleLowerCase(language),
    ) ?? null
  );
}
export function contextualWords(
  text: string,
  language: Language,
  all = false,
): ContextVocabularyEntry[] {
  const words = new Set(
    tokenizeText(text)
      .filter((t) => t.kind === "word")
      .map((t) => t.normalized.toLocaleLowerCase(language)),
  );
  return entries(language).filter(
    (e) => all || words.has(e.word.toLocaleLowerCase(language)),
  );
}
/** سؤال معنیِ همین ترکیب است؛ بازنویسی آزاد یا سطح زبان را ارزیابی نمی‌کند. */
export function vocabularyQuestion(
  entry: ContextVocabularyEntry,
  sourceId: string,
  destination: string,
  support: "en" | "de" | "fa",
): ReceptiveQuestion {
  const all = entries(entry.language);
  const originalIndex = all.findIndex((e) => e.word === entry.word);
  // گزینه‌های بیست مدخل قدیمی ثابت می‌مانند تا انتخاب‌های ذخیره‌شده جابه‌جا نشوند.
  const bank =
    originalIndex >= 0 && originalIndex < 20 ? all.slice(0, 20) : all;
  const index = bank.findIndex((e) => e.word === entry.word);
  const definitions = [
    entry,
    bank[(index + 5) % bank.length]!,
    bank[(index + 11) % bank.length]!,
  ];
  const correctPosition = Math.max(0, index) % 3;
  const correct = definitions.shift()!;
  definitions.splice(correctPosition, 0, correct);
  return {
    language: entry.language,
    id: `vocabulary:${sourceId}:${entry.word}`,
    revision: `${entry.collocation}\n${entry.example}`,
    title: `${support === "fa" ? "واژگان" : entry.language === "en" ? "Vocabulary" : "Wortschatz"} · ${entry.word}`,
    destination,
    prompt:
      support === "fa"
        ? `در ترکیب «${entry.collocation}»، «${entry.word}» چه معنایی دارد؟`
        : entry.language === "en"
          ? `In “${entry.collocation}”, what does “${entry.word}” mean?`
          : `Was bedeutet „${entry.word}“ in „${entry.collocation}“?`,
    options: definitions.map((e, i) => ({
      id: String(i),
      label: support === "fa" ? e.meaningFa : e.meaning,
    })),
    correctId: String(correctPosition),
  };
}
