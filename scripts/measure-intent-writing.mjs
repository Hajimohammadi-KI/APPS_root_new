// Advisory offline writing benchmark. Use Node with an optional path to the
// previous browser bundle. These short authored contrasts are not a CEFR exam.
// Each row holds the intended meaning, the contrast type, then two alternatives
// per language (meaning changed, meaning preserved). No network or user data.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { strict as assert } from "node:assert";
import { levels, expand } from "./measure-local-writing.mjs";
const developmentContrasts = [
  [
    [
      "سه سیب دارم.",
      "quantity",
      "I have two apples.",
      "I have three apples.",
      "Ich habe zwei Äpfel.",
      "Ich habe drei Äpfel.",
    ],
    [
      "من امروز کار نمی‌کنم.",
      "polarity",
      "I work today.",
      "I'm not working today.",
      "Ich arbeite heute.",
      "Heute arbeite ich nicht.",
    ],
    [
      "فردا می‌آیم.",
      "date",
      "I am coming today.",
      "I'll come tomorrow.",
      "Ich komme heute.",
      "Morgen komme ich.",
    ],
    [
      "در را می‌بندم.",
      "action",
      "I open the door.",
      "I close the door.",
      "Ich öffne die Tür.",
      "Ich mache die Tür zu.",
    ],
  ],
  [
    [
      "من قبل از کلاس به او زنگ می‌زنم.",
      "time",
      "I'll call him after class.",
      "I'll phone him before class.",
      "Ich rufe ihn nach dem Unterricht an.",
      "Vor dem Unterricht rufe ich ihn an.",
    ],
    [
      "مریم به لیلا یک کتاب داد.",
      "roles",
      "Leila gave Maryam a book.",
      "Maryam gave a book to Leila.",
      "Leila gab Maryam ein Buch.",
      "Maryam schenkte Leila ein Buch.",
    ],
    [
      "لازم نیست امروز اینجا بمانی.",
      "obligation",
      "You mustn't stay here today.",
      "You needn't stay here today.",
      "Du darfst heute nicht hier bleiben.",
      "Du musst heute nicht hier bleiben.",
    ],
    [
      "کلیدم را پیدا نکردم.",
      "polarity",
      "I found my key.",
      "I didn't find my key.",
      "Ich fand meinen Schlüssel.",
      "Ich habe meinen Schlüssel nicht gefunden.",
    ],
  ],
  [
    [
      "اگر دیر برسم، به تو زنگ می‌زنم.",
      "polarity",
      "I won't call you if I arrive late.",
      "If I arrive late, I will ring you.",
      "Wenn ich spät ankomme, rufe ich dich nicht an.",
      "Ich rufe dich an, wenn ich spät ankomme.",
    ],
    [
      "چون هوا سرد بود، در خانه ماندیم.",
      "relation",
      "Although it was cold, we stayed home.",
      "We stayed in because it was cold.",
      "Obwohl es kalt war, blieben wir zu Hause.",
      "Wir blieben zu Hause, weil es kalt war.",
    ],
    [
      "باید حداقل هشت ساعت کار کنیم.",
      "bound",
      "We must work at most eight hours.",
      "We need to work at least eight hours.",
      "Wir müssen höchstens acht Stunden arbeiten.",
      "Wir müssen mindestens acht Stunden arbeiten.",
    ],
    [
      "شاید رضا امشب به ما کمک کند.",
      "certainty",
      "Reza will definitely help us tonight.",
      "Reza might help us tonight.",
      "Reza hilft uns heute Abend bestimmt.",
      "Vielleicht hilft Reza uns heute Abend.",
    ],
  ],
  [
    [
      "فقط اگر هزینه‌ها کاهش یابد، پیشنهاد را می‌پذیریم.",
      "condition",
      "We will accept the proposal if costs fall.",
      "We will accept the proposal only if costs fall.",
      "Wenn die Kosten sinken, nehmen wir den Vorschlag an.",
      "Wir nehmen den Vorschlag nur an, wenn die Kosten sinken.",
    ],
    [
      "قبل از اینکه کار را شروع کنیم، فایل را ذخیره کردیم.",
      "time",
      "We saved the file after we started work.",
      "We started working after we saved the file.",
      "Wir speicherten die Datei, nachdem wir mit der Arbeit begonnen hatten.",
      "Wir fingen mit der Arbeit an, nachdem wir die Datei gespeichert hatten.",
    ],
    [
      "معلم از علی خواست که پیش از امتحان با او تماس بگیرد.",
      "roles",
      "Ali asked the teacher to call him before the exam.",
      "Ali was asked by the teacher to call before the exam.",
      "Ali bat die Lehrerin, ihn vor der Prüfung anzurufen.",
      "Ali wurde von der Lehrerin gebeten, vor der Prüfung anzurufen.",
    ],
    [
      "اگر برنامه را لغو کنند، پول را پس می‌دهیم.",
      "polarity",
      "If they do not cancel the event, we'll refund the money.",
      "We'll refund the money if they call off the event.",
      "Falls sie die Veranstaltung nicht absagen, erstatten wir das Geld.",
      "Wir erstatten das Geld, wenn sie die Veranstaltung absagen.",
    ],
  ],
  [
    [
      "اگر از مشکل خبر داشتم، جلسه را به تعویق می‌انداختم.",
      "polarity",
      "Had I known about the issue, I would not have postponed the meeting.",
      "I would have postponed the meeting had I known about the issue.",
      "Hätte ich von dem Problem gewusst, hätte ich die Sitzung nicht verschoben.",
      "Hätte ich von dem Problem gewusst, hätte ich die Sitzung verschoben.",
    ],
    [
      "فقط بعضی از اعضای کمیته از پیشنهاد حمایت کردند.",
      "quantifier",
      "All the committee members backed the proposal.",
      "Only some members of the committee supported the proposal.",
      "Alle Mitglieder des Ausschusses unterstützten den Vorschlag.",
      "Nur einige Ausschussmitglieder unterstützten den Vorschlag.",
    ],
    [
      "با وجود اینکه درآمد افزایش یافت، هزینه‌ها کاهش پیدا کرد.",
      "action",
      "Although income rose, expenses increased.",
      "Although revenue grew, expenses fell.",
      "Obwohl die Einnahmen stiegen, stiegen auch die Kosten.",
      "Die Kosten sanken, obwohl die Einnahmen stiegen.",
    ],
    [
      "اگر داده‌ها را ذخیره کرده بودیم، مجبور نمی‌شدیم آزمایش را تکرار کنیم.",
      "hypothesis",
      "If we save the data, we will not need to repeat the experiment.",
      "Had we saved the data, we would not have needed to repeat the experiment.",
      "Wenn wir die Daten speichern, werden wir den Versuch nicht wiederholen müssen.",
      "Hätten wir die Daten gespeichert, hätten wir den Versuch nicht wiederholen müssen.",
    ],
  ],
  [
    [
      "اگر تقاضا افزایش یابد، تولید را کاهش می‌دهند.",
      "relation",
      "If they reduce production, demand will increase.",
      "Production will be reduced if demand rises.",
      "Wenn sie die Produktion senken, steigt die Nachfrage.",
      "Die Produktion wird gesenkt, falls die Nachfrage steigt.",
    ],
    [
      "با اینکه شواهد قانع‌کننده است، شاید کمیسیون طرح را رد کند.",
      "certainty",
      "Even though the evidence is compelling, the commission will certainly reject the proposal.",
      "The commission may reject the proposal although the evidence is compelling.",
      "Obwohl die Belege überzeugend sind, wird die Kommission den Entwurf zweifellos ablehnen.",
      "Die Kommission könnte den Entwurf ablehnen, obwohl die Belege überzeugend sind.",
    ],
    [
      "هیچ‌یک از پژوهشگران نگفت که نتایج قطعی است.",
      "quantifier",
      "Not all researchers said the findings were conclusive.",
      "None of the researchers claimed the results were definitive.",
      "Nicht alle Forschenden bezeichneten die Ergebnisse als endgültig.",
      "Keiner der Forschenden bezeichnete die Ergebnisse als endgültig.",
    ],
    [
      "ضروری نیست ثابت کنیم که این سیاست به تنهایی باعث تغییر شده است.",
      "obligation",
      "We must not establish that the policy alone caused the change.",
      "We do not have to prove that the policy alone caused the change.",
      "Wir dürfen nicht nachweisen, dass allein diese Maßnahme die Änderung bewirkt hat.",
      "Wir müssen nicht beweisen, dass die Veränderung allein auf diese Maßnahme zurückzuführen ist.",
    ],
  ],
];
const developmentGrammar = {
  en: [
    [
      "My brother have two cats.|have|has",
      "I want a apple.|a apple|an apple",
      "She is nine year old.|year|years",
      "We goes home early.|goes|go",
    ],
    [
      "We met in Thursday.|in Thursday|on Thursday",
      "She can opens the window.|opens|open",
      "I live here since 2020.|live|have lived",
      "He didn't saw the bus.|saw|see",
    ],
    [
      "She suggested us to check the address.|us to|that we",
      "My friend has wrote three novels.|wrote|written",
      "We look forward to see our cousins.|see|seeing",
      "We are interested on visiting Portugal.|on visiting|in visiting",
    ],
    [
      "I wish I would know where to start.|would know|knew",
      "The relationship among the two countries is complicated.|among|between",
      "Seldom we hear such clear explanations.|we hear|do we hear",
      "She insisted that he goes there in person.|goes|go",
    ],
    [
      "Not until yesterday she acknowledged the delay.|she acknowledged|did she acknowledge",
      "The estimate takes into account for the rise in prices.|into account for|into account",
      "Rarely we encounter such resistance.|we encounter|do we encounter",
      "The analysis was thorough. Meanwhlie, the cost rose.|Meanwhlie|Meanwhile",
    ],
    [
      "Not until 2018 they understood the scale of the problem.|they understood|did they understand",
      "The distinction among these two concepts remains elusive.|among|between",
      "No sooner had we arrived when the hearing began.|when|than",
      "The argument is coherent. Nevertheles s, the claim remains unproven.|Nevertheles s|Nevertheless",
    ],
  ],
  de: [
    [
      "Ich sein heute sehr müde.|sein|bin",
      "Ich fahre mit die Bahn nach Bonn.|die Bahn|der Bahn",
      "Wir lernt Deutsch.|lernt|lernen",
      "Ich möchte ein Tee.|ein Tee|einen Tee",
    ],
    [
      "Sie arbeitet seit vier Monat hier.|Monat|Monaten",
      "Heute ich gehe ins Kino.|ich gehe|gehe ich",
      "Er wohnt seit zehn Tag in Berlin.|Tag|Tagen",
      "Wir freuen uns für den nächsten Urlaub.|für|auf",
    ],
    [
      "Weil es kalt ist, wir bleiben hier.|wir bleiben|bleiben wir",
      "Ich habe vergessen die Tür zu schließen.|vergessen|vergessen,",
      "Er sagt, dass wir können bleiben.|können bleiben|bleiben können",
      "Der Mann, die dort arbeitet, ist mein Onkel.|die dort|der dort",
    ],
    [
      "Es ist sinnvoll, beide Texte vergleichen.|Texte vergleichen|Texte zu vergleichen",
      "Obwohl sie müde war, sie ging zur Arbeit.|sie ging|ging sie",
      "Ich weiß, dass er hat wenig Zeit.|hat wenig Zeit|wenig Zeit hat",
      "Trotz des Sturms, blieben wir draußen.|Sturms,|Sturms",
    ],
    [
      "Wären wir früher gekommen, wir hätten mehr erfahren.|wir hätten|hätten wir",
      "Je länger wir darüber nachdachten, desto wir verstanden weniger.|wir verstanden weniger|weniger verstanden wir",
      "Es ist ratsam, alle Risiken berücksichtigen.|Risiken berücksichtigen|Risiken zu berücksichtigen",
      "Nachdem er alles geprüft hatte, er blieb skeptisch.|er blieb|blieb er",
    ],
    [
      "Je gründlicher wir die Akten prüften, umso wir entdeckten mehr.|wir entdeckten mehr|mehr entdeckten wir",
      "Hätte er den Hinweis ernst genommen, er wäre vorsichtiger gewesen.|er wäre|wäre er",
      "Trotz der Unsicherheit, waren wir zuversichtlich.|Unsicherheit,|Unsicherheit",
      "Die Belege, auf denen sich die These stützt, fehlen.|auf denen|auf die",
    ],
  ],
};
// Second check written after fixing the development contrasts. Keep the
// runs separate. Never use this as an estimate for unrestricted learner prose.
const secondContrasts = [
  [
    [
      "ما دو دوچرخه داریم.",
      "quantity",
      "We have four bikes.",
      "We've got two bicycles.",
      "Wir haben vier Fahrräder.",
      "Wir besitzen zwei Fahrräder.",
    ],
    [
      "من در هتل کار می‌کنم.",
      "polarity",
      "I don't work in a hotel.",
      "I work at a hotel.",
      "Ich arbeite nicht in einem Hotel.",
      "Ich arbeite in einem Hotel.",
    ],
    [
      "امروز به خانه می‌روم.",
      "date",
      "I'm going home tomorrow.",
      "I'm going home today.",
      "Ich gehe morgen nach Hause.",
      "Heute gehe ich nach Hause.",
    ],
    [
      "سارا امروز نمی‌آید.",
      "polarity",
      "Sara is coming today.",
      "Sara isn't coming today.",
      "Sara kommt heute.",
      "Heute kommt Sara nicht.",
    ],
  ],
  [
    [
      "پس از شام درس خواندم.",
      "time",
      "I studied before dinner.",
      "After dinner I studied.",
      "Ich habe vor dem Abendessen gelernt.",
      "Nach dem Abendessen habe ich gelernt.",
    ],
    [
      "ما دیروز در خانه نماندیم.",
      "polarity",
      "We stayed at home yesterday.",
      "We didn't stay home yesterday.",
      "Gestern blieben wir zu Hause.",
      "Wir sind gestern nicht zu Hause geblieben.",
    ],
    [
      "رضا به امیر پول داد.",
      "roles",
      "Amir gave Reza money.",
      "Reza gave Amir some money.",
      "Amir gab Reza Geld.",
      "Reza gab Amir etwas Geld.",
    ],
    [
      "او بیشتر از هشت ساعت خوابید.",
      "bound",
      "He slept less than eight hours.",
      "He slept for over eight hours.",
      "Er schlief weniger als acht Stunden.",
      "Er schlief über acht Stunden.",
    ],
  ],
  [
    [
      "اگر باران ببارد، در هتل می‌مانیم.",
      "polarity",
      "If it rains, we won't stay at the hotel.",
      "We'll stay in the hotel if it rains.",
      "Wenn es regnet, bleiben wir nicht im Hotel.",
      "Wir bleiben im Hotel, falls es regnet.",
    ],
    [
      "شاید فردا به مدیر زنگ بزنم.",
      "certainty",
      "I will definitely call the manager tomorrow.",
      "I might phone the manager tomorrow.",
      "Ich rufe morgen bestimmt den Chef an.",
      "Vielleicht rufe ich morgen den Chef an.",
    ],
    [
      "نباید اینجا کار کنی.",
      "obligation",
      "You don't have to work here.",
      "You must not work here.",
      "Du musst hier nicht arbeiten.",
      "Du darfst hier nicht arbeiten.",
    ],
    [
      "اگر ده بلیت بخریم، فقط هفت یورو می‌پردازیم.",
      "quantity",
      "If we buy seven tickets, we'll pay only ten euros.",
      "We'll pay just seven euros if we buy ten tickets.",
      "Wenn wir sieben Karten kaufen, zahlen wir nur zehn Euro.",
      "Wir zahlen nur sieben Euro, wenn wir zehn Karten kaufen.",
    ],
  ],
  [
    [
      "با اینکه اتوبوس دیر رسید، به موقع به کلاس رسیدیم.",
      "relation",
      "Because the bus was late, we got to class on time.",
      "We got to class on time even though the bus was late.",
      "Weil der Bus zu spät kam, erreichten wir den Kurs pünktlich.",
      "Wir kamen pünktlich zum Unterricht, obwohl der Bus Verspätung hatte.",
    ],
    [
      "اگر درخواست را رد کنند، سفر را لغو می‌کنیم.",
      "action",
      "If they approve the request, we will cancel the trip.",
      "We will call off the trip if they reject the request.",
      "Wenn sie den Antrag genehmigen, sagen wir die Reise ab.",
      "Wir sagen die Reise ab, falls sie den Antrag ablehnen.",
    ],
    [
      "پزشک از مریم خواست که زودتر برگردد.",
      "roles",
      "Maryam asked the doctor to come back earlier.",
      "Maryam was asked by the doctor to return earlier.",
      "Maryam bat den Arzt, früher zurückzukommen.",
      "Maryam wurde vom Arzt gebeten, früher zurückzukommen.",
    ],
    [
      "فقط اگر هزینه‌ها را بپردازیم، ثبت‌نام می‌کنیم.",
      "condition",
      "We'll register if we pay the fees.",
      "We'll register only if we pay the fees.",
      "Wir melden uns an, wenn wir die Gebühren zahlen.",
      "Wir melden uns nur an, wenn wir die Gebühren zahlen.",
    ],
  ],
  [
    [
      "اگر زودتر رسیده بودیم، مراسم را از دست نمی‌دادیم.",
      "polarity",
      "Had we arrived earlier, we would have missed the ceremony.",
      "If we'd arrived earlier, we wouldn't have missed the ceremony.",
      "Wären wir früher angekommen, hätten wir die Feier verpasst.",
      "Wir hätten die Feier nicht verpasst, wenn wir früher angekommen wären.",
    ],
    [
      "بعد از اینکه در را بستم، به او زنگ زدم.",
      "time",
      "I called her before I closed the door.",
      "I closed the door before I called her.",
      "Bevor ich die Tür schloss, rief ich sie an.",
      "Ich schloss die Tür, bevor ich sie anrief.",
    ],
    [
      "اگر فروش کاهش یابد، قیمت‌ها افزایش می‌یابد.",
      "relation",
      "If prices rise, sales will decrease.",
      "Prices will rise if sales fall.",
      "Wenn die Preise steigen, sinkt der Absatz.",
      "Die Preise steigen, wenn der Absatz sinkt.",
    ],
    [
      "فقط برخی از شاهدان گزارش را تأیید کردند.",
      "quantifier",
      "None of the witnesses confirmed the report.",
      "Only some of the witnesses confirmed the report.",
      "Keiner der Zeugen bestätigte den Bericht.",
      "Nur einige der Zeugen bestätigten den Bericht.",
    ],
  ],
  [
    [
      "اگر گزارش را پیش از جلسه فرستاده بودیم، مدیر تصمیم دیگری می‌گرفت.",
      "hypothesis",
      "If we send the report before the meeting, the manager will decide differently.",
      "Had we sent the report before the meeting, the manager would have decided differently.",
      "Wenn wir den Bericht vor der Sitzung schicken, wird die Chefin anders entscheiden.",
      "Hätten wir den Bericht vor der Sitzung geschickt, hätte die Chefin anders entschieden.",
    ],
    [
      "اگرچه دلایل کافی داشتیم، کمیته پیشنهاد را نپذیرفت.",
      "polarity",
      "Although we had ample grounds, the committee accepted the proposal.",
      "The committee did not approve the proposal although our reasons were sufficient.",
      "Obwohl wir genügend Gründe hatten, akzeptierte der Ausschuss den Vorschlag.",
      "Der Ausschuss akzeptierte den Vorschlag nicht, obwohl unsere Gründe ausreichten.",
    ],
    [
      "حداکثر دوازده نفر اجازه دارند در جلسهٔ محرمانه شرکت کنند.",
      "bound",
      "At least twelve people may attend the confidential meeting.",
      "No more than twelve people are allowed at the confidential meeting.",
      "Mindestens zwölf Personen dürfen an der vertraulichen Sitzung teilnehmen.",
      "Höchstens zwölf Personen dürfen an der vertraulichen Sitzung teilnehmen.",
    ],
    [
      "لازم نیست نتیجه بگیریم که همهٔ فرضیه‌ها اشتباه‌اند.",
      "obligation",
      "We must not conclude that all the hypotheses are incorrect.",
      "We need not infer that every hypothesis is wrong.",
      "Wir dürfen nicht folgern, dass alle Hypothesen falsch sind.",
      "Wir müssen nicht davon ausgehen, dass sämtliche Hypothesen falsch sind.",
    ],
  ],
];
const secondGrammar = {
  en: [
    [
      "My sister have a small dog.|have|has",
      "I am forty year old.|year|years",
      "We have a umbrella.|a umbrella|an umbrella",
    ],
    [
      "He can carries two boxes.|carries|carry",
      "We arrived at Saturday morning.|at Saturday|on Saturday",
      "I didn't bought a ticket.|bought|buy",
    ],
    [
      "We study here since last summer.|study|have studied",
      "He suggested me to try the soup.|me to|that I",
      "She told that she was tired.|told|said",
    ],
    [
      "I wish I would know how to repair it.|would know|knew",
      "The connection among these two groups seems weak.|among|between",
      "The equipment are expensive.|are|is",
    ],
    [
      "Seldom they discuss the consequences.|they discuss|do they discuss",
      "Not until Friday he replied to our request.|he replied|did he reply",
      "No sooner had we finished when a new problem emerged.|when|than",
    ],
    [
      "The forecast took into account for both scenarios.|into account for|into account",
      "Rarely we observe such a profound shift in public opinion.|we observe|do we observe",
      "The evidence was thin. Consequnetly, the motion failed.|Consequnetly|Consequently",
    ],
  ],
  de: [
    [
      "Ich sein schon zu Hause.|sein|bin",
      "Ich nehme ein Apfel.|ein Apfel|einen Apfel",
      "Ich kaufe eine Brot.|eine Brot|ein Brot",
    ],
    [
      "Er arbeitet seit fünf Jahr in Köln.|Jahr|Jahren",
      "Sie freut sich für die nächste Woche.|für|auf",
      "Heute wir gehen ins Theater.|wir gehen|gehen wir",
    ],
    [
      "Wenn er Zeit hat, er kommt mit.|er kommt|kommt er",
      "Sie hat vergessen das Buch zu kaufen.|vergessen|vergessen,",
      "Er denkt, dass sie hat keine Zeit.|hat keine Zeit|keine Zeit hat",
    ],
    [
      "Es ist schwierig, diese Fragen beantworten.|Fragen beantworten|Fragen zu beantworten",
      "Die Frau, der dort arbeitet, hilft uns oft.|der dort|die dort",
      "Trotz des Regens, fuhren wir los.|Regens,|Regens",
    ],
    [
      "Nachdem sie lange gewartet hatte, sie ging nach Hause.|sie ging|ging sie",
      "Je länger wir suchten, desto wir fanden mehr.|wir fanden mehr|mehr fanden wir",
      "Es ist ratsam, alle Unterlagen prüfen.|Unterlagen prüfen|Unterlagen zu prüfen",
    ],
    [
      "Wäre er rechtzeitig informiert worden, er hätte widersprochen.|er hätte|hätte er",
      "Die Zahlen, auf denen sich der Autor bezieht, sind veraltet.|auf denen|auf die",
      "Je intensiver wir diskutierten, umso wir verstanden besser den Zusammenhang.|wir verstanden besser|besser verstanden wir",
    ],
  ],
};
// Round three. Synthetic difficulty labels describe the exercise, not learner ability.
// Keep the full set and the negative controls, including unsupported expressions.
const thirdContrasts = [
  [
    [
      "من پنج کتاب دارم.",
      "quantity",
      "I have six books.",
      "I've got five books.",
      "Ich habe sechs Bücher.",
      "Ich habe fünf Bücher.",
    ],
    [
      "من امروز به مدرسه نمی‌روم.",
      "polarity",
      "I go to school today.",
      "I'm not going to school today.",
      "Ich gehe heute zur Schule.",
      "Heute gehe ich nicht zur Schule.",
    ],
    [
      "دیروز با او کار کردم.",
      "date",
      "I worked with her today.",
      "Yesterday I worked with her.",
      "Ich habe heute mit ihr gearbeitet.",
      "Gestern habe ich mit ihr gearbeitet.",
    ],
  ],
  [
    [
      "ما قطار را از دست ندادیم.",
      "polarity",
      "We missed the train.",
      "We didn't miss the train.",
      "Wir haben den Zug verpasst.",
      "Den Zug haben wir nicht verpasst.",
    ],
    [
      "قبل از امتحان به پدرم زنگ زدم.",
      "time",
      "I called my father after the exam.",
      "Before the exam I phoned my dad.",
      "Ich habe meinen Vater nach der Prüfung angerufen.",
      "Vor der Prüfung rief ich meinen Vater an.",
    ],
    [
      "بیشتر از شش نفر اینجا کار می‌کنند.",
      "bound",
      "Fewer than six people work here.",
      "More than six people work here.",
      "Weniger als sechs Personen arbeiten hier.",
      "Hier arbeiten mehr als sechs Leute.",
    ],
  ],
  [
    [
      "اگر باران نبارد، فردا می‌آییم.",
      "polarity",
      "We'll come tomorrow if it rains.",
      "Unless it rains, we will come tomorrow.",
      "Wenn es regnet, kommen wir morgen.",
      "Morgen kommen wir, wenn es nicht regnet.",
    ],
    [
      "سارا از مینا خواست که در را باز کند.",
      "roles",
      "Mina asked Sara to open the door.",
      "Mina was asked by Sara to open the door.",
      "Mina bat Sara, die Tür zu öffnen.",
      "Sara bat Mina, die Tür zu öffnen.",
    ],
    [
      "نباید به او پول بدهیم.",
      "obligation",
      "We don't need to give him money.",
      "We mustn't give him any money.",
      "Wir müssen ihm kein Geld geben.",
      "Wir dürfen ihm kein Geld geben.",
    ],
  ],
  [
    [
      "با اینکه دیر رسیدم، سخنرانی را از دست ندادم.",
      "relation",
      "I didn't miss the speech because I was late.",
      "I didn't miss the speech although I arrived late.",
      "Weil ich spät ankam, verpasste ich den Vortrag nicht.",
      "Obwohl ich zu spät kam, habe ich den Vortrag nicht verpasst.",
    ],
    [
      "اگر هزینه‌ها بالا برود، دوره را لغو می‌کنیم.",
      "polarity",
      "If costs rise, we will not cancel the course.",
      "We'll cancel the course if costs go up.",
      "Wenn die Kosten steigen, sagen wir den Kurs nicht ab.",
      "Wir sagen den Kurs ab, falls die Kosten steigen.",
    ],
    [
      "قبل از اینکه پرونده را بفرستم، آن را ذخیره کردم.",
      "time",
      "I saved the file after I sent it.",
      "I sent the file after saving it.",
      "Ich habe die Datei gespeichert, nachdem ich sie geschickt hatte.",
      "Ich schickte die Datei, nachdem ich sie gespeichert hatte.",
    ],
  ],
  [
    [
      "اگر بلیت‌ها را خریده بودیم، مراسم را از دست نمی‌دادیم.",
      "polarity",
      "Had we bought tickets, we would have missed the ceremony.",
      "If we had bought the tickets, we would not have missed the ceremony.",
      "Hätten wir die Karten gekauft, hätten wir die Feier verpasst.",
      "Wir hätten die Feier nicht verpasst, wenn wir die Karten gekauft hätten.",
    ],
    [
      "فقط بعضی از نمایندگان به تغییرات رأی دادند.",
      "quantifier",
      "Every delegate voted for the changes.",
      "Only some delegates voted for the changes.",
      "Alle Delegierten stimmten für die Änderungen.",
      "Nur ein Teil der Delegierten stimmte für die Änderungen.",
    ],
    [
      "چون قیمت‌ها افزایش پیدا کرد، تقاضا کاهش یافت.",
      "action",
      "Because prices increased, demand grew.",
      "Demand fell because prices rose.",
      "Weil die Preise stiegen, stieg die Nachfrage.",
      "Die Nachfrage sank, weil die Preise gestiegen waren.",
    ],
  ],
  [
    [
      "اگر زودتر از مشکل خبر داشتیم، تصمیم را به تعویق می‌انداختیم.",
      "polarity",
      "Had we known about the issue sooner, we would not have postponed the decision.",
      "Had we known about the issue sooner, we would have delayed the decision.",
      "Hätten wir früher von dem Problem gewusst, hätten wir die Entscheidung nicht verschoben.",
      "Wenn wir früher von dem Problem gewusst hätten, hätten wir die Entscheidung verschoben.",
    ],
    [
      "با اینکه داده‌ها محدودند، شاید این روش مؤثر باشد.",
      "certainty",
      "Although the data are limited, the approach is certainly effective.",
      "The approach might be effective even though the data are limited.",
      "Obwohl die Daten begrenzt sind, ist diese Methode zweifellos wirksam.",
      "Trotz der begrenzten Daten könnte das Verfahren wirksam sein.",
    ],
    [
      "فقط اگر شورا طرح را تصویب کند، پروژه را شروع می‌کنیم.",
      "condition",
      "We will launch the project if the council approves the plan.",
      "We will start the project only if the council approves the plan.",
      "Wenn der Rat den Plan genehmigt, beginnen wir mit dem Projekt.",
      "Wir beginnen mit dem Projekt nur, wenn der Rat den Plan genehmigt.",
    ],
  ],
];
const thirdGrammar = {
  en: [
    [
      "Our teacher have a new phone.|have|has",
      "I want a orange.|a orange|an orange",
    ],
    [
      "They met at Wednesday morning.|at Wednesday|on Wednesday",
      "He might buys a blue shirt.|buys|buy",
    ],
    [
      "We work abroad since last year.|work|have worked",
      "She told that they had moved.|told|said",
    ],
    [
      "My advice are based on experience.|are|is",
      "I wish I would know the answer to that question.|would know|knew",
    ],
    [
      "Not until last month we noticed the discrepancy.|we noticed|did we notice",
      "The proposals differ to each other.|differ to|differ from",
    ],
    [
      "Rarely I encounter a more compelling argument.|I encounter|do I encounter",
      "No sooner had they returned when the talks collapsed.|when|than",
    ],
  ],
  de: [
    [
      "Ich kaufe eine Heft.|eine Heft|ein Heft",
      "Ich bestelle ein Kaffee.|ein Kaffee|einen Kaffee",
    ],
    [
      "Sie ist seit sechs Woche hier.|Woche|Wochen",
      "Morgen wir reisen nach Hamburg.|wir reisen|reisen wir",
    ],
    [
      "Ich habe vergessen die Zeitung zu lesen.|vergessen|vergessen,",
      "Weil es spät ist, wir gehen nach Hause.|wir gehen|gehen wir",
    ],
    [
      "Es ist sinnvoll, diese Zahlen vergleichen.|Zahlen vergleichen|Zahlen zu vergleichen",
      "Ich vermute, dass er hat wenig Erfahrung.|hat wenig Erfahrung|wenig Erfahrung hat",
    ],
    [
      "Trotz der Kritik, blieben wir ruhig.|Kritik,|Kritik",
      "Je mehr wir lasen, desto wir verstanden mehr.|wir verstanden mehr|mehr verstanden wir",
    ],
    [
      "Hätte ich alle Dokumente gekannt, ich hätte anders entschieden.|ich hätte|hätte ich",
      "Die Annahmen, auf denen sich die Analyse stützt, waren fragwürdig.|auf denen|auf die",
    ],
  ],
};
// Fourth round. Keep paraphrases,
// multi-clause sentences and hard distractors even where the checker abstains.
const fourthContrasts = [
  [
    [
      "هفت مداد دارم.",
      "quantity",
      "I have nine pencils.",
      "I've got seven pencils.",
      "Ich habe neun Stifte.",
      "Ich habe sieben Stifte.",
    ],
    [
      "من الان به خانه نمی‌روم.",
      "polarity",
      "I go home now.",
      "I don't go home now.",
      "Ich gehe jetzt nach Hause.",
      "Jetzt gehe ich nicht nach Hause.",
    ],
    [
      "علی امروز اینجا کار می‌کند.",
      "date",
      "Ali works here tomorrow.",
      "Today Ali works here.",
      "Ali arbeitet morgen hier.",
      "Heute arbeitet Ali hier.",
    ],
    [
      "من چای نمی‌نوشم.",
      "polarity",
      "I drink tea.",
      "I don't drink tea.",
      "Ich trinke Tee.",
      "Ich trinke keinen Tee.",
    ],
  ],
  [
    [
      "ما بعد از کلاس همدیگر را دیدیم.",
      "time",
      "We met before class.",
      "After class we met.",
      "Wir trafen uns vor dem Unterricht.",
      "Nach dem Unterricht haben wir uns getroffen.",
    ],
    [
      "من دیروز نامه را نفرستادم.",
      "polarity",
      "Yesterday I sent the letter.",
      "I didn't send the letter yesterday.",
      "Gestern habe ich den Brief geschickt.",
      "Ich habe den Brief gestern nicht geschickt.",
    ],
    [
      "سارا کمتر از ده یورو پرداخت کرد.",
      "bound",
      "Sara paid more than ten euros.",
      "Sara paid less than ten euros.",
      "Sara hat mehr als zehn Euro bezahlt.",
      "Sara zahlte weniger als zehn Euro.",
    ],
    [
      "مینا به رضا بلیت داد.",
      "roles",
      "Reza gave Mina a ticket.",
      "Mina gave a ticket to Reza.",
      "Reza gab Mina eine Karte.",
      "Mina gab Reza eine Karte.",
    ],
  ],
  [
    [
      "اگر اتوبوس نرسد، در خانه می‌مانیم.",
      "polarity",
      "If the bus arrives, we'll stay home.",
      "We will stay at home if the bus doesn't arrive.",
      "Wenn der Bus ankommt, bleiben wir zu Hause.",
      "Wir bleiben zu Hause, wenn der Bus nicht ankommt.",
    ],
    [
      "چون هوا خوب بود، به پارک رفتیم.",
      "relation",
      "Although the weather was good, we went to the park.",
      "We went to the park because the weather was nice.",
      "Obwohl das Wetter schön war, gingen wir in den Park.",
      "Wir sind in den Park gegangen, weil das Wetter schön war.",
    ],
    [
      "لازم نیست برای اتاق پول بدهی.",
      "obligation",
      "You mustn't pay for the room.",
      "You don't have to pay for the room.",
      "Du darfst nicht für das Zimmer bezahlen.",
      "Du musst für das Zimmer nicht bezahlen.",
    ],
    [
      "ما احتمالاً تابستان به اتریش می‌رویم.",
      "certainty",
      "We are definitely going to Austria this summer.",
      "We're probably going to Austria in summer.",
      "Wir fahren im Sommer auf jeden Fall nach Österreich.",
      "Im Sommer fahren wir wahrscheinlich nach Österreich.",
    ],
  ],
  [
    [
      "اگر زودتر شروع کنیم، پرواز را از دست نمی‌دهیم.",
      "polarity",
      "If we start earlier, we will miss the flight.",
      "We won't miss the flight if we start earlier.",
      "Wenn wir früher anfangen, verpassen wir den Flug.",
      "Wir verpassen den Flug nicht, wenn wir früher anfangen.",
    ],
    [
      "مدیر از مریم خواست که پیش از نشست مدارک را بفرستد.",
      "roles",
      "Maryam asked the director to send the documents before the meeting.",
      "Maryam was asked by the director to send the documents before the meeting.",
      "Maryam bat die Leiterin, die Unterlagen vor der Sitzung zu schicken.",
      "Maryam wurde von der Leiterin gebeten, die Unterlagen vor der Sitzung zu schicken.",
    ],
    [
      "بعد از اینکه گزارش را فرستادم، به او زنگ زدم.",
      "time",
      "I called him before I sent the report.",
      "I sent the report before I phoned him.",
      "Bevor ich den Bericht schickte, rief ich ihn an.",
      "Ich schickte den Bericht, bevor ich ihn anrief.",
    ],
    [
      "اگر هزینه‌ها کمتر شود، بودجه را افزایش می‌دهیم.",
      "action",
      "If costs fall, we will reduce the budget.",
      "We will increase the budget if costs go down.",
      "Wenn die Kosten sinken, senken wir das Budget.",
      "Wir erhöhen das Budget, wenn die Kosten sinken.",
    ],
  ],
  [
    [
      "اگر زودتر از تغییر برنامه خبر داشتم، بلیت را نمی‌خریدم.",
      "polarity",
      "Had I known about the change earlier, I would have bought the ticket.",
      "If I had known about the change earlier, I wouldn't have bought the ticket.",
      "Hätte ich früher von der Änderung gewusst, hätte ich die Karte gekauft.",
      "Ich hätte die Karte nicht gekauft, wenn ich früher von der Änderung gewusst hätte.",
    ],
    [
      "فقط بعضی از ساکنان با تغییر قانون موافق بودند.",
      "quantifier",
      "Every resident agreed with the change in the law.",
      "Only some residents supported the change in the law.",
      "Alle Bewohner stimmten der Gesetzesänderung zu.",
      "Nur einige Bewohner waren für die Gesetzesänderung.",
    ],
    [
      "اگر فرصت را از دست بدهیم، پروژه را به تعویق می‌اندازیم.",
      "relation",
      "If we postpone the project, we will miss the opportunity.",
      "We will postpone the project if we miss the opportunity.",
      "Wenn wir das Projekt verschieben, verpassen wir die Gelegenheit.",
      "Wir werden das Projekt verschieben, wenn wir die Gelegenheit verpassen.",
    ],
    [
      "تنها اگر دو طرف موافقت کنند، جلسه را لغو می‌کنیم.",
      "condition",
      "We'll cancel the meeting if both parties agree.",
      "We'll cancel the meeting only if both parties agree.",
      "Wir sagen die Sitzung ab, wenn beide Seiten zustimmen.",
      "Wir sagen die Sitzung nur ab, wenn beide Seiten zustimmen.",
    ],
  ],
  [
    [
      "اگر پیش از پایان مهلت به او کمک کرده بودیم، مجبور نمی‌شد درخواست را تکرار کند.",
      "hypothesis",
      "If we help her before the deadline, she will not need to repeat the request.",
      "Had we helped her before the deadline, she would not have needed to ask again.",
      "Wenn wir ihr vor der Frist helfen, wird sie den Antrag nicht wiederholen müssen.",
      "Hätten wir ihr vor Ablauf der Frist geholfen, hätte sie ihren Antrag nicht wiederholen müssen.",
    ],
    [
      "با اینکه نتایج امیدوارکننده‌اند، شاید روش دیگری مؤثرتر باشد.",
      "certainty",
      "Although the results are promising, another approach is undoubtedly more effective.",
      "Another approach might be more effective although the findings are promising.",
      "Obwohl die Ergebnisse vielversprechend sind, ist eine andere Methode zweifellos wirksamer.",
      "Eine andere Methode könnte wirksamer sein, obwohl die Ergebnisse vielversprechend sind.",
    ],
    [
      "هیچ‌یک از اعضای شورا ادعا نکرد که اصلاحات کافی بوده است.",
      "quantifier",
      "Not every council member claimed the reforms were sufficient.",
      "None of the council members claimed the reforms had gone far enough.",
      "Nicht alle Ratsmitglieder behaupteten, die Reformen seien ausreichend gewesen.",
      "Keines der Ratsmitglieder behauptete, die Reformen seien ausreichend gewesen.",
    ],
    [
      "اگرچه زمان کافی داشتیم، نتوانستیم همهٔ مدارک را بررسی کنیم.",
      "polarity",
      "Although we had enough time, we managed to examine all the documents.",
      "We were unable to review all the documents although we had sufficient time.",
      "Obwohl wir genug Zeit hatten, konnten wir sämtliche Unterlagen prüfen.",
      "Obwohl wir genügend Zeit hatten, konnten wir nicht alle Unterlagen prüfen.",
    ],
  ],
];
const fourthGrammar = {
  en: [
    [
      "Their son have an old bike.|have|has",
      "I have a egg for breakfast.|a egg|an egg",
      "She is six year old.|year|years",
    ],
    [
      "We returned in Friday evening.|in Friday|on Friday",
      "She might calls her uncle.|calls|call",
      "I didn't ate lunch.|ate|eat",
    ],
    [
      "We work in Paris since 2021.|work|have worked",
      "He suggested her to read the letter.|her to|that she",
      "She explained me the problem.|explained me the problem|explained the problem to me",
    ],
    [
      "The information are incomplete.|are|is",
      "The difference among these two methods is small.|among|between",
      "I wish I would know more about architecture.|would know|knew",
    ],
    [
      "Not until then they found the cause.|they found|did they find",
      "Rarely they face such a difficult choice.|they face|do they face",
      "Despite of the risks, we proceeded.|Despite of|Despite",
    ],
    [
      "The committee took into account for the long-term consequences.|into account for|into account",
      "No sooner had she spoken when the debate resumed.|when|than",
      "The evidence was scarce. Neverthleess, the panel reached a decision.|Neverthleess|Nevertheless",
    ],
  ],
  de: [
    [
      "Ich möchte eine Fahrrad.|eine Fahrrad|ein Fahrrad",
      "Ich sein noch in Hamburg.|sein|bin",
      "Ich bestelle ein Salat.|ein Salat|einen Salat",
    ],
    [
      "Seit zwei Jahre wohne ich hier.|zwei Jahre|zwei Jahren",
      "Sie wartet seit zehn Minute hier.|Minute|Minuten",
      "Morgen wir fliegen nach Graz.|wir fliegen|fliegen wir",
    ],
    [
      "Sie hat vergessen das Fenster zu öffnen.|vergessen|vergessen,",
      "Weil der Bus spät kommt, wir gehen zu Fuß.|wir gehen|gehen wir",
      "Er glaubt, dass er hat genug Geld.|hat genug Geld|genug Geld hat",
    ],
    [
      "Es ist sinnvoll, alle Daten untersuchen.|Daten untersuchen|Daten zu untersuchen",
      "Die Frau, der dort arbeitet, hat heute frei.|der dort|die dort",
      "Trotz des Schnees, kamen wir pünktlich.|Schnees,|Schnees",
    ],
    [
      "Je sorgfältiger wir lasen, desto wir erkannten mehr.|wir erkannten mehr|mehr erkannten wir",
      "Hätten wir davon gewusst, wir wären zu Hause geblieben.|wir wären|wären wir",
      "Die Maßnahme hängt von die Zustimmung ab.|von die|von der",
    ],
    [
      "Die Quellen, auf denen sich der Artikel bezieht, sind verlässlich.|auf denen|auf die",
      "Wäre sie früher benachrichtigt worden, sie hätte anders reagiert.|sie hätte|hätte sie",
      "Es ist schwierig, diese Entwicklungen bewerten.|Entwicklungen bewerten|Entwicklungen zu bewerten",
    ],
  ],
};
// Final comparison, never used for changing the implementation. All measures
// are exact matches against the named type, including missed cases.
const heldContrasts = [
  [
    [
      "من قهوه می‌نوشم.",
      "polarity",
      "I don't drink coffee.",
      "I drink coffee.",
      "Ich trinke keinen Kaffee.",
      "Ich trinke Kaffee.",
    ],
    [
      "من چهار خواهر دارم.",
      "quantity",
      "I've got three sisters.",
      "I have four sisters.",
      "Ich habe drei Schwestern.",
      "Ich habe vier Schwestern.",
    ],
    [
      "فردا به مدرسه می‌روم.",
      "date",
      "I'm going to school today.",
      "I go to school tomorrow.",
      "Heute gehe ich zur Schule.",
      "Ich gehe morgen zur Schule.",
    ],
  ],
  [
    [
      "لیلا به سارا یک سیب داد.",
      "roles",
      "Sara gave Leila an apple.",
      "Leila gave Sara an apple.",
      "Sara gab Leila einen Apfel.",
      "Leila gab Sara einen Apfel.",
    ],
    [
      "من پیش از صبحانه کار کردم.",
      "time",
      "I worked after breakfast.",
      "Before breakfast I worked.",
      "Ich habe nach dem Frühstück gearbeitet.",
      "Vor dem Frühstück habe ich gearbeitet.",
    ],
    [
      "ما دیشب تلویزیون تماشا نکردیم.",
      "polarity",
      "We watched TV last night.",
      "We didn't watch TV last night.",
      "Wir haben gestern Abend ferngesehen.",
      "Gestern Abend haben wir nicht ferngesehen.",
    ],
  ],
  [
    [
      "اگر باران ببارد، با تو تماس نمی‌گیرم.",
      "polarity",
      "If it rains, I will call you.",
      "I won't phone you if it rains.",
      "Wenn es regnet, rufe ich dich an.",
      "Ich rufe dich nicht an, wenn es regnet.",
    ],
    [
      "ما کمتر از هشت روز در وین ماندیم.",
      "bound",
      "We stayed in Vienna for more than eight days.",
      "We spent fewer than eight days in Vienna.",
      "Wir blieben mehr als acht Tage in Wien.",
      "Wir waren weniger als acht Tage in Wien.",
    ],
    [
      "شاید فردا به بانک بروم.",
      "certainty",
      "I will certainly go to the bank tomorrow.",
      "I may go to the bank tomorrow.",
      "Morgen gehe ich bestimmt zur Bank.",
      "Vielleicht gehe ich morgen zur Bank.",
    ],
  ],
  [
    [
      "چون جلسه لغو شد، به اداره نرفتم.",
      "relation",
      "Although the meeting was cancelled, I didn't go to the office.",
      "I didn't go to the office because the meeting was cancelled.",
      "Obwohl die Sitzung abgesagt wurde, ging ich nicht ins Büro.",
      "Ich ging nicht ins Büro, weil die Sitzung abgesagt wurde.",
    ],
    [
      "لازم نیست برای ورود بلیت بخریم.",
      "obligation",
      "We must not buy tickets to get in.",
      "We needn't buy tickets to get in.",
      "Wir dürfen für den Eintritt keine Karten kaufen.",
      "Wir müssen für den Eintritt keine Karten kaufen.",
    ],
    [
      "فقط اگر درخواست را تأیید کنند، پول را پرداخت می‌کنم.",
      "condition",
      "I'll pay if they approve the application.",
      "I will pay only if the application is approved.",
      "Ich zahle, wenn sie den Antrag genehmigen.",
      "Ich bezahle nur, wenn der Antrag genehmigt wird.",
    ],
  ],
  [
    [
      "اگر سفر را لغو کرده بودیم، فرصت را از دست نمی‌دادیم.",
      "polarity",
      "Had we cancelled the trip, we would have missed the opportunity.",
      "We wouldn't have missed the opportunity if we had cancelled our trip.",
      "Hätten wir die Reise abgesagt, hätten wir die Gelegenheit verpasst.",
      "Wir hätten die Gelegenheit nicht verpasst, wenn wir die Reise abgesagt hätten.",
    ],
    [
      "فقط برخی از نویسندگان این تفسیر را پذیرفتند.",
      "quantifier",
      "All the authors accepted that interpretation.",
      "Only some of the authors accepted this interpretation.",
      "Alle Autoren akzeptierten diese Deutung.",
      "Nur einige Autoren haben diese Deutung akzeptiert.",
    ],
    [
      "اگر تقاضا افزایش یابد، قیمت‌ها کاهش می‌یابد.",
      "relation",
      "If prices fall, demand will rise.",
      "Prices will fall if demand rises.",
      "Wenn die Preise sinken, steigt die Nachfrage.",
      "Die Preise sinken, wenn die Nachfrage steigt.",
    ],
  ],
  [
    [
      "اگر مدارک را پیش از جلسه بررسی کرده بودیم، تصمیم بهتری می‌گرفتیم.",
      "hypothesis",
      "If we review the documents before the meeting, we will make a better decision.",
      "Had we reviewed the documents before the meeting, we would have made a better decision.",
      "Wenn wir die Unterlagen vor der Sitzung prüfen, werden wir eine bessere Entscheidung treffen.",
      "Hätten wir die Unterlagen vor der Sitzung geprüft, hätten wir besser entschieden.",
    ],
    [
      "با اینکه شواهد قطعی نیست، احتمالاً شورا با این تغییر موافقت می‌کند.",
      "certainty",
      "Although the evidence is inconclusive, the council will definitely approve the change.",
      "The council will probably agree to this change although the evidence is inconclusive.",
      "Obwohl die Beweislage unklar ist, stimmt der Rat der Änderung zweifellos zu.",
      "Der Rat dürfte der Änderung zustimmen, obwohl die Beweislage nicht eindeutig ist.",
    ],
    [
      "بعید است که اجرای طرح به تنهایی مشکل را حل کند.",
      "certainty",
      "Implementing the plan alone is certain to resolve the problem.",
      "The plan alone is unlikely to resolve the problem.",
      "Die Umsetzung des Plans allein wird das Problem mit Sicherheit lösen.",
      "Es ist unwahrscheinlich, dass die Umsetzung des Plans allein das Problem löst.",
    ],
  ],
];
const heldGrammar = {
  en: [
    [
      "My neighbour have a cat.|have|has",
      "I need a envelope.|a envelope|an envelope",
    ],
    [
      "She can visits her friend.|visits|visit",
      "We left in Monday morning.|in Monday|on Monday",
    ],
    [
      "They explained me the rules.|me the rules|the rules to me",
      "He suggested them to visit the museum.|them to|that they",
    ],
    [
      "The research are expensive.|are|is",
      "The choice depends of your priorities.|depends of|depends on",
    ],
    [
      "Not until yesterday we saw the original document.|we saw|did we see",
      "Rarely we find such convincing evidence.|we find|do we find",
    ],
    [
      "No sooner had we begun when the chair suspended the talks.|when|than",
      "The report takes into account for the indirect effects.|account for|account",
    ],
  ],
  de: [
    [
      "Ich brauche eine Handy.|eine Handy|ein Handy",
      "Ich sein jetzt in Wien.|sein|bin",
    ],
    [
      "Wir wohnen seit sieben Jahre in Bremen.|Jahre|Jahren",
      "Am Wochenende wir besuchen unsere Eltern.|wir besuchen|besuchen wir",
    ],
    [
      "Ich habe vergessen das Licht zu löschen.|vergessen|vergessen,",
      "Weil die Bahn ausfällt, wir bleiben zu Hause.|wir bleiben|bleiben wir",
    ],
    [
      "Es ist wichtig, alle Anfragen beantworten.|Anfragen beantworten|Anfragen zu beantworten",
      "Trotz der Kälte, gingen wir spazieren.|Kälte,|Kälte",
    ],
    [
      "Je länger wir darüber sprachen, desto wir wussten weniger.|wir wussten weniger|weniger wussten wir",
      "Wäre er rechtzeitig gekommen, er hätte alles erfahren.|er hätte|hätte er",
    ],
    [
      "Die Berichte, auf denen sich der Autor stützt, wurden veröffentlicht.|auf denen|auf die",
      "Hätte sie die Folgen vorhergesehen, sie wäre anders vorgegangen.|sie wäre|wäre sie",
    ],
  ],
};
const rounds = [
  [developmentContrasts, developmentGrammar],
  [secondContrasts, secondGrammar],
  [thirdContrasts, thirdGrammar],
  [fourthContrasts, fourthGrammar],
  [heldContrasts, heldGrammar],
];
const round = [
  "--development",
  "--round-two",
  "--round-three",
  "--round-four",
].findIndex((arg) => process.argv.includes(arg));
const [contrasts, grammar] = rounds[round === -1 ? 4 : round];
const bundle =
  process.argv.slice(2).find((arg) => !arg.startsWith("--")) ||
  new URL("../shared/learning-core/browser/text.js", import.meta.url);
const sandbox = {};
runInNewContext(readFileSync(bundle, "utf8"), sandbox);
for (const language of ["en", "de"]) {
  const base = language === "en" ? 2 : 4;
  function review(response, intendedMeaningFa = "") {
    const r = sandbox.AutomaticityText.buildCorrectionFeedback({
      language,
      response,
      intendedMeaningFa,
      openWriting: true,
      verdict: "not_assessed",
    });
    assert.equal(r.verdict, "not_assessed");
    assert.equal(r.response, response);
    return r;
  }
  const times = [];
  const total = {
    identified: 0,
    falseAlerts: 0,
    exact: 0,
    other: 0,
    cleanChanges: 0,
    anyAlert: 0,
  };
  for (const [i, level] of levels.entries()) {
    const row = {
      ...Object.fromEntries(Object.keys(total).map((k) => [k, 0])),
    };
    for (const [j, test] of contrasts[i].entries()) {
      const [plan, kind] = test;
      const flags = review(test[base], plan).meaningIssues ?? [];
      if (flags.length) row.anyAlert++;
      if (flags.some((f) => f.kind === kind)) row.identified++;
      else
        console.log(
          "miss",
          language,
          level,
          j,
          kind,
          flags.map((f) => f.kind),
        );
      const good = review(test[base + 1], plan);
      if (good.meaningIssues?.length) {
        row.falseAlerts++;
        console.log(
          "unexpected",
          language,
          level,
          j,
          good.meaningIssues.map((f) => f.kind),
        );
      }
    }
    for (const test of grammar[language][i]) {
      const [draft, key] = expand(test);
      const r = review(draft);
      if (r.correction === key) row.exact++;
      else {
        if (r.correction) row.other++;
        console.log("grammar", language, level, draft, "=>", r.correction);
      }
      if (review(key).correction) {
        row.cleanChanges++;
        console.log("control", language, level, key, review(key).correction);
      }
    }
    for (const key of Object.keys(row)) total[key] += row[key];
    console.log("row", language, level, JSON.stringify(row));
  }
  // Warm time for building a full report. Excludes bundle load, DOM, rendering and I/O.
  for (let run = 0; run < 20; run++)
    for (const set of contrasts)
      for (const test of set)
        for (const answer of [test[base], test[base + 1]]) {
          const start = performance.now();
          review(answer, test[0]);
          times.push(performance.now() - start);
        }
  times.sort((a, b) => a - b);
  console.log(
    "total",
    language,
    JSON.stringify({
      ...total,
      pairs: contrasts.flat().length,
      grammarPairs: grammar[language].flat().length,
      timed: times.length,
      p50: times[Math.floor(times.length * 0.5)].toFixed(3),
      p95: times[Math.floor(times.length * 0.95)].toFixed(3),
    }),
  );
}
