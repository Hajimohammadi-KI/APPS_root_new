import type { CefrStufe } from "./cefr-curriculum";

export interface ReceptiveSample {
  readonly level: CefrStufe;
  readonly passage: string;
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

export function checkReceptiveAnswer(
  sample: ReceptiveSample,
  selectedId: string,
): "unanswered" | "try_again" | "correct" {
  if (!sample.options.some((option) => option.id === selectedId)) {
    return "unanswered";
  }
  return selectedId === sample.correctId ? "correct" : "try_again";
}
