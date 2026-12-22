// Advisory open-writing edits only. Capture 1 is the editable span. Keep
// evidence such as the object and the end of the clause outside that span.
import type { Rule } from "./revision-patterns";

const swap = (words: string) => words.split(" ").reverse().join(" ");
const replaceForm = (forms: Record<string, string>) => (verb: string) =>
  forms[verb] ?? verb;

export const englishSentences: Rule[] = [
  [
    /^(?:I|We|They|You) (very)(?= like (?:it|you|this|that|my|the|your|our|these|those|music|reading|swimming)\b)/du,
    "veryLike",
    "Use really before like to say how much you like something.",
    () => "really",
    "برای نشان دادن شدت علاقه، پیش از فعل like از really استفاده کن.",
  ],
  [
    /\b(?:know|ask|wonder|tell me) (?:when|where) (does the (?:bus|train|flight|plane|class|film|meeting) (?:leave|arrive|start|end|stop|begin))$/du,
    "indirectSchedule",
    "In an indirect question put the subject before the verb and drop does.",
    (s) => s.slice(5) + "s",
    "در پرسش غیرمستقیم، فاعل را پیش از فعل بیاور. اینجا با حذف does، فعل اصلی s می‌گیرد.",
  ],
  [
    /^(?:I|We|They|You|He|She) (do|does|did)(?= (?:a (?:big |small |serious )?mistake|mistakes)(?: (?:yesterday|at work|in class|in the test|again))?$)/du,
    "makeMistake",
    "The usual expression is make a mistake.",
    replaceForm({ do: "make", does: "makes", did: "made" }),
    "برای «اشتباه کردن» از make a mistake استفاده کن. گذشتهٔ make می‌شود made.",
  ],
  [
    /^(?:I|We|They|You|He|She) (make|makes|made)(?= (?:my|our|their|your|his|her|the) homework(?: (?:yesterday|every day|after school|last night|at home))?$)/du,
    "doHomework",
    "Use do with homework when you mean completing the work.",
    replaceForm({ make: "do", makes: "does", made: "did" }),
    "برای انجام تکالیف از do homework استفاده کن. برای he و she در زمان حال، شکل فعل does است.",
  ],
  [
    /^(?:I|We|They|You|He|She) (make|makes|made)(?= (?:a question|questions) (?:in class|during the meeting|in the meeting|at the end of the lesson)$)/du,
    "askQuestion",
    "Use ask a question when asking for information.",
    replaceForm({ make: "ask", makes: "asks", made: "asked" }),
    "وقتی منظورت پرسیدن است، از ask a question استفاده کن.",
  ],
  [
    /^(?:I|We|They|You|He|She) (wait|waits|waited|(?:am|are|is|was|were) waiting)(?= (?:the|a|my|our|his|her) (?:bus|train|taxi|flight|friend|sister|brother)(?: (?:outside|at the station|at the bus stop))?$)/du,
    "waitForObject",
    "Use wait for with the person or thing you are expecting.",
    (s) => s + " for",
    "وقتی منتظر کسی یا چیزی هستی، بعد از wait حرف اضافهٔ for را بیاور.",
  ],
  [
    /\bbecause (?:I|he|she|it|we|you|they) ((?:sick|ill|tired|cold|hungry|late|busy|afraid) (?:was|were|am|is|are))$/du,
    "becauseOrder",
    "After because, the subject comes before be and the adjective follows be.",
    swap,
    "بعد از because ترتیب عادی جمله را نگه دار. فعل be بین فاعل و صفت می‌آید.",
  ],
  [
    /\b(because of)(?= (?:I|he|she|it|we|you|they) (?:was|were|am|is|are) (?:very |too )?(?:sick|ill|tired|cold|hungry|late|busy|afraid|raining|snowing)$)/du,
    "becauseClause",
    "Use because before a clause with its own subject and verb. Use because of before a noun phrase.",
    () => "because",
    "قبل از جمله‌ای که فاعل و فعل دارد because می‌آید. قبل از گروه اسمی مانند the rain از because of استفاده کن.",
  ],
  [
    /^(?:I|We|You|They|He|She) (?:know|knows|knew|don't know|doesn't know|didn't know) (how)(?= (?:swim|drive|cook|ski|dance|read|ride a bike|play (?:chess|the (?:piano|guitar))|speak (?:English|German))$)/du,
    "knowSkill",
    "Use know how to plus a base verb to describe a skill.",
    () => "how to",
    "برای بیان بلد بودن یک مهارت از know how to و شکل سادهٔ فعل استفاده کن.",
  ],
  [
    /^(?:I|We|You|They|He|She) (?:know|knows|knew|don't know|doesn't know|didn't know) how (swimming|driving|cooking|dancing|reading|skiing)$/du,
    "knowSkillForm",
    "For a skill, use how to and the base form.",
    (s) =>
      "to " +
      (
        {
          swimming: "swim",
          driving: "drive",
          cooking: "cook",
          dancing: "dance",
          reading: "read",
          skiing: "ski",
        } as Record<string, string>
      )[s],
    "وقتی دربارهٔ یک مهارت حرف می‌زنی، بعد از how از to و شکل سادهٔ فعل استفاده کن.",
  ],
  [
    /^((I|He|She|We|They) (?:introduced|introduce|introduces))(?= to (?:my|his|her|our|their|the) (?:new )?(?:classmates|colleagues|team|neighbors|neighbours|friends|teacher|class)$)/du,
    "introduceSelf",
    "To say who you are, use a reflexive pronoun after introduce.",
    (s, m) =>
      s +
      " " +
      (
        {
          I: "myself",
          He: "himself",
          She: "herself",
          We: "ourselves",
          They: "themselves",
        } as Record<string, string>
      )[m[2]!],
    "برای معرفی خودت، بعد از introduce ضمیر انعکاسی متناسب با فاعل را بیاور.",
  ],
  [
    /^(?:I|You|He|She|We|They) (?:must|should|can|could|may|might|will|would) (to (?:go|come|leave|work|study|speak|learn|wait|call|read|write|play|be|help|finish|take|see|buy|stay|do))(?= |$)/du,
    "modalBaseEn",
    "Use the base verb directly after this modal.",
    (s) => s.slice(3),
    "بعد از این فعل وجهی، شکل سادهٔ فعل را بدون to بیاور.",
  ],
  [
    /^(?:There (?:was|is|will be)|We (?:had|have|expect)|They (?:had|expect)) (strong)(?= rain(?: (?:today|tomorrow|last night|yesterday|this morning|all day|tonight|in the forecast))?$)/du,
    "heavyRain",
    "Heavy rain is the usual wording for intense rainfall.",
    () => "heavy",
    "برای «باران شدید» ترکیب heavy rain طبیعی‌تر است.",
  ],
  [
    /^(?:It (?:rains|rained|is raining|was raining)) (strongly)(?= (?:today|yesterday|last night|this morning|outside|all day)$|$)/du,
    "rainHeavily",
    "Use heavily to describe how hard it rains.",
    () => "heavily",
    "برای توصیف شدت بارش، قید heavily کنار فعل rain طبیعی‌تر است.",
  ],
];

// Require a known topic after "für" to avoid turning the transitive form
// (jemanden für etwas interessieren) into a claim about the speaker.
const interestTopic =
  "(?:Musik|Sport|Kunst|Politik|Geschichte|Mathematik|Literatur|Sprachen|Technik|Medizin|Fotografie|Informatik|Statistik|Datenanalyse|Sprachverarbeitung|Wissensgraphen|Algorithmen|maschinelles Lernen|künstliche Intelligenz|neuronale Netze|Machine Learning|Natural Language Processing)";
// The subject starts each editable span, even when the verb form is
// constrained separately for each person.
const deReflexive = (s: string) =>
  s +
  " " +
  (
    {
      Ich: "mich",
      Du: "dich",
      Er: "sich",
      Sie: "sich",
      Wir: "uns",
      Ihr: "euch",
    } as Record<string, string>
  )[s.split(" ")[0]!];
const moveFirstToEnd = (phrase: string) => {
  const [verb, ...rest] = phrase.split(" ");
  return [...rest, verb].join(" ");
};
const machen = (infinitive: string, stem: string) => (v: string) =>
  v === "machen"
    ? infinitive
    : v === "machst"
      ? stem + "st"
      : v === "macht"
        ? stem + "t"
        : infinitive.slice(0, -1);

export const germanSentences: Rule[] = [
  [
    /^(?:Ich|Du|Er|Sie|Wir|Ihr) (bin|bist|ist|sind|seid)(?= (?:großen )?(?:Hunger|Durst)$)/du,
    "hungerDe",
    "Man hat Hunger oder Durst.",
    replaceForm({
      bin: "habe",
      bist: "hast",
      ist: "hat",
      sind: "haben",
      seid: "habt",
    }),
    "در آلمانی برای گرسنگی و تشنگی با اسم‌های Hunger و Durst از فعل haben استفاده کن.",
  ],
  [
    /^(?:Ich|Du|Er|Sie|Wir) (mache|machst|macht|machen)(?= (?:eine|die|meine|unsere) (?:wichtige |schwere |schwierige )?Entscheidung$)/du,
    "decideDe",
    "Die übliche Verbindung ist eine Entscheidung treffen.",
    machen("treffen", "triff"),
    "برای «تصمیم گرفتن» از eine Entscheidung treffen استفاده کن.",
  ],
  [
    /^(?:Ich|Du|Er|Sie|Wir|Ihr) (mache|machst|macht|machen)(?= (?:eine (?:kurze )?Frage|Fragen)(?: (?:im Kurs|im Unterricht))?$)/du,
    "askDe",
    "Wenn du etwas wissen möchtest, stellst du eine Frage.",
    machen("stellen", "stell"),
    "برای «سؤال پرسیدن» از eine Frage stellen استفاده کن.",
  ],
  [
    /^(?:Ich|Du|Er|Sie|Wir|Ihr) (mache|machst|macht|machen)(?= ein (?:langes |kurzes )?Gespräch(?: mit (?:ihm|ihr|dir|dem Lehrer|der Lehrerin))?$)/du,
    "talkDe",
    "Die übliche Verbindung ist ein Gespräch führen.",
    machen("führen", "führ"),
    "برای «گفت‌وگو کردن» از ein Gespräch führen استفاده کن.",
  ],
  [
    /^(?:Ich warte|Du wartest|Er wartet|Sie wartet|Wir warten|Sie warten) (an der (?:Bushaltestelle|Haltestelle)|am (?:Bahnsteig|Bahnhof))(?= (?:den (?:nächsten )?(?:Bus|Zug)|die (?:Bahn|Straßenbahn))$)/du,
    "waitAtStop",
    "Wenn du auf die Ankunft wartest, heißt es auf den Bus oder auf den Zug warten.",
    (s) => s + " auf",
    "اگر منظورت منتظر رسیدن وسیله بودن است، از warten auf با حالت آکوزاتیو استفاده کن.",
  ],
  [
    /^(?:Ich denke|Du denkst|Wir denken|Er denkt|Sie denkt|Sie denken) (dich|mich|ihn|sie|uns|euch)$/du,
    "thinkOf",
    "Wenn du jemanden im Sinn hast, heißt es an jemanden denken.",
    (s) => "an " + s,
    "اگر منظورت به کسی فکر کردن است، از an همراه با ضمیر آکوزاتیو استفاده کن.",
  ],
  [
    new RegExp(
      "^(?:Ich interessiere mich|Du interessierst dich|Wir interessieren uns|Er interessiert sich|Sie interessiert sich|Sie interessieren sich|Ihr interessiert euch) (" +
        interestTopic +
        ")$",
      "du",
    ),
    "interestObject",
    "Es heißt sich für etwas interessieren.",
    (s) => "für " + s,
    "در عبارت sich für etwas interessieren، موضوع علاقه بعد از für می‌آید.",
  ],
  [
    /(?:^Weil|, weil) (?:ich|du|er|sie|wir|ihr) ((?:muss|musst|müssen|müsst|kann|kannst|können|könnt|will|willst|wollen|wollt|soll|sollst|sollen|sollt|darf|darfst|dürfen|dürft|möchte|möchtest|möchten|möchtet) (?:heute |morgen |später |bald )?(?:in [A-ZÄÖÜ][a-zäöüß]{2,23}|in der Stadt|nach Hause|nach [A-ZÄÖÜ][a-zäöüß]{2,23}|zur Schule|zur Arbeit|Deutsch|Englisch) (?:arbeiten|wohnen|leben|studieren|fahren|gehen|lernen|sprechen|bleiben|reisen|ziehen))(?=, |$)/du,
    "weilPlace",
    "Im geschriebenen Standardsatz mit weil steht das Modalverb hier nach dem Infinitiv.",
    moveFirstToEnd,
    "در جملهٔ پیرو با weil در آلمانی نوشتاری، فعل وجهی صرف‌شده را بعد از مصدر، در پایان جملهٔ پیرو بیاور.",
  ],
  [
    /^(?:Ich|Du|Er|Sie|Wir|Ihr) (weiß|weißt|wissen|wisst)(?= (?:diesen Mann|diese Frau|dieses Kind|diese Leute|meinen Lehrer|meine Lehrerin|deinen Bruder|deine Schwester|ihn|dich|euch)(?: (?:gut|persönlich|schon lange|seit Jahren))?$)/du,
    "knowPerson",
    "Für die Bekanntschaft mit einer Person verwendet man kennen.",
    (v, m) =>
      v === "weiß"
        ? m[0].startsWith("Ich ")
          ? "kenne"
          : "kennt"
        : v === "weißt"
          ? "kennst"
          : v === "wissen"
            ? "kennen"
            : "kennt",
    "برای آشنایی با یک شخص از kennen استفاده کن. برای دانستن یک واقعیت wissen به کار می‌رود.",
  ],
  [
    /^(Ich kenne|Du kennst|Er kennt|Sie kennt|Wir kennen|Sie kennen|Ihr kennt)(?= (?:nicht, (?:wo|wann|wie|warum|ob) |noch nicht, (?:wo|wann|wie|warum|ob) )\p{L}|, (?:dass|wo|wann|wie|warum|ob) \p{L})/du,
    "knowFact",
    "Vor einem Inhaltssatz oder einer indirekten Frage passt hier wissen.",
    (s) =>
      s.replace(/kenn(?:e|st|t|en)$/u, (v) =>
        v === "kennst"
          ? "weißt"
          : v === "kennen"
            ? "wissen"
            : s.startsWith("Ihr ")
              ? "wisst"
              : "weiß",
      ),
    "برای دانستن یک واقعیت یا پاسخ یک پرسش، اینجا از wissen استفاده کن.",
  ],
  [
    // A reflexive pronoun alone cannot repair a mismatched subject and verb.
    new RegExp(
      "^(Ich interessiere|Du interessierst|(?:Er|Sie|Ihr) interessiert|(?:Wir|Sie) interessieren)(?= für " +
        interestTopic +
        "$)",
      "du",
    ),
    "interestSelf",
    "Sich interessieren verlangt ein Reflexivpronomen.",
    deReflexive,
    "در عبارت «علاقه داشتن» ضمیر انعکاسی باید با فاعل هماهنگ باشد، مثل ich interessiere mich.",
  ],
  [
    /^((Ich|Du|Er|Sie|Wir|Ihr) (?:freue|freust|freut|freuen))(?= (?:auf|über) (?:den Urlaub|die Reise|das Wochenende|die Ferien|den Besuch|das Geschenk|das Treffen|die Party|das Konzert|morgen|dich)$)/du,
    "happySelf",
    "Wer Vorfreude oder Freude empfindet, freut sich.",
    deReflexive,
    "برای بیان خوشحالی یا اشتیاق از sich freuen همراه با ضمیر انعکاسی مناسب استفاده کن.",
  ],
  [
    /^((Ich|Du|Er|Sie|Wir|Ihr) (?:beeile|beeilst|beeilt|beeilen))(?=, (?:um|damit|weil|denn) | (?:heute|jetzt|sehr)$|$)/du,
    "hurrySelf",
    "Es heißt sich beeilen.",
    deReflexive,
    "فعل sich beeilen به ضمیر انعکاسی نیاز دارد، مثل ich beeile mich.",
  ],
  [
    /^(?:Ich|Du|Er|Sie|Wir|Ihr) (?:muss|musst|müssen|müsst|kann|kannst|können|könnt|will|willst|wollen|wollt|soll|sollst|sollen|sollt|darf|darfst|dürfen|dürft|möchte|möchtest|möchten|möchtet) ((?:gehen|fahren|kommen|reisen) (?:heute |morgen |jetzt |später )?(?:zur Schule|zur Arbeit|zum Arzt|nach Hause|nach [A-ZÄÖÜ][a-zäöüß]{2,23}|ins Kino))$/du,
    "modalEnd",
    "Nach einem Modalverb steht der Infinitiv hier am Ende des Hauptsatzes.",
    moveFirstToEnd,
    "در این جملهٔ اصلی، فعل وجهی را صرف کن و مصدر فعل اصلی را در پایان قرار بده.",
  ],
  [
    /^(?:Ich|Du|Er|Sie|Wir|Ihr) (?:kann|kannst|können|könnt|will|willst|wollen|wollt|möchte|möchtest|möchten|möchtet) ((?:spricht|spreche|sprichst|sprecht) (?:Deutsch|Englisch|Französisch|Spanisch|Persisch))$/du,
    "modalLanguage",
    "Das Modalverb ist konjugiert. Sprechen steht im Infinitiv am Ende.",
    (s) => s.split(" ")[1] + " sprechen",
    "بعد از فعل وجهی، sprechen را به شکل مصدر در پایان جمله بیاور.",
  ],
  [
    /^(?:Ich|Du|Er|Sie|Wir|Ihr) (?:will|willst|wollen|wollt|möchte|möchtest|möchten|möchtet) (?:heute|morgen|bald|später) (gefahren|gegangen|gekommen)$/du,
    "modalMotion",
    "Nach dem Modalverb steht hier der Infinitiv.",
    replaceForm({ gefahren: "fahren", gegangen: "gehen", gekommen: "kommen" }),
    "در این جمله پس از فعل وجهی، مصدر فعل حرکت را به‌جای اسم مفعول بیاور.",
  ],
  [
    /^(?:Ich freue mich|Du freust dich|Er freut sich|Sie freut sich|Wir freuen uns|Sie freuen sich|Ihr freut euch) (für)(?= (?:meinen|deinen|seinen|ihren|unseren|den) (?:nächsten|bevorstehenden|kommenden) (?:Urlaub|Geburtstag|Besuch)$)/du,
    "anticipateEvent",
    "Für die Vorfreude auf ein Ereignis sagt man sich auf etwas freuen.",
    () => "auf",
    "برای اشتیاق به یک رویداد آینده از auf استفاده کن. برای خوشحالی به خاطر شخص دیگری für مناسب است.",
  ],
  [
    /^(?:(?:Es regnet|(?:Heute|Morgen|Jetzt|Draußen|Hier) regnet es) (?=schwer$)|Es (?:hat|hatte)(?: heute| gestern| letzte Nacht)? (?=schwer geregnet$))(schwer)/du,
    "rainDe",
    "Bei intensivem Regen ist stark die übliche Wortwahl.",
    () => "stark",
    "برای توصیف شدت بارش، در کنار فعل regnen قید stark طبیعی‌تر است.",
  ],
];
