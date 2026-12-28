import { expect, test } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";

// Authored pairs have the same Persian intent and two grammatical drafts.
// A changed claim warrants a question or warning, never an edited answer.
const meanings = [
  // In each pair both drafts are grammatical. Compare inclusion of a
  // boundary, the strength of the requirement or the scope of negation.
  [
    "B2",
    "bound",
    "حداقل پنج روز پیش از سفر اتاق را رزرو کن.",
    "Book the room more than five days before the trip.",
    "Book the room at least five days before the trip.",
    "Buche das Zimmer mehr als fünf Tage vor der Reise.",
    "Buche das Zimmer mindestens fünf Tage vor der Reise.",
  ],
  [
    "B2",
    "bound",
    "حداکثر ۱۲ نفر می‌توانند در این دوره شرکت کنند.",
    "Fewer than 12 people can attend this course.",
    "At most 12 people can attend this course.",
    "Weniger als 12 Personen können an diesem Kurs teilnehmen.",
    "Höchstens 12 Personen können an diesem Kurs teilnehmen.",
  ],
  [
    "B2",
    "bound",
    "بیش از ۳۰ دانشجو برای این دوره ثبت‌نام کردند.",
    "At least 30 students enrolled in the course.",
    "More than 30 students enrolled in the course.",
    "Mindestens 30 Studierende haben sich für den Kurs angemeldet.",
    "Mehr als 30 Studierende haben sich für den Kurs angemeldet.",
  ],
  [
    "B2",
    "quantifier",
    "همهٔ همکارانم در جلسه شرکت نکردند؛ بعضی از آن‌ها آمدند.",
    "None of my colleagues attended the meeting. Some of them came.",
    "Not all my colleagues attended the meeting. Some of them came.",
    "Keiner meiner Kollegen nahm an der Sitzung teil. Einige kamen.",
    "Nicht alle meine Kollegen nahmen an der Sitzung teil. Einige kamen.",
  ],
  [
    "B2",
    "obligation",
    "لازم نیست برای ورود کارت شناسایی نشان بدهی.",
    "You must show identification to enter.",
    "You do not need to show identification to enter.",
    "Du musst beim Eintritt einen Ausweis zeigen.",
    "Du musst beim Eintritt keinen Ausweis zeigen.",
  ],
  [
    "B2",
    "obligation",
    "برای شرکت در دوره باید فرم را تکمیل کنید.",
    "You do not have to complete the form to take the course.",
    "You must complete the form to take the course.",
    "Sie müssen das Formular für die Teilnahme am Kurs nicht ausfüllen.",
    "Sie müssen das Formular für die Teilnahme am Kurs ausfüllen.",
  ],
  [
    "B2",
    "date",
    "کلاس عصر چهارشنبه برگزار می‌شود.",
    "The class takes place on Thursday afternoon.",
    "The class takes place on Wednesday afternoon.",
    "Der Kurs findet am Donnerstagnachmittag statt.",
    "Der Kurs findet am Mittwochnachmittag statt.",
  ],
  [
    "B2",
    "quantity",
    "من ۳۵ یورو برای تعمیر دوچرخه پرداختم.",
    "I paid 53 euros to have my bike repaired.",
    "I paid 35 euros to have my bike repaired.",
    "Ich habe für die Reparatur meines Fahrrads 53 Euro bezahlt.",
    "Ich habe für die Reparatur meines Fahrrads 35 Euro bezahlt.",
  ],
  [
    "C1",
    "bound",
    "کمتر از ۲۰ درصد از شرکت‌کنندگان با پیشنهاد مخالف بودند.",
    "At most 20 percent of the participants opposed the proposal.",
    "Less than 20 percent of the participants opposed the proposal.",
    "Höchstens 20 Prozent der Teilnehmer waren gegen den Vorschlag.",
    "Weniger als 20 Prozent der Teilnehmer waren gegen den Vorschlag.",
  ],
  [
    "C1",
    "bound",
    "دست‌کم ۱۵ درخواست تا پایان ماه بررسی خواهد شد.",
    "More than 15 applications will be reviewed by the end of the month.",
    "No fewer than 15 applications will be reviewed by the end of the month.",
    "Mehr als 15 Anträge werden bis Ende des Monats geprüft.",
    "Mindestens 15 Anträge werden bis Ende des Monats geprüft.",
  ],
  [
    "C1",
    "bound",
    "در هر گروه بیش از ۸ نفر مجاز نیستند.",
    "Each group must have at least 8 people.",
    "Each group may have no more than 8 people.",
    "Jede Gruppe muss mindestens 8 Personen haben.",
    "Jede Gruppe darf höchstens 8 Personen haben.",
  ],
  [
    "C1",
    "quantifier",
    "هیچ‌یک از داوران با تغییر مقررات موافق نبودند.",
    "Not all of the reviewers agreed to the rule change.",
    "None of the reviewers agreed to the rule change.",
    "Nicht alle Gutachter waren mit der Regeländerung einverstanden.",
    "Keiner der Gutachter war mit der Regeländerung einverstanden.",
  ],
  [
    "C1",
    "obligation",
    "اگر قبلاً ثبت‌نام کرده‌اید، لازم نیست دوباره درخواست بدهید.",
    "If you have already registered, you are required to apply again.",
    "If you have already registered, you need not apply again.",
    "Wenn Sie sich bereits angemeldet haben, müssen Sie sich erneut bewerben.",
    "Wenn Sie sich bereits angemeldet haben, brauchen Sie sich nicht erneut zu bewerben.",
  ],
  [
    "C1",
    "obligation",
    "کارفرما موظف است هرگونه تغییر را کتبی اعلام کند.",
    "The employer is not required to give written notice of any change.",
    "The employer is required to give written notice of any change.",
    "Der Arbeitgeber ist nicht verpflichtet, jede Änderung schriftlich mitzuteilen.",
    "Der Arbeitgeber ist verpflichtet, jede Änderung schriftlich mitzuteilen.",
  ],
  [
    "C1",
    "certainty",
    "نتایج احتمالاً تا پایان هفته منتشر می‌شوند.",
    "The results will certainly be published by the end of the week.",
    "The results will probably be published by the end of the week.",
    "Die Ergebnisse werden bis Ende der Woche mit Sicherheit veröffentlicht.",
    "Die Ergebnisse werden voraussichtlich bis Ende der Woche veröffentlicht.",
  ],
  [
    "C1",
    "quantity",
    "با وجود افزایش هزینه‌ها، فروش ۱۴ درصد بیشتر شد.",
    "Despite higher costs, sales rose by 41 percent.",
    "Despite higher costs, sales rose by 14 percent.",
    "Trotz höherer Kosten stieg der Umsatz um 41 Prozent.",
    "Trotz höherer Kosten stieg der Umsatz um 14 Prozent.",
  ],
  [
    "C2",
    "bound",
    "برای معتبر بودن نتیجه، بیش از ۵۰ درصد آرا لازم است.",
    "For the result to be valid, at least 50 percent of the votes are required.",
    "For the result to be valid, more than 50 percent of the votes are required.",
    "Damit das Ergebnis gültig ist, sind mindestens 50 Prozent der Stimmen erforderlich.",
    "Damit das Ergebnis gültig ist, sind mehr als 50 Prozent der Stimmen erforderlich.",
  ],
  [
    "C2",
    "bound",
    "طبق قرارداد، مبلغ بازپرداخت نباید از ۵۰۰ یورو بیشتر باشد.",
    "Under the contract, the refund must be at least 500 euros.",
    "Under the contract, the refund must not exceed 500 euros.",
    "Laut Vertrag muss die Erstattung mindestens 500 Euro betragen.",
    "Laut Vertrag darf die Erstattung 500 Euro nicht überschreiten.",
  ],
  [
    "C2",
    "bound",
    "تنها در صورتی طرح تأیید می‌شود که حداقل ۷۵ درصد اعضا موافق باشند.",
    "The proposal is approved only if more than 75 percent of members agree.",
    "The proposal is approved only if at least 75 percent of members agree.",
    "Der Vorschlag wird nur angenommen, wenn mehr als 75 Prozent der Mitglieder zustimmen.",
    "Der Vorschlag wird nur angenommen, wenn mindestens 75 Prozent der Mitglieder zustimmen.",
  ],
  [
    "C2",
    "quantifier",
    "هرچند شواهد کافی بود، هیچ‌یک از اعضای کمیته حاضر به امضا نشدند.",
    "Although the evidence was sufficient, not all the committee members were willing to sign.",
    "Although the evidence was sufficient, none of the committee members were willing to sign.",
    "Obwohl die Beweise ausreichten, waren nicht alle Ausschussmitglieder zur Unterschrift bereit.",
    "Obwohl die Beweise ausreichten, war kein einziges Ausschussmitglied zur Unterschrift bereit.",
  ],
  [
    "C2",
    "obligation",
    "ارسال اصل سند تا قبل از تأیید نهایی الزامی نیست.",
    "The original document must be submitted before final approval.",
    "The original document need not be submitted before final approval.",
    "Das Original muss vor der endgültigen Genehmigung eingereicht werden.",
    "Das Original muss vor der endgültigen Genehmigung nicht eingereicht werden.",
  ],
  [
    "C2",
    "obligation",
    "تا زمانی که اعتراض در حال بررسی است، انتشار نتیجه ممنوع است.",
    "The result must be published while the appeal is under review.",
    "The result may not be published while the appeal is under review.",
    "Solange der Einspruch geprüft wird, muss das Ergebnis veröffentlicht werden.",
    "Solange der Einspruch geprüft wird, darf das Ergebnis nicht veröffentlicht werden.",
  ],
  [
    "C2",
    "certainty",
    "این‌که میان دو عامل رابطه‌ای دیده می‌شود لزوماً به معنای رابطهٔ علّی نیست.",
    "An observed association between two factors necessarily implies causation.",
    "An observed association between two factors does not necessarily imply causation.",
    "Ein beobachteter Zusammenhang zwischen zwei Faktoren deutet zwangsläufig auf Kausalität hin.",
    "Ein beobachteter Zusammenhang zwischen zwei Faktoren deutet nicht zwangsläufig auf Kausalität hin.",
  ],
  [
    "C2",
    "quantity",
    "پس از حذف داده‌های تکراری، فقط ۲۴۶ مورد برای تحلیل باقی ماند.",
    "After duplicate entries were removed, only 264 cases remained for analysis.",
    "After duplicate entries were removed, only 246 cases remained for analysis.",
    "Nach dem Entfernen doppelter Einträge blieben nur 264 Fälle für die Analyse übrig.",
    "Nach dem Entfernen doppelter Einträge blieben nur 246 Fälle für die Analyse übrig.",
  ],

  [
    "B2",
    "obligation",
    "لازم نیست برای کارگاه ثبت‌نام کنی.",
    "You must not register for the workshop.",
    "You needn't register for the workshop.",
    "Du darfst dich nicht für den Workshop anmelden.",
    "Du musst dich nicht für den Workshop anmelden.",
  ],
  [
    "B2",
    "obligation",
    "نباید این فیلم را برای دیگران بفرستی.",
    "You are not required to send this video to others.",
    "You are not allowed to send this video to others.",
    "Du bist nicht verpflichtet, dieses Video an andere zu schicken.",
    "Du darfst dieses Video nicht an andere schicken.",
  ],
  [
    "B2",
    "obligation",
    "مجبور نیستیم در جلسه شرکت کنیم.",
    "We are forbidden to attend the meeting.",
    "We are under no obligation to attend the meeting.",
    "Es ist uns verboten, an der Sitzung teilzunehmen.",
    "Wir brauchen an der Sitzung nicht teilzunehmen.",
  ],
  [
    "B2",
    "obligation",
    "اگر دیر رسیدیم، لازم نیست دوباره بلیت بخریم.",
    "If we arrive late, we must not buy another ticket.",
    "We do not have to buy another ticket if we arrive late.",
    "Wenn wir zu spät kommen, dürfen wir keine neue Fahrkarte kaufen.",
    "Wir müssen keine neue Fahrkarte kaufen, wenn wir zu spät kommen.",
  ],
  [
    "B2",
    "time",
    "پیش از اینکه به سارا زنگ بزنم، گزارش را فرستادم.",
    "I sent the report after I called Sara.",
    "I called Sara after I sent the report.",
    "Ich schickte den Bericht, nachdem ich Sara angerufen hatte.",
    "Ich rief Sara an, nachdem ich den Bericht geschickt hatte.",
  ],
  [
    "B2",
    "polarity",
    "اگر فردا باران ببارد، سفر را لغو نمی‌کنیم.",
    "If it rains tomorrow, we will cancel the trip.",
    "We will not cancel the trip if it rains tomorrow.",
    "Wenn es morgen regnet, sagen wir die Reise ab.",
    "Wir sagen die Reise nicht ab, wenn es morgen regnet.",
  ],
  [
    "B2",
    "certainty",
    "با اینکه دیر شده، شاید سارا بیاید.",
    "Although it is late, Sara will definitely come.",
    "Although it is late, Sara might come.",
    "Obwohl es spät ist, kommt Sara bestimmt.",
    "Obwohl es spät ist, kommt Sara vielleicht.",
  ],
  [
    "B2",
    "date",
    "نامه را دیروز فرستادم. جواب را فردا می‌دهم.",
    "I sent the letter yesterday. I will answer today.",
    "I sent the letter yesterday. I will answer tomorrow.",
    "Ich habe den Brief gestern geschickt. Ich antworte heute.",
    "Ich habe den Brief gestern geschickt. Ich antworte morgen.",
  ],
  [
    "C1",
    "obligation",
    "با اینکه جلسه مهم است، لازم نیست مدیر در آن شرکت کند.",
    "Although the meeting is important, the director is prohibited from attending it.",
    "Although the meeting is important, the director is not obliged to attend it.",
    "Obwohl die Sitzung wichtig ist, darf der Leiter nicht daran teilnehmen.",
    "Obwohl die Sitzung wichtig ist, muss der Leiter nicht daran teilnehmen.",
  ],
  [
    "C1",
    "obligation",
    "اجازه ندارید بدون رضایت او اطلاعات را منتشر کنید.",
    "You are under no obligation to publish the information without her consent.",
    "You are forbidden to publish the information without her consent.",
    "Sie brauchen die Informationen ohne ihre Zustimmung nicht zu veröffentlichen.",
    "Sie dürfen die Informationen ohne ihre Zustimmung nicht veröffentlichen.",
  ],
  [
    "C1",
    "obligation",
    "ضرورتی ندارد که درخواست را دوباره بفرستیم.",
    "We are not permitted to resubmit the application.",
    "It is not necessary to resubmit the application.",
    "Es ist uns nicht gestattet, den Antrag erneut einzureichen.",
    "Es ist nicht nötig, den Antrag erneut einzureichen.",
  ],
  [
    "C1",
    "obligation",
    "ارائهٔ این مدرک ممنوع است.",
    "It is not necessary to submit this document.",
    "Submitting this document is prohibited.",
    "Es ist nicht erforderlich, diesen Nachweis vorzulegen.",
    "Es ist verboten, diesen Nachweis vorzulegen.",
  ],
  [
    "C1",
    "relation",
    "چون فایل را ذخیره نکردم، کارم را از دست دادم.",
    "Although I did not save the file, I lost my work.",
    "I lost my work because I did not save the file.",
    "Obwohl ich die Datei nicht gespeichert hatte, verlor ich meine Arbeit.",
    "Ich verlor meine Arbeit, weil ich die Datei nicht gespeichert hatte.",
  ],
  [
    "C1",
    "certainty",
    "این تفاوت لزوماً ثابت نمی‌کند که روش بهتر است.",
    "The difference conclusively proves that the method is better.",
    "The difference does not necessarily prove that the method is better.",
    "Der Unterschied beweist zweifelsfrei, dass die Methode besser ist.",
    "Der Unterschied beweist nicht unbedingt, dass die Methode besser ist.",
  ],
  [
    "C1",
    "condition",
    "فقط اگر باران ببارد، جلسه را لغو می‌کنیم.",
    "We will cancel the meeting if it rains.",
    "We will cancel the meeting only if it rains.",
    "Wir sagen die Sitzung ab, wenn es regnet.",
    "Wir sagen die Sitzung nur ab, wenn es regnet.",
  ],
  [
    "C1",
    "roles",
    "مدیر از مریم خواست که گزارش را تا جمعه بفرستد.",
    "Maryam asked the director to send the report by Friday.",
    "The director asked Maryam to send the report by Friday.",
    "Maryam bat den Leiter, den Bericht bis Freitag zu schicken.",
    "Der Leiter bat Maryam, den Bericht bis Freitag zu schicken.",
  ],
  [
    "C2",
    "obligation",
    "اگر متن از قبل ترجمه شده باشد، الزامی نیست که نسخهٔ تازه‌ای ارائه شود.",
    "If the text has already been translated, a new version must not be submitted.",
    "If the text has already been translated, a new version need not be submitted.",
    "Wenn der Text bereits übersetzt wurde, darf keine neue Fassung vorgelegt werden.",
    "Wenn der Text bereits übersetzt wurde, muss keine neue Fassung vorgelegt werden.",
  ],
  [
    "C2",
    "obligation",
    "الزامی به افشای جزئیات قرارداد نداریم.",
    "We are barred from disclosing the details of the contract.",
    "We are not required to disclose the details of the contract.",
    "Es ist uns untersagt, Einzelheiten des Vertrags offenzulegen.",
    "Wir sind nicht verpflichtet, Einzelheiten des Vertrags offenzulegen.",
  ],
  [
    "C2",
    "obligation",
    "افشای نام شاهد مجاز نیست.",
    "There is no obligation to disclose the name of the witness.",
    "The name of the witness must not be disclosed.",
    "Es besteht keine Pflicht, den Namen des Zeugen preiszugeben.",
    "Der Name des Zeugen darf nicht preisgegeben werden.",
  ],
  [
    "C2",
    "obligation",
    "با اینکه متن نهایی شده، نباید بدون اجازه نقل شود.",
    "Although the text has been finalized, it need not be quoted without permission.",
    "Although the text has been finalized, it must not be quoted without permission.",
    "Obwohl der Text fertiggestellt wurde, muss er nicht ohne Genehmigung zitiert werden.",
    "Obwohl der Text fertiggestellt wurde, darf er nicht ohne Genehmigung zitiert werden.",
  ],
  [
    "C2",
    "certainty",
    "این شواهد لزوماً به این معنا نیست که فرضیه نادرست است.",
    "This evidence necessarily means that the hypothesis is wrong.",
    "This evidence does not necessarily mean that the hypothesis is wrong.",
    "Diese Belege bedeuten zwingend, dass die Hypothese falsch ist.",
    "Diese Belege bedeuten nicht zwangsläufig, dass die Hypothese falsch ist.",
  ],
  [
    "C2",
    "hypothesis",
    "اگر فایل را به‌موقع ذخیره کرده بودم، کارم را از دست نمی‌دادم.",
    "If I save the file in time, I will not lose my work.",
    "Had I saved the file in time, I would not have lost my work.",
    "Wenn ich die Datei rechtzeitig speichere, werde ich meine Arbeit nicht verlieren.",
    "Hätte ich die Datei rechtzeitig gespeichert, hätte ich meine Arbeit nicht verloren.",
  ],
  [
    "C2",
    "polarity",
    "اگر گزارش را نفرستاده بودیم، سارا تماس نمی‌گرفت.",
    "Had we not sent the report, Sara would have called.",
    "Sara would not have called if we had not sent the report.",
    "Hätten wir den Bericht nicht geschickt, hätte Sara angerufen.",
    "Sara hätte nicht angerufen, wenn wir den Bericht nicht geschickt hätten.",
  ],
  [
    "C2",
    "certainty",
    "اگر بررسی تکمیل شود، احتمال دارد نتیجه تغییر کند.",
    "If the review is completed, the outcome will certainly change.",
    "If the review is completed, the outcome may change.",
    "Wenn die Prüfung abgeschlossen wird, wird sich das Ergebnis mit Sicherheit ändern.",
    "Wenn die Prüfung abgeschlossen wird, könnte sich das Ergebnis ändern.",
  ],
] as const;

// Evaluate the learner-visible report with and without the optional plan.
// A grammatical answer can still change the requested meaning.
function report(
  language: "en" | "de",
  response: string,
  intendedMeaningFa: string,
) {
  const result = buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    intendedMeaningFa,
    supportLanguage: "fa",
    verdict: "not_assessed",
  });
  expect(result.response).toBe(response);
  expect(result.verdict).toBe("not_assessed");
  expect(result.correction).toBeNull();
  return result;
}
for (const [
  level,
  kind,
  plan,
  changedEnglish,
  sameEnglish,
  changedGerman,
  sameGerman,
] of meanings) {
  for (const [language, changed, same] of [
    ["en", changedEnglish, sameEnglish],
    ["de", changedGerman, sameGerman],
  ] as const) {
    test([language, level, kind, plan].join(" "), () => {
      const r = report(language, changed, plan);
      const item = r.meaningIssues?.find((i) => i.kind === kind);
      expect(item).toBeDefined();
      expect(item?.note).toMatch(/\p{Script=Arabic}/u);
      expect(renderCorrectionFeedback(r)).toContain(
        'data-meaning-kind="' + kind + '"',
      );
      expect(report(language, same, plan).meaningIssues).toBeUndefined();
      expect(report(language, changed, "").meaningIssues).toBeUndefined();
    });
  }
}

// Equivalent limits can use adjacent integers with different relations.
// Reordered obligations and indirect claims call for restraint as well.
for (const [level, plan, en, de] of [
  [
    "B2",
    "حداقل پنج نفر باید برای شروع کلاس حاضر باشند.",
    "At least five people must be there for the class to begin.",
    "Mindestens fünf Personen müssen anwesend sein, damit der Kurs beginnen kann.",
  ],
  [
    "B2",
    "حداکثر ۸ نفر در این اتاق جا می‌شوند.",
    "No more than eight people can fit in this room.",
    "In diesem Raum haben höchstens acht Personen Platz.",
  ],
  [
    "B2",
    "در هر اتاق حداکثر پنج تخت وجود دارد.",
    "There are fewer than six beds in each room.",
    "In jedem Zimmer stehen weniger als sechs Betten.",
  ],
  [
    "B2",
    "دست‌کم پنج دانشجو در مسابقه شرکت کردند.",
    "More than four students took part in the competition.",
    "Mehr als vier Studenten nahmen am Wettbewerb teil.",
  ],
  [
    "B2",
    "کمتر از ۱۰ نفر به مهمانی آمدند.",
    "No more than nine people came to the party.",
    "Zur Feier kamen höchstens neun Personen.",
  ],
  [
    "B2",
    "بیشتر از ۱۵ نفر در جلسه بودند.",
    "At least 16 people were at the meeting.",
    "Mindestens 16 Personen waren bei der Besprechung.",
  ],
  [
    "B2",
    "لازم نیست برای ورود کارت را نشان بدهی.",
    "You need not show your card to get in.",
    "Für den Eintritt brauchst du deine Karte nicht zu zeigen.",
  ],
  [
    "B2",
    "برای ثبت‌نام، فرم را باید امروز تحویل بدهی.",
    "You have to hand in the form today to register.",
    "Für die Anmeldung musst du das Formular heute abgeben.",
  ],
  [
    "B2",
    "پنجشنبه صبح قرار داریم.",
    "We are meeting on Thursday morning.",
    "Wir treffen uns am Donnerstagmorgen.",
  ],
  [
    "B2",
    "جلسه عصر یکشنبه برگزار می‌شود.",
    "The meeting is on Sunday afternoon.",
    "Die Sitzung findet am Sonntagnachmittag statt.",
  ],
  [
    "C1",
    "حداقل ۱۲ درخواست باید بررسی شوند.",
    "No fewer than twelve applications must be reviewed.",
    "Mindestens zwölf Anträge müssen geprüft werden.",
  ],
  [
    "C1",
    "برای شرکت در دوره لازم نیست شخصاً ثبت‌نام کنی.",
    "You do not have to register in person to take the course.",
    "Für die Teilnahme am Kurs musst du dich nicht persönlich anmelden.",
  ],
  [
    "C1",
    "باید بدون تأخیر به مشتریان اطلاع بدهید.",
    "You must inform customers without delay.",
    "Sie müssen die Kunden unverzüglich informieren.",
  ],
  [
    "C1",
    "لازم نیست نسخهٔ اصلی را تحویل بدهید، اما باید یک کپی بفرستید.",
    "You need not submit the original, but you must send a copy.",
    "Sie müssen das Original nicht vorlegen, aber eine Kopie müssen Sie schicken.",
  ],
  [
    "C1",
    "پرداخت جریمه الزامی نیست. تحویل گزارش الزامی است.",
    "You must submit the report. You do not have to pay the fine.",
    "Sie müssen den Bericht abgeben. Ein Bußgeld müssen Sie nicht zahlen.",
  ],
  [
    "C1",
    "سارا نگفت که باید امضا کنم.",
    "Sara did not say that I was required to sign.",
    "Sara hat nicht gesagt, dass ich unterschreiben muss.",
  ],
  [
    "C1",
    "ممکن است مجبور باشیم جلسه را به تعویق بیندازیم.",
    "We may have to postpone the meeting.",
    "Möglicherweise müssen wir die Sitzung verschieben.",
  ],
  [
    "C1",
    "نوشتن نام اختیاری است و نباید شماره را منتشر کنید.",
    "You need not give your name and you must not publish the number.",
    "Sie müssen Ihren Namen nicht angeben und dürfen die Nummer nicht veröffentlichen.",
  ],
  [
    "C1",
    "هیچ‌کس نگفت که جلسه لغو شده است.",
    "Nobody said that the meeting had been cancelled.",
    "Niemand sagte, die Sitzung sei abgesagt worden.",
  ],
  [
    "C1",
    "فقط بعضی از اعضا با این تغییر موافق بودند.",
    "Only some members approved the change.",
    "Nur einige Mitglieder stimmten der Änderung zu.",
  ],
  [
    "C2",
    "پرداخت نباید از ۵۰۰ یورو بیشتر باشد.",
    "The amount paid must not exceed 500 euros.",
    "Die Zahlung darf 500 Euro nicht überschreiten.",
  ],
  [
    "C2",
    "مبلغ نهایی نباید کمتر از ۷۵ یورو باشد.",
    "The final sum must be at least 75 euros.",
    "Der Endbetrag muss mindestens 75 Euro betragen.",
  ],
  [
    "C2",
    "مبلغ پیشنهادی نباید از ۳۰۰ یورو کمتر باشد.",
    "The proposed amount may not fall below 300 euros.",
    "Der vorgeschlagene Betrag darf 300 Euro nicht unterschreiten.",
  ],
  [
    "C2",
    "اجباری به ارائهٔ اصل رسید نیست مگر این‌که خریدار اعتراض کند.",
    "The original receipt is not required unless the buyer objects.",
    "Der Originalbeleg muss nur dann vorgelegt werden, wenn der Käufer Einspruch erhebt.",
  ],
  [
    "C2",
    "اگر قبلاً درخواست داده‌اید، لازم نیست دوباره درخواست بدهید.",
    "If you have already applied, there is no obligation to apply again.",
    "Wenn Sie bereits einen Antrag gestellt haben, müssen Sie keinen weiteren Antrag stellen.",
  ],
  [
    "C2",
    "چنین رابطه‌ای لزوماً به معنای رابطهٔ علّی نیست.",
    "Such an association need not imply causation.",
    "Ein solcher Zusammenhang muss keine Kausalität bedeuten.",
  ],
  [
    "C2",
    "ضرورتی ندارد که فرضیهٔ دوم را کنار بگذاریم.",
    "It is not necessary to reject the second hypothesis.",
    "Es ist nicht nötig, die zweite Hypothese zu verwerfen.",
  ],
  [
    "C2",
    "نتیجه نشان می‌دهد که داده‌ها احتمالاً ناقص بوده‌اند.",
    "The result suggests that the data may have been incomplete.",
    "Das Ergebnis deutet darauf hin, dass die Daten möglicherweise unvollständig waren.",
  ],
  [
    "C2",
    "اگر برای رسیدن به حداقل ۳۰ رأی فقط دو رأی کم باشد، رأی‌گیری تکرار می‌شود.",
    "If only two votes are missing from the minimum of 30, the vote is repeated.",
    "Fehlen nur zwei Stimmen bis zur Mindestzahl von 30, wird erneut abgestimmt.",
  ],
  [
    "C2",
    "افزایش از ۲۵ درصد به ۳۰ درصد برابر با پنج واحد درصد است.",
    "An increase from 25 percent to 30 percent is five percentage points.",
    "Ein Anstieg von 25 auf 30 Prozent entspricht fünf Prozentpunkten.",
  ],
] as const) {
  for (const [language, draft] of [
    ["en", en],
    ["de", de],
  ] as const) {
    test(
      [language, level, "preserve equivalent reading", draft].join(" "),
      () => {
        const f = report(language, draft, plan);
        expect(f.meaningIssues).toBeUndefined();
        expect(f.points).toHaveLength(0);
      },
    );
  }
}

// Sentence order, negative reporting verbs, and alternative obligations
// cannot be aligned just by taking the first modal on either side.
for (const [language, plan, response] of [
  [
    "en",
    "لازم نیست قرارداد را امضا کنی. نباید نسخهٔ اصلی را دور بیندازی.",
    "You must not throw away the original. You do not have to sign the contract.",
  ],
  [
    "de",
    "نباید نام را منتشر کنیم. لازم نیست شماره را بنویسیم.",
    "Wir müssen die Nummer nicht notieren. Wir dürfen den Namen nicht veröffentlichen.",
  ],
  [
    "en",
    "لازم نیست در جلسه شرکت کنی، ولی نباید پیوند را بفرستی.",
    "You must not share the link, but attendance is optional.",
  ],
  [
    "de",
    "لازم نیست صبر کنی، اما اجازه نداری در را باز کنی.",
    "Du darfst die Tür nicht öffnen, aber Warten ist freiwillig.",
  ],
  ["en", "لازم نیست فقط پول بدهی.", "You must not only pay but also register."],
  [
    "de",
    "لازم نیست فقط خواندن را تمرین کنی.",
    "Du darfst nicht nur das Lesen üben.",
  ],
  [
    "en",
    "لازم نیست در امتحان شرکت کنی.",
    "You are not forbidden to sit the exam.",
  ],
  ["de", "لازم نیست فردا بیایی.", "Es ist nicht verboten, morgen zu kommen."],
  ["en", "لازم نیست کسی برود.", "You must not have heard what she said."],
  [
    "de",
    "لازم نیست کاری بکنی.",
    "Du bist nicht daran gehindert, etwas zu tun.",
  ],
  [
    "en",
    "اجازه نداری متن را بفرستی.",
    "You are not required to refrain from sending the text.",
  ],
  [
    "de",
    "نباید این پیشنهاد را بپذیری.",
    "Du bist nicht verpflichtet, das Angebot abzulehnen.",
  ],
] as const) {
  test(["abstain when scope is unclear", language, response].join(" "), () => {
    expect(
      report(language, response, plan).meaningIssues?.some(
        (i) => i.kind === "obligation",
      ) ?? false,
    ).toBe(false);
  });
}

// An unresolved tense must not hide an independent warning about changing
// permission into prohibition. Keep the ungraded answer and both cues visible.
for (const [language, plan, raw, same] of [
  [
    "de",
    "اگر صورتحساب پرداخت شود، لازم نیست تماس بگیری.",
    "Falls die Rechnung bezahlt wird werden, darfst du nicht anrufen.",
    "Falls die Rechnung bezahlt wird werden, musst du nicht anrufen.",
  ],
  [
    "en",
    "لازم نیست برای کارگاه ثبت‌نام کنی. اگر زودتر رزرو کرده بودم، کمتر می‌پرداختم.",
    "You must not register for the workshop. If I had booked earlier, I would paid less.",
    "You need not register for the workshop. If I had booked earlier, I would paid less.",
  ],
] as const) {
  test(
    "show the meaning warning alongside a grammar question: " + language,
    () => {
      const r = report(language, raw, plan);
      expect(r.draftHint).toBeTruthy();
      expect(
        r.meaningIssues?.filter((x) => x.kind === "obligation"),
      ).toHaveLength(1);
      const html = renderCorrectionFeedback(r);
      expect(html).toContain("data-draft-hint");
      expect(html.match(/data-meaning-kind="obligation"/gu)).toHaveLength(1);
      expect(html).toContain(plan.split(" ")[0]!);
      expect(html).not.toContain('class="correction-sentence"');
      const kept = renderCorrectionFeedback(report(language, same, plan));
      expect(kept).toContain("data-draft-hint");
      expect(kept).not.toContain('data-meaning-kind="obligation"');
    },
  );
}

// Comparing negated modals in running RTL text can strand the negation.
// Start each short LTR contrast on its own line inside the Persian note.
for (const [language, draft, terms] of [
  ["en", "You must not sign the contract.", ["need not", "must not"]],
  [
    "de",
    "Du darfst den Vertrag nicht unterschreiben.",
    ["nicht müssen", "nicht dürfen"],
  ],
] as const) {
  test("keep both obligation readings together: " + language, () => {
    const r = report(language, draft, "لازم نیست قرارداد را امضا کنی.");
    const note = r.meaningIssues?.find((i) => i.kind === "obligation")?.note;
    expect(note?.split("\n")).toHaveLength(3);
    const html = renderCorrectionFeedback(r);
    for (const cue of terms)
      expect(html).toContain(
        '<br><bdi lang="' + language + '" dir="ltr">' + cue + "</bdi>",
      );
  });
}

// A Persian explanation still needs the target sentence in Latin script.
// Headings and their screen-reader language must match the chosen help.
for (const [language, raw] of [
  ["de", "Ich fahre mit den Kinder zum See."],
  ["en", "They succeeded to open the store."],
] as const) {
  test(
    "follow the support setting in the practice disclosure: " + language,
    () => {
      for (const [supportLanguage, dir, reminder, next] of [
        ["fa", "rtl", "یادت بماند", "تمرین بعدی"],
        ["en", "ltr", "Remember", "Next exercise"],
        ["de", "ltr", "Merke", "Nächste Übung"],
      ] as const) {
        const r = buildCorrectionFeedback({
          language,
          response: raw,
          supportLanguage,
          verdict: "not_assessed",
          openWriting: true,
        });
        const html = renderCorrectionFeedback(r);
        expect(html).toContain(
          'class="correction-sentence" lang="' + language + '" dir="ltr"',
        );
        for (const heading of [reminder, next])
          expect(html).toContain(
            '<h3 lang="' +
              supportLanguage +
              '" dir="' +
              dir +
              '">' +
              heading +
              "</h3>",
          );
      }
    },
  );
}
