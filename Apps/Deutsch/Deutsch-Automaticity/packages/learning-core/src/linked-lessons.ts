// Explanations for interacting changes. The learner sees the reason for each
// changed span and a fresh example for the first one, in their chosen language.
const text = (en: string, de: string, fa: string) => ({ en, de, fa });

export const linkedPractice = {
  // Lexical choices in letters, work and study applications. Teach the
  // contrasting roles explicitly rather than offering an unexplained swap.
  enArriveAt: {
    note: text(
      "Use arrive in with a city or country and arrive at with a specific place such as a station. Keep the location unchanged.",
      "Vor einer Stadt oder einem Land steht arrive in, vor einem bestimmten Ort wie einem Bahnhof arrive at. Behalte den Ort bei.",
      "برای شهر یا کشور از arrive in و برای محل مشخصی مثل ایستگاه از arrive at استفاده کن. نام مکان را حفظ کن.",
    ),
    example: "We arrived in Rome and met at the station.",
    followup: text(
      "Write when you arrived in a city and at your hotel.",
      "Beschreibe, wann du in einer Stadt und wann du im Hotel angekommen bist.",
      "با arrive زمان رسیدن به یک شهر و یک هتل را بنویس.",
    ),
  },
  enPosition: {
    note: text(
      "When requesting a position, apply for the job. The organisation you contact follows apply to.",
      "Bewirb dich mit apply for um eine Stelle. Die Organisation, bei der du dich bewirbst, folgt auf apply to.",
      "برای درخواست شغل از apply for استفاده کن. نام سازمانی که برایش درخواست می‌فرستی بعد از apply to می‌آید.",
    ),
    example: "I applied to a local company for a summer job.",
    followup: text(
      "Name a position and the company you are applying to.",
      "Nenne die Stelle und die Firma, bei der du dich bewirbst.",
      "در یک جمله شغل و شرکت مورد درخواستت را ذکر کن.",
    ),
  },
  enWeekday: {
    note: text(
      "Use on for a particular weekday. With a month alone, use in.",
      "Bei einem bestimmten Wochentag steht on. Bei einem Monat ohne Tag steht in.",
      "برای یک روز مشخص هفته از on استفاده کن. پیش از نام ماه به‌تنهایی in می‌آید.",
    ),
    example: "We leave on Friday and return in July.",
    followup: text(
      "Give a weekday and a month for two appointments.",
      "Nenne für zwei Termine einen Wochentag und einen Monat.",
      "برای دو قرار، یک روز هفته و یک ماه تعیین کن.",
    ),
  },
  enPrepositionFrame: {
    note: text(
      "In this meaning the verb and the following object belong together. Use {cue}. Keep the person or subject matter the same.",
      "In dieser Bedeutung gehören Verb und Ergänzung zusammen. Verwende {cue}. Ändere die Person oder das Thema nicht.",
      "در این معنا فعل با حرف اضافهٔ مشخصی به متمم وصل می‌شود. از الگوی «{cue}» استفاده کن و شخص یا موضوع را تغییر نده.",
    ),
    example: "We listened to a talk about investing in education.",
    followup: text(
      "Reuse this verb with a different object.",
      "Schreibe einen zweiten Satz mit demselben Verb und einer anderen Ergänzung.",
      "با همین فعل و یک متمم دیگر جمله‌ای بنویس.",
    ),
  },
  enFutureAction: {
    note: text(
      "To name the intended or completed action after {cue}, use to and the base verb.",
      "Für die beabsichtigte oder erreichte Handlung nach {cue} stehen to und die Grundform des Verbs.",
      "برای بیان کاری که بعد از «{cue}» می‌آید، از to و شکل سادهٔ فعل استفاده کن.",
    ),
    example: "We decided to walk and managed to arrive on time.",
    followup: text(
      "Write one decision and one thing you managed to do.",
      "Schreibe, was du beschlossen und was du geschafft hast.",
      "یک تصمیم و یک کار را که موفق به انجامش شدی بنویس.",
    ),
  },
  enMostGroup: {
    note: text(
      "Use most directly with a general plural. Use most of with a determiner when you mean a particular group.",
      "Vor einem allgemeinen Plural genügt most. Für eine bestimmte Gruppe braucht most of einen Begleiter.",
      "پیش از اسم جمعِ کلی، most کافی است. وقتی گروه مشخصی مد نظر است، بعد از most of حرف تعریف یا تعیین‌کننده بیاور.",
    ),
    example:
      "Most students read often. Most of the students in my class read every day.",
    followup: text(
      "Compare students in general with the students in one class.",
      "Vergleiche Studierende allgemein mit denen in einem Kurs.",
      "دانشجویان به‌طور کلی را با دانشجویان یک کلاس مقایسه کن.",
    ),
  },
  enPluralGroup: {
    note: text(
      "Here {cue} introduces a plural group. Match the noun and its determiner. Check the main verb separately.",
      "Hier bezeichnet {cue} eine Gruppe im Plural. Stimme Nomen und Begleiter aufeinander ab. Prüfe das Hauptverb getrennt.",
      "در اینجا «{cue}» گروهی جمع را معرفی می‌کند. اسم و تعیین‌کننده را هماهنگ کن و فعل اصلی را جداگانه بررسی کن.",
    ),
    example: "These measures affect several families.",
    followup: text(
      "Name two options and then refer to them with these.",
      "Nenne zwei Möglichkeiten und beziehe dich dann mit these auf sie.",
      "دو گزینه نام ببر و سپس با these به آن‌ها اشاره کن.",
    ),
  },
  enConditionalState: {
    note: text(
      "For this imagined present state, use a past form in the if-clause and would plus the base verb for the result.",
      "Für diese gedachte Situation in der Gegenwart steht in der if-Bedingung eine Vergangenheitsform. Die Folge hat would und die Grundform.",
      "برای این وضعیت فرضی در زمان حال، در بند if از شکل گذشته و برای نتیجه از would و شکل سادهٔ فعل استفاده کن.",
    ),
    example: "If I had a garden, I would grow herbs.",
    followup: text(
      "Imagine having more free time. Describe one result.",
      "Stell dir mehr Freizeit vor. Nenne eine Folge.",
      "فرض کن وقت آزاد بیشتری داری. یک نتیجه را بنویس.",
    ),
  },
  enMoreComparative: {
    note: text(
      "Here the adjective already has the comparative ending -er. Keep that ending without adding more.",
      "Das Adjektiv trägt bereits die Vergleichsendung -er. Verwende es ohne zusätzliches more.",
      "صفت با پسوند er تفضیلی شده است. در این عبارت به more نیازی نیست.",
    ),
    example: "The new route is shorter and more convenient.",
    followup: text(
      "Compare two routes using faster and more convenient.",
      "Vergleiche zwei Wege mit faster und more convenient.",
      "دو مسیر را با faster و more convenient مقایسه کن.",
    ),
  },
  // Explain the governing frame, including cases with two different
  // verbs and with a separate closing comma.
  dePositionTwo: {
    note: text(
      "The opening phrase {cue} occupies the first position. Put the finite verb next, then the subject.",
      "Die einleitende Gruppe {cue} besetzt die erste Stelle. Danach folgen das finite Verb und das Subjekt.",
      "عبارت آغازینِ «{cue}» جایگاه اول را گرفته است. پس از آن فعل صرف‌شده و سپس فاعل را بیاور.",
    ),
    example: "Am Nachmittag besuche ich meine Eltern.",
    followup: text(
      "Start with Am Wochenende and describe a plan.",
      "Beginne mit Am Wochenende und nenne einen Plan.",
      "با Am Wochenende شروع کن و برنامه‌ای را توصیف کن.",
    ),
  },
  deContentClause: {
    note: text(
      "This clause states the content of {cue}. Mark its boundary with a comma. The conjunction dass has two s letters. The article or pronoun das has one.",
      "Der Nebensatz gibt hier den Inhalt von {cue} an. Setze ein Komma. Die Konjunktion dass hat ein Doppel-s, der Artikel oder das Pronomen das nur ein s.",
      "این بند محتوای «{cue}» را بیان می‌کند. آن را با ویرگول جدا کن. حرف ربط dass با دو s نوشته می‌شود و حرف تعریف یا ضمیر das با یک s.",
    ),
    example: "Ich hoffe, dass das Gespräch gut verläuft.",
    followup: text(
      "Use dass followed by das to describe a plan.",
      "Schreibe über einen Plan mit dass und anschließendem das.",
      "یک برنامه را با dass و سپس das بیان کن.",
    ),
  },
  deClosingGroup: {
    note: text(
      "The inserted {cue} group ends here. Close it with a comma before returning to the main clause.",
      "Hier endet die eingeschobene Gruppe mit {cue}. Schließe sie vor der Fortsetzung des Hauptsatzes mit einem Komma ab.",
      "گروهِ میانی با «{cue}» اینجا تمام می‌شود. پیش از بازگشت به جملهٔ اصلی، پایان این گروه را با ویرگول مشخص کن.",
    ),
    example: "Sie hofft, ihn bald zu sehen, und schreibt ihm.",
    followup: text(
      "Insert a zu group between two actions.",
      "Schiebe zwischen zwei Handlungen eine Infinitivgruppe mit zu ein.",
      "بین دو کار، یک گروه مصدری با zu بگذار.",
    ),
  },
  deMail: {
    note: text(
      "For an electronic message write E-Mail. Email can name an enamel coating.",
      "Für eine elektronische Nachricht schreibt man E-Mail. Email kann einen Schmelzüberzug bezeichnen.",
      "برای پیام الکترونیکی E-Mail بنویس. واژهٔ Email می‌تواند به معنی لعاب باشد.",
    ),
    example: "Danke für Ihre E-Mail.",
    followup: text(
      "Reply to a short message using E-Mail.",
      "Antworte auf eine Nachricht mit dem Wort E-Mail.",
      "در پاسخ به یک پیام از E-Mail استفاده کن.",
    ),
  },
  deLanguageNoun: {
    note: text(
      "Here {cue} names the language used. Write the language name with a capital letter. A describing adjective stays lowercase.",
      "Hier bezeichnet {cue} die verwendete Sprache. Schreibe die Sprachbezeichnung groß. Ein beschreibendes Adjektiv bleibt klein.",
      "اینجا «{cue}» نام زبان است. نام زبان را با حرف بزرگ شروع کن. صفتِ توصیفی در میان جمله با حرف کوچک آغاز می‌شود.",
    ),
    example: "Ich lerne Deutsch und lese deutsche Bücher.",
    followup: text(
      "Name a language you are learning and a book in that language.",
      "Nenne eine Sprache, die du lernst, und ein Buch in dieser Sprache.",
      "از زبانی که یاد می‌گیری و کتابی به آن زبان بنویس.",
    ),
  },
  deBasedOn: {
    note: text(
      "In the sense of relying on a basis, {cue} takes auf with the dative. Without an article, the plural adjective itself carries -en.",
      "Bei einer Grundlage verlangt {cue} die Präposition auf mit Dativ. Ohne Artikel trägt das Adjektiv im Plural die Endung -en.",
      "برای بیان مبنا با «{cue}» پس از auf حالت داتیو می‌آید. در جمعِ بدون حرف تعریف، صفت به en ختم می‌شود.",
    ),
    example: "Die Entscheidung beruht auf zuverlässigen Daten.",
    followup: text(
      "Use beruht auf to explain the basis of an idea.",
      "Beschreibe mit beruht auf die Grundlage einer Idee.",
      "مبنای یک ایده را با beruht auf توصیف کن.",
    ),
  },
  deCompared: {
    note: text(
      "After {cue}, a comparison containing its own finite verb forms a clause and needs a comma. A short comparison such as älter als ich has no verb.",
      "Ein Vergleich mit {cue} und eigenem finitem Verb bildet einen Nebensatz und braucht ein Komma. In älter als ich fehlt ein solches Verb.",
      "مقایسه‌ای که با «{cue}» و فعل صرف‌شدهٔ خودش آمده است، با ویرگول جدا می‌شود. در مقایسهٔ کوتاه مثل älter als ich فعلی وجود ندارد.",
    ),
    example: "Der Weg war länger, als wir gedacht hatten.",
    followup: text(
      "Compare an experience with what you expected.",
      "Vergleiche ein Erlebnis mit deiner Erwartung.",
      "تجربه‌ای را با انتظارت مقایسه کن.",
    ),
  },
  // The return is an intransitive motion; preserve the reporting mood.
  deReportedReturn: {
    note: text(
      "For a completed return, zurückkehren takes sein. Keep the report in the subjunctive with sei zurückgekehrt.",
      "Zurückkehren bildet das Perfekt mit sein. Bleibe in der indirekten Rede beim Konjunktiv und schreibe sei zurückgekehrt.",
      "فعل zurückkehren در زمان کامل با sein می‌آید. برای حفظ وجه نقل غیرمستقیم از sei zurückgekehrt استفاده کن.",
    ),
    example: "Die Zeugin sagte, er sei spät zurückgekehrt.",
    followup: text(
      "Report when a friend returned using sei.",
      "Berichte mit sei, wann ein Freund zurückgekehrt ist.",
      "با sei زمانِ بازگشت یک دوست را غیرمستقیم نقل کن.",
    ),
  },
  // A conditional without wenn has an initial finite verb.
  deConditionalEdge: {
    note: text(
      "With {cue} first, the condition can stand without wenn. Place a comma before the result.",
      "Die Bedingung beginnt hier mit {cue} und kommt ohne wenn aus. Vor der Folge steht ein Komma.",
      "وقتی شرط با «{cue}» آغاز می‌شود، به wenn نیازی نیست. پیش از بیان نتیجه ویرگول بگذار.",
    ),
    example: "Hätte es geschneit, wären wir zu Hause geblieben.",
    followup: text(
      "Begin with Hätten wir and say what might have happened.",
      "Beschreibe mit Hätten wir eine andere mögliche Folge.",
      "با Hätten wir شروع کن و یک نتیجهٔ فرضی را بنویس.",
    ),
  },
  // Explicit subject and finite verb identification also handles omitted
  // commas. Always retain mood and tense, including indirect speech.
  deVerbNumber: {
    note: text(
      "Match the finite verb to the subject {cue} in this clause. Keep the tense and the speaker's point of view.",
      "Richte das finite Verb in diesem Teilsatz nach dem Subjekt {cue}. Behalte Zeitform und Perspektive bei.",
      "در این بند، فعل صرف‌شده را با فاعل «{cue}» هماهنگ کن. زمان و دیدگاه گوینده را حفظ کن.",
    ),
    example: "Die Antwort ist hilfreich. Die Antworten sind hilfreich.",
    followup: text(
      "Write a sentence with die Lösung, then use die Lösungen.",
      "Bilde einen Satz mit die Lösung und danach mit die Lösungen.",
      "یک جمله با die Lösung بساز و بعد فاعل را به die Lösungen تغییر بده.",
    ),
  },
  deParenthesis: {
    note: text(
      "The clause beginning with {cue} sits inside the main clause. Set both edges off with commas and find the main verb outside it.",
      "Der Nebensatz mit {cue} ist eingeschoben. Setze an beiden Grenzen ein Komma. Das Verb des Hauptsatzes steht außerhalb dieses Einschubs.",
      "بند وابسته با «{cue}» داخل جملهٔ اصلی قرار گرفته است. ابتدا و انتهای آن را با ویرگول جدا کن و فعل اصلی را بیرون این بخش پیدا کن.",
    ),
    example: "Der Ort, an dem wir uns treffen, ist gut erreichbar.",
    followup: text(
      "Add wo wir uns treffen to Die Frage bleibt offen.",
      "Ergänze Die Frage bleibt offen um wo wir uns treffen.",
      "عبارت wo wir uns treffen را درون جملهٔ Die Frage bleibt offen قرار بده.",
    ),
  },
  // The lexical governor determines the case, even in a relative clause.
  deRely: {
    note: text(
      "In sich auf etwas stützen, auf takes the accusative. The relative pronoun agrees in gender and number with {cue}.",
      "In sich auf etwas stützen steht nach auf der Akkusativ. Genus und Zahl des Relativpronomens richten sich nach {cue}.",
      "در عبارت sich auf etwas stützen بعد از auf حالت آکوزاتیو می‌آید. جنس و شمارِ ضمیر موصولی را از «{cue}» بگیر.",
    ),
    example: "Der Beleg, auf den sich die Aussage stützt, fehlt.",
    followup: text(
      "Use sich stützen to link die Studie and die Empfehlung.",
      "Verbinde die Studie und die Empfehlung mit sich stützen.",
      "با sich stützen میان die Studie و die Empfehlung ارتباط برقرار کن.",
    ),
  },
  deCaseSuffix: {
    note: text(
      "Here {cue} introduces a dative phrase. Without an article, the adjective itself carries the case ending.",
      "Hier leitet {cue} eine Dativgruppe ein. Ohne Artikel trägt das Adjektiv die Kasusendung.",
      "اینجا «{cue}» گروه اسمیِ داتیو می‌سازد. وقتی حرف تعریف نداریم، صفت باید نشانهٔ حالت را بگیرد.",
    ),
    example: "Wir suchen nach günstigem Wohnraum.",
    followup: text(
      "Complete Wir suchen nach … with bezahlbarer Wohnraum.",
      "Ergänze Wir suchen nach … mit bezahlbarer Wohnraum.",
      "جملهٔ Wir suchen nach … را با bezahlbarer Wohnraum کامل کن.",
    ),
  },
  deDativePeople: {
    note: text(
      "The recipient of {cue} is in the dative. Check both the article and the plural ending. Use -en on the adjective in the dative plural.",
      "Das Verb {cue} verlangt hier den Dativ. Prüfe Artikel und Pluralform. Das Adjektiv hat im Dativ Plural die Endung -en.",
      "در این کاربرد «{cue}» به داتیو نیاز دارد. حرف تعریف و شکل جمع اسم را بررسی کن. صفت در داتیو جمع به en ختم می‌شود.",
    ),
    example: "Die Beratung hilft den neuen Mitgliedern.",
    followup: text(
      "Name a group of people and explain who helps them.",
      "Sage mit helfen, wer einer Gruppe von Menschen hilft.",
      "یک گروه را نام ببر و با helfen بگو چه کسی به آن‌ها کمک می‌کند.",
    ),
  },
  deBecome: {
    note: text(
      "When werden means a change of state, form its perfect with sein. The participle remains geworden.",
      "Bei einer Zustandsänderung bildet werden das Perfekt mit sein. Das Partizip bleibt geworden.",
      "اگر werden تغییر وضعیت را بیان می‌کند، زمان کامل را با sein بساز. شکل سوم فعل همان geworden می‌ماند.",
    ),
    example: "Die Tage sind kürzer geworden.",
    followup: text(
      "Say what has become easier since last year.",
      "Beschreibe, was seit letztem Jahr leichter geworden ist.",
      "بگو چه کاری از پارسال آسان‌تر شده است.",
    ),
  },
  deIndirectStart: {
    note: text(
      "A report without dass still has a clause boundary. Insert a comma after the reporting phrase and retain the reported mood.",
      "Auch vor indirekter Rede ohne dass steht ein Komma. Behalte den Modus der wiedergegebenen Aussage bei.",
      "پیش از نقل غیرمستقیم بدون dass هم ویرگول می‌آید. وجه فعلِ نقل‌شده را حفظ کن.",
    ),
    example: "Die Ärztin sagte, die Untersuchung sei beendet.",
    followup: text(
      "Use sagte and habe to report what a witness saw.",
      "Berichte mit sagte und habe, was ein Zeuge gesehen hat.",
      "با sagte و habe دیده‌های یک شاهد را غیرمستقیم نقل کن.",
    ),
  },
  deInfinitiveGroup: {
    note: text(
      "A separate infinitive clause with its own complements follows {cue}. Place a comma before the group, not inside the verb.",
      "Nach {cue} folgt ein eigener erweiterter Infinitivsatz. Setze davor ein Komma und lasse das Verb zusammen.",
      "بعد از «{cue}» گروه مصدریِ وابسته با متمم خودش آمده است. پیش از این گروه ویرگول بگذار و اجزای فعل را از هم جدا نکن.",
    ),
    example: "Der Kurs hilft uns, sicherer zu sprechen.",
    followup: text(
      "Use helfen and a longer zu group to describe your practice.",
      "Beschreibe deine Übung mit helfen und einem erweiterten zu-Infinitiv.",
      "با helfen و یک گروه مصدریِ دارای متمم تمرینت را توصیف کن.",
    ),
  },
  // Show the head rather than assuming every word after a number is plural.
  enCountHead: {
    note: text(
      "Here {cue} counts several things. Put the noun itself in the plural. A noun describing another noun can stay singular.",
      "Hier zählt {cue} mehrere Dinge. Setze das gezählte Nomen in den Plural. Ein vorangestelltes Nomen als Bestimmung kann im Singular stehen.",
      "اینجا «{cue}» نشان می‌دهد چند چیز را می‌شماری. خودِ اسمِ شمرده‌شده را جمع ببند. اسمی که نوعِ اسم بعدی را مشخص می‌کند می‌تواند مفرد بماند.",
    ),
    example: "I bought two train tickets and sent three emails.",
    followup: text(
      "Write about two trips and three train tickets. Which words take an s?",
      "Schreibe über zwei Reisen und drei Zugtickets. Welche Wörter bekommen ein s?",
      "دربارهٔ دو سفر و سه بلیت قطار بنویس. کدام اسم‌ها جمع می‌شوند؟",
    ),
  },
  // A dependent clause may end where a counted noun or a verb was also repaired.
  enOpeningClause: {
    note: text(
      "The opening clause begins with {cue}. Put a comma where the main clause starts.",
      "Der vorangestellte Nebensatz beginnt mit {cue}. Setze vor dem Hauptsatz ein Komma.",
      "بند وابسته با «{cue}» شروع شده است. پیش از آغاز جملهٔ اصلی ویرگول بگذار.",
    ),
    example: "Although the walk was long, we enjoyed it.",
    followup: text(
      "Start with Although and describe something you enjoyed despite a difficulty.",
      "Beginne mit Although und schildere, was dir trotz einer Schwierigkeit gefiel.",
      "با Although شروع کن و بگو با وجود یک مشکل از چه چیزی لذت بردی.",
    ),
  },
  // Keep the tense and polarity of a modal while restoring only its complement.
  // Negative inversion keeps the auxiliary in front of the subject.
  enDoInversion: {
    note: text(
      "Here {cue} comes before the subject and already marks the tense. Use the base form of the main verb. Check agreement again in the following clause.",
      "Hier steht {cue} vor dem Subjekt und zeigt schon die Zeitform an. Das Vollverb steht in der Grundform. Prüfe den nächsten Teilsatz getrennt.",
      "در این ساختار «{cue}» قبل از فاعل آمده و زمان را نشان می‌دهد. فعل اصلی را به شکل ساده بنویس. فعل بند بعد را با فاعل همان بند هماهنگ کن.",
    ),
    example: "Not only does the bus cost less, but it also runs more often.",
    followup: text(
      "Write two advantages with not only and but also.",
      "Nenne zwei Vorteile mit not only und but also.",
      "با not only و but also دو مزیت را در یک جمله بیاور.",
    ),
  },
  enAfterModal: {
    note: text(
      "After {cue}, use the base form of the verb. Do not add a third-person ending to this verb.",
      "Nach {cue} steht die Grundform des Verbs ohne die Endung der dritten Person.",
      "بعد از «{cue}» شکل سادهٔ فعل را بیاور. در این جایگاه به فعل پسوند سوم‌شخص اضافه نکن.",
    ),
    example: "She discusses the plan. She can discuss it tomorrow.",
    followup: text(
      "Rewrite He studies at home with can.",
      "Formuliere He studies at home mit can um.",
      "جملهٔ He studies at home را با can بازنویسی کن.",
    ),
  },
  // Retain the person as the recipient rather than dropping the pronoun.
  enExplainTo: {
    note: text(
      "With explain, name the subject matter first. Introduce the person who receives the explanation with to.",
      "Nenne nach explain zuerst den Inhalt. Leite die Person, der du etwas erklärst, mit to ein.",
      "بعد از explain ابتدا موضوع را بیاور. برای کسی که توضیح را می‌شنود از to استفاده کن.",
    ),
    example: "She explained the timetable to us.",
    followup: text(
      "Use explain to say who told you how the rule works.",
      "Beschreibe mit explain, wer dir die Regel erklärt hat.",
      "با explain بگو چه کسی قانون را برایت توضیح داد.",
    ),
  },
  // The following action distinguishes the construction from time expressions.
  enInterestedIn: {
    note: text(
      "Use interested in to name the activity that interests you. After in, use the -ing form.",
      "Nenne die Tätigkeit mit interested in und einer Form auf -ing.",
      "برای بیان علاقه به کاری، بعد از interested از in و شکل ing فعل استفاده کن.",
    ),
    example: "They are interested in learning to swim.",
    followup: text(
      "What do you want to learn? Start with I am interested in.",
      "Was möchtest du lernen? Beginne mit I am interested in.",
      "دوست داری چه کاری یاد بگیری؟ با I am interested in شروع کن.",
    ),
  },
  // Restrict this suggestion to plain, everyday senses of the noun.
  enMassPair: {
    note: text(
      "In this everyday sense {cue} is uncountable. Use the singular form and match the verb to it.",
      "In dieser Alltagsbedeutung ist {cue} nicht zählbar. Verwende den Singular und passe das Verb an.",
      "در این کاربرد روزمره «{cue}» شمردنی نیست. اسم و فعل را مفرد بیاور.",
    ),
    example: "The advice is useful. Both pieces of advice are useful.",
    followup: text(
      "Express two recommendations with two pieces of advice.",
      "Drücke zwei Ratschläge mit two pieces of advice aus.",
      "با two pieces of advice دربارهٔ دو توصیه بنویس.",
    ),
  },
  // Embedded questions retain their time even when the question auxiliary goes.
  enNestedQuestion: {
    note: text(
      "The question beginning with {cue} is part of a larger sentence. Place the subject before its verb and keep the original tense.",
      "Die Frage mit {cue} ist eingebettet. Setze das Subjekt vor das Verb und behalte die Zeitform bei.",
      "پرسشِ شروع‌شده با «{cue}» درون جمله آمده است. فاعل را پیش از فعل بگذار و زمان فعل را حفظ کن.",
    ),
    example: "When did the shop open? She asked when the shop opened.",
    followup: text(
      "Report the question Where is the ticket office? after I wonder.",
      "Formuliere Where is the ticket office? als indirekte Frage nach I wonder.",
      "پرسش Where is the ticket office? را بعد از I wonder به صورت غیرمستقیم بگو.",
    ),
  },
  // A singular or plural antecedent determines its own relative-clause verb.
  enRelativeNumber: {
    note: text(
      "The relative pronoun refers to {cue} and acts as the subject. Match the verb inside this clause to that noun.",
      "Das Relativpronomen bezieht sich auf {cue} und ist selbst Subjekt. Richte das Verb dieses Nebensatzes nach diesem Nomen.",
      "ضمیر موصولی به «{cue}» برمی‌گردد و خودش فاعل این بند است. فعل داخل همین بند را با آن اسم هماهنگ کن.",
    ),
    example:
      "A letter that arrives late can still help. Letters that arrive late can still help.",
    followup: text(
      "Describe two neighbours using who and live.",
      "Beschreibe zwei Nachbarn mit who und live.",
      "دو همسایه را با who و live توصیف کن.",
    ),
  },
};
