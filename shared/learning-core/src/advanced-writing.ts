// Additional examples share the existing checked lesson shape.
import { contextLessons } from "./advanced-context-lessons";
// Linked phrases use the existing localized example and feedback contract.
import { linkedPractice } from "./linked-lessons";
import { linkedEnglish } from "./linked-english";
import { linkedGerman } from "./linked-german";
import type { WritingIssue } from "./writing-rules";
import { reviewEnglishAuxiliaries } from "./advanced-english";
import { dayOfMonth } from "./german-participles";
import { reviewGermanAuxiliaries } from "./advanced-german";
import { reviewDeliveryAgreement } from "./delivery-agreement";

type Language = "en" | "de";
type Support = Language | "fa";
type Text = Readonly<Record<Support, string>>;
type Lesson = { note: Text; example: string; followup: Text };

// Extra practice is tied to the first, confirmed local error. The same
// teaching point can be used across topics without naming a learner.
const linkedLessons = {
  // A duration with a continuing perfect is not a starting point.
  enDuration: {
    note: {
      en: "For introduces the length of time. Since names the starting point. Keep the perfect tense for a situation that continues.",
      de: "Mit for gibst du die Dauer an, mit since den Beginn. Behalte das Perfekt für eine noch andauernde Situation bei.",
      fa: "برای طول مدت از for و برای نقطهٔ شروع از since استفاده کن. چون وضعیت ادامه دارد زمان حال کامل را نگه دار.",
    },
    example: "We have been here for an hour. We have been here since noon.",
    followup: {
      fa: "دو بار بگو چند وقت است کسی را می‌شناسی. یک بار با for و یک بار با since.",
      en: "Say how long you have known a friend, once with for and once with since.",
      de: "Sage zuerst mit for und dann mit since, wie lange du jemanden kennst.",
    },
  },
  // Link only a pair of finished events, not a time comparison.
  enSooner: {
    note: {
      en: "Use no sooner … than to show two events in immediate succession. Keep had before the first subject in this fronted construction.",
      de: "No sooner … than verbindet zwei unmittelbar aufeinanderfolgende Ereignisse. Nach dem vorangestellten no sooner steht had vor dem Subjekt.",
      fa: "برای دو رویداد که بی‌درنگ پشت سر هم رخ دادند از no sooner … than استفاده کن. وقتی no sooner در ابتدای جمله است، had پیش از فاعل می‌آید.",
    },
    example: "No sooner had we sat down than the lights went out.",
    followup: {
      fa: "با No sooner had از رسیدن به خانه و تماس تلفنی بلافاصله بعد از آن بگو.",
      en: "Use No sooner had to link an arrival with an immediate phone call.",
      de: "Verbinde mit No sooner had eine Ankunft mit einem sofortigen Anruf.",
    },
  },
  // Publication modifies the work, not the researchers who published it.
  enPublished: {
    note: {
      en: "Here the {cue} was published. Use published as a shorter way to say that was published and keep the authors’ own verb.",
      de: "Der Text wurde veröffentlicht. Published verkürzt hier den Relativsatz that was published. Das Verb der Autoren bleibt unverändert.",
      fa: "متن منتشر شده است. در این عبارت، published شکل کوتاهِ that was published است. فعل اصلی جمله که به نویسندگان مربوط است همان می‌ماند.",
    },
    example: "In a study published in June, the team compared two methods.",
    followup: {
      fa: "با In a report published last month دربارهٔ یک یافته بنویس.",
      en: "Describe a finding with In a report published last month.",
      de: "Beschreibe einen Befund mit In a report published last month.",
    },
  },
  // Do not turn the active perfect into a passive after had.
  enConditionalAction: {
    note: {
      en: "In this past condition, had is followed by the past participle {cue}. Keep the time of the result clause unchanged.",
      de: "Bei dieser irrealen Bedingung in der Vergangenheit folgt auf had das Partizip {cue}. Die Zeitform des Hauptsatzes bleibt erhalten.",
      fa: "در این شرط مربوط به گذشته، پس از had شکل سوم فعل یعنی {cue} را بیاور. زمان جملهٔ نتیجه را عوض نکن.",
    },
    example: "If we had packed a map, we would be home by now.",
    followup: {
      fa: "با If I had remembered بگو اگر قرار یادت مانده بود چه چیزی فرق می‌کرد.",
      en: "Use If I had remembered to describe the effect of remembering an appointment.",
      de: "Beschreibe mit If I had remembered, was bei einem vergessenen Termin anders gelaufen wäre.",
    },
  },
  // Distinguish a vehicle leaving from a driver covering a route.
  deDeparted: {
    note: {
      en: "The vehicle departed before the other event. For this intransitive verb of movement form the past perfect with war and the participle.",
      de: "Das Fahrzeug fuhr vor dem anderen Ereignis ab. Bilde das Plusquamperfekt dieser Bewegung mit war und dem Partizip.",
      fa: "وسیلهٔ نقلیه پیش از رویداد دیگر حرکت کرده بود. برای گذشتهٔ بعیدِ این فعل حرکتیِ بدون مفعول، از war و شکل سوم فعل استفاده کن.",
    },
    example:
      "Als ich zur Haltestelle kam, war die Straßenbahn schon abgefahren.",
    followup: {
      fa: "با Als ich ankam بگو که اتوبوس پیش‌تر رفته بود.",
      en: "Use Als ich ankam to describe a bus that had already left.",
      de: "Beginne mit „Als ich ankam“ und beschreibe die frühere Abfahrt eines Busses.",
    },
  },
  // A feminine antecedent supplies the subject of its own relative clause.
  deRelativeShe: {
    note: {
      en: "The subject of the relative clause refers to the feminine singular noun “{cue}”. Use the nominative relative pronoun die.",
      de: "Das Relativpronomen bezieht sich auf „{cue}“ und ist Subjekt des Relativsatzes. Im Nominativ Femininum Singular heißt es die.",
      fa: "ضمیر موصولی به اسم مؤنث مفرد «{cue}» برمی‌گردد و خودش فاعل جملهٔ موصولی است. برای این حالت از die استفاده کن.",
    },
    example: "Ich kenne eine Straße, die direkt zum Hafen führt.",
    followup: {
      fa: "با eine Bibliothek, die … محل یک کتابخانه را توصیف کن.",
      en: "Describe the location of a library using eine Bibliothek, die …",
      de: "Beschreibe die Lage einer Bibliothek mit „eine Bibliothek, die …“.",
    },
  },
  // Allow learners to distinguish a main clause from a subordinate weather report.
  deWeatherClause: {
    note: {
      en: "In formal writing, put the finite auxiliary hat after the participle at the end of the clause introduced by {cue}.",
      de: "Im geschriebenen Standarddeutsch steht nach „{cue}“ das finite Hilfsverb hat am Ende des Nebensatzes hinter dem Partizip.",
      fa: "در آلمانی نوشتاری معیار، در جملهٔ وابسته با «{cue}»، فعل کمکی hat را بعد از شکل سوم فعل و در پایان آن بخش بیاور.",
    },
    example: "Obwohl es geschneit hat, war der Weg frei.",
    followup: {
      fa: "با weil و زمان حال کاملِ regnen دلیل لغو یک برنامه را بگو.",
      en: "Give a reason with weil and the perfect tense of regnen.",
      de: "Gib mit weil und dem Perfekt von regnen einen Grund an.",
    },
  },
  // Read a feminine expectation separately from a neuter result.
  deMitFeminine: {
    note: {
      en: "In rechnen mit, mit takes the dative. Before this feminine singular noun use einer and keep the adjective ending -en.",
      de: "Nach rechnen mit steht der Dativ. Vor diesem femininen Nomen im Singular steht einer. Die Adjektivendung bleibt -en.",
      fa: "در عبارت rechnen mit بعد از mit حالت داتیو می‌آید. برای این اسم مؤنث مفرد از einer استفاده کن و پایان صفت را به صورت -en نگه دار.",
    },
    example: "Wir rechnen mit einer kurzen Pause.",
    followup: {
      fa: "با rechnen mit بگو انتظار یک تأخیر طولانی را داری.",
      en: "Say you expect a long delay using mit and Verspätung.",
      de: "Verwende „rechnen mit“ für eine lange Verspätung.",
    },
  },
  // Teach the substitute infinitive only when lassen governs a lexical infinitive.
  deLetPast: {
    note: {
      en: "In this construction with hätte and another infinitive, use lassen after {cue}. When it stands alone, the participle can be gelassen.",
      de: "In dieser Verbindung mit hätte und einem weiteren Infinitiv steht lassen nach „{cue}“. Ohne weiteren Infinitiv steht das Partizip, etwa in „Ich habe den Schlüssel zu Hause gelassen“.",
      fa: "در این ساخت با hätte و یک مصدر دیگر، بعد از «{cue}» مصدر lassen می‌آید. وقتی lassen به‌تنهایی فعل اصلی است، شکل سوم آن gelassen است.",
    },
    example: "Der Schaden hätte sich begrenzen lassen.",
    followup: {
      fa: "با hätte sich … lassen بگو می‌شد از یک اختلاف جلوگیری کرد.",
      en: "Say that a dispute could have been avoided using hätte sich … lassen.",
      de: "Drücke mit „hätte sich … lassen“ aus, dass ein Streit vermeidbar war.",
    },
  },
  // In a subordinate clause the final finite lassen agrees with the plural head.
  dePluralPossibility: {
    note: {
      en: "Here “{cue}” is plural. Use lassen at the end of this subordinate clause. Keep sich and the preceding infinitive.",
      de: "„{cue}“ ist hier Plural. Stelle lassen ans Ende des Nebensatzes. Behalte sich und den vorangehenden Infinitiv bei.",
      fa: "فاعل «{cue}» جمع است. در این جملهٔ وابسته شکل جمع lassen را در پایان قرار بده. sich و مصدر قبلی را نگه دار.",
    },
    example: "Wir prüfen, ob sich die Fehler beheben lassen.",
    followup: {
      fa: "با ob sich بپرس آیا می‌توان دو روش را مقایسه کرد.",
      en: "Use ob sich to ask whether the two methods can be compared.",
      de: "Frage mit „ob sich“, ob ein Vergleich der beiden Methoden möglich ist.",
    },
  },
  // Keep the modal, its tense and the voice. Only number changes in this frame.
  deModalPlural: {
    note: {
      fa: "در این جملهٔ مجهول، «{cue}» فاعل جمع است. فعل وجهی را جمع کن و شکل سوم فعل همراه با werden را در پایان نگه دار.",
      en: "In this passive, “{cue}” is the plural subject. Make the modal plural and keep the participle and werden at the end.",
      de: "Im Passiv ist „{cue}“ das Subjekt im Plural. Setze das Modalverb in den Plural. Partizip und werden bleiben am Ende.",
    },
    example:
      "Die Rechnung müsste geprüft werden. Die Rechnungen müssten geprüft werden.",
    followup: {
      fa: "جملهٔ Der Brief sollte heute verschickt werden را با Die Briefe بازنویسی کن. کدام فعل عوض شد؟",
      en: "Rewrite Der Brief sollte heute verschickt werden with Die Briefe. Which verb changed?",
      de: "Schreibe Der Brief sollte heute verschickt werden mit Die Briefe. Welches Verb ändert sich?",
    },
  },
  // One indirect question denotes one issue, even if it mentions several things.
  deClauseSubject: {
    note: {
      fa: "کل پرسش غیرمستقیم یک فاعل است. در جملهٔ اصلی از lässt sich استفاده کن، حتی اگر در پرسش از چند چیز حرف زده باشی.",
      en: "The whole indirect question is one subject. Use lässt sich in the main clause, even when the question mentions several things.",
      de: "Die gesamte indirekte Frage ist ein einziges Subjekt. Danach steht lässt sich, auch wenn in der Frage mehrere Dinge vorkommen.",
    },
    example: "Ob die Preise sinken, lässt sich schwer vorhersagen.",
    followup: {
      fa: "با Ob die Gäste kommen شروع کن و با lässt sich و یک مصدر بگو که نمی‌توان پاسخ قطعی داد.",
      en: "Begin with Ob die Gäste kommen. Use lässt sich and an infinitive to say you cannot give a definite answer.",
      de: "Beginne mit Ob die Gäste kommen. Drücke mit lässt sich und einem Infinitiv aus, dass eine sichere Antwort fehlt.",
    },
  },
  // Tie the participle contrast to the construction rather than to werden.
  deFeasibility: {
    note: {
      fa: "وقتی از امکان انجام کاری حرف می‌زنی، بعد از lässt sich مصدر می‌آید. شکل سوم را می‌توانی در ساختار مجهول با werden ببینی.",
      en: "For possibility, use an infinitive after lässt sich. Compare that with a passive using werden and a participle.",
      de: "Drückst du eine Möglichkeit mit lässt sich aus, steht am Ende der Infinitiv. Vergleiche das mit dem Passiv aus werden und Partizip.",
    },
    example:
      "Der Fehler lässt sich vermeiden. Der Fehler kann vermieden werden.",
    followup: {
      fa: "جملهٔ Das Problem kann gelöst werden را با lässt sich بازنویسی کن. آخر جمله چه می‌آید؟",
      en: "Rewrite Das Problem kann gelöst werden with lässt sich. What goes at the end?",
      de: "Formuliere Das Problem kann gelöst werden mit lässt sich um. Was steht am Ende?",
    },
  },
  // Explain the activity in reported speech without making a claim about a qualification.
  deReportStudy: {
    note: {
      fa: "اینجا studieren به معنی تحصیل کردن است. در نقل قول غیرمستقیم، hat studiert برای سوم شخص مفرد به habe studiert تبدیل می‌شود. محل تحصیل تغییری نمی‌کند.",
      en: "Here studieren describes an activity. Its perfect is hat studiert. In indirect speech use habe studiert for the third-person singular. Keep the place unchanged.",
      de: "Hier bezeichnet studieren eine Tätigkeit. Aus hat studiert wird in der indirekten Rede in der dritten Person Singular habe studiert. Der Studienort bleibt gleich.",
    },
    example: "Die Ärztin sagte, sie habe in Wien studiert.",
    followup: {
      fa: "از زبان یک نفر نقل کن که در برلین تحصیل کرده است. جمله را با Er berichtete, er آغاز کن و از Konjunktiv I استفاده کن.",
      en: "Report that a speaker studied in Berlin. Begin with Er berichtete, er and use Konjunktiv I.",
      de: "Berichte im Konjunktiv I, dass jemand in Berlin studiert hat. Beginne mit Er berichtete, er.",
    },
  },

  // The counted people are plural but the quantity itself is singular.
  enNumberSubject: {
    note: {
      fa: "در the number of دربارهٔ یک تعداد صحبت می‌کنی و فعل اصلی مفرد است. عبارتِ با who را موقتاً حذف کن. در a number of به معنی «چند نفر» فعل جمع است.",
      en: "The number of describes one total. Remove the who-clause for a moment and use a singular verb for that total. A number of means several and takes a plural verb.",
      de: "The number of bezeichnet eine einzige Anzahl. Lies den Satz kurz ohne den who-Satz und verwende den Singular. A number of bedeutet mehrere und verlangt den Plural.",
    },
    example:
      "The number of guests who cancelled has fallen. A number of guests have cancelled.",
    followup: {
      fa: "دو جمله دربارهٔ بازدیدکنندگان بنویس. یکی را با The number of و دیگری را با A number of آغاز کن. فعل هر دو را بررسی کن.",
      en: "Write about visitors twice. Start with The number of, then with A number of. Check which verb is plural.",
      de: "Schreibe zwei Sätze über Besucher. Beginne mit The number of und dann mit A number of. Wo brauchst du den Plural?",
    },
  },
  // Name the finite verb so the learner can separate its tense from the infinitive.
  enInflectedAction: {
    note: {
      fa: "فعل «{cue}» زمان جمله را نشان می‌دهد. بعد از نام فرد و to، شکل پایهٔ فعل دوم را بیاور.",
      en: "The verb “{cue}” already carries the tense. After the person and to, use the base form of the second verb.",
      de: "Das Verb „{cue}“ trägt bereits die Zeitangabe. Nach der Person und to steht die Grundform des zweiten Verbs.",
    },
    example: "The delay prompted us to change our plans.",
    followup: {
      fa: "جمله‌ای با The news encouraged me to بنویس و فقط فعل اول را از گذشته به حال تغییر بده.",
      en: "Finish The news encouraged me to, then change only the first verb to the present tense.",
      de: "Ergänze The news encouraged me to. Setze dann nur das erste Verb ins Präsens.",
    },
  },
  // Explain why a preposition alone does not distinguish an ordinary
  // relative from a free one, then let the learner transfer the pattern.
  enOnWhich: {
    note: {
      fa: "اینجا جملهٔ موصولی به اسم «{cue}» برمی‌گردد. پس از on از which استفاده کن. در عبارتی مثل on what we saw، خودِ what به معنی «آنچه» است و به اسم قبلی برنمی‌گردد.",
      en: "This relative refers back to “{cue}”. Use on which. In on what we saw, what means the thing that, without a separate antecedent.",
      de: "Der Relativsatz bezieht sich hier auf „{cue}“. Verwende on which. In on what we saw bedeutet what „das, was“ und hat kein eigenes Bezugswort davor.",
    },
    example: "The evidence on which the decision was based is public.",
    followup: {
      fa: "با on which بگو برنامه‌ات بر چه فرضی استوار است.",
      en: "Use on which to name the assumption your plan rests on.",
      de: "Nenne mit on which die Annahme, auf der dein Plan beruht.",
    },
  },
  // Recovery of a lost item is a lexical unit. Keep the auxiliary and
  // explain why the result contains both a participle and worden.
  deRecovered: {
    note: {
      fa: "برای پیدا شدن چیزی که گم شده بود، شکل سوم فعل wiederfinden به صورت یک کلمه، یعنی wiedergefunden، نوشته می‌شود. در این مجهولِ کامل، بعد از آن worden می‌آید.",
      en: "For recovering a lost item, write the participle of wiederfinden as one word, wiedergefunden. In this perfect passive, follow it with worden.",
      de: "Wenn ein verlorener Gegenstand wieder auftaucht, schreibt man das Partizip von wiederfinden zusammen. Im Perfekt Passiv folgt auf wiedergefunden noch worden.",
    },
    example: "Die Tasche ist am Bahnhof wiedergefunden worden.",
    followup: {
      fa: "در Perfekt مجهول بنویس کدام وسیلهٔ گم‌شده پیدا شد و کجا.",
      en: "Use the perfect passive to say where a missing item was recovered.",
      de: "Berichte im Perfekt Passiv, wo ein verlorener Gegenstand wiedergefunden wurde.",
    },
  },
  // A finite relative clause needs its own verb. Teach the boundary
  // without changing the learner's tense to the perfect.
  dePassiveRelative: {
    note: {
      fa: "اینجا «{cue}» جملهٔ موصولی را شروع می‌کند. قبل از آن ویرگول بگذار. فعل آخر، wurde یا wurden، مربوط به همین جملهٔ موصولی است و زمانش تغییر نمی‌کند.",
      en: "Here “{cue}” begins a relative clause. Insert a comma before it. The final wurde or wurden belongs to that clause, so keep its tense.",
      de: "Mit „{cue}“ beginnt ein Relativsatz. Setze davor ein Komma. Das abschließende wurde oder wurden gehört zum Relativsatz und behält seine Zeitform.",
    },
    example: "Das sind die Fragen, die im Kurs besprochen wurden.",
    followup: {
      fa: "با Das ist der Brief شروع کن. در یک جملهٔ موصولی با wurde توضیح بده نامه چه روزی فرستاده شد.",
      en: "Begin with Das ist der Brief. Add a relative clause with wurde to say when the letter was sent.",
      de: "Beginne mit „Das ist der Brief“. Ergänze einen Relativsatz mit wurde und sage, wann der Brief verschickt wurde.",
    },
  },
  // The head noun already marks the genitive here. Never infer it from trotz alone.
  deGenitiveAfterTrotz: {
    note: {
      fa: "در این گروه پس از trotz، پایان اسم نشانهٔ Genitiv است. پیش از اسم مذکر یا خنثیِ مفرد، به ein یا واژهٔ ملکی پسوند es اضافه کن.",
      en: "Here the noun ending already marks the genitive (Genitiv) after trotz. Add -es to ein or the possessive determiner before this masculine or neuter singular noun.",
      de: "Hier zeigt die Endung des Nomens nach trotz den Genitiv an. Ergänze bei ein oder dem Possessivartikel vor dem maskulinen oder neutralen Nomen im Singular die Endung -es.",
    },
    example: "Trotz eines Fehlers konnten wir den Bericht rechtzeitig abgeben.",
    followup: {
      fa: "با trotz eines و یک اسم بگو با وجود چه مانعی به هدفت رسیدی.",
      en: "Use trotz eines and a noun to name an obstacle you overcame.",
      de: "Beschreibe mit trotz eines und einem Nomen ein Hindernis, das du überwunden hast.",
    },
  },
  // Pair the explanation with a transfer prompt, without setting a grade.
  enToAction: {
    note: {
      fa: "بعد از «{cue}» اینجا یک کار دیگر می‌آید. برای این کار از to و شکل پایهٔ فعل استفاده کن. اگر شخصی پیش از فعل آمده، او را در همان جای جمله نگه دار.",
      en: "Here “{cue}” leads into another action. Introduce it with to and the base verb. Keep any person named before that action in place.",
      de: "Hier folgt auf „{cue}“ eine weitere Handlung. Verwende dafür to und die Grundform. Behalte eine davor genannte Person an ihrer Stelle.",
    },
    example: "I asked my neighbour to collect the parcel.",
    followup: {
      fa: "با ask یا decide جمله‌ای دربارهٔ یک برنامه بنویس. پیش از فعل دوم جای to را بررسی کن.",
      en: "Use ask or decide to describe a plan. Check where to goes before the second verb.",
      de: "Beschreibe einen Plan mit ask oder decide. Prüfe, wo to vor dem zweiten Verb steht.",
    },
  },
  // Pair the explanation with a transfer prompt, without setting a grade.
  enToAdjective: {
    note: {
      fa: "در این ساخت، «{cue}» با مصدر ادامه پیدا می‌کند. پیش از شکل پایهٔ فعل، to را بیاور. اگر فعل have یا be است، بقیهٔ گروه فعلی را نگه دار.",
      en: "The expression “{cue}” introduces an infinitive here. Use to before the base verb. If that verb is have or be, keep the rest of the verb group.",
      de: "Auf „{cue}“ folgt hier ein Infinitiv mit to. Steht dort have oder be, bleibt der Rest der Verbgruppe erhalten.",
    },
    example: "The document appears to have been revised.",
    followup: {
      fa: "با appears to یا is likely to یک احتمال را بیان کن. میزان اطمینان گوینده را تغییر نده.",
      en: "Describe a possibility with “appears to” or “is likely to”. Keep the same degree of certainty.",
      de: "Äußere mit appears to oder is likely to eine Vermutung und lass den Grad der Sicherheit unverändert.",
    },
  },
  // Pair the explanation with a transfer prompt, without setting a grade.
  enMe: {
    note: {
      fa: "در این جمله هر دو نفر در جایگاه مفعول قرار دارند. اگر نام شخص دیگر را موقتاً برداری، برای خودت me می‌ماند. برای فاعل از I استفاده کن.",
      en: "Both people are in object position here. Leave the other person out for a moment. You would use me on its own. Use I for the subject.",
      de: "Beide Personen stehen hier als Objekt. Lass die andere Person probeweise weg. Es bleibt me. Für das Subjekt verwendest du I.",
    },
    example: "The organiser wrote to Ali and me. Ali and I replied.",
    followup: {
      fa: "یک بار با Ali and I بگو چه کسی نوشت و یک بار با Ali and me بگو نامه به چه کسانی رسید.",
      en: "Use Ali and I for the writers and Ali and me for the recipients.",
      de: "Verwende Ali and I für die Absender und Ali and me für die Empfänger.",
    },
  },
  // Pair the explanation with a transfer prompt, without setting a grade.
  enThere: {
    note: {
      fa: "در نوشتار معیار، پس از there فعل را با گروه اسمیِ بعد از آن هماهنگ کن. «{cue}» به چند مورد اشاره دارد. زمان جمله را حفظ کن.",
      en: "In standard written English, match the verb after there to the noun phrase that follows. “{cue}” points to more than one item. Keep the tense.",
      de: "Im schriftlichen Standardenglisch bestimmt die nachgestellte Nomengruppe die Verbform nach there. „{cue}“ zeigt hier den Plural an. Behalte die Zeitform bei.",
    },
    example: "There were two tickets left. There has been one cancellation.",
    followup: {
      fa: "با there بنویس دیروز چند جای خالی وجود داشت و امروز چند جای خالی مانده است.",
      en: "Use there to describe the seats available yesterday and the seats left today.",
      de: "Beschreibe mit there die freien Plätze von gestern und die noch freien Plätze heute.",
    },
  },
  // Pair the explanation with a transfer prompt, without setting a grade.
  deCompletedPassive: {
    note: {
      fa: "در این مجهول، صرف زمان را فعل کمکی دیگری نشان می‌دهد. بعد از Partizip II از worden استفاده کن. در گذشتهٔ ساده با فاعل جمع، wurden می‌تواند خودش فعل صرف‌شده باشد.",
      en: "This passive already has an auxiliary for the tense. Use worden after the past participle. In the simple past with a plural subject, wurden can itself be the finite verb.",
      de: "In diesem Passiv gibt es schon ein Hilfsverb für die Zeitform. Nach dem Partizip II steht worden. Im Präteritum mit Plural kann wurden selbst die finite Form sein.",
    },
    example: "Die Anträge wurden geprüft. Die Anträge sind geprüft worden.",
    followup: {
      fa: "مجهولِ یک خبر را یک بار در Präteritum و بار دیگر در Perfekt بنویس و wurden و worden را مقایسه کن.",
      en: "Report the same event in the passive in the Präteritum and Perfekt. Compare wurden and worden.",
      de: "Berichte im Passiv einmal im Präteritum und einmal im Perfekt über dasselbe Ereignis. Vergleiche wurden und worden.",
    },
  },
  // Pair the explanation with a transfer prompt, without setting a grade.
  deAccObject: {
    note: {
      fa: "«{cue}» اینجا اسم مذکر مفرد و مفعول مستقیم است. در حالت آکوزاتیو واژه‌ای مانند ein یا mein به en ختم می‌شود. صاحب یا نفی را عوض نکن.",
      en: "Here “{cue}” is masculine singular and the direct object. Use the ending -en on a determiner such as ein or mein. Keep the same owner or negation.",
      de: "„{cue}“ steht hier als maskulines Akkusativobjekt im Singular. Setze bei einem Begleiter wie ein oder mein die Endung -en. Behalte Besitz oder Verneinung bei.",
    },
    example: "Ich habe meinen Ausweis gefunden, aber keinen Reisepass dabei.",
    followup: {
      fa: "با haben و یک اسم مذکر بگو چه چیزی همراهت هست و چه چیزی همراهت نیست.",
      en: "Use haben and masculine nouns to say what you have with you and what you do not have.",
      de: "Sage mit haben und maskulinen Nomen, was du dabeihast und was nicht.",
    },
  },
  // Pair the explanation with a transfer prompt, without setting a grade.
  deAccGoal: {
    note: {
      fa: "در «sich auf etwas einigen» آنچه درباره‌اش توافق می‌شود پس از auf در حالت آکوزاتیو می‌آید. برای اسم مذکر مفرد از einen استفاده کن.",
      en: "With sich auf etwas einigen, use the accusative after auf for what is agreed on. Use einen with this masculine singular noun.",
      de: "Bei sich auf etwas einigen steht das Ziel der Einigung im Akkusativ. Zu diesem maskulinen Nomen im Singular passt einen.",
    },
    example: "Die Parteien haben sich auf einen Kompromiss geeinigt.",
    followup: {
      fa: "با sich einigen بگو برای چه روزی توافق کردید.",
      en: "Use sich einigen to describe which day you agreed on.",
      de: "Schreibe mit sich einigen, auf welchen Tag ihr euch geeinigt habt.",
    },
  },
  // Pair the explanation with a transfer prompt, without setting a grade.
  deDatFrame: {
    note: {
      fa: "در ساخت «{cue}» این گروه اسمی داتیو است. برای اسم مذکر یا خنثی مفرد، پسوند em را به ein یا واژهٔ ملکی اضافه کن.",
      en: "Here “{cue}” governs the dative. Use -em on ein or the possessive determiner for this masculine or neuter singular noun.",
      de: "Hier verlangt „{cue}“ den Dativ. Bei einem maskulinen oder neutralen Nomen im Singular endet der Begleiter ein oder der Possessivartikel auf -em.",
    },
    example: "Die Aussage beruht auf einem Irrtum.",
    followup: {
      fa: "با beruhen auf بنویس نتیجه‌گیری تو بر چه چیزی استوار است.",
      en: "Use beruhen auf to explain what your conclusion is based on.",
      de: "Erkläre mit beruhen auf, worauf deine Schlussfolgerung beruht.",
    },
  },
  // Pair the explanation with a transfer prompt, without setting a grade.
  deLargeNumber: {
    note: {
      fa: "عددِ پیش از «{cue}» بزرگ‌تر از یک است. Million و Milliarde اسم‌اند و در این ساخت، جمع آن‌ها Millionen و Milliarden است.",
      en: "The number before “{cue}” is greater than one. Million and Milliarde are nouns. Use their plural forms Millionen and Milliarden here.",
      de: "Die Zahl vor „{cue}“ ist größer als eins. Million und Milliarde sind Nomen. Hier stehen die Pluralformen Millionen und Milliarden.",
    },
    example: "Eine Million Menschen kamen im Mai, zwei Millionen im Juni.",
    followup: {
      fa: "با یک میلیون و چند میلیون، تعداد بازدیدکنندگان دو سال را مقایسه کن.",
      en: "Compare visitor numbers for two years. Begin with “eine Million” and give a larger number for the next year.",
      de: "Vergleiche Besucherzahlen aus zwei Jahren. Beginne mit „Eine Million“ und nenne dann eine größere Zahl.",
    },
  },
  // Explain the boundary and then practise it with a different example.
  deIntroBoundary: {
    note: {
      fa: "جملهٔ وابسته با «{cue}» آغاز شده است. فعل صرف‌شدهٔ آخرِ این بند را پیدا کن و پیش از فعل جملهٔ اصلی ویرگول بگذار. هر فعل به بند خودش تعلق دارد.",
      en: "“{cue}” begins the subordinate clause. Find its final finite verb, then put a comma before the main verb. Each verb belongs to its own clause.",
      de: "„{cue}“ leitet den Nebensatz ein. Suche sein abschließendes finites Verb. Vor dem Verb des Hauptsatzes steht ein Komma. Jedes Verb gehört zu seinem eigenen Teilsatz.",
    },
    example: "Was ich noch brauche, ist ein genauer Plan.",
    followup: {
      fa: "با Was ich gern mache یک جمله بساز. پایان جملهٔ وابسته را با ویرگول مشخص کن.",
      en: "Start with Was ich gern mache and mark the end of the subordinate clause with a comma.",
      de: "Beginne mit Was ich gern mache und setze das Komma am Ende des Nebensatzes.",
    },
  },
  // Explain the boundary and then practise it with a different example.
  deHelpBoundary: {
    note: {
      fa: "در این جمله mit بخشی از فعل mithelfen است. پیش از گروه مصدریِ دارای متمم ویرگول بگذار. حرف تعریف را با توجه به فعلِ داخل همان گروه انتخاب کن.",
      en: "Here mit belongs to mithelfen. Put a comma before the expanded infinitive phrase. Its verb determines the case of the object.",
      de: "Hier gehört mit zu mithelfen. Setze vor die erweiterte Infinitivgruppe ein Komma. Das Verb der Infinitivgruppe bestimmt den Kasus des Objekts.",
    },
    example: "Wir helfen mit, den Saal zu schmücken.",
    followup: {
      fa: "با mithelfen بگو برای آماده کردن جشن چه کمکی می‌کنی. ویرگولِ پیش از گروه مصدری را فراموش نکن.",
      en: "Say how you help prepare a party. Use mithelfen and a comma before the expanded infinitive phrase.",
      de: "Schreibe mit mithelfen, was du für ein Fest tust. Setze vor die erweiterte Infinitivgruppe ein Komma.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  enDid: {
    note: {
      fa: "بعد از فعل کمکی «{cue}» زمان گذشته مشخص است. فعل اصلی را به شکل پایه برگردان و نفی را نگه دار.",
      en: "The auxiliary “{cue}” already marks past time. Keep the negative and use the base form of the main verb.",
      de: "„{cue}“ trägt hier schon die Vergangenheitsform. Behalte die Verneinung bei und verwende die Grundform des Vollverbs.",
    },
    example: "We didn't reach the station before the last train left.",
    followup: {
      fa: "با didn’t بگو در سفر قبلی چه کاری را نتوانستی به‌موقع انجام بدهی.",
      en: "Use didn’t to describe something you failed to do on time during a trip.",
      de: "Beschreibe mit didn’t, was du auf einer Reise nicht rechtzeitig geschafft hast.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  enPastDate: {
    note: {
      fa: "«{cue}» زمان تمام‌شده‌ای را مشخص می‌کند. این رویداد را در گذشتهٔ ساده بنویس. اگر به بازه‌ای تا امروز اشاره داری، عبارت زمان را هم بررسی کن.",
      en: "“{cue}” puts this event in a finished period. Use the simple past. If you mean a period up to now, check the time phrase too.",
      de: "„{cue}“ legt das Ereignis in einen abgeschlossenen Zeitraum. Verwende das Simple Past. Meinst du die Zeit bis heute, prüfe auch die Zeitangabe.",
    },
    example: "I lost my keys yesterday, but I have found them now.",
    followup: {
      fa: "یک رویداد را با yesterday تعریف کن و بعد نتیجهٔ امروزش را بنویس.",
      en: "Describe one event with yesterday and then say what has changed since.",
      de: "Erzähle mit yesterday von einem Ereignis und beschreibe anschließend, was sich seitdem geändert hat.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  enActionIng: {
    note: {
      fa: "در این کاربرد «{cue}» با حرف اضافه تمام می‌شود. برای نام بردن از کاری که پس از آن می‌آید، شکل ing را به کار ببر. اگر کار روی شخص انجام می‌شود، از being و شکل سوم فعل استفاده کن.",
      en: "In this use “{cue}” ends in a preposition. Name the following action with the -ing form. For a passive action use being and the past participle.",
      de: "Hier endet „{cue}“ mit einer Präposition. Nenne die folgende Handlung mit der ing-Form. Im Passiv folgt being mit dem Partizip.",
    },
    example: "They objected to being filmed without permission.",
    followup: {
      fa: "با حرف اضافهٔ همین عبارت، جملهٔ تازه‌ای دربارهٔ یک تصمیم در محل کار بنویس.",
      en: "Keep this preposition and describe a different decision at work using an -ing form.",
      de: "Beschreibe mit derselben Präposition und einer ing-Form eine andere Entscheidung am Arbeitsplatz.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  enWrittenPassive: {
    note: {
      fa: "در اینجا کار روی فاعل انجام می‌شود. برای مجهول، شکل مناسب be را کنار شکل سوم فعل قرار بده و زمان و نفی را حفظ کن.",
      en: "Here the subject receives the action. Form the passive with the appropriate form of be and the past participle. Keep the time and any negation.",
      de: "Das Subjekt ist hier von der Handlung betroffen. Bilde das Passiv mit der passenden Form von be und dem Partizip. Behalte Zeit und Verneinung bei.",
    },
    example: "The request was sent yesterday but has not been approved.",
    followup: {
      fa: "بگو یک درخواست چه زمانی فرستاده شد و کدام کار هنوز انجام نشده است.",
      en: "Say when a request was sent and what has not yet been done.",
      de: "Schreibe, wann ein Antrag verschickt wurde und was noch nicht erledigt ist.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  enModalEarlier: {
    note: {
      fa: "«{cue}» به زمانی تمام‌شده اشاره دارد. برای بیان احتمال دربارهٔ گذشته، بعد از فعل وجهی و نفی، have و شکل سوم فعل را بیاور. میزان اطمینان را عوض نکن.",
      en: "“{cue}” places the possibility in the past. Keep the modal and any negation, then use have plus the past participle.",
      de: "„{cue}“ verweist auf eine vergangene Möglichkeit. Behalte Modalverb und Verneinung bei. Es folgen have und das Partizip.",
    },
    example: "The invitation may not have reached them last week.",
    followup: {
      fa: "با might not have یک دلیل احتمالی برای غیبت دیروز کسی بنویس.",
      en: "Use might not have to suggest why someone was absent yesterday.",
      de: "Nenne mit might not have einen möglichen Grund, warum jemand gestern fehlte.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  enVowelSound: {
    note: {
      fa: "اولین صدای «{cue}» واکه است. پیش از این صدا برای اسم مفرد نامعین از an استفاده کن. صدای آغازین واژه مهم است.",
      en: "The first sound in “{cue}” is a vowel. Use an before that sound in this singular noun phrase. Listen to the word after the article.",
      de: "„{cue}“ beginnt mit einem Vokallaut. Vor diesem Laut steht in dieser Wortgruppe an. Achte auf die Aussprache des nächsten Wortes.",
    },
    example: "We faced an unexpected delay during a useful visit.",
    followup: {
      fa: "در یک جمله برای unexpected و useful حرف تعریف مناسب را انتخاب کن.",
      en: "Describe a visit using unexpected and useful, each with a suitable article.",
      de: "Beschreibe einen Besuch mit unexpected und useful und wähle jeweils den passenden Artikel.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  deInfinitiveLink: {
    note: {
      fa: "در این گروه مصدری با «{cue}» فاعل از جملهٔ اصلی معلوم است. پیش از مصدر ساده zu بیاور.",
      en: "In this construction with “{cue}”, the subject of the action is understood from the main clause. Put zu before the simple infinitive.",
      de: "Bei dieser Infinitivgruppe mit „{cue}“ ergibt sich das Subjekt aus dem Hauptsatz. Setze zu vor den einfachen Infinitiv.",
    },
    example: "Statt zu warten, rief ich direkt im Büro an.",
    followup: {
      fa: "با statt و zu بگو به‌جای منتظر ماندن چه کردی.",
      en: "Use statt and zu to say what you did instead of waiting.",
      de: "Beschreibe mit statt und zu, was du getan hast, anstatt zu warten.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  deBoundary: {
    note: {
      fa: "با «{cue}» یک جملهٔ وابسته شروع می‌شود که فعل صرف‌شده دارد. بین جملهٔ اصلی و این جمله ویرگول بگذار.",
      en: "“{cue}” begins a subordinate clause with its own finite verb. Separate it from the main clause with a comma.",
      de: "„{cue}“ leitet hier einen Nebensatz mit eigenem finiten Verb ein. Trenne ihn durch ein Komma vom Hauptsatz.",
    },
    example: "Noch ist unklar, ob der Termin feststeht.",
    followup: {
      fa: "یک بار با dass خبری بده و یک بار با ob دربارهٔ همان موضوع ابراز تردید کن. جای ویرگول را بررسی کن.",
      en: "Use dass to report a fact and ob to express uncertainty. Check the commas.",
      de: "Teile mit dass etwas mit und drücke mit ob Unsicherheit aus. Prüfe die Kommas.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  deWait: {
    note: {
      fa: "در «warten auf» چیزی که منتظرش هستی در حالت آکوزاتیو می‌آید. برای محل انتظار ممکن است داتیو لازم باشد. در این جمله «{cue}» چیزی است که منتظرش هستی.",
      en: "For the object of warten auf use the accusative. A location can take the dative. Here “{cue}” is what you are waiting for.",
      de: "Worauf wartest du? Bei warten auf steht das Erwartete im Akkusativ. Ein Ort kann im Dativ stehen. Hier wartest du auf „{cue}“.",
    },
    example: "Ich warte auf dem Bahnsteig auf einen Zug.",
    followup: {
      fa: "با دو بار استفاده از auf بگو کجا و منتظر چه چیزی هستی.",
      en: "Use auf twice to say where you are waiting and what you are waiting for.",
      de: "Schreibe mit zweimal auf, wo und worauf du wartest.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  deApply: {
    note: {
      fa: "در «sich um etwas bewerben» چیزی که برایش درخواست می‌دهی در حالت آکوزاتیو است. اینجا برای اسم مذکر مفرد einen بیاور.",
      en: "In sich um etwas bewerben, um takes the accusative. Use einen with this masculine singular noun.",
      de: "Bei sich um etwas bewerben verlangt um den Akkusativ. Vor diesem maskulinen Nomen im Singular steht einen.",
    },
    example: "Sie bewirbt sich bei einem Verlag um einen Ausbildungsplatz.",
    followup: {
      fa: "با bei و um بگو برای چه موقعیتی و نزد چه سازمانی درخواست می‌دهی.",
      en: "Use bei and um to say where you are applying and for what.",
      de: "Nenne mit bei und um die Organisation und die Stelle, für die du dich bewirbst.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  deBescheid: {
    note: {
      fa: "در عبارت «jemandem Bescheid geben» گیرندهٔ خبر در حالت داتیو می‌آید. ضمیر را با همان شخص هماهنگ کن.",
      en: "In jemandem Bescheid geben the recipient takes the dative. Keep the same person when choosing the pronoun.",
      de: "Bei jemandem Bescheid geben steht die Person, die informiert wird, im Dativ. Behalte beim Pronomen dieselbe Person bei.",
    },
    example: "Als Ali anrief, gab ich ihm sofort Bescheid.",
    followup: {
      fa: "با Bescheid geben بگو دیروز به چه کسی دربارهٔ تغییر برنامه خبر دادی.",
      en: "Use Bescheid geben to tell a friend whom you notified about a change yesterday.",
      de: "Schreibe mit Bescheid geben, wen du gestern über eine Änderung informiert hast.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  deFind: {
    note: {
      fa: "فعل finden در این جمله مفعول مستقیم دارد. برای ساخت Perfekt از haben و gefunden استفاده کن و شخصِ فاعل را نگه دار.",
      en: "Here finden has a direct object. Use haben with gefunden for the Perfekt and keep the subject's person.",
      de: "Finden hat hier ein Akkusativobjekt. Bilde das Perfekt mit der passenden Form von haben und gefunden.",
    },
    example: "Nach langer Suche habe ich eine Lösung gefunden.",
    followup: {
      fa: "در Perfekt بگو پس از جست‌وجو بالاخره چه چیزی پیدا کردی.",
      en: "Use the Perfekt to describe what you found after a long search.",
      de: "Beschreibe im Perfekt, was du nach langer Suche gefunden hast.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  deAdjEn: {
    note: {
      fa: "در این گروه اسمی «{cue}» حالت دستوری و شمار را روشن می‌کند. صفتِ پیش از اسم پسوند en می‌گیرد.",
      en: "In this noun group the frame “{cue}” identifies the case and number. The adjective before the noun takes -en.",
      de: "In dieser Nomengruppe ergibt sich der Kasus aus „{cue}“ und dem Nomen. Das Adjektiv vor dem Nomen endet hier auf -en.",
    },
    example: "Die Zahl der offenen Fragen ist gesunken.",
    followup: {
      fa: "با die Zahl der و یک صفت بگو تعداد کدام موارد تغییر کرده است.",
      en: "Use die Zahl der with an adjective to say what has changed in number.",
      de: "Sage mit die Zahl der und einem Adjektiv, wovon es jetzt mehr oder weniger gibt.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  deObjectRelative: {
    note: {
      fa: "اسم پیش از جملهٔ موصولی، جنس و شمارِ ضمیر را مشخص می‌کند. در خود جملهٔ موصولی، ساخت «{cue}» آکوزاتیو می‌خواهد.",
      en: "The antecedent gives the relative pronoun its gender and number. Inside this relative clause “{cue}” requires the accusative.",
      de: "Das Bezugswort bestimmt Genus und Numerus des Relativpronomens. In diesem Relativsatz verlangt „{cue}“ den Akkusativ.",
    },
    example: "Die Gäste, die ich um Hilfe bat, blieben noch eine Stunde.",
    followup: {
      fa: "با jemanden um Hilfe bitten بگو از چه کسانی کمک خواستی. آن‌ها را در یک جملهٔ موصولی توصیف کن.",
      en: "Use jemanden um Hilfe bitten and a relative clause to describe the people you asked.",
      de: "Beschreibe mit einem Relativsatz und jemanden um Hilfe bitten die Personen, die du gefragt hast.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  deObjectDative: {
    note: {
      fa: "اینجا فعل «{cue}» داتیو می‌خواهد. اسمِ پیش از جملهٔ موصولی جمع است، پس برای ضمیر داتیو جمع از denen استفاده کن.",
      en: "Here “{cue}” takes the dative. The antecedent is plural, so the dative relative pronoun is denen.",
      de: "„{cue}“ verlangt hier den Dativ. Das Bezugswort steht im Plural. Das Relativpronomen im Dativ Plural lautet denen.",
    },
    example: "Die Behauptungen, denen ich widerspreche, sind unbelegt.",
    followup: {
      fa: "با widersprechen و denen بگو با کدام ادعاها مخالفی.",
      en: "Use widersprechen and denen to identify claims you disagree with.",
      de: "Beschreibe mit widersprechen und denen die Behauptungen, die du ablehnst.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  deModalTwo: {
    note: {
      fa: "وقتی «{cue}» در این ساخت با یک مصدر دیگر می‌آید، به‌جای شکل Partizip II فعل وجهی، خود مصدر را بیاور. در این صورت هر دو مصدر کنار هم می‌مانند.",
      en: "Here “{cue}” governs another infinitive. Use the infinitive of the modal in place of its past participle. Keep both infinitives together.",
      de: "„{cue}“ regiert hier einen weiteren Infinitiv. Verwende beim Modalverb den Ersatzinfinitiv anstelle des Partizips II. Beide Infinitive bleiben zusammen.",
    },
    example: "Der Brief hätte gestern verschickt werden müssen.",
    followup: {
      fa: "با hätte و werden müssen بگو چه کاری باید زودتر انجام می‌شد.",
      en: "Use hätte and werden müssen to describe a task that should have been completed earlier.",
      de: "Schreibe mit hätte und werden müssen, was früher hätte geschehen sollen.",
    },
  },
  // Explain the observed construction, then transfer it to a different context.
  deAuxiliaryOnce: {
    note: {
      fa: "هستهٔ فاعل «{cue}» جمع است. در این جملهٔ خبریِ اصلی یک فعل کمکی صرف‌شده لازم است. آن را با فاعل هماهنگ کن و در پایان فقط Partizip II را نگه دار.",
      en: "The subject “{cue}” is plural. This main clause needs just one finite auxiliary. Match it to the subject and leave the participle at the end.",
      de: "Das Subjekt „{cue}“ steht im Plural. Dieser Hauptsatz braucht nur ein finites Hilfsverb. Stimme es auf das Subjekt ab. Am Ende steht das Partizip II.",
    },
    example: "Die Bewerbungen sind vor einer Woche eingegangen.",
    followup: {
      fa: "با eingehen و Perfekt بگو درخواست‌ها چه زمانی رسیدند.",
      en: "Use eingehen in the Perfekt to say when several applications arrived.",
      de: "Berichte im Perfekt mit eingehen, wann mehrere Anträge eingegangen sind.",
    },
  },
  // The question checks transfer of the form to a new idea.
  enInsist: {
    note: {
      fa: "برای اصرار بر انجام یک کار با فاعل یکسان، از insist on و شکل ing فعل استفاده کن. برای آوردن فاعل دیگر می‌توانی از یک بند با that استفاده کنی.",
      en: "To insist on an action by the same person, use insist on with the -ing form. A that-clause can name a different person.",
      de: "Soll dieselbe Person handeln, passt insist on mit der ing-Form. Ein that-Satz kann ausdrücklich eine andere Person nennen.",
    },
    example: "She insisted on reading the agreement herself.",
    followup: {
      fa: "با insist on بنویس کدام کار را اصرار داشتی خودت انجام بدهی.",
      en: "Use insist on to say what you wanted to do yourself.",
      de: "Beschreibe mit insist on, was du unbedingt selbst tun wolltest.",
    },
  },
  enThatSubject: {
    note: {
      fa: "تمام بندی که با That شروع می‌شود یک واقعیت را بیان می‌کند و فاعل جملهٔ اصلی است. اینجا در بند اصلی از does not و شکل پایهٔ فعل استفاده کن.",
      en: "The whole That clause names one fact and acts as the subject of the main clause. Use does not followed by the base form here.",
      de: "Der ganze That-Satz steht als ein Sachverhalt für das Subjekt des Hauptsatzes. Hier folgt does not mit der Grundform.",
    },
    example:
      "That the results were published does not prove they are reliable.",
    followup: {
      fa: "با That و does not mean بگو انتشار یک گزارش لزوماً چه معنایی ندارد.",
      en: "Use That and does not mean to explain one limit of a published report.",
      de: "Formuliere mit That und does not mean eine Grenze der Aussagekraft eines Berichts.",
    },
  },
  enInvertedPerfect: {
    note: {
      fa: "این شرط دربارهٔ گذشته با Had شروع شده و if حذف شده است. بعد از فاعل، شکل سوم فعل (past participle) را بیاور.",
      en: "Had introduces an inverted past condition without if. Put the past participle after the subject.",
      de: "Had leitet hier einen irrealen Bedingungssatz der Vergangenheit ohne if ein. Nach dem Subjekt steht das Past Participle.",
    },
    example: "Had I seen the notice, I would have called you.",
    followup: {
      fa: "با Had I known بگو اگر از تغییر برنامه خبر داشتی، چه می‌کردی.",
      en: "Start with Had I known and describe a change of plans.",
      de: "Erkläre mit Had I known, was du bei einer Planänderung anders gemacht hättest.",
    },
  },
  // Explain the local controller instead of asking the learner to memorize
  // an entire sentence or supply an unrelated ending.
  deVon: {
    note: {
      fa: "در ساخت von den با اسم جمع، صفت یا صفتِ ساخته‌شده از فعل به en ختم می‌شود. کل این گروه در حالت داتیو است.",
      en: "In the plural phrase with von den, use the ending -en on an adjective or a participle used as an adjective. The group is dative.",
      de: "Nach von den steht die Nomengruppe im Dativ Plural. Das Adjektiv oder das adjektivisch gebrauchte Partizip endet auf -en.",
    },
    example: "Von den angemeldeten Gästen kam nur einer.",
    followup: {
      fa: "با von den و صفتِ مناسب بگو چند نفر از مهمان‌های دعوت‌شده آمدند.",
      en: "Use von den with an adjective to say how many invited guests came.",
      de: "Berichte mit von den und einem Adjektiv, wie viele eingeladene Gäste kamen.",
    },
  },
  deCount: {
    note: {
      fa: "در این جمله «{cue}» نشان می‌دهد فاعل جمع است. فعل را با همین تعداد هماهنگ کن. بخش آغازشده با von فقط گروه بزرگ‌تر را معرفی می‌کند.",
      en: "Here {cue} indicates a plural subject. Let that quantity control the verb. The von phrase names the larger group.",
      de: "Hier zeigt „{cue}“ ein Subjekt im Plural an. Richte das Verb danach. Die Gruppe mit von nennt die Gesamtmenge.",
    },
    example: "Von den fünf Gästen sind drei gekommen.",
    followup: {
      fa: "با Von den Gästen یک بار رسیدن یک نفر و بار دیگر رسیدن چند نفر را توصیف کن.",
      en: "Start with Von den Gästen and compare one arrival with several.",
      de: "Beginne mit Von den Gästen und vergleiche die Ankunft einer Person mit der mehrerer Personen.",
    },
  },
  deReport: {
    note: {
      fa: "در نقل‌قول غیرمستقیم «{cue}» فعل صرف‌شده است. شکل مناسب فعل اصلی را در پایان نگه دار و همان فعل کمکی یا وجهی را دوباره صرف نکن.",
      en: "The reported clause already has the finite verb {cue}. Keep the main verb at the end without repeating the auxiliary or modal in a second finite form.",
      de: "Die indirekte Rede enthält mit „{cue}“ schon ein finites Verb. Am Ende steht die passende Form des Vollverbs, ohne das Hilfsverb oder Modalverb erneut zu konjugieren.",
    },
    example:
      "Sie sagte, sie habe die Frage verstanden und könne sie beantworten.",
    followup: {
      fa: "با er habe و er könne نقل کن که کسی چه کاری کرده و اکنون چه کاری می‌تواند انجام دهد.",
      en: "Use er habe and er könne to report an earlier action and a present ability.",
      de: "Berichte mit er habe und er könne über eine frühere Handlung und eine aktuelle Fähigkeit.",
    },
  },
  deIfPast: {
    note: {
      fa: "در این شرطِ خلاف واقعِ گذشته، شکل صرف‌شدهٔ hätte با Partizip II می‌آید. این بند فعل وجهی دیگری ندارد.",
      en: "In this past counterfactual, use a form of hätte with the past participle (Partizip II). There is no additional modal in this clause.",
      de: "In dieser irrealen Bedingung der Vergangenheit steht eine Form von hätte mit dem Partizip II. Hier ist kein zusätzliches Modalverb nötig.",
    },
    example: "Hätte ich das Ticket früher gebucht, wäre es günstiger gewesen.",
    followup: {
      fa: "با Hätte ich بنویس اگر زودتر نامه را فرستاده بودی، چه می‌شد.",
      en: "Start with Hätte ich and imagine sending a letter earlier.",
      de: "Beginne mit Hätte ich und überlege, was bei einem früheren Versand des Briefs anders gewesen wäre.",
    },
  },
  // Pair each case or verb pattern with an independent example. Prompts are
  // deliberately different from both the faulty clause and the worked example.
  enSucceed: {
    note: {
      fa: "برای موفق شدن در انجام کاری، پس از succeed از in و شکل ing فعل استفاده کن. succeed to پیش از اسم می‌تواند به معنی جانشین شدن باشد.",
      en: "For achieving a result, use succeed in followed by the -ing form. Succeed to before a noun can describe succession.",
      de: "Für einen Erfolg bei einer Tätigkeit steht nach succeed die Verbindung in mit der ing-Form. Vor einem Nomen kann succeed to eine Nachfolge ausdrücken.",
    },
    example: "They succeeded in finding a less expensive solution.",
    followup: {
      fa: "با succeed in بگو سرانجام موفق شدی چه مسئله‌ای را حل کنی.",
      en: "Use succeed in to describe a problem you finally solved.",
      de: "Beschreibe mit succeed in, welches Problem du am Ende gelöst hast.",
    },
  },
  deMitPlural: {
    note: {
      fa: "حرف اضافهٔ mit داتیو می‌خواهد. در این گروه جمع، صفت بعد از تعیین‌کننده به en ختم می‌شود. در داتیو جمع معمولاً n هم به اسم اضافه می‌شود، مگر اینکه جمع از قبل به n یا s ختم شود.",
      en: "Mit takes the dative. In this plural group an adjective after the determiner ends in -en. Most plural nouns add -n in the dative unless the plural already ends in -n or -s.",
      de: "Mit verlangt den Dativ. Das Adjektiv endet in dieser Pluralgruppe nach dem Begleiter auf -en. Am Nomen steht im Dativ Plural meist zusätzlich -n, außer wenn der Plural schon auf -n oder -s endet.",
    },
    example: "Sie fährt mit ihren beiden Kindern zu den Großeltern.",
    followup: {
      fa: "با mit بنویس آخر هفته همراه کدام دوستانت بیرون می‌روی. از یک صفت هم استفاده کن.",
      en: "Use mit and an adjective to say which friends you are going out with.",
      de: "Mit welchen Freunden gehst du aus? Verwende „mit“ und ein Adjektiv.",
    },
  },
  deFuer: {
    note: {
      fa: "پس از für آکوزاتیو می‌آید. این اسم مذکر و مفرد است، پس برای حرف تعریف نامعین از einen استفاده کن.",
      en: "Für requires the accusative. This masculine singular noun takes the indefinite article einen.",
      de: "Für verlangt den Akkusativ. Zu diesem maskulinen Nomen im Singular gehört der unbestimmte Artikel einen.",
    },
    example: "Für einen langen Spaziergang nehme ich Wasser mit.",
    followup: {
      fa: "با für و einen بگو برای یک دورهٔ جدید چه چیزی لازم داری.",
      en: "Use für and einen to explain what you need for a new course.",
      de: "Sage mit für und einen, was du für einen neuen Kurs brauchst.",
    },
  },
  deGenitive: {
    note: {
      fa: "پس از ungeachtet این عبارت در حالت اضافه (Genitiv) جمع است. بعد از der صفت یا صفتِ ساخته‌شده از فعل به en ختم می‌شود.",
      en: "Ungeachtet introduces a genitive plural here. After der, the adjective or participle used as an adjective ends in -en.",
      de: "Auf ungeachtet folgt hier der Genitiv Plural. Nach der endet das Adjektiv oder das adjektivisch verwendete Partizip auf -en.",
    },
    example:
      "Ungeachtet der bekannten Risiken setzte das Team die Arbeit fort.",
    followup: {
      fa: "با ungeachtet der بگو با وجود چه مخالفت‌هایی تصمیم عوض نشد.",
      en: "Use ungeachtet der to describe objections that did not change a decision.",
      de: "Beschreibe mit ungeachtet der, welche Einwände eine Entscheidung nicht änderten.",
    },
  },
  dePassiveOrder: {
    note: {
      fa: "اول مجهول را با Partizip II و werden کامل کن. در این ساخت، مصدر فعل وجهی «{cue}» پس از werden می‌آید.",
      en: "Complete the passive with the participle and werden first. In this verb group the modal infinitive {cue} follows werden.",
      de: "Bilde zuerst den Passivinfinitiv aus Partizip II und werden. Der Ersatzinfinitiv {cue} folgt hier auf werden.",
    },
    example: "Das Paket hätte gestern abgeholt werden müssen.",
    followup: {
      fa: "با hätte و werden müssen بگو کدام گزارش باید زودتر بررسی می‌شد.",
      en: "Use hätte and werden müssen to say which report should have been checked earlier.",
      de: "Sage mit hätte und werden müssen, welcher Bericht früher hätte geprüft werden müssen.",
    },
  },
  // Explain the governing verb or reference first. The follow-up asks
  // for a different use of that construction, not a copied correction.
  deInterest: {
    note: {
      fa: "برای موضوع علاقه بعد از sich interessieren از für با آکوزاتیو استفاده کن. مکان را می‌توان جداگانه با an بیان کرد.",
      en: "Use für with the accusative for the object of sich interessieren. A separate location can still use an.",
      de: "Das Thema nach sich interessieren steht mit für und Akkusativ. Eine Ortsangabe mit an kann daneben stehen.",
    },
    example: "Sie interessiert sich an der Universität für Geschichte.",
    followup: {
      fa: "با sich interessieren für بگو به چه موضوعی علاقه داری.",
      en: "Use sich interessieren für to describe one interest.",
      de: "Nenne mit sich interessieren für ein Thema, das dich beschäftigt.",
    },
  },
  deForward: {
    note: {
      fa: "اینجا یک کار را با جملهٔ مصدری بیان می‌کنی. پیش از ویرگول از darauf استفاده کن. پیش از اسم، auf کافی است.",
      en: "Use darauf to point forward to this infinitive clause. A noun can follow auf directly.",
      de: "Darauf verweist hier auf den folgenden Infinitiv mit zu. Vor einem Nomen genügt auf.",
    },
    example: "Ich freue mich darauf, euch zu besuchen.",
    followup: {
      fa: "با Ich freue mich darauf یک برنامهٔ آینده‌ات را بگو.",
      en: "Describe a plan beginning with Ich freue mich darauf.",
      de: "Beginne mit Ich freue mich darauf und nenne einen Plan.",
    },
  },
  deVisit: {
    note: {
      fa: "اینجا in محل دیدار را نشان می‌دهد. برای این اسم مؤنث مفرد، ضمیر ملکی در داتیو به er و صفت به en ختم می‌شود.",
      en: "Here in names the place of the visit. For this feminine singular noun use -er on the possessive and -en on the adjective.",
      de: "In benennt den Ort des Besuchs. Im Dativ Femininum endet der Possessivartikel hier auf -er und das Adjektiv auf -en.",
    },
    example: "Wir besuchen sie in ihrer neuen Wohnung.",
    followup: {
      fa: "بگو در کدام خانه یا آپارتمان به دیدن یکی از نزدیکانت می‌روی.",
      en: "Describe where you visit a relative using in and the dative.",
      de: "Beschreibe mit in und Dativ den Ort eines Besuchs.",
    },
  },
  deRelative: {
    note: {
      fa: "ضمیر ملکیِ موصولی به «{cue}» برمی‌گردد. برای مؤنث مفرد یا جمع از deren و برای مذکر یا خنثیِ مفرد از dessen استفاده کن.",
      en: "The possessor is {cue}. Use deren for a feminine singular or plural antecedent and dessen for a masculine or neuter singular antecedent.",
      de: "Das Bezugswort ist „{cue}“. Im Genitiv steht deren für Femininum oder Plural und dessen für Maskulinum oder Neutrum im Singular.",
    },
    example: "Die Autorin, deren Buch ich lese, lebt in Wien.",
    followup: {
      fa: "دو جمله دربارهٔ یک نویسندهٔ زن و کتابش را با deren به هم وصل کن.",
      en: "Use deren to connect a female author and her book.",
      de: "Verbinde eine Autorin und ihr Buch in einem Relativsatz mit deren.",
    },
  },
  deWithout: {
    note: {
      fa: "اگر انجام ندادن یک کار را با ohne و مصدر بیان می‌کنی، قبل از این فعل zu بیاور. فاعل از جملهٔ اصلی معلوم است.",
      en: "This ohne clause shares its subject with the main clause. Use zu before this infinitive.",
      de: "Das Subjekt ergibt sich hier aus dem Hauptsatz. Im Infinitivsatz mit ohne fehlt zu vor diesem Verb.",
    },
    example: "Sie ging, ohne die Rechnung zu bezahlen.",
    followup: {
      fa: "با ohne … zu توضیح بده کسی موقع خروج چه کاری را انجام نداد.",
      en: "Use ohne … zu to describe what someone left undone.",
      de: "Beschreibe mit ohne … zu, was jemand beim Aufbruch unterließ.",
    },
  },
  deEarlier: {
    note: {
      fa: "این کار پیش از گفتن یا ادعا کردن رخ داده است. برای مصدر کامل، بعد از Partizip II از zu haben استفاده کن.",
      en: "The action came before the report. Form this perfect infinitive with the participle and zu haben.",
      de: "Die Handlung liegt vor der Äußerung. Bilde den Infinitiv Perfekt hier mit Partizip II und zu haben.",
    },
    example: "Sie bestritt, die Nachricht gelesen zu haben.",
    followup: {
      fa: "با behaupten و zu haben بگو کسی مدعی است چه کاری کرده است.",
      en: "Use behaupten and zu haben to report a claim about an earlier action.",
      de: "Berichte mit behaupten und zu haben über eine frühere Handlung.",
    },
  },
  deHead: {
    note: {
      fa: "فعل را با هستهٔ فاعل یعنی «{cue}» هماهنگ کن. واژه‌های میان فاعل و فعل، شمار فعل را تعیین نمی‌کنند.",
      en: "Match the verb to the head of the subject, {cue}, even if other words intervene.",
      de: "Richte die Verbform nach dem Subjektkern „{cue}“. Eine Ergänzung bestimmt nicht den Numerus des Verbs.",
    },
    example: "Die Zahl der Anfragen ist gestiegen.",
    followup: {
      fa: "با Die Zahl der Gäste توضیح بده تعداد مهمان‌ها چگونه تغییر کرد.",
      en: "Use Die Zahl der Gäste to describe a change in attendance.",
      de: "Berichte mit Die Zahl der Gäste, wie sich die Besucherzahl verändert hat.",
    },
  },
  deDegree: {
    note: {
      fa: "در بخش دوم مقایسه، بعد از desto و صفتِ مقایسه‌ای، فعل صرف‌شده را پیش از فاعل بگذار.",
      en: "After desto and the comparative, place the finite verb before the subject.",
      de: "Im zweiten Teil folgt nach desto und dem Komparativ das finite Verb vor dem Subjekt.",
    },
    example: "Je länger es dauert, desto schwieriger wird es.",
    followup: {
      fa: "با je و desto دو تغییر مرتبط به هم را توضیح بده.",
      en: "Link two changes using je and desto.",
      de: "Verbinde zwei Veränderungen mit je und desto.",
    },
  },
  enBase: {
    note: {
      fa: "در این جمله does زمان حال و شناسه را نشان می‌دهد. فعل اصلی بعد از آن به شکل پایه می‌آید. نفی را نگه دار.",
      en: "Does already marks person and tense. Use the base verb and keep the negative.",
      de: "Does zeigt bereits Person und Zeitform. Setze das Vollverb in die Grundform und behalte die Verneinung bei.",
    },
    example: "Mina does not know the answer.",
    followup: {
      fa: "با does not بگو یکی از دوستانت چه چیزی را دوست ندارد.",
      en: "Use does not to describe something a friend dislikes.",
      de: "Nenne mit does not etwas, das eine Freundin nicht mag.",
    },
  },
  enReduced: {
    note: {
      fa: "در این عبارت توضیحی که معنی مجهول دارد، شکل سوم فعل را بیاور. فعل اصلی جمله بیرون از دو ویرگول می‌ماند.",
      en: "The words between the commas describe the noun in the passive. Use a past participle and keep the main verb outside the phrase.",
      de: "Der Einschub beschreibt das Nomen im Passiv. Setze das Partizip ein. Das Hauptverb bleibt außerhalb des Einschubs.",
    },
    example: "The notes, once believed to be lost, were recovered.",
    followup: {
      fa: "با believed to be یک توضیح کوتاه بین دو ویرگول اضافه کن.",
      en: "Add a description between commas using believed to be.",
      de: "Ergänze mit believed to be einen Einschub.",
    },
  },

  dePlace: {
    note: {
      fa: "فعل «{cue}» اینجا محل زندگی را نشان می‌دهد. برای پاسخ به wo بعد از in داتیو بیاور. در این عبارت، صفت هم به en ختم می‌شود.",
      en: "Here {cue} describes a location. Answer wo with in and the dative. This adjective also needs the ending -en.",
      de: "Hier nennt „{cue}“ einen Wohnort. Auf die Frage wo folgt in mit Dativ. Das Adjektiv endet hier auf -en.",
    },
    example: "Ich wohne in einer ruhigen Straße.",
    followup: {
      fa: "با wohnen بگو در یک آپارتمان کوچک زندگی می‌کنی. بعد با ziehen بگو به آنجا نقل مکان می‌کنی.",
      en: "Use wohnen to say where you live and ziehen to say where you are moving.",
      de: "Beschreibe mit wohnen deinen Wohnort und mit ziehen dein Umzugsziel.",
    },
  },
  dePeople: {
    note: {
      fa: "بعد از mit داتیو می‌آید. اگر منظورت چند نفر است، برای این اسم جمع از den استفاده کن. dem معنی را به یک نفر تغییر می‌دهد.",
      en: "Mit takes the dative. For several people use den with this plural noun. Dem would indicate one person.",
      de: "Mit verlangt den Dativ. Für mehrere Personen steht hier den. Dem würde eine einzelne Person bezeichnen.",
    },
    example: "Ich spreche mit den Kollegen.",
    followup: {
      fa: "اول بگو با یک همسایه و بعد با چند همسایه صحبت کردی.",
      en: "Say that you spoke first to one neighbour and then to several.",
      de: "Berichte zuerst über ein Gespräch mit einem Nachbarn und dann mit mehreren.",
    },
  },
  dePart: {
    note: {
      fa: "برای این زمان کامل، فعل کمکی را نگه دار و از شکل سوم فعل یعنی «{cue}» استفاده کن.",
      en: "Keep the auxiliary and use the past participle {cue} to form this perfect tense.",
      de: "Lass das Hilfsverb stehen und setze für diese zusammengesetzte Zeit das Partizip II „{cue}“ ein.",
    },
    example: "Wir sind spät angekommen und haben mit der Leiterin gesprochen.",
    followup: {
      fa: "در زمان Perfekt بگو کی رسیدی و با چه کسی صحبت کردی.",
      en: "Using the Perfekt, say when you arrived and who you spoke to.",
      de: "Erzähle im Perfekt, wann du angekommen bist und mit wem du gesprochen hast.",
    },
  },
  deFriends: {
    note: {
      fa: "فاعل «{cue}» جمع است. فعل کمکی را با همین فاعل هماهنگ کن و زمان جمله را نگه دار.",
      en: "The subject {cue} is plural. Make the auxiliary plural without changing the tense.",
      de: "Das Subjekt „{cue}“ steht im Plural. Passe das Hilfsverb an, ohne die Zeitform zu ändern.",
    },
    example: "Vor der Tür haben meine Freunde gewartet.",
    followup: {
      fa: "با gestern شروع کن و بنویس که چند نفر منتظر تو بودند.",
      en: "Start with gestern and say that several people were waiting for you.",
      de: "Beginne mit gestern und berichte, dass mehrere Personen auf dich gewartet haben.",
    },
  },
  deReason: {
    note: {
      fa: "در نوشتار معیار، در این بند با weil فعل کمکی «{cue}» بعد از Partizip II می‌آید. زمان جمله عوض نمی‌شود.",
      en: "In formal written German put the auxiliary {cue} after the participle in this weil clause. Keep the same tense.",
      de: "In der Standardschriftsprache steht hier im weil-Satz das Hilfsverb „{cue}“ hinter dem Partizip II. Die Zeitform bleibt erhalten.",
    },
    example: "Sie kam zu spät, weil sie den Bus verpasst hatte.",
    followup: {
      fa: "با weil و Plusquamperfekt توضیح بده چرا دیر رسیدی.",
      en: "Use weil and the past perfect to explain a late arrival.",
      de: "Begründe eine Verspätung mit weil und Plusquamperfekt.",
    },
  },
  deInitial: {
    note: {
      fa: "بند با «{cue}» جایگاه اول را گرفته است. در جملهٔ اصلی فعل صرف‌شده را درست بعد از ویرگول و پیش از فاعل بیاور.",
      en: "The opening {cue} clause occupies the first position. Put the finite main verb before the subject right after the comma.",
      de: "Der Nebensatz mit „{cue}“ besetzt das Vorfeld. Im Hauptsatz folgt direkt nach dem Komma das konjugierte Verb vor dem Subjekt.",
    },
    example: "Obwohl der Zug zu spät kam, erreichten wir den Anschluss.",
    followup: {
      fa: "جمله‌ای با Obwohl شروع کن و بعد از ویرگول بگو چه اتفاقی افتاد.",
      en: "Start with Obwohl and add what happened after the comma.",
      de: "Beginne mit Obwohl und ergänze nach dem Komma, was trotzdem geschah.",
    },
  },
  enDo: {
    note: {
      fa: "این پرسش داخل یک جمله آمده است. بعد از «{cue}» فاعل را بیاور، فعل کمکی پرسشی را بردار و زمان و شناسه را روی فعل اصلی نشان بده.",
      en: "Inside this question put the subject after {cue}. Drop the question auxiliary and carry its tense and agreement on the main verb.",
      de: "Setze bei dieser indirekten Frage nach „{cue}“ das Subjekt. Übertrage Zeitform und Person des Fragehilfsverbs auf das Vollverb.",
    },
    example: "Do you know where the bus stops?",
    followup: {
      fa: "پرسش «When does the course start?» را با Do you know بپرس.",
      en: "Ask “When does the course start?” using Do you know.",
      de: "Formuliere „When does the course start?“ mit Do you know.",
    },
  },
  enPart: {
    note: {
      fa: "فعل کمکی زمان را نشان می‌دهد. در این ساخت، برای فعل اصلی شکل سوم «{cue}» را بیاور.",
      en: "The auxiliary carries the tense. Here the main verb needs the past participle {cue}.",
      de: "Das Hilfsverb trägt die Zeitform. Verwende hier das Partizip „{cue}“.",
    },
    example: "The discussion had already begun when we arrived.",
    followup: {
      fa: "با had بگو پیش از رسیدن تو چه اتفاقی افتاده بود.",
      en: "Use had to describe what had already happened when you arrived.",
      de: "Beschreibe mit had, was vor deiner Ankunft passiert war.",
    },
  },
  enSince: {
    note: {
      fa: "اینجا since زمان شروع را با رویدادی تمام‌شده مشخص می‌کند. آن رویداد را در گذشتهٔ ساده بنویس.",
      en: "This since clause names a completed starting event. Put that event in the simple past.",
      de: "Dieser since-Satz nennt ein abgeschlossenes Ereignis als Anfangspunkt. Verwende dafür das Simple Past.",
    },
    example: "We have stayed in touch since we met last summer.",
    followup: {
      fa: "با since توضیح بده از چه زمانی یکی از دوستانت را می‌شناسی.",
      en: "Use since to say when a friendship began.",
      de: "Beschreibe mit since den Beginn einer Freundschaft.",
    },
  },
  enGerund: {
    note: {
      fa: "برای بیان این کار بعد از «{cue}» فعل را با پسوند ing بیاور. اگر آن را نفی کرده‌ای، نفی را نگه دار.",
      en: "To name this action after {cue}, use the -ing form. Keep any negation.",
      de: "Um diese Handlung nach „{cue}“ auszudrücken, verwende die ing-Form. Behalte eine Verneinung bei.",
    },
    example: "They suggested taking an earlier train.",
    followup: {
      fa: "این بار بعد از suggest یک کار تازه پیشنهاد کن و فعل را با ing بیاور.",
      en: "Suggest a different activity using suggest and an -ing form.",
      de: "Schlage mit suggest und einer ing-Form eine andere Aktivität vor.",
    },
  },
  // Perfect -ing and prepositional complements need their own examples.
  enPreposition: {
    note: {
      fa: "اینجا بعد از «{cue}» یک عبارت اسمی لازم است. برای نام بردن از یک کار، فعل را با پسوند ing بیاور.",
      en: "The phrase after {cue} functions like a noun. Use an -ing form to name the action that follows.",
      de: "Nach „{cue}“ folgt hier ein nominaler Ausdruck. Für die folgende Handlung steht die ing-Form.",
    },
    example: "Despite having more time, we could not finish.",
    followup: {
      fa: "با Despite و یک فعل ingدار، کاری را توضیح بده که با وجود مانع انجام شد.",
      en: "Use Despite and an -ing form to introduce an obstacle.",
      de: "Benenne mit Despite und einer ing-Form ein Hindernis.",
    },
  },
  enRegret: {
    note: {
      fa: "در این جمله از کاری که پیش‌تر انجام شده ابراز پشیمانی می‌کنی. بعد از regret از having و شکل سوم فعل استفاده کن.",
      en: "To look back with regret, use having and the past participle for this earlier action.",
      de: "Für eine zurückliegende Handlung steht hier nach regret die Form having mit dem Partizip.",
    },
    example: "I regret having missed the deadline.",
    followup: {
      fa: "با regret having بگو از چه کاری در گذشته پشیمان هستی.",
      en: "Use regret having to reflect on a past decision.",
      de: "Blicke mit regret having auf eine frühere Entscheidung zurück.",
    },
  },
  enAgree: {
    note: {
      fa: "وقتی کسی قبول می‌کند کاری را خودش انجام بدهد، بعد از agreed از to و شکل سادهٔ فعل استفاده کن.",
      en: "When someone accepts a task, use agreed to and the base form of the verb.",
      de: "Wenn jemand eine Aufgabe übernimmt, steht nach agreed der Infinitiv mit to.",
    },
    example: "She agreed to help with the presentation.",
    followup: {
      fa: "با agreed to بنویس مسئولیت چه کاری را قبول کردی.",
      en: "Describe a task you accepted with the phrase “agreed to”.",
      de: "Nenne mit agreed to eine Aufgabe, die du übernommen hast.",
    },
  },
  enPastFronted: {
    note: {
      fa: "وقتی «{cue}» را برای تأکید در ابتدا می‌آوری، در این گذشتهٔ ساده did را پیش از فاعل بگذار و فعل اصلی را به شکل پایه برگردان.",
      en: "With {cue} at the front of this past-tense statement, put did before the subject and use the base verb.",
      de: "Steht „{cue}“ hier am Anfang, folgt im Simple Past did vor dem Subjekt. Das Vollverb steht in der Grundform.",
    },
    example: "Only after the meeting did we notice the error.",
    followup: {
      fa: "با Only then شروع کن و چیزی را که دیر متوجه شدی شرح بده.",
      en: "Begin with Only then and describe a late realization.",
      de: "Beginne mit Only then und beschreibe eine späte Erkenntnis.",
    },
  },
  enSequence: {
    note: {
      fa: "اینجا دو رویداد بلافاصله پشت سر هم رخ داده‌اند. در این ساخت No sooner با than و Scarcely با when می‌آید.",
      en: "For closely successive events, pair No sooner with than and Scarcely with when.",
      de: "Verbinde unmittelbar aufeinanderfolgende Ereignisse mit No sooner … than oder Scarcely … when.",
    },
    example: "No sooner had we arrived than it began to rain.",
    followup: {
      fa: "همین ترتیب دو رویداد را با Scarcely و when بیان کن.",
      en: "Retell the two events using Scarcely and when.",
      de: "Erzähle die beiden Ereignisse mit Scarcely und when.",
    },
  },
  // Keep the relative pronoun's role, the pronoun's antecedent and the
  // passive auxiliary explicit. A conjunction cannot fill the subject slot.
  deSubjectDas: {
    note: {
      fa: "اینجا ضمیر موصولی das به «{cue}» برمی‌گردد و فاعلِ جملهٔ مجهول است. حرف ربط dass جای فاعل را نمی‌گیرد.",
      de: "Das Relativpronomen das bezieht sich auf „{cue}“ und ist das Subjekt im Passiv. Die Konjunktion dass kann diese Stelle nicht besetzen.",
      en: "The relative pronoun das refers to “{cue}” and is the subject of this passive clause. The conjunction dass cannot fill the subject position.",
    },
    example: "Das ist ein Foto, das vor einem Jahr aufgenommen wurde.",
    followup: {
      fa: "با ein Buch, das بگو یک کتاب چه زمانی منتشر شد.",
      // Let the learner choose the date without prescribing the rest of the clause.
      de: "Schreibe einen Satz mit „ein Buch, das …“. Nenne den Zeitpunkt der Veröffentlichung.",
      en: "Begin with ein Buch, das and say when a book was published.",
    },
  },
  // An ordinary reported fact can keep the indicative of the source.
  deThatPerfect: {
    note: {
      fa: "در جملهٔ وابسته با dass، فعل کمکی «{cue}» را پس از قسمت سوم فعل و در پایان بند بیاور. زمان و فاعل را عوض نکن.",
      de: "Im dass-Satz steht das finite Hilfsverb „{cue}“ nach dem Partizip am Ende. Behalte das Subjekt und die Zeitform bei.",
      en: "In this dass-clause, put the finite auxiliary “{cue}” at the end after the participle. Keep the subject and tense.",
    },
    example: "Ich weiß, dass die Gäste schon angekommen sind.",
    followup: {
      fa: "با Ich habe gehört, dass بگو مهمان‌ها چه زمانی رسیدند.",
      // Keep the reporting frame separate from the prompt itself.
      de: "Beginne mit „Ich habe gehört, dass …“. Berichte, wann deine Gäste angekommen sind.",
      en: "Use Ich habe gehört, dass to report when your guests arrived.",
    },
  },
  // Explain plural agreement without replacing the writer's present or past tense.
  deFinitePassiveNumber: {
    note: {
      fa: "در این جملهٔ وابسته، فاعلِ فعل مجهول «{cue}» جمع است. فعل کمکی را در پایان به شکل جمع بیاور و زمان را نگه دار. در گذشته از wurden و در حال از werden استفاده کن.",
      de: "Das Passivsubjekt „{cue}“ ist Plural. Am Ende des Nebensatzes steht deshalb wurden in der Vergangenheit oder werden im Präsens. Behalte die Zeitform bei.",
      en: "The passive subject “{cue}” is plural. Keep the same tense and use wurden for the past or werden for the present at the end of the subordinate clause.",
    },
    example: "Wir wissen, dass die Fotos gestern verschickt wurden.",
    followup: {
      fa: "با weil توضیح بده چرا گزارش‌ها دیروز منتشر شدند.",
      de: "Erkläre mit weil, warum die Berichte gestern veröffentlicht wurden.",
      en: "Use weil to explain why the reports were published yesterday.",
    },
  },
  // A past modal passive contains both werden and its modal infinitive.
  dePastPlural: {
    note: {
      fa: "فاعلِ مجهول «{cue}» جمع است. در این شرطِ مربوط به گذشته از hätten استفاده کن و قسمت سوم فعل، werden و مصدر فعل وجهی را به همین ترتیب نگه دار.",
      de: "Das Passivsubjekt „{cue}“ steht im Plural. Verwende hier hätten und behalte am Ende das Partizip, werden und den Infinitiv des Modalverbs in dieser Reihenfolge bei.",
      en: "The passive subject “{cue}” is plural. Use hätten in this unreal past and keep the participle, werden and the modal infinitive in that order.",
    },
    example: "Die Proben hätten früher untersucht werden müssen.",
    followup: {
      fa: "با Die Dokumente hätten بگو چه مدارکی باید زودتر بررسی می‌شد.",
      de: "Beginne mit Die Dokumente hätten und sage, wann man die Dokumente hätte prüfen müssen.",
      en: "Use Die Dokumente hätten to explain when the documents should have been checked.",
    },
  },
  enEase: {
    note: {
      en: "After make it easier, introduce the action with to and a base verb. Use for only before a named person or group, as in for us to meet.",
      de: "Nach make it easier folgt die Handlung mit to und der Grundform. Mit for nennst du die Person, etwa for us to meet.",
      fa: "پس از make it easier برای گفتنِ کار، to و شکل سادهٔ فعل را بیاور. اگر می‌خواهی انجام‌دهنده را هم مشخص کنی، پیش از آن از for استفاده کن، مثل for us to meet.",
    },
    example: "The new path makes it easier to reach the station.",
    followup: {
      en: "Describe something that makes it easier to study at home.",
      de: "Beschreibe mit makes it easier to, was dir das Lernen zu Hause erleichtert.",
      fa: "با makes it easier to بگو چه چیزی درس خواندن در خانه را آسان‌تر می‌کند.",
    },
  },
  // Use one complete example and a related transfer prompt. A learner
  // can recognise the structure without copying the original answer.
  enOneMember: {
    note: {
      en: "One names a single member of the group. The plural noun after of belongs to the group. Match the main verb to one.",
      de: "One nennt ein einziges Mitglied. Der Plural nach of beschreibt die Gruppe. Das Hauptverb richtet sich nach one.",
      fa: "در one of فقط یک عضو فاعل است. اسم جمع بعد از of گروه را مشخص می‌کند. فعل اصلی را با one مفرد بیاور.",
    },
    example: "One of our neighbours has moved to Ireland.",
    followup: {
      en: "Start with One of my classmates and say what that person has done.",
      de: "Beginne mit One of my classmates und sage, was diese Person getan hat.",
      fa: "با One of my classmates شروع کن و با has بگو آن فرد چه کاری انجام داده است.",
    },
  },
  enOnlyWhen: {
    note: {
      en: "When Only when opens the sentence, invert the main clause. Put did before its subject and use the base form of the past-tense verb after it.",
      de: "Bei Only when am Satzanfang folgt im Hauptsatz die Umstellung. Setze did vor das Subjekt und verwende danach die Grundform für das Verb im Simple Past.",
      fa: "وقتی جمله با Only when شروع می‌شود، ترتیب بند اصلی تغییر می‌کند. در گذشتهٔ ساده، did را پیش از فاعل و شکل سادهٔ فعل را پس از آن بیاور.",
    },
    example: "Only when the lights came on did the damage become visible.",
    followup: {
      en: "Use Only when to say when a problem became clear to you.",
      de: "Beschreibe mit Only when, wann dir ein Problem klar wurde.",
      fa: "با Only when بگو چه زمانی متوجه یک مشکل شدی.",
    },
  },
  // A finite clause can occupy the subject slot. Teach its boundary
  // separately from a normal noun head, even when it contains a plural.
  enClauseSubject: {
    note: {
      fa: "کل بخش «{cue}» فاعل جمله است و اینجا یک موضوع را بیان می‌کند. فعل اصلی را مفرد بیاور و فعل داخل این بخش را نگه دار.",
      en: "The whole clause “{cue}” is the subject. It names a single issue here. Use a singular main verb and keep the verb inside the clause.",
      de: "Der ganze Satzteil „{cue}“ bildet das Subjekt und bezeichnet hier ein einziges Thema. Setze das Hauptverb in den Singular und lass das innere Verb stehen.",
    },
    example: "Whether the trains will run depends on the weather.",
    followup: {
      fa: "با Whether شروع کن و با depends on بگو اجرای یک برنامه به چه چیزی بستگی دارد.",
      en: "Begin with Whether and use depends on to explain what could affect a plan.",
      de: "Erkläre mit Whether und depends on, wovon ein Plan abhängt.",
    },
  },
  // Embedded do questions need an explicit explanation of where the
  // present-tense ending goes when the auxiliary is removed.
  enIndirectDegree: {
    note: {
      fa: "در پرسش غیرمستقیم بعد از «{cue}» فاعل را پیش از فعل بیاور. do یا does پرسشی حذف می‌شود و برای سوم شخص مفرد، فعل اصلی نشانهٔ مفرد می‌گیرد.",
      en: "After “{cue}” in an indirect question, put the subject first. Drop question do or does and mark the main verb for a third-person singular subject.",
      de: "Nach „{cue}“ in einer indirekten Frage steht das Subjekt vor dem Verb. Das Fragehilfsverb do oder does entfällt. Markiere am Hauptverb gegebenenfalls die dritte Person Singular.",
    },
    example: "We do not know to what extent the policy helps families.",
    followup: {
      fa: "پرسش To what extent does the change help? را با We wonder به صورت غیرمستقیم بنویس.",
      en: "Embed “To what extent does the change help?” after We wonder.",
      de: "Formuliere „To what extent does the change help?“ nach We wonder als indirekte Frage.",
    },
  },
  // A second clause can have its own problem. Tie this instruction to
  // the current head even if both clauses need a number change.
  enHead: {
    note: {
      fa: "فعل این بخش از نظر مفرد یا جمع بودن با «{cue}» هماهنگ می‌شود. در هر بند جداگانه بررسی کن کدام اسم شمار فعل را تعیین می‌کند.",
      en: "Match this verb in number with {cue}. Check which noun controls the verb in each clause separately.",
      de: "Der Numerus dieses Verbs richtet sich nach „{cue}“. Prüfe für jeden Teilsatz einzeln, welches Nomen die Verbform bestimmt.",
    },
    example: "The extent to which the findings apply remains unclear.",
    followup: {
      fa: "با The extent to which شروع کن و یک نتیجهٔ نامطمئن را توضیح بده.",
      en: "Describe an uncertain result starting with The extent to which.",
      de: "Beschreibe mit The extent to which ein unsicheres Ergebnis.",
    },
  },
  // A duplicate rule name would silently replace the first explanation
  // after merging. Reject an overlap with an older lesson at type-check time.
} satisfies Record<string, Lesson> &
  Partial<Record<keyof typeof contextLessons, never>>;

// The example is a separate, complete sentence in the target language.
// The prompt asks for transfer to a different situation, never a score.
const lessons = {
  // Use one lookup for all supported ungraded practice suggestions.
  ...linkedLessons,
  // Resolve the explanation, nearby example and retry from one entry.
  ...contextLessons,
  // New span types share the same practice lookup as existing issues.
  ...linkedPractice,
  // Explain where zu goes inside a separable verb. A simple verb
  // needs a separate word, even if its first syllable looks like a prefix.
  deSplitTo: {
    note: {
      fa: "در این گروه مصدری با «{cue}» فعل جداشدنی است. zu را بین پیشوند و بخش اصلی فعل بگذار و هر سه بخش را یک‌کلمه‌ای بنویس.",
      en: "This infinitive group with “{cue}” uses a separable verb. Put zu between the prefix and the verb stem and write the infinitive as one word.",
      de: "Bei diesem trennbaren Verb in der Infinitivgruppe mit „{cue}“ steht zu zwischen Vorsilbe und Verbstamm. Schreibe den Infinitiv zusammen.",
    },
    example: "Wir sind früher losgefahren, um die Kinder abzuholen.",
    followup: {
      fa: "با um و einreichen بگو چرا به اداره رفتی.",
      en: "Use um and einreichen to say why you went to the office.",
      de: "Erkläre mit um und einreichen, warum du zum Amt gegangen bist.",
    },
  },
  deGroupTo: {
    note: {
      fa: "در اینجا «{cue}» به یک گروه مصدری نیاز دارد. قبل از این فعل، zu را جدا بنویس. در جمله‌ای مثل Ich muss gehen بعد از فعل وجهی zu نمی‌آید.",
      en: "The infinitive group with “{cue}” needs zu as a separate word before this verb. A modal construction such as Ich muss gehen works differently.",
      de: "Die Infinitivgruppe mit „{cue}“ braucht hier ein getrenntes zu vor dem Verb. Nach einem Modalverb wie in Ich muss gehen steht kein zu.",
    },
    example: "Sie hat beschlossen, den Termin zu verschieben.",
    followup: {
      fa: "با Ich habe beschlossen بنویس تصمیم گرفته‌ای چه کاری انجام دهی.",
      en: "Start with Ich habe beschlossen and say what you decided to do.",
      de: "Beginne mit Ich habe beschlossen und beschreibe deinen Entschluss.",
    },
  },
  // Name the role a word has here without implying an absolute rule
  // about driving, spatial prepositions or plural endings.
  deTravel: {
    note: {
      fa: "در این جمله از رفتن به یک مقصد صحبت می‌کنی. در Perfekt برای این کاربردِ fahren از sein استفاده کن. وقتی کسی یا چیزی را می‌بری، مثل Ich habe ihn zum Arzt gefahren، فعل کمکی می‌تواند haben باشد.",
      en: "Here fahren describes a journey to a destination. Form the perfect with sein. Driving someone somewhere can take haben, as in Ich habe ihn zum Arzt gefahren.",
      de: "Hier bezeichnet fahren eine Fahrt zu einem Ziel. Bilde das Perfekt mit sein. Wer jemanden fährt, kann haben verwenden, wie in Ich habe ihn zum Arzt gefahren.",
    },
    example: "Wir sind mit der Bahn nach Köln gefahren.",
    followup: {
      fa: "با fahren در Perfekt بنویس آخرین بار با چه وسیله‌ای و به کجا رفتی.",
      en: "Use fahren in the perfect to say where you went and how you travelled.",
      de: "Erzähle mit fahren im Perfekt, wohin und womit du gefahren bist.",
    },
  },
  deBasis: {
    note: {
      fa: "در ساخت «{cue}» بعد از auf آکوزاتیو می‌آید. اسمِ پیش از ویرگول جمع است، پس ضمیر موصولی die می‌خواهد. برای بیان مکان ممکن است auf denen درست باشد.",
      en: "In “{cue}”, auf takes the accusative. The preceding noun is plural, so use the relative pronoun die. For a location, auf denen may be correct.",
      de: "In „{cue}“ steht nach auf der Akkusativ. Das Bezugswort ist hier Plural, also passt das Relativpronomen die. Bei einer Ortsangabe kann auf denen richtig sein.",
    },
    example: "Die Quellen, auf die sich der Autor beruft, sind öffentlich.",
    followup: {
      fa: "با Die Zahlen, auf die شروع کن و با sich stützen توضیح بده گزارش بر چه ارقامی تکیه دارد.",
      en: "Begin with Die Zahlen, auf die and use sich stützen to describe the basis for a report.",
      de: "Beginne mit Die Zahlen, auf die und beschreibe mit sich stützen die Grundlage eines Berichts.",
    },
  },
  deAccount: {
    note: {
      fa: "در عبارت einer Sache Rechnung tragen، چیزی که در نظر می‌گیری در حالت داتیو می‌آید. این اسم جمع در داتیو یک n اضافه می‌گیرد. جمع‌هایی که به n یا s ختم می‌شوند معمولاً n دیگری نمی‌گیرند.",
      en: "In einer Sache Rechnung tragen the factor being considered takes the dative. This plural noun adds -n. Plurals ending in -n or -s usually stay unchanged.",
      de: "In einer Sache Rechnung tragen steht der berücksichtigte Aspekt im Dativ. Dieses Nomen erhält im Plural ein zusätzliches -n. Bei Pluralformen auf -n oder -s entfällt es normalerweise.",
    },
    example: "Der Plan trägt den Wünschen der Anwohner Rechnung.",
    followup: {
      fa: "با Rechnung tragen و die Bedürfnisse بنویس طرح جدید کدام نیازها را در نظر می‌گیرد.",
      en: "Use Rechnung tragen and die Bedürfnisse to name the needs a new plan takes into account.",
      de: "Schreibe mit Rechnung tragen und die Bedürfnisse, welche Bedürfnisse der neue Plan berücksichtigt.",
    },
  },
  // The two subjects denote distinct people, not a single collective.
  deFamily: {
    note: {
      fa: "«{cue}» دو نفرند که با und به هم وصل شده‌اند. فعل صرف‌شده برای هر دو نفر است، پس آن را جمع بنویس.",
      en: "“{cue}” refers to two people joined by und. The finite verb belongs to both, so use the plural.",
      de: "„{cue}“ bezeichnet zwei Personen, die durch und verbunden sind. Das finite Verb bezieht sich auf beide und steht im Plural.",
    },
    example: "Meine Schwester und ihr Freund leben in Basel.",
    followup: {
      fa: "دو نفر را با und نام ببر و بگو با هم چه کاری انجام می‌دهند.",
      en: "Join two people with und and describe what they do together.",
      de: "Verbinde zwei Personen mit und und beschreibe, was sie zusammen machen.",
    },
  },
  // Keep the passive infinitive and the modal together. This note is
  // explicitly about formal written German, not a dialect judgement.
  dePassiveCluster: {
    note: {
      fa: "در آلمانی معیارِ نوشتاری، وقتی در این بندِ وابسته دو مصدر کنار هم می‌آیند، «{cue}» پیش از کل گروه فعلی می‌آید. اول شکل سوم فعل، بعد werden و در پایان مصدر فعل وجهی را کنار هم نگه دار.",
      en: "In standard written German put “{cue}” before the whole verb group in this subordinate clause. Keep the participle, werden and the modal infinitive together in that order.",
      de: "Setze in dieser schriftsprachlichen Form „{cue}“ vor den gesamten Verbalkomplex im Nebensatz. Danach folgen Partizip, werden und der Ersatzinfinitiv des Modalverbs.",
    },
    example: "Es bleibt offen, ob die Fehler hätten vermieden werden können.",
    followup: {
      fa: "جملهٔ Der Antrag hätte geprüft werden müssen را بعد از Es ist unklar, ob بنویس.",
      en: "Embed Der Antrag hätte geprüft werden müssen after Es ist unklar, ob.",
      de: "Setze Der Antrag hätte geprüft werden müssen als Nebensatz nach Es ist unklar, ob ein.",
    },
  },
  // Explain the job of the missing auxiliary without changing the
  // earlier time encoded by to have.
  enPerfectPassive: {
    note: {
      fa: "فاعل این جمله دریافت‌کنندهٔ عمل است و بعد از by انجام‌دهنده آمده است. برای نشان دادن اینکه عمل پیش‌تر انجام شده، بعد از to have از been و شکل سوم فعل استفاده کن.",
      en: "The subject receives the action. The phrase after by names the agent. Keep to have for the earlier time and add been before the past participle.",
      de: "Das Subjekt ist von der Handlung betroffen. Die Angabe mit by nennt den Handelnden. Behalte to have für die Vorzeitigkeit und ergänze been vor dem Partizip.",
    },
    example:
      "The figures are believed to have been checked by an independent team.",
    followup: {
      fa: "با The documents are said to have been بنویس چه کسی اسناد را قبلاً امضا کرده است.",
      en: "Begin with The documents are said to have been and name the person who signed them.",
      de: "Beginne mit The documents are said to have been und nenne die Person, die sie unterschrieben hat.",
    },
  },
  // Referring back to an entire event differs from asking what happened.
  enEventRelative: {
    note: {
      fa: "در اینجا توضیح بعد از ویرگول نتیجهٔ کل اتفاق قبلی را می‌گوید. برای اشاره به آن اتفاق از which استفاده کن. در پرسشی مثل What caused the delay? می‌پرسی چه چیزی باعث تأخیر شد.",
      en: "The clause after the comma comments on the whole preceding event. Use which to refer back to it. What caused the delay? asks for a cause instead.",
      de: "Der Zusatz nach dem Komma beschreibt die Folge des ganzen Ereignisses. Verweise mit which darauf. Mit What caused the delay? fragst du dagegen nach der Ursache.",
    },
    example: "Our train was delayed, which gave us time for a coffee.",
    followup: {
      fa: "با which در ادامهٔ The venue was changed, یک پیامد تغییر محل را بیان کن.",
      en: "Continue The venue was changed, with which and describe one consequence.",
      de: "Ergänze nach The venue was changed, einen Nebensatz mit which und nenne eine Folge.",
    },
  },
  // Both "might have written" and "to have written" have a perfect
  // infinitive. Keep the guidance valid even when there is no modal.
  enPerfect: {
    note: {
      fa: "اینجا دربارهٔ کاری حرف می‌زنی که پیش‌تر انجام شده است. بعد از have شکل سوم فعل را بیاور و قیدهای جمله را نگه دار.",
      en: "For this earlier action, use the past participle after have. Keep any adverbs in place.",
      de: "Bei dieser früheren Handlung folgt auf have das Partizip. Lass die Adverbien an ihrer Stelle.",
    },
    example: "They might have taken an earlier train.",
    followup: {
      fa: "با might have یک دلیل احتمالی برای نرسیدن یک نامه بنویس.",
      en: "Use might have to suggest why a letter did not arrive.",
      de: "Vermute mit might have, warum ein Brief nicht angekommen ist.",
    },
  },
  enPassive: {
    note: {
      fa: "اینجا کار روی فاعل انجام می‌شود. در مجهول بعد از be یا been شکل سوم فعل می‌آید. زمان جمله را تغییر نده.",
      en: "The subject receives the action. In the passive, use the past participle after be or been. Keep the tense.",
      de: "Das Subjekt ist von der Handlung betroffen. Im Passiv folgt auf be oder been das Partizip. Behalte die Zeitform bei.",
    },
    example: "The parcel may have been taken to the wrong address.",
    followup: {
      fa: "با may have been بنویس که شاید نامه به نشانی دیگری فرستاده شده باشد.",
      en: "Use may have been to suggest that a letter went to a different address.",
      de: "Drücke mit may have been aus, dass ein Brief vielleicht an eine andere Adresse geschickt wurde.",
    },
  },
  enEmbedded: {
    note: {
      fa: "پس از «{cue}» این پرسش بخشی از یک جملهٔ دیگر است. اول فاعل و بعد فعل کمکی را بیاور. زمان و معنی پرسش همان است.",
      en: "After “{cue}” the question is embedded in another sentence. Put the subject before the auxiliary and keep the same tense.",
      de: "Nach „{cue}“ ist die Frage in einen Satz eingebettet. Stelle das Subjekt vor das Hilfsverb und behalte die Zeitform bei.",
    },
    example: "I wonder why the meeting was postponed.",
    followup: {
      fa: "پرسش «When will the train arrive?» را با I wonder شروع کن.",
      en: "Start with I wonder and embed the question “When will the train arrive?”",
      de: "Beginne mit I wonder und bette die Frage „When will the train arrive?“ ein.",
    },
  },
  enFronted: {
    note: {
      fa: "عبارت «{cue}» در آغاز این جمله روی کل گزاره تأکید دارد. فعل کمکی را پیش از فاعل بیاور و فعل اصلی را نگه دار.",
      en: "Here “{cue}” opens the sentence and emphasizes the whole statement. Move the auxiliary before the subject and keep the main verb.",
      de: "„{cue}“ am Satzanfang betont hier die gesamte Aussage. Stelle das Hilfsverb vor das Subjekt und behalte das Vollverb bei.",
    },
    example: "Rarely have we seen such clear evidence.",
    followup: {
      fa: "جملهٔ «I have never seen this before.» را با Never شروع کن.",
      en: "Begin “I have never seen this before” with Never.",
      de: "Formuliere „I have never seen this before“ mit Never am Satzanfang.",
    },
  },
  // A dative passive such as "dem Antrag ist stattgegeben worden" can
  // have no grammatical subject. Explain the process without inventing one.
  dePassive: {
    note: {
      fa: "در این جمله از انجام یک کار به صورت مجهول حرف می‌زنی. در این ساخت، بعد از Partizip II از worden استفاده کن. geworden را برای تغییر حالت نگه دار، مثل «Es ist kalt geworden.»",
      en: "For a completed passive action use worden after the past participle. Use geworden for a change of state, as in “Es ist kalt geworden.”",
      de: "Beim abgeschlossenen Vorgang im Passiv folgt auf das Partizip II die Form worden. Für eine Veränderung passt geworden, etwa in „Es ist kalt geworden.“",
    },
    example: "Der Antrag ist gestern geprüft worden.",
    followup: {
      fa: "در دو جمله بنویس که در تعمیر شده و اتاق گرم‌تر شده است. کجا worden و کجا geworden می‌آید؟",
      en: "Say that the door was repaired and the room got warmer. Where do you need worden and where do you need geworden?",
      de: "Die Tür wurde repariert. Der Raum wurde wärmer. Schreibe beide Sätze im Perfekt mit worden oder geworden.",
    },
  },
  deModal: {
    note: {
      fa: "فعل وجهی «{cue}» صرف شده است. در این مجهول، بعد از Partizip II مصدر werden را بیاور.",
      en: "The modal “{cue}” is already conjugated. Finish this passive with the participle and the infinitive werden.",
      de: "Das Modalverb „{cue}“ ist schon konjugiert. Nach dem Partizip II steht hier im Passiv der Infinitiv werden.",
    },
    example: "Die Rechnung muss heute bezahlt werden.",
    followup: {
      fa: "با muss و werden بنویس که گزارش باید تا فردا بررسی شود.",
      en: "Use muss and werden to say the report has to be checked by tomorrow.",
      de: "Formuliere mit muss und werden, dass jemand den Bericht bis morgen prüfen muss.",
    },
  },
  deEmbedded: {
    note: {
      fa: "با «{cue}» یک پرسش غیرمستقیم شروع شده است. فعل صرف‌شده را به پایان همین بند ببر. اگر فعل جداشدنی است، پیشوند را به آن بچسبان.",
      en: "“{cue}” introduces an indirect question. Move the finite verb to the end of this clause and rejoin any separable prefix.",
      de: "Mit „{cue}“ beginnt eine indirekte Frage. Stelle das konjugierte Verb ans Ende dieses Nebensatzes und verbinde es wieder mit einem abgetrennten Präfix.",
    },
    example: "Ich weiß nicht, wann der Zug abfährt.",
    followup: {
      fa: "پرسش «Wann fängt der Kurs an?» را با Ich möchte wissen بازنویسی کن.",
      en: "Turn “Wann fängt der Kurs an?” into an indirect question starting with Ich möchte wissen.",
      de: "Beginne die Frage „Wann fängt der Kurs an?“ mit Ich möchte wissen.",
    },
  },
  deCluster: {
    note: {
      fa: "در پرسش غیرمستقیم با «{cue}» ابتدا فاعل را بیاور. اینجا دو مصدر با هم آمده‌اند و فعل کمکی صرف‌شده پیش از آن‌ها قرار می‌گیرد.",
      en: "After “{cue}” put the subject first. With this double infinitive the finite auxiliary comes before the two infinitives.",
      de: "Nach „{cue}“ steht hier zuerst das Subjekt. Beim Ersatzinfinitiv steht das finite Hilfsverb vor den beiden Infinitiven.",
    },
    example: "Es ist unklar, ob sie hätte kommen können.",
    followup: {
      fa: "پرسش «Hätte er bleiben dürfen?» را با Ich weiß nicht, ob شروع کن.",
      en: "Start “Hätte er bleiben dürfen?” with Ich weiß nicht, ob.",
      de: "Forme „Hätte er bleiben dürfen?“ in eine indirekte Frage mit Ich weiß nicht, ob um.",
    },
  },
} satisfies Record<string, Lesson>;

// Offsets identify one span in the original UTF-16 draft. The reviewer
// never edits its own output or authorizes a model or a closed answer.
export type Offer = (
  rule: keyof typeof lessons,
  start: number,
  original: string,
  replacement: string,
  cue?: string,
) => void;

const germanSentences = new RegExp(`(?:${dayOfMonth.source}|[^.!?;])+`, "gu");
export function advancedWritingIssues(
  text: string,
  language: Language,
  support: Support,
): WritingIssue[] {
  const issues: WritingIssue[] = [];
  if (text.length > 12000) return issues;
  const review =
    language === "en" ? reviewEnglishAuxiliaries : reviewGermanAuxiliaries;
  // A sentence boundary is never crossed, even when two verbs look related.
  for (const m of text.matchAll(
    language === "de" ? germanSentences : /[^.!?;]+/gu,
  )) {
    const sentence = m[0].trim();
    if (!sentence || sentence.length > 600) continue;
    const offset = m.index! + m[0].indexOf(sentence);
    // Each reviewer receives the original sentence and the same offset writer.
    const add: Offer = (rule, at, original, replacement, cue = "") => {
      if (
        original === replacement ||
        at < 0 ||
        !sentence.startsWith(original, at)
      )
        return;
      const start = offset + at;
      issues.push({
        ruleId: rule,
        start,
        end: start + original.length,
        original,
        replacement,
        message: lessons[rule].note[support].replace("{cue}", cue),
      });
    };
    review(sentence, add);
    reviewDeliveryAgreement(sentence, language, add);
    // Each language reports all its compatible edits on the same input.
    if (language === "en") linkedEnglish(sentence, add);
    else linkedGerman(sentence, add);
    // The shared six-point cap will abstain on a draft with too many edits.
    if (issues.length > 6) break;
  }
  return issues;
}

// Match only the first actual edit so another rule cannot borrow a lesson
// about a structure the learner got right or a later, unrelated issue.
export function advancedPractice(
  issues: readonly WritingIssue[],
  support: Support,
) {
  const key = issues[0]?.ruleId;
  // The request rule also runs on short clauses. Preserve its own example
  // and a transfer task even if another check yields the same edit.
  if (key === "clauseMind")
    return {
      example: "Would you mind moving your bag?",
      followup: {
        fa: "با Would you mind و شکل ing فعل، مؤدبانه بخواه کسی پنجره را باز کند.",
        en: "Ask someone to open a window using Would you mind and the -ing form.",
        de: "Bitte jemanden mit Would you mind und der Form auf -ing, ein Fenster zu öffnen.",
      }[support],
    };
  if (!key || !Object.hasOwn(lessons, key)) return;
  const lesson = lessons[key as keyof typeof lessons];
  return { example: lesson.example, followup: lesson.followup[support] };
}
