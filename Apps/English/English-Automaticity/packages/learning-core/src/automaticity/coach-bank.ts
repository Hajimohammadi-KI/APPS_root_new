import type { Language } from "./contracts";
import { placementTasks } from "./placement-tasks";
export type CoachDomain = "study" | "thesis" | "work" | "life";

export interface CoachTask {
  id: string;
  language: Language;
  skill: string;
  title: string;
  domain: CoachDomain;
  category: "verb" | "inflection" | "other";
  impact: 1 | 2 | 3;
  prompt: string;
  promptFa: string;
  answer: string;
  answerFa: string;
  variants?: string[];
  wrong: string;
  wrongFa: string;
  whyFa: string;
  rule: string;
  hintFa: string;
  chunk: string;
  vocabulary: {
    de: string;
    en: string;
    fa: string;
    forms: string;
    example: string;
  };
  noun?: {
    phrase: string;
    article: string;
    used: string;
    gender: "m" | "f" | "n" | "p";
    grammaticalCase: "Nom" | "Akk" | "Dat" | "Gen";
    ending?: string;
    meaningFa: string;
  };
  errorType: "grammar" | "spelling" | "word" | "style";
}
type Form = Pick<
  CoachTask,
  "prompt" | "answer" | "wrong" | "chunk" | "whyFa" | "variants"
> & {
  example: string;
  errorType?: CoachTask["errorType"];
};

type Context = {
  skill: keyof typeof skills;
  domain: CoachDomain;
  promptFa: string;
  answerFa: string;
  noun?: NonNullable<CoachTask["noun"]>;
  vocabulary: Omit<CoachTask["vocabulary"], "example">;
} & Record<Language, Form>;

function task(context: Context, language: Language): CoachTask {
  const { skill, domain, promptFa, answerFa, vocabulary, noun } = context;
  const { category, impact } = skills[skill];
  const { example, errorType = "grammar", ...fields } = context[language];
  return {
    id: [language, skill, domain].join("-"),
    language,
    skill,
    domain,
    category:
      ["relative", "modal"].includes(skill) ||
      (language === "en" &&
        ["bracket", "case", "separable", "adjective"].includes(skill))
        ? "other"
        : category,
    impact,
    promptFa,
    answerFa,
    wrongFa: "منظور احتمالی · " + answerFa,
    errorType,
    ...skills[skill][language],
    ...fields,
    vocabulary: { ...vocabulary, example },
    ...(language === "de" && noun ? { noun } : {}),
  };
}

// A skill has a different realization in each language. The scenario and
// intended meaning stay paired so the learner can transfer the same function.
const skills = {
  order: {
    category: "verb",
    impact: 3,
    de: {
      title: "Verbposition im Hauptsatz",
      rule: "Wenn eine Zeitangabe das Vorfeld besetzt, steht das finite Verb vor dem Subjekt.",
      hintFa: "چه چیزی جایگاه اول را گرفته است؟",
    },
    en: {
      title: "Statement word order",
      rule: "In an ordinary statement, keep the subject before the verb and the object after it.",
      hintFa: "فاعل جمله کیست و چه کاری انجام می‌دهد؟",
    },
  },
  subordinate: {
    category: "verb",
    impact: 3,
    de: {
      title: "Verbposition im Nebensatz",
      rule: "In diesen Nebensätzen steht das finite Verb am Ende. Beim vorangestellten Nebensatz folgt danach das Hauptsatzverb.",
      hintFa: "فعل صرف‌شدهٔ بخش وابسته کدام است؟",
    },
    en: {
      title: "Word order in dependent clauses",
      rule: "Use subject–verb order in a dependent statement, even when it comes first.",
      hintFa: "آیا بخش وابسته پرسش مستقیم است؟",
    },
  },
  bracket: {
    category: "verb",
    impact: 3,
    de: {
      title: "Satzklammer im Perfekt",
      rule: "Im Perfekt bilden das finite Hilfsverb und das Partizip die Satzklammer. Das Objekt steht hier dazwischen.",
      hintFa: "کدام قسمت فعل زمان گذشته را کامل می‌کند؟",
    },
    en: {
      title: "Present perfect",
      rule: "Put have or has before the past participle, then add the object.",
      hintFa: "فعل کمکی و بخش سوم فعل را پیدا کن.",
    },
  },
  case: {
    category: "inflection",
    impact: 3,
    de: {
      title: "Kasus",
      rule: "Bestimme zuerst die Funktion der Nominalgruppe. Verb oder Präposition können einen bestimmten Kasus verlangen.",
      hintFa: "گروه اسمی فاعل است، مفعول است یا به اسم دیگری وابسته است؟",
    },
    en: {
      title: "Subject and object pronouns",
      rule: "Use a subject pronoun for the subject and an object pronoun after a verb or preposition. For possession before a noun, use a determiner such as its.",
      hintFa: "چه کسی کار را انجام می‌دهد و چه کسی دریافت‌کننده است؟",
    },
  },
  article: {
    category: "inflection",
    impact: 3,
    de: {
      title: "Artikel und Possessivartikel",
      rule: "Die Endung des Artikels richtet sich nach Genus, Zahl und Kasus des folgenden Nomens.",
      hintFa: "آیا اسم مفرد است؟ جنس و نقش آن چیست؟",
    },
    en: {
      title: "Articles and possessive determiners",
      rule: "Choose a or an by the next sound when an indefinite article is needed. A possessive determiner comes before any adjective and the noun, as in my new book.",
      hintFa: "اسم تازه معرفی می‌شود یا به کسی تعلق دارد؟",
    },
  },
  adjective: {
    category: "inflection",
    impact: 2,
    de: {
      title: "Adjektivdeklination",
      rule: "Prüfe Artikel, Kasus und Genus, bevor du die Endung des attributiven Adjektivs wählst.",
      hintFa: "چه اطلاعاتی را حرف تعریف نشان می‌دهد؟",
    },
    en: {
      title: "Adjectives before nouns",
      rule: "A descriptive adjective comes before the noun here and does not take a plural ending.",
      hintFa: "اسم و صفت توصیفی آن کدام‌اند؟",
    },
  },
  declension: {
    category: "inflection",
    impact: 2,
    de: {
      title: "N-Deklination",
      rule: "Bei diesen schwachen Maskulina endet der Akkusativ oder Dativ Singular auf -n oder -en. Auch der Plural hat hier diese Endung.",
      hintFa: "آیا این اسم مذکر جزء اسم‌های ضعیف است؟",
    },
    en: {
      title: "Singular and plural nouns",
      rule: "Use a singular count noun after one and a plural after two.",
      hintFa: "تعداد اشخاص چند نفر است؟",
    },
  },
  preposition: {
    category: "other",
    impact: 3,
    de: {
      title: "Verben mit Präpositionen",
      rule: "Lerne das Verb zusammen mit seiner Präposition und dem verlangten Kasus.",
      hintFa:
        "آیا این فعل برای وصل شدن به موضوع یا شخص به حرف اضافه نیاز دارد؟",
    },
    en: {
      title: "Verb–preposition pairs",
      rule: "Retrieve the verb together with its usual preposition for this meaning.",
      hintFa: "به رابطهٔ فعل و مفعول دقت کن.",
    },
  },
  separable: {
    category: "verb",
    impact: 2,
    de: {
      title: "Trennbare Verben",
      rule: "Im Hauptsatz steht das finite Verb an zweiter Stelle. Der abgetrennte Verbzusatz schließt hier die Satzklammer.",
      hintFa: "کدام قسمت فعل جدا می‌شود؟",
    },
    en: {
      title: "Separable phrasal verbs",
      rule: "With these separable phrasal verbs, put a personal object pronoun between the verb and the particle.",
      hintFa: "ضمیر مفعولی نسبت به دو بخش فعل کجا می‌آید؟",
    },
  },
  modal: {
    category: "verb",
    impact: 3,
    de: {
      title: "Modalverben",
      rule: "Das Modalverb trägt Person und Zeit. Das zweite Verb steht hier im Infinitiv am Satzende.",
      hintFa: "آیا هر دو فعل را صرف کرده‌ای؟",
    },
    en: {
      title: "Modal verbs",
      rule: "A core modal takes the base form of the next verb without to.",
      hintFa: "بعد از فعل مدال، فعل دوم چه شکلی دارد؟",
    },
  },
  connector: {
    category: "verb",
    impact: 3,
    de: {
      title: "Konnektoren und Vorfeld",
      rule: "Die gesamte einleitende Wortgruppe oder der vorangestellte Nebensatz besetzt das Vorfeld. Danach folgt das finite Verb.",
      hintFa: "آیا عبارت آغازین خودش یک جایگاه را گرفته است؟",
    },
    en: {
      title: "Restrictive openings",
      rule: "When only restricts an opening adverbial here, invert the auxiliary and subject in the main clause. Use do if necessary.",
      hintFa: "محدودیت روی قید آغازین است یا فاعل؟",
    },
  },
  relative: {
    category: "verb",
    impact: 2,
    de: {
      title: "Relativsätze",
      rule: "Das Bezugswort bestimmt Genus und Zahl. Die Rolle im Relativsatz bestimmt den Kasus des Relativpronomens. Das finite Verb steht am Ende.",
      hintFa: "ضمیر موصولی در بخش دوم فاعل است یا مفعول؟",
    },
    en: {
      title: "Relative clauses",
      rule: "A relative pronoun can itself be the subject or object. Do not repeat the same subject or object inside the relative clause.",
      hintFa: "در بخش موصولی چند بار به یک نفر یا چیز اشاره کرده‌ای؟",
    },
  },
  indirect: {
    category: "verb",
    impact: 3,
    de: {
      title: "Indirekte Fragen",
      rule: "In einer indirekten Frage steht das finite Verb am Ende. Nutze ein Fragewort oder bei Ja-Nein-Fragen „ob“.",
      hintFa: "کدام قسمت جمله، پرسش را به شکل غیرمستقیم بیان می‌کند؟",
    },
    en: {
      title: "Embedded questions",
      rule: "An embedded question keeps statement order. Leave out do, does or did used only for question inversion.",
      hintFa: "آیا بین فاعل و فعل جای پرسشی گذاشته‌ای؟",
    },
  },
  wording: {
    category: "other",
    impact: 2,
    de: {
      title: "Wortwahl und Ausdruck",
      rule: "Prüfe bei einer Fachformulierung die Schreibweise, die übliche Wortverbindung und die Wirkung auf dein Gegenüber.",
      hintFa: "واژهٔ کلیدی و فعلی را که معمولاً همراهش می‌آید به خاطر بیاور.",
    },
    en: {
      title: "Word choice and phrasing",
      rule: "Check the spelling of technical terms, the verb that goes with a noun and the tone for the audience.",
      hintFa: "چطور همین منظور را کوتاه و متناسب با موقعیت می‌گویی؟",
    },
  },
} as const;

// Exact examples are deliberately bounded. A different free response needs
// review, even if it happens to contain part of the target sentence.
const contexts: Context[] = [
  {
    skill: "order",
    domain: "study",
    promptFa:
      "در کلاس بگو بعد از آن می‌توانیم خطا را پیدا کنیم. با «بعد» شروع کن.",
    answerFa: "بعد می‌توانیم خطا را پیدا کنیم.",
    noun: {
      phrase: "den Fehler",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      meaningFa: "خطا",
    },
    vocabulary: {
      de: "der Fehler",
      en: "error",
      fa: "خطا",
      forms: "die Fehler · errors · einen Fehler finden",
    },
    de: {
      prompt:
        "Der Test ist fertig. Sag mit „Dann“, was wir jetzt finden können. Nenne den Fehler.",
      answer: "Dann können wir den Fehler finden.",
      wrong: "Dann wir können den Fehler finden.",
      whyFa:
        "در آغاز، قید زمان جای اول را گرفته است. پس فعل مدال قبل از فاعل و مصدر در پایان می‌آید.",
      chunk: "Dann können wir …",
      example: "Ich finde einen Fehler.",
      variants: [
        "Dann können wir den Fehler entdecken.",
        "Dann können wir den Fehler erkennen.",
      ],
    },
    en: {
      prompt:
        "A test is complete. Start with “Then” and tell your group about finding the error. Use “we” and “can”.",
      answer: "Then we can find the error.",
      wrong: "Then we the error can find.",
      whyFa:
        "بعد از فاعل، فعل مدال و فعل اصلی را بیاور. مفعول را بعد از فعل اصلی قرار بده.",
      chunk: "Then we can …",
      example: "I find an error.",
      variants: [
        "Then we can locate the error.",
        "Then we can identify the error.",
        "Then we can find the mistake.",
      ],
    },
  },
  {
    skill: "order",
    domain: "thesis",
    promptFa: "به استاد بگو امروز نتایج را مقایسه می‌کنی. از زمان شروع کن.",
    answerFa: "امروز نتایج را مقایسه می‌کنم.",
    noun: {
      phrase: "die Ergebnisse",
      article: "die",
      used: "die",
      gender: "p",
      grammaticalCase: "Akk",
      meaningFa: "نتایج",
    },
    vocabulary: {
      de: "das Ergebnis",
      en: "result",
      fa: "نتیجه",
      forms: "die Ergebnisse · results · Ergebnisse vergleichen",
    },
    de: {
      prompt:
        "Welche Arbeit steht heute an? Beginne mit „Heute“ und nenne den Vergleich der Ergebnisse.",
      answer: "Heute vergleiche ich die Ergebnisse.",
      wrong: "Heute ich vergleiche die Ergebnisse.",
      whyFa:
        "امروز جایگاه اول را گرفته است. فعل مقایسه باید بلافاصله بعد از قید بیاید.",
      chunk: "Heute vergleiche ich …",
      example: "Wir prüfen das Ergebnis.",
      variants: [
        "Heute vergleiche ich die Resultate.",
        "Heute vergleiche ich die Ergebnisse miteinander.",
      ],
    },
    en: {
      prompt:
        "Start with “Today” and tell your supervisor about comparing the results.",
      answer: "Today I am comparing the results.",
      wrong: "Today I the results am comparing.",
      whyFa:
        "پس از قید زمان، اول فاعل و فعل استمراری را می‌آوریم، سپس مفعول را.",
      chunk: "Today I am comparing …",
      example: "We check the result.",
      variants: [
        "Today I'm comparing the results.",
        "Today, I am comparing the results.",
        "Today I compare the results.",
        "Today, I compare the results.",
      ],
    },
  },
  {
    skill: "order",
    domain: "work",
    promptFa: "در جلسه بگو فردا گزارش را می‌فرستی. با «فردا» شروع کن.",
    answerFa: "فردا گزارش را می‌فرستم.",
    noun: {
      phrase: "den Bericht",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      meaningFa: "گزارش",
    },
    vocabulary: {
      de: "der Bericht",
      en: "report",
      fa: "گزارش",
      forms: "die Berichte · reports · einen Bericht schicken",
    },
    de: {
      prompt:
        "Im Team geht es um den Bericht. Sag mit „Morgen“, wann du ihn schickst. Nenne den Bericht.",
      answer: "Morgen schicke ich den Bericht.",
      wrong: "Morgen ich schicke den Bericht.",
      whyFa:
        "فردا پیش از فاعل آمده و جای اول را گرفته است. فعل ارسال باید در جای دوم باشد.",
      chunk: "Morgen schicke ich …",
      example: "Ich lese deinen Bericht.",
      variants: [
        "Morgen sende ich den Bericht.",
        "Morgen werde ich den Bericht schicken.",
      ],
    },
    en: {
      prompt:
        "Start with “Tomorrow” and tell the team when you will send the report.",
      answer: "Tomorrow I will send the report.",
      wrong: "Tomorrow I the report will send.",
      whyFa: "مفعول را بین فاعل و فعل آینده قرار نده.",
      chunk: "Tomorrow I will send …",
      example: "I read your report.",
      variants: [
        "Tomorrow I'll send the report.",
        "Tomorrow, I will send the report.",
        "Tomorrow I am sending the report.",
      ],
    },
  },
  {
    skill: "order",
    domain: "life",
    promptFa: "بگو بعد از آن با اتوبوس به خانه می‌رویم. از «بعد» شروع کن.",
    answerFa: "بعد از آن با اتوبوس به خانه می‌رویم.",
    noun: {
      phrase: "dem Bus",
      article: "der",
      used: "dem",
      gender: "m",
      grammaticalCase: "Dat",
      meaningFa: "اتوبوس",
    },
    vocabulary: {
      de: "der Bus",
      en: "bus",
      fa: "اتوبوس",
      forms: "die Busse · buses · mit dem Bus fahren",
    },
    de: {
      prompt: "Sag mit „Danach“, wie wir mit dem Bus nach Hause kommen.",
      answer: "Danach fahren wir mit dem Bus nach Hause.",
      wrong: "Danach wir fahren mit dem Bus nach Hause.",
      whyFa:
        "قید «پس از آن» جایگاه نخست را گرفته است. فعل حرکت را پیش از فاعل بیاور.",
      chunk: "Danach fahren wir …",
      example: "Der Bus hält hier.",
      variants: [
        "Danach nehmen wir den Bus nach Hause.",
        "Danach fahren wir mit dem Bus heim.",
      ],
    },
    en: {
      prompt:
        "Start with “After that”. Tell a friend about the bus journey home. Use “we” and “will”.",
      answer: "After that we will take the bus home.",
      wrong: "After that we the bus will take home.",
      whyFa: "بعد از قید آغازین، فاعل و فعل آینده را کنار هم نگه دار.",
      chunk: "After that we will …",
      example: "The bus stops here.",
      variants: [
        "After that, we will take the bus home.",
        "After that we'll take the bus home.",
        "After that, we'll take the bus home.",
      ],
    },
  },
  {
    skill: "subordinate",
    domain: "study",
    promptFa: "در درس گراف بگو اگر یالی اشتباه باشد آن را اصلاح می‌کنیم.",
    answerFa: "اگر یک یال اشتباه باشد، آن را اصلاح می‌کنیم.",
    noun: {
      phrase: "eine Kante",
      article: "die",
      used: "eine",
      gender: "f",
      grammaticalCase: "Nom",
      meaningFa: "یک یال",
    },
    vocabulary: {
      de: "die Kante",
      en: "edge",
      fa: "یال",
      forms: "die Kanten · edges · eine Kante entfernen",
    },
    de: {
      prompt:
        "Formuliere als Bedingung mit „wenn“, wann wir eine fehlerhafte Kante korrigieren.",
      answer: "Wenn eine Kante falsch ist, korrigieren wir sie.",
      wrong: "Wenn eine Kante ist falsch, korrigieren wir sie.",
      whyFa:
        "در بخش شرطی فعل ربطی باید پس از صفت بیاید. در بخش اصلی هم فعل پیش از فاعل قرار می‌گیرد.",
      chunk: "Wenn …, korrigieren wir …",
      example: "Eine Kante fehlt.",
      variants: [
        "Wenn eine Kante fehlerhaft ist, korrigieren wir sie.",
        "Wenn eine Kante falsch ist, berichtigen wir sie.",
      ],
    },
    en: {
      prompt:
        "In graph theory, describe correcting an incorrect edge. Use “if” and “we”.",
      answer: "If an edge is wrong, we correct it.",
      wrong: "If is an edge wrong, we correct it.",
      whyFa: "در بخش شرطی ترتیب خبری را نگه دار. فعل ربطی بعد از فاعل است.",
      chunk: "If …, we correct …",
      example: "An edge is missing.",
      variants: [
        "If an edge is incorrect, we correct it.",
        "If an edge is wrong, we fix it.",
      ],
    },
  },
  {
    skill: "subordinate",
    domain: "thesis",
    promptFa: "بگو دقیق کار می‌کنی چون این یک پایان‌نامهٔ کارشناسی است.",
    answerFa: "با دقت کار می‌کنم چون این یک پایان‌نامهٔ کارشناسی است.",
    noun: {
      phrase: "eine Bachelorarbeit",
      article: "die",
      used: "eine",
      gender: "f",
      grammaticalCase: "Nom",
      meaningFa: "یک پایان‌نامهٔ کارشناسی",
    },
    vocabulary: {
      de: "die Bachelorarbeit",
      en: "bachelor’s thesis",
      fa: "پایان‌نامهٔ کارشناسی",
      forms:
        "die Bachelorarbeiten · bachelor’s theses · eine Bachelorarbeit schreiben",
    },
    de: {
      prompt:
        "Begründe in der Schriftsprache mit „weil“ deine sorgfältige Arbeit bei einer Bachelorarbeit.",
      answer: "Ich arbeite sorgfältig, weil das eine Bachelorarbeit ist.",
      wrong: "Ich arbeite sorgfältig, weil das ist eine Bachelorarbeit.",
      whyFa:
        "در نوشتار معیار، بعد از رابطِ علت فعل صرف‌شده را در انتهای بخش وابسته می‌آوریم.",
      chunk: "Ich …, weil …",
      example: "Ich schreibe meine Bachelorarbeit.",
      variants: ["Ich arbeite sorgfältig, weil es eine Bachelorarbeit ist."],
    },
    en: {
      prompt: "Explain why you work carefully. This is a bachelor’s thesis.",
      answer: "I work carefully because this is a bachelor's thesis.",
      wrong: "I work carefully because is this a bachelor's thesis.",
      whyFa: "در جملهٔ علت، فاعل را پیش از فعل ربطی بیاور.",
      chunk: "I … because …",
      example: "I am writing my bachelor’s thesis.",
      variants: ["I work carefully because it is a bachelor's thesis."],
    },
  },
  {
    skill: "subordinate",
    domain: "work",
    promptFa: "با احتیاط بگو فکر می‌کنی موعد تحویل خیلی زود است.",
    answerFa: "فکر می‌کنم موعد تحویل خیلی زود است.",
    noun: {
      phrase: "der Termin",
      article: "der",
      used: "der",
      gender: "m",
      grammaticalCase: "Nom",
      meaningFa: "موعد مقرر",
    },
    vocabulary: {
      de: "der Termin",
      en: "deadline",
      fa: "موعد مقرر",
      forms: "die Termine · deadlines · einen Termin einhalten",
    },
    de: {
      prompt: "Äußere mit „dass“ die Vermutung, der Termin sei zu früh.",
      answer: "Ich denke, dass der Termin zu früh ist.",
      wrong: "Ich denke, dass der Termin ist zu früh.",
      whyFa: "فعل ربطی در جملهٔ وابسته پس از عبارت «خیلی زود» قرار می‌گیرد.",
      chunk: "Ich denke, dass …",
      example: "Wir verschieben den Termin.",
      variants: ["Ich glaube, dass der Termin zu früh ist."],
    },
    en: {
      prompt: "Use “I think that” to question an early deadline.",
      answer: "I think that the deadline is too early.",
      wrong: "I think that is the deadline too early.",
      whyFa: "بعد از رابط، جای فعل و فاعل را مانند پرسش عوض نکن.",
      chunk: "I think that …",
      example: "We are moving the deadline.",
      variants: ["I think that the deadline is too soon."],
    },
  },
  {
    skill: "subordinate",
    domain: "life",
    promptFa: "بگو منتظر می‌مانی تا قطار برسد.",
    answerFa: "صبر می‌کنم تا قطار برسد.",
    noun: {
      phrase: "der Zug",
      article: "der",
      used: "der",
      gender: "m",
      grammaticalCase: "Nom",
      meaningFa: "قطار",
    },
    vocabulary: {
      de: "der Zug",
      en: "train",
      fa: "قطار",
      forms: "die Züge · trains · den Zug nehmen",
    },
    de: {
      prompt: "Verbinde Warten und Ankunft des Zuges mit „bis“.",
      answer: "Ich warte, bis der Zug kommt.",
      wrong: "Ich warte, bis kommt der Zug.",
      whyFa: "در جملهٔ وابستهٔ زمانی، فعل آمدن در پایان قرار می‌گیرد.",
      chunk: "Ich warte, bis …",
      example: "Der Zug ist voll.",
      variants: ["Ich warte, bis der Zug ankommt."],
    },
    en: {
      prompt:
        "The train has not arrived yet. Describe your plan with “wait” and “until”.",
      answer: "I will wait until the train arrives.",
      wrong: "I will wait until arrives the train.",
      whyFa: "در جملهٔ زمانی، اول فاعل و بعد فعل رسیدن می‌آید.",
      chunk: "I will wait until …",
      example: "The train is full.",
      variants: [
        "I'll wait until the train arrives.",
        "I will wait until the train comes.",
      ],
    },
  },
  {
    skill: "bracket",
    domain: "study",
    promptFa: "در امتحان بگو میانگین را محاسبه کرده‌ای.",
    answerFa: "میانگین را محاسبه کرده‌ام.",
    noun: {
      phrase: "den Mittelwert",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      meaningFa: "میانگین",
    },
    vocabulary: {
      de: "der Mittelwert",
      en: "mean",
      fa: "میانگین",
      forms:
        "die Mittelwerte · means · berechnen, berechnete, hat berechnet · calculate, calculated, calculated",
    },
    de: {
      prompt:
        "Prüfung in Statistik. Berichte im Perfekt über deine Berechnung des Mittelwerts.",
      answer: "Ich habe den Mittelwert berechnet.",
      wrong: "Ich den Mittelwert habe berechnet.",
      whyFa:
        "در زمان گذشتهٔ نقلی، فعل کمکی بعد از فاعل و پیش از مفعول قرار می‌گیرد.",
      chunk: "Ich habe … berechnet.",
      example: "Der Mittelwert liegt bei zehn.",
      variants: ["Ich habe den Durchschnitt berechnet."],
    },
    en: {
      prompt:
        "In your statistics exam, report calculating the mean in the present perfect.",
      answer: "I have calculated the mean.",
      wrong: "I have calculate the mean.",
      whyFa: "بعد از فعل کمکی حال کامل، بخش سوم فعل محاسبه را به کار ببر.",
      chunk: "I have calculated …",
      example: "The mean is ten.",
      variants: ["I've calculated the mean.", "I have computed the mean."],
    },
  },
  {
    skill: "bracket",
    domain: "thesis",
    promptFa: "بگو مدل زبانی را آزمایش کرده‌ای.",
    answerFa: "مدل زبانی را آزمایش کرده‌ام.",
    noun: {
      phrase: "das Sprachmodell",
      article: "das",
      used: "das",
      gender: "n",
      grammaticalCase: "Akk",
      meaningFa: "مدل زبانی",
    },
    vocabulary: {
      de: "das Sprachmodell",
      en: "language model",
      fa: "مدل زبانی",
      forms:
        "die Sprachmodelle · language models · testen, testete, hat getestet · test, tested, tested",
    },
    de: {
      prompt:
        "Berichte im Perfekt über deinen Test eines Sprachmodells. Verwende den bestimmten Artikel.",
      answer: "Ich habe das Sprachmodell getestet.",
      wrong: "Ich das Sprachmodell habe getestet.",
      whyFa: "فعل کمکی جای دوم دارد و مدل زبانی بین دو بخش فعل قرار می‌گیرد.",
      chunk: "Ich habe … getestet.",
      example: "Wir testen zwei Sprachmodelle.",
    },
    en: {
      prompt: "Use the present perfect to report testing the language model.",
      answer: "I have tested the language model.",
      wrong: "I have test the language model.",
      whyFa: "بعد از فعل کمکی به بخش سوم فعل آزمایش نیاز داری.",
      chunk: "I have tested …",
      example: "We are testing two language models.",
      variants: ["I've tested the language model."],
    },
  },
  {
    skill: "bracket",
    domain: "work",
    promptFa: "به همکار بگو قرارداد را خوانده‌ای.",
    answerFa: "قرارداد را خوانده‌ام.",
    noun: {
      phrase: "den Vertrag",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      meaningFa: "قرارداد",
    },
    vocabulary: {
      de: "der Vertrag",
      en: "contract",
      fa: "قرارداد",
      forms:
        "die Verträge · contracts · lesen, las, hat gelesen · read, read, read",
    },
    de: {
      prompt:
        "Sag im Perfekt, dass du mit der Lektüre des Vertrags fertig bist.",
      answer: "Ich habe den Vertrag gelesen.",
      wrong: "Ich den Vertrag habe gelesen.",
      whyFa: "فعل کمکی جای دوم را می‌گیرد و قسمت «خوانده» در پایان می‌آید.",
      chunk: "Ich habe … gelesen.",
      example: "Bitte lies den Vertrag.",
      variants: ["Ich habe den Vertrag durchgelesen."],
    },
    en: {
      prompt:
        "Confirm in the present perfect that you finished reading the contract.",
      answer: "I have read the contract.",
      wrong: "I have reading the contract.",
      whyFa:
        "فعل کمکی حال کامل را با بخش سوم فعل خواندن بیاور. املای شکل پایه و بخش سوم این فعل یکسان است.",
      chunk: "I have read …",
      example: "Please read the contract.",
      variants: [
        "I've read the contract.",
        "I have finished reading the contract.",
      ],
    },
  },
  {
    skill: "bracket",
    domain: "life",
    promptFa: "بگو کلید را پیدا کرده‌ای.",
    answerFa: "کلید را پیدا کرده‌ام.",
    noun: {
      phrase: "den Schlüssel",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      meaningFa: "کلید",
    },
    vocabulary: {
      de: "der Schlüssel",
      en: "key",
      fa: "کلید",
      forms:
        "die Schlüssel · keys · finden, fand, hat gefunden · find, found, found",
    },
    de: {
      prompt: "Melde deinen Fund im Perfekt. Nenne den Schlüssel.",
      answer: "Ich habe den Schlüssel gefunden.",
      wrong: "Ich den Schlüssel habe gefunden.",
      whyFa:
        "فعل کمکی صرف‌شده را پس از فاعل قرار بده. بخش «پیدا کرده» جمله را می‌بندد.",
      chunk: "Ich habe … gefunden.",
      example: "Der Schlüssel liegt hier.",
    },
    en: {
      prompt: "Report finding the key. Use the present perfect.",
      answer: "I have found the key.",
      wrong: "I have find the key.",
      whyFa: "در حال کامل شکل گذشتهٔ نامنظم فعل پیدا کردن لازم است.",
      chunk: "I have found …",
      example: "The key is here.",
      variants: ["I've found the key."],
    },
  },
  {
    skill: "case",
    domain: "study",
    promptFa: "دانشجو به تو کمک می‌کند. این را در یک جمله بگو.",
    answerFa: "دانشجو به من کمک می‌کند.",
    noun: {
      phrase: "Der Student",
      article: "der",
      used: "Der",
      gender: "m",
      grammaticalCase: "Nom",
      meaningFa: "دانشجو",
    },
    vocabulary: {
      de: "der Student",
      en: "student",
      fa: "دانشجو",
      forms: "die Studenten · students · jemandem helfen · help someone",
    },
    de: {
      prompt: "Der Student bietet Hilfe an. Sag, wem er hilft.",
      answer: "Der Student hilft mir.",
      wrong: "Den Studenten hilft mir.",
      whyFa: "دانشجو فاعل است و نومیناتیو می‌خواهد. گیرندهٔ کمک در داتیو است.",
      chunk: "… hilft mir.",
      example: "Wir helfen dem Studenten.",
    },
    en: {
      prompt:
        "A student gives you help. Describe the ongoing action using a pronoun for yourself.",
      answer: "The student is helping me.",
      wrong: "The student is helping I.",
      whyFa: "انجام‌دهندهٔ کار دانشجو است. برای گیرندهٔ کمک ضمیر مفعولی بیاور.",
      chunk: "… is helping me.",
      example: "We help the student.",
      variants: ["The student helps me."],
    },
  },
  {
    skill: "case",
    domain: "thesis",
    promptFa:
      "بگو استاد راهنما را می‌بینی. در انگلیسی برای استاد از ضمیر مذکر استفاده کن.",
    answerFa: "استاد راهنما را می‌بینم.",
    noun: {
      phrase: "den Betreuer",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      meaningFa: "استاد راهنما",
    },
    vocabulary: {
      de: "der Betreuer",
      en: "supervisor",
      fa: "استاد راهنما",
      forms:
        "die Betreuer · supervisors · sehen, sah, hat gesehen · see, saw, seen",
    },
    de: {
      prompt:
        "Du triffst deine Betreuungsperson. Nenne den Betreuer mit Artikel und verwende „sehen“.",
      answer: "Ich sehe den Betreuer.",
      wrong: "Ich sehe dem Betreuer.",
      whyFa:
        "استاد راهنما مفعول مستقیم فعل دیدن است. اسم مذکر مفرد در اینجا آکوزاتیو می‌گیرد.",
      chunk: "Ich sehe …",
      example: "Mein Betreuer ist hier.",
    },
    en: {
      prompt:
        "You can see your supervisor. Say it with “see” and a pronoun for him.",
      answer: "I see him.",
      wrong: "I see he.",
      whyFa: "بعد از فعل دیدن، ضمیر مفعولی مذکر لازم است.",
      chunk: "I see …",
      example: "My supervisor is here.",
    },
  },
  {
    skill: "case",
    domain: "work",
    promptFa:
      "بگو از همکارت تشکر می‌کنی. در انگلیسی برای او از ضمیر مؤنث استفاده کن.",
    answerFa: "از همکارم تشکر می‌کنم.",
    noun: {
      phrase: "der Kollegin",
      article: "die",
      used: "der",
      gender: "f",
      grammaticalCase: "Dat",
      meaningFa: "همکار زن",
    },
    vocabulary: {
      de: "die Kollegin",
      en: "colleague",
      fa: "همکار زن",
      forms: "die Kolleginnen · colleagues · jemandem danken · thank someone",
    },
    de: {
      prompt: "Sag mit „danken“, wem du dankst. Nenne die Kollegin.",
      answer: "Ich danke der Kollegin.",
      wrong: "Ich danke die Kollegin.",
      whyFa:
        "فعل تشکر کردن شخص را در داتیو می‌گیرد. حرف تعریف مؤنث مفرد در داتیو عوض می‌شود.",
      chunk: "Ich danke …",
      example: "Sie dankt mir.",
    },
    en: {
      prompt:
        "In a story, describe thanking your colleague. Use a pronoun for her.",
      answer: "I thank her.",
      wrong: "I thank she.",
      whyFa: "پس از فعل تشکر، ضمیر مفعولی مؤنث به کار می‌رود.",
      chunk: "I thank …",
      example: "She thanks me.",
    },
  },
  {
    skill: "case",
    domain: "life",
    promptFa:
      "بگو نام رستوران را می‌دانی. در انگلیسی نام رستوران را با ضمیر ملکی بیان کن.",
    answerFa: "نام رستوران را می‌دانم.",
    noun: {
      phrase: "des Restaurants",
      article: "das",
      used: "des",
      gender: "n",
      grammaticalCase: "Gen",
      ending: "s",
      meaningFa: "رستوران",
    },
    vocabulary: {
      de: "das Restaurant",
      en: "restaurant",
      fa: "رستوران",
      forms: "die Restaurants · restaurants · der Name des Restaurants",
    },
    de: {
      prompt:
        "Verbinde „Name“ und „Restaurant“ im Genitiv. Sag, dass du den Namen kennst.",
      answer: "Ich kenne den Namen des Restaurants.",
      wrong: "Ich kenne den Namen des Restaurant.",
      whyFa:
        "رستوران وابستهٔ ملکیِ «نام» است. در گنیتیو مفرد، این اسم خنثی هم پسوند می‌خواهد.",
      chunk: "der Name des …",
      example: "Das Restaurant hat einen neuen Namen.",
    },
    en: {
      prompt:
        "You know the restaurant’s name. Replace “the restaurant’s” with a possessive determiner.",
      answer: "I know its name.",
      wrong: "I know it name.",
      whyFa:
        "پیش از اسم برای بیان مالکیت رستوران به تعیین‌کنندهٔ ملکی نیاز داری.",
      chunk: "its name",
      example: "The restaurant has a new name.",
    },
  },
  {
    skill: "article",
    domain: "study",
    promptFa: "بگو برای درس یک اطلس لازم داری.",
    answerFa: "برای درس یک اطلس لازم دارم.",
    noun: {
      phrase: "einen Atlas",
      article: "der",
      used: "einen",
      gender: "m",
      grammaticalCase: "Akk",
      meaningFa: "یک اطلس",
    },
    vocabulary: {
      de: "der Atlas",
      en: "atlas",
      fa: "اطلس",
      forms: "die Atlanten · atlases · einen Atlas benutzen",
    },
    de: {
      prompt:
        "Für den Kurs fehlt dir ein Atlas. Formuliere den Bedarf mit „brauchen“.",
      answer: "Ich brauche einen Atlas für den Kurs.",
      wrong: "Ich brauche ein Atlas für den Kurs.",
      whyFa:
        "اطلس مذکر و مفعول مستقیم است. حرف تعریف نامعین مذکر در آکوزاتیو پایان می‌گیرد.",
      chunk: "Ich brauche einen …",
      example: "Der Atlas liegt hier.",
      variants: ["Für den Kurs brauche ich einen Atlas."],
    },
    en: {
      prompt:
        "You are missing an atlas for class. Describe your need with an indefinite article.",
      answer: "I need an atlas for class.",
      wrong: "I need a atlas for class.",
      whyFa:
        "اطلس با صدای واکه شروع می‌شود. صورت حرف تعریف نامعین را با توجه به صدا انتخاب کن.",
      chunk: "I need an …",
      example: "The atlas is here.",
      variants: ["I need an atlas for my class."],
    },
  },
  {
    skill: "article",
    domain: "thesis",
    promptFa: "در ارائه بگو پرسش پژوهشی خودت را توضیح می‌دهی.",
    answerFa: "پرسش پژوهشی خودم را توضیح می‌دهم.",
    noun: {
      phrase: "meine Forschungsfrage",
      article: "die",
      used: "meine",
      gender: "f",
      grammaticalCase: "Akk",
      meaningFa: "پرسش پژوهشی من",
    },
    vocabulary: {
      de: "die Forschungsfrage",
      en: "research question",
      fa: "پرسش پژوهشی",
      forms:
        "die Forschungsfragen · research questions · eine Forschungsfrage formulieren",
    },
    de: {
      prompt: "Was erklärst du im Vortrag? Nenne die eigene Forschungsfrage.",
      answer: "Ich erkläre meine Forschungsfrage.",
      wrong: "Ich erkläre mein Forschungsfrage.",
      whyFa:
        "پرسش پژوهشی مؤنث مفرد است. در آکوزاتیو، صفت ملکیِ «من» پایان مؤنث می‌گیرد.",
      chunk: "meine Forschungsfrage",
      example: "Wir präzisieren die Forschungsfrage.",
    },
    en: {
      prompt:
        "Describe what you are explaining to the audience. Mention your own research question.",
      answer: "I am explaining my research question.",
      wrong: "I am explaining mine research question.",
      whyFa:
        "پیش از اسم، صفت ملکی به کار می‌رود. شکل مستقل ضمیر ملکی نمی‌تواند اینجا تعیین‌کننده باشد.",
      chunk: "my research question",
      example: "We refine the research question.",
      variants: ["I'm explaining my research question."],
    },
  },
  {
    skill: "article",
    domain: "work",
    promptFa: "بگو به مدیر خودت ایمیل می‌نویسی.",
    answerFa: "برای مدیرم یک ایمیل می‌نویسم.",
    noun: {
      phrase: "meinem Chef",
      article: "der",
      used: "meinem",
      gender: "m",
      grammaticalCase: "Dat",
      meaningFa: "مدیر من",
    },
    vocabulary: {
      de: "der Chef",
      en: "manager",
      fa: "مدیر",
      forms: "die Chefs · managers · jemandem schreiben · write to someone",
    },
    de: {
      prompt: "An wen schreibst du? Nenne deinen Chef und eine E-Mail.",
      answer: "Ich schreibe meinem Chef eine E-Mail.",
      wrong: "Ich schreibe meinen Chef eine E-Mail.",
      whyFa:
        "مدیر گیرندهٔ پیام و در داتیو است. صفت ملکی برای مذکر مفرد در این حالت تغییر می‌کند.",
      chunk: "meinem Chef schreiben",
      example: "Ich frage meinen Chef.",
      variants: ["Ich schreibe eine E-Mail an meinen Chef."],
    },
    en: {
      prompt:
        "You’re drafting an email for your manager. Say what you’re doing.",
      answer: "I am writing an email to my manager.",
      wrong: "I am writing an email to mine manager.",
      whyFa: "قبل از اسم مدیر به صفت ملکی نیاز داریم، نه ضمیر ملکی مستقل.",
      chunk: "write to my manager",
      example: "I ask my manager.",
      variants: [
        "I'm writing an email to my manager.",
        "I am writing my manager an email.",
      ],
    },
  },
  {
    skill: "article",
    domain: "life",
    promptFa: "بگو یک چتر می‌خری.",
    answerFa: "یک چتر می‌خرم.",
    noun: {
      phrase: "einen Regenschirm",
      article: "der",
      used: "einen",
      gender: "m",
      grammaticalCase: "Akk",
      meaningFa: "یک چتر",
    },
    vocabulary: {
      de: "der Regenschirm",
      en: "umbrella",
      fa: "چتر",
      forms: "die Regenschirme · umbrellas · einen Regenschirm mitnehmen",
    },
    de: {
      prompt:
        "Für den Regen fehlt dir ein Schirm. Sag mit „kaufen“ und „Regenschirm“, was du tust.",
      answer: "Ich kaufe einen Regenschirm.",
      wrong: "Ich kaufe eine Regenschirm.",
      whyFa:
        "چتر در آلمانی مذکر و مفعول مستقیم است. حالت حرف تعریف نامعین آکوزاتیو است.",
      chunk: "einen … kaufen",
      example: "Der Regenschirm ist blau.",
    },
    en: {
      prompt:
        "It’s raining. Describe your purchase using “buy” and “umbrella”.",
      answer: "I am buying an umbrella.",
      wrong: "I am buying a umbrella.",
      whyFa:
        "واژهٔ چتر با واکه آغاز می‌شود. شکل حرف تعریف را با صدای آغازین هماهنگ کن.",
      chunk: "buy an …",
      example: "The umbrella is blue.",
      variants: ["I'm buying an umbrella."],
    },
  },
  {
    skill: "adjective",
    domain: "study",
    promptFa: "در کلاس بگو مفاهیم دشوار را تمرین می‌کنی.",
    answerFa: "مفاهیم دشوار را تمرین می‌کنم.",
    noun: {
      phrase: "schwierige Begriffe",
      article: "die",
      used: "—",
      gender: "p",
      grammaticalCase: "Akk",
      ending: "e",
      meaningFa: "مفاهیم دشوار",
    },
    vocabulary: {
      de: "der Begriff",
      en: "concept",
      fa: "مفهوم",
      forms: "die Begriffe · concepts · einen Begriff erklären",
    },
    de: {
      prompt:
        "Die Begriffe sind schwierig. Sag mit „üben“, woran du arbeitest.",
      answer: "Ich übe schwierige Begriffe.",
      wrong: "Ich übe schwierigen Begriffe.",
      whyFa:
        "مفاهیم جمع و بدون حرف تعریف است. صفت در آکوزاتیو جمع بدون حرف تعریف، پایان قوی می‌گیرد.",
      chunk: "schwierige Begriffe üben",
      example: "Wir erklären den Begriff.",
    },
    en: {
      prompt:
        "The concepts are difficult. Say what you practise and describe the concepts.",
      answer: "I practise difficult concepts.",
      wrong: "I practise difficults concepts.",
      whyFa: "در انگلیسی صفت توصیفی قبل از اسم جمع تغییر نمی‌کند.",
      chunk: "practise difficult concepts",
      example: "We explain the concept.",
      variants: ["I practice difficult concepts."],
    },
  },
  {
    skill: "adjective",
    domain: "thesis",
    promptFa: "بگو یک روش تازه را امتحان می‌کنی.",
    answerFa: "یک روش تازه را امتحان می‌کنم.",
    noun: {
      phrase: "eine neue Methode",
      article: "die",
      used: "eine",
      gender: "f",
      grammaticalCase: "Akk",
      ending: "e",
      meaningFa: "یک روش تازه",
    },
    vocabulary: {
      de: "die Methode",
      en: "method",
      fa: "روش",
      forms: "die Methoden · methods · eine Methode anwenden",
    },
    de: {
      prompt: "Die Methode ist neu. Berichte, was du testest.",
      answer: "Ich teste eine neue Methode.",
      wrong: "Ich teste eine neuen Methode.",
      whyFa:
        "روش مؤنث و مفعول مستقیم است. پس از حرف تعریف نامعین مؤنث، پایان صفت در اینجا کوتاه است.",
      chunk: "eine neue Methode testen",
      example: "Die Methode ist neu.",
      variants: ["Ich erprobe eine neue Methode."],
    },
    en: {
      prompt: "The method is new. Describe what you are testing.",
      answer: "I am testing a new method.",
      wrong: "I am testing a method new.",
      whyFa:
        "برای توصیف اسم در این گروه اسمی ساده، صفت را پیش از اسم قرار بده.",
      chunk: "test a new method",
      example: "The method is new.",
      variants: ["I'm testing a new method."],
    },
  },
  {
    skill: "adjective",
    domain: "work",
    promptFa: "بگو با آن تیم بین‌المللی کار می‌کنی.",
    answerFa: "با آن تیم بین‌المللی کار می‌کنم.",
    noun: {
      phrase: "dem internationalen Team",
      article: "das",
      used: "dem",
      gender: "n",
      grammaticalCase: "Dat",
      ending: "en",
      meaningFa: "آن تیم بین‌المللی",
    },
    vocabulary: {
      de: "das Team",
      en: "team",
      fa: "گروه کاری",
      forms: "die Teams · teams · im Team arbeiten",
    },
    de: {
      prompt: "Das Team ist international. Mit wem arbeitest du?",
      answer: "Ich arbeite mit dem internationalen Team.",
      wrong: "Ich arbeite mit dem internationale Team.",
      whyFa:
        "گروه اسمی پس از حرف اضافهٔ «با» داتیو است. بعد از حرف تعریف معین در داتیو، صفت پایان ضعیف می‌گیرد.",
      chunk: "mit dem … Team arbeiten",
      example: "Unser Team ist klein.",
    },
    en: {
      prompt: "The team is international. Describe who you work with.",
      answer: "I work with the international team.",
      wrong: "I work with the team international.",
      whyFa: "صفت «بین‌المللی» پیش از اسم گروه کاری قرار می‌گیرد.",
      chunk: "work with the … team",
      example: "Our team is small.",
      variants: ["I am working with the international team."],
    },
  },
  {
    skill: "adjective",
    domain: "life",
    promptFa: "بگو به دنبال یک کیف کوچک می‌گردی.",
    answerFa: "دنبال کیف کوچکی می‌گردم.",
    noun: {
      phrase: "eine kleine Tasche",
      article: "die",
      used: "eine",
      gender: "f",
      grammaticalCase: "Akk",
      ending: "e",
      meaningFa: "یک کیف کوچک",
    },
    vocabulary: {
      de: "die Tasche",
      en: "bag",
      fa: "کیف",
      forms: "die Taschen · bags · eine Tasche tragen",
    },
    de: {
      prompt: "Du möchtest eine Tasche. Sie soll klein sein. Was suchst du?",
      answer: "Ich suche eine kleine Tasche.",
      wrong: "Ich suche eine kleines Tasche.",
      whyFa: "کیف مؤنث و در آکوزاتیو است. پایان صفت را با صورت مؤنث هماهنگ کن.",
      chunk: "eine kleine … suchen",
      example: "Meine Tasche ist klein.",
      variants: ["Ich suche nach einer kleinen Tasche."],
    },
    en: {
      prompt:
        "The bag you want is small. Tell a shop assistant what you are looking for.",
      answer: "I am looking for a small bag.",
      wrong: "I am looking for a bag small.",
      whyFa: "در این گروه اسمی، صفت اندازه بین حرف تعریف و اسم می‌آید.",
      chunk: "look for a small …",
      example: "My bag is small.",
      variants: ["I'm looking for a small bag."],
    },
  },
  {
    skill: "declension",
    domain: "study",
    promptFa: "بگو از دانشجو سؤال می‌کنی.",
    answerFa: "از یک دانشجو سؤال می‌کنم.",
    noun: {
      phrase: "den Studenten",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      ending: "en",
      meaningFa: "دانشجو",
    },
    vocabulary: {
      de: "der Student",
      en: "student",
      fa: "دانشجو",
      forms: "die Studenten · students · jemanden etwas fragen",
    },
    de: {
      prompt:
        "Du hast eine Frage für einen Studenten. Nutze „fragen“ und den bestimmten Artikel.",
      answer: "Ich frage den Studenten.",
      wrong: "Ich frage den Student.",
      whyFa:
        "دانشجو یک اسم مذکر ضعیف و در این جمله مفعول مستقیم است. پسوند آکوزاتیوِ اسم را فراموش نکن.",
      chunk: "den Studenten fragen",
      example: "Der Student fragt nach.",
    },
    en: {
      prompt:
        "The two students are waiting. Describe asking one of them a question using “one” and “student”.",
      answer: "I ask one student a question.",
      wrong: "I ask one students a question.",
      whyFa: "پس از عدد یک، اسم شمارش‌پذیر را مفرد بیاور.",
      chunk: "ask one student",
      example: "The student asks for clarification.",
    },
  },
  {
    skill: "declension",
    domain: "thesis",
    promptFa: "بگو با دو متخصص مصاحبه می‌کنی.",
    answerFa: "با دو متخصص مصاحبه می‌کنم.",
    noun: {
      phrase: "zwei Experten",
      article: "die",
      used: "—",
      gender: "p",
      grammaticalCase: "Akk",
      ending: "n",
      meaningFa: "دو متخصص",
    },
    vocabulary: {
      de: "der Experte",
      en: "expert",
      fa: "متخصص",
      forms: "die Experten · experts · einen Experten befragen",
    },
    de: {
      prompt:
        "Wen interviewst du für die Studie? Verwende „Experte“ und die Zahl zwei.",
      answer: "Ich interviewe zwei Experten.",
      wrong: "Ich interviewe zwei Experte.",
      whyFa:
        "متخصص از اسم‌های مذکر ضعیف است. شکل جمع این اسم هم به پسوند نیاز دارد.",
      chunk: "Experten interviewen",
      example: "Der Experte hat Zeit.",
    },
    en: {
      prompt:
        "For your study you interview a pair of experts. Express the number explicitly.",
      answer: "I am interviewing two experts.",
      wrong: "I am interviewing two expert.",
      whyFa: "عدد دو به اسم جمع نیاز دارد.",
      chunk: "interview experts",
      example: "The expert has time.",
      variants: ["I interview two experts.", "I'm interviewing two experts."],
    },
  },
  {
    skill: "declension",
    domain: "work",
    promptFa: "بگو به یک مشتری کمک می‌کنی.",
    answerFa: "به یک مشتری کمک می‌کنم.",
    noun: {
      phrase: "dem Kunden",
      article: "der",
      used: "dem",
      gender: "m",
      grammaticalCase: "Dat",
      ending: "n",
      meaningFa: "مشتری",
    },
    vocabulary: {
      de: "der Kunde",
      en: "customer",
      fa: "مشتری",
      forms: "die Kunden · customers · einem Kunden helfen",
    },
    de: {
      prompt:
        "Wem hilfst du? Verwende „Kunde“ mit bestimmtem Artikel im Singular.",
      answer: "Ich helfe dem Kunden.",
      wrong: "Ich helfe dem Kunde.",
      whyFa:
        "فعل کمک کردن داتیو می‌خواهد. مشتری اسم مذکر ضعیف است و در داتیو پسوند می‌گیرد.",
      chunk: "dem Kunden helfen",
      example: "Der Kunde ruft an.",
    },
    en: {
      prompt:
        "A single customer needs assistance. Use “one” and “help” to describe what you’re doing.",
      answer: "I am helping one customer.",
      wrong: "I am helping one customers.",
      whyFa: "پس از عدد یک شکل مفرد اسم مشتری را به کار ببر.",
      chunk: "help one customer",
      example: "The customer is calling.",
      variants: ["I'm helping one customer.", "I help one customer."],
    },
  },
  {
    skill: "declension",
    domain: "life",
    promptFa: "بگو با یک همسایه حرف می‌زنی.",
    answerFa: "با یک همسایه صحبت می‌کنم.",
    noun: {
      phrase: "dem Nachbarn",
      article: "der",
      used: "dem",
      gender: "m",
      grammaticalCase: "Dat",
      ending: "n",
      meaningFa: "آن همسایه",
    },
    vocabulary: {
      de: "der Nachbar",
      en: "neighbour",
      fa: "همسایه",
      forms: "die Nachbarn · neighbours · mit jemandem sprechen",
    },
    de: {
      prompt:
        "Mit wem sprichst du? Verwende „Nachbar“ im Singular mit bestimmtem Artikel.",
      answer: "Ich spreche mit dem Nachbarn.",
      wrong: "Ich spreche mit dem Nachbars.",
      whyFa:
        "حرف اضافهٔ «با» داتیو می‌خواهد. پسوند ملکی برای این نقش مناسب نیست.",
      chunk: "mit dem Nachbarn sprechen",
      example: "Der Nachbar ist da.",
    },
    en: {
      prompt:
        "Only one neighbour is in the conversation with you. Describe it with “speak” and “one”.",
      answer: "I am speaking with one neighbour.",
      wrong: "I am speaking with one neighbours.",
      whyFa: "همسایه فقط یک نفر است. پس از عدد یک اسم جمع نمی‌آید.",
      chunk: "speak with one neighbour",
      example: "The neighbour is here.",
      variants: [
        "I am speaking with one neighbor.",
        "I am speaking to one neighbour.",
      ],
    },
  },
  {
    skill: "preposition",
    domain: "study",
    promptFa: "در کلاس بگو منتظر نتیجه هستی.",
    answerFa: "منتظر نتیجه هستم.",
    noun: {
      phrase: "das Ergebnis",
      article: "das",
      used: "das",
      gender: "n",
      grammaticalCase: "Akk",
      meaningFa: "نتیجه",
    },
    vocabulary: {
      de: "auf etwas warten",
      en: "wait for something",
      fa: "منتظر چیزی بودن",
      forms:
        "warten, wartete, hat gewartet · auf + Akk. · wait, waited, waited",
    },
    de: {
      prompt:
        "Das Prüfungsergebnis steht noch aus. Verwende „warten“ und „Ergebnis“.",
      answer: "Ich warte auf das Ergebnis.",
      wrong: "Ich warte auf dem Ergebnis.",
      whyFa:
        "وقتی منتظر چیزی هستی، حرف اضافهٔ این فعل به همراه آکوزاتیو می‌آید.",
      chunk: "auf etwas warten",
      example: "Wir warten auf den Bus.",
    },
    en: {
      prompt:
        "The result has not arrived yet. Tell your classmate what you are waiting for.",
      answer: "I am waiting for the result.",
      wrong: "I am waiting the result.",
      whyFa: "برای وصل کردن منتظر بودن به نتیجه، حرف اضافهٔ مناسب لازم است.",
      chunk: "wait for something",
      example: "We are waiting for the bus.",
      variants: ["I'm waiting for the result."],
    },
  },
  {
    skill: "preposition",
    domain: "thesis",
    promptFa: "بگو باید دربارهٔ روش پژوهش فکر کنی.",
    answerFa: "باید دربارهٔ روش فکر کنم.",
    noun: {
      phrase: "die Methode",
      article: "die",
      used: "die",
      gender: "f",
      grammaticalCase: "Akk",
      meaningFa: "روش",
    },
    vocabulary: {
      de: "über etwas nachdenken",
      en: "think about something",
      fa: "دربارهٔ چیزی فکر کردن",
      forms:
        "denkt nach, dachte nach, hat nachgedacht · über + Akk. · think, thought, thought",
    },
    de: {
      prompt:
        "Formuliere mit „müssen“, dass die Methode weitere Überlegung braucht.",
      answer: "Ich muss über die Methode nachdenken.",
      wrong: "Ich muss über der Methode nachdenken.",
      whyFa:
        "فعل «تأمل کردن دربارهٔ چیزی» متمم خود را با حرف اضافه و آکوزاتیو می‌گیرد.",
      chunk: "über etwas nachdenken",
      example: "Ich muss darüber nachdenken.",
    },
    en: {
      prompt:
        "The method needs more thought. Use “must” and “think” to state your next step.",
      answer: "I must think about the method.",
      wrong: "I must think the method about.",
      whyFa: "حرف اضافهٔ «دربارهٔ» باید قبل از موضوع فکر قرار بگیرد.",
      chunk: "think about something",
      example: "I need to think about it.",
      variants: [
        "I must think carefully about the method.",
        "I must think about the approach.",
      ],
    },
  },
  {
    skill: "preposition",
    domain: "work",
    promptFa: "در مصاحبه بگو برای آن موقعیت شغلی درخواست می‌دهی.",
    answerFa: "برای آن موقعیت شغلی درخواست می‌دهم.",
    noun: {
      phrase: "die Stelle",
      article: "die",
      used: "die",
      gender: "f",
      grammaticalCase: "Akk",
      meaningFa: "موقعیت شغلی",
    },
    vocabulary: {
      de: "sich bewerben",
      en: "apply",
      fa: "درخواست دادن",
      forms:
        "bewirbt sich, bewarb sich, hat sich beworben · um + Akk. · apply, applied, applied",
    },
    de: {
      prompt:
        "Im Vorstellungsgespräch geht es um die Stelle. Nutze „sich bewerben“.",
      answer: "Ich bewerbe mich um die Stelle.",
      wrong: "Ich bewerbe mich um der Stelle.",
      whyFa: "حرف اضافهٔ «برای» در این الگوی درخواست شغل آکوزاتیو می‌گیرد.",
      chunk: "sich um etwas bewerben",
      example: "Sie bewirbt sich um ein Praktikum.",
    },
    en: {
      prompt:
        "Use “apply” to explain why you are at the interview. Mention the position.",
      answer: "I am applying for the position.",
      wrong: "I am applying the position for.",
      whyFa: "جای حرف اضافه قبل از موقعیت شغلی است.",
      chunk: "apply for something",
      example: "She is applying for an internship.",
      variants: [
        "I'm applying for the position.",
        "I am applying for the job.",
      ],
    },
  },
  {
    skill: "preposition",
    domain: "life",
    promptFa: "بگو به کلیدها فکر می‌کنی.",
    answerFa: "به کلیدها فکر می‌کنم.",
    noun: {
      phrase: "die Schlüssel",
      article: "die",
      used: "die",
      gender: "p",
      grammaticalCase: "Akk",
      meaningFa: "کلیدها",
    },
    vocabulary: {
      de: "an etwas denken",
      en: "think about something",
      fa: "به چیزی فکر کردن",
      forms:
        "denken, dachte, hat gedacht · an + Akk. · think, thought, thought",
    },
    de: {
      prompt: "Du hast gerade die Schlüssel im Kopf. Nutze „denken“.",
      answer: "Ich denke an die Schlüssel.",
      wrong: "Ich denke an den Schlüsseln.",
      whyFa:
        "در این معنای فکر کردن، اسم پس از حرف اضافه آکوزاتیو است. برای جمع از صورت آکوزاتیو استفاده کن.",
      chunk: "an etwas denken",
      example: "Ich denke an den Termin.",
    },
    en: {
      prompt: "The keys are on your mind. Express this using “think”.",
      answer: "I am thinking about the keys.",
      wrong: "I am thinking the keys about.",
      whyFa: "حرف اضافه قبل از موضوع فکر می‌آید، نه در انتهای این جملهٔ خبری.",
      chunk: "think about something",
      example: "I am thinking about the appointment.",
      variants: ["I'm thinking about the keys."],
    },
  },
  {
    skill: "separable",
    domain: "study",
    promptFa:
      "در کلاس بگو اصطلاح را یادداشت می‌کنی. در انگلیسی از ضمیر استفاده کن.",
    answerFa: "اصطلاح را یادداشت می‌کنم.",
    noun: {
      phrase: "den Begriff",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      meaningFa: "اصطلاح",
    },
    vocabulary: {
      de: "aufschreiben",
      en: "write down",
      fa: "یادداشت کردن",
      forms:
        "schreibt auf, schrieb auf, hat aufgeschrieben · write, wrote, written",
    },
    de: {
      prompt: "Sag mit „aufschreiben“, was du mit dem Begriff machst.",
      answer: "Ich schreibe den Begriff auf.",
      wrong: "Ich aufschreibe den Begriff.",
      whyFa:
        "در جملهٔ خبری، پیشوند فعل یادداشت کردن جدا می‌شود و به انتها می‌رود.",
      chunk: "etwas aufschreiben",
      example: "Wir schreiben die Fragen auf.",
    },
    en: {
      prompt:
        "A term is new to you. Use “write down” with “it” to say what you do.",
      answer: "I write it down.",
      wrong: "I write down it.",
      whyFa: "ضمیر مفعولی کوتاه بین دو بخش فعل یادداشت کردن قرار می‌گیرد.",
      chunk: "write it down",
      example: "We write the questions down.",
      variants: ["I'll write it down.", "I'm writing it down."],
    },
  },
  {
    skill: "separable",
    domain: "thesis",
    promptFa: "بگو فایل را چاپ می‌کنی. در انگلیسی به جای فایل ضمیر بیاور.",
    answerFa: "فایل را چاپ می‌کنم.",
    noun: {
      phrase: "die Datei",
      article: "die",
      used: "die",
      gender: "f",
      grammaticalCase: "Akk",
      meaningFa: "فایل",
    },
    vocabulary: {
      de: "ausdrucken",
      en: "print out",
      fa: "چاپ کردن",
      forms:
        "druckt aus, druckte aus, hat ausgedruckt · print, printed, printed",
    },
    de: {
      prompt: "Was machst du mit der Datei? Nutze „ausdrucken“.",
      answer: "Ich drucke die Datei aus.",
      wrong: "Ich ausdrucke die Datei.",
      whyFa:
        "در زمان حال، پیشوند چاپ کردن از فعل جدا می‌شود و پایان جمله را می‌بندد.",
      chunk: "etwas ausdrucken",
      example: "Sie druckt die Tabelle aus.",
    },
    en: {
      prompt: "You need a paper copy of the file. Use “print out” with “it”.",
      answer: "I print it out.",
      wrong: "I print out it.",
      whyFa: "برای چاپ کردن، ضمیر فایل را بین فعل و جزء قیدی آن بگذار.",
      chunk: "print it out",
      example: "She prints the table out.",
      variants: ["I'll print it out.", "I'm printing it out."],
    },
  },
  {
    skill: "separable",
    domain: "work",
    promptFa:
      "بگو با مشتری دوباره تماس می‌گیری. در انگلیسی برای مشتری ضمیر مذکر بیاور.",
    answerFa: "دوباره با مشتری تماس می‌گیرم.",
    noun: {
      phrase: "den Kunden",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      ending: "n",
      meaningFa: "مشتری",
    },
    vocabulary: {
      de: "zurückrufen",
      en: "call back",
      fa: "تماس مجدد گرفتن",
      forms:
        "ruft zurück, rief zurück, hat zurückgerufen · call, called, called",
    },
    de: {
      prompt: "Sag mit „zurückrufen“, wem dein Rückruf gilt. Nenne den Kunden.",
      answer: "Ich rufe den Kunden zurück.",
      wrong: "Ich zurückrufe den Kunden.",
      whyFa:
        "برای «دوباره تماس گرفتن»، پیشوند جدا می‌شود و پس از مفعول می‌آید.",
      chunk: "jemanden zurückrufen",
      example: "Rufst du mich zurück?",
    },
    en: {
      prompt: "The customer left a message. Use “call back” with “him”.",
      answer: "I call him back.",
      wrong: "I call back him.",
      whyFa: "ضمیر شخصیِ مشتری باید بین دو بخش فعل قرار بگیرد.",
      chunk: "call him back",
      example: "Will you call me back?",
      variants: ["I'll call him back.", "I'm calling him back."],
    },
  },
  {
    skill: "separable",
    domain: "life",
    promptFa: "بگو چراغ را خاموش می‌کنی. در انگلیسی از ضمیر استفاده کن.",
    answerFa: "چراغ را خاموش می‌کنم.",
    noun: {
      phrase: "das Licht",
      article: "das",
      used: "das",
      gender: "n",
      grammaticalCase: "Akk",
      meaningFa: "چراغ",
    },
    vocabulary: {
      de: "ausschalten",
      en: "turn off",
      fa: "خاموش کردن",
      forms:
        "schaltet aus, schaltete aus, hat ausgeschaltet · turn, turned, turned",
    },
    de: {
      prompt:
        "Beim Verlassen des Zimmers geht es um das Licht. Nutze „ausschalten“.",
      answer: "Ich schalte das Licht aus.",
      wrong: "Ich ausschalte das Licht.",
      whyFa: "در جملهٔ اصلی ساده، پیشوند خاموش کردن به پایان می‌رود.",
      chunk: "etwas ausschalten",
      example: "Schalte das Gerät aus.",
    },
    en: {
      prompt:
        "The light is still on. Use “turn off” with “it” to describe your action.",
      answer: "I turn it off.",
      wrong: "I turn off it.",
      whyFa: "ضمیر چراغ را بین فعل و جزء قیدیِ خاموش کردن قرار بده.",
      chunk: "turn it off",
      example: "Turn the device off.",
      variants: ["I'll turn it off.", "I'm turning it off."],
    },
  },
  {
    skill: "modal",
    domain: "study",
    promptFa: "در درس پردازش زبان بگو الگوریتم می‌تواند دنبال نام‌ها بگردد.",
    answerFa: "الگوریتم می‌تواند دنبال نام‌ها بگردد.",
    noun: {
      phrase: "Der Algorithmus",
      article: "der",
      used: "Der",
      gender: "m",
      grammaticalCase: "Nom",
      meaningFa: "الگوریتم",
    },
    vocabulary: {
      de: "der Algorithmus",
      en: "algorithm",
      fa: "الگوریتم",
      forms: "die Algorithmen · algorithms · nach + Dat. suchen · search for",
    },
    de: {
      prompt:
        "Bei der Extraktion von Entitäten geht es um Personennamen. Sag, wonach der Algorithmus suchen kann.",
      answer: "Der Algorithmus kann nach Namen suchen.",
      wrong: "Der Algorithmus kann nach Namen sucht.",
      whyFa:
        "فعل مدال برای سوم شخص مفرد صرف شده است. فعل جست‌وجو باید به شکل مصدر بیاید.",
      chunk: "… kann nach … suchen",
      example: "Der Algorithmus findet Namen.",
    },
    en: {
      prompt:
        "Describe the algorithm’s ability to search for names. Use “can”.",
      answer: "The algorithm can search for names.",
      wrong: "The algorithm can searches for names.",
      whyFa: "با وجود فعل مدال، فعل جست‌وجو علامت سوم شخص مفرد نمی‌گیرد.",
      chunk: "… can search for …",
      example: "The algorithm finds names.",
      variants: ["The algorithm can look for names."],
    },
  },
  {
    skill: "modal",
    domain: "thesis",
    promptFa: "بگو باید داده‌ها را ارزیابی کنیم.",
    answerFa: "باید داده‌ها را ارزیابی کنیم.",
    noun: {
      phrase: "die Daten",
      article: "die",
      used: "die",
      gender: "p",
      grammaticalCase: "Akk",
      meaningFa: "داده‌ها",
    },
    vocabulary: {
      de: "auswerten",
      en: "evaluate",
      fa: "ارزیابی کردن",
      forms:
        "wertet aus, wertete aus, hat ausgewertet · evaluate, evaluated, evaluated",
    },
    de: {
      prompt:
        "Was ist bei der Auswertung der Daten unsere Aufgabe? Nutze „müssen“.",
      answer: "Wir müssen die Daten auswerten.",
      wrong: "Wir müssen die Daten auswertet.",
      whyFa:
        "فقط فعل مدال را صرف کن و ارزیابی کردن را به شکل مصدر در پایان بگذار.",
      chunk: "Wir müssen … auswerten.",
      example: "Wir werten die Studie aus.",
      variants: ["Wir müssen die Daten evaluieren."],
    },
    en: {
      prompt: "Express our obligation to evaluate the data. Use “must”.",
      answer: "We must evaluate the data.",
      wrong: "We must to evaluate the data.",
      whyFa:
        "بعد از فعل مدالِ الزام، فعل اصلی با شکل پایه و بدون نشانهٔ مصدر می‌آید.",
      chunk: "We must evaluate …",
      example: "We evaluate the study.",
      variants: ["We must analyse the data.", "We must analyze the data."],
    },
  },
  {
    skill: "modal",
    domain: "work",
    promptFa: "به همکار بگو باید جلسه را جابه‌جا کنیم. لحن پیشنهادی داشته باش.",
    answerFa: "بهتر است جلسه را جابه‌جا کنیم.",
    noun: {
      phrase: "den Termin",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      meaningFa: "قرار جلسه",
    },
    vocabulary: {
      de: "verschieben",
      en: "reschedule",
      fa: "تغییر زمان دادن",
      forms:
        "verschiebt, verschob, hat verschoben · reschedule, rescheduled, rescheduled",
    },
    de: {
      prompt:
        "Die Sitzung passt zeitlich nicht. Nutze „sollten“ und „Termin“ für deinen Vorschlag.",
      answer: "Wir sollten den Termin verschieben.",
      wrong: "Wir sollten den Termin verschiebt.",
      whyFa: "فعل مدال صرف شده است. جابه‌جا کردن را به شکل مصدر بیاور.",
      chunk: "Wir sollten …",
      example: "Ich verschiebe die Besprechung.",
    },
    en: {
      prompt: "Use “should” to suggest rescheduling the meeting.",
      answer: "We should reschedule the meeting.",
      wrong: "We should to reschedule the meeting.",
      whyFa: "بعد از فعل مدال پیشنهادی نیازی به نشانهٔ مصدر نیست.",
      chunk: "We should …",
      example: "I am rescheduling the meeting.",
      variants: ["We should move the meeting."],
    },
  },
  {
    skill: "modal",
    domain: "life",
    promptFa: "اجازه بگیر که پنجره را باز کنی.",
    answerFa: "اجازه دارم پنجره را باز کنم؟",
    noun: {
      phrase: "das Fenster",
      article: "das",
      used: "das",
      gender: "n",
      grammaticalCase: "Akk",
      meaningFa: "پنجره",
    },
    vocabulary: {
      de: "das Fenster",
      en: "window",
      fa: "پنجره",
      forms:
        "die Fenster · windows · öffnen, öffnete, hat geöffnet · open, opened, opened",
    },
    de: {
      prompt: "Bitte mit „dürfen“ um Erlaubnis, das Fenster zu öffnen.",
      answer: "Darf ich das Fenster öffnen?",
      wrong: "Darf ich das Fenster öffne?",
      whyFa:
        "در پرسش بله‌خیر فعل مدال آغازگر پرسش است. باز کردن به شکل مصدر در پایان می‌آید.",
      chunk: "Darf ich …?",
      example: "Das Fenster ist offen.",
    },
    en: {
      prompt: "Ask permission to open the window. Use “may”.",
      answer: "May I open the window?",
      wrong: "May I to open the window?",
      whyFa: "در پرسش اجازه، فعل اصلی بعد از فاعل به شکل پایه می‌آید.",
      chunk: "May I …?",
      example: "The window is open.",
    },
  },
  {
    skill: "connector",
    domain: "study",
    promptFa:
      "بگو تازه آن موقع مسئله را می‌فهمی. جمله را با قید محدودکننده آغاز کن.",
    answerFa: "تازه آن موقع مسئله را می‌فهمم.",
    noun: {
      phrase: "die Aufgabe",
      article: "die",
      used: "die",
      gender: "f",
      grammaticalCase: "Akk",
      meaningFa: "مسئله",
    },
    vocabulary: {
      de: "die Aufgabe",
      en: "problem",
      fa: "مسئله",
      forms: "die Aufgaben · problems · eine Aufgabe lösen",
    },
    de: {
      prompt: "Beginne mit „Erst dann“ und sag, wann du die Aufgabe verstehst.",
      answer: "Erst dann verstehe ich die Aufgabe.",
      wrong: "Erst dann ich verstehe die Aufgabe.",
      whyFa:
        "عبارت «تازه آن موقع» با وجود دو واژه بودن یک جایگاه است. فعل بلافاصله پس از آن می‌آید.",
      chunk: "Erst dann …",
      example: "Wir lösen die Aufgabe gemeinsam.",
      variants: ["Erst dann verstehe ich das Problem."],
    },
    en: {
      prompt:
        "Start with “Only then” and say when you understand the problem. Use the present tense.",
      answer: "Only then do I understand the problem.",
      wrong: "Only then I understand the problem.",
      whyFa:
        "با قید محدودکننده در اول جمله، فعل کمکی زمان حال پیش از فاعل می‌آید.",
      chunk: "Only then do I …",
      example: "We solve the problem together.",
    },
  },
  {
    skill: "connector",
    domain: "thesis",
    promptFa: "بگو فقط از این راه می‌توانیم تعارض را شناسایی کنیم.",
    answerFa: "فقط از این راه می‌توانیم تعارض را شناسایی کنیم.",
    noun: {
      phrase: "den Konflikt",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      meaningFa: "تعارض",
    },
    vocabulary: {
      de: "der Konflikt",
      en: "conflict",
      fa: "تعارض",
      forms: "die Konflikte · conflicts · einen Konflikt erkennen",
    },
    de: {
      prompt:
        "Beginne mit „Nur so“ und erkläre, wie wir den Konflikt erkennen können.",
      answer: "Nur so können wir den Konflikt erkennen.",
      wrong: "Nur so wir können den Konflikt erkennen.",
      whyFa:
        "عبارت آغازین «فقط از این راه» جایگاه اول را گرفته است. فعل مدال قبل از فاعل قرار می‌گیرد.",
      chunk: "Nur so können wir …",
      example: "Das System erkennt einen Konflikt.",
      variants: ["Nur so können wir den Konflikt feststellen."],
    },
    en: {
      prompt:
        "Start with “Only in this way” and say how we can detect the conflict.",
      answer: "Only in this way can we detect the conflict.",
      wrong: "Only in this way we can detect the conflict.",
      whyFa: "بعد از عبارت محدودکنندهٔ آغازین، جای فعل مدال و فاعل را عوض کن.",
      chunk: "Only in this way can we …",
      example: "The system detects a conflict.",
      variants: ["Only in this way can we identify the conflict."],
    },
  },
  {
    skill: "connector",
    domain: "work",
    promptFa: "بگو تازه حالا تیم خطر را می‌بیند.",
    answerFa: "تازه حالا تیم خطر را می‌بیند.",
    noun: {
      phrase: "das Risiko",
      article: "das",
      used: "das",
      gender: "n",
      grammaticalCase: "Akk",
      meaningFa: "خطر",
    },
    vocabulary: {
      de: "das Risiko",
      en: "risk",
      fa: "خطر",
      forms: "die Risiken · risks · ein Risiko erkennen",
    },
    de: {
      prompt:
        "Beginne mit „Erst jetzt“. Berichte, wann das Team das Risiko sieht.",
      answer: "Erst jetzt sieht das Team das Risiko.",
      wrong: "Erst jetzt das Team sieht das Risiko.",
      whyFa:
        "عبارت «تازه حالا» یک جایگاه دارد. فعل صرف‌شده را قبل از گروه فاعلی بیاور.",
      chunk: "Erst jetzt …",
      example: "Wir kennen das Risiko.",
    },
    en: {
      prompt: "Begin with “Only now” and say when the team sees the risk.",
      answer: "Only now does the team see the risk.",
      wrong: "Only now the team sees the risk.",
      whyFa:
        "تیم در این جمله یک واحد است. بعد از قید محدودکننده از فعل کمکی سوم شخص و سپس شکل پایهٔ فعل اصلی استفاده کن.",
      chunk: "Only now does …",
      example: "We know the risk.",
    },
  },
  {
    skill: "connector",
    domain: "life",
    promptFa: "بگو فقط وقتی باران می‌بارد چتر می‌بری. با شرط شروع کن.",
    answerFa: "فقط وقتی باران می‌بارد چتر می‌برم.",
    noun: {
      phrase: "den Schirm",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      meaningFa: "چتر",
    },
    vocabulary: {
      de: "mitnehmen",
      en: "take along",
      fa: "همراه بردن",
      forms: "nimmt mit, nahm mit, hat mitgenommen · take, took, taken",
    },
    de: {
      prompt:
        "Beginne mit „Nur wenn es regnet“. Nenne den Schirm, den du mitnimmst.",
      answer: "Nur wenn es regnet, nehme ich den Schirm mit.",
      wrong: "Nur wenn es regnet, ich nehme den Schirm mit.",
      whyFa:
        "همهٔ جملهٔ شرطی یک جایگاه است. فعل صرف‌شدهٔ بخش اصلی بلافاصله بعد از ویرگول می‌آید.",
      chunk: "Nur wenn …, …",
      example: "Wir nehmen Wasser mit.",
      variants: ["Nur wenn es regnet, nehme ich einen Schirm mit."],
    },
    en: {
      prompt:
        "Begin with “Only when it rains” and say when you take an umbrella.",
      answer: "Only when it rains do I take an umbrella.",
      wrong: "Only when it rains I take an umbrella.",
      whyFa:
        "فقط بخش اصلی بعد از قید محدودکننده وارونگی دارد. بخش زمانی ترتیب خبری خود را حفظ می‌کند.",
      chunk: "Only when … do I …",
      example: "We take water with us.",
      variants: ["Only when it rains do I take an umbrella with me."],
    },
  },
  {
    skill: "relative",
    domain: "study",
    promptFa: "استادی را معرفی کن که آمار تدریس می‌کند.",
    answerFa: "این استادی است که آمار تدریس می‌کند.",
    noun: {
      phrase: "der Professor",
      article: "der",
      used: "der",
      gender: "m",
      grammaticalCase: "Nom",
      meaningFa: "استاد",
    },
    vocabulary: {
      de: "der Professor",
      en: "professor",
      fa: "استاد",
      forms: "die Professoren · professors · Statistik unterrichten",
    },
    de: {
      prompt:
        "Stelle den Professor mit einem Relativsatz vor. Sein Fach ist Statistik.",
      answer: "Das ist der Professor, der Statistik unterrichtet.",
      wrong: "Das ist der Professor, das Statistik unterrichtet.",
      whyFa:
        "استاد فاعلِ فعل تدریس کردن است. ضمیر موصولیِ مذکر مفرد در نقش فاعل حالت اسمی می‌گیرد.",
      chunk: "Das ist …, der …",
      example: "Der Professor erklärt die Formel.",
    },
    en: {
      prompt:
        "The professor teaches statistics. Introduce him with a relative clause.",
      answer: "This is the professor who teaches statistics.",
      wrong: "This is the professor who he teaches statistics.",
      whyFa:
        "ضمیر موصولی خودش فاعلِ تدریس کردن است. آن را با ضمیر فاعلی دیگری تکرار نکن.",
      chunk: "This is … who …",
      example: "The professor explains the formula.",
    },
  },
  {
    skill: "relative",
    domain: "thesis",
    promptFa: "مدلی را معرفی کن که خودت آموزش داده‌ای.",
    answerFa: "این مدلی است که آموزش دادم.",
    noun: {
      phrase: "das Modell",
      article: "das",
      used: "das",
      gender: "n",
      grammaticalCase: "Nom",
      meaningFa: "مدل",
    },
    vocabulary: {
      de: "das Modell",
      en: "model",
      fa: "مدل",
      forms: "die Modelle · models · ein Modell trainieren",
    },
    de: {
      prompt: "Stelle das von dir trainierte Modell mit einem Relativsatz vor.",
      answer: "Das ist das Modell, das ich trainiert habe.",
      wrong: "Das ist das Modell, dem ich trainiert habe.",
      whyFa:
        "مدل، مفعول مستقیمِ آموزش دادن است. ضمیر موصولی خنثی باید در حالت آکوزاتیو باشد.",
      chunk: "das Modell, das ich …",
      example: "Wir trainieren das Modell.",
      variants: ["Das ist das Modell, das ich trainierte."],
    },
    en: {
      prompt:
        "Present the model you trained. Use a relative clause with “that”.",
      answer: "This is the model that I trained.",
      wrong: "This is the model that I trained it.",
      whyFa:
        "ضمیر موصولی همین‌جا مفعول آموزش دادن است. آوردن دوبارهٔ ضمیر مفعولی لازم نیست.",
      chunk: "the model that I …",
      example: "We train the model.",
    },
  },
  {
    skill: "relative",
    domain: "work",
    promptFa: "همکاری را معرفی کن که به تو کمک می‌کند.",
    answerFa: "این همکار من است که به من کمک می‌کند.",
    noun: {
      phrase: "die Kollegin",
      article: "die",
      used: "die",
      gender: "f",
      grammaticalCase: "Nom",
      meaningFa: "همکار زن",
    },
    vocabulary: {
      de: "helfen",
      en: "help",
      fa: "کمک کردن",
      forms:
        "hilft, half, hat geholfen · jemandem helfen · help, helped, helped",
    },
    de: {
      prompt: "Stelle die Kollegin mit einem Relativsatz vor. Sie hilft dir.",
      answer: "Das ist die Kollegin, die mir hilft.",
      wrong: "Das ist die Kollegin, der mir hilft.",
      whyFa:
        "همکار فاعلِ فعل کمک کردن است. ضمیر موصولیِ مؤنث مفرد در نقش فاعل حالت اسمی می‌گیرد.",
      chunk: "die Kollegin, die …",
      example: "Die Kollegin hilft uns.",
    },
    en: {
      prompt:
        "Your colleague helps you. Introduce her using a relative clause.",
      answer: "This is the colleague who helps me.",
      wrong: "This is the colleague who she helps me.",
      whyFa:
        "ضمیر موصولی خودش فاعل فعل کمک کردن است. ضمیر فاعلی دوم را حذف کن.",
      chunk: "the colleague who …",
      example: "The colleague helps us.",
    },
  },
  {
    skill: "relative",
    domain: "life",
    promptFa: "همسایه‌ای را معرفی کن که تو به او کمک می‌کنی.",
    answerFa: "این همسایه‌ای است که به او کمک می‌کنم.",
    noun: {
      phrase: "der Nachbar",
      article: "der",
      used: "der",
      gender: "m",
      grammaticalCase: "Nom",
      meaningFa: "همسایه",
    },
    vocabulary: {
      de: "der Nachbar",
      en: "neighbour",
      fa: "همسایه",
      forms: "die Nachbarn · neighbours · dem Nachbarn helfen",
    },
    de: {
      prompt: "Stelle den Nachbarn mit einem Relativsatz vor. Du hilfst ihm.",
      answer: "Das ist der Nachbar, dem ich helfe.",
      wrong: "Das ist der Nachbar, den ich helfe.",
      whyFa:
        "در بخش موصولی، همسایه گیرندهٔ کمک است. فعل کمک کردن ضمیر موصولی را در داتیو می‌خواهد.",
      chunk: "der Nachbar, dem ich …",
      example: "Ich helfe meinem Nachbarn.",
    },
    en: {
      prompt:
        "You help a neighbour. Introduce that person using a relative clause with “whom”.",
      answer: "This is the neighbour whom I help.",
      wrong: "This is the neighbour whom I help him.",
      whyFa: "ضمیر موصولی مفعول فعل کمک کردن است. ضمیر مفعولی دیگری اضافه نکن.",
      chunk: "the neighbour whom I …",
      example: "I help my neighbour.",
      variants: ["This is the neighbor whom I help."],
    },
  },
  {
    skill: "indirect",
    domain: "study",
    promptFa: "بعد از امتحان بگو نمی‌دانی حالا باید چه کار کنی.",
    answerFa: "نمی‌دانم چه کار باید بکنم.",
    vocabulary: {
      de: "die Prüfung",
      en: "exam",
      fa: "امتحان",
      forms: "die Prüfungen · exams · eine Prüfung ablegen",
    },
    de: {
      prompt:
        "Du weißt nach der Prüfung nicht weiter. Beginne mit „Ich weiß nicht“ und verwende „sollte“.",
      answer: "Ich weiß nicht, was ich machen sollte.",
      wrong: "Ich weiß nicht, was sollte ich machen.",
      whyFa: "در پرسش غیرمستقیم، مصدر قبل از فعل مدال صرف‌شده قرار می‌گیرد.",
      chunk: "Ich weiß nicht, was …",
      example: "Die Prüfung ist vorbei.",
      variants: ["Ich weiß nicht, was ich tun sollte."],
    },
    en: {
      prompt:
        "After the exam you are unsure about your next action. Use “I don’t know” and “should”.",
      answer: "I don't know what I should do.",
      wrong: "I don't know what should I do.",
      whyFa: "بعد از واژهٔ پرسشی، فاعل پیش از فعل مدال قرار می‌گیرد.",
      chunk: "I don’t know what …",
      example: "The exam is over.",
      variants: ["I do not know what I should do."],
    },
  },
  {
    skill: "indirect",
    domain: "thesis",
    promptFa:
      "از استاد بپرس آیا روش مناسب است. پرسش را رسمی و غیرمستقیم بیان کن.",
    answerFa: "می‌توانید به من بگویید آیا این روش مناسب است؟",
    noun: {
      phrase: "die Methode",
      article: "die",
      used: "die",
      gender: "f",
      grammaticalCase: "Nom",
      meaningFa: "روش",
    },
    vocabulary: {
      de: "geeignet",
      en: "suitable",
      fa: "مناسب",
      forms: "für + Akk. geeignet sein · be suitable for",
    },
    de: {
      prompt:
        "Bitte deine Betreuungsperson um Auskunft zur Eignung der Methode. Nutze „ob“.",
      answer: "Können Sie mir sagen, ob die Methode geeignet ist?",
      wrong: "Können Sie mir sagen, ob ist die Methode geeignet?",
      whyFa: "فعل ربطی در بخش پرسشی غیرمستقیم پس از صفت مناسب بودن می‌آید.",
      chunk: "Können Sie mir sagen, ob …?",
      example: "Die Methode ist für Texte geeignet.",
      variants: [
        "Könnten Sie mir sagen, ob die Methode geeignet ist?",
        "Können Sie mir bitte sagen, ob die Methode geeignet ist?",
      ],
    },
    en: {
      prompt:
        "Politely check the suitability of the method with your supervisor. Start with “Could you tell me” and include “whether”.",
      answer: "Could you tell me whether the method is suitable?",
      wrong: "Could you tell me whether is the method suitable?",
      whyFa:
        "پرسش اصلی مستقیم است، ولی در بخش بعد از «آیا» فاعل پیش از فعل می‌آید.",
      chunk: "Could you tell me whether …?",
      example: "The method is suitable for texts.",
      variants: [
        "Could you tell me whether this method is suitable?",
        "Could you please tell me whether the method is suitable?",
      ],
    },
  },
  {
    skill: "indirect",
    domain: "work",
    promptFa: "در ایمیل رسمی به شکل غیرمستقیم بپرس جلسه کی شروع می‌شود.",
    answerFa: "می‌توانید بگویید جلسه چه زمانی شروع می‌شود؟",
    noun: {
      phrase: "die Sitzung",
      article: "die",
      used: "die",
      gender: "f",
      grammaticalCase: "Nom",
      meaningFa: "جلسه",
    },
    vocabulary: {
      de: "die Sitzung",
      en: "meeting",
      fa: "جلسه",
      forms:
        "die Sitzungen · meetings · beginnen, begann, hat begonnen · start, started, started",
    },
    de: {
      prompt:
        "Erkundige dich in einer E-Mail höflich nach dem Beginn der Sitzung. Nutze „wann“.",
      answer: "Können Sie mir sagen, wann die Sitzung beginnt?",
      wrong: "Können Sie mir sagen, wann beginnt die Sitzung?",
      whyFa:
        "زمان شروع جلسه را غیرمستقیم می‌پرسی. فعل شروع کردن را در انتها قرار بده.",
      chunk: "Können Sie mir sagen, wann …?",
      example: "Die Sitzung beginnt um zehn.",
      variants: [
        "Könnten Sie mir sagen, wann die Sitzung beginnt?",
        "Können Sie mir bitte sagen, wann die Sitzung beginnt?",
        "Können Sie mir sagen, wann das Treffen beginnt?",
      ],
    },
    en: {
      prompt:
        "In an email, enquire about the start time of the meeting. Start with “Could you tell me”.",
      answer: "Could you tell me when the meeting starts?",
      wrong: "Could you tell me when does the meeting start?",
      whyFa:
        "در بخش پرسشی غیرمستقیم، فعل کمکیِ مخصوص پرسش را حذف کن و فعل اصلی را صرف کن.",
      chunk: "Could you tell me when …?",
      example: "The meeting starts at ten.",
      variants: [
        "Could you tell me when the meeting begins?",
        "Could you please tell me when the meeting starts?",
      ],
    },
  },
  {
    skill: "indirect",
    domain: "life",
    promptFa: "بگو نمی‌دانی قطار از کدام سکو حرکت می‌کند.",
    answerFa: "نمی‌دانم قطار از کدام سکو حرکت می‌کند.",
    noun: {
      phrase: "der Zug",
      article: "der",
      used: "der",
      gender: "m",
      grammaticalCase: "Nom",
      meaningFa: "قطار",
    },
    vocabulary: {
      de: "das Gleis",
      en: "track / platform",
      fa: "خط قطار یا سکوی حرکت",
      forms: "die Gleise · tracks · von + Dat. abfahren · leave from",
    },
    de: {
      prompt:
        "Drücke deine Unsicherheit über das Abfahrtsgleis aus. Beginne mit „Ich weiß nicht“.",
      answer: "Ich weiß nicht, von welchem Gleis der Zug abfährt.",
      wrong: "Ich weiß nicht, von welchem Gleis fährt der Zug ab.",
      whyFa:
        "در پرسش غیرمستقیم، فعل جداشدنی حرکت کردن به صورت یکپارچه در انتها می‌آید.",
      chunk: "Ich weiß nicht, von welchem …",
      example: "Der Zug fährt von Gleis drei ab.",
      variants: ["Ich weiß nicht, von welchem Gleis der Zug fährt."],
    },
    en: {
      prompt:
        "You are unsure about the departure platform. Begin with “I don’t know” and mention the train.",
      answer: "I don't know which platform the train leaves from.",
      wrong: "I don't know which platform does the train leave from.",
      whyFa:
        "در بخش غیرمستقیم، قطار فاعل است. فعل اصلی صرف‌شده بعد از آن می‌آید.",
      chunk: "I don’t know which …",
      example: "The train leaves from platform three.",
      variants: [
        "I don't know which platform the train departs from.",
        "I do not know which platform the train leaves from.",
      ],
    },
  },
  {
    skill: "wording",
    domain: "study",
    promptFa: "در درس بازنمایی منطقی دانش بگو نمودار دانش را توضیح می‌دهی.",
    answerFa: "نمودار دانش را توضیح می‌دهم.",
    noun: {
      phrase: "den Wissensgraphen",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      ending: "en",
      meaningFa: "گراف دانش",
    },
    vocabulary: {
      de: "der Wissensgraph",
      en: "knowledge graph",
      fa: "گراف دانش",
      forms: "die Wissensgraphen · knowledge graphs · einen Graphen erstellen",
    },
    de: {
      prompt:
        "Beim Thema logische Wissensrepräsentation geht es um einen Graphen für Wissen. Gib mit „erklären“ an, was du machst.",
      answer: "Ich erkläre den Wissensgraphen.",
      wrong: "Ich erkläre den Wissensgrahpen.",
      whyFa:
        "در بخش پایانی واژهٔ مرکبِ «گراف دانش»، ترتیب حروف به هم خورده است. دستور جمله درست است.",
      chunk: "einen Wissensgraphen erklären",
      example: "Der Wissensgraph enthält Beziehungen.",
      errorType: "spelling",
    },
    en: {
      prompt:
        "In knowledge representation class, describe explaining a specific knowledge graph.",
      answer: "I am explaining the knowledge graph.",
      wrong: "I am explaining the knowlege graph.",
      whyFa: "در املای واژهٔ دانش یک حرف افتاده است. ساختار جمله درست است.",
      chunk: "explain a knowledge graph",
      example: "The knowledge graph contains relationships.",
      errorType: "spelling",
      variants: ["I'm explaining the knowledge graph."],
    },
  },
  {
    skill: "wording",
    domain: "thesis",
    promptFa: "در دفاع از روش پژوهش با احترام بگو با نتیجه‌گیری موافق نیستی.",
    answerFa: "با آن نتیجه‌گیری موافق نیستم.",
    noun: {
      phrase: "der Schlussfolgerung",
      article: "die",
      used: "der",
      gender: "f",
      grammaticalCase: "Dat",
      meaningFa: "نتیجه‌گیری",
    },
    vocabulary: {
      de: "zustimmen",
      en: "agree",
      fa: "موافق بودن",
      forms:
        "stimmt zu, stimmte zu, hat zugestimmt · + Dat. · agree with someone",
    },
    de: {
      prompt:
        "In der Verteidigung widersprichst du einer Schlussfolgerung. Verwende „zustimmen“ in einem verneinten Satz.",
      answer: "Ich stimme der Schlussfolgerung nicht zu.",
      wrong: "Ich stimme der Schlussfolgerung nicht an.",
      whyFa:
        "برای بیان موافقت، فعل جداشدنی را کامل به یاد بیاور. حرف اضافه را جای پیشوند فعل نگذار.",
      chunk: "einer Aussage nicht zustimmen",
      example: "Ich stimme dir zu.",
      errorType: "word",
    },
    en: {
      prompt:
        "At your thesis defence, disagree with the conclusion using a negative form of “agree”.",
      answer: "I do not agree with the conclusion.",
      wrong: "I do not agree to with the conclusion.",
      whyFa: "در بیان موافقت با یک نتیجه‌گیری، فقط یک حرف اضافه لازم است.",
      chunk: "disagree with a claim",
      example: "I agree with you.",
      errorType: "word",
      variants: ["I don't agree with the conclusion."],
    },
  },
  {
    skill: "wording",
    domain: "work",
    promptFa:
      "در جلسه بگو هر دو مدل زبانی بزرگ را مقایسه می‌کنیم. مستقیم و کوتاه بگو.",
    answerFa: "هر دو مدل زبانی بزرگ را مقایسه می‌کنیم.",
    noun: {
      phrase: "die beiden großen Sprachmodelle",
      article: "die",
      used: "die",
      gender: "p",
      grammaticalCase: "Akk",
      meaningFa: "دو مدل زبانی بزرگ",
    },
    vocabulary: {
      de: "vergleichen",
      en: "compare",
      fa: "مقایسه کردن",
      forms: "vergleicht, verglich, hat verglichen · mit + Dat. · compare with",
    },
    de: {
      prompt:
        "Im Team werden zwei große Sprachmodelle verglichen. Sag das möglichst direkt mit „wir“.",
      answer: "Wir vergleichen die beiden großen Sprachmodelle.",
      wrong: "Die beiden großen Sprachmodelle werden von uns verglichen.",
      whyFa:
        "جملهٔ مجهول درست است. برای گزارش مستقیم کار تیم، جملهٔ معلوم کوتاه‌تر و روشن‌تر است.",
      chunk: "Wir vergleichen …",
      example: "Wir vergleichen die Zahlen.",
      errorType: "style",
    },
    en: {
      prompt:
        "Two large language models are being compared by your team. Use “we” to state the action directly.",
      answer: "We are comparing the two large language models.",
      wrong: "The two large language models are being compared by us.",
      whyFa:
        "جملهٔ مجهول از نظر دستور درست است. جملهٔ معلوم در ارائهٔ کوتاه تیم مستقیم‌تر است.",
      chunk: "We are comparing …",
      example: "We are comparing the figures.",
      errorType: "style",
      variants: ["We compare the two large language models."],
    },
  },
  {
    skill: "wording",
    domain: "life",
    promptFa: "از کارمند اداره بخواه جمله را تکرار کند. مؤدبانه و کوتاه بپرس.",
    answerFa: "می‌توانید لطفاً جمله را تکرار کنید؟",
    noun: {
      phrase: "den Satz",
      article: "der",
      used: "den",
      gender: "m",
      grammaticalCase: "Akk",
      meaningFa: "جمله",
    },
    vocabulary: {
      de: "wiederholen",
      en: "repeat",
      fa: "تکرار کردن",
      forms:
        "wiederholt, wiederholte, hat wiederholt · repeat, repeated, repeated",
    },
    de: {
      prompt:
        "Du hast am Schalter etwas nicht verstanden. Bitte höflich um Wiederholung des Satzes.",
      answer: "Könnten Sie den Satz bitte wiederholen?",
      wrong: "Würden Sie so freundlich sein und den Satz bitte wiederholen?",
      whyFa:
        "هر دو صورت مؤدبانه و درست‌اند. صورت کوتاه‌تر در گفت‌وگوی روزمره آسان‌تر بیان می‌شود.",
      chunk: "Könnten Sie … bitte …?",
      example: "Bitte wiederholen Sie die Frage.",
      errorType: "style",
      variants: [
        "Können Sie den Satz bitte wiederholen?",
        "Könnten Sie bitte den Satz wiederholen?",
        "Können Sie bitte den Satz wiederholen?",
      ],
    },
    en: {
      prompt:
        "You missed a sentence at a service desk. Ask the clerk politely to repeat it. Mention the sentence.",
      answer: "Could you please repeat the sentence?",
      wrong: "Would you be so kind as to repeat the sentence, please?",
      whyFa:
        "صورت طولانی‌تر هم مؤدبانه و درست است. اگر اختصار مهم است می‌توانی درخواست را کوتاه‌تر کنی.",
      chunk: "Could you please …?",
      example: "Please repeat the question.",
      errorType: "style",
      variants: [
        "Could you repeat the sentence, please?",
        "Could you please repeat that sentence?",
        "Can you please repeat the sentence?",
      ],
    },
  },
];

// Keep the default order and all existing task IDs stable for returning learners.
export const coachBank: CoachTask[] = contexts
  .flatMap((context) => [task(context, "de"), task(context, "en")])
  .concat(placementTasks);
