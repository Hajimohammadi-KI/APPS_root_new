import { everydayPractice } from "./english-everyday-explanations";
import { germanEverydayPractice } from "./german-everyday-explanations";
import { thirdLanguage } from "./explanation-languages";
import type { WritingIssue } from "./writing-rules";
type Help = "fa" | "en" | "de";
type Practice = {
  example: string;
  followup: Record<Help, string>;
  extra?: Partial<Record<Help, string>>;
};

// Pair a previously reviewed grammar issue with a comparable sentence.
// Extra text fills the missing third support language of older rules.
// These entries never detect an error or authorize a changed answer.
const practice: Readonly<Record<string, Practice>> = {
  ...everydayPractice,
  ...germanEverydayPractice,
  openingClauseComma: {
    example: "When the rain stopped, we went outside.",
    followup: {
      fa: "یک جمله با When یا If شروع کن و پیش از بند اصلی ویرگول بگذار.",
      en: "Start a sentence with When or If and put a comma before the main clause.",
      de: "Beginne einen Satz mit When oder If und setze vor dem Hauptsatz ein Komma.",
    },
  },
  "essay.transition": {
    example: "In my view, the second plan is better.",
    followup: {
      fa: "نظرت را در یک جملهٔ رسمی با In my view بنویس و بعد از آن ویرگول بگذار.",
      en: "Give your opinion in a formal sentence with In my view and put a comma after it.",
      de: "Nenne deine Meinung in einem formellen Satz mit In my view und setze danach ein Komma.",
    },
  },
  subjectPlural: {
    example: "Die Stühle sind neu.",
    followup: {
      fa: "با Die … sind سه چیز را که در اتاق چندتا داری توصیف کن.",
      en: "Use Die … sind to describe three things you have several of.",
      de: "Beschreibe mit Die … sind drei Dinge, von denen du mehrere hast.",
    },
  },
  objectArticle: {
    example: "Ich suche meinen Schlüssel.",
    followup: {
      fa: "با Ich kaufe و Ich brauche دو جمله بنویس و هر بار یک اسم مذکر مثل Tisch یا Stift بیاور.",
      en: "Write two sentences with Ich kaufe and Ich brauche. Use a masculine noun such as Tisch or Stift each time.",
      de: "Schreibe zwei Sätze mit Ich kaufe und Ich brauche. Verwende jedes Mal ein maskulines Nomen wie Tisch oder Stift.",
    },
  },
  numberPluralDe: {
    example: "Auf dem Tisch liegen drei Hefte.",
    followup: {
      fa: "با zwei، drei و viele بنویس در اتاقت چه چیزهایی داری.",
      en: "Use zwei, drei and viele to say what you have in your room.",
      de: "Schreibe mit zwei, drei und viele, was in deinem Zimmer ist.",
    },
  },
  anotherEn: {
    example: "Can you show me another room?",
    followup: {
      fa: "با another یک چیز دیگر و با other چند چیز دیگر را نام ببر.",
      en: "Name one more thing with another and several things with other.",
      de: "Nenne mit another eine weitere Sache und mit other mehrere.",
    },
  },
  numberPluralEn: {
    example: "There are three chairs in the kitchen.",
    followup: {
      fa: "با two، three و many بنویس در اتاقت چه چیزهایی داری.",
      en: "Use two, three and many to say what you have in your room.",
      de: "Schreibe mit two, three und many, was du in deinem Zimmer hast.",
    },
  },
  finishedTime: {
    example: "Last week we visited my aunt.",
    followup: {
      fa: "با yesterday و last week دو کار تمام‌شده را بنویس.",
      en: "Use yesterday and last week to name two finished activities.",
      de: "Nenne mit yesterday und last week zwei abgeschlossene Tätigkeiten.",
    },
  },
  secondAuxiliary: {
    example: "Ich bin nach Hause gegangen und habe gekocht.",
    followup: {
      fa: "با bin … gegangen und habe … بنویس دیروز کجا رفتی و آنجا چه کردی.",
      en: "Use bin … gegangen und habe … to say where you went yesterday and what you did there.",
      de: "Schreibe mit bin … gegangen und habe …, wohin du gestern gegangen bist und was du dort gemacht hast.",
    },
  },
  whereClause: {
    example: "I know where the station is.",
    followup: {
      fa: "با I don't know where بنویس جای چه چیزی را نمی‌دانی.",
      en: "Use I don't know where to name a place you cannot find.",
      de: "Nenne mit I don't know where einen Ort, den du nicht findest.",
    },
  },
  subjectArticle: {
    example: "Die Lampe steht auf dem Tisch.",
    followup: {
      fa: "با Garten و Küche دو جملهٔ کوتاه بنویس و هر بار اسم را با حرف تعریف درست فاعل جمله کن.",
      en: "Write two short sentences with Garten and Küche as subjects. Choose the right article each time.",
      de: "Schreibe zwei kurze Sätze mit Garten und Küche als Subjekt. Wähle jedes Mal den passenden Artikel.",
    },
  },
  twoWords: {
    example: "She spends a lot of time outside.",
    followup: {
      fa: "با a lot of بنویس از چه چیزی زیاد داری.",
      en: "Use a lot of to say what you have plenty of.",
      de: "Schreibe mit a lot of, wovon du viel hast.",
    },
  },
  noOne: {
    example: "No one answered the phone.",
    followup: {
      fa: "با No one بنویس چه چیزی را هیچ‌کس نمی‌دانست.",
      en: "Start with No one and say what nobody knew.",
      de: "Beginne mit No one und schreibe, was niemand wusste.",
    },
  },
  yourNoun: {
    example: "Where is your ticket?",
    followup: {
      fa: "با your از یک دوست دربارهٔ برنامهٔ آخر هفته‌اش بپرس.",
      en: "Use your to ask a friend about their plans.",
      de: "Frage mit your nach den Plänen einer Freundin.",
    },
  },
  whenClause: {
    example: "When I was ten, we moved to the coast.",
    followup: {
      fa: "با when بنویس وقتی کوچک بودی کجا بازی می‌کردی.",
      en: "Use when to say where you played as a child.",
      de: "Schreibe mit when, wo du als Kind gespielt hast.",
    },
  },
  shortNegative: {
    example: "I can't find my keys.",
    followup: {
      fa: "با can't یا won't بنویس فردا چه کاری را انجام نمی‌دهی.",
      en: "Use can't or won't to name something you will not do tomorrow.",
      de: "Nenne mit can't oder won't etwas, das du morgen nicht machst.",
    },
  },
  // Word forms that English does not have: teached, childrens, every days.
  irregularPast: {
    example: "We caught the last bus.",
    followup: {
      fa: "با شکل گذشتهٔ teach بنویس یک نفر چه چیزی به تو یاد داد. شکل بی‌قاعدهٔ فعل را بررسی کن.",
      en: "Use teach in the past to say what somebody showed you. Check the irregular form.",
      de: "Schreibe mit teach in der Vergangenheit, was dir jemand beigebracht hat. Prüfe die unregelmäßige Form.",
    },
  },
  irregularParticiple: {
    example: "She has chosen a quiet room.",
    followup: {
      fa: "با have و فعل write بنویس امروز چه متنی را تمام کرده‌ای. شکل سوم فعل را بررسی کن.",
      en: "Use have and write to name a text you finished today. Check the participle.",
      de: "Nenne mit have und write einen Text, den du heute beendet hast. Prüfe das Partizip.",
    },
  },
  irregularBase: {
    example: "Did you buy the tickets?",
    followup: {
      fa: "با didn't و فعل eat بنویس امروز از خوردن چه چیزی گذشتی.",
      en: "Use didn't and eat to say what you went without today.",
      de: "Schreibe mit didn't und eat, worauf du heute verzichtet hast.",
    },
  },
  oddPlural: {
    example: "Two women crossed the street.",
    followup: {
      fa: "جمع tooth را در یک جملهٔ کوتاه به کار ببر.",
      en: "Use the plural of tooth in a short sentence.",
      de: "Verwende den Plural von tooth in einem kurzen Satz.",
    },
  },
  everySingular: {
    example: "I check my messages every morning.",
    followup: {
      fa: "با every و week یک عادت خودت را بنویس.",
      en: "Use every and week to describe one of your habits.",
      de: "Beschreibe mit every und week eine deiner Gewohnheiten.",
    },
  },
  fastAdverb: {
    example: "The train moves fast.",
    followup: {
      fa: "با قید hard بنویس یک نفر چطور کار می‌کند. این قید هم ly- نمی‌گیرد.",
      en: "Use the adverb hard to say how somebody works. It takes no -ly either.",
      de: "Beschreibe mit dem Adverb hard, wie jemand arbeitet. Auch hier fehlt -ly.",
    },
  },
  thanCompared: {
    example: "This road is shorter than the other one.",
    followup: {
      fa: "قد دو نفر را با than مقایسه کن.",
      en: "Compare the height of two people with than.",
      de: "Vergleiche mit than die Größe von zwei Personen.",
    },
  },
  // The subject receives the action. Keep the existing form of be.
  simplePassive: {
    example: "The old bridge was built in 1932.",
    followup: {
      fa: "با شکل مجهول build بنویس یک مدرسه چه سالی ساخته شد.",
      en: "Use a passive form of build to say when a school was built.",
      de: "Gib mit einer Passivform von build an, wann eine Schule gebaut wurde.",
    },
    extra: {
      de: "Im Passiv steht nach be das Partizip des Hauptverbs. Behalte die Zeitform bei.",
    },
  },
  // Teach an actual indirect question after an inversion repair.
  indirectDe: {
    example: "Können Sie mir sagen, wann der Zug abfährt?",
    followup: {
      fa: "پرسش Wann wird die Tür geöffnet? را با Ich möchte wissen آغاز کن و جای فعل صرف‌شده را بررسی کن.",
      en: "Embed Wann wird die Tür geöffnet? after Ich möchte wissen. Check where the finite verb goes.",
      de: "Bette „Wann wird die Tür geöffnet?“ in „Ich möchte wissen“ ein. Prüfe die Stellung des finiten Verbs.",
    },
    extra: {
      en: "In this indirect question, put the finite verb at the end of the subordinate clause.",
    },
  },
  // A plural adjective after a determiner needs the weak ending.
  academicAdjective: {
    example: "Trotz der hohen Preise blieb das Geschäft gut besucht.",
    followup: {
      fa: "با trotz der بنویس با وجود چه دشواری‌هایی به کارت ادامه دادی. از صفت با پسوند en استفاده کن.",
      en: "Use trotz der and a plural noun with an adjective ending in -en to say which difficulties you faced.",
      de: "Beschreibe mit trotz der, welchen Schwierigkeiten du getrotzt hast. Verwende ein Nomen im Plural und ein Adjektiv auf -en.",
    },
  },
  // Keep the seit lesson distinct from a point in the future.
  duration: {
    example: "Seit drei Monaten lerne ich Spanisch.",
    followup: {
      fa: "با seit و عدد دو بنویس چند روز است روی موضوعی کار می‌کنی. حالت داتیو جمع Tag را بررسی کن.",
      en: "Use seit and the number two to say how many days you have been working on a topic. Check the dative plural of Tag.",
      de: "Schreibe mit seit und zwei, wie viele Tage du schon an einem Thema arbeitest. Achte auf den Dativ Plural von Tag.",
    },
    extra: { en: "Here seit introduces a duration in the dative plural." },
  },

  // Modal and auxiliary frames in English.
  clauseBase: {
    example: "We could not find the address.",
    followup: {
      fa: "با could not بنویس چه کاری از دستت برنیامد. بعد از آن شکل پایهٔ فعل را بیاور.",
      en: "Use could not and a base verb to describe something you were unable to do.",
      de: "Sage mit could not und der Grundform, was du nicht tun konntest.",
    },
    extra: {
      de: "Nach einem Hilfsverb wie did, can oder will steht hier die Grundform des Verbs.",
    },
  },
  clausePerfect: {
    example: "We had already eaten when the guests arrived.",
    followup: {
      fa: "با had و شکل سوم فعل بگو پیش از رسیدن دوستانت چه کار کرده بودی.",
      en: "Use had and a past participle to say what you had done before your friends arrived.",
      de: "Berichte mit had und einem Partizip, was du vor der Ankunft deiner Freunde getan hattest.",
    },
    extra: {
      de: "Nach have, has oder had steht in dieser Zeitform das Partizip des Hauptverbs.",
    },
  },
  clauseAgreement: {
    example: "The cost of these repairs has gone up.",
    followup: {
      fa: "در The price of these tickets فعل را با price هماهنگ کن و دربارهٔ تغییر قیمت بنویس.",
      en: "Use The price of these tickets and match the verb to price to describe a change.",
      de: "Beschreibe mit The price of these tickets eine Änderung. Richte das Verb nach price.",
    },
    extra: {
      de: "Stimme das Verb mit dem Subjekt dieses Teilsatzes ab. Ein dazwischenstehendes Nomen ist dafür nicht ausschlaggebend.",
    },
  },
  clausePassive: {
    example: "The invoice was sent on Friday.",
    followup: {
      fa: "در یک جملهٔ مجهول بگو دعوت‌نامه چه وقتی فرستاده شد. از شکل سوم فعل send استفاده کن.",
      en: "Say when the invitation was sent. Use a passive with the past participle of send.",
      de: "Sage im Passiv mit dem Partizip von send, wann die Einladung verschickt wurde.",
    },
    extra: {
      de: "Verwende für diese Passivform nach be, been, was oder were das Partizip des Vollverbs.",
    },
  },
  indirect: {
    example: "We wondered where the bus was going.",
    followup: {
      fa: "پرسش Where is the nearest shop? را با I wonder به شکل غیرمستقیم بنویس.",
      en: "Embed Where is the nearest shop? after I wonder.",
      de: "Formuliere Where is the nearest shop? als indirekte Frage nach I wonder.",
    },
    extra: {
      de: "In der indirekten Frage steht im Englischen das Subjekt vor dem finiten Verb.",
    },
  },
  // Non-count uses keep the noun in the singular.
  // A later simple-present correction still needs a translated reason,
  // even when an article or tense issue supplies the main exercise.
  EN_DO_AGREEMENT: {
    example: "She does not drink coffee.",
    followup: {
      fa: "با he و does not بنویس او چه کاری را معمولاً انجام نمی‌دهد. فعل اصلی را به شکل پایه بیاور.",
      en: "Describe something he does not usually do. Use does not and a base verb.",
      de: "Beschreibe mit he, does not und der Grundform, was er normalerweise nicht tut.",
    },
    extra: {
      de: "Bei he, she oder it steht in der Verneinung hier does not oder doesn’t. Das Hauptverb bleibt in der Grundform.",
    },
  },
  EN_PRESENT_S: {
    example: "She works at the library on Fridays.",
    followup: {
      fa: "با she بنویس او هر جمعه چه کار می‌کند. به پایان فعل در حال ساده دقت کن.",
      en: "Use she to describe a Friday routine. Check the simple present ending.",
      de: "Beschreibe mit she eine Gewohnheit am Freitag. Prüfe die Endung im Simple Present.",
    },
    extra: {
      de: "Bei he, she oder it braucht das Verb hier im Simple Present eine Endung. Aus der Grundform live wird zum Beispiel lives.",
    },
  },
  EN_UNCOUNTABLE: {
    example: "I need some advice about travel insurance.",
    followup: {
      fa: "با some advice یک درخواست تازه بنویس. برای اشاره به یک توصیه از a piece of advice استفاده کن.",
      en: "Make a request with some advice. Ask for one suggestion using a piece of advice.",
      de: "Formuliere eine Bitte mit some advice. Bitte dann um einen einzelnen Rat mit a piece of advice.",
    },
    extra: {
      de: "Dieses Nomen ist in dieser Bedeutung nicht zählbar. Verwende some oder eine passende Mengenangabe.",
    },
  },
  countMass: {
    example: "They gave us two pieces of information.",
    followup: {
      fa: "با three pieces of advice بگو چند توصیه دریافت کردی.",
      en: "Use three pieces of advice to state how much advice you received.",
      de: "Sage mit three pieces of advice, wie viele Ratschläge du bekommen hast.",
    },
    extra: {
      de: "Zähle mit pieces of advice oder pieces of information. Das Nomen hinter of bleibt unverändert.",
    },
  },
  // After a preposition, practise the following action.
  EN_FORWARD_TO: {
    example: "We look forward to seeing you in April.",
    followup: {
      fa: "جمله‌ای با I look forward to بنویس. برای کار بعدی از شکل ing فعل استفاده کن.",
      en: "Start with I look forward to and describe an activity using an -ing form.",
      de: "Beginne mit I look forward to und nenne eine Tätigkeit mit der ing-Form.",
    },
    extra: {
      de: "In look forward to ist to eine Präposition. Ein direkt folgendes Verb steht in der ing-Form.",
    },
  },
  EN_INVERTED_IF: {
    example: "Had I seen the message, I would have called.",
    followup: {
      fa: "عبارت If she had left earlier را با Had شروع کن و نتیجه‌ای به آن اضافه کن.",
      en: "Begin If she had left earlier with Had and add a result.",
      de: "Stelle If she had left earlier so um, dass Had am Anfang steht. Ergänze eine Folge.",
    },
    extra: {
      de: "Beginnt eine vergangene Bedingung ohne if mit Had, folgt nach dem Subjekt das Partizip.",
    },
  },
  EN_AUXILIARY_BASE: {
    example: "Did the plane arrive on time?",
    followup: {
      fa: "یک پرسش با Did بنویس و زمان گذشته را فقط در فعل کمکی نشان بده.",
      en: "Ask a question with Did and put the main verb in its base form.",
      de: "Stelle eine Frage mit Did und verwende für das Hauptverb die Grundform.",
    },
    extra: {
      de: "Nach do, does oder did steht das Hauptverb in der Grundform.",
    },
  },
  EN_DESPITE: {
    example: "Despite the wind, the ferry left on time.",
    followup: {
      fa: "جمله‌ای با despite و یک اسم دربارهٔ مانعی بنویس و بعد آن را با in spite of بازنویسی کن.",
      en: "Use despite with a noun to describe an obstacle. Rewrite the sentence with in spite of.",
      de: "Nenne mit despite und einem Nomen ein Hindernis. Schreibe den Satz mit in spite of um.",
    },
    extra: {
      de: "Auf despite folgt die Nominalgruppe direkt. Mit of lautet die Wendung in spite of.",
    },
  },
  EN_THERE_PLURAL: {
    example: "There were several questions after the talk.",
    followup: {
      fa: "با There were several بنویس چه چیزهایی در جلسهٔ قبل وجود داشت.",
      en: "Use There were several to describe something at the last meeting.",
      de: "Beschreibe mit There were several etwas aus der letzten Besprechung.",
    },
    extra: {
      de: "Nach many oder several steht ein Nomen im Plural. Verwende dazu there are oder there were.",
    },
  },
  // Keep subordinate and main-clause exercises distinct.
  dependentFinite: {
    example: "Ich rief an, weil ich den Brief vergessen hatte.",
    followup: {
      fa: "در یک جمله با weil بگو چرا به خانه برگشتی. جای فعل صرف‌شده را بررسی کن.",
      en: "Use weil to explain why you went home. Check where the finite verb goes.",
      de: "Erkläre mit weil, weshalb du nach Hause gegangen bist. Prüfe die Position des finiten Verbs.",
    },
    extra: {
      en: "In standard written German the finite verb goes at the end of this subordinate clause.",
    },
  },
  DE_PERFEKT_AUXILIARY: {
    example: "Wir sind gestern in Köln angekommen.",
    followup: {
      fa: "با ankommen و sein در زمان پرفکت بنویس چه وقتی رسیدی.",
      en: "Use ankommen and sein in the Perfekt to say when you arrived.",
      de: "Berichte im Perfekt mit ankommen und sein, wann du angekommen bist.",
    },
    extra: {
      en: "This intransitive use takes sein as its auxiliary in the Perfekt.",
    },
  },
  fronted: {
    example: "Als der Regen aufhörte, gingen wir spazieren.",
    followup: {
      fa: "با Als شروع کن. بعد از ویرگول، فعل صرف‌شدهٔ جملهٔ اصلی را پیش از فاعل بگذار.",
      en: "Start with Als. After the comma, place the finite verb of the main clause before its subject.",
      de: "Beginne mit Als. Stelle nach dem Komma das finite Verb des Hauptsatzes vor das Subjekt.",
    },
    extra: {
      en: "The time expression or subordinate clause takes the first position. Put the finite verb before the subject of the main clause.",
    },
  },
  // Distinguish the conjunction from aber in the middle of a predicate.
  // Teach this contrast even when the learner uses English for guidance.
  contrastComma: {
    example: "Die Fahrt ist kurz, aber der Zug hält oft. Das ist aber schön!",
    followup: {
      fa: "دو برنامهٔ متفاوت برای آخر هفته بنویس و آن‌ها را با aber و یک ویرگول به هم وصل کن. سپس یک جملهٔ تعجبی با aber بساز.",
      en: "Contrast two weekend plans with a comma and aber. Then use aber inside an exclamation.",
      de: "Verbinde zwei gegensätzliche Wochenendpläne mit Komma und aber. Verwende aber dann in einem Ausruf.",
    },
    extra: {
      en: "Add a comma before aber or sondern when it connects contrasting parts. A particle inside a clause, as in Das ist aber schön!, needs no comma.",
    },
  },
  clauseComma: {
    example: "Ich hoffe, dass er pünktlich kommt.",
    followup: {
      fa: "با Ich glaube و یک جملهٔ وابسته با dass نظرت را بنویس. مرز دو بند را با ویرگول نشان بده.",
      en: "Use Ich glaube and a dass clause to give your opinion. Put a comma between the clauses.",
      de: "Äußere mit Ich glaube und einem dass-Satz deine Meinung. Setze ein Komma zwischen die Teilsätze.",
    },
    extra: {
      en: "Separate the main clause and this subordinate clause with a comma.",
    },
  },
  relativeDatF: {
    example: "Das ist die Kollegin, der ich vertraue.",
    followup: {
      fa: "با die Frau و helfen بنویس به کدام زن کمک کردی. ضمیر موصولی را به داتیو ببر.",
      en: "Use die Frau and helfen in a relative clause. Put the relative pronoun in the dative.",
      de: "Schreibe einen Relativsatz mit die Frau und helfen. Setze das Relativpronomen in den Dativ.",
    },
    extra: {
      en: "Here the relative pronoun is the dative object of helfen or vertrauen. Use der for a feminine singular antecedent.",
    },
  },
  // Teach endings on nouns and determiners independently.
  academicGenitive: {
    example: "Die Folgen des Beschlusses sind noch unklar.",
    followup: {
      fa: "با des و Gesetz در گنیتیو بنویس چه چیز قانون تغییر کرده است.",
      en: "Use des and Gesetz in the genitive to describe a change in the law.",
      de: "Beschreibe mit des und Gesetz im Genitiv eine Änderung des Gesetzes.",
    },
  },
  // A noun ending in a counted dative and an adjective after an
  // article need different practice even if the same noun is present.
  "draftNoun.plural": {
    example:
      "Für drei Kinder reicht ein Tisch. Mit drei Kindern brauchen wir mehr Platz.",
    followup: {
      fa: "عبارت zwei Bücher را یک بار بعد از für و یک بار بعد از mit به کار ببر. پایان اسم را در داتیو بررسی کن.",
      en: "Use zwei Bücher after für and after mit. Check the ending of the plural noun in the dative.",
      de: "Setze zwei Bücher erst nach für und dann nach mit. Achte auf das Dativ-Pluralzeichen.",
    },
  },
  "draftNoun.adjective": {
    example: "Ein neues Jahr beginnt. Das neue Jahr bringt Veränderungen.",
    followup: {
      fa: "در ein kleines Haus حرف تعریف را به das تغییر بده. پایان صفت چه تغییری می‌کند؟",
      en: "Replace ein with das in ein kleines Haus. What happens to the adjective ending?",
      de: "Ersetze in ein kleines Haus den Artikel ein durch das. Wie ändert sich die Adjektivendung?",
    },
  },
  "draftNoun.comparative": {
    example: "Wir suchen eine größere Wohnung als diese.",
    followup: {
      fa: "جمله را با das Auto بساز. پایانهٔ größer چه تغییری می‌کند؟",
      en: "Build the sentence with das Auto. How does the ending of größer change?",
      de: "Bilde den Satz mit das Auto. Wie ändert sich die Endung von größer?",
    },
  },
  "draftNoun.article": {
    example:
      "Ich fahre mit meinem Bruder und kaufe eine Karte für meinen Vater.",
    followup: {
      fa: "دو گروه با mit و für بساز. برای هر دو از mein Freund استفاده کن. اولی داتیو و دومی آکوزاتیو می‌خواهد.",
      en: "Use mein Freund after mit and then after für. Compare the dative and accusative endings.",
      de: "Setze mein Freund erst nach mit und dann nach für. Vergleiche Dativ und Akkusativ.",
    },
  },
  modalInfinitive: {
    example: "Der Antrag muss morgen geprüft werden.",
    followup: {
      fa: "جملهٔ Wir prüfen den Bericht را با muss به شکل مجهول بنویس و werden را در پایان بگذار.",
      en: "Turn Wir prüfen den Bericht into a passive with muss. Put werden at the end.",
      de: "Forme Wir prüfen den Bericht ins Passiv mit muss um. Setze werden ans Ende.",
    },
  },
  participlePerfect: {
    example: "Sie hat den Entwurf geschrieben.",
    followup: {
      fa: "با schreiben در زمان پرفکت بنویس دیروز برای چه کسی پیام نوشتی.",
      en: "Use schreiben in the Perfekt to say whom you wrote to yesterday.",
      de: "Berichte mit schreiben im Perfekt, wem du gestern geschrieben hast.",
    },
  },
  // A basic agreement issue can overlap the more specific perfect-tense
  // review. Supply a translated comparison whichever observation leads.
  EN_NOUN_AGREEMENT: {
    example: "The visitor has a ticket. The visitors have tickets.",
    followup: {
      fa: "با have دو جمله دربارهٔ بلیت بنویس. یک‌بار فاعل را یک مسافر و بار دوم دو مسافر بگیر.",
      en: "Use have to describe a ticket for one passenger, then tickets for two passengers.",
      de: "Bilde zwei Sätze mit dem Verb have über Fahrkarten. Verwende zuerst einen Fahrgast als Subjekt, dann zwei.",
    },
    extra: {
      de: "Richte die Verbform nach dem Subjekt. Bei einer Person heißt es zum Beispiel has, bei mehreren Personen have.",
    },
  },
  subjectNumber: {
    example: "The evidence points to a different conclusion.",
    followup: {
      fa: "با The evidence و فعل suggest یک برداشت تازه بنویس. به مفرد بودن فاعل توجه کن.",
      en: "Use The evidence and the verb suggest for a new finding. Treat evidence as singular.",
      de: "Beschreibe mit The evidence und suggest eine Erkenntnis. Verwende das Verb im Singular.",
    },
  },
  finiteAgreement: {
    example: "Die Tür wurde geöffnet. Die Fenster wurden geschlossen.",
    followup: {
      fa: "با Der Brief و بعد با Die Briefe دو جملهٔ مجهول در گذشته بساز. فعل کمکی را با فاعل هماهنگ کن.",
      en: "Make two past passives, one with Der Brief and one with Die Briefe. Match the auxiliary to the subject.",
      de: "Bilde mit Der Brief und Die Briefe zwei Passivsätze im Präteritum. Passe das Hilfsverb an das Subjekt an.",
    },
  },
  movementPerfect: {
    example: "Wir sind mit dem Bus ans Meer gefahren.",
    followup: {
      fa: "با fahren و sein در پرفکت بگو چطور و به کجا سفر کردی.",
      en: "Use fahren with sein in the Perfekt to explain how you reached a destination.",
      de: "Beschreibe mit fahren und sein im Perfekt eine Fahrt zu einem Ziel.",
    },
  },
  // The leading change can come from the offline token model.
  modelPerfect: {
    example: "They might have taken an earlier train.",
    followup: {
      fa: "با might have و شکل سوم فعل بگو شاید چه اتفاقی برای بسته افتاده باشد.",
      en: "Use might have and a past participle to say what might have happened to a parcel.",
      de: "Vermute mit might have und einem Partizip, was mit einem Paket passiert sein könnte.",
    },
  },
  modelArticle: {
    example: "We saw an elephant and a zebra.",
    followup: {
      fa: "با a یا an دو شغل را به انگلیسی نام ببر. به صدای اول هر شغل دقت کن.",
      en: "Use a or an to name two occupations. Listen to the first sound of each noun.",
      de: "Nenne zwei Berufe mit a oder an. Achte auf den ersten Laut des Nomens.",
    },
  },
  // Spoken action and passive obligation need different examples.
  deModalBase: {
    example: "Er kann morgen kommen.",
    followup: {
      fa: "با können جمله‌ای دربارهٔ توانایی دوستت بنویس و فعل دوم را در پایان به شکل مصدر بیاور.",
      en: "Describe a friend's ability using können with a second verb in the infinitive.",
      de: "Beschreibe mit können und einem Infinitiv eine Fähigkeit einer befreundeten Person.",
    },
  },
  deFinite: {
    example: "Die Frau arbeitet hier. Die beiden Männer arbeiten dort.",
    followup: {
      fa: "در جملهٔ Mein Bruder arbeitet hier فاعل را با Meine Eltern جایگزین کن و فعل را تغییر بده.",
      en: "In Mein Bruder arbeitet hier change the subject to Meine Eltern and adjust the verb.",
      de: "Ersetze in Mein Bruder arbeitet hier das Subjekt durch Meine Eltern und passe das Verb an.",
    },
  },
};

// Only offer the specific passive contrast for a passive or a past
// auxiliary. The other modal and agreement cases practise a simple verb.
function lessonFor(issue: WritingIssue) {
  const { ruleId, replacement } = issue;
  if (ruleId === "modalInfinitive" && replacement !== "werden")
    return practice.deModalBase;
  if (ruleId === "finiteAgreement" && !/^(?:wurde|wurden)$/u.test(replacement))
    return practice.deFinite;
  return Object.hasOwn(practice, ruleId) ? practice[ruleId] : undefined;
}
export function otherLanguageNote(issue: WritingIssue, support: Help) {
  return lessonFor(issue)?.extra?.[support] ?? thirdLanguage(issue, support);
}

// Preserve the first confirmed edit even if another rule fires later.
// Do not replace a teacher's example or invent help for unknown keys.
export function firstRulePractice(issue: WritingIssue, support: Help) {
  const entry = lessonFor(issue);
  if (entry)
    return { example: entry.example, followup: entry.followup[support] };
}
export function firstLocalPractice(
  kind: "perfect" | "article" | "case",
  support: Help,
) {
  const key =
    kind === "perfect"
      ? "modelPerfect"
      : kind === "case"
        ? "draftNoun.article"
        : "modelArticle";
  const entry = practice[key]!;
  return { example: entry.example, followup: entry.followup[support] };
}
