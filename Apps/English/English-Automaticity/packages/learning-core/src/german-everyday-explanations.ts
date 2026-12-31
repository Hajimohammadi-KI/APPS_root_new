// One rule, one example and one short exercise for every kind of error in
// german-everyday-errors. {to} is the corrected part, {from} the draft.
type Support = "fa" | "de" | "en";
type Three = Readonly<Record<Support, string>>;
interface Entry {
  readonly rule: Three;
  readonly example: string;
  readonly task: Three;
}
const entry = (
  fa: string,
  en: string,
  de: string,
  example: string,
  task: readonly [fa: string, en: string, de: string],
): Entry => ({
  rule: { fa, en, de },
  example,
  task: { fa: task[0], en: task[1], de: task[2] },
});

const entries = {
  deCaseForm: entry(
    "حرف تعریف باید با جنس و شمار اسم هماهنگ باشد: {to}.",
    "The determiner has to match the gender and number of the noun: {to}.",
    "Der Artikel richtet sich nach Genus und Numerus des Nomens: {to}.",
    "Ich habe keine Zeit.",
    [
      "سه اسم مؤنث را با keine بنویس.",
      "Write three feminine nouns with keine.",
      "Schreibe drei feminine Nomen mit keine.",
    ],
  ),
  deCasePreposition: entry(
    "بعد از این حرف اضافه حالت اسم ثابت است (mit، nach، von، zu، aus، bei با داتیو؛ für، ohne، gegen، durch با آکوزاتیو): {to}.",
    "This preposition always takes the same case (mit, nach, von, zu, aus, bei: dative; für, ohne, gegen, durch: accusative): {to}.",
    "Diese Präposition verlangt immer denselben Kasus (mit, nach, von, zu, aus, bei: Dativ; für, ohne, gegen, durch: Akkusativ): {to}.",
    "Nach dem Essen gehen wir ohne den Hund spazieren.",
    [
      "یک جمله با mit و یک جمله با für بنویس.",
      "Write one sentence with mit and one with für.",
      "Schreibe einen Satz mit mit und einen mit für.",
    ],
  ),
  deShortArticle: entry(
    "در im، am، zum، vom، beim و ins حرف تعریف dem یا das پنهان است. این شکل کوتاه پیش از اسم مؤنث یا جمع نمی‌آید و حرف تعریف دومی هم نمی‌گیرد: {to}.",
    "im, am, zum, vom, beim and ins already contain dem or das. The short form does not fit a feminine or plural noun, and no second article follows it: {to}.",
    "In im, am, zum, vom, beim und ins steckt schon dem oder das. Die Kurzform passt nicht zu einem femininen Nomen oder einem Plural, und kein zweiter Artikel folgt: {to}.",
    "Ich bin im Garten, und sie ist in der Küche.",
    [
      "یک جمله با im و یک جمله با in der بنویس.",
      "Write one sentence with im and one with in der.",
      "Schreibe einen Satz mit im und einen mit in der.",
    ],
  ),
  deCasePlace: entry(
    "in، an، auf، unter و مانند آن‌ها برای جا (wo?) داتیو و برای حرکت به‌سوی جایی (wohin?) آکوزاتیو می‌گیرند: {to}.",
    "in, an, auf, unter and similar words take the dative for a place (wo?) and the accusative for a goal (wohin?): {to}.",
    "in, an, auf, unter und ähnliche Präpositionen stehen bei einem Ort (wo?) mit Dativ, bei einem Ziel (wohin?) mit Akkusativ: {to}.",
    "Die Lampe steht auf dem Tisch. Ich stelle die Lampe auf den Tisch.",
    [
      "بنویس یک چیز کجاست و آن را کجا می‌گذاری.",
      "Say where a thing is and where you put it.",
      "Schreibe, wo etwas liegt und wohin du es legst.",
    ],
  ),
  deThereIs: entry(
    "بعد از es gibt همیشه آکوزاتیو می‌آید: {to}.",
    "After es gibt the noun is always in the accusative: {to}.",
    "Nach es gibt steht immer der Akkusativ: {to}.",
    "Es gibt einen Garten hinter dem Haus.",
    [
      "با es gibt دو چیز را در محله‌ات نام ببر.",
      "Name two things in your area with es gibt.",
      "Nenne mit es gibt zwei Dinge in deiner Gegend.",
    ],
  ),
  deCaseIs: entry(
    "بعد از sein اسم در حالت نومیناتیو می‌ماند و حرف تعریف با جنس آن هماهنگ است: {to}.",
    "After sein the noun stays in the nominative, and its determiner shows the gender: {to}.",
    "Nach sein steht das Nomen im Nominativ, und der Artikel zeigt das Genus: {to}.",
    "Das ist das schönste Zimmer.",
    [
      "با Das ist سه وسیلهٔ اتاقت را معرفی کن.",
      "Introduce three things in your room with Das ist.",
      "Stelle mit Das ist drei Dinge in deinem Zimmer vor.",
    ],
  ),
  deCaseObject: entry(
    "این اسم مفعول مستقیم فعل است و در حالت آکوزاتیو می‌آید: {to}.",
    "The noun is the direct object of the verb, so it is in the accusative: {to}.",
    "Das Nomen ist das direkte Objekt des Verbs und steht im Akkusativ: {to}.",
    "Ich mag den Kurs sehr.",
    [
      "بنویس کدام درس و کدام غذا را دوست داری.",
      "Say which course and which food you like.",
      "Schreibe, welchen Kurs und welches Essen du magst.",
    ],
  ),
  deEnough: entry(
    "genug پس از صفت می‌آید: {to}.",
    "genug comes after the adjective: {to}.",
    "genug steht hinter dem Adjektiv: {to}.",
    "Der Raum ist groß genug.",
    [
      "با warm genug یا alt genug یک جمله بنویس.",
      "Write a sentence with warm genug or alt genug.",
      "Schreibe einen Satz mit warm genug oder alt genug.",
    ],
  ),
  deVerbNoPreposition: entry(
    "zustimmen بدون mit و مستقیم با Dativ می‌آید: {to}.",
    "zustimmen takes the dative without mit: {to}.",
    "zustimmen steht ohne mit direkt mit dem Dativ: {to}.",
    "Ich stimme deinem Vorschlag zu.",
    [
      "بنویس با چه نظری موافقی: Ich stimme … zu.",
      "Say which opinion you agree with: Ich stimme … zu.",
      "Schreibe, welcher Meinung du zustimmst: Ich stimme … zu.",
    ],
  ),
  deInCountry: entry(
    "نام بیشتر کشورها حرف تعریف ندارد؛ پس in می‌آید، نه im: {to}.",
    "Most country names have no article, so use in, not im: {to}.",
    "Die meisten Ländernamen haben keinen Artikel. Deshalb steht in, nicht im: {to}.",
    "In Italien ist es im Sommer heiß.",
    [
      "دربارهٔ آب‌وهوای یک کشور جمله‌ای با In … بنویس.",
      "Write about the weather in one country. Begin with In …",
      "Schreibe über das Wetter in einem Land. Beginne mit In …",
    ],
  ),
  deDativeVerb: entry(
    "helfen، danken، gehören، gefallen و antworten مفعول داتیو می‌گیرند: {to}.",
    "helfen, danken, gehören, gefallen and antworten take a dative object: {to}.",
    "helfen, danken, gehören, gefallen und antworten stehen mit dem Dativ: {to}.",
    "Das Fahrrad gehört meiner Tante.",
    [
      "بنویس به چه کسی کمک می‌کنی و از چه کسی تشکر می‌کنی.",
      "Say whom you help and whom you thank.",
      "Schreibe, wem du hilfst und wem du dankst.",
    ],
  ),
  deDativePronoun: entry(
    "این فعل ضمیر داتیو می‌گیرد: {to}، نه {from}.",
    "This verb takes a dative pronoun: {to}, not {from}.",
    "Dieses Verb verlangt ein Pronomen im Dativ: {to}, nicht {from}.",
    "Kannst du mir bitte helfen?",
    [
      "بنویس چه چیزی را می‌پسندی. با Mir gefällt شروع کن.",
      "Say what you like. Begin with Mir gefällt.",
      "Schreibe, was du schön findest. Beginne mit Mir gefällt.",
    ],
  ),
  deAccusativePronoun: entry(
    "این فعل ضمیر آکوزاتیو می‌گیرد: {to}، نه {from}.",
    "This verb takes an accusative pronoun: {to}, not {from}.",
    "Dieses Verb verlangt ein Pronomen im Akkusativ: {to}, nicht {from}.",
    "Wir besuchen dich am Sonntag.",
    [
      "سه جمله با mich، dich و ihn بنویس.",
      "Write three sentences with mich, dich and ihn.",
      "Schreibe drei Sätze mit mich, dich und ihn.",
    ],
  ),
  deReflexive: entry(
    "در این فعل بازتابی ضمیر در حالت آکوزاتیو است: {to}.",
    "The pronoun of this reflexive verb is in the accusative: {to}.",
    "Bei diesem reflexiven Verb steht das Pronomen im Akkusativ: {to}.",
    "Ich interessiere mich für Geschichte.",
    [
      "بنویس به چه چیزی علاقه داری و منتظر چه چیز خوشایندی هستی.",
      "Say what interests you and what you look forward to.",
      "Schreibe, wofür du dich interessierst und worauf du dich freust.",
    ],
  ),
  deReflexiveDative: entry(
    "وقتی جمله مفعول دیگری هم دارد، ضمیر بازتابی داتیو می‌شود: {to}.",
    "When the sentence has another object, the reflexive pronoun is in the dative: {to}.",
    "Gibt es im Satz noch ein Objekt, steht das Reflexivpronomen im Dativ: {to}.",
    "Ich wasche mir die Hände.",
    [
      "صبح چه کارهایی می‌کنی؟ با mir بنویس.",
      "Describe your morning with mir.",
      "Beschreibe deinen Morgen mit mir.",
    ],
  ),
  deTwoObjects: entry(
    "گیرندهٔ چیز داتیو است و خودِ چیز آکوزاتیو: {to}.",
    "The person who receives something is in the dative, the thing in the accusative: {to}.",
    "Die Person, die etwas bekommt, steht im Dativ, die Sache im Akkusativ: {to}.",
    "Sie zeigt ihrer Freundin ein Foto.",
    [
      "بنویس برای تولد به چه کسی چه چیزی می‌دهی.",
      "Say what you give to whom for a birthday.",
      "Schreibe, wem du was zum Geburtstag schenkst.",
    ],
  ),
  deAdjectiveEnding: entry(
    "پایانهٔ صفت از جنس، حالت و حرف تعریف پیش از آن می‌آید: {to}.",
    "The adjective ending follows from the gender, the case and the determiner before it: {to}.",
    "Die Adjektivendung ergibt sich aus Genus, Kasus und dem Artikel davor: {to}.",
    "Ich trinke gern kaltes Wasser.",
    [
      "سه اسم اتاقت را با یک صفت بنویس.",
      "Describe three things in your room with an adjective.",
      "Beschreibe drei Dinge in deinem Zimmer mit einem Adjektiv.",
    ],
  ),
  deDativePlural: entry(
    "در داتیو جمع بیشتر اسم‌ها -n می‌گیرند: {to}.",
    "In the dative plural most nouns end in -n: {to}.",
    "Im Dativ Plural enden die meisten Nomen auf -n: {to}.",
    "Wir spielen mit den Kindern.",
    [
      "یک جمله با mit و یک اسم جمع بنویس.",
      "Write a sentence with mit and a plural noun.",
      "Schreibe einen Satz mit mit und einem Nomen im Plural.",
    ],
  ),
  dePluralForm: entry(
    "پایانهٔ -n فقط برای داتیو جمع است؛ اینجا شکل عادی جمع می‌آید: {to}.",
    "The extra -n belongs to the dative plural only. Here the ordinary plural is needed: {to}.",
    "Das zusätzliche -n gehört nur zum Dativ Plural. Hier steht der normale Plural: {to}.",
    "Meine Freunde kaufen Äpfel.",
    [
      "بنویس چه میوه‌هایی می‌خری.",
      "Say which fruit you buy.",
      "Schreibe, welches Obst du kaufst.",
    ],
  ),
  dePluralAfterNumber: entry(
    "بعد از viele یا عدد بزرگ‌تر از یک، اسم جمع می‌آید: {to}.",
    "After viele or a number above one, the noun is in the plural: {to}.",
    "Nach viele oder einer Zahl über eins steht das Nomen im Plural: {to}.",
    "Wir haben drei Hunde.",
    [
      "بنویس چند کتاب، دوست و صندلی داری.",
      "Say how many books, friends and chairs you have.",
      "Schreibe, wie viele Bücher, Freunde und Stühle du hast.",
    ],
  ),
  dePastForm: entry(
    "این فعل قوی است و گذشتهٔ خودش را دارد؛ پایانهٔ -te نمی‌گیرد.",
    "This is a strong verb with its own past form. It does not take the ending -te.",
    "Das ist ein starkes Verb mit eigener Präteritumform. Es bekommt keine Endung -te.",
    "Sie ging früh nach Hause.",
    [
      "گذشتهٔ سادهٔ gehen، finden و trinken را بنویس و با هرکدام یک جمله بساز.",
      "Write the simple past of gehen, finden and trinken, and one sentence with each.",
      "Schreibe das Präteritum von gehen, finden und trinken und bilde je einen Satz.",
    ],
  ),
  deNounVerbNumber: entry(
    "فاعل جمع است؛ پس فعل هم صورت جمع می‌گیرد.",
    "The subject is plural, so the verb takes the plural form.",
    "Das Subjekt steht im Plural. Deshalb steht auch das Verb im Plural.",
    "Die Schuhe passen gut.",
    [
      "سه جمله با فاعل جمع بنویس و زیر فعل خط بکش.",
      "Write three sentences with a plural subject and underline the verb.",
      "Schreibe drei Sätze mit einem Subjekt im Plural und unterstreiche das Verb.",
    ],
  ),
  dePresentationTopic: entry(
    "برای موضوع سخنرانی یا نوشته از واژهٔ Thema استفاده می‌شود.",
    "For the subject matter of a presentation or essay, use the noun Thema.",
    "Der inhaltliche Gegenstand eines Vortrags oder Aufsatzes heißt Thema.",
    "Wir suchen ein Thema für unser Referat.",
    [
      "یک موضوع برای سخنرانی انتخاب کن و یک جمله بنویس.",
      "Choose a topic for a presentation and write a sentence.",
      "Wähle ein Thema für einen Vortrag und schreibe einen Satz.",
    ],
  ),
  deCoordinatedStatement: entry(
    "در دو جملهٔ خبری مستقل، und جایگاه اول جملهٔ دوم را اشغال نمی‌کند. اگر فاعل را دوباره می‌نویسی و قید آغازین وجود ندارد، ابتدا فاعل و سپس فعل صرف‌شده را بیاور.",
    "Und does not occupy the first position of the next independent statement. With no fronted phrase, put the repeated subject before the finite verb.",
    "Und besetzt nicht das Vorfeld des nächsten selbstständigen Aussagesatzes. Ohne vorangestellten Satzteil steht das erneut genannte Subjekt vor dem finiten Verb.",
    "Ich habe gekocht und ich habe danach gegessen.",
    [
      "دو جملهٔ خبری مستقل را با und به هم وصل کن.",
      "Join two independent statements with und.",
      "Verbinde zwei selbstständige Aussagesätze mit und.",
    ],
  ),
  deVerbSecond: entry(
    "بخش اول جمله جای اول را گرفته است؛ فعل صرف‌شده باید دوم باشد و فاعل پس از آن بیاید.",
    "The first phrase fills the first position. The finite verb comes second and the subject follows it.",
    "Der erste Satzteil besetzt die erste Position. Das finite Verb steht an zweiter Stelle, danach kommt das Subjekt.",
    "Nach der Arbeit gehe ich schwimmen.",
    [
      "سه جمله بنویس که با زمان یا مکان شروع شوند.",
      "Write three sentences that begin with a time or a place.",
      "Schreibe drei Sätze, die mit einer Zeit oder einem Ort beginnen.",
    ],
  ),
  deInfinitiveLast: entry(
    "مصدر پس از فعل وجهی در پایان جمله می‌آید؛ مفعول پیش از آن است.",
    "After a modal verb the infinitive stands at the end. The object comes before it.",
    "Nach einem Modalverb steht der Infinitiv am Ende. Das Objekt steht davor.",
    "Sie will heute Tennis spielen.",
    [
      "سه جمله با können، wollen و müssen بنویس و مصدر را در پایان بگذار.",
      "Write three sentences with können, wollen and müssen and put the infinitive at the end.",
      "Schreibe drei Sätze mit können, wollen und müssen und setze den Infinitiv ans Ende.",
    ],
  ),
  deVehicle: entry(
    "وسیلهٔ رفت‌وآمد پس از mit با حرف تعریف Dativ می‌آید: mit dem یا mit der.",
    "A means of transport takes the article in the dative after mit: mit dem or mit der.",
    "Ein Verkehrsmittel steht nach mit mit dem Artikel im Dativ: mit dem oder mit der.",
    "Wir fahren mit dem Zug.",
    [
      "بنویس با چه وسیله‌ای سر کار، به شهر و به سفر می‌روی.",
      "Write how you travel to work, into town and on holiday.",
      "Schreibe, womit du zur Arbeit, in die Stadt und in den Urlaub fährst.",
    ],
  ),
  deBecauseOf: entry(
    "در نوشتار رسمی پس از wegen و trotz حالت Genitiv می‌آید.",
    "In written German wegen and trotz take the genitive.",
    "In der Schriftsprache steht nach wegen und trotz der Genitiv.",
    "Wegen des Regens bleiben wir hier.",
    [
      "دو جمله با wegen و دو جمله با trotz بنویس.",
      "Write two sentences with wegen and two with trotz.",
      "Schreibe zwei Sätze mit wegen und zwei mit trotz.",
    ],
  ),
  deThan: entry(
    "پس از صفت تفضیلی als می‌آید، نه wie.",
    "After a comparative German uses als, not wie.",
    "Nach dem Komparativ steht als, nicht wie.",
    "Der Bus ist langsamer als die Bahn.",
    [
      "دو شهر را با سه صفت تفضیلی مقایسه کن.",
      "Compare two towns with three comparatives.",
      "Vergleiche zwei Städte mit drei Komparativen.",
    ],
  ),
  deMuch: entry(
    "این اسم در اینجا شمارش‌پذیر نیست؛ پس viel بدون پایانه می‌آید، نه viele.",
    "The noun is uncountable here, so it takes viel without an ending, not viele.",
    "Das Nomen ist hier nicht zählbar. Deshalb steht viel ohne Endung, nicht viele.",
    "Er hat viel Geduld.",
    [
      "سه جمله با viel Zeit، viel Geld و viele Freunde بنویس.",
      "Write three sentences with viel Zeit, viel Geld and viele Freunde.",
      "Schreibe drei Sätze mit viel Zeit, viel Geld und viele Freunde.",
    ],
  ),
  deVerbTwoSubjects: entry(
    "نهاد دو نفر است، پس فعل جمع می‌آید: {to}.",
    "The subject is two people, so the verb is in the plural: {to}.",
    "Das Subjekt sind zwei Personen. Deshalb steht das Verb im Plural: {to}.",
    "Meine Schwester und ich kochen heute.",
    [
      "بنویس تو و یک دوستت آخر هفته چه می‌کنید.",
      "Say what you and a friend do at the weekend.",
      "Schreibe, was ein Freund und du am Wochenende macht.",
    ],
  ),
  dePerfectHaben: entry(
    "Perfekt این فعل با haben ساخته می‌شود؛ sein بیشتر برای حرکت و تغییر حالت است: {to}.",
    "This verb forms the Perfekt with haben. sein is mostly for movement and change: {to}.",
    "Dieses Verb bildet das Perfekt mit haben. sein steht vor allem bei Bewegung und Veränderung: {to}.",
    "Ich habe lange geschlafen.",
    [
      "سه کار دیروزت را با habe بنویس.",
      "Write three things you did yesterday with habe.",
      "Schreibe drei Dinge von gestern mit habe.",
    ],
  ),
  dePerfectParticiple: entry(
    "در Perfekt بعد از haben یا sein در پایان جمله Partizip II می‌آید: {to}.",
    "In the Perfekt, haben or sein needs the past participle at the end: {to}.",
    "Im Perfekt steht nach haben oder sein am Satzende das Partizip II: {to}.",
    "Ich habe das nicht verstanden.",
    [
      "Partizip II این فعل‌ها را بنویس: aufstehen، verstehen، kaufen.",
      "Write the past participles of aufstehen, verstehen and kaufen.",
      "Schreibe das Partizip II von aufstehen, verstehen und kaufen.",
    ],
  ),
  deSeparable: entry(
    "این فعل جداشدنی است؛ در جملهٔ اصلی پیشوند به پایان جمله می‌رود: {to}.",
    "This verb is separable. In a main clause its prefix goes to the end: {to}.",
    "Das Verb ist trennbar. Im Hauptsatz steht die Vorsilbe am Ende: {to}.",
    "Der Kurs fängt um neun Uhr an.",
    [
      "با aufstehen و einkaufen دو جمله بنویس.",
      "Write two sentences with aufstehen and einkaufen.",
      "Schreibe zwei Sätze mit aufstehen und einkaufen.",
    ],
  ),
  deParticipleEnd: entry(
    "در Perfekt، Partizip II در پایان جملهٔ اصلی می‌آید و مفعول پیش از آن است: {to}.",
    "In the Perfekt the participle stands at the end, and the object comes before it: {to}.",
    "Im Perfekt steht das Partizip II am Satzende, das Objekt davor: {to}.",
    "Er hat ein Fahrrad gekauft.",
    [
      "بنویس دیروز چه خریدی و چه خوردی.",
      "Say what you bought and ate yesterday.",
      "Schreibe, was du gestern gekauft und gegessen hast.",
    ],
  ),
  deVerbEnd: entry(
    "بعد از weil، dass، ob و wenn فعل صرف‌شده در پایان می‌آید: {to}.",
    "After weil, dass, ob and wenn the finite verb goes to the end: {to}.",
    "Nach weil, dass, ob und wenn steht das konjugierte Verb am Ende: {to}.",
    "Ich bleibe hier, weil ich keine Zeit habe.",
    [
      "با weil بنویس چرا آلمانی یاد می‌گیری.",
      "Say why you learn German with weil.",
      "Schreibe mit weil, warum du Deutsch lernst.",
    ],
  ),
  deNotBehindVerb: entry(
    "در جملهٔ اصلی فعل جای دوم را دارد و nicht بعد از آن می‌آید: {to}.",
    "In a main clause the verb comes second, and nicht follows it: {to}.",
    "Im Hauptsatz steht das Verb an zweiter Stelle, nicht folgt danach: {to}.",
    "Ich weiß nicht.",
    [
      "سه کاری را که نمی‌کنی بنویس.",
      "Write three things you do not do.",
      "Schreibe drei Dinge, die du nicht tust.",
    ],
  ),
  deInfinitiveZu: entry(
    "مصدر وابسته در اینجا zu می‌گیرد: {to}.",
    "The dependent infinitive needs zu here: {to}.",
    "Der abhängige Infinitiv steht hier mit zu: {to}.",
    "Es ist schön, dich zu sehen.",
    [
      "با Ich versuche و Es ist wichtig دو جمله بنویس.",
      "Write two sentences with Ich versuche and Es ist wichtig.",
      "Schreibe zwei Sätze mit Ich versuche und Es ist wichtig.",
    ],
  ),
  deInfinitiveComma: entry(
    "گروه مصدری با zu که به یک اسم (Lust، Zeit، Angst) یا به es وابسته است با ویرگول جدا می‌شود.",
    "An infinitive group with zu that depends on a noun (Lust, Zeit, Angst) or on es is set off by a comma.",
    "Eine Infinitivgruppe mit zu, die von einem Nomen (Lust, Zeit, Angst) oder von es abhängt, wird durch ein Komma abgetrennt.",
    "Ich habe keine Lust, heute zu kochen.",
    [
      "یک جمله با Ich habe Zeit و یک گروه مصدری با zu بنویس.",
      "Write a sentence with Ich habe Zeit and an infinitive group with zu.",
      "Schreibe einen Satz mit Ich habe Zeit und einer Infinitivgruppe mit zu.",
    ],
  ),
  deNounPhraseCapital: entry(
    "در عبارت ثابت die Art und Weise هر دو واژه اسم هستند و با حرف بزرگ شروع می‌شوند.",
    "In the fixed phrase die Art und Weise both words are nouns and start with a capital letter.",
    "In der festen Wendung die Art und Weise sind beide Wörter Nomen und werden großgeschrieben.",
    "Mir gefällt die Art und Weise, wie sie erklärt.",
    [
      "یک جمله با die Art und Weise, wie بنویس.",
      "Write a sentence with die Art und Weise, wie.",
      "Schreibe einen Satz mit die Art und Weise, wie.",
    ],
  ),
  deModalNoZu: entry(
    "بعد از فعل وجهی (können، müssen، sollen، dürfen) مصدر بدون zu می‌آید: {to}.",
    "After a modal verb (können, müssen, sollen, dürfen) the infinitive has no zu: {to}.",
    "Nach einem Modalverb (können, müssen, sollen, dürfen) steht der Infinitiv ohne zu: {to}.",
    "Sie kann gut singen.",
    [
      "سه کاری را که خوب بلدی با können بنویس.",
      "Write three things you can do well with können.",
      "Schreibe mit können drei Dinge, die du gut kannst.",
    ],
  ),
  deRemember: entry(
    "برای گفتن اینکه چه چیزی یا چه کسی را به یاد می‌آوری، پس از sich erinnern از an و حالت آکوزاتیو استفاده کن.",
    "Use sich erinnern with an and the accusative to say who or what you remember.",
    "Woran oder an wen erinnerst du dich? Auf sich erinnern folgt hier an mit Akkusativ.",
    "Ich erinnere mich an den Urlaub.",
    [
      "با Ich erinnere mich an از یک خاطره بنویس.",
      "Describe a memory starting with Ich erinnere mich an.",
      "Beschreibe eine Erinnerung mit Ich erinnere mich an.",
    ],
  ),
  deVerbPreposition: entry(
    "این فعل یا صفت حرف اضافهٔ ثابتی دارد: {to}.",
    "This verb or adjective has a fixed preposition: {to}.",
    "Dieses Verb oder Adjektiv hat eine feste Präposition: {to}.",
    "Ich warte auf meine Schwester.",
    [
      "با warten auf و träumen von دو جمله بنویس.",
      "Write two sentences with warten auf and träumen von.",
      "Schreibe zwei Sätze mit warten auf und träumen von.",
    ],
  ),
  deVerbPrepositionCase: entry(
    "در این ترکیب ثابتِ فعل و حرف اضافه، اسم آکوزاتیو است: {to}.",
    "In this fixed verb and preposition pair the noun is in the accusative: {to}.",
    "In dieser festen Verbindung von Verb und Präposition steht das Nomen im Akkusativ: {to}.",
    "Wir sprechen über den Plan.",
    [
      "با sprechen über و denken an دو جمله بنویس.",
      "Write two sentences with sprechen über and denken an.",
      "Schreibe zwei Sätze mit sprechen über und denken an.",
    ],
  ),
  deRelativeForm: entry(
    "جنس ضمیر موصولی از اسم پیش از آن و حالتش از نقش آن در جملهٔ وابسته می‌آید: {to}.",
    "A relative pronoun takes its gender from the noun before it and its case from its role in the clause: {to}.",
    "Das Relativpronomen richtet sich im Genus nach dem Nomen davor, im Kasus nach seiner Rolle im Nebensatz: {to}.",
    "Der Mantel, den ich trage, ist warm.",
    [
      "یک کتاب و یک فیلم را با جملهٔ موصولی توصیف کن.",
      "Describe a book and a film with a relative clause.",
      "Beschreibe ein Buch und einen Film mit einem Relativsatz.",
    ],
  ),
  dePoliteWish: entry(
    "برای خواهش مؤدبانه möchte می‌آید؛ mochte گذشتهٔ mögen است.",
    "A polite wish uses möchte. mochte is the past of mögen.",
    "Ein höflicher Wunsch steht mit möchte. mochte ist die Vergangenheit von mögen.",
    "Ich möchte bitte zahlen.",
    [
      "در کافه دو چیز سفارش بده.",
      "Order two things in a café.",
      "Bestelle zwei Dinge in einem Café.",
    ],
  ),
  deSoThat: entry(
    "بعد از um مصدر با zu می‌آید. اگر جملهٔ هدف فاعل و فعل صرف‌شده دارد، damit لازم است.",
    "um goes with zu and an infinitive. With a subject and a finite verb, the purpose needs damit.",
    "um steht mit zu und dem Infinitiv. Mit einem Subjekt und einem konjugierten Verb steht damit.",
    "Ich erkläre es langsam, damit du es verstehst.",
    [
      "با damit بنویس برای کمک به یک دوست چه می‌کنی.",
      "Say with damit what you do to help a friend.",
      "Schreibe mit damit, was du für einen Freund tust.",
    ],
  ),
  deWouldForm: entry(
    "همراه مصدر، شکل {to} می‌آید و چیزی فرضی یا مورد انتظار را بیان می‌کند. wurde گذشتهٔ werden است.",
    "With an infinitive the form is {to}. It tells what would happen. wurde is the past of werden.",
    "Mit einem Infinitiv heißt die Form {to}. Sie sagt, was geschehen würde. wurde ist die Vergangenheit von werden.",
    "Ich glaube, dass ihr das gefallen würde.",
    [
      "با würde بنویس با یک هفتهٔ آزاد چه می‌کردی.",
      "Say with würde what you would do with a free week.",
      "Schreibe mit würde, was du mit einer freien Woche machen würdest.",
    ],
  ),
  deLanguageName: entry(
    "نام زبان در اینجا اسم است و با حرف بزرگ نوشته می‌شود: {to}.",
    "The name of the language is a noun here, so it has a capital letter: {to}.",
    "Der Name der Sprache ist hier ein Nomen und wird großgeschrieben: {to}.",
    "Meine Kinder lernen Englisch.",
    [
      "بنویس کدام زبان‌ها را یاد می‌گیری.",
      "Say which languages you learn.",
      "Schreibe, welche Sprachen du lernst.",
    ],
  ),
  deComparative: entry(
    "صفت تفضیلی آلمانی با -er ساخته می‌شود، نه با mehr: {to}.",
    "German forms the comparative with -er, not with mehr: {to}.",
    "Der Komparativ wird mit -er gebildet, nicht mit mehr: {to}.",
    "Der Zug ist schneller als das Auto.",
    [
      "دو شهر را با هم مقایسه کن.",
      "Compare two cities.",
      "Vergleiche zwei Städte.",
    ],
  ),
  deSoWie: entry(
    "در مقایسهٔ برابر، بعد از so + صفت wie می‌آید: {to}.",
    "For equal things German uses so + adjective + wie: {to}.",
    "Bei gleichen Dingen steht so + Adjektiv + wie: {to}.",
    "Mein Bruder ist so groß wie ich.",
    [
      "دو نفر را با so … wie مقایسه کن.",
      "Compare two people with so … wie.",
      "Vergleiche zwei Personen mit so … wie.",
    ],
  ),
  deSuperlative: entry(
    "پیش از اسم، صفت عالی با حرف تعریف می‌آید؛ am …sten بدون اسم است: {to}.",
    "Before a noun the superlative needs an article. am …sten stands without a noun: {to}.",
    "Vor einem Nomen steht der Superlativ mit Artikel. am …sten steht ohne Nomen: {to}.",
    "Das ist der schönste Park.",
    [
      "بهترین کتاب و زیباترین شهر را بنویس.",
      "Write down the best book and the most beautiful city.",
      "Schreibe das beste Buch und die schönste Stadt auf.",
    ],
  ),
  deNotAdjective: entry(
    "صفت و قید با nicht منفی می‌شوند و اسم با kein: {to}.",
    "Negate an adjective or adverb with nicht and a noun with kein: {to}.",
    "Adjektive und Adverbien verneint man mit nicht, Nomen mit kein: {to}.",
    "Ich bin nicht krank.",
    [
      "بنویس سه چیز چگونه نیستند.",
      "Say what three things are not like.",
      "Schreibe, wie drei Dinge nicht sind.",
    ],
  ),
  deNoNoun: entry(
    "اسم بدون حرف تعریف یا با ein با kein منفی می‌شود: {to}.",
    "Negate a noun without an article or with ein by using kein: {to}.",
    "Ein Nomen ohne Artikel oder mit ein verneint man mit kein: {to}.",
    "Wir haben keinen Hund.",
    [
      "سه چیزی را که نداری بنویس.",
      "Write three things you do not have.",
      "Schreibe drei Dinge, die du nicht hast.",
    ],
  ),
  deToPlace: entry(
    "مقصدِ شهر و کشور بدون حرف تعریف با nach می‌آید و خانه با nach Hause: {to}.",
    "Use nach for cities, countries without an article and for nach Hause: {to}.",
    "Bei Städten, Ländern ohne Artikel und beim Weg nach Hause steht nach: {to}.",
    "Wir fahren nach Wien.",
    [
      "بنویس به کدام دو شهر می‌خواهی بروی.",
      "Say which two cities you want to go to.",
      "Schreibe, in welche zwei Städte du reisen willst.",
    ],
  ),
  deCountryArticle: entry(
    "کشورهایی که حرف تعریف دارند برای مقصد in + آکوزاتیو می‌گیرند: {to}.",
    "Countries with an article take in and the accusative for a destination: {to}.",
    "Länder mit Artikel stehen als Ziel mit in und Akkusativ: {to}.",
    "Wir reisen in die Schweiz.",
    [
      "دربارهٔ سفر به دو کشورِ دارای حرف تعریف بنویس.",
      "Write about trips to two countries with an article.",
      "Schreibe über Reisen in zwei Länder mit Artikel.",
    ],
  ),
  deTimePreposition: entry(
    "برای ساعت um، برای روز و بخش‌های روز am و برای ماه و فصل im می‌آید: {to}.",
    "Use um for the clock, am for days and parts of the day, im for months and seasons: {to}.",
    "Bei der Uhrzeit steht um, bei Tagen und Tageszeiten am, bei Monaten und Jahreszeiten im: {to}.",
    "Am Montag treffen wir uns um acht Uhr.",
    [
      "برنامهٔ یک روزت را با um و am بنویس.",
      "Describe one day with um and am.",
      "Beschreibe einen Tag mit um und am.",
    ],
  ),
  deYear: entry(
    "سال در آلمانی بدون حرف اضافه یا با im Jahr می‌آید: {to}.",
    "German gives a year without a preposition or with im Jahr: {to}.",
    "Eine Jahreszahl steht ohne Präposition oder mit im Jahr: {to}.",
    "2019 habe ich angefangen.",
    [
      "سه سال مهم زندگی‌ات را بنویس.",
      "Write about three important years.",
      "Schreibe über drei wichtige Jahre.",
    ],
  ),
  deSince: entry(
    "کاری که در گذشته شروع شده و هنوز ادامه دارد با seit + داتیو می‌آید: {to}.",
    "Something that began in the past and still goes on takes seit and the dative: {to}.",
    "Was früher begann und noch andauert, steht mit seit und Dativ: {to}.",
    "Seit drei Monaten wohne ich hier.",
    [
      "بنویس از کی آلمانی یاد می‌گیری.",
      "Say how long you have been learning German.",
      "Schreibe, seit wann du Deutsch lernst.",
    ],
  ),
  deGreeting: entry(
    "در این عبارت ثابت پایانهٔ صفت با جنس و حالت اسم هماهنگ است: {to}.",
    "In this set phrase the adjective ending matches the gender and case of the noun: {to}.",
    "In dieser festen Formel passt die Adjektivendung zu Genus und Kasus: {to}.",
    "Schönes Wochenende und viele Grüße!",
    [
      "پایان یک ایمیل رسمی و یک پیام دوستانه را بنویس.",
      "Write the ending of a formal email and of a message to a friend.",
      "Schreibe den Schluss einer formellen E-Mail und einer Nachricht an Freunde.",
    ],
  ),
} as const satisfies Record<string, Entry>;
export type GermanEverydayError = keyof typeof entries;

export const germanEverydayNote = (
  id: GermanEverydayError,
  support: Support,
  to: string,
  from: string,
) =>
  entries[id].rule[support]
    .replace("{to}", () => to)
    .replace("{from}", () => from);
/** A comparable sentence and a short exercise for each of these rules. */
export const germanEverydayPractice: Readonly<
  Record<string, { example: string; followup: Record<Support, string> }>
> = Object.fromEntries(
  Object.entries(entries).map(([id, e]) => [
    id,
    { example: e.example, followup: { ...e.task } },
  ]),
);
