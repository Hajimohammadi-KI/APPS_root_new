// Kuratierte Pilotaufgaben. Die Bänder beschreiben die Übungskomplexität, kein gemessenes CEFR-Niveau.
// Jede Situation fordert das Zielmuster, ohne eine fertige Antwort vorzugeben.
export type OralLanguage = "en" | "de";
export type OralPrompt = { prompt: string; fa: string; model: string };
export type OralPattern = {
  id: string;
  band: "A1–A2" | "B1–B2" | "C1–C2";
  title: string;
  titleFa: string;
  cue: string;
  cueFa: string;
  prompts: readonly OralPrompt[];
};

export const oralPatterns: Record<
  OralLanguage,
  readonly [OralPattern, ...OralPattern[]]
> = {
  en: [
    {
      id: "en-present",
      band: "A1–A2",
      title: "Present simple: he / she + verb",
      titleFa: "حال ساده: فعل برای سوم شخص مفرد",
      cue: "For he, she or it, most affirmative present-simple verbs end in -s or -es.",
      cueFa:
        "در جملهٔ مثبت حال ساده برای he, she, it معمولاً به فعل s یا es اضافه می‌شود.",
      prompts: [
        {
          prompt:
            "Tell a friend what your sister does every morning. Use the verb work.",
          fa: "به دوستت بگو خواهرت هر صبح چه کار می‌کند. از فعل work استفاده کن.",
          model: "My sister works every morning.",
        },
        {
          prompt:
            "Describe your neighbour's weekend routine. Use the verb play.",
          fa: "با فعل play بگو همسایه‌ات آخر هفته چه کاری می‌کند.",
          model: "My neighbour plays tennis on Sundays.",
        },
        {
          prompt:
            "Tell a colleague how your manager travels to work. Use the verb go.",
          fa: "با فعل go بگو مدیرت چطور به محل کار می‌رود.",
          model: "My manager goes to work by train.",
        },
        {
          prompt:
            "Describe what a little child does after dinner. Use the verb watch.",
          fa: "با فعل watch دربارهٔ کاری که یک کودک بعد از شام می‌کند بگو.",
          model: "The child watches a cartoon after dinner.",
        },
      ],
    },
    {
      id: "en-past",
      band: "A1–A2",
      title: "Past simple: finished events",
      titleFa: "گذشتهٔ ساده: اتفاق پایان‌یافته",
      cue: "Use a past form for a completed event at a definite past time. Some verbs are irregular.",
      cueFa:
        "برای اتفاق پایان‌یافته با زمان مشخص در گذشته، از شکل گذشتهٔ فعل استفاده کن. بعضی فعل‌ها بی‌قاعده‌اند.",
      prompts: [
        {
          prompt: "Tell someone where you went yesterday. Mention a place.",
          fa: "بگو دیروز به چه مکانی رفتی.",
          model: "I went to the library yesterday.",
        },
        {
          prompt: "Tell a friend what you bought last weekend.",
          fa: "به دوستت بگو آخر هفتهٔ قبل چه چیزی خریدی.",
          model: "I bought a new book last weekend.",
        },
        {
          prompt: "Report a task you finished on Monday. Use finish.",
          fa: "با فعل finish بگو دوشنبه چه کاری تمام کردی.",
          model: "I finished the report on Monday.",
        },
        {
          prompt: "Explain whom you saw at the station last night.",
          fa: "بگو دیشب چه کسی را در ایستگاه دیدی.",
          model: "I saw my neighbour at the station last night.",
        },
      ],
    },
    {
      id: "en-condition",
      band: "B1–B2",
      title: "Second conditional",
      titleFa: "شرطی نوع دوم",
      cue: "For an imagined present or future situation, use if + past simple and would + base verb.",
      cueFa:
        "برای موقعیت فرضی حال یا آینده، در بخش if از گذشتهٔ ساده و در نتیجه از would و شکل پایهٔ فعل استفاده کن.",
      prompts: [
        {
          prompt:
            "Imagine you had an extra free afternoon. What would you do? Give a full conditional sentence.",
          fa: "فرض کن یک بعدازظهر وقت آزاد داشتی. با جملهٔ شرطی کامل بگو چه می‌کردی.",
          model: "If I had an extra afternoon, I would revise my notes.",
        },
        {
          prompt:
            "Imagine you could choose a new job. What would you look for?",
          fa: "فرض کن می‌توانستی شغل جدیدی انتخاب کنی؛ دنبال چه چیزی می‌گشتی؟",
          model:
            "If I could choose a new job, I would look for flexible hours.",
        },
        {
          prompt: "Imagine your team had a larger budget. Suggest an action.",
          fa: "فرض کن تیم بودجهٔ بیشتری داشت؛ پیشنهادی بده.",
          model:
            "If our team had a larger budget, we would buy better equipment.",
        },
        {
          prompt:
            "Imagine you lived nearer to the university. Explain what would change.",
          fa: "فرض کن نزدیک‌تر به دانشگاه زندگی می‌کردی؛ چه چیزی تغییر می‌کرد؟",
          model: "If I lived nearer to the university, I would walk to class.",
        },
      ],
    },
    {
      id: "en-perfect",
      band: "B1–B2",
      title: "Present perfect: unfinished situations",
      titleFa: "حال کامل: وضعیتی که ادامه دارد",
      cue: "For a situation that began in the past and continues now, use have/has + past participle, with since for a starting point or for for duration.",
      cueFa:
        "برای وضعیتی که از گذشته تا الان ادامه دارد، have/has + قسمت سوم فعل؛ since برای نقطهٔ شروع و for برای مدت.",
      prompts: [
        {
          prompt: "Say how long you have lived in your current town. Use for.",
          fa: "با for مدت زندگی‌ات در شهر فعلی را بگو.",
          model: "I have lived here for five years.",
        },
        {
          prompt:
            "Explain that a colleague started working here in June and still works here. Use since.",
          fa: "بگو همکارت از ژوئن تا الان اینجا کار می‌کند. از since استفاده کن.",
          model: "My colleague has worked here since June.",
        },
        {
          prompt: "Tell a friend how long you have known somebody. Use for.",
          fa: "با for بگو چند وقت است کسی را می‌شناسی.",
          model: "I have known her for ten years.",
        },
        {
          prompt:
            "Explain that an office has been closed from Monday until now. Use since.",
          fa: "با since توضیح بده دفتر از دوشنبه تاکنون بسته است.",
          model: "The office has been closed since Monday.",
        },
      ],
    },
    {
      id: "en-mixed",
      band: "C1–C2",
      title: "Mixed conditional: past cause, present effect",
      titleFa: "شرطی ترکیبی: علت گذشته و نتیجهٔ کنونی",
      cue: "Use if + past perfect for an unreal past cause and would + base form (bare infinitive) for its present consequence.",
      cueFa:
        "برای علت خلاف واقع در گذشته از if + گذشتهٔ کامل و برای نتیجهٔ اکنون از would + شکل پایهٔ فعل (بدون to) استفاده کن.",
      prompts: [
        {
          prompt:
            "You missed the train earlier and are late now. Imagine the opposite in one mixed conditional.",
          fa: "قبلاً قطار را از دست دادی و اکنون دیر کرده‌ای؛ خلاف واقع را در یک شرطی ترکیبی بگو.",
          model: "If I had caught the train, I would be on time now.",
        },
        {
          prompt:
            "You did not save a file yesterday and cannot open it now. Explain the unreal alternative.",
          fa: "دیروز فایل را ذخیره نکردی و اکنون نمی‌توانی بازش کنی؛ حالت خلاف واقع را بگو.",
          model:
            "If I had saved the file yesterday, I would be able to open it now.",
        },
        {
          prompt:
            "A team never trained its staff, and it is struggling now. Explain the alternative.",
          fa: "تیم کارکنان را آموزش نداده و اکنون مشکل دارد؛ حالت فرضی را بیان کن.",
          model:
            "If the team had trained its staff, it would not be struggling now.",
        },
        {
          prompt:
            "You did not study French at school and cannot speak it now. Imagine the alternative.",
          fa: "در مدرسه فرانسوی نخواندی و اکنون نمی‌توانی صحبت کنی؛ خلاف واقع را بیان کن.",
          model:
            "If I had studied French at school, I would be able to speak it now.",
        },
      ],
    },
    {
      id: "en-inversion",
      band: "C1–C2",
      title: "Inversion after a negative adverbial",
      titleFa: "وارونگی بعد از قید محدودکننده یا منفی",
      cue: "After never, rarely or not until in initial position, place the auxiliary before the subject. Add do/does/did when necessary.",
      cueFa:
        "با شروع جمله به never، rarely یا not until، فعل کمکی قبل از فاعل می‌آید؛ در صورت نیاز do/does/did اضافه می‌شود.",
      prompts: [
        {
          prompt:
            "Say that you have never witnessed such a convincing presentation. Begin with Never.",
          fa: "با Never شروع کن و بگو هرگز چنین ارائهٔ قانع‌کننده‌ای ندیده‌ای.",
          model: "Never have I witnessed such a convincing presentation.",
        },
        {
          prompt:
            "Say that a team rarely encounters such a useful dataset. Begin with Rarely.",
          fa: "با Rarely شروع کن و بگو تیم به ندرت با چنین دادهٔ مفیدی روبه‌رو می‌شود.",
          model: "Rarely does the team encounter such a useful dataset.",
        },
        {
          prompt:
            "Say that you understood the problem only after the lecture. Begin with Not until.",
          fa: "با Not until شروع کن و بگو فقط بعد از سخنرانی مسئله را فهمیدی.",
          model: "Not until after the lecture did I understand the problem.",
        },
        {
          prompt:
            "Say that you had never seen such a clear result before. Begin with Never.",
          fa: "با Never شروع کن و بگو قبلاً هرگز چنین نتیجهٔ روشنی ندیده بودی.",
          model: "Never had I seen such a clear result before.",
        },
      ],
    },
  ],
  de: [
    {
      id: "de-v2",
      band: "A1–A2",
      title: "Verbposition im Hauptsatz",
      titleFa: "جایگاه دوم فعل در جملهٔ اصلی",
      cue: "Im Aussagesatz steht das finite Verb an zweiter Satzgliedposition, auch nach einer Zeitangabe.",
      cueFa:
        "در جملهٔ خبری فعل صرف‌شده در جایگاه دوم اجزای جمله است؛ حتی پس از قید زمان.",
      prompts: [
        {
          prompt: "Sage, was du am Morgen machst. Beginne mit „Morgens“.",
          fa: "بگو صبح‌ها چه می‌کنی. با Morgens شروع کن.",
          model: "Morgens trinke ich Kaffee.",
        },
        {
          prompt: "Sage, wohin du morgen gehst. Beginne mit „Morgen“.",
          fa: "بگو فردا کجا می‌روی. با Morgen شروع کن.",
          model: "Morgen gehe ich zur Bibliothek.",
        },
        {
          prompt:
            "Sage, was du nach dem Kurs machst. Beginne mit „Nach dem Kurs“.",
          fa: "بگو بعد از کلاس چه می‌کنی. با Nach dem Kurs شروع کن.",
          model: "Nach dem Kurs kaufe ich ein.",
        },
        {
          prompt:
            "Sage, was du am Wochenende lernst. Beginne mit „Am Wochenende“.",
          fa: "بگو آخر هفته چه درسی می‌خوانی. با Am Wochenende شروع کن.",
          model: "Am Wochenende lerne ich Deutsch.",
        },
      ],
    },
    {
      id: "de-dativ",
      band: "A1–A2",
      title: "Dativ und Akkusativ nach geben",
      titleFa: "داتیو و آکوزاتیو پس از geben",
      cue: "Bei geben steht die empfangende Person im Dativ; das Gegebene steht im Akkusativ.",
      cueFa:
        "با فعل geben دریافت‌کننده داتیو و چیزی که داده می‌شود آکوزاتیو است.",
      prompts: [
        {
          prompt: "Sage, dass du (der Freund) (das Buch) gibst.",
          fa: "با geben بگو کتاب را به دوستت می‌دهی: der Freund / das Buch.",
          model: "Ich gebe dem Freund das Buch.",
        },
        {
          prompt: "Sage, dass du (die Frau) (der Schlüssel) gibst.",
          fa: "بگو کلید را به آن زن می‌دهی: die Frau / der Schlüssel.",
          model: "Ich gebe der Frau den Schlüssel.",
        },
        {
          prompt: "Sage, dass du (das Kind) (der Apfel) gibst.",
          fa: "بگو سیب را به کودک می‌دهی: das Kind / der Apfel.",
          model: "Ich gebe dem Kind den Apfel.",
        },
        {
          prompt: "Sage, dass du (die Kinder) (die Hefte) gibst.",
          fa: "بگو دفترها را به کودکان می‌دهی: die Kinder / die Hefte.",
          model: "Ich gebe den Kindern die Hefte.",
        },
      ],
    },
    {
      id: "de-nebensatz",
      band: "B1–B2",
      title: "Nebensatz mit weil",
      titleFa: "جملهٔ وابسته با weil",
      cue: "In diesen weil-Sätzen steht das finite Verb am Ende. Der Hauptsatz behält seine Verbposition.",
      cueFa:
        "در این نمونه‌های جملهٔ وابسته با weil فعل صرف‌شده در انتها می‌آید؛ جایگاه فعل جملهٔ اصلی حفظ می‌شود.",
      prompts: [
        {
          prompt:
            "Begründe mit „weil“, warum du heute nicht zum Kurs kommen kannst.",
          fa: "با weil دلیل اینکه امروز نمی‌توانی به کلاس بیایی بیان کن.",
          model:
            "Ich kann heute nicht zum Kurs kommen, weil ich arbeiten muss.",
        },
        {
          prompt:
            "Begründe mit „weil“, warum dein Kollege das Treffen verschiebt.",
          fa: "با weil دلیل جابه‌جایی جلسه توسط همکارت را بیان کن.",
          model:
            "Mein Kollege verschiebt das Treffen, weil er einen Termin hat.",
        },
        {
          prompt:
            "Erkläre mit „weil“, warum du gestern zu Hause geblieben bist.",
          fa: "با weil دلیل اینکه دیروز خانه ماندی را بگو.",
          model:
            "Ich bin gestern zu Hause geblieben, weil es stark geregnet hat.",
        },
        {
          prompt:
            "Erkläre mit „weil“, warum ein Projekt anders geplant werden muss.",
          fa: "با weil توضیح بده چرا باید پروژه جور دیگری برنامه‌ریزی شود.",
          model:
            "Das Projekt muss anders geplant werden, weil uns Daten fehlen.",
        },
      ],
    },
    {
      id: "de-adjektiv",
      band: "B1–B2",
      title: "Adjektivendungen im Dativ",
      titleFa: "پایانهٔ صفت در داتیو",
      cue: "Nach dem bestimmten oder einem possessiven Artikel steht das attributive Adjektiv im Dativ auf -en.",
      cueFa:
        "در داتیو بعد از آرتیکل معین یا ملکی، صفت وابسته پسوند en می‌گیرد.",
      prompts: [
        {
          prompt:
            "Berichte von einem Gespräch mit (der neue Kollege). Nutze „mit“.",
          fa: "با mit دربارهٔ صحبت با همکار جدید بگو: der neue Kollege.",
          model: "Ich habe mit dem neuen Kollegen gesprochen.",
        },
        {
          prompt: "Beschreibe eine Reise mit (meine beste Freundin).",
          fa: "سفر با بهترین دوستت را توصیف کن: meine beste Freundin.",
          model: "Ich reise mit meiner besten Freundin.",
        },
        {
          prompt: "Sage, dass du mit (das neue Programm) arbeitest.",
          fa: "بگو با برنامهٔ جدید کار می‌کنی: das neue Programm.",
          model: "Ich arbeite mit dem neuen Programm.",
        },
        {
          prompt: "Erzähle von einem Spaziergang mit (meine kleinen Kinder).",
          fa: "از گردش با کودکان کوچکت بگو: meine kleinen Kinder.",
          model: "Ich gehe mit meinen kleinen Kindern spazieren.",
        },
      ],
    },
    {
      id: "de-konjunktiv",
      band: "C1–C2",
      title: "Konjunktiv II der Vergangenheit",
      titleFa: "وجه التزامی دوم در گذشته",
      cue: "Für eine nicht eingetretene Vergangenheit verwende hätte/wäre + Partizip II. Im wenn-Satz steht hätte/wäre am Ende.",
      cueFa:
        "برای گذشتهٔ خلاف واقع از hätte/wäre + اسم مفعول استفاده کن؛ در جملهٔ wenn فعل صرف‌شده آخر می‌آید.",
      prompts: [
        {
          prompt:
            "Du hast den Zug verpasst. Beschreibe mit „wenn“, wie du rechtzeitig angekommen wärst.",
          fa: "قطار را از دست دادی. با wenn خلاف واقع را بگو تا به‌موقع رسیدن را بیان کنی.",
          model:
            "Wenn ich den Zug erreicht hätte, wäre ich rechtzeitig angekommen.",
        },
        {
          prompt:
            "Die Daten wurden nicht gesichert. Erkläre mit „wenn“, wie der Verlust vermeidbar gewesen wäre.",
          fa: "داده‌ها ذخیره نشدند. با wenn بگو چطور می‌شد از دست رفتنشان جلوگیری کرد.",
          model:
            "Wenn wir die Daten gesichert hätten, hätten wir den Verlust vermeiden können.",
        },
        {
          prompt:
            "Du hast eine Frist übersehen. Beschreibe eine nicht eingetretene Alternative mit „wenn“.",
          fa: "مهلت را از دست دادی. یک حالت خلاف واقع با wenn بیان کن.",
          model:
            "Wenn ich die Frist notiert hätte, hätte ich den Antrag rechtzeitig gestellt.",
        },
        {
          prompt:
            "Die Gruppe hat zu spät angefangen. Beschreibe mit „wenn“ das mögliche frühere Ende.",
          fa: "گروه دیر شروع کرد. با wenn پایان زودتر را به شکل فرضی بیان کن.",
          model:
            "Wenn die Gruppe früher angefangen hätte, wäre sie früher fertig geworden.",
        },
      ],
    },
    {
      id: "de-konjunktiv1",
      band: "C1–C2",
      title: "Indirekte Rede: Konjunktiv I",
      titleFa: "نقل قول غیرمستقیم: وجه التزامی اول",
      cue: "In neutraler indirekter Rede kennzeichnet der Konjunktiv I die fremde Aussage; besonders deutlich sind sei, habe und werde. Das ist eine mögliche Form, keine Pflicht für jede Alltagssituation.",
      cueFa:
        "در نقل قول غیرمستقیم رسمی، Konjunktiv I گفتهٔ شخص دیگری را مشخص می‌کند؛ مانند sei، habe و werde. در هر موقعیت روزمره اجباری نیست.",
      prompts: [
        {
          prompt:
            "Die Sprecherin sagt: „Ich bin mit dem Ergebnis zufrieden.“ Gib die Aussage im Konjunktiv I wieder.",
          fa: "گفتهٔ سخنگو را با Konjunktiv I نقل کن: «من از نتیجه راضی هستم.»",
          model: "Die Sprecherin sagt, sie sei mit dem Ergebnis zufrieden.",
        },
        {
          prompt:
            "Der Forscher sagt: „Ich habe neue Daten gesammelt.“ Berichte im Konjunktiv I.",
          fa: "گفتهٔ پژوهشگر را با Konjunktiv I نقل کن: «داده‌های تازه جمع کرده‌ام.»",
          model: "Der Forscher sagt, er habe neue Daten gesammelt.",
        },
        {
          prompt:
            "Die Leiterin erklärt: „Ich werde den Plan ändern.“ Berichte im Konjunktiv I.",
          fa: "گفتهٔ مدیر را با Konjunktiv I نقل کن: «برنامه را تغییر خواهم داد.»",
          model: "Die Leiterin erklärt, sie werde den Plan ändern.",
        },
        {
          prompt:
            "Der Zeuge sagt: „Ich bin um acht Uhr angekommen.“ Berichte im Konjunktiv I.",
          fa: "گفتهٔ شاهد را با Konjunktiv I نقل کن: «ساعت هشت رسیده‌ام.»",
          model: "Der Zeuge sagt, er sei um acht Uhr angekommen.",
        },
      ],
    },
  ],
};
