import type { Language } from "./contracts";
import {
  placementBank,
  placementLevels,
  type PlacementItem,
} from "./placement-bank";

export type PlacementDomain = "grammar" | "vocabulary" | "reading";
export type ExtendedItem = PlacementItem & { domain: PlacementDomain };
type Row = readonly [
  prompt: string,
  choices: readonly [string, string, string],
  correct: 0 | 1 | 2,
  explanation: string,
  explanationFa: string,
];
type LevelRows = readonly [Row, Row, Row, Row, Row, Row];
/** Author-aligned difficulty hypotheses, not calibrated CEFR items. Two independent variants
 *  per domain; only the grammar items share the legacy construction and practice link. */
const authored: Record<Language, readonly LevelRows[]> = {
  en: [
    [
      [
        "Complete with the indefinite article: This is ___ orange.",
        ["a", "an", "the"],
        1,
        "An comes before a vowel sound when introducing one orange.",
        "برای معرفی یک پرتقال، پیش از صدای مصوت an می‌آید.",
      ],
      [
        "My brother can ___ a little English.",
        ["speak", "speaks", "to speak"],
        0,
        "After can use the base form.",
        "پس از can شکل سادهٔ فعل می‌آید.",
      ],
      [
        "I need to buy bread. Where should I go?",
        ["A library", "A bakery", "A bank"],
        1,
        "A bakery sells bread.",
        "نانوایی نان می‌فروشد.",
      ],
      [
        "The opposite of 'open' on a shop door is ___.",
        ["early", "near", "closed"],
        2,
        "Closed means not open.",
        "closed یعنی بسته.",
      ],
      [
        "The notice says: 'School starts at 9. On Fridays it starts at 10.' When does school start on Friday?",
        ["At 10", "At 9", "At 8"],
        0,
        "The Friday time is explicitly 10.",
        "زمان جمعه ساعت ده است.",
      ],
      [
        "Mia writes: 'I have a dog, but no cat.' What animal does she have?",
        ["A cat", "A dog", "A horse"],
        1,
        "Mia says she has a dog.",
        "میا سگ دارد.",
      ],
    ],
    [
      [
        "I can't find my keys. Have you seen ___?",
        ["they", "their", "them"],
        2,
        "Them is the plural object form.",
        "them ضمیر مفعولی جمع است.",
      ],
      [
        "There isn't ___ milk left.",
        ["many", "much", "a few"],
        1,
        "Milk is uncountable.",
        "milk غیرقابل‌شمارش است.",
      ],
      [
        "The train was late, so I ___ my appointment.",
        ["missed", "lent", "grew"],
        0,
        "To miss an appointment is not to arrive in time.",
        "miss an appointment یعنی به قرار نرسیدن.",
      ],
      [
        "Could I ___ your umbrella until tomorrow?",
        ["lend", "borrow", "sell"],
        1,
        "Borrow means to take temporarily and return.",
        "borrow یعنی قرض گرفتن.",
      ],
      [
        "The museum is free on Tuesdays. On other days students pay €4. A student visits Wednesday. How much?",
        ["€0", "€8", "€4"],
        2,
        "Wednesday is not Tuesday, so the student pays €4.",
        "چهارشنبه رایگان نیست؛ دانشجو چهار یورو می‌پردازد.",
      ],
      [
        "Sam: 'I will take the bus instead of cycling because it is raining.' How will Sam travel?",
        ["By bicycle", "By bus", "On foot"],
        1,
        "Sam explicitly chooses the bus.",
        "سم اتوبوس را انتخاب کرده است.",
      ],
    ],
    [
      [
        "We ___ each other since 2018, and we are still friends.",
        ["know", "knew", "have known"],
        2,
        "Present perfect describes a state continuing from the past.",
        "حال کامل برای وضعیتی از گذشته تا اکنون است.",
      ],
      [
        "That's the book ___ helped me understand the topic.",
        ["who", "which", "where"],
        1,
        "Which refers to a thing and is the relative subject.",
        "which به شیء اشاره می‌کند.",
      ],
      [
        "She was nervous about the talk, but her colleague ___ her.",
        ["encouraged", "estimated", "replaced"],
        0,
        "Encouraged means gave her confidence or support.",
        "encourage یعنی دلگرم کردن.",
      ],
      [
        "The meeting was postponed. What does that mean?",
        [
          "It was moved to a later time",
          "It finished earlier",
          "It was made compulsory",
        ],
        0,
        "Postponed means delayed to a later time.",
        "postpone یعنی به تعویق انداختن.",
      ],
      [
        "The team initially planned to finish in June. A supplier delay meant they delivered in July, although the design was ready on time. What caused the late delivery?",
        ["The design", "The supplier delay", "The team cancelled"],
        1,
        "The text attributes the delay to the supplier.",
        "تأخیر تأمین‌کننده دلیل بود.",
      ],
      [
        "Leo had already submitted the form when he noticed the error. He contacted the office rather than sending another form. What did Leo do first?",
        [
          "He contacted the office",
          "He sent a second form",
          "He submitted the form",
        ],
        2,
        "Already submitted establishes the earlier action.",
        "ابتدا فرم را ارسال کرد.",
      ],
    ],
    [
      [
        "She asked whether ___ the document before the deadline.",
        ["could I send", "I could send", "could send I"],
        1,
        "Reported yes/no questions use statement word order.",
        "سؤال غیرمستقیم ترتیب خبری دارد.",
      ],
      [
        "Rarely ___ such detailed feedback from a reviewer.",
        ["we receive", "receiving we", "do we receive"],
        2,
        "Initial rarely triggers subject–auxiliary inversion.",
        "پس از Rarely در آغاز، وارونگی لازم است.",
      ],
      [
        "The evidence is limited; the conclusion must therefore remain ___.",
        ["tentative", "inevitable", "irrelevant"],
        0,
        "Tentative means provisional rather than established.",
        "tentative یعنی موقت و محتاطانه.",
      ],
      [
        "The proposal would ___ the need for repeated manual checks.",
        ["give rise to", "eliminate", "exaggerate"],
        1,
        "Eliminate means remove the need entirely.",
        "eliminate یعنی از میان برداشتن.",
      ],
      [
        "A pilot showed faster completion but had only ten participants and no comparison group. Which conclusion is best supported?",
        [
          "The method is proven superior for everyone",
          "The method has no effect",
          "The pilot suggests a possibility, not a causal proof",
        ],
        2,
        "The small uncontrolled pilot cannot establish causation.",
        "پایلوت کوچک بدون گروه مقایسه علت را ثابت نمی‌کند.",
      ],
      [
        "Although the city expanded bus services, car use fell only slightly. Researchers suggest fares and convenience matter as well. What is the main point?",
        [
          "Bus expansion alone may be insufficient",
          "Cars disappeared",
          "Fares cannot influence travel",
        ],
        0,
        "Other factors may also affect travel choices.",
        "گسترش اتوبوس به‌تنهایی شاید کافی نباشد.",
      ],
    ],
    [
      [
        "The reports, several of ___ contained errors, were revised.",
        ["them", "which", "whom"],
        1,
        "Several of which introduces a non-restrictive relative clause referring to reports.",
        "several of which بند موصولی برای گزارش‌هاست.",
      ],
      [
        "___ the reviewers been consulted earlier, the problem might have been avoided.",
        ["If", "Were", "Had"],
        2,
        "Had + subject + past participle is inverted past counterfactual condition.",
        "Had در شرط خلاف واقع گذشته می‌آید.",
      ],
      [
        "Her endorsement was ___: she supported the aim but questioned the method.",
        ["unqualified", "qualified", "indifferent"],
        1,
        "Qualified support is conditional or limited.",
        "qualified یعنی همراه با شرط یا محدودیت.",
      ],
      [
        "The committee sought to ___ the apparent contradiction rather than dismiss either finding.",
        ["reconcile", "replicate", "revoke"],
        0,
        "Reconcile means make apparently opposing accounts compatible.",
        "reconcile یعنی سازگار کردن دو دیدگاه.",
      ],
      [
        "The authors concede that the intervention improved short-term recall. They dispute, however, whether the improvement transfers to unfamiliar tasks. What is their position?",
        [
          "The short-term gain is rejected",
          "Transfer remains unestablished",
          "Transfer is confirmed",
        ],
        1,
        "They accept recall improvement but question transfer.",
        "بهبود یادآوری پذیرفته شده اما انتقال نامشخص است.",
      ],
      [
        "The policy reduces paperwork for most applicants, at the cost of greater discretion for officials. The author calls this a trade-off. What is meant?",
        [
          "Both benefits are guaranteed",
          "The policy has no costs",
          "One benefit comes with a potential disadvantage",
        ],
        2,
        "A trade-off involves gaining one advantage at a cost.",
        "trade-off یعنی سودی در برابر یک هزینه یا ضعف.",
      ],
    ],
    [
      [
        "The committee's decision was by no means the foregone conclusion it had initially been ___ to be.",
        ["assumed", "assuming", "assume"],
        0,
        "Had been assumed is the passive perfect construction.",
        "had been assumed ساختار مجهول کامل است.",
      ],
      [
        "The issue, whatever the implications ___, must be addressed.",
        ["may they be", "may be", "be they may"],
        1,
        "Whatever introduces a concessive subordinate clause with statement order.",
        "در بند concessive با whatever ترتیب خبری حفظ می‌شود.",
      ],
      [
        "The reviewer described his praise as 'damning with faint praise'. What does this imply?",
        [
          "Unreserved admiration",
          "Criticism conveyed through weak or limited approval",
          "A direct legal accusation",
        ],
        1,
        "Faint praise indirectly conveys criticism.",
        "تحسین ضعیف می‌تواند نقد ضمنی باشد.",
      ],
      [
        "The report did not explicitly accuse anyone, but its wording was ___.",
        [
          "gratuitously repetitive",
          "irreproachably neutral",
          "calculatedly suggestive",
        ],
        2,
        "Calculatedly suggestive describes deliberate implication without explicit accusation.",
        "calculatedly suggestive یعنی تعمداً تلویح‌آمیز.",
      ],
      [
        "The author writes, 'One might admire the ingenuity of the solution, were the problem not largely of its own making.' What is the implied criticism?",
        [
          "The solution is technically ingenious but addresses a self-created problem",
          "The author denies any ingenuity",
          "The problem was created solely by an unrelated group",
        ],
        0,
        "The concessive praise is undercut by the criticism of a self-created problem.",
        "ستایش با نقد مسئلهٔ خودساخته محدود شده است.",
      ],
      [
        "A critic argues that treating every deviation as noise makes the model appear robust only because evidence against it is defined away. What is criticized?",
        [
          "The model has too many observations",
          "An unfalsifiable definition that excludes counterevidence",
          "The critic wants random noise to be treated as proof",
        ],
        1,
        "Redefining disconfirming evidence as noise shields the claim from testing.",
        "تعریف شواهد مخالف به‌عنوان نویز، آزمون‌پذیری را تضعیف می‌کند.",
      ],
    ],
  ],
  de: [
    [
      [
        "Das ist ___ Auto.",
        ["eine", "ein", "einen"],
        1,
        "Auto ist Neutrum im Nominativ.",
        "Auto خنثی و در حالت نومیناتیو است.",
      ],
      [
        "Ich kann gut ___.",
        ["schwimmt", "schwimmen", "schwimme"],
        1,
        "Nach können steht der Infinitiv.",
        "پس از können مصدر می‌آید.",
      ],
      [
        "Wo kauft man Brot?",
        ["In der Bäckerei", "In der Bibliothek", "Im Bahnhof"],
        0,
        "Brot kauft man in der Bäckerei.",
        "نان را در نانوایی می‌خریم.",
      ],
      [
        "Was ist das Gegenteil von offen?",
        ["nah", "geschlossen", "warm"],
        1,
        "Geschlossen bedeutet nicht offen.",
        "geschlossen یعنی بسته.",
      ],
      [
        "Auf dem Schild steht: 'Montag geschlossen. Dienstag ab 9 Uhr offen.' Wann ist das Geschäft am Dienstag offen?",
        ["Ab 7 Uhr", "Gar nicht", "Ab 9 Uhr"],
        2,
        "Für Dienstag steht 9 Uhr auf dem Schild.",
        "برای سه‌شنبه ساعت نه نوشته شده است.",
      ],
      [
        "Mila schreibt: 'Ich habe einen Hund, aber keine Katze.' Welches Tier hat Mila?",
        ["Einen Hund", "Eine Katze", "Ein Pferd"],
        0,
        "Sie hat einen Hund.",
        "میلا سگ دارد.",
      ],
    ],
    [
      [
        "Morgen ___ wir gemeinsam.",
        ["lernen", "wir lernen", "lernt"],
        0,
        "Nach Morgen steht das finite Verb an zweiter Stelle.",
        "پس از Morgen فعل صرف‌شده جایگاه دوم دارد.",
      ],
      [
        "Ich danke ___ freundlichen Nachbarin.",
        ["die", "der", "den"],
        1,
        "Danken verlangt Dativ; feminin wird der.",
        "danken داتیو می‌خواهد؛ مؤنث der است.",
      ],
      [
        "Der Zug war zu spät; ich habe den Termin ___.",
        ["verpasst", "verkauft", "vergrößert"],
        0,
        "Einen Termin verpassen heißt, nicht rechtzeitig da zu sein.",
        "verpassen یعنی به موقع نرسیدن.",
      ],
      [
        "Kannst du mir deinen Regenschirm bis morgen ___?",
        ["verpassen", "verlassen", "leihen"],
        2,
        "Jemandem etwas leihen bedeutet, es vorübergehend zu geben.",
        "leihen یعنی قرض دادن.",
      ],
      [
        "Im Museum ist der Eintritt dienstags frei. An anderen Tagen bezahlen Studierende 4 Euro. Was kostet der Besuch am Mittwoch?",
        ["0 Euro", "4 Euro", "8 Euro"],
        1,
        "Am Mittwoch gilt der Studentenpreis.",
        "چهارشنبه دانشجو چهار یورو می‌پردازد.",
      ],
      [
        "Sam schreibt: 'Weil es regnet, fahre ich heute mit dem Bus statt mit dem Rad.' Wie fährt Sam?",
        ["Mit dem Fahrrad", "Zu Fuß", "Mit dem Bus"],
        2,
        "Sam wählt ausdrücklich den Bus.",
        "سم اتوبوس را انتخاب می‌کند.",
      ],
    ],
    [
      [
        "Kannst du mir sagen, wo ___?",
        ["der Bahnhof ist", "ist der Bahnhof", "der ist Bahnhof"],
        0,
        "In indirekten Fragen steht das finite Verb am Ende.",
        "در سؤال غیرمستقیم فعل صرف‌شده آخر است.",
      ],
      [
        "Das ist die Kollegin, von ___ ich gesprochen habe.",
        ["die", "der", "den"],
        1,
        "Von verlangt Dativ, das Relativpronomen feminin lautet der.",
        "von داتیو می‌خواهد؛ ضمیر موصولی مؤنث der است.",
      ],
      [
        "Sie hatte Angst vor dem Vortrag. Ihre Freundin hat sie ___.",
        ["ersetzt", "verkauft", "ermutigt"],
        2,
        "Ermutigen bedeutet Mut machen.",
        "ermutigen یعنی دلگرم کردن.",
      ],
      [
        "Der Termin wurde verschoben. Was bedeutet das?",
        [
          "Er findet zu einem anderen Zeitpunkt statt",
          "Er wurde sofort beendet",
          "Er wurde verboten",
        ],
        0,
        "Verschieben bedeutet auf einen anderen Zeitpunkt legen.",
        "verschieben یعنی جابه‌جایی زمان.",
      ],
      [
        "Die Firma wollte im Juni liefern. Wegen Problemen beim Zulieferer kam die Ware erst im Juli, obwohl der Entwurf fertig war. Warum kam sie später?",
        [
          "Wegen des Entwurfs",
          "Wegen des Zulieferers",
          "Weil die Firma aufgab",
        ],
        1,
        "Der Zulieferer verursachte laut Text die Verzögerung.",
        "طبق متن تأمین‌کننده دلیل تأخیر بود.",
      ],
      [
        "Leo hatte das Formular bereits abgeschickt, als er den Fehler bemerkte. Statt ein zweites Formular zu senden, rief er im Büro an. Was tat er zuerst?",
        ["Er bemerkte den Fehler", "Er rief an", "Er schickte das Formular ab"],
        2,
        "Bereits abgeschickt bezeichnet die frühere Handlung.",
        "ابتدا فرم را فرستاد.",
      ],
    ],
    [
      [
        "Die Teilnahme hängt ___ der Zustimmung der Leitung ab.",
        ["von", "für", "gegen"],
        0,
        "Abhängen von verlangt von plus Dativ.",
        "abhängen von با داتیو می‌آید.",
      ],
      [
        "Die Ärztin untersucht einen jungen ___.",
        ["Patient", "Patienten", "Patients"],
        1,
        "Patient ist ein schwaches maskulines Nomen, im Akkusativ Patienten.",
        "Patient در آکوزاتیو Patienten می‌شود.",
      ],
      [
        "Die Daten reichen noch nicht aus. Das Ergebnis ist daher ___.",
        ["endgültig", "zwingend", "vorläufig"],
        2,
        "Vorläufig bedeutet noch nicht abschließend gesichert.",
        "vorläufig یعنی موقت و هنوز قطعی نیست.",
      ],
      [
        "Durch die Änderung soll der doppelte Arbeitsaufwand ___ werden.",
        ["verringert", "verleugnet", "vermutet"],
        0,
        "Verringern bedeutet reduzieren.",
        "verringern یعنی کاهش دادن.",
      ],
      [
        "Ein Pilotversuch mit zehn Personen zeigte schnellere Ergebnisse, hatte aber keine Vergleichsgruppe. Was lässt sich daraus schließen?",
        [
          "Die Methode ist für alle nachweislich besser",
          "Ein möglicher Vorteil, aber kein kausaler Nachweis",
          "Die Methode wirkt sicher nicht",
        ],
        1,
        "Ohne Vergleich lässt sich keine kausale Wirkung belegen.",
        "بدون گروه مقایسه نمی‌توان تأثیر علّی را ثابت کرد.",
      ],
      [
        "Trotz zusätzlicher Buslinien sank die Autonutzung nur geringfügig. Die Studie nennt auch Fahrpreise und Anschlusszeiten als wichtige Faktoren. Was folgt daraus?",
        [
          "Buslinien spielen überhaupt keine Rolle",
          "Fahrpreise sind bedeutungslos",
          "Mehr Linien allein reichen möglicherweise nicht",
        ],
        2,
        "Weitere Faktoren beeinflussen die Verkehrswahl.",
        "افزایش خطوط شاید به‌تنهایی کافی نباشد.",
      ],
    ],
    [
      [
        "Trotz mehrerer ___ Versuche blieb das Problem ungelöst.",
        ["gescheiterten", "gescheiterter", "gescheiterte"],
        1,
        "Trotz mit Genitiv Plural ohne Artikel: mehrerer gescheiterter Versuche.",
        "پس از trotz اینجا صفت در گنتیو جمع gescheiterter است.",
      ],
      [
        "Erst bei genauerer Betrachtung ___ die Widersprüche deutlich.",
        ["werden", "die werden", "werdend"],
        0,
        "Die vorangestellte Angabe besetzt das Vorfeld; das Verb steht an zweiter Stelle.",
        "قید در جایگاه اول، فعل در جایگاه دوم است.",
      ],
      [
        "Die Zustimmung war eingeschränkt: Die Expertin begrüßte das Ziel, stellte aber die Methode infrage. Welche Formulierung passt?",
        [
          "bedingungslose Zustimmung",
          "restlose Ablehnung",
          "Zustimmung unter Vorbehalt",
        ],
        2,
        "Unter Vorbehalt bedeutet mit Einschränkung.",
        "unter Vorbehalt یعنی با شرط و ملاحظه.",
      ],
      [
        "Die Forscher versuchen, die scheinbar widersprüchlichen Befunde miteinander in Einklang zu ___.",
        ["bringen", "nehmen", "ziehen"],
        0,
        "In Einklang bringen heißt vereinbaren.",
        "in Einklang bringen یعنی سازگار کردن.",
      ],
      [
        "Die Autoren räumen eine bessere kurzfristige Erinnerung ein. Sie bezweifeln jedoch, dass die Verbesserung auf unbekannte Aufgaben übergeht. Was bleibt offen?",
        [
          "Ob überhaupt eine kurzfristige Verbesserung eintrat",
          "Ob ein Transfer vorliegt",
          "Ob es überhaupt Aufgaben gab",
        ],
        1,
        "Der Transfer wird ausdrücklich bezweifelt.",
        "انتقال به تکلیف جدید هنوز نامشخص است.",
      ],
      [
        "Das Verfahren spart Antragstellenden Zeit, erhöht jedoch den Ermessensspielraum der Behörde. Der Autor spricht von einem Zielkonflikt. Was meint er?",
        [
          "Beide Vorteile stehen nie im Zusammenhang",
          "Es gibt keine Nachteile",
          "Der Vorteil geht mit einem möglichen Nachteil einher",
        ],
        2,
        "Zielkonflikt bedeutet, dass ein Ziel zulasten eines anderen erreicht wird.",
        "این تضاد یعنی دستیابی به یک هدف با هزینهٔ هدف دیگر.",
      ],
    ],
    [
      [
        "Die Kritik, so berechtigt sie im Einzelnen auch sein mag, ___ die grundsätzliche Tragfähigkeit des Ansatzes nicht infrage.",
        ["stellt", "stellen", "gestellt"],
        0,
        "Das Subjekt Die Kritik ist Singular; der Einschub ändert die Kongruenz nicht.",
        "فاعل Kritik مفرد است؛ جملهٔ معترضه توافق را تغییر نمی‌دهد.",
      ],
      [
        "Ungeklärt bleibt, inwieweit sich die Annahmen, auf denen die Prognose beruht, empirisch ___.",
        ["erhärten lassen", "lassen erhärten", "erhärten lässt"],
        0,
        "Im Nebensatz steht die Verbgruppe am Ende: erhärten lassen.",
        "در بند وابسته گروه فعلی در آخر می‌آید.",
      ],
      [
        "Die Bemerkung war ein vergiftetes Lob. Was ist damit gemeint?",
        [
          "Vorbehaltlose Anerkennung",
          "Lob, das zugleich eine Abwertung enthält",
          "Eine sachliche Entschuldigung",
        ],
        1,
        "Vergiftetes Lob enthält eine abwertende Implikation.",
        "ستایشی که هم‌زمان تحقیر یا نقد در آن است.",
      ],
      [
        "Die Entscheidung war kein Selbstläufer. Was wird damit ausgesagt?",
        [
          "Sie war garantiert",
          "Sie war bereits umgesetzt",
          "Sie erforderte Anstrengung und war nicht selbstverständlich",
        ],
        2,
        "Ein Selbstläufer gelingt ohne besondere Anstrengung.",
        "Selbstläufer کاری است که خودبه‌خود موفق می‌شود؛ اینجا چنین نبود.",
      ],
      [
        "Ein Rezensent sagt: 'Man könnte die Eleganz der Lösung bewundern, wäre das Problem nicht zu großen Teilen hausgemacht.' Was ist die implizite Kritik?",
        [
          "Die Lösung ist elegant, bearbeitet aber ein selbst mitverursachtes Problem",
          "Die Lösung ist überhaupt nicht elegant",
          "Das Problem entstand ausschließlich außerhalb des Projekts",
        ],
        0,
        "Das eingeschränkte Lob wird durch hausgemacht relativiert.",
        "ستایش با نقد مسئلهٔ خودساخته محدود می‌شود.",
      ],
      [
        "Die Kritikerin meint, das Modell erscheine nur deshalb widerspruchsfrei, weil jede gegenteilige Beobachtung per Definition als Störsignal ausgeschlossen werde. Was beanstandet sie?",
        [
          "Zu kleine Datensätze als einziges Problem",
          "Eine Definition, die Gegenbelege von vornherein ausschließt",
          "Dass jedes Störsignal ein Gegenbeleg sein müsse",
        ],
        1,
        "Der Ausschluss von Gegenbelegen macht die Behauptung schwer falsifizierbar.",
        "حذف پیشاپیش شواهد مخالف ادعا را از آزمون دور می‌کند.",
      ],
    ],
  ],
};
export type ExtendedMethod = "extended-v1" | "extended-v2";

// Die erste Bank bleibt unverändert: Gespeicherte Antworten sind Optionsindizes.
// Neue Tests verwenden eindeutig formulierte Fragen, ohne alte Versuche neu zu bewerten.
function revisedItem(language: Language, item: ExtendedItem): ExtendedItem {
  if (language === "de") {
    if (
      item.prompt ===
      "Im Museum ist der Eintritt dienstags frei. An anderen Tagen bezahlen Studierende 4 Euro. Was kostet der Besuch am Mittwoch?"
    )
      return {
        ...item,
        prompt:
          "Im Museum ist der Eintritt dienstags frei. An anderen Tagen bezahlen Studierende 4 Euro. Was bezahlt eine Studentin am Mittwoch?",
      };
    if (
      item.prompt ===
      "Welches Verb ergänzt die feste Wendung? Der Vorschlag ___ auf einhellige Ablehnung."
    )
      return {
        ...item,
        // C2: komplexe Verbstellung in einem irrealen Passiv-Nebensatz.
        // Der Lernpfad verwendet weiterhin einen passenden C2-Anker, keinen identischen Test.
        ...placementBank.de[11]!,
        domain: "grammar",
        prompt:
          "Der Vorschlag wäre auf weniger Widerstand gestoßen, wenn er früher ___.",
        options: [
          "bekannt gegeben wäre worden",
          "bekannt gegeben worden wäre",
          "wäre bekannt gegeben worden",
        ],
        correct: 1,
        why: "Im irrealen wenn-Satz im Passiv steht das finite Hilfsverb wäre am Ende, nach dem Partizip und worden.",
        whyFa:
          "در جملهٔ شرطی غیرواقعی مجهول، فعل صرف‌شدهٔ wäre پس از صفت مفعولی و worden در پایان قرار می‌گیرد.",
      };
  } else {
    if (
      item.prompt ===
      "She was nervous about the talk, but her colleague ___ her."
    )
      return {
        ...item,
        prompt:
          "She was nervous about the talk, but her colleague ___ her by saying, ‘You can do this; I believe in you.’",
      };
    if (
      item.prompt ===
      "The proposal would ___ the need for repeated manual checks."
    )
      return {
        ...item,
        prompt:
          "The automated proposal would make repeated manual checks completely unnecessary. It would ___ the need for them.",
      };
    if (
      item.prompt ===
      "The report did not explicitly accuse anyone, but its wording was ___."
    )
      return {
        ...item,
        prompt:
          "The report deliberately used subtle hints to make readers suspect wrongdoing, without directly accusing anyone. Its wording was ___.",
      };
  }
  return item;
}

export function extendedBank(
  language: Language,
  method: ExtendedMethod = "extended-v1",
): readonly ExtendedItem[] {
  const bank = placementLevels.flatMap((_, rank) => {
    const originals = placementBank[language].slice(rank * 2, rank * 2 + 2);
    return [
      ...originals.map((item) => ({ ...item, domain: "grammar" as const })),
      ...authored[language][rank]!.map((row, idx) => {
        const [prompt, options, correct, why, whyFa] = row;
        const domain: PlacementDomain =
          idx < 2 ? "grammar" : idx < 4 ? "vocabulary" : "reading";
        // Grammar examples intentionally assess the same level but may not be the same construction.
        // Non-grammar items retain a level-appropriate fallback practice anchor, never claim a match.
        return {
          ...originals[idx % 2]!,
          domain,
          prompt,
          options,
          correct,
          why,
          whyFa,
        };
      }),
    ];
  });
  return method === "extended-v2"
    ? bank.map((item) => revisedItem(language, item))
    : bank;
}
