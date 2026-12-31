// One rule, one example and one short exercise for every kind of error in
// english-everyday-errors. {to} is the corrected part, {from} the draft.
type Support = "fa" | "de" | "en";
type Three = Readonly<Record<Support, string>>;
interface Entry {
  readonly rule: Three;
  readonly example: string;
  readonly task: Three;
}
const entry = (
  rule: readonly [string, string, string],
  example: string,
  task: readonly [string, string, string],
): Entry => ({
  rule: { fa: rule[0], en: rule[1], de: rule[2] },
  example,
  task: { fa: task[0], en: task[1], de: task[2] },
});

const entries = {
  enInsistGerund: entry(
    [
      "بعد از insist on فعل به صورت ing می‌آید.",
      "Use insist on followed by the -ing form of an action.",
      "Nach insist on steht die Handlung in der ing-Form.",
    ],
    "He insisted on paying for dinner.",
    [
      "یک جمله با insist on و فعل ing بساز.",
      "Write a sentence using insist on and an -ing form.",
      "Schreibe einen Satz mit insist on und einer ing-Form.",
    ],
  ),
  enPreventGerund: entry(
    [
      "ساختار prevent someone from doing something را به‌کار ببر.",
      "Use prevent someone from doing something.",
      "Verwende prevent someone from doing something.",
    ],
    "The rain prevented us from leaving.",
    [
      "بگو چه چیزی مانع رفتن شما شد.",
      "Say what prevented you from leaving.",
      "Beschreibe, was dich am Aufbruch hinderte.",
    ],
  ),
  enQuantifiedAgreement: entry(
    [
      "با اسم جمع مشخص بعد از all، both یا عدد، فعل نیز جمع است.",
      "Use a plural verb with a clearly plural count noun after all, both or a number.",
      "Nach all, both oder einem Zahlwort steht bei einem eindeutig zählbaren Pluralnomen auch das Verb im Plural.",
    ],
    "All the students have finished.",
    [
      "یک جمله با دو شیء و فعل جمع بنویس.",
      "Write a sentence about two objects with a plural verb.",
      "Schreibe einen Satz über zwei Gegenstände mit einem Pluralverb.",
    ],
  ),

  enMassPieces: entry(
    [
      "برای شمارش اسم غیرقابل‌شمارش از pieces of استفاده کن.",
      "Use pieces of to count individual items of an uncountable noun.",
      "Verwende pieces of, um einzelne Gegenstände eines nicht zählbaren Nomens zu zählen.",
    ],
    "We bought two pieces of furniture.",
    [
      "دو تکه اثاثیه را توصیف کن.",
      "Describe buying two pieces of furniture.",
      "Beschreibe den Kauf von zwei Möbelstücken.",
    ],
  ),
  enPastReference: entry(
    [
      "برای کاری که پیش از یک زمان مشخص در گذشته تمام شده است از had استفاده کن.",
      "Use the past perfect for an event completed before the past reference point.",
      "Für ein vor dem Bezugspunkt in der Vergangenheit abgeschlossenes Ereignis steht das Past Perfect.",
    ],
    "When I arrived, she had already left.",
    [
      "دو رویداد گذشته را به ترتیب بیان کن.",
      "Describe two past events in chronological order.",
      "Beschreibe zwei vergangene Ereignisse in zeitlicher Reihenfolge.",
    ],
  ),
  enFirstConditional: entry(
    [
      "برای یک شرط عادی آینده، بعد از if زمان حال ساده می‌آید.",
      "For an ordinary future condition, use the present simple in the if-clause.",
      "Bei einer gewöhnlichen zukünftigen Bedingung steht im if-Satz das Simple Present.",
    ],
    "If I see him, I will tell him.",
    [
      "یک شرط واقعی درباره فردا بنویس.",
      "Write a real condition about tomorrow.",
      "Schreibe eine reale Bedingung über morgen.",
    ],
  ),
  enEmbeddedOrder: entry(
    [
      "در سؤال غیرمستقیم، فاعل را پیش از فعل کمکی قرار بده.",
      "Use statement word order in an embedded question: subject before auxiliary.",
      "In der indirekten Frage steht das Subjekt vor dem Hilfsverb.",
    ],
    "I wonder how long she has been waiting.",
    [
      "یک سؤال غیرمستقیم با how long بساز.",
      "Write an indirect question with how long.",
      "Bilde eine indirekte Frage mit how long.",
    ],
  ),
  enDoubleSuperlative: entry(
    [
      "صفت عالی را به تنهایی بعد از the به کار ببر؛ most را اضافه نکن.",
      "Use a superlative in -est (or best/worst) without a second most.",
      "Verwende einen Superlativ mit -est (oder best/worst) ohne zusätzliches most.",
    ],
    "This is the easiest task.",
    [
      "ساده‌ترین تمرین را توصیف کن.",
      "Describe the easiest task.",
      "Beschreibe die einfachste Aufgabe.",
    ],
  ),

  enAgeNoun: entry(
    [
      "وقتی سن پیش از اسم می‌آید، year مفرد است، خط تیره می‌گیرد و یک نفر a یا an لازم دارد: {to}.",
      "In front of a noun the age takes hyphens and year stays singular. One person also needs a or an: {to}.",
      "Vor einem Nomen steht das Alter mit Bindestrichen, und year bleibt im Singular. Eine Person braucht auch a oder an: {to}.",
    ],
    "She is a 35-year-old doctor.",
    [
      "سن و شغل دو نفر را در یک جمله بنویس.",
      "Give the age and the job of two people, each in one sentence.",
      "Nenne Alter und Beruf von zwei Personen, jeweils in einem Satz.",
    ],
  ),
  enArticleJob: entry(
    [
      "برای گفتن شغل یا نقش یک نفر، پیش از اسم شغل a یا an می‌آید: {to}.",
      "Use a or an before the job or role of one person: {to}.",
      "Vor dem Beruf oder der Rolle einer Person steht im Englischen a oder an: {to}.",
    ],
    "My aunt is a nurse.",
    [
      "بنویس دو نفر از آشنایانت چه‌کاره‌اند.",
      "Say what two people you know do for a living.",
      "Schreibe, was zwei Bekannte von Beruf sind.",
    ],
  ),
  enArticleThing: entry(
    [
      "این اسم مفرد و شمارش‌پذیر است و تنها نمی‌آید: {to}.",
      "This is one countable thing, so it needs a or an: {to}.",
      "Das Nomen ist zählbar und steht im Singular. Deshalb braucht es a oder an: {to}.",
    ],
    "They have a small garden.",
    [
      "سه چیز را که در اتاقت هست با a یا an بنویس.",
      "Name three things in your room with a or an.",
      "Nenne drei Dinge in deinem Zimmer mit a oder an.",
    ],
  ),
  enWhatA: entry(
    [
      "در جملهٔ تعجبی با What، پیش از اسم مفرد شمارش‌پذیر a یا an می‌آید.",
      "In an exclamation with What, a singular countable noun needs a or an.",
      "In einem Ausruf mit What steht vor einem zählbaren Nomen im Singular a oder an.",
    ],
    "What a lovely surprise!",
    [
      "با What a دربارهٔ هوا یا یک خانه تعجبت را بنویس.",
      "Write an exclamation with What a about the weather or a house.",
      "Schreibe einen Ausruf mit What a über das Wetter oder ein Haus.",
    ],
  ),
  enNoArticleMass: entry(
    [
      "این اسم در انگلیسی شمارش‌ناپذیر است و a یا an نمی‌گیرد.",
      "This noun is uncountable in English, so it takes no a or an.",
      "Dieses Nomen ist im Englischen nicht zählbar. Deshalb steht kein a oder an davor.",
    ],
    "That is good news.",
    [
      "با good news یک جمله بنویس.",
      "Write a sentence with good news.",
      "Schreibe einen Satz mit good news.",
    ],
  ),
  enKindPlural: entry(
    [
      "منظور این چیزها به‌طور کلی است؛ پس اسم شمارش‌پذیر جمع می‌آید: {to}.",
      "You mean these things in general, so the countable noun is plural: {to}.",
      "Gemeint sind solche Dinge allgemein. Deshalb steht das zählbare Nomen im Plural: {to}.",
    ],
    "She likes watching old films.",
    [
      "دو کاری را که دوست داری با reading یا watching بنویس.",
      "Write two things you like doing with reading or watching.",
      "Schreibe mit reading oder watching, was du gern machst.",
    ],
  ),
  enSeveral: entry(
    [
      "اینجا از چند مورد حرف می‌زنی؛ پس اسم جمع است: {to}.",
      "More than one is meant here, so the noun is plural: {to}.",
      "Hier sind mehrere gemeint. Deshalb steht das Nomen im Plural: {to}.",
    ],
    "There are a lot of visitors today.",
    [
      "با a lot of و these دو جمله دربارهٔ شهرت بنویس.",
      "Write two sentences about your town with a lot of and these.",
      "Schreibe zwei Sätze über deine Stadt mit a lot of und these.",
    ],
  ),
  enMany: entry(
    [
      "پیش از اسم جمعِ شمارش‌پذیر many می‌آید، نه much.",
      "Use many, not much, before a plural countable noun.",
      "Vor einem zählbaren Nomen im Plural steht many, nicht much.",
    ],
    "She has many cousins.",
    [
      "بپرس کسی چند کتاب یا چند دوست دارد: How many …?",
      "Ask how many books or friends somebody has.",
      "Frage mit How many, wie viele Bücher oder Freunde jemand hat.",
    ],
  ),
  enMuch: entry(
    [
      "این اسم شمارش‌ناپذیر است. با too، so، how و در منفی much می‌آید و در جملهٔ مثبت a lot of.",
      "This noun is uncountable. Use much after too, so, how and not, and a lot of in a positive statement.",
      "Dieses Nomen ist nicht zählbar. Nach too, so, how und not steht much, in einer bejahten Aussage a lot of.",
    ],
    "There is too much noise here.",
    [
      "دربارهٔ چیزی بنویس که در شهرت زیاد است: too much …",
      "Write about something there is too much of in your town.",
      "Schreibe mit too much, wovon es in deiner Stadt zu viel gibt.",
    ],
  ),
  enWorkMass: entry(
    [
      "work به معنای کار شمارش‌ناپذیر است و s نمی‌گیرد.",
      "Work in the sense of tasks is uncountable and has no plural s.",
      "Work im Sinn von Arbeit ist nicht zählbar und hat kein Plural-s.",
    ],
    "I have a lot of work this week.",
    [
      "بنویس این هفته چقدر کار داری.",
      "Say how much work you have this week.",
      "Schreibe, wie viel Arbeit du diese Woche hast.",
    ],
  ),
  enPeopleAre: entry(
    [
      "people جمع است؛ پس فعل هم جمع می‌آید: {to}.",
      "People is a plural noun, so the verb is plural too: {to}.",
      "People ist ein Plural. Deshalb steht auch das Verb im Plural: {to}.",
    ],
    "People are very helpful here.",
    [
      "جمله‌ای با People are دربارهٔ محله‌ات بنویس.",
      "Write a sentence with People are about your area.",
      "Schreibe einen Satz mit People are über deine Gegend.",
    ],
  ),
  enTwoSubjects: entry(
    [
      "دو نفر با and فاعل جمع می‌سازند؛ پس فعل {to} است.",
      "Two people joined by and make a plural subject, so the verb is {to}.",
      "Zwei Personen mit and bilden ein Subjekt im Plural. Deshalb heißt das Verb {to}.",
    ],
    "My sister and I are at home.",
    [
      "بنویس تو و یک دوستت کجا هستید.",
      "Write where you and a friend are.",
      "Schreibe, wo du und eine befreundete Person seid.",
    ],
  ),
  enDoes: entry(
    [
      "در پرسش با سوم شخص مفرد does می‌آید و فعل اصلی بدون s می‌ماند.",
      "A question about he, she or it starts with does. The main verb has no s.",
      "In einer Frage mit he, she oder it steht does. Das Vollverb bleibt ohne s.",
    ],
    "Does your brother speak French?",
    [
      "دربارهٔ یک نفر پرسشی با Does بنویس.",
      "Ask a question about one person with Does.",
      "Stelle mit Does eine Frage über eine Person.",
    ],
  ),
  enRelativeVerb: entry(
    [
      "فعل بعد از who، which یا that با اسمِ پیش از آن هماهنگ می‌شود: {to}.",
      "The verb after who, which or that agrees with the noun before it: {to}.",
      "Das Verb nach who, which oder that richtet sich nach dem Nomen davor: {to}.",
    ],
    "The books that are on the shelf are new.",
    [
      "دربارهٔ چند چیز روی میز جمله‌ای با that are بنویس.",
      "Describe several things on a table with that are.",
      "Beschreibe mit that are mehrere Dinge auf einem Tisch.",
    ],
  ),
  enEachOf: entry(
    [
      "each of و one of از یک نفر یا یک چیز حرف می‌زنند؛ پس فعل مفرد است: {to}.",
      "Each of and one of pick out one, so the verb is singular: {to}.",
      "Each of und one of meinen nur eine Person oder Sache. Deshalb steht das Verb im Singular: {to}.",
    ],
    "Each of the rooms has a window.",
    [
      "با Each of my friends has یک جمله بنویس.",
      "Write a sentence with Each of my friends has.",
      "Schreibe einen Satz mit Each of my friends has.",
    ],
  ),
  enProgressive: entry(
    [
      "کار در جریان است: بعد از be فعل با ing می‌آید: {to}.",
      "The action is in progress, so the verb after be ends in -ing: {to}.",
      "Die Handlung läuft gerade. Nach be steht deshalb die ing-Form: {to}.",
    ],
    "He is reading at the moment.",
    [
      "بنویس همین حالا دو نفر دور و برت چه می‌کنند.",
      "Say what two people near you are doing right now.",
      "Schreibe, was zwei Personen gerade machen.",
    ],
  ),
  enPassive: entry(
    [
      "در جملهٔ مجهول بعد از be شکل سوم فعل می‌آید: {to}.",
      "In a passive sentence, be is followed by the past participle: {to}.",
      "Im Passiv steht nach be das Partizip: {to}.",
    ],
    "This bridge was built in 1920.",
    [
      "بنویس یک ساختمان در شهرت چه زمانی ساخته شده است.",
      "Say when a building in your town was built.",
      "Schreibe, wann ein Gebäude in deiner Stadt gebaut wurde.",
    ],
  ),
  enBorn: entry(
    [
      "برای تولد در انگلیسی was born یا were born می‌آید.",
      "English uses was born or were born for a birth.",
      "Für eine Geburt sagt man im Englischen was born oder were born.",
    ],
    "She was born in a small town.",
    [
      "بنویس خودت و یکی از اعضای خانواده‌ات کجا به دنیا آمده‌اید.",
      "Say where you and a family member were born.",
      "Schreibe, wo du und ein Familienmitglied geboren wurden.",
    ],
  ),
  enToBase: entry(
    [
      "بعد از to در این ساختار، شکل سادهٔ فعل می‌آید: {to}.",
      "After to, this pattern takes the base form of the verb: {to}.",
      "Nach to steht in dieser Struktur die Grundform: {to}.",
    ],
    "We want to visit the museum.",
    [
      "دو برنامه‌ات را با I want to و I am going to بنویس.",
      "Write two plans with I want to and I am going to.",
      "Schreibe zwei Pläne mit I want to und I am going to.",
    ],
  ),
  enModalBase: entry(
    [
      "بعد از will، can، must و مانند آنها شکل سادهٔ فعل می‌آید: {to}.",
      "After will, can, must and similar verbs, use the base form: {to}.",
      "Nach will, can, must und ähnlichen Verben steht die Grundform: {to}.",
    ],
    "They will arrive tomorrow.",
    [
      "بنویس فردا چه خواهی کرد: I will …",
      "Say what you will do tomorrow.",
      "Schreibe mit I will, was du morgen machst.",
    ],
  ),
  enIfPast: entry(
    [
      "برای شرط غیرواقعی، در بند if گذشته می‌آید و would فقط در بند دیگر است: {to}.",
      "For an unreal condition, the if clause takes the past. Would belongs in the other clause: {to}.",
      "Bei einer irrealen Bedingung steht im if-Satz die Vergangenheit. Would steht nur im anderen Satz: {to}.",
    ],
    "If I had more time, I would learn to paint.",
    [
      "بنویس اگر پول زیادی داشتی چه می‌کردی.",
      "Say what you would do if you had a lot of money.",
      "Schreibe, was du mit viel Geld machen würdest: If I had …",
    ],
  ),
  enTimeClause: entry(
    [
      "بعد از when، before، after، until و as soon as برای آینده زمان حال می‌آید، نه will: {to}.",
      "After when, before, after, until and as soon as, use the present for the future, not will: {to}.",
      "Nach when, before, after, until und as soon as steht für die Zukunft das Präsens, nicht will: {to}.",
    ],
    "When I get home, I will call you.",
    [
      "بنویس بعد از رسیدن به خانه چه خواهی کرد: When I get home, …",
      "Say what you will do when you get home.",
      "Schreibe, was du zu Hause machen wirst: When I get home, …",
    ],
  ),
  enWish: entry(
    [
      "بعد از I wish برای آرزوی امروز شکل گذشته می‌آید: {to}.",
      "After I wish, a wish about now takes a past form: {to}.",
      "Nach I wish steht für einen Wunsch in der Gegenwart eine Vergangenheitsform: {to}.",
    ],
    "I wish I had more free time.",
    [
      "یک آرزو با I wish I could بنویس.",
      "Write a wish with I wish I could.",
      "Schreibe einen Wunsch mit I wish I could.",
    ],
  ),
  enThenPast: entry(
    [
      "When … was زمانی در گذشته را نشان می‌دهد؛ پس فعل اصلی هم گذشته است: {to}.",
      "When … was names a time in the past, so the main verb is in the past too: {to}.",
      "When … was nennt eine vergangene Zeit. Deshalb steht auch das Hauptverb in der Vergangenheit: {to}.",
    ],
    "When she was a child, she lived in the country.",
    [
      "بنویس وقتی بچه بودی چه بازی می‌کردی.",
      "Say what you played when you were a child.",
      "Schreibe, was du als Kind gespielt hast.",
    ],
  ),
  enPerfectSince: entry(
    [
      "کاری که در گذشته شروع شده و هنوز ادامه دارد با حال کامل می‌آید: {to}.",
      "Something that began in the past and still goes on takes the present perfect: {to}.",
      "Was in der Vergangenheit begann und noch andauert, steht im Present Perfect: {to}.",
    ],
    "We have lived here for ten years.",
    [
      "بنویس چند سال است که در شهرت زندگی می‌کنی.",
      "Say how long you have lived in your town.",
      "Schreibe, wie lange du schon in deiner Stadt wohnst.",
    ],
  ),
  enForSpan: entry(
    [
      "برای طول زمان for می‌آید (for two years) و برای نقطهٔ شروع since (since 2020).",
      "Use for with a length of time (for two years) and since with a starting point (since 2020).",
      "Für eine Dauer steht for (for two years), für den Anfang steht since (since 2020).",
    ],
    "He has worked here for three months.",
    [
      "یک جمله با for و یک جمله با since بنویس.",
      "Write one sentence with for and one with since.",
      "Schreibe einen Satz mit for und einen mit since.",
    ],
  ),
  enVerbIng: entry(
    [
      "این فعل بعد از خودش شکل ing می‌گیرد، نه to: {to}.",
      "This verb is followed by the -ing form, not by to: {to}.",
      "Nach diesem Verb steht die ing-Form, nicht to: {to}.",
    ],
    "She suggested taking the train.",
    [
      "با avoid یا suggest یک جمله بنویس.",
      "Write a sentence with avoid or suggest.",
      "Schreibe einen Satz mit avoid oder suggest.",
    ],
  ),
  enPrepositionIng: entry(
    [
      "بعد از حرف اضافه، فعل با ing می‌آید: {to}.",
      "After a preposition, the verb takes -ing: {to}.",
      "Nach einer Präposition steht das Verb in der ing-Form: {to}.",
    ],
    "She drank some tea before going to work.",
    [
      "بنویس پیش از خواب چه می‌کنی: Before going to bed, …",
      "Say what you do before going to bed.",
      "Schreibe, was du vor dem Schlafen machst: Before going to bed, …",
    ],
  ),
  enItIsTo: entry(
    [
      "بعد از It is و صفت، فعل با to می‌آید: {to}.",
      "After It is and an adjective, the verb needs to: {to}.",
      "Nach It is und einem Adjektiv steht das Verb mit to: {to}.",
    ],
    "It is important to drink enough water.",
    [
      "با It is important to یک توصیه بنویس.",
      "Give one piece of advice with It is important to.",
      "Gib mit It is important to einen Rat.",
    ],
  ),
  enOnDay: entry(
    [
      "برای روز و تاریخ on می‌آید: on Monday، on 5 May.",
      "Use on for days and dates: on Monday, on 5 May.",
      "Für Tage und Daten steht on: on Monday, on 5 May.",
    ],
    "The course starts on Tuesday.",
    [
      "بنویس دوشنبه و جمعه چه برنامه‌ای داری.",
      "Say what you do on Monday and on Friday.",
      "Schreibe, was du am Montag und am Freitag machst.",
    ],
  ),
  enInPart: entry(
    [
      "برای بخش روز، ماه، فصل و سال in می‌آید: in the morning، in July، in summer.",
      "Use in for parts of the day, months, seasons and years: in the morning, in July, in summer.",
      "Für Tageszeiten, Monate, Jahreszeiten und Jahre steht in: in the morning, in July, in summer.",
    ],
    "It is very quiet in the evening.",
    [
      "بنویس صبح‌ها و تابستان‌ها چه می‌کنی.",
      "Say what you do in the morning and in summer.",
      "Schreibe, was du morgens und im Sommer machst.",
    ],
  ),
  enAtClock: entry(
    [
      "برای ساعت at می‌آید: at eight o'clock.",
      "Use at for a clock time: at eight o'clock.",
      "Für eine Uhrzeit steht at: at eight o'clock.",
    ],
    "The shop opens at nine o'clock.",
    [
      "بنویس ساعت چند بیدار می‌شوی.",
      "Say what time you get up.",
      "Schreibe, um wie viel Uhr du aufstehst.",
    ],
  ),
  enFixedPreposition: entry(
    [
      "این یک عبارت ثابت است و به این شکل می‌آید: {to}.",
      "This is a fixed phrase in English: {to}.",
      "Das ist eine feste Wendung im Englischen: {to}.",
    ],
    "I read it on the internet.",
    [
      "با همین عبارت یک جملهٔ تازه بنویس.",
      "Write a new sentence with this phrase.",
      "Schreibe mit dieser Wendung einen neuen Satz.",
    ],
  ),
  enNoPreposition: entry(
    [
      "این عبارت در انگلیسی حرف اضافهٔ دیگری لازم ندارد.",
      "This phrase needs no further preposition in English.",
      "Diese Wendung braucht im Englischen keine weitere Präposition.",
    ],
    "They entered the house and asked me a question.",
    [
      "با enter یا ask me یک جمله بنویس.",
      "Write a sentence with enter or ask me.",
      "Schreibe einen Satz mit enter oder ask me.",
    ],
  ),
  enPreferTo: entry(
    [
      "برای مقایسهٔ دو چیز یا دو فعالیت از prefer A to B استفاده کن. هر دو فعالیت را با فعل ing بنویس.",
      "Use prefer A to B to compare two things. For two activities, use the -ing form on both sides.",
      "Vergleiche zwei Dinge mit prefer A to B. Bei zwei Tätigkeiten steht auf beiden Seiten die ing-Form.",
    ],
    "I prefer walking to driving.",
    [
      "دو فعالیت را با prefer و to مقایسه کن.",
      "Compare two activities using prefer and to.",
      "Vergleiche zwei Tätigkeiten mit prefer und to.",
    ],
  ),
  enVerbPreposition: entry(
    [
      "این فعل با حرف اضافهٔ {to} می‌آید.",
      "This verb goes with the preposition {to}.",
      "Dieses Verb steht mit der Präposition {to}.",
    ],
    "It depends on the weather, but we rely on each other.",
    [
      "با همین فعل و حرف اضافه‌اش یک جملهٔ تازه بنویس.",
      "Write a new sentence with this verb and its preposition.",
      "Schreibe mit diesem Verb und seiner Präposition einen neuen Satz.",
    ],
  ),
  enAdjectivePreposition: entry(
    [
      "این صفت با حرف اضافهٔ {to} می‌آید.",
      "This adjective goes with the preposition {to}.",
      "Dieses Adjektiv steht mit der Präposition {to}.",
    ],
    "He is proud of his work and afraid of heights.",
    [
      "بنویس از چه می‌ترسی و به چه علاقه داری.",
      "Say what you are afraid of and interested in.",
      "Schreibe, wovor du Angst hast und was dich interessiert: afraid of, interested in.",
    ],
  ),
  enGoSwimming: entry(
    [
      "برای فعالیت‌ها go و فعل با ing بدون to می‌آید: {to}.",
      "For activities, go is followed directly by the -ing form: {to}.",
      "Bei Aktivitäten folgt auf go direkt die ing-Form: {to}.",
    ],
    "We go hiking every spring.",
    [
      "بنویس آخر هفته چه می‌کنی: I go …ing.",
      "Say what you do at the weekend with I go and an -ing form.",
      "Schreibe mit I go und der ing-Form, was du am Wochenende machst.",
    ],
  ),
  enByTransport: entry(
    [
      "برای وسیلهٔ سفر by بدون the می‌آید: {to}.",
      "Use by without the for a means of transport: {to}.",
      "Für ein Verkehrsmittel steht by ohne Artikel: {to}.",
    ],
    "They travelled by train.",
    [
      "بنویس با چه وسیله‌ای به کلاس یا سر کار می‌روی.",
      "Say how you get to class or work.",
      "Schreibe, wie du zum Kurs oder zur Arbeit kommst: by …",
    ],
  ),
  enSubjectPronoun: entry(
    [
      "ضمیر در جای فاعل I، he، she، we یا they است و فعل با آن هماهنگ می‌شود.",
      "The subject is I, he, she, we or they, and the verb agrees with it.",
      "Als Subjekt steht I, he, she, we oder they, und das Verb passt dazu.",
    ],
    "She is my best friend.",
    [
      "یک نفر را با He is یا She is معرفی کن.",
      "Introduce a person with He is or She is.",
      "Stelle eine Person mit He is oder She is vor.",
    ],
  ),
  enObjectPronoun: entry(
    [
      "بعد از فعل یا حرف اضافه ضمیر مفعولی می‌آید: {to}.",
      "After a verb or a preposition, use the object pronoun: {to}.",
      "Nach einem Verb oder einer Präposition steht das Objektpronomen: {to}.",
    ],
    "I called him and spoke to her.",
    [
      "با him، her یا them دو جملهٔ کوتاه بنویس.",
      "Write two short sentences with him, her or them.",
      "Schreibe zwei kurze Sätze mit him, her oder them.",
    ],
  ),
  enOwner: entry(
    [
      "پیش از اسم، برای مالکیت {to} می‌آید.",
      "Before a noun, use {to} to show whose it is.",
      "Vor einem Nomen zeigt {to}, wem etwas gehört.",
    ],
    "His brother and her sister are here.",
    [
      "خانوادهٔ یک دوست را با his یا her معرفی کن.",
      "Describe a friend's family with his or her.",
      "Beschreibe mit his oder her die Familie einer befreundeten Person.",
    ],
  ),
  enReflexive: entry(
    [
      "شکل درست این ضمیر {to} است.",
      "The standard form of this pronoun is {to}.",
      "Die richtige Form dieses Pronomens ist {to}.",
    ],
    "They enjoyed themselves at the party.",
    [
      "با ourselves یا themselves یک جمله بنویس.",
      "Write a sentence with ourselves or themselves.",
      "Schreibe einen Satz mit ourselves oder themselves.",
    ],
  ),
  enDummyIt: entry(
    [
      "جملهٔ انگلیسی فاعل می‌خواهد؛ برای هوا، زمان و ارزیابی it می‌آید: {to}.",
      "An English clause needs a subject. For weather, time and opinions this is it: {to}.",
      "Ein englischer Satz braucht ein Subjekt. Für Wetter, Zeit und Bewertungen ist das it: {to}.",
    ],
    "It is cold today, but I think it is nice.",
    [
      "دربارهٔ هوای امروز دو جمله با It is بنویس.",
      "Write two sentences about today's weather with It is.",
      "Schreibe mit It is zwei Sätze über das Wetter heute.",
    ],
  ),
  enObjectFirst: entry(
    [
      "مفعول بلافاصله بعد از فعل می‌آید و very much، very well یا a lot بعد از آن: {to}.",
      "The object follows the verb directly. Very much, very well or a lot comes after it: {to}.",
      "Das Objekt folgt direkt auf das Verb. Danach steht very much, very well oder a lot: {to}.",
    ],
    "She likes this song very much.",
    [
      "چیزی را که خیلی دوست داری با very much بنویس.",
      "Say what you like, with very much at the end.",
      "Schreibe, was du sehr magst, mit very much am Ende.",
    ],
  ),
  enQuestionDo: entry(
    [
      "این پرسش do، does یا did لازم دارد و فعل اصلی به شکل ساده می‌آید: {to}.",
      "This question needs do, does or did, and the main verb stays in its base form: {to}.",
      "Diese Frage braucht do, does oder did. Das Vollverb steht in der Grundform: {to}.",
    ],
    "What does this sign mean?",
    [
      "معنی یک کلمه و قیمت یک چیز را به انگلیسی بپرس.",
      "Ask what a word means and how much something costs.",
      "Frage nach der Bedeutung eines Wortes und nach einem Preis.",
    ],
  ),
  enAdverbPlace: entry(
    [
      "قید تکرار پیش از فعل اصلی می‌آید: {to}.",
      "An adverb of frequency comes before the main verb: {to}.",
      "Ein Adverb der Häufigkeit steht vor dem Vollverb: {to}.",
    ],
    "He always takes the bus.",
    [
      "با always و never دو عادتت را بنویس.",
      "Write two of your habits with always and never.",
      "Schreibe zwei Gewohnheiten mit always und never.",
    ],
  ),
  enAdjectiveFirst: entry(
    [
      "صفت در انگلیسی پیش از اسم می‌آید: {to}.",
      "In English, the adjective comes before the noun: {to}.",
      "Das Adjektiv steht im Englischen vor dem Nomen: {to}.",
    ],
    "He bought a black jacket.",
    [
      "یک لباس را با رنگش توصیف کن.",
      "Describe a piece of clothing with its colour.",
      "Beschreibe ein Kleidungsstück mit seiner Farbe.",
    ],
  ),
  enShortComparative: entry(
    [
      "صفت کوتاه با er یا est مقایسه می‌شود، نه با more یا most: {to}.",
      "A short adjective is compared with -er or -est, not with more or most: {to}.",
      "Ein kurzes Adjektiv steigert man mit -er oder -est, nicht mit more oder most: {to}.",
    ],
    "This street is wider than ours.",
    [
      "دو شهر را با bigger یا smaller مقایسه کن.",
      "Compare two towns with bigger or smaller.",
      "Vergleiche zwei Städte mit bigger oder smaller.",
    ],
  ),
  enAsAs: entry(
    [
      "برای برابری as … as می‌آید، نه than.",
      "To say that two things are equal, use as … as, not than or like.",
      "Für Gleichheit steht as … as, nicht than oder like.",
    ],
    "He is as tall as his father.",
    [
      "دو نفر را با as … as مقایسه کن.",
      "Compare two people with as … as.",
      "Vergleiche zwei Personen mit as … as.",
    ],
  ),
  enThan: entry(
    [
      "بعد از صفت مقایسه‌ای than می‌آید.",
      "A comparative adjective is followed by than.",
      "Nach einem Komparativ steht than.",
    ],
    "She is older than me.",
    [
      "بنویس چه کسی از تو بزرگ‌تر یا کوچک‌تر است.",
      "Say who is older or younger than you.",
      "Schreibe, wer älter oder jünger ist als du.",
    ],
  ),
  enSuperlative: entry(
    [
      "برای بالاترین درجه در یک گروه صفت عالی می‌آید: the {to}.",
      "For the highest degree in a group, use the superlative: the {to}.",
      "Für den höchsten Grad in einer Gruppe steht der Superlativ: the {to}.",
    ],
    "It was the best meal of my life.",
    [
      "بهترین روز زندگی‌ات را توصیف کن: the best day of my life.",
      "Describe the best day of your life.",
      "Beschreibe den besten Tag deines Lebens.",
    ],
  ),
  enEffect: entry(
    [
      "چیزی که احساسی را ایجاد می‌کند با ing توصیف می‌شود ({to})؛ شکل ed برای کسی است که آن را حس می‌کند.",
      "A thing that causes a feeling is described with -ing ({to}). The -ed form is for the person who feels it.",
      "Was ein Gefühl auslöst, beschreibt man mit -ing ({to}). Die Form auf -ed steht für die Person, die es fühlt.",
    ],
    "The lecture was boring, so we were bored.",
    [
      "یک فیلم را با interesting یا boring توصیف کن.",
      "Describe a film with interesting or boring.",
      "Beschreibe einen Film mit interesting oder boring.",
    ],
  ),
  enFeeling: entry(
    [
      "کسی که احساسی دارد با ed توصیف می‌شود: {to}.",
      "A person who has a feeling is described with -ed: {to}.",
      "Eine Person mit einem Gefühl beschreibt man mit -ed: {to}.",
    ],
    "They are excited about the concert.",
    [
      "بنویس به چه علاقه داری: I am interested in …",
      "Say what you are interested in.",
      "Schreibe, wofür du dich interessierst: I am interested in …",
    ],
  ),
  enAdjectiveForm: entry(
    [
      "اینجا صفت لازم است، نه اسم: {to}.",
      "An adjective is needed here, not a noun: {to}.",
      "Hier steht ein Adjektiv, kein Nomen: {to}.",
    ],
    "It is a beautiful but dangerous road.",
    [
      "یک شهر را با beautiful یا important توصیف کن.",
      "Describe a town with beautiful or important.",
      "Beschreibe eine Stadt mit beautiful oder important.",
    ],
  ),
  enEveryone: entry(
    [
      "everyone و everybody و nobody مفردند؛ پس فعل مفرد می‌آید: {to}.",
      "Everyone, everybody and nobody are singular, so the verb is singular: {to}.",
      "Everyone, everybody und nobody stehen im Singular. Deshalb steht auch das Verb im Singular: {to}.",
    ],
    "Everyone in my street knows her.",
    [
      "با Everyone in my family یک جمله بنویس.",
      "Write a sentence with Everyone in my family.",
      "Schreibe einen Satz mit Everyone in my family.",
    ],
  ),
  enFarSubject: entry(
    [
      "فعل با اسم اصلی فاعل هماهنگ می‌شود، نه با اسمی که پس از on، in یا of آمده است: {to}.",
      "The verb agrees with the main noun of the subject, not with the noun after on, in or of: {to}.",
      "Das Verb richtet sich nach dem Hauptnomen des Subjekts, nicht nach dem Nomen hinter on, in oder of: {to}.",
    ],
    "The keys on the table are mine.",
    [
      "جمله‌ای بنویس که با The windows of … شروع شود.",
      "Write a sentence that begins with The windows of …",
      "Schreibe einen Satz, der mit The windows of … beginnt.",
    ],
  ),
  enMealSport: entry(
    [
      "پیش از نام وعده‌های غذا و ورزش‌ها حرف تعریف نمی‌آید: {to}.",
      "Meals and sports take no article: {to}.",
      "Vor Mahlzeiten und Sportarten steht kein Artikel: {to}.",
    ],
    "We have lunch at one and play tennis after work.",
    [
      "بنویس چه ساعتی شام می‌خوری و چه ورزشی می‌کنی.",
      "Say when you have dinner and which sport you play.",
      "Schreibe, wann du zu Abend isst und welchen Sport du machst.",
    ],
  ),
  enOnlyOne: entry(
    [
      "چیزی که فقط یکی از آن هست the می‌گیرد: {to}.",
      "Something that exists only once takes the: {to}.",
      "Was es nur einmal gibt, steht mit the: {to}.",
    ],
    "The moon is bright tonight.",
    [
      "با the sun یا the sky یک جمله بنویس.",
      "Write a sentence with the sun or the sky.",
      "Schreibe einen Satz mit the sun oder the sky.",
    ],
  ),
  enPlaceThe: entry(
    [
      "برای رفتن به چنین جاهایی the می‌آید: {to}.",
      "Places like this take the after go to: {to}.",
      "Nach go to steht bei solchen Orten the: {to}.",
    ],
    "They went to the beach.",
    [
      "بنویس آخر هفته به کجا می‌روی: I go to the …",
      "Say where you go at the weekend: I go to the …",
      "Schreibe, wohin du am Wochenende gehst: I go to the …",
    ],
  ),
  enMassNoun: entry(
    [
      "این اسم در انگلیسی جمع نمی‌شود: {to}.",
      "This noun has no plural in English: {to}.",
      "Dieses Nomen hat im Englischen keinen Plural: {to}.",
    ],
    "She gave me some useful information.",
    [
      "با information و advice دو جمله بنویس.",
      "Write two sentences with information and advice.",
      "Schreibe zwei Sätze mit information und advice.",
    ],
  ),
  enOneOfThe: entry(
    [
      "پس از one of the اسم جمع می‌آید: {to}.",
      "After one of the the noun is plural: {to}.",
      "Nach one of the steht das Nomen im Plural: {to}.",
    ],
    "It is one of the oldest towns in the country.",
    [
      "با one of my best friends یک جمله بنویس.",
      "Write a sentence with one of my best friends.",
      "Schreibe einen Satz mit one of my best friends.",
    ],
  ),
  enModalAble: entry(
    [
      "دو فعل وجهی کنار هم نمی‌آیند؛ به جای can پس از will از be able to استفاده می‌شود.",
      "Two modal verbs do not stand together. After will, use be able to instead of can.",
      "Zwei Modalverben stehen nicht nebeneinander. Nach will steht be able to statt can.",
    ],
    "I will be able to answer tomorrow.",
    [
      "بنویس سال آینده چه کاری را خواهی توانست انجام بدهی.",
      "Say what you will be able to do next year.",
      "Schreibe, was du nächstes Jahr können wirst: I will be able to …",
    ],
  ),
  enIts: entry(
    [
      "its مالکیت را نشان می‌دهد؛ it's کوتاه‌شدهٔ it is است.",
      "Its shows possession. It's is short for it is.",
      "Its zeigt den Besitz. It's ist die Kurzform von it is.",
    ],
    "The bird built its nest.",
    [
      "یک جمله با its و یک جمله با it's بنویس.",
      "Write one sentence with its and one with it's.",
      "Schreibe einen Satz mit its und einen mit it's.",
    ],
  ),
  enSoundsAlike: entry(
    [
      "این دو کلمه تقریباً یک صدا دارند، اما معنی و نوشتنشان فرق دارد: اینجا {to} درست است.",
      "These two words sound alike but differ in meaning and spelling. Here {to} is right.",
      "Diese Wörter klingen gleich, haben aber eine andere Bedeutung und Schreibung. Hier ist {to} richtig.",
    ],
    "There are two lamps in their room. It is too dark.",
    [
      "با there، their و too هرکدام یک جمله بنویس.",
      "Write one sentence each with there, their and too.",
      "Schreibe je einen Satz mit there, their und too.",
    ],
  ),
  enTeach: entry(
    [
      "learn یعنی یاد گرفتن؛ برای یاد دادن به کسی teach می‌آید: {to}.",
      "Learn means to get knowledge. Teach means to give it to somebody: {to}.",
      "Learn heißt lernen. Jemandem etwas beibringen heißt teach: {to}.",
    ],
    "My aunt taught me to cook.",
    [
      "بنویس چه کسی چه چیزی به تو یاد داده است.",
      "Say who taught you something.",
      "Schreibe, wer dir etwas beigebracht hat.",
    ],
  ),
  enTell: entry(
    [
      "پس از say شخص مستقیم نمی‌آید؛ با شخص از tell استفاده می‌شود: {to}.",
      "Say is not followed directly by a person. With a person use tell: {to}.",
      "Nach say steht keine Person ohne to. Mit einer Person benutzt man tell: {to}.",
    ],
    "She told me a secret.",
    [
      "بنویس دیروز کسی به تو چه گفت: … told me …",
      "Write what somebody told you yesterday.",
      "Schreibe, was dir gestern jemand gesagt hat: … told me …",
    ],
  ),
  enThingRelative: entry(
    [
      "who فقط برای آدم‌هاست؛ برای چیزها that یا which می‌آید: {to}.",
      "Who is only for people. For things use that or which: {to}.",
      "Who steht nur für Personen. Für Dinge steht that oder which: {to}.",
    ],
    "This is the song that I like.",
    [
      "یک شیء را با This is the … that توصیف کن.",
      "Describe an object with This is the … that.",
      "Beschreibe einen Gegenstand mit This is the … that.",
    ],
  ),
  enMissingWho: entry(
    [
      "دو جمله را who به هم وصل می‌کند: {to}.",
      "Who joins the two sentences: {to}.",
      "Who verbindet die beiden Sätze: {to}.",
    ],
    "I have a cousin who lives in Rome.",
    [
      "با I have a friend who یک جمله بنویس.",
      "Write a sentence with I have a friend who.",
      "Schreibe einen Satz mit I have a friend who.",
    ],
  ),
  enWhereNoIn: entry(
    [
      "where خودش مکان را نشان می‌دهد؛ in یا at دوباره نمی‌آید: {to}.",
      "Where already shows the place, so in or at is not repeated: {to}.",
      "Where nennt den Ort schon. Deshalb steht kein in oder at mehr: {to}.",
    ],
    "That is the house where they live.",
    [
      "با This is the town where یک جمله بنویس.",
      "Write a sentence with This is the town where.",
      "Schreibe einen Satz mit This is the town where.",
    ],
  ),
  enOrdinal: entry(
    [
      "برای تولد عدد ترتیبی می‌آید: {to}.",
      "A birthday takes an ordinal number: {to}.",
      "Beim Geburtstag steht die Ordnungszahl: {to}.",
    ],
    "We celebrated her twentieth birthday.",
    [
      "بنویس تولد بعدی‌ات چندمین تولد توست.",
      "Say which birthday your next one is.",
      "Schreibe, dein wievielter Geburtstag der nächste ist.",
    ],
  ),
  enExactMillion: entry(
    [
      "بعد از عدد مشخص، hundred، thousand، million و billion بدون s و بدون of می‌آیند: {to}.",
      "After an exact number, hundred, thousand, million and billion take no -s and no of: {to}.",
      "Nach einer genauen Zahl stehen hundred, thousand, million und billion ohne -s und ohne of: {to}.",
    ],
    "Two million people live in this city.",
    [
      "با three hundred و five million دو جمله بنویس.",
      "Write two sentences with three hundred and five million.",
      "Schreibe zwei Sätze mit three hundred und five million.",
    ],
  ),
  enMillionsOf: entry(
    [
      "پس از millions، thousands و hundreds حرف اضافهٔ of می‌آید: {to}.",
      "Millions, thousands and hundreds are followed by of: {to}.",
      "Nach millions, thousands und hundreds steht of: {to}.",
    ],
    "Thousands of people visit the castle.",
    [
      "با hundreds of یک جمله بنویس.",
      "Write a sentence with hundreds of.",
      "Schreibe einen Satz mit hundreds of.",
    ],
  ),
  enPastChain: entry(
    [
      "هر دو کار در گذشته بودند؛ پس فعل دوم هم گذشته می‌آید: {to}.",
      "Both actions are in the past, so the second verb is past as well: {to}.",
      "Beide Handlungen sind vergangen. Deshalb steht auch das zweite Verb in der Vergangenheit: {to}.",
    ],
    "Last night we cooked and watched a film.",
    [
      "بنویس دیروز دو کار پشت سر هم چه کردی.",
      "Write two things you did one after the other yesterday.",
      "Schreibe zwei Dinge, die du gestern nacheinander gemacht hast.",
    ],
  ),
  enMine: entry(
    [
      "وقتی اسم پس از آن نمی‌آید، mine، yours، hers، ours یا theirs می‌آید: {to}.",
      "Without a noun after it, use mine, yours, hers, ours or theirs: {to}.",
      "Ohne Nomen dahinter steht mine, yours, hers, ours oder theirs: {to}.",
    ],
    "That umbrella is mine.",
    [
      "دو چیز را نام ببر و بنویس مال کیست.",
      "Name two things and say whose they are.",
      "Nenne zwei Dinge und schreibe, wem sie gehören: mine, hers …",
    ],
  ),
  enMissingBe: entry(
    [
      "در انگلیسی پیش از صفت فعل be لازم است: {to}.",
      "An adjective needs a form of be before it: {to}.",
      "Vor dem Adjektiv braucht der englische Satz eine Form von be: {to}.",
    ],
    "If you are tired, sit down.",
    [
      "دربارهٔ حال خودت دو جمله با I am بنویس.",
      "Write two sentences about how you feel with I am.",
      "Schreibe zwei Sätze mit I am über dein Befinden.",
    ],
  ),
  enNoAPlural: entry(
    [
      "پیش از اسم جمع a یا an نمی‌آید: {to}.",
      "A or an does not stand before a plural noun: {to}.",
      "Vor einem Nomen im Plural steht kein a oder an: {to}.",
    ],
    "They are kind neighbours.",
    [
      "دو نفر را با They are … توصیف کن.",
      "Describe two people with They are …",
      "Beschreibe zwei Personen mit They are …",
    ],
  ),
  enOwnerName: entry(
    [
      "برای نشان دادن مالکیت، پس از نام 's می‌آید: {to}.",
      "A name takes 's to show who something belongs to: {to}.",
      "Der Besitzer bekommt im Englischen 's: {to}.",
    ],
    "Maria's brother lives in Oslo.",
    [
      "بنویس خواهر یا برادر یکی از دوستانت چه می‌کند.",
      "Write about the brother or sister of a friend.",
      "Schreibe über den Bruder oder die Schwester einer Freundin oder eines Freundes.",
    ],
  ),
  enOneOfThem: entry(
    [
      "one of دربارهٔ چند چیز است؛ پس them می‌آید، نه it.",
      "One of speaks about several things, so use them, not it.",
      "One of bezieht sich auf mehrere Dinge. Deshalb steht them, nicht it.",
    ],
    "I tried two jackets. One of them was too small.",
    [
      "با one of them یک جمله بنویس.",
      "Write a sentence with one of them.",
      "Schreibe einen Satz mit one of them.",
    ],
  ),
  enHelpBase: entry(
    [
      "پس از help و شخص، فعل ساده می‌آید: {to}.",
      "After help and a person, use the base form: {to}.",
      "Nach help und einer Person steht die Grundform: {to}.",
    ],
    "She helped me carry the boxes.",
    [
      "بنویس به چه کسی در چه کاری کمک کردی: I helped …",
      "Say whom you helped and with what: I helped …",
      "Schreibe, wem du wobei geholfen hast: I helped …",
    ],
  ),
  enAsWellAs: entry(
    [
      "برای وصل کردن دو بخش، as well as کامل می‌آید.",
      "Use the full phrase as well as to join two parts.",
      "Zwei Teile verbindet man mit dem vollständigen Ausdruck as well as.",
    ],
    "She works in Paris as well as in Rome.",
    [
      "دو جا را که دوست داری با as well as به هم وصل کن.",
      "Join two places you like with as well as.",
      "Verbinde zwei Orte, die du magst, mit as well as.",
    ],
  ),
  enOneNegative: entry(
    [
      "در هر جملهٔ انگلیسی یک نشانهٔ منفی کافی است: {to}.",
      "One negative word is enough in an English clause: {to}.",
      "In einem englischen Satz genügt eine Verneinung: {to}.",
    ],
    "I didn't see anybody. Nobody came.",
    [
      "بنویس چه چیزی نداری: I don't have any …",
      "Say what you don't have with any.",
      "Schreibe mit any, was du nicht hast: I don't have any …",
    ],
  ),
  enNegation: entry(
    [
      "برای منفی کردن فعل اصلی در زمان حال don't یا doesn't می‌آید: {to}.",
      "To make a main verb negative in the present, use don't or doesn't: {to}.",
      "Ein Vollverb verneint man im Präsens mit don't oder doesn't: {to}.",
    ],
    "He doesn't like coffee.",
    [
      "دو چیز را که دوست نداری بنویس.",
      "Write two things you don't like.",
      "Schreibe zwei Dinge, die du nicht magst.",
    ],
  ),
} as const satisfies Record<string, Entry>;
export type EverydayError = keyof typeof entries;

export const everydayNote = (
  id: EverydayError,
  support: Support,
  to: string,
  from: string,
) =>
  entries[id].rule[support]
    .replace("{to}", () => to)
    .replace("{from}", () => from);
/** A comparable sentence and a short exercise for each of these rules. */
export const everydayPractice: Readonly<
  Record<string, { example: string; followup: Record<Support, string> }>
> = Object.fromEntries(
  Object.entries(entries).map(([id, e]) => [
    id,
    { example: e.example, followup: { ...e.task } },
  ]),
);
