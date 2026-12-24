import type { ReceptiveCheck, ReceptiveSample } from "./receptive-samples";

type Explanation = readonly [fa: string, en: string, de: string];
/** فقط دادهٔ تمرین را می‌سازد؛ پاسخ درست باید صریحاً در متن همان مهارت باشد. */
function check(
  question: string,
  questionFa: string,
  questionEn: string,
  options: readonly [string, string, string],
  correct: number,
  explanation: Explanation,
): ReceptiveCheck {
  const choices = options.map((label, index) => ({ id: String(index), label }));
  const shift = Array.from(question).length % choices.length;
  return {
    question,
    questionFa,
    questionEn,
    options: [...choices.slice(shift), ...choices.slice(0, shift)],
    correctId: String(correct),
    hintFa:
      "جزئیات همان متن یا ضبط را دوباره بررسی کن و پاسخِ بدون اطلاعات اضافه را انتخاب کن.",
    hintEn:
      "Review the details in this material and choose the answer without adding information.",
    hintDe:
      "Prüfe die Angaben in diesem Material und wähle die Antwort ohne zusätzliche Annahmen.",
    explanationFa: explanation[0],
    explanationEn: explanation[1],
    explanationDe: explanation[2],
  };
}

/** این نمونه‌ها در پایان هر سطح افزوده می‌شوند تا شناسه و پاسخ‌های قبلی حفظ شوند. */
export const additionalReceptivePractice: readonly ReceptiveSample[] = [
  {
    level: "A1",
    passage:
      "Lina arbeitet am Montag in einem Café. Am Dienstag hat sie frei und besucht ihre Schwester. Am Mittwoch beginnt sie um neun Uhr.",
    ...check(
      "Wann hat Lina frei?",
      "لینا چه روزی تعطیل است؟",
      "On which day is Lina free?",
      ["Am Dienstag.", "Am Montag.", "Am Mittwoch."],
      0,
      [
        "لینا سه‌شنبه تعطیل است.",
        "Lina is free on Tuesday.",
        "Lina hat am Dienstag frei.",
      ],
    ),
    additionalChecks: [
      check(
        "Wann beginnt Lina am Mittwoch?",
        "لینا چهارشنبه چه ساعتی شروع می‌کند؟",
        "When does Lina start on Wednesday?",
        ["Um neun Uhr.", "Um zehn Uhr.", "Um acht Uhr."],
        0,
        [
          "او چهارشنبه ساعت نه شروع می‌کند.",
          "She starts at nine on Wednesday.",
          "Sie beginnt am Mittwoch um neun Uhr.",
        ],
      ),
    ],
    listeningPassage:
      "Amir geht am Freitag einkaufen. Er kauft Brot und Äpfel. Der Laden öffnet um acht Uhr, aber Amir kommt nach seinem Kurs um zehn Uhr.",
    listeningChecks: [
      check(
        "Was kauft Amir?",
        "امیر چه چیزی می‌خرد؟",
        "What does Amir buy?",
        ["Brot und Äpfel.", "Brot und Milch.", "Nur Äpfel."],
        0,
        [
          "امیر نان و سیب می‌خرد.",
          "Amir buys bread and apples.",
          "Amir kauft Brot und Äpfel.",
        ],
      ),
      check(
        "Wann kommt Amir zum Laden?",
        "امیر چه ساعتی به فروشگاه می‌رسد؟",
        "When does Amir arrive at the shop?",
        ["Um zehn Uhr.", "Um acht Uhr.", "Am Montag."],
        0,
        [
          "ساعت ده به فروشگاه می‌رسد؛ فروشگاه ساعت هشت باز می‌شود.",
          "He arrives at ten; the shop opens at eight.",
          "Er kommt um zehn; der Laden öffnet um acht Uhr.",
        ],
      ),
    ],
  },
  {
    level: "A2",
    passage:
      "In Nedas Wohnung funktioniert die Heizung nicht. Sie schreibt am Montag an die Hausverwaltung. Ein Techniker kommt am Mittwoch zwischen neun und elf Uhr. Neda arbeitet vormittags zu Hause, damit sie ihm öffnen kann.",
    ...check(
      "Wann kommt der Techniker?",
      "تعمیرکار چه زمانی می‌آید؟",
      "When is the technician coming?",
      [
        "Am Mittwoch zwischen neun und elf.",
        "Am Montag um neun.",
        "Am Freitag am Abend.",
      ],
      0,
      [
        "قرار تعمیرکار چهارشنبه بین نه تا یازده است.",
        "The technician is due Wednesday between nine and eleven.",
        "Der Techniker kommt am Mittwoch zwischen neun und elf Uhr.",
      ],
    ),
    additionalChecks: [
      check(
        "Warum arbeitet Neda vormittags zu Hause?",
        "چرا ندا صبح در خانه کار می‌کند؟",
        "Why does Neda work from home that morning?",
        [
          "Sie möchte dem Techniker öffnen.",
          "Sie ist krank.",
          "Das Büro ist dauerhaft geschlossen.",
        ],
        0,
        [
          "ندا در خانه می‌ماند تا در را برای تعمیرکار باز کند.",
          "She stays home to let the technician in.",
          "Sie bleibt zu Hause, um dem Techniker zu öffnen.",
        ],
      ),
    ],
    listeningPassage:
      "Marco möchte am Samstag ins Museum. Die Karten für den Vormittag sind online ausverkauft. Er bucht Karten für fünfzehn Uhr und trifft seine Freundin um halb drei vor dem Eingang.",
    listeningChecks: [
      check(
        "Für wann bucht Marco Karten?",
        "مارکو برای چه ساعتی بلیت می‌گیرد؟",
        "For what time does Marco book tickets?",
        ["Für fünfzehn Uhr.", "Für neun Uhr.", "Für den Vormittag."],
        0,
        [
          "بلیت‌ها برای ساعت پانزده‌اند؛ نوبت صبح فروخته شده است.",
          "The tickets are for 15:00; morning tickets are sold out.",
          "Die Karten sind für fünfzehn Uhr; der Vormittag ist ausverkauft.",
        ],
      ),
      check(
        "Wann trifft er seine Freundin?",
        "او چه ساعتی دوستش را می‌بیند؟",
        "When does he meet his friend?",
        ["Um halb drei.", "Um drei Uhr.", "Am Sonntag."],
        0,
        [
          "قرار دیدار ساعت دو و نیم جلوی ورودی است.",
          "They meet at half past two at the entrance.",
          "Sie treffen sich um halb drei vor dem Eingang.",
        ],
      ),
    ],
  },
  {
    level: "B1",
    passage:
      "Die Stadtbibliothek möchte mehr Menschen erreichen, die tagsüber arbeiten. Deshalb öffnet sie ab Mai an zwei Abenden länger. Zunächst läuft der Versuch drei Monate. Danach will das Team nicht nur die Besucherzahlen, sondern auch Rückmeldungen zu den Zeiten auswerten. Erst nach dieser Auswertung entscheidet die Bibliothek, ob sie die Abendöffnung dauerhaft beibehält.",
    ...check(
      "Warum erprobt die Bibliothek längere Abendzeiten?",
      "چرا کتابخانه ساعت‌های عصر را آزمایش می‌کند؟",
      "Why is the library trying longer evening hours?",
      [
        "Sie möchte Menschen erreichen, die tagsüber arbeiten.",
        "Sie möchte alle Vormittage abschaffen.",
        "Die Besucherzahlen sind bereits dauerhaft gesunken.",
      ],
      0,
      [
        "هدف، دسترسی بهتر برای کسانی است که روزها کار می‌کنند.",
        "The goal is to reach people who work during the day.",
        "Die Bibliothek möchte Menschen erreichen, die tagsüber arbeiten.",
      ],
    ),
    additionalChecks: [
      check(
        "Wann fällt die Entscheidung über eine dauerhafte Abendöffnung?",
        "تصمیم دربارهٔ ادامهٔ دائمی ساعت عصر چه زمانی گرفته می‌شود؟",
        "When will a permanent evening schedule be decided?",
        [
          "Nach der Auswertung des dreimonatigen Versuchs.",
          "Vor dem Beginn des Versuchs.",
          "Sie ist bereits endgültig beschlossen.",
        ],
        0,
        [
          "تصمیم پس از بررسی بازدیدها و بازخوردهای دورهٔ سه‌ماهه گرفته می‌شود.",
          "The decision follows the evaluation of the three-month trial.",
          "Die Entscheidung fällt nach der Auswertung des dreimonatigen Versuchs.",
        ],
      ),
    ],
    listeningPassage:
      "Ein Projektleiter berichtet über einen Onlinekurs. Viele Teilnehmende schätzen, dass sie ihre Zeit frei einteilen können. Einige brechen jedoch ab, weil sie am Arbeitsplatz keinen ruhigen Raum und keine verlässliche Verbindung haben. Das Team will deshalb für zwei Wochen einen gemeinsamen Lernraum anbieten und anschließend die Rückmeldungen prüfen. Ob das Angebot hilft, steht noch nicht fest.",
    listeningChecks: [
      check(
        "Warum brechen einige Teilnehmende den Kurs ab?",
        "چرا بعضی شرکت‌کنندگان دوره را رها می‌کنند؟",
        "Why do some participants leave the course?",
        [
          "Ihnen fehlen ein ruhiger Raum und eine verlässliche Verbindung.",
          "Sie müssen immer zur selben Zeit lernen.",
          "Der Kurs ist bereits beendet.",
        ],
        0,
        [
          "به گفتهٔ گوینده، مشکل اتاق آرام و اتصال قابل اتکا در محل کار است.",
          "They lack a quiet space and reliable connection at work.",
          "Am Arbeitsplatz fehlen ihnen ein ruhiger Raum und eine verlässliche Verbindung.",
        ],
      ),
      check(
        "Was plant das Team als nächsten Schritt?",
        "گروه چه گامی را برای بعد برنامه‌ریزی کرده است؟",
        "What does the team plan to do next?",
        [
          "Zwei Wochen einen Lernraum anbieten und Rückmeldungen prüfen.",
          "Den Erfolg des Lernraums als bewiesen melden.",
          "Den Kurs für alle sofort abschaffen.",
        ],
        0,
        [
          "فضای مشترک دو هفته آزمایش می‌شود و اثر آن هنوز قطعی نیست.",
          "A shared space will be tried for two weeks; its effect is not yet known.",
          "Ein Lernraum wird zwei Wochen erprobt; seine Wirkung ist noch offen.",
        ],
      ),
    ],
  },
];
