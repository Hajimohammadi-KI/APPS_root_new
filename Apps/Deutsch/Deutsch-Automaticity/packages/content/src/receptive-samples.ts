import type { CefrStufe } from "./cefr-curriculum";
import {
  extendedC2Samples,
  extendedReceptiveSamples,
} from "./extended-receptive-samples";
import { deepenReceptiveSample } from "./receptive-depth";
import { additionalReceptivePractice } from "./additional-receptive-practice";

export interface ReceptiveCheck {
  readonly question: string;
  readonly questionFa: string;
  readonly questionEn: string;
  readonly options: readonly { readonly id: string; readonly label: string }[];
  readonly correctId: string;
  readonly hintFa: string;
  readonly hintEn: string;
  readonly hintDe: string;
  readonly explanationFa: string;
  readonly explanationEn: string;
  readonly explanationDe: string;
}

export interface ReceptiveSample extends ReceptiveCheck {
  readonly level: CefrStufe;
  readonly passage: string;
  readonly listeningPassage?: string;
  readonly additionalChecks?: readonly ReceptiveCheck[];
  readonly listeningChecks?: readonly ReceptiveCheck[];
}

export function getReceptiveSamples(
  level: CefrStufe,
): readonly ReceptiveSample[] {
  const samples =
    level === "C2"
      ? extendedC2Samples
      : [
          ...receptiveSamples.filter((sample) => sample.level === level),
          ...additionalReceptiveSamples.filter(
            (sample) => sample.level === level,
          ),
          ...extendedReceptiveSamples.filter(
            (sample) => sample.level === level,
          ),
          ...additionalReceptivePractice.filter(
            (sample) => sample.level === level,
          ),
        ];
  return samples.map((sample, index) => deepenReceptiveSample(sample, index));
}

// These are short practice samples, not a calibrated level assessment.
export const receptiveSamples: readonly ReceptiveSample[] = [
  {
    level: "A1",
    passage:
      "Die Bibliothek öffnet heute um zehn Uhr. Am Samstag bleibt sie geschlossen.",
    question: "Wann öffnet die Bibliothek heute?",
    questionFa: "کتابخانه امروز چه ساعتی باز می‌شود؟",
    questionEn: "What time does the library open today?",
    options: [
      { id: "nine", label: "Um neun Uhr" },
      { id: "ten", label: "Um zehn Uhr" },
      { id: "saturday", label: "Am Samstag" },
    ],
    correctId: "ten",
    hintFa:
      "ساعت بازشدن امروز را در جملهٔ اول پیدا کن؛ جملهٔ دوم دربارهٔ روز تعطیلی است.",
    hintEn:
      "Find today's opening time in the first sentence; the second concerns a closed day.",
    hintDe:
      "Suche die heutige Öffnungszeit im ersten Satz; der zweite nennt einen geschlossenen Tag.",
    explanationFa:
      "در جملهٔ اول ساعت ده برای امروز گفته شده است؛ جملهٔ دوم دربارهٔ بسته‌بودن کتابخانه در شنبه است.",
    explanationEn:
      "The first sentence says ten today; the second says the library is closed on Saturday.",
    explanationDe:
      "Im ersten Satz steht zehn Uhr für heute; am Samstag bleibt die Bibliothek geschlossen.",
  },
  {
    level: "A2",
    passage:
      "Nora wollte am Samstag mit dem Zug fahren. Weil der Zug ausfällt, nimmt sie den Bus und fährt eine Stunde früher los.",
    question: "Wie fährt Nora jetzt?",
    questionFa: "نورا اکنون با چه وسیله‌ای سفر می‌کند؟",
    questionEn: "How is Nora travelling now?",
    options: [
      { id: "train", label: "Mit dem Zug" },
      { id: "car", label: "Mit dem Auto" },
      { id: "bus", label: "Mit dem Bus" },
    ],
    correctId: "bus",
    hintFa:
      "بعد از لغو قطار، وسیله‌ای را پیدا کن که نورا به‌جای آن انتخاب می‌کند.",
    hintEn: "Find the transport Nora chooses after the train is cancelled.",
    hintDe: "Suche das Verkehrsmittel, das Nora nach dem Zugausfall wählt.",
    explanationFa: "قطار لغو شده و نورا به‌جای آن اتوبوس را انتخاب کرده است.",
    explanationEn: "The train is cancelled, so Nora takes the bus instead.",
    explanationDe: "Der Zug fällt aus, deshalb nimmt Nora den Bus.",
  },
  {
    level: "B1",
    passage:
      "Im Stadtteil soll ein neuer Park entstehen. Viele Anwohner freuen sich über mehr Grün, einige befürchten jedoch weniger Parkplätze. Die Stadt will den Plan nächste Woche erneut prüfen.",
    question: "Worüber sind einige Anwohner besorgt?",
    questionFa: "بعضی از ساکنان دربارهٔ چه چیزی نگران‌اند؟",
    questionEn: "What are some residents concerned about?",
    options: [
      { id: "trees", label: "Über zu wenige Bäume" },
      { id: "parking", label: "Über weniger Parkplätze" },
      { id: "delay", label: "Über die Prüfung nächste Woche" },
    ],
    correctId: "parking",
    hintFa: "دلیل خوشحالی گروهی از ساکنان را از نگرانی گروه دیگر جدا کن.",
    hintEn: "Separate what pleases some residents from what worries others.",
    hintDe: "Trenne den Grund zur Freude von der Sorge der anderen Anwohner.",
    explanationFa:
      "متن می‌گوید گروهی نگران کم‌شدن جای پارک هستند؛ فضای سبز بیشتر، دلیل خوشحالی گروه دیگر است.",
    explanationEn:
      "Some residents fear fewer parking spaces; others welcome the additional green space.",
    explanationDe:
      "Einige befürchten weniger Parkplätze; andere freuen sich über mehr Grün.",
  },
  {
    level: "B2",
    passage:
      "In einem vierwöchigen Versuch berichteten Beschäftigte mit flexiblen Arbeitszeiten von höherer Zufriedenheit. Langfristige Auswirkungen wurden nicht untersucht. Das Team empfiehlt deshalb, den Versuch zu verlängern, bevor eine dauerhafte Regelung beschlossen wird.",
    question: "Welche Schlussfolgerung passt zu den Ergebnissen?",
    questionFa: "کدام نتیجه‌گیری با شواهد متن سازگار است؟",
    questionEn: "Which conclusion is supported by the text?",
    options: [
      { id: "proven", label: "Der langfristige Erfolg ist bewiesen." },
      {
        id: "preliminary",
        label: "Die Ergebnisse sind vorläufig; weitere Beobachtung ist nötig.",
      },
      {
        id: "failure",
        label: "Der Versuch hat eindeutig weniger Zufriedenheit gezeigt.",
      },
    ],
    correctId: "preliminary",
    hintFa:
      "مدت آزمایش و آنچه هنوز بررسی نشده را با نتیجه‌گیری خودت مقایسه کن.",
    hintEn:
      "Compare your conclusion with the trial duration and what was not studied.",
    hintDe:
      "Vergleiche deine Schlussfolgerung mit der Versuchsdauer und dem, was nicht untersucht wurde.",
    explanationFa:
      "آزمایش فقط چهار هفته طول کشیده و اثر بلندمدت بررسی نشده است؛ بنابراین نتیجه امیدوارکننده اما مقدماتی است.",
    explanationEn:
      "The trial lasted four weeks and did not examine long-term effects, so the findings are preliminary.",
    explanationDe:
      "Der Versuch dauerte vier Wochen; langfristige Auswirkungen wurden nicht untersucht.",
  },
  {
    level: "C1",
    passage:
      "Die Autorin hält die Ergebnisse der Untersuchung für aufschlussreich, warnt aber vor einer pauschalen Übertragung: Befragt wurden ausschließlich Studierende zweier Universitäten. Ob andere Hochschulen ähnliche Erfahrungen machen, müsse gesondert geprüft werden.",
    question: "Welche Einschränkung betont die Autorin?",
    questionFa: "نویسنده بر چه محدودیتی تأکید می‌کند؟",
    questionEn: "Which limitation does the author emphasise?",
    options: [
      {
        id: "universal",
        label: "Die Ergebnisse gelten bereits für alle Hochschulen.",
      },
      {
        id: "limits",
        label:
          "Die untersuchte Gruppe ist begrenzt; eine Übertragung braucht weitere Prüfung.",
      },
      {
        id: "irrelevant",
        label: "Die Untersuchung ist vollständig bedeutungslos.",
      },
    ],
    correctId: "limits",
    hintFa:
      "ببین داده‌ها از چه کسانی آمده‌اند و نویسنده دربارهٔ تعمیم آن‌ها چه احتیاطی می‌کند.",
    hintEn:
      "Check who provided the data and what caution the author gives about generalising.",
    hintDe:
      "Prüfe, von wem die Daten stammen und welche Vorsicht die Autorin bei der Übertragung fordert.",
    explanationFa:
      "داده‌ها فقط از دو دانشگاه آمده‌اند؛ نویسنده ارزش نتایج را می‌پذیرد، اما تعمیم آن‌ها را نیازمند بررسی می‌داند.",
    explanationEn:
      "The data come from only two universities; extending the conclusion requires more research.",
    explanationDe:
      "Die Daten stammen nur aus zwei Universitäten; eine Übertragung muss weiter geprüft werden.",
  },
  {
    level: "C2",
    passage:
      "Die Gutachterin nennt den Entwurf „auf dem Papier überzeugend“. Sie betont jedoch, dass seine Folgen unter realen Bedingungen noch nicht untersucht wurden. Ein schlüssiges Konzept sei für sich genommen kein Nachweis seiner praktischen Bewährung.",
    question: "Was folgt aus der Einschätzung der Gutachterin?",
    questionFa: "از ارزیابی کارشناس چه نتیجه‌ای می‌توان گرفت؟",
    questionEn: "What follows from the reviewer's assessment?",
    options: [
      {
        id: "proven",
        label: "Die praktische Wirksamkeit des Entwurfs steht bereits fest.",
      },
      {
        id: "rejected",
        label:
          "Die Gutachterin hält den Entwurf in jeder Hinsicht für wertlos.",
      },
      {
        id: "unproven",
        label:
          "Der Entwurf ist plausibel, seine praktische Bewährung bleibt offen.",
      },
    ],
    correctId: "unproven",
    hintFa: "قانع‌کننده‌بودن نظری را از شواهد موفقیت در عمل جدا کن.",
    hintEn:
      "Distinguish theoretical persuasiveness from evidence of success in practice.",
    hintDe:
      "Unterscheide theoretische Plausibilität vom Nachweis der praktischen Bewährung.",
    explanationFa:
      "کارشناس طرح را در سطح نظری قانع‌کننده می‌داند، اما موفقیت عملی آن هنوز بررسی و اثبات نشده است.",
    explanationEn:
      "The plan is persuasive in theory, but its performance in practice remains untested.",
    explanationDe:
      "Der Entwurf überzeugt theoretisch; seine praktische Bewährung ist noch nicht nachgewiesen.",
  },
];

/** Additional authored practice: each answer is supported by its own passage. */
export const additionalReceptiveSamples: readonly ReceptiveSample[] = [
  {
    level: "A1",
    passage:
      "Mina hat am Dienstag um neun Uhr einen Termin. Am Mittwoch arbeitet sie zu Hause. Sie fährt am Dienstag mit dem Bus zum Termin.",
    question: "An welchem Tag hat Mina den Termin?",
    questionFa: "مینا چه روزی قرار دارد؟",
    questionEn: "On which day is Mina's appointment?",
    options: [
      { id: "monday", label: "Am Montag" },
      { id: "tuesday", label: "Am Dienstag" },
      { id: "wednesday", label: "Am Mittwoch" },
    ],
    correctId: "tuesday",
    hintFa: "روز قرار را از روز کار در خانه جدا کن.",
    hintEn: "Distinguish the appointment day from the day she works at home.",
    hintDe: "Unterscheide den Termintag vom Tag der Arbeit zu Hause.",
    explanationFa: "قرار سه‌شنبه است؛ چهارشنبه روز کار در خانه است.",
    explanationEn:
      "The appointment is on Tuesday; Wednesday is the day she works at home.",
    explanationDe:
      "Der Termin ist am Dienstag; am Mittwoch arbeitet Mina zu Hause.",
  },
  {
    level: "A2",
    passage:
      "Amir wollte seine Freundin am Donnerstag treffen. Sie muss an diesem Tag länger arbeiten. Deshalb verabreden sie sich für Freitag im Café am Bahnhof.",
    question: "Wann treffen sich Amir und seine Freundin jetzt?",
    questionFa: "امیر و دوستش اکنون چه روزی همدیگر را می‌بینند؟",
    questionEn: "When will Amir and his friend meet now?",
    options: [
      { id: "thursday", label: "Am Donnerstag" },
      { id: "friday", label: "Am Freitag" },
      { id: "saturday", label: "Am Samstag" },
    ],
    correctId: "friday",
    hintFa: "زمان نخست را از زمان تازه پس از تغییر برنامه جدا کن.",
    hintEn: "Separate the original time from the revised plan.",
    hintDe: "Unterscheide den ursprünglichen Termin vom neuen Plan.",
    explanationFa: "پنج‌شنبه برنامهٔ اولیه بود؛ قرار تازه برای جمعه است.",
    explanationEn: "Thursday was the original plan; they now meet on Friday.",
    explanationDe:
      "Donnerstag war der ursprüngliche Plan; nun treffen sie sich am Freitag.",
  },
  {
    level: "B1",
    passage:
      "Eine Nachbarschaftsgruppe möchte einen leeren Raum als Treffpunkt nutzen. Einige Mitglieder schlagen einen Leseraum vor; andere wünschen sich einen Ort für gemeinsame Mahlzeiten. Vor der Entscheidung sollen die Bewohner befragt werden.",
    question: "Was soll vor der Entscheidung geschehen?",
    questionFa: "پیش از تصمیم‌گیری قرار است چه کاری انجام شود؟",
    questionEn: "What will happen before the decision?",
    options: [
      { id: "survey", label: "Die Bewohner werden befragt." },
      { id: "sell", label: "Der Raum wird sofort verkauft." },
      { id: "meal", label: "Die Mahlzeiten beginnen schon morgen." },
    ],
    correctId: "survey",
    hintFa:
      "پیشنهادهای متفاوت را از گامی که پیش از تصمیم وعده داده شده جدا کن.",
    hintEn:
      "Distinguish the proposals from the promised step before a decision.",
    hintDe:
      "Trenne die Vorschläge vom angekündigten Schritt vor der Entscheidung.",
    explanationFa: "پیش از انتخاب میان پیشنهادها، از ساکنان نظرخواهی می‌شود.",
    explanationEn: "Residents will be consulted before a choice is made.",
    explanationDe: "Vor der Auswahl werden die Bewohner befragt.",
  },
  {
    level: "B2",
    passage:
      "Nach einer Änderung der Öffnungszeiten kamen mehr Menschen in die Beratungsstelle. Gleichzeitig begann eine Werbekampagne. Ohne weitere Untersuchung lässt sich nicht bestimmen, welche Änderung für den Anstieg verantwortlich war.",
    question: "Was lässt sich aus dem Bericht schließen?",
    questionFa: "از گزارش چه نتیجه‌ای می‌توان گرفت؟",
    questionEn: "What conclusion does the report support?",
    options: [
      {
        id: "hours",
        label: "Allein die Öffnungszeiten verursachten den Anstieg.",
      },
      {
        id: "uncertain",
        label: "Der Grund für den Anstieg ist noch nicht geklärt.",
      },
      { id: "fell", label: "Die Zahl der Besucher ist gesunken." },
    ],
    correctId: "uncertain",
    hintFa: "دو تغییر هم‌زمان را در نظر بگیر؛ متن علت را قطعی نمی‌داند.",
    hintEn:
      "Consider the two simultaneous changes; the cause is not established.",
    hintDe:
      "Beachte die beiden gleichzeitigen Änderungen; die Ursache ist nicht geklärt.",
    explanationFa:
      "ساعت و تبلیغات هم‌زمان تغییر کرده‌اند؛ سهم هر کدام هنوز مشخص نیست.",
    explanationEn:
      "Opening hours and publicity changed together, so their separate effects are unknown.",
    explanationDe:
      "Öffnungszeiten und Werbung änderten sich gleichzeitig; ihre jeweiligen Wirkungen sind offen.",
  },
  {
    level: "C1",
    passage:
      "Die Kommission befürwortet einen begrenzten Versuch mit flexiblen Arbeitszeiten. Sie empfiehlt jedoch, die Auswirkungen auf Erreichbarkeit und Arbeitsbelastung zu dokumentieren, bevor die Regelung auf alle Abteilungen ausgeweitet wird.",
    question: "Welche Haltung vertritt die Kommission?",
    questionFa: "موضع کمیسیون چیست؟",
    questionEn: "What position does the commission take?",
    options: [
      { id: "reject", label: "Sie lehnt jeden Versuch grundsätzlich ab." },
      {
        id: "pilot",
        label:
          "Sie unterstützt einen begrenzten Versuch und eine Prüfung vor der Ausweitung.",
      },
      {
        id: "immediate",
        label: "Sie verlangt eine sofortige Ausweitung ohne Beobachtung.",
      },
    ],
    correctId: "pilot",
    hintFa: "حمایت از آزمایش محدود را از تأیید گسترش فوری جدا کن.",
    hintEn:
      "Distinguish support for a limited trial from approval of immediate expansion.",
    hintDe:
      "Unterscheide die Zustimmung zum begrenzten Versuch von einer sofortigen Ausweitung.",
    explanationFa:
      "کمیسیون آزمایش محدود را می‌پذیرد و پیش از گسترش بررسی پیامدها را می‌خواهد.",
    explanationEn:
      "The commission supports a limited trial and wants its effects examined before expansion.",
    explanationDe:
      "Die Kommission unterstützt den begrenzten Versuch und verlangt eine Prüfung vor der Ausweitung.",
  },
  {
    level: "C2",
    passage:
      "Zwei Berichte bestätigen, dass die Sitzung verschoben wurde. Einer nennt technische Probleme als Grund, der andere verweist auf fehlende Unterlagen. Ein späteres Protokoll bestätigt nur den neuen Termin, nicht aber die Ursache der Verschiebung.",
    question: "Welche Schlussfolgerung ist durch die Quellen gedeckt?",
    questionFa: "کدام نتیجه با این منابع پشتیبانی می‌شود؟",
    questionEn: "Which conclusion is supported by these sources?",
    options: [
      {
        id: "technical",
        label: "Technische Probleme sind als einzige Ursache bewiesen.",
      },
      {
        id: "incomplete",
        label: "Die Verschiebung ist bestätigt, ihre Ursache bleibt ungeklärt.",
      },
      { id: "no-delay", label: "Die Sitzung wurde nicht verschoben." },
    ],
    correctId: "incomplete",
    hintFa: "نکتهٔ مشترک منابع را از علت‌هایی که با هم اختلاف دارند جدا کن.",
    hintEn:
      "Separate the point shared by the sources from their conflicting explanations.",
    hintDe:
      "Trenne die gemeinsame Feststellung von den widersprüchlichen Gründen.",
    explanationFa:
      "هر دو گزارش تعویق را تأیید می‌کنند، اما علت‌ها متفاوت‌اند و صورت‌جلسه علت را تأیید نمی‌کند.",
    explanationEn:
      "Both reports confirm the postponement, but they give different reasons and the later record does not settle the cause.",
    explanationDe:
      "Beide Berichte bestätigen die Verschiebung; die Ursache bleibt wegen der unterschiedlichen Angaben offen.",
  },
];

export function checkReceptiveAnswer(
  sample: Pick<ReceptiveCheck, "options" | "correctId">,
  selectedId: string,
): "unanswered" | "try_again" | "correct" {
  if (!sample.options.some((option) => option.id === selectedId)) {
    return "unanswered";
  }
  return selectedId === sample.correctId ? "correct" : "try_again";
}
