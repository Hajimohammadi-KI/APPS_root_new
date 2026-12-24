import type { ReceptiveSample } from "./receptive-samples";
import type { CefrStufe } from "./cefr-curriculum";

function sample(
  level: CefrStufe,
  passage: string,
  question: string,
  questionFa: string,
  questionEn: string,
  options: readonly [string, string, string],
  correct: number,
  explanationFa: string,
  explanationEn: string,
  explanationDe: string,
): ReceptiveSample {
  return {
    level,
    passage,
    question,
    questionFa,
    questionEn,
    options: options.map((label, i) => ({ id: String(i), label })),
    correctId: String(correct),
    hintFa: "اطلاعات هر بخش را مقایسه کن؛ نتیجه‌ای فراتر از متن نگیر.",
    hintEn:
      "Compare the information in each part; avoid a conclusion beyond the text.",
    hintDe:
      "Vergleiche die Angaben der Abschnitte; folgere nicht mehr, als der Text belegt.",
    explanationFa,
    explanationEn,
    explanationDe,
  };
}
/** Two additional situations per level; C2 has four extended source-integration tasks. */
export const extendedReceptiveSamples: readonly ReceptiveSample[] = [
  sample(
    "A1",
    "Sara arbeitet am Vormittag in einer Bäckerei. Am Nachmittag lernt sie Deutsch. Heute ist die Bäckerei geschlossen. Sara lernt trotzdem am Nachmittag und besucht danach ihre Schwester.",
    "Was macht Sara heute am Nachmittag?",
    "سارا امروز بعدازظهر چه می‌کند؟",
    "What does Sara do this afternoon?",
    [
      "Sie arbeitet in der Bäckerei.",
      "Sie lernt Deutsch.",
      "Sie besucht vor dem Lernen ihre Schwester.",
    ],
    1,
    "بسته‌بودن نانوایی برنامهٔ یادگیری بعدازظهر را عوض نکرده است.",
    "The bakery closure does not change her afternoon study plan.",
    "Die geschlossene Bäckerei ändert ihren Lernplan am Nachmittag nicht.",
  ),
  sample(
    "A1",
    "Amir kauft Brot und Milch. Äpfel hat er schon zu Hause. Im Laden gibt es heute keine Milch. Deshalb kauft er nur Brot und geht danach zu einem anderen Laden.",
    "Was kauft Amir im ersten Laden?",
    "امیر در فروشگاه اول چه می‌خرد؟",
    "What does Amir buy in the first shop?",
    ["Nur Brot.", "Brot und Milch.", "Äpfel und Brot."],
    0,
    "او قصد خرید شیر دارد، اما در فروشگاه اول شیر موجود نیست.",
    "He intends to buy milk, but it is unavailable in the first shop.",
    "Er möchte Milch kaufen, findet sie aber im ersten Laden nicht.",
  ),
  sample(
    "A2",
    "Der Sprachkurs beginnt normalerweise um acht Uhr. Wegen einer Besprechung fängt er morgen erst um neun an. Der Raum bleibt derselbe. Lea liest nur die erste Nachricht mit der alten Uhrzeit; Amir zeigt ihr danach die neue Mitteilung.",
    "Welche Angabe wurde für morgen geändert?",
    "کدام اطلاعات برای فردا تغییر کرده است؟",
    "Which detail changes for tomorrow?",
    ["Der Raum.", "Der Beginn des Kurses.", "Die Lehrkraft."],
    1,
    "زمان شروع از هشت به نه تغییر کرده، اما اتاق ثابت مانده است.",
    "The start changes from eight to nine; the room is unchanged.",
    "Der Beginn verschiebt sich von acht auf neun; der Raum bleibt gleich.",
  ),
  sample(
    "A2",
    "Nina möchte am Samstag wandern. Der Wetterbericht meldet starken Regen. Ihre Freundin schlägt einen Museumsbesuch vor. Nina kauft dafür Karten für Sonntag, weil das Museum samstags geschlossen ist. Am Samstag bleiben beide zu Hause.",
    "Wann gehen die beiden ins Museum?",
    "این دو چه روزی به موزه می‌روند؟",
    "When do they visit the museum?",
    [
      "Am Samstag trotz des Regens.",
      "Am Freitag vor der Wanderung.",
      "Am Sonntag nach dem ursprünglichen Wandertag.",
    ],
    2,
    "پیشنهاد موزه جای برنامهٔ پیاده‌روی را گرفته، اما بازدید یکشنبه انجام می‌شود.",
    "The museum replaces the walk, but the visit is on Sunday.",
    "Der Museumsbesuch ersetzt die Wanderung, findet aber erst am Sonntag statt.",
  ),
  sample(
    "B1",
    "Eine Nachbarschaftsgruppe plant ein gemeinsames Essen. Zunächst sollen alle selbst kochen. Mehrere Bewohner haben jedoch keine geeignete Küche. Die Gruppe beschließt deshalb, einen Raum mit Küche zu mieten und die Kosten zu teilen. Ob der Raum am gewünschten Tag frei ist, muss noch geprüft werden.",
    "Was ist bereits beschlossen, und was bleibt offen?",
    "چه چیزی تصمیم‌گیری شده و چه چیزی هنوز معلوم نیست؟",
    "What is decided, and what remains open?",
    [
      "Die Gruppe teilt die Mietkosten; die Verfügbarkeit des Raums ist noch offen.",
      "Der Raum ist gebucht; die Kostenteilung wurde abgelehnt.",
      "Alle kochen zu Hause; eine gemeinsame Küche ist unnötig.",
    ],
    0,
    "تقسیم هزینه تصمیم گروه است؛ آزادبودن اتاق هنوز بررسی نشده است.",
    "Sharing costs is decided, but room availability has not been checked.",
    "Die Kostenteilung ist beschlossen, die Verfügbarkeit des Raums noch nicht geprüft.",
  ),
  sample(
    "B1",
    "Ein Betrieb testet für vier Wochen einen späteren Arbeitsbeginn. Viele Beschäftigte kommen dadurch pünktlicher. Gleichzeitig fährt seit Testbeginn ein zusätzlicher Bus. Die Leitung möchte den Versuch verlängern und vor einer dauerhaften Änderung auch die Erfahrungen der Frühschicht berücksichtigen.",
    "Warum lässt sich die bessere Pünktlichkeit nicht eindeutig dem späteren Beginn zuschreiben?",
    "چرا بهترشدن وقت‌شناسی را نمی‌توان قطعاً به شروع دیرتر نسبت داد؟",
    "Why can improved punctuality not be attributed only to the later start?",
    [
      "Die Frühschicht wurde bereits abgeschafft.",
      "Gleichzeitig wurde eine zusätzliche Busverbindung eingeführt.",
      "Der Versuch dauerte gar nicht an.",
    ],
    1,
    "اتوبوس اضافی هم‌زمان شروع شده و می‌تواند در تغییر نقش داشته باشد.",
    "An additional bus started at the same time and may also contribute.",
    "Eine zusätzliche Busverbindung begann gleichzeitig und kann ebenfalls beitragen.",
  ),
  sample(
    "B2",
    "Eine Stadt erprobt kostenlose Abendkurse. Die Anmeldungen steigen deutlich, doch besonders Menschen mit flexiblen Arbeitszeiten nehmen teil. Eine Befragung zeigt, dass Schichtarbeit und fehlende Kinderbetreuung andere Interessierte weiterhin ausschließen. Der Bericht empfiehlt daher, den Erfolg nicht allein an der Zahl der Anmeldungen zu messen.",
    "Welche Ergänzung passt zur Empfehlung des Berichts?",
    "کدام اقدام با توصیهٔ گزارش هماهنگ است؟",
    "Which addition fits the report's recommendation?",
    [
      "Alle Zugangshürden gelten durch Kostenfreiheit als beseitigt.",
      "Nur die Zahl der Anmeldungen wird veröffentlicht.",
      "Teilnahmehindernisse und erreichte Personengruppen werden zusätzlich untersucht.",
    ],
    2,
    "ثبت‌نام بیشتر نشان نمی‌دهد که همهٔ گروه‌ها دسترسی برابر پیدا کرده‌اند.",
    "More registrations do not establish equal access for all groups.",
    "Mehr Anmeldungen belegen keinen gleichberechtigten Zugang aller Gruppen.",
  ),
  sample(
    "B2",
    "Ein Verlag kündigt ein digitales Archiv an. Die erste Mitteilung nennt freien Zugang für Forschungszwecke. Die spätere Nutzungsordnung verlangt jedoch eine Registrierung und schließt bestimmte Bildbestände aus. Eine Rezension lobt das Projekt, warnt aber davor, freien Zugang mit uneingeschränkter Nutzung gleichzusetzen.",
    "Welche Aussage berücksichtigt beide Mitteilungen?",
    "کدام گزاره هر دو اطلاعیه را در نظر می‌گیرد؟",
    "Which statement accounts for both notices?",
    [
      "Forschungszugang ist vorgesehen, aber Registrierung und Ausnahmen bleiben relevant.",
      "Sämtliche Bilder dürfen ohne Anmeldung beliebig genutzt werden.",
      "Das Lob der Rezension hebt die Nutzungsordnung auf.",
    ],
    0,
    "متن اول هدف دسترسی را بیان می‌کند؛ مقررات بعدی شرط‌ها و استثناها را روشن می‌کنند.",
    "The first notice states the access aim; later rules specify conditions and exceptions.",
    "Die erste Mitteilung nennt das Zugangsziel; die spätere Ordnung konkretisiert Bedingungen und Ausnahmen.",
  ),
  sample(
    "C1",
    "Ein Forschungsbericht beschreibt einen Zusammenhang zwischen Fortbildungsbesuch und beruflichem Aufstieg. Die Teilnahme war freiwillig; Angaben zur vorherigen Motivation fehlen. In der Pressemitteilung wird daraus eine sichere Wirkung der Fortbildung. Die Gutachterin akzeptiert den beobachteten Zusammenhang, beanstandet aber den Wechsel von einer Beschreibung zu einer kausalen Erklärung.",
    "Was kritisiert die Gutachterin genau?",
    "کارشناس دقیقاً چه چیزی را نقد می‌کند؟",
    "What exactly does the reviewer criticise?",
    [
      "Dass überhaupt ein Zusammenhang beobachtet wurde.",
      "Dass aus dem Zusammenhang ohne ausreichende Grundlage eine Ursache gemacht wird.",
      "Dass die Pressemitteilung die Teilnahme als freiwillig bezeichnet.",
    ],
    1,
    "او مشاهده را رد نمی‌کند؛ ادعای علت‌ومعلولی را فراتر از طراحی مطالعه می‌داند.",
    "She retains the observation but rejects a causal claim beyond the study design.",
    "Sie verwirft nicht die Beobachtung, sondern die durch das Design nicht gedeckte Kausalaussage.",
  ),
  sample(
    "C1",
    "Ein Ausschuss empfiehlt, ein Pilotprojekt fortzusetzen, jedoch zunächst ohne zusätzliche Standorte. Die bisherige Auswertung sei ermutigend, aber noch nicht unabhängig überprüft. Im Protokoll steht ausdrücklich, dass die Fortsetzung keine Zustimmung zu einer flächendeckenden Einführung bedeutet. Eine Überschrift meldet dennoch eine uneingeschränkte Unterstützung des gesamten Programms.",
    "Welche Zusammenfassung wahrt den Umfang des Beschlusses?",
    "کدام خلاصه دامنهٔ واقعی تصمیم را حفظ می‌کند؟",
    "Which summary preserves the scope of the decision?",
    [
      "Die Fortsetzung des begrenzten Piloten ist unterstützt, die breite Einführung noch nicht.",
      "Alle Standorte sind bereits genehmigt.",
      "Der Ausschuss hält die ermutigenden Ergebnisse für widerlegt.",
    ],
    0,
    "ادامهٔ محدود با گسترش سراسری فرق دارد؛ تأیید مستقل هم هنوز انجام نشده است.",
    "Limited continuation differs from broad rollout; independent review is still pending.",
    "Eine begrenzte Fortsetzung ist keine flächendeckende Einführung; die unabhängige Prüfung steht noch aus.",
  ),
];

export const extendedC2Samples: readonly ReceptiveSample[] = [
  sample(
    "C2",
    `Gutachten: Der Entwurf für ein neues Beratungsangebot sei auf dem Papier überzeugend. Zuständigkeiten und Beschwerdewege würden klar beschrieben. Ob die vorgesehenen Fristen im Alltag eingehalten werden können, lasse sich aus dem Konzept jedoch nicht ableiten. Besonders für Standorte mit wenig Personal fehlen Erfahrungswerte.

Interne Notiz: Ein einzelner Standort hat einen Teil des Verfahrens zwei Wochen lang erprobt. Die Beschäftigten berichten von kürzeren Rückfragen, haben aber weder Bearbeitungszeiten systematisch erfasst noch Beschwerden ausgewertet. Die Notiz bezeichnet den Versuch ausdrücklich als Vorbereitung einer späteren Prüfung.

Öffentliche Zusammenfassung: Das Angebot habe seine Wirksamkeit bereits unter realen Bedingungen bewiesen. Diese Formulierung geht über beide Quellen hinaus. Eine schlüssige Planung und positive erste Eindrücke können einen weiteren Versuch rechtfertigen, ersetzen aber keine Prüfung der praktischen Bewährung. Auch die Übertragbarkeit auf andere Standorte bleibt damit offen.`,
    "Welche Bewertung ist durch beide fachlichen Quellen gedeckt?",
    "کدام ارزیابی با هر دو منبع تخصصی پشتیبانی می‌شود؟",
    "Which evaluation is supported by both professional sources?",
    [
      "Die praktische Wirksamkeit ist an allen Standorten nachgewiesen.",
      "Der Entwurf ist plausibel; praktische Wirksamkeit und Übertragbarkeit bleiben offen.",
      "Das Gutachten widerlegt jede sinnvolle weitere Erprobung.",
    ],
    1,
    "طرح معقول و تجربهٔ نخست مثبت است، اما سنجش منظم و تعمیم به محل‌های دیگر هنوز وجود ندارد.",
    "The plan is plausible and early impressions are positive, but systematic effectiveness and transfer remain untested.",
    "Das Konzept ist plausibel und erste Eindrücke sind positiv; Wirksamkeit und Übertragbarkeit sind noch nicht systematisch belegt.",
  ),
  sample(
    "C2",
    `Zeugenaussage: Am Montag vor der Mittagspause habe die Vorsitzende eine Verschiebung erwähnt. Da gleichzeitig die Technik ausfiel, vermutet der Zeuge einen Zusammenhang. Er hat weder den Antragsteller gehört noch beobachtet, wann ein förmlicher Beschluss eingetragen wurde.

E-Mail vom Montagnachmittag: Wegen fehlender Unterlagen sei darum gebeten worden, die Entscheidung am Donnerstag zu treffen. Wer diese Bitte geäußert hat, wird nicht genannt. Die Nachricht berichtet eine Begründung, prüft aber nicht unabhängig, ob daneben technische Schwierigkeiten eine Rolle spielten.

Protokolleintrag vom Dienstag: Als neuer Entscheidungstermin wird Donnerstag bestätigt. Der Eintrag nennt weder den ursprünglichen Antragsteller noch die Ursache der Verschiebung. Gemeinsam belegen die Quellen einen geänderten Zeitplan. Sie erlauben jedoch nicht, die Vermutung des Zeugen als bewiesene einzige Ursache oder die Erwähnung vor der Pause als exakten Zeitpunkt eines förmlichen Beschlusses auszugeben.`,
    "Welche Schlussfolgerung wahrt die Grenzen der Quellen?",
    "کدام نتیجه محدودیت منابع را حفظ می‌کند؟",
    "Which conclusion preserves the limits of the sources?",
    [
      "Der technische Ausfall ist als einzige Ursache unabhängig bewiesen.",
      "Die Verschiebung ist bestätigt; Ursache, Antragsteller und Beschlusszeit bleiben ungeklärt.",
      "Der Protokolleintrag widerlegt die neue Terminangabe der E-Mail.",
    ],
    1,
    "تاریخ تازه تأیید شده، اما گزارش یک دلیل با اثبات علت یگانه و زمان تصمیم رسمی برابر نیست.",
    "The new date is confirmed; a reported reason does not establish a sole cause or the formal decision time.",
    "Der neue Termin ist bestätigt; eine berichtete Begründung belegt weder die einzige Ursache noch den förmlichen Beschlusszeitpunkt.",
  ),
  sample(
    "C2",
    `Vorschlag: Eine Stadt möchte individuelle Fahrtdaten auswerten, um schwach versorgte Buslinien zu erkennen. Tagesmittelwerte verdeckten die Bedürfnisse von Menschen mit ungewöhnlichen Arbeitszeiten. Die Daten sollen ein Jahr aufbewahrt werden, damit auch saisonale Unterschiede sichtbar werden.

Stellungnahme der Bewohner: Das Ziel wird unterstützt, die Notwendigkeit identifizierbarer Wege jedoch bestritten. Einzelne Bewegungsmuster könnten gefährdete Personen erkennbar machen. Eine Zustimmung sei zudem schwer als freiwillig zu betrachten, wenn die Nutzung des öffentlichen Verkehrs ohne Datenauswertung praktisch nicht möglich wäre.

Überarbeitete Empfehlung: Zunächst sollen weniger identifizierbare Daten und kürzere Aufbewahrungszeiten erprobt werden. Dabei ist offenzulegen, welche Planungsfragen unbeantwortet bleiben. Diese Position lehnt weder bessere Verkehrsangebote grundsätzlich ab noch behauptet sie, der Datenschutz verursache keinerlei Zielkonflikt. Sie trennt vielmehr den anerkannten Nutzen von der Frage, ob jedes vorgeschlagene Mittel verhältnismäßig ist.`,
    "Worin liegt der zentrale Konflikt?",
    "تعارض اصلی در چیست؟",
    "What is the central disagreement?",
    [
      "Ob bessere Busangebote überhaupt erwünscht sind.",
      "Ob ein anerkanntes Ziel die vorgeschlagene Form der Datennutzung rechtfertigt.",
      "Ob saisonale Unterschiede grundsätzlich existieren können.",
    ],
    1,
    "ساکنان هدف را پذیرفته‌اند، اما ضرورت و تناسب شیوهٔ جمع‌آوری داده را زیر سؤال می‌برند.",
    "Residents accept the aim but question the necessity and proportionality of the method.",
    "Die Bewohner teilen das Ziel, bezweifeln aber Notwendigkeit und Verhältnismäßigkeit des Mittels.",
  ),
  sample(
    "C2",
    `Mitteilung: Um überflüssige Formulare abzuschaffen, muss jede Abteilung auf zwölf Seiten darlegen, welche Formulare sie für überflüssig hält. Wer den neuen Vordruck kürzen möchte, beantragt dies auf einem weiteren Vordruck. Die Verwaltung bezeichnet das Verfahren als entscheidenden Schritt zur Vereinfachung.

Kolumne: Endlich habe das Haus verstanden, dass weniger Papier nur durch mehr Papier erreicht werden könne. Ein neuer Ausschuss werde die Arbeit des bisherigen Ausschusses prüfen, der anschließend die Ergebnisse des neuen kontrolliere. So werde Doppelarbeit besonders gründlich vermieden.

Redaktioneller Kontext: Die übertriebene Zustimmung kritisiert den Widerspruch zwischen Ziel und Verfahren. Sie ist weder eine wörtliche Würdigung nachgewiesener Effizienz noch die Behauptung, jede Dokumentation sei nutzlos. Ohne den Bezug auf das Versprechen der Vereinfachung könnte ein isoliertes Lob missverstanden werden. Die Pointe hängt deshalb am Verhältnis zwischen zustimmendem Ton und den beschriebenen zusätzlichen Kontrollschritten.`,
    "Welche Lesart erklärt die Ironie, ohne der Kolumne eine weitergehende Behauptung zuzuschreiben?",
    "کدام برداشت طنز را بدون نسبت‌دادن ادعای اضافه توضیح می‌دهد؟",
    "Which reading explains the irony without attributing a stronger claim?",
    [
      "Jede administrative Dokumentation wird grundsätzlich für nutzlos erklärt.",
      "Die neue Kontrolle beweist bereits eine höhere Effizienz.",
      "Das Lob macht den Widerspruch zwischen Vereinfachungsziel und zusätzlicher Bürokratie sichtbar.",
    ],
    2,
    "تضاد میان لحن ستایش‌آمیز و بوروکراسی بیشتر، نقد این طرح خاص را می‌سازد.",
    "The approving tone contrasts with added bureaucracy to criticise this specific proposal.",
    "Der zustimmende Ton steht im Gegensatz zur zusätzlichen Bürokratie und kritisiert diesen konkreten Vorschlag.",
  ),
];
