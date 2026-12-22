import type { CoachTask } from "./coach-bank";
import { placementBank } from "./placement-bank";

// Broad practice groups lose distinctions such as negative vs conditional inversion.
// Supply two reviewed production contexts per missing construction so a first match
// can transfer without repeating an answer from the level check or writing probe.
type Scene = {
  prompt: string;
  answer: string;
  wrong: string;
  answerFa: string;
};
type GermanScene = Scene & { noun: NonNullable<CoachTask["noun"]> };
type Pair = Pick<
  CoachTask,
  "skill" | "category" | "chunk" | "rule" | "whyFa" | "hintFa" | "promptFa"
> & {
  vocabulary: Omit<CoachTask["vocabulary"], "example">;
} & (
    | { language: "de"; study: GermanScene; work: GermanScene }
    | { language: "en"; study: Scene; work: Scene }
  );

const pairs: Pair[] = [
  // Keep the A1 modal probe focused on the verb form. Familiar objects
  // avoid turning an ability check into a technical vocabulary test.
  {
    language: "de",
    skill: "ability",
    category: "verb",
    chunk: "Ich kann … + Infinitiv",
    promptFa: "با فعل توانستن بگو چه کاری از دستت برمی‌آید.",
    rule: "Nach „ich kann“ steht das zweite Verb am Satzende im Infinitiv.",
    whyFa: "فعل مدال صرف می‌شود و فعل دوم در پایان جمله به صورت مصدر می‌آید.",
    hintFa: "کدام فعل باید با فاعل هماهنگ شود؟",
    vocabulary: {
      de: "können",
      en: "can",
      fa: "توانستن",
      forms: "kann, konnte, hat gekonnt · can, could",
    },
    study: {
      prompt:
        "Das Buch ist leicht. Sag mit „Ich kann“, dass du es lesen kannst. Nenne das Buch.",
      answer: "Ich kann das Buch lesen.",
      wrong: "Ich kann das Buch lese.",
      answerFa: "می‌توانم کتاب را بخوانم.",
      noun: {
        phrase: "das Buch",
        article: "das",
        used: "das",
        gender: "n",
        grammaticalCase: "Akk",
        meaningFa: "کتاب",
      },
    },
    work: {
      prompt:
        "Du hast den Schlüssel. Sag mit „Ich kann“, dass du die Tür öffnen kannst.",
      answer: "Ich kann die Tür öffnen.",
      wrong: "Ich kann die Tür öffne.",
      answerFa: "می‌توانم در را باز کنم.",
      noun: {
        phrase: "die Tür",
        article: "die",
        used: "die",
        gender: "f",
        grammaticalCase: "Akk",
        meaningFa: "در",
      },
    },
  },
  {
    language: "en",
    skill: "ability",
    category: "verb",
    chunk: "I can …",
    promptFa: "با فعل توانستن بگو چه کاری از دستت برمی‌آید.",
    rule: "Use the base form of the verb after can.",
    whyFa: "بعد از فعل مدال شکل سادهٔ فعل اصلی می‌آید.",
    hintFa: "فعل دوم چه شکلی دارد؟",
    vocabulary: {
      de: "können",
      en: "can",
      fa: "توانستن",
      forms: "kann, konnte, hat gekonnt · can, could",
    },
    study: {
      prompt:
        "The book is easy. Say you are able to read the book. Begin with “I can”.",
      answer: "I can read the book.",
      wrong: "I can to read the book.",
      answerFa: "می‌توانم کتاب را بخوانم.",
    },
    work: {
      prompt:
        "You have the key. Say you are able to open the door. Begin with “I can”.",
      answer: "I can open the door.",
      wrong: "I can to open the door.",
      answerFa: "می‌توانم در را باز کنم.",
    },
  },
  {
    language: "de",
    skill: "nominal",
    category: "inflection",
    chunk: "trotz mehrerer …",
    promptFa: "جمله را با «با وجود» شروع کن و اسم جمع را در حالت اضافی بیاور.",
    rule: "Nach trotz stehen hier mehrere und das folgende Adjektiv im Genitiv Plural ohne Artikel.",
    whyFa:
      "در این گروه اسمیِ جمع، صفت و واژهٔ پیش از آن هر دو نشانهٔ حالت اضافی می‌گیرند.",
    hintFa: "پایان هر دو واژهٔ پیش از اسم را بررسی کن.",
    vocabulary: {
      de: "trotz",
      en: "despite",
      fa: "با وجود",
      forms: "trotz + Genitiv · despite + noun",
    },
    study: {
      prompt:
        "Die Prüfung fand statt. Beginne mit „Trotz“ und setze „mehrere technische Ausfälle“ in den Genitiv.",
      answer: "Trotz mehrerer technischer Ausfälle fand die Prüfung statt.",
      wrong: "Trotz mehrere technische Ausfälle fand die Prüfung statt.",
      answerFa: "با وجود چندین خرابی فنی، امتحان برگزار شد.",
      noun: {
        phrase: "mehrerer technischer Ausfälle",
        article: "die",
        used: "—",
        gender: "p",
        grammaticalCase: "Gen",
        ending: "er",
        meaningFa: "چندین خرابی فنی",
      },
    },
    work: {
      prompt:
        "Das Projekt lief weiter. Stelle „mehrere finanzielle Risiken“ mit „Trotz“ im Genitiv voran.",
      answer: "Trotz mehrerer finanzieller Risiken lief das Projekt weiter.",
      wrong: "Trotz mehrere finanzielle Risiken lief das Projekt weiter.",
      answerFa: "با وجود چندین ریسک مالی، پروژه ادامه پیدا کرد.",
      noun: {
        phrase: "mehrerer finanzieller Risiken",
        article: "die",
        used: "—",
        gender: "p",
        grammaticalCase: "Gen",
        ending: "er",
        meaningFa: "چندین ریسک مالی",
      },
    },
  },
  {
    language: "de",
    skill: "fronting",
    category: "verb",
    chunk: "Erst nach … + finites Verb",
    promptFa: "قید زمانِ طولانی را با تأکید در ابتدای جمله قرار بده.",
    rule: "Die gesamte Zeitangabe besetzt das Vorfeld. Das finite Verb steht direkt danach.",
    whyFa:
      "گروه زمانی با همهٔ وابسته‌هایش یک جایگاه دارد. بعد از آن فعل صرف‌شده می‌آید.",
    hintFa: "گروه زمانی کجا تمام می‌شود؟",
    vocabulary: {
      de: "erst nach",
      en: "only after",
      fa: "تازه پس از",
      forms: "nach + Dativ · after + noun",
    },
    study: {
      prompt:
        "Die Gruppe erkannte das Muster nach einem Vergleich aller Proben. Beginne mit „Erst nach“.",
      answer:
        "Erst nach einem Vergleich aller Proben erkannte die Gruppe das Muster.",
      wrong:
        "Erst nach einem Vergleich aller Proben die Gruppe erkannte das Muster.",
      answerFa: "گروه تازه پس از مقایسهٔ همهٔ نمونه‌ها الگو را تشخیص داد.",
      noun: {
        phrase: "einem Vergleich",
        article: "der",
        used: "einem",
        gender: "m",
        grammaticalCase: "Dat",
        meaningFa: "یک مقایسه",
      },
    },
    work: {
      prompt:
        "Die Firma änderte den Vertrag nach einer Prüfung aller Klauseln. Beginne mit „Erst nach“.",
      answer:
        "Erst nach einer Prüfung aller Klauseln änderte die Firma den Vertrag.",
      wrong:
        "Erst nach einer Prüfung aller Klauseln die Firma änderte den Vertrag.",
      answerFa: "شرکت تازه پس از بررسی همهٔ بندها قرارداد را تغییر داد.",
      noun: {
        phrase: "einer Prüfung",
        article: "die",
        used: "einer",
        gender: "f",
        grammaticalCase: "Dat",
        meaningFa: "یک بررسی",
      },
    },
  },
  {
    language: "de",
    skill: "idiom",
    category: "other",
    chunk: "auf Ablehnung stoßen",
    promptFa:
      "با ترکیب رایجِ اسم و فعل، مخالفت با پیشنهاد را در گذشته بیان کن.",
    rule: "Bei einer ablehnenden Reaktion lautet die Verbindung auf Ablehnung stoßen.",
    whyFa:
      "برای بیان روبه‌رو شدن با مخالفت، «برخوردن» با حرف اضافهٔ مشخصی به کار می‌رود.",
    hintFa: "کدام حرف اضافه جزئی از این ترکیب ثابت است؟",
    vocabulary: {
      de: "auf Ablehnung stoßen",
      en: "meet with rejection",
      fa: "با مخالفت روبه‌رو شدن",
      forms: "stößt, stieß, ist gestoßen · meet, met, met",
    },
    study: {
      prompt:
        "Der Senat lehnte den Antrag einstimmig ab. Beginne mit „Der Antrag“ und nutze „stoßen“ und „einhellige Ablehnung“ im Präteritum.",
      answer: "Der Antrag stieß auf einhellige Ablehnung.",
      wrong: "Der Antrag stieß an einhellige Ablehnung.",
      answerFa: "درخواست با مخالفت همگانی روبه‌رو شد.",
      noun: {
        phrase: "einhellige Ablehnung",
        article: "die",
        used: "—",
        gender: "f",
        grammaticalCase: "Akk",
        ending: "e",
        meaningFa: "مخالفت همگانی",
      },
    },
    work: {
      prompt:
        "Die Belegschaft lehnte die Reform entschieden ab. Beginne mit „Die Reform“ und nutze „stoßen“ und „entschiedene Ablehnung“ im Präteritum.",
      answer: "Die Reform stieß auf entschiedene Ablehnung.",
      wrong: "Die Reform stieß an entschiedene Ablehnung.",
      answerFa: "اصلاحات با مخالفت قاطع روبه‌رو شد.",
      noun: {
        phrase: "entschiedene Ablehnung",
        article: "die",
        used: "—",
        gender: "f",
        grammaticalCase: "Akk",
        ending: "e",
        meaningFa: "مخالفت قاطع",
      },
    },
  },
  {
    language: "de",
    skill: "embedding",
    category: "verb",
    chunk: "Unklar ist, ob …, dem …, … kann.",
    promptFa: "پرسش غیرمستقیم بساز و یک جملهٔ موصولی در میان آن قرار بده.",
    rule: "Ein eingeschobener Relativsatz ändert die Endposition des Modalverbs im ob-Satz nicht.",
    whyFa:
      "حتی پس از جملهٔ موصولیِ میان‌جمله، فعل مدال در انتهای بند پرسشی می‌ماند.",
    hintFa: "پس از پایان جملهٔ موصولی، کدام بند هنوز باز است؟",
    vocabulary: {
      de: "unklar sein",
      en: "be unclear",
      fa: "نامشخص بودن",
      forms: "ist, war, ist gewesen · be, was, been",
    },
    study: {
      prompt:
        "Kann der Prüfer heute kommen? Ich habe ihm geschrieben. Verbinde die Aussagen mit „Unklar ist, ob“ und einem Relativsatz mit „dem“.",
      answer:
        "Unklar ist, ob der Prüfer, dem ich geschrieben habe, heute kommen kann.",
      wrong:
        "Unklar ist, ob der Prüfer, dem ich geschrieben habe, kann heute kommen.",
      answerFa:
        "مشخص نیست ممتحنی که به او نامه نوشته‌ام امروز می‌تواند بیاید یا نه.",
      noun: {
        phrase: "der Prüfer",
        article: "der",
        used: "der",
        gender: "m",
        grammaticalCase: "Nom",
        meaningFa: "ممتحن",
      },
    },
    work: {
      prompt:
        "Kann der Kunde morgen zahlen? Wir haben ihm geholfen. Formuliere mit „Unklar ist, ob“ und einem Relativsatz mit „dem“.",
      answer:
        "Unklar ist, ob der Kunde, dem wir geholfen haben, morgen zahlen kann.",
      wrong:
        "Unklar ist, ob der Kunde, dem wir geholfen haben, kann morgen zahlen.",
      answerFa:
        "مشخص نیست مشتری‌ای که به او کمک کردیم فردا می‌تواند پرداخت کند یا نه.",
      noun: {
        phrase: "der Kunde",
        article: "der",
        used: "der",
        gender: "m",
        grammaticalCase: "Nom",
        meaningFa: "مشتری",
      },
    },
  },
  {
    language: "en",
    skill: "quantity",
    category: "other",
    chunk: "How many … do we need?",
    promptFa: "با یک پرسش کامل، تعداد مورد نیاز را بپرس.",
    rule: "Use how many with a plural count noun.",
    whyFa:
      "برای تعداد اسم‌های قابل شمارش در حالت جمع از واژهٔ پرسشیِ تعداد استفاده کن.",
    hintFa: "می‌شود این چیزها را جداگانه شمرد؟",
    vocabulary: {
      de: "wie viele",
      en: "how many",
      fa: "چند تا",
      forms: "wie viele + Plural · how many + plural",
    },
    study: {
      prompt: "Ask about the number of notebooks we need. Begin with “How”.",
      answer: "How many notebooks do we need?",
      wrong: "How much notebooks do we need?",
      answerFa: "به چند دفتر نیاز داریم؟",
    },
    work: {
      prompt:
        "Ask about the number of chairs we need for the meeting. Begin with “How”.",
      answer: "How many chairs do we need for the meeting?",
      wrong: "How much chairs do we need for the meeting?",
      answerFa: "برای جلسه به چند صندلی نیاز داریم؟",
    },
  },
  {
    language: "en",
    skill: "reported",
    category: "verb",
    chunk: "She asked where I had …",
    promptFa: "پرسش را با گذشتهٔ کامل به صورت غیرمستقیم نقل کن.",
    rule: "In a reported question the subject comes before had.",
    whyFa:
      "بعد از واژهٔ پرسشی در نقل غیرمستقیم، اول فاعل و سپس فعل کمکی می‌آید.",
    hintFa: "آیا هنوز پرسش مستقیم است؟",
    vocabulary: {
      de: "fragen",
      en: "ask",
      fa: "پرسیدن",
      forms: "fragt, fragte, hat gefragt · ask, asked, asked",
    },
    study: {
      prompt:
        "Report “Where did you find the article?” Start with “She asked” and use I and the past perfect.",
      answer: "She asked where I had found the article.",
      wrong: "She asked where had I found the article.",
      answerFa: "او پرسید مقاله را کجا پیدا کرده بودم.",
    },
    work: {
      prompt:
        "Report “When did you send the invoice?” Start with “He asked” and use I and the past perfect.",
      answer: "He asked when I had sent the invoice.",
      wrong: "He asked when had I sent the invoice.",
      answerFa: "او پرسید صورت‌حساب را کی فرستاده بودم.",
    },
  },
  {
    language: "en",
    skill: "negative",
    category: "verb",
    chunk: "Never before have I …",
    promptFa: "عبارت منفی را برای تأکید به ابتدای جمله منتقل کن.",
    rule: "After initial never before, put the auxiliary before the subject.",
    whyFa: "عبارت منفیِ آغازین باعث می‌شود فعل کمکی پیش از فاعل بیاید.",
    hintFa: "جای فعل کمکی را نسبت به فاعل بررسی کن.",
    vocabulary: {
      de: "noch nie zuvor",
      en: "never before",
      fa: "هرگز تا به حال",
      forms: "noch nie zuvor + Verb · never before + auxiliary",
    },
    study: {
      prompt:
        "I have never read such a concise summary. Begin with “Never before”.",
      answer: "Never before have I read such a concise summary.",
      wrong: "Never before I have read such a concise summary.",
      answerFa: "هرگز تا به حال چنین خلاصهٔ موجزی نخوانده‌ام.",
    },
    work: {
      prompt:
        "We have never faced such a tight deadline. Begin with “Never before”.",
      answer: "Never before have we faced such a tight deadline.",
      wrong: "Never before we have faced such a tight deadline.",
      answerFa: "هرگز تا به حال با چنین مهلت کوتاهی روبه‌رو نشده‌ایم.",
    },
  },
  {
    language: "en",
    skill: "partitive",
    category: "other",
    chunk: "…, two of which …, …",
    promptFa: "اطلاعات مربوط به بخشی از یک گروه را در جملهٔ موصولی بیاور.",
    rule: "After a number and of, use which for things in a supplementary relative clause.",
    whyFa:
      "برای اشاره به چند مورد از مجموعه‌ای از اشیا، پس از حرف اضافه ضمیر موصولیِ اشیا را بیاور.",
    hintFa: "پس از حرف اضافه کدام ضمیر موصولی به اشیا اشاره می‌کند؟",
    vocabulary: {
      de: "zwei davon",
      en: "two of which",
      fa: "که دو مورد از آن‌ها",
      forms: "zwei davon · two of which + plural verb",
    },
    study: {
      prompt:
        "The four essays were published. Two won prizes. Insert a relative clause starting with “two of” after “essays”.",
      answer: "The four essays, two of which won prizes, were published.",
      wrong: "The four essays, two of that won prizes, were published.",
      answerFa: "چهار مقاله که دوتایشان جایزه بردند منتشر شدند.",
    },
    work: {
      prompt:
        "The five proposals were reviewed. Three lacked budgets. Insert a relative clause starting with “three of” after “proposals”.",
      answer:
        "The five proposals, three of which lacked budgets, were reviewed.",
      wrong: "The five proposals, three of that lacked budgets, were reviewed.",
      answerFa: "پنج پیشنهاد که سه موردشان بودجه نداشتند بررسی شدند.",
    },
  },
  {
    language: "en",
    skill: "counterfactual",
    category: "verb",
    chunk: "Had …, … would have …",
    promptFa: "شرط خلاف واقع در گذشته را با حذف حرف شرط بازنویسی کن.",
    rule: "To omit if in this past counterfactual, put had before the subject and keep the past participle.",
    whyFa:
      "وقتی حرف شرط را حذف می‌کنی، فعل کمکی گذشتهٔ کامل پیش از فاعل قرار می‌گیرد.",
    hintFa: "کدام فعل کمکی در بند شرط وجود دارد؟",
    vocabulary: {
      de: "hätte … geprüft",
      en: "would have checked",
      fa: "بررسی می‌کرد",
      forms: "prüft, prüfte, hat geprüft · check, checked, checked",
    },
    study: {
      prompt:
        "Rewrite without “if”. If the data had been accessible, we would have checked the results.",
      answer:
        "Had the data been accessible, we would have checked the results.",
      wrong: "Did the data been accessible, we would have checked the results.",
      answerFa: "اگر داده‌ها در دسترس بودند نتایج را بررسی می‌کردیم.",
    },
    work: {
      prompt:
        "Rewrite without “if”. If we had known about the delay, we would have checked the schedule.",
      answer:
        "Had we known about the delay, we would have checked the schedule.",
      wrong:
        "Did we known about the delay, we would have checked the schedule.",
      answerFa: "اگر از تأخیر اطلاع داشتیم برنامه را بررسی می‌کردیم.",
    },
  },
  {
    language: "en",
    skill: "idiom",
    category: "other",
    chunk: "It goes without saying that …",
    promptFa: "بدیهی بودن یک موضوع را با اصطلاح خواسته‌شده بیان کن.",
    rule: "The fixed expression uses the -ing form after without.",
    whyFa:
      "در این اصطلاحِ بیان بدیهیات، فعل پس از حرف اضافه به شکل اسم‌مصدر می‌آید.",
    hintFa: "پس از حرف اضافه چه شکلی از فعل می‌آید؟",
    vocabulary: {
      de: "Es versteht sich von selbst",
      en: "It goes without saying",
      fa: "بدیهی است",
      forms: "sagen, sagte, hat gesagt · say, said, said",
    },
    study: {
      prompt:
        "Make it clear that sources must be cited. Begin with the idiom “It goes …” and use a that-clause.",
      answer: "It goes without saying that sources must be cited.",
      wrong: "It goes without to say that sources must be cited.",
      answerFa: "بدیهی است که باید به منابع ارجاع داد.",
    },
    work: {
      prompt:
        "Present “client data must remain confidential” as self-evident. Use the idiom starting with “It goes” and a that-clause.",
      answer:
        "It goes without saying that client data must remain confidential.",
      wrong:
        "It goes without to say that client data must remain confidential.",
      answerFa: "بدیهی است که اطلاعات مشتری باید محرمانه بماند.",
    },
  },
  {
    language: "en",
    skill: "embedding",
    category: "verb",
    chunk: "It remains unclear whether …, whose …, will …",
    promptFa: "یک بند موصولی را در میان پرسش غیرمستقیم قرار بده.",
    rule: "Keep statement order in the whether-clause. The inserted relative clause does not require a second subject.",
    whyFa:
      "در پرسش غیرمستقیمِ دارای بند موصولی، فاعل را پس از بند میانی دوباره تکرار نکن.",
    hintFa: "فاعل بندِ پرسشی پیش از جملهٔ موصولی آمده است؟",
    vocabulary: {
      de: "unklar bleiben",
      en: "remain unclear",
      fa: "نامشخص ماندن",
      forms: "bleibt, blieb, ist geblieben · remain, remained, remained",
    },
    study: {
      prompt:
        "Will the panel meet today? Its chair has resigned. Begin with “It remains unclear whether” and insert a whose-clause.",
      answer:
        "It remains unclear whether the panel, whose chair has resigned, will meet today.",
      wrong:
        "It remains unclear whether the panel, whose chair has resigned, will it meet today.",
      answerFa:
        "هنوز مشخص نیست هیئتی که رئیس آن استعفا داده امروز تشکیل جلسه می‌دهد یا نه.",
    },
    work: {
      prompt:
        "Will the company expand abroad? Its profits have doubled. Begin with “It remains unclear whether” and insert a whose-clause.",
      answer:
        "It remains unclear whether the company, whose profits have doubled, will expand abroad.",
      wrong:
        "It remains unclear whether the company, whose profits have doubled, will it expand abroad.",
      answerFa:
        "هنوز مشخص نیست شرکتی که سودش دو برابر شده فعالیتش را در خارج گسترش می‌دهد یا نه.",
    },
  },
];

// Append the new IDs instead of repurposing existing tasks. Saved attempts must
// continue to refer to the exact sentences that the learner originally saw.
export const placementTasks: CoachTask[] = pairs.flatMap((pair) => {
  const {
    language,
    skill,
    category,
    chunk,
    rule,
    whyFa,
    hintFa,
    promptFa,
    vocabulary,
  } = pair;
  const item = placementBank[language].find((t) => t.skill === skill)!;
  return (["study", "work"] as const).map((domain): CoachTask => {
    const scene = pair[domain];
    return {
      language,
      skill,
      category,
      chunk,
      rule,
      whyFa,
      hintFa,
      promptFa,
      id: [language, skill, domain].join("-"),
      domain,
      title: item.level + " · " + item.topic,
      impact: 2,
      ...scene,
      vocabulary: { ...vocabulary, example: scene.answer },
      wrongFa: "منظور احتمالی · " + scene.answerFa,
      errorType: skill === "idiom" && language === "de" ? "word" : "grammar",
    };
  });
});
