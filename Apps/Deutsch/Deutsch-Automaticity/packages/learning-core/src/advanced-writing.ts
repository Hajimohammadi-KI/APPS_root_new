import type { WritingIssue } from "./writing-rules";
import { reviewEnglishAuxiliaries } from "./advanced-english";
import { reviewGermanAuxiliaries } from "./advanced-german";

type Language = "en" | "de";
type Support = Language | "fa";
type Text = Readonly<Record<Support, string>>;
type Lesson = { note: Text; example: string; followup: Text };

// Extra practice is tied to the first, confirmed local error. The same
// teaching point can be used across topics without naming a learner.
const linkedLessons = {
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
} satisfies Record<string, Lesson>;

// The example is a separate, complete sentence in the target language.
// The prompt asks for transfer to a different situation, never a score.
const lessons = {
  // Use one lookup for all supported ungraded practice suggestions.
  ...linkedLessons,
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
  for (const m of text.matchAll(/[^.!?;]+/gu)) {
    const sentence = m[0].trim();
    if (!sentence || sentence.length > 600) continue;
    const offset = m.index! + m[0].indexOf(sentence);
    review(sentence, (rule, at, original, replacement, cue = "") => {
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
    });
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
  if (!key || !Object.hasOwn(lessons, key)) return;
  const lesson = lessons[key as keyof typeof lessons];
  return { example: lesson.example, followup: lesson.followup[support] };
}
