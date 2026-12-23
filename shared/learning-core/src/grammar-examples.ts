import { normalizeText } from "./text";

export type GraphContext = "study" | "thesis" | "work" | "everyday";
export type GraphSkill = "agreement" | "modal" | "order" | "case";

type ParallelText = { de: string; en: string; fa: string };
type Practice = {
  models: readonly [ParallelText, ParallelText];
  prompt: ParallelText;
};

// Keep each gloss with the sentence it translates. These fictional situations
// supply context without embedding a learner profile or quoting their draft.
const situations: Record<GraphContext, Record<GraphSkill, Practice>> = {
  study: {
    agreement: {
      models: [
        {
          de: "Das Sprachmodell erkennt Namen im Text.",
          en: "The language model identifies names in the text.",
          fa: "مدل زبانی نام‌ها را در متن تشخیص می‌دهد.",
        },
        {
          de: "Zwei Programme liefern unterschiedliche Ergebnisse.",
          en: "Two programs produce different results.",
          fa: "دو برنامه نتایج متفاوتی تولید می‌کنند.",
        },
      ],
      prompt: {
        de: "Beschreibe, was zwei Modelle in einem Satz erkennen.",
        en: "Describe what two models identify in a sentence.",
        fa: "بگو دو مدل در یک جمله چه چیزهایی را تشخیص می‌دهند.",
      },
    },
    modal: {
      models: [
        {
          de: "In der mündlichen Prüfung muss ich den Algorithmus erklären.",
          en: "I must explain the algorithm in the oral exam.",
          fa: "در امتحان شفاهی باید الگوریتم را توضیح بدهم.",
        },
        {
          de: "Wir können die Daten mit einem Diagramm darstellen.",
          en: "We can show the data in a chart.",
          fa: "می‌توانیم داده‌ها را در یک نمودار نشان بدهیم.",
        },
      ],
      prompt: {
        de: "Sag mit einem Modalverb, was du für das Statistikseminar vorbereiten musst.",
        en: "Use a modal verb to say what you need to prepare for the statistics seminar.",
        fa: "با یک فعل وجهی بگو برای سمینار آمار چه چیزی باید آماده کنی.",
      },
    },
    order: {
      models: [
        {
          de: "Weißt du, wann die mündliche Prüfung beginnt?",
          en: "Do you know when the oral exam starts?",
          fa: "می‌دانی امتحان شفاهی چه ساعتی شروع می‌شود؟",
        },
        {
          de: "Ich frage mich, wie das Modell die Wörter gruppiert.",
          en: "I wonder how the model groups the words.",
          fa: "برایم سؤال است که مدل چطور واژه‌ها را گروه‌بندی می‌کند.",
        },
      ],
      prompt: {
        de: "Frag indirekt nach dem Raum für die nächste Vorlesung.",
        en: "Ask indirectly where the next lecture will be held.",
        fa: "غیرمستقیم بپرس جلسهٔ بعدی درس در کدام کلاس برگزار می‌شود.",
      },
    },
    case: {
      models: [
        {
          de: "Meine Lernpartnerin übt mit mir für die Prüfung.",
          en: "My study partner practises for the exam with me.",
          fa: "هم‌درسم برای امتحان با من تمرین می‌کند.",
        },
        {
          de: "Ich zeige ihr den Fehler im Code.",
          en: "I show her the bug in the code.",
          fa: "اشکال کد را به او نشان می‌دهم.",
        },
      ],
      prompt: {
        de: "Sag mit einem Pronomen, wem du bei der Programmieraufgabe hilfst.",
        en: "Use a pronoun to say who you are helping with the coding assignment.",
        fa: "با یک ضمیر بگو در تمرین برنامه‌نویسی به چه کسی کمک می‌کنی.",
      },
    },
  },
  thesis: {
    agreement: {
      models: [
        {
          de: "Ein Knoten im Wissensgraphen steht für eine Person.",
          en: "One node in the knowledge graph represents a person.",
          fa: "یک گره در گراف دانش نشان‌دهندهٔ یک شخص است.",
        },
        {
          de: "Zwei Quellen nennen unterschiedliche Jahreszahlen.",
          en: "Two sources give different years.",
          fa: "دو منبع سال‌های متفاوتی را ذکر می‌کنند.",
        },
      ],
      prompt: {
        de: "Erkläre, was die beiden Kanten in deinem Beispiel verbinden.",
        en: "Explain what the two edges in your example connect.",
        fa: "توضیح بده دو یال در مثالت چه چیزهایی را به هم وصل می‌کنند.",
      },
    },
    modal: {
      models: [
        {
          de: "Ich muss beide Datumsangaben im Originaltext prüfen.",
          en: "I must check both dates in the original text.",
          fa: "باید هر دو تاریخ را در متن اصلی بررسی کنم.",
        },
        {
          de: "Wir können den Konflikt am Wissensgraphen erklären.",
          en: "We can explain the conflict using the knowledge graph.",
          fa: "می‌توانیم تعارض را با کمک گراف دانش توضیح بدهیم.",
        },
      ],
      prompt: {
        de: "Sag deiner Betreuungsperson mit einem Modalverb, wie du die Methode testen kannst.",
        en: "Use a modal verb to tell your supervisor how you could test the method.",
        fa: "با یک فعل وجهی به استاد راهنما بگو چطور می‌توانی روش را آزمایش کنی.",
      },
    },
    order: {
      models: [
        {
          de: "Meine Betreuerin fragt, warum ich diese Methode gewählt habe.",
          en: "My supervisor asks why I chose this method.",
          fa: "استاد راهنمایم می‌پرسد چرا این روش را انتخاب کردم.",
        },
        {
          de: "Ich möchte wissen, ob die Aussagen einander widersprechen.",
          en: "I want to know whether the statements contradict each other.",
          fa: "می‌خواهم بدانم آیا این گزاره‌ها با هم تعارض دارند.",
        },
      ],
      prompt: {
        de: "Frag indirekt, welche Quelle das Startdatum belegt.",
        en: "Ask indirectly which source supports the start date.",
        fa: "غیرمستقیم بپرس کدام منبع تاریخ شروع را تأیید می‌کند.",
      },
    },
    case: {
      models: [
        {
          de: "Meine Betreuerin zeigt mir den Wissensgraphen.",
          en: "My supervisor shows me the knowledge graph.",
          fa: "استاد راهنمایم گراف دانش را به من نشان می‌دهد.",
        },
        {
          de: "Sie stellt mir eine Frage zur Auswertung.",
          en: "She asks me a question about the analysis.",
          fa: "او دربارهٔ تحلیل نتایج از من سؤال می‌کند.",
        },
      ],
      prompt: {
        de: "Deine Betreuerin bittet um ein Beispiel. Sag mit einem Pronomen, was du ihr schickst.",
        en: "Your supervisor asks for an example. Use a pronoun to say what you send her.",
        fa: "استاد راهنما یک مثال می‌خواهد. با یک ضمیر بگو چه چیزی برایش می‌فرستی.",
      },
    },
  },
  work: {
    agreement: {
      models: [
        {
          de: "Meine Kollegin findet einen Fehler im Code.",
          en: "My colleague finds a bug in the code.",
          fa: "همکارم یک اشکال در کد پیدا می‌کند.",
        },
        {
          de: "Zwei Entwickler prüfen die neue Version.",
          en: "Two developers check the new version.",
          fa: "دو برنامه‌نویس نسخهٔ جدید را بررسی می‌کنند.",
        },
      ],
      prompt: {
        de: "Sag im Vorstellungsgespräch, was zwei Entwickler vor der Freigabe prüfen.",
        en: "In a job interview, describe what two developers check before a release.",
        fa: "در مصاحبهٔ شغلی بگو دو برنامه‌نویس پیش از انتشار چه چیزی را بررسی می‌کنند.",
      },
    },
    modal: {
      models: [
        {
          de: "Ich kann den Fehler im Teammeeting vorführen.",
          en: "I can demonstrate the bug at the team meeting.",
          fa: "می‌توانم اشکال برنامه را در جلسهٔ تیم نشان بدهم.",
        },
        {
          de: "Wir müssen die neue Version noch testen.",
          en: "We must still test the new version.",
          fa: "هنوز باید نسخهٔ جدید را آزمایش کنیم.",
        },
      ],
      prompt: {
        de: "Sag mit einem Modalverb, was du bis Freitag liefern kannst.",
        en: "Use a modal verb to say what you can deliver by Friday.",
        fa: "با یک فعل وجهی بگو تا جمعه چه چیزی می‌توانی تحویل بدهی.",
      },
    },
    order: {
      models: [
        {
          de: "Können Sie mir sagen, wie die Einarbeitung abläuft?",
          en: "Can you tell me how the onboarding process works?",
          fa: "می‌توانید بگویید دورهٔ آشنایی با کار چطور پیش می‌رود؟",
        },
        {
          de: "Ich weiß jetzt, warum der Test fehlschlägt.",
          en: "I now know why the test fails.",
          fa: "حالا می‌دانم چرا آزمون ناموفق است.",
        },
      ],
      prompt: {
        de: "Frag im Vorstellungsgespräch indirekt nach dem Starttermin.",
        en: "In a job interview, ask indirectly when the job starts.",
        fa: "در مصاحبهٔ شغلی غیرمستقیم بپرس کار از چه تاریخی شروع می‌شود.",
      },
    },
    case: {
      models: [
        {
          de: "Ich schicke ihm den Testbericht.",
          en: "I send him the test report.",
          fa: "گزارش آزمون را برایش می‌فرستم.",
        },
        {
          de: "Unsere Kollegin bespricht den Fehler mit uns.",
          en: "Our colleague discusses the bug with us.",
          fa: "همکارمان دربارهٔ اشکال برنامه با ما صحبت می‌کند.",
        },
      ],
      prompt: {
        de: "Sag mit einem Pronomen, wem du den neuen Code zeigst.",
        en: "Use a pronoun to say who you show the new code to.",
        fa: "با یک ضمیر بگو کد جدید را به چه کسی نشان می‌دهی.",
      },
    },
  },
  everyday: {
    agreement: {
      models: [
        {
          de: "Der Bus zur Uni kommt heute später.",
          en: "The bus to campus is running late today.",
          fa: "اتوبوس دانشگاه امروز دیرتر می‌رسد.",
        },
        {
          de: "Zwei Züge fahren gleichzeitig ab.",
          en: "Two trains leave at the same time.",
          fa: "دو قطار هم‌زمان حرکت می‌کنند.",
        },
      ],
      prompt: {
        de: "Sag, wo die beiden Busse zum Bahnhof halten.",
        en: "Say where the two buses to the station stop.",
        fa: "بگو دو اتوبوسی که به ایستگاه قطار می‌روند کجا توقف می‌کنند.",
      },
    },
    modal: {
      models: [
        {
          de: "Ich muss am Bahnhof umsteigen.",
          en: "I must change trains at the station.",
          fa: "باید در ایستگاه قطارم را عوض کنم.",
        },
        {
          de: "Kann ich hier eine Fahrkarte kaufen?",
          en: "Can I buy a ticket here?",
          fa: "می‌توانم اینجا بلیت بخرم؟",
        },
      ],
      prompt: {
        de: "Frag mit einem Modalverb, ob du mit Karte bezahlen kannst.",
        en: "Use a modal verb to ask if you can pay by card.",
        fa: "با یک فعل وجهی بپرس آیا می‌توانی با کارت پرداخت کنی.",
      },
    },
    order: {
      models: [
        {
          de: "Weißt du, wo der Bus zur Uni hält?",
          en: "Do you know where the bus to campus stops?",
          fa: "می‌دانی اتوبوس دانشگاه کجا توقف می‌کند؟",
        },
        {
          de: "Können Sie mir sagen, wann der nächste Zug abfährt?",
          en: "Can you tell me when the next train leaves?",
          fa: "می‌توانید بگویید قطار بعدی چه ساعتی حرکت می‌کند؟",
        },
      ],
      prompt: {
        de: "Frag indirekt nach dem Preis einer Tageskarte.",
        en: "Ask indirectly how much a day ticket costs.",
        fa: "غیرمستقیم بپرس بلیت روزانه چقدر هزینه دارد.",
      },
    },
    case: {
      models: [
        {
          de: "Der Fahrer zeigt mir den Fahrplan.",
          en: "The driver shows me the timetable.",
          fa: "راننده جدول حرکت را به من نشان می‌دهد.",
        },
        {
          de: "Ich warte am Bahnhof auf sie.",
          en: "I wait for her at the station.",
          fa: "در ایستگاه منتظرش می‌مانم.",
        },
      ],
      prompt: {
        de: "Sag mit einem Pronomen, für wen du eine Fahrkarte kaufst.",
        en: "Use a pronoun to say who you are buying a ticket for.",
        fa: "با یک ضمیر بگو برای چه کسی بلیت می‌خری.",
      },
    },
  },
};

export function grammarExample(
  language: "de" | "en",
  skill: GraphSkill,
  context: GraphContext,
  support: "fa" | "en" | "de",
  avoid: string,
): { example: string; meaningFa: string; followup: string } {
  const { models, prompt } = situations[context][skill];
  // The learner should transfer a structure, not reread their correction.
  // Folding case and punctuation is only for picking an example, never grading.
  const key = (text: string) =>
    normalizeText(text)
      .toUpperCase()
      .replace(/[.!?]+$/u, "");
  const chosen = key(avoid).includes(key(models[0][language]))
    ? models[1]
    : models[0];
  return {
    example: chosen[language],
    meaningFa: chosen.fa,
    followup: prompt[support],
  };
}
