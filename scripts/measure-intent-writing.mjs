// Advisory offline writing benchmark. Use Node with an optional path to the
// previous browser bundle. These short authored contrasts are not a CEFR exam.
// Each row holds the intended meaning, the contrast type, then two alternatives
// per language (meaning changed, meaning preserved). No network or user data.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { strict as assert } from "node:assert";
import { levels, expand } from "./measure-local-writing.mjs";
import {
  transferContrasts,
  transferGrammar,
  extensionContrasts,
  extensionGrammar,
  reserveContrasts,
  reserveGrammar,
  followupContrasts,
  followupGrammar,
} from "./transfer-writing-fixtures.mjs";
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
// The .10 final comparison is now a regression suite for .11 (--round-five).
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
// .11 release comparison. Five paired meaning contrasts and three edits per
// level per language. The earlier five rounds are now regression fixtures.
const releaseContrasts = [
  [
    [
      "من شش گربه دارم.",
      "quantity",
      "I have eight cats.",
      "I've got six cats.",
      "Ich habe acht Katzen.",
      "Ich habe sechs Katzen.",
    ],
    [
      "من هر شب تلویزیون نمی‌بینم.",
      "polarity",
      "I watch TV every night.",
      "I don't watch TV every night.",
      "Ich sehe jeden Abend fern.",
      "Ich sehe nicht jeden Abend fern.",
    ],
    [
      "امروز مینا در خانه است.",
      "date",
      "Mina is at home tomorrow.",
      "Mina is home today.",
      "Mina ist morgen zu Hause.",
      "Heute ist Mina zu Hause.",
    ],
    [
      "ما امروز کار می‌کنیم.",
      "polarity",
      "We're not working today.",
      "We are working today.",
      "Wir arbeiten heute nicht.",
      "Heute arbeiten wir.",
    ],
    [
      "من پنجره را باز می‌کنم.",
      "action",
      "I close the window.",
      "I open the window.",
      "Ich schließe das Fenster.",
      "Ich öffne das Fenster.",
    ],
  ],
  [
    [
      "من بعد از صبحانه به ایستگاه رفتم.",
      "time",
      "I went to the station before breakfast.",
      "After breakfast I went to the station.",
      "Ich ging vor dem Frühstück zum Bahnhof.",
      "Nach dem Frühstück ging ich zum Bahnhof.",
    ],
    [
      "ما جمعه تلویزیون تماشا نکردیم.",
      "polarity",
      "We watched television on Friday.",
      "We didn't watch television on Friday.",
      "Wir haben am Freitag ferngesehen.",
      "Am Freitag haben wir nicht ferngesehen.",
    ],
    [
      "مریم به سارا یک عکس داد.",
      "roles",
      "Sara gave Maryam a photo.",
      "Maryam gave a photo to Sara.",
      "Sara gab Maryam ein Foto.",
      "Maryam gab Sara ein Bild.",
    ],
    [
      "ما بیشتر از چهار روز در هامبورگ ماندیم.",
      "bound",
      "We stayed in Hamburg for less than four days.",
      "We stayed in Hamburg for more than four days.",
      "Wir blieben weniger als vier Tage in Hamburg.",
      "Wir blieben mehr als vier Tage in Hamburg.",
    ],
    [
      "او دیروز دو نامه نوشت.",
      "quantity",
      "She wrote three letters yesterday.",
      "Yesterday she wrote two letters.",
      "Sie schrieb gestern drei Briefe.",
      "Gestern hat sie zwei Briefe geschrieben.",
    ],
  ],
  [
    [
      "اگر هوا سرد باشد، تلویزیون تماشا نمی‌کنیم.",
      "polarity",
      "If it's cold, we'll watch TV.",
      "We won't watch TV if it is cold.",
      "Wenn es kalt ist, sehen wir fern.",
      "Wir sehen nicht fern, wenn es kalt ist.",
    ],
    [
      "لازم نیست برای اتوبوس بلیت بگیری.",
      "obligation",
      "You mustn't buy a bus ticket.",
      "You don't need to buy a bus ticket.",
      "Du darfst keine Fahrkarte für den Bus kaufen.",
      "Du musst keine Fahrkarte für den Bus kaufen.",
    ],
    [
      "چون سارا خسته بود، زود به خانه رفت.",
      "relation",
      "Although Sara was tired, she went home early.",
      "Sara went home early because she was tired.",
      "Obwohl Sara müde war, ging sie früh nach Hause.",
      "Sara ging früh nach Hause, weil sie müde war.",
    ],
    [
      "احتمالاً فردا یک فیلم می‌بینیم.",
      "certainty",
      "We will definitely watch a movie tomorrow.",
      "We might watch a film tomorrow.",
      "Wir sehen morgen auf jeden Fall einen Film.",
      "Vielleicht schauen wir morgen einen Film.",
    ],
    [
      "اگر باران نبارد، به موزه می‌رویم.",
      "polarity",
      "We'll go to the museum if it rains.",
      "We'll go to the museum unless it rains.",
      "Wenn es regnet, gehen wir ins Museum.",
      "Wir gehen ins Museum, wenn es nicht regnet.",
    ],
  ],
  [
    [
      "بعید است که پرواز امروز به موقع برسد.",
      "certainty",
      "Today's flight is certain to arrive on time.",
      "It's unlikely that today's flight will arrive on time.",
      "Der heutige Flug wird mit Sicherheit pünktlich ankommen.",
      "Der Flug kommt heute wahrscheinlich nicht pünktlich an.",
    ],
    [
      "فقط اگر رئیس موافقت کند، قرارداد را امضا می‌کنیم.",
      "condition",
      "We'll sign the contract if the director agrees.",
      "We will sign the contract only if the director agrees.",
      "Wir unterschreiben den Vertrag, wenn die Chefin zustimmt.",
      "Wir unterschreiben den Vertrag nur, wenn die Chefin zustimmt.",
    ],
    [
      "بعد از اینکه کار را تمام کردم، تلویزیون تماشا کردم.",
      "time",
      "I watched TV before I finished work.",
      "I finished work before I watched TV.",
      "Ich sah fern, bevor ich die Arbeit beendet hatte.",
      "Ich beendete die Arbeit, bevor ich fernsah.",
    ],
    [
      "معلم از لیلا خواست که جواب را تا فردا بفرستد.",
      "roles",
      "Leila asked the teacher to send the answer by tomorrow.",
      "Leila was asked by the teacher to send the answer by tomorrow.",
      "Leila bat die Lehrerin, die Antwort bis morgen zu schicken.",
      "Leila wurde von der Lehrerin gebeten, die Antwort bis morgen zu senden.",
    ],
    [
      "تا وقتی بلیت نداریم، اجازه نداریم وارد شویم.",
      "obligation",
      "As long as we have no tickets, we don't have to enter.",
      "We must not go in without tickets.",
      "Solange wir keine Karten haben, müssen wir nicht hineingehen.",
      "Ohne Karten dürfen wir nicht hineingehen.",
    ],
  ],
  [
    [
      "اگر فایل را پیش از شروع جلسه ذخیره کرده بودم، اطلاعاتم را از دست نمی‌دادم.",
      "polarity",
      "If I had saved the file before the meeting started, I would have lost my data.",
      "Had I saved the file before the meeting started, I would not have lost my data.",
      "Hätte ich die Datei vor der Sitzung gespeichert, hätte ich meine Daten verloren.",
      "Ich hätte meine Daten nicht verloren, wenn ich die Datei vor der Sitzung gespeichert hätte.",
    ],
    [
      "با اینکه شرکت سود کرده است، بعید است که دستمزدها افزایش پیدا کند.",
      "certainty",
      "Although the company has made a profit, salaries are bound to rise.",
      "Pay is unlikely to rise even though the company has made a profit.",
      "Obwohl das Unternehmen Gewinn gemacht hat, steht fest, dass die Löhne steigen.",
      "Obwohl das Unternehmen Gewinn gemacht hat, ist eine Lohnerhöhung unwahrscheinlich.",
    ],
    [
      "فقط بعضی از متقاضیان شرایط را داشتند.",
      "quantifier",
      "Every applicant met the requirements.",
      "Only some applicants met the requirements.",
      "Keiner der Bewerber erfüllte die Voraussetzungen.",
      "Nur einige Bewerber erfüllten die Voraussetzungen.",
    ],
    [
      "اگر هزینه‌ها افزایش یابد، تولید را کاهش می‌دهند.",
      "relation",
      "If they reduce production, costs will rise.",
      "Production will decrease if costs increase.",
      "Wenn sie die Produktion senken, steigen die Kosten.",
      "Die Produktion wird gesenkt, wenn die Kosten steigen.",
    ],
    [
      "حداکثر پانزده نفر باید در مذاکرات شرکت کنند.",
      "bound",
      "At least fifteen people should take part in the negotiations.",
      "At most fifteen people should take part in the negotiations.",
      "Mindestens fünfzehn Personen sollen an den Verhandlungen teilnehmen.",
      "Höchstens fünfzehn Personen sollen an den Verhandlungen teilnehmen.",
    ],
  ],
  [
    [
      "اگر شرایط ثابت بماند، بعید است که این تغییر به تنهایی مشکل را برطرف کند.",
      "certainty",
      "If conditions remain stable, this change alone is certain to solve the problem.",
      "This change alone is unlikely to solve the problem if conditions remain stable.",
      "Wenn die Bedingungen gleich bleiben, ist es sicher, dass diese Änderung allein das Problem löst.",
      "Wenn die Bedingungen gleich bleiben, ist es unwahrscheinlich, dass die Änderung allein das Problem löst.",
    ],
    [
      "هیچ‌یک از کارشناسان ادعا نکرد که نتیجه قطعی بوده است.",
      "quantifier",
      "Not all the experts claimed the result was conclusive.",
      "None of the experts claimed the result was definitive.",
      "Nicht alle Fachleute behaupteten, das Ergebnis sei endgültig.",
      "Niemand aus dem Expertenteam hielt das Ergebnis für endgültig.",
    ],
    [
      "اگر طرح را بررسی کرده بودیم، خطر را زودتر می‌دیدیم.",
      "hypothesis",
      "If we review the proposal, we will spot the risk earlier.",
      "Had we reviewed the proposal, we would have noticed the risk sooner.",
      "Wenn wir den Entwurf prüfen, werden wir das Risiko früher erkennen.",
      "Hätten wir den Entwurf geprüft, hätten wir das Risiko früher erkannt.",
    ],
    [
      "شواهد موجود لزوماً ثابت نمی‌کند که تصمیم اشتباه بوده است.",
      "certainty",
      "The available evidence conclusively proves that the decision was wrong.",
      "The available evidence does not necessarily prove that the decision was wrong.",
      "Die vorliegenden Belege beweisen zweifelsfrei, dass die Entscheidung falsch war.",
      "Die vorliegenden Belege beweisen nicht zwingend, dass die Entscheidung falsch war.",
    ],
    [
      "با وجود اینکه درآمد افزایش یافت، هزینه‌ها کاهش پیدا نکرد.",
      "polarity",
      "Although revenue rose, costs fell.",
      "Expenses did not decrease although revenue grew.",
      "Obwohl die Einnahmen stiegen, sanken die Kosten.",
      "Obwohl die Einnahmen stiegen, gingen die Kosten nicht zurück.",
    ],
  ],
];
const releaseGrammar = {
  en: [
    [
      "His father have a small car.|have|has",
      "I need a umbrella today.|a umbrella|an umbrella",
      "She is seven year old.|year|years",
    ],
    [
      "We arrived in Tuesday evening.|in Tuesday|on Tuesday",
      "They can buys tickets here.|buys|buy",
      "I didn't had any tea.|had|have",
    ],
    [
      "We live in Madrid since 2017.|live|have lived",
      "She explained them the process.|them the process|the process to them",
      "He suggested me to call the hotel.|me to|that I",
    ],
    [
      "Their software are out of date.|software are|software is",
      "The difference among these two groups remains small.|among|between",
      "We discussed about the project.|discussed about|discussed",
    ],
    [
      "Not until last week we understood the problem.|we understood|did we understand",
      "Seldom they see such convincing evidence.|they see|do they see",
      "The results differ to each other.|differ to|differ from",
    ],
    [
      "No sooner had we spoken when the chair left the room.|when|than",
      "The report took into account for the longer-term risks.|account for|account",
      "Rarely we encounter such a persuasive counterargument.|we encounter|do we encounter",
    ],
  ],
  de: [
    [
      "Ich kaufe eine Fahrrad.|eine Fahrrad|ein Fahrrad",
      "Ich möchte ein Apfel.|ein Apfel|einen Apfel",
      "Ich sein jetzt in Bremen.|sein|bin",
    ],
    [
      "Wir wohnen seit acht Jahre in dieser Stadt.|Jahre|Jahren",
      "Heute wir lernen zusammen.|wir lernen|lernen wir",
      "Am Montag wir fliegen nach Berlin.|wir fliegen|fliegen wir",
    ],
    [
      "Ich habe vergessen die Kerze zu löschen.|vergessen|vergessen,",
      "Er hat vergessen die Fahrkarten mitzunehmen.|vergessen|vergessen,",
      "Weil ich früh aufstehe, ich gehe jetzt ins Bett.|ich gehe|gehe ich",
    ],
    [
      "Wir hatten vergessen den wichtigen Antrag zu unterschreiben.|vergessen|vergessen,",
      "Es ist ratsam, alle Verträge prüfen.|Verträge prüfen|Verträge zu prüfen",
      "Trotz des Lärms, blieben wir im Saal.|Lärms,|Lärms",
    ],
    [
      "Je länger wir suchten, desto wir fanden weniger.|wir fanden weniger|weniger fanden wir",
      "Hätten wir mehr erfahren, wir wären geblieben.|wir wären|wären wir",
      "Die Expertin widersprach die Schlussfolgerung.|die Schlussfolgerung|der Schlussfolgerung",
    ],
    [
      "Die Studien, auf denen sich der Bericht bezieht, sind veraltet.|auf denen|auf die",
      "Wäre sie früher informiert worden, sie hätte anders gehandelt.|sie hätte|hätte sie",
      "Sie hatte vergessen die Beweismittel aufzubewahren.|vergessen|vergessen,",
    ],
  ],
};
// Final .11 sample. Authored after implementation, with both a change
// and a meaning-preserving paraphrase for each plan. Each level gets
// a pair of grammar edits plus clean controls per language.
const finalContrasts = [
  [
    [
      "من دوازده کتاب دارم.",
      "quantity",
      "I have twenty books.",
      "I've got twelve books.",
      "Ich habe zwanzig Bücher.",
      "Ich besitze zwölf Bücher.",
    ],
    [
      "من امروز به اداره نمی‌روم.",
      "polarity",
      "I go to the office today.",
      "Today I'm not going to the office.",
      "Ich gehe heute ins Büro.",
      "Heute gehe ich nicht ins Büro.",
    ],
    [
      "رضا فردا کار می‌کند.",
      "date",
      "Reza is working today.",
      "Reza works tomorrow.",
      "Reza arbeitet heute.",
      "Morgen arbeitet Reza.",
    ],
  ],
  [
    [
      "بعد از صبحانه به دوستم زنگ زدم.",
      "time",
      "I called my friend before breakfast.",
      "After breakfast I phoned my friend.",
      "Ich rief meinen Freund vor dem Frühstück an.",
      "Nach dem Frühstück habe ich meinen Freund angerufen.",
    ],
    [
      "ما دیروز در خانه تلویزیون ندیدیم.",
      "polarity",
      "Yesterday we watched TV at home.",
      "We didn't watch television at home yesterday.",
      "Wir haben gestern zu Hause ferngesehen.",
      "Gestern haben wir zu Hause nicht ferngesehen.",
    ],
    [
      "علی به امیر پول داد.",
      "roles",
      "Amir gave Ali some money.",
      "Ali gave some money to Amir.",
      "Amir gab Ali etwas Geld.",
      "Ali gab Amir etwas Geld.",
    ],
  ],
  [
    [
      "اگر دیر برسیم، با تاکسی می‌رویم.",
      "polarity",
      "If we arrive late, we won't go by taxi.",
      "We'll go by taxi if we arrive late.",
      "Wenn wir spät ankommen, fahren wir nicht mit dem Taxi.",
      "Wir fahren mit dem Taxi, wenn wir spät ankommen.",
    ],
    [
      "باید حداقل سه روز در خانه بمانم.",
      "bound",
      "I need to stay home for at most three days.",
      "I have to stay at home for at least three days.",
      "Ich muss höchstens drei Tage zu Hause bleiben.",
      "Mindestens drei Tage muss ich zu Hause bleiben.",
    ],
    [
      "شاید فردا به نمایشگاه بروم.",
      "certainty",
      "I'll definitely go to the exhibition tomorrow.",
      "I might go to the exhibition tomorrow.",
      "Ich gehe morgen bestimmt zur Ausstellung.",
      "Vielleicht gehe ich morgen zur Ausstellung.",
    ],
  ],
  [
    [
      "بعید است که مریم امشب با ما شام بخورد.",
      "certainty",
      "Maryam is sure to have dinner with us tonight.",
      "Maryam is unlikely to join us for dinner tonight.",
      "Maryam wird heute Abend mit Sicherheit mit uns essen.",
      "Es ist unwahrscheinlich, dass Maryam heute Abend mit uns isst.",
    ],
    [
      "قبل از اینکه نمایش شروع شود، تلویزیون را خاموش کردم.",
      "time",
      "I turned the TV off after the show began.",
      "I switched off the TV before the show started.",
      "Ich habe den Fernseher ausgeschaltet, nachdem die Sendung angefangen hatte.",
      "Bevor die Sendung begann, schaltete ich den Fernseher aus.",
    ],
    [
      "فقط اگر معلم اجازه بدهد، کلاس را ترک می‌کنیم.",
      "condition",
      "We'll leave the class if the teacher gives us permission.",
      "We will leave the classroom only if the teacher allows it.",
      "Wir verlassen den Unterricht, wenn es die Lehrerin erlaubt.",
      "Wir verlassen den Unterricht nur, wenn die Lehrerin es erlaubt.",
    ],
  ],
  [
    [
      "با اینکه مدیر خسته بود، گزارش را بررسی کرد.",
      "polarity",
      "Although the director was tired, she didn't review the report.",
      "She reviewed the report even though she was tired.",
      "Obwohl die Leiterin müde war, hat sie den Bericht nicht geprüft.",
      "Die Leiterin hat den Bericht geprüft, obwohl sie müde war.",
    ],
    [
      "اگر تصمیم را به تعویق می‌انداختیم، فرصت را از دست نمی‌دادیم.",
      "polarity",
      "Had we postponed the decision, we would have missed the opportunity.",
      "We would not have missed the opportunity if we had delayed the decision.",
      "Hätten wir die Entscheidung verschoben, hätten wir die Gelegenheit verpasst.",
      "Wir hätten die Gelegenheit nicht verpasst, wenn wir die Entscheidung verschoben hätten.",
    ],
    [
      "اگر باران ببارد، بعید است که کنسرت برگزار شود.",
      "certainty",
      "If it rains, the concert is guaranteed to take place.",
      "If it rains, it is unlikely that the concert will take place.",
      "Wenn es regnet, steht fest, dass das Konzert stattfindet.",
      "Es ist unwahrscheinlich, dass das Konzert stattfindet, wenn es regnet.",
    ],
  ],
  [
    [
      "این اختلاف لزوماً نشان نمی‌دهد که یکی از دو پژوهش اشتباه است.",
      "certainty",
      "This discrepancy clearly shows that one of the two studies is wrong.",
      "The discrepancy does not necessarily mean that either study is incorrect.",
      "Die Abweichung zeigt eindeutig, dass eine der beiden Studien falsch ist.",
      "Die Abweichung bedeutet nicht zwingend, dass eine der Studien fehlerhaft ist.",
    ],
    [
      "اگر شواهد را قبل از جلسه بررسی کرده بودیم، زودتر تصمیم می‌گرفتیم.",
      "hypothesis",
      "If we examine the evidence before the meeting, we will decide sooner.",
      "Had we examined the evidence before the meeting, we would have decided sooner.",
      "Wenn wir die Belege vor der Sitzung prüfen, werden wir früher entscheiden.",
      "Hätten wir die Belege vor der Sitzung geprüft, hätten wir früher entschieden.",
    ],
    [
      "فقط بعضی از پژوهشگران معتقد بودند که نتایج قابل تعمیم است.",
      "quantifier",
      "All the researchers believed the findings could be generalized.",
      "Only some researchers thought the findings could be generalized.",
      "Alle Forschenden hielten die Ergebnisse für verallgemeinerbar.",
      "Nur einige Forschende meinten, die Ergebnisse seien verallgemeinerbar.",
    ],
  ],
];
const finalGrammar = {
  en: [
    [
      "My friend have a blue bag.|have|has",
      "I want a orange today.|a orange|an orange",
    ],
    [
      "We met in Monday afternoon.|in Monday|on Monday",
      "He might visits the doctor.|visits|visit",
    ],
    [
      "We discussed about our plans.|discussed about|discussed",
      "She explained me the method.|me the method|the method to me",
    ],
    [
      "The evidence are incomplete.|are|is",
      "Their decision depends of the price.|depends of|depends on",
    ],
    [
      "Not until then we understood the impact.|we understood|did we understand",
      "Seldom we encounter this type of objection.|we encounter|do we encounter",
    ],
    [
      "No sooner had we arrived when the negotiations resumed.|when|than",
      "The report takes into account for both direct and indirect costs.|account for|account",
    ],
  ],
  de: [
    [
      "Ich möchte eine Buch.|eine Buch|ein Buch",
      "Ich brauche eine Zimmer.|eine Zimmer|ein Zimmer",
    ],
    [
      "Am Wochenende wir reisen nach Köln.|wir reisen|reisen wir",
      "Sie wohnt seit vier Jahre in Bonn.|Jahre|Jahren",
    ],
    [
      "Ich habe vergessen das Badezimmer zu putzen.|vergessen|vergessen,",
      "Weil es spät ist, wir bleiben zu Hause.|wir bleiben|bleiben wir",
    ],
    [
      "Sie hat vergessen die Fenster abzuschließen.|vergessen|vergessen,",
      "Die Zeugin widersprach die Behauptung.|die Behauptung|der Behauptung",
    ],
    [
      "Je länger wir darüber nachdachten, desto wir verstanden mehr.|wir verstanden mehr|mehr verstanden wir",
      "Trotz des Widerstands, blieben wir ruhig.|Widerstands,|Widerstands",
    ],
    [
      "Die Daten, auf denen sich der Bericht stützt, fehlen.|auf denen|auf die",
      "Hätte er alles berücksichtigt, er hätte anders entschieden.|er hätte|hätte er",
    ],
  ],
};
// Separate cross-level challenge first measured on .11 after the previous
// two suites. Keep the two missed English cases in the full denominator.
const challengeContrasts = [
  [
    [
      "من رادیو را روشن می‌کنم.",
      "action",
      "I turn off the radio.",
      "I switch the radio on.",
      "Ich schalte das Radio aus.",
      "Ich schalte das Radio ein.",
    ],
    [
      "من دو پسر دارم.",
      "quantity",
      "I've got three sons.",
      "I have two sons.",
      "Ich habe drei Söhne.",
      "Ich habe zwei Söhne.",
    ],
  ],
  [
    [
      "من قبل از شام کار می‌کنم.",
      "time",
      "I work after dinner.",
      "Before dinner I work.",
      "Ich arbeite nach dem Abendessen.",
      "Vor dem Abendessen arbeite ich.",
    ],
    [
      "ما دیروز فیلم تماشا نکردیم.",
      "polarity",
      "We watched a movie yesterday.",
      "Yesterday we didn't watch a movie.",
      "Wir haben gestern einen Film gesehen.",
      "Gestern haben wir keinen Film gesehen.",
    ],
  ],
  [
    [
      "بعد از اینکه جلسه شروع شد، گوشی را خاموش کردم.",
      "time",
      "Before the meeting started, I turned off my phone.",
      "I switched my phone off after the meeting began.",
      "Bevor die Sitzung begann, schaltete ich mein Handy aus.",
      "Nach dem Beginn der Sitzung schaltete ich mein Handy aus.",
    ],
    [
      "اگر باران ببارد، به پارک نمی‌رویم.",
      "polarity",
      "If it rains, we'll go to the park.",
      "We're not going to the park if it rains.",
      "Wenn es regnet, gehen wir in den Park.",
      "Wir gehen nicht in den Park, wenn es regnet.",
    ],
  ],
  [
    [
      "بعید است که همهٔ مسافران تا ظهر برسند.",
      "certainty",
      "All the passengers are certain to arrive by noon.",
      "It is unlikely that all the passengers will arrive by noon.",
      "Alle Fahrgäste kommen mit Sicherheit bis zwölf Uhr an.",
      "Es ist unwahrscheinlich, dass alle Reisenden bis Mittag ankommen.",
    ],
    [
      "قبل از اینکه کنسرت شروع شود، رادیو را روشن کردم.",
      "time",
      "I turned the radio on after the concert began.",
      "The concert started after I turned on the radio.",
      "Nachdem das Konzert begonnen hatte, schaltete ich das Radio ein.",
      "Das Konzert begann, nachdem ich das Radio eingeschaltet hatte.",
    ],
  ],
  [
    [
      "اگر اسناد را ذخیره کرده بودم، اطلاعات را از دست نمی‌دادم.",
      "polarity",
      "Had I saved the documents, I would have lost the data.",
      "I would not have lost the data had I saved those documents.",
      "Hätte ich die Dokumente gespeichert, hätte ich die Daten verloren.",
      "Ich hätte die Daten nicht verloren, wenn ich die Dokumente gespeichert hätte.",
    ],
    [
      "فقط اگر هر دو طرف موافقت کنند، جلسه را به تعویق می‌اندازیم.",
      "condition",
      "We will postpone the meeting if both parties agree.",
      "Only if both parties agree will we postpone the meeting.",
      "Wir verschieben das Treffen, wenn beide Seiten zustimmen.",
      "Nur wenn beide Seiten zustimmen, verschieben wir das Treffen.",
    ],
  ],
  [
    [
      "این همبستگی لزوماً ثابت نمی‌کند که درآمد بیشتر علت رضایت است.",
      "certainty",
      "This correlation clearly proves that a higher income causes satisfaction.",
      "This correlation does not necessarily prove that higher income causes satisfaction.",
      "Diese Korrelation beweist eindeutig, dass ein höheres Einkommen Zufriedenheit verursacht.",
      "Diese Korrelation beweist nicht zwangsläufig, dass ein höheres Einkommen zu Zufriedenheit führt.",
    ],
    [
      "فقط بعضی از اعضای هیئت معتقد بودند که ارزیابی باید تکرار شود.",
      "quantifier",
      "All the panel members believed that the assessment should be repeated.",
      "Only some members of the panel felt that the assessment had to be repeated.",
      "Alle Mitglieder des Gremiums meinten, die Bewertung müsse wiederholt werden.",
      "Nur einige Mitglieder des Gremiums waren der Ansicht, die Bewertung müsse wiederholt werden.",
    ],
  ],
];
const challengeGrammar = {
  en: [
    ["My brother have two tickets.|have|has"],
    ["She can speaks three languages.|speaks|speak"],
    ["They discussed about their holiday plans.|discussed about|discussed"],
    ["This evidence are consistent with the theory.|are|is"],
    [
      "Rarely we encounter such detailed criticism.|we encounter|do we encounter",
    ],
    ["No sooner had the review begun when a new objection emerged.|when|than"],
  ],
  de: [
    ["Ich kaufe eine Buch.|eine Buch|ein Buch"],
    ["Er wohnt seit sechs Jahre in Leipzig.|Jahre|Jahren"],
    ["Ich habe vergessen die Tür abzuschließen.|vergessen|vergessen,"],
    [
      "Wir haben vergessen den neuen Termin zu bestätigen.|vergessen|vergessen,",
    ],
    [
      "Die Gutachterin widersprach die Darstellung.|die Darstellung|der Darstellung",
    ],
    [
      "Die Berichte, auf denen sich der Beschluss stützt, sind lückenhaft.|auf denen|auf die",
    ],
  ],
};
// .13 first evaluation. Keep the correct alternatives and the original failures.
// The labels describe the exercise, not a validated language assessment.
const trialContrasts = [
  [
    [
      "من چهار بلیت دارم.",
      "quantity",
      "I've got five tickets.",
      "I have four tickets.",
      "Ich habe fünf Fahrkarten.",
      "Ich habe vier Fahrkarten.",
    ],
    [
      "ما امروز در کتابخانه کار نمی‌کنیم.",
      "polarity",
      "We work at the library today.",
      "Today we are not working at the library.",
      "Wir arbeiten heute in der Bibliothek.",
      "Heute arbeiten wir nicht in der Bibliothek.",
    ],
    [
      "من چراغ را خاموش می‌کنم.",
      "action",
      "I switch the lamp on.",
      "I turn off the light.",
      "Ich schalte die Lampe ein.",
      "Ich schalte das Licht aus.",
    ],
  ],
  [
    [
      "بعد از ناهار به خواهرم زنگ زدم.",
      "time",
      "I called my sister before lunch.",
      "I phoned my sister after lunch.",
      "Ich habe meine Schwester vor dem Mittagessen angerufen.",
      "Nach dem Mittagessen rief ich meine Schwester an.",
    ],
    [
      "سارا دیروز برای ما کار کرد.",
      "date",
      "Sara is working for us today.",
      "Sara worked for us yesterday.",
      "Sara arbeitet heute für uns.",
      "Gestern hat Sara für uns gearbeitet.",
    ],
    [
      "ما دیشب اخبار را تماشا نکردیم.",
      "polarity",
      "Last night we watched the news.",
      "We didn't watch the news last night.",
      "Wir haben gestern Abend die Nachrichten gesehen.",
      "Gestern Abend haben wir die Nachrichten nicht gesehen.",
    ],
  ],
  [
    [
      "اگر باران ببارد، گردش را لغو نمی‌کنیم.",
      "polarity",
      "If it rains, we will cancel the outing.",
      "We won't cancel our outing if it rains.",
      "Wenn es regnet, sagen wir den Ausflug ab.",
      "Wir sagen den Ausflug nicht ab, wenn es regnet.",
    ],
    [
      "پیش از اینکه فیلم شروع شود، تلفن را خاموش کردم.",
      "time",
      "I turned off my phone after the film began.",
      "I turned my phone off before the film started.",
      "Nachdem der Film begonnen hatte, schaltete ich mein Handy aus.",
      "Der Film begann, nachdem ich mein Handy ausgeschaltet hatte.",
    ],
    [
      "برای این پروژه دست‌کم پنج روز لازم داریم.",
      "bound",
      "We need at most five days for this project.",
      "We need at least five days for this project.",
      "Für dieses Projekt brauchen wir höchstens fünf Tage.",
      "Für das Projekt brauchen wir mindestens fünf Tage.",
    ],
  ],
  [
    [
      "فقط اگر هزینه کاهش پیدا کند، پیشنهاد را می‌پذیریم.",
      "condition",
      "We'll accept the proposal if the cost falls.",
      "Only if the cost falls will we accept the proposal.",
      "Wir nehmen das Angebot an, wenn die Kosten sinken.",
      "Wir nehmen das Angebot nur an, wenn die Kosten sinken.",
    ],
    [
      "اگر پرواز لغو شود، بعید است به موقع برسیم.",
      "certainty",
      "If the flight is cancelled, we are certain to arrive on time.",
      "If the flight is cancelled, we are unlikely to arrive on time.",
      "Wenn der Flug ausfällt, kommen wir mit Sicherheit pünktlich an.",
      "Wenn der Flug ausfällt, ist es unwahrscheinlich, dass wir pünktlich ankommen.",
    ],
    [
      "اگرچه وقت کمی داشتیم، مدارک را بررسی کردیم.",
      "polarity",
      "Although we had little time, we did not review the documents.",
      "We reviewed the documents even though we had little time.",
      "Obwohl wir wenig Zeit hatten, haben wir die Unterlagen nicht geprüft.",
      "Wir prüften die Unterlagen, obwohl wir wenig Zeit hatten.",
    ],
  ],
  [
    [
      "اگر قرارداد را به موقع فرستاده بودیم، فرصت را از دست نمی‌دادیم.",
      "polarity",
      "Had we sent the contract in time, we would have lost the opportunity.",
      "We would not have missed the opportunity if we had sent the contract in time.",
      "Hätten wir den Vertrag rechtzeitig geschickt, hätten wir die Gelegenheit verpasst.",
      "Wir hätten die Gelegenheit nicht verpasst, wenn wir den Vertrag rechtzeitig geschickt hätten.",
    ],
    [
      "بعید است که یک مصاحبه به تنهایی برای تصمیم‌گیری کافی باشد.",
      "certainty",
      "One interview alone is guaranteed to be sufficient for a decision.",
      "A single interview is unlikely to suffice for a decision.",
      "Ein einziges Gespräch reicht mit Sicherheit für eine Entscheidung aus.",
      "Ein einziges Gespräch dürfte für eine Entscheidung kaum ausreichen.",
    ],
    [
      "فقط برخی از مهمانان فکر می‌کردند که سخنرانی مفید بوده است.",
      "quantifier",
      "All the guests thought the talk had been useful.",
      "Only some of the guests considered the talk useful.",
      "Alle Gäste fanden den Vortrag hilfreich.",
      "Nur einige Gäste hielten den Vortrag für hilfreich.",
    ],
  ],
  [
    [
      "این تغییر لزوماً ثابت نمی‌کند که شیوهٔ جدید منصفانه‌تر است.",
      "certainty",
      "This change clearly proves that the new procedure is fairer.",
      "This change does not necessarily prove that the new procedure is fairer.",
      "Diese Änderung beweist eindeutig, dass das neue Verfahren gerechter ist.",
      "Diese Änderung beweist nicht unbedingt, dass das neue Verfahren fairer ist.",
    ],
    [
      "اگر پژوهشگران گزارش را قبل از انتشار بررسی کرده بودند، خطا را پیدا می‌کردند.",
      "hypothesis",
      "If the researchers review the report before publication, they will find the error.",
      "Had the researchers reviewed the report before publication, they would have found the error.",
      "Wenn die Forschenden den Bericht vor der Veröffentlichung prüfen, werden sie den Fehler finden.",
      "Hätten die Forschenden den Bericht vor der Veröffentlichung geprüft, hätten sie den Fehler gefunden.",
    ],
    [
      "هیچ‌یک از داوران نگفتند که نتیجه قابل اعتماد است.",
      "quantifier",
      "All the reviewers said the result was reliable.",
      "None of the reviewers said the result was reliable.",
      "Alle Gutachter sagten, das Ergebnis sei verlässlich.",
      "Keiner der Gutachter sagte, das Ergebnis sei zuverlässig.",
    ],
  ],
];
const trialGrammar = {
  en: [
    [
      "My friend have a new camera.|have|has",
      "I want a apple for lunch.|a apple|an apple",
      "He can reads a short story.|reads|read",
    ],
    [
      "They arrived in Thursday morning.|in Thursday|on Thursday",
      "She might calls us after lunch.|calls|call",
      "We discussed about our tickets.|discussed about|discussed",
    ],
    [
      "They explained me the procedure.|me the procedure|the procedure to me",
      "He suggested me to study at home.|me to|that I",
      "Despite of the traffic, we arrived on time.|Despite of|Despite",
    ],
    [
      "She insisted that he submits the application in person.|submits|submit",
      "The teacher insists that she signs the form by Friday.|signs|sign",
      "The outcome depends of their response.|depends of|depends on",
    ],
    [
      "Not until then they understood the significance of the results.|they understood|did they understand",
      "The estimate was conservative. Neverth eless, we requested a review.|Neverth eless|Nevertheless",
      "Seldom they observe such a marked contrast.|they observe|do they observe",
    ],
    [
      "No sooner had the hearing begun when the chair requested a recess.|when|than",
      "The underlying assumption was weak. Consequent ly, the inference remained tentative.|Consequent ly|Consequently",
      "The proposal takes into account for the long-term implications of the decision.|account for|account",
    ],
  ],
  de: [
    [
      "Ich brauche eine Buch für die Schule.|eine Buch|ein Buch",
      "Ich brauche eine Fahrrad für den Weg zur Schule.|eine Fahrrad|ein Fahrrad",
      "Ich sein jetzt in Hamburg.|sein|bin",
    ],
    [
      "Am Montag wir fahren nach Dresden.|wir fahren|fahren wir",
      "Sie wohnt seit sieben Jahre in Mainz.|Jahre|Jahren",
      "Heute wir schreiben eine Karte.|wir schreiben|schreiben wir",
    ],
    [
      "Wir haben vergessen den Herd auszuschalten.|vergessen|vergessen,",
      "Weil es regnet, wir bleiben im Café.|wir bleiben|bleiben wir",
      "Ich hoffe, dass er hat morgen Zeit.|hat morgen Zeit|morgen Zeit hat",
    ],
    [
      "Sie hatte vergessen die Rechnung zu überweisen.|vergessen|vergessen,",
      "Der Anwalt widersprach die Aussage.|die Aussage|der Aussage",
      "Trotz des Regens, blieben wir auf der Terrasse.|Regens,|Regens",
    ],
    [
      "Je länger wir darüber sprachen, desto wir erkannten mehr.|wir erkannten mehr|mehr erkannten wir",
      "Hätten wir den Vertrag gelesen, wir hätten früher reagiert.|wir hätten|hätten wir",
      "Die Zeugin widersprach die Interpretation.|die Interpretation|der Interpretation",
    ],
    [
      "Die Annahmen, auf denen sich der Bericht stützt, sind umstritten.|auf denen|auf die",
      "Wäre sie früher eingeladen worden, sie hätte an der Verhandlung teilgenommen.|sie hätte|hätte sie",
      "Der Bericht, auf dem sich die Studie bezieht, wurde zurückgezogen.|auf dem|auf den",
    ],
  ],
};
// Independently written final check for .13, two meaning pairs and two
// writing pairs per level in each language. Report the first run separately.
const checkContrasts = [
  [
    [
      "او سه فرزند دارد.",
      "quantity",
      "She has four children.",
      "She has three children.",
      "Sie hat vier Kinder.",
      "Sie hat drei Kinder.",
    ],
    [
      "من امروز به موزه نمی‌روم.",
      "polarity",
      "I am going to the museum today.",
      "I'm not going to the museum today.",
      "Ich gehe heute ins Museum.",
      "Heute gehe ich nicht ins Museum.",
    ],
  ],
  [
    [
      "بعد از صبحانه به پدرم تلفن کردم.",
      "time",
      "I phoned my father before breakfast.",
      "I called my father after breakfast.",
      "Ich rief meinen Vater vor dem Frühstück an.",
      "Nach dem Frühstück habe ich meinen Vater angerufen.",
    ],
    [
      "ما دیروز در خانه سریال تماشا نکردیم.",
      "polarity",
      "Yesterday we watched a series at home.",
      "Yesterday we didn't watch a series at home.",
      "Wir haben gestern zu Hause eine Serie gesehen.",
      "Wir haben gestern zu Hause keine Serie gesehen.",
    ],
  ],
  [
    [
      "برای آماده کردن این نمایش حداقل دو هفته لازم داریم.",
      "bound",
      "We need at most two weeks to prepare this show.",
      "To prepare the show we need at least two weeks.",
      "Wir brauchen höchstens zwei Wochen, um diese Aufführung vorzubereiten.",
      "Wir brauchen mindestens zwei Wochen, um diese Aufführung vorzubereiten.",
    ],
    [
      "قبل از اینکه نمایش شروع شود، تلفن همراهم را خاموش کردم.",
      "time",
      "I switched my phone off after the performance began.",
      "The performance started after I turned off my phone.",
      "Ich habe mein Handy ausgeschaltet, nachdem die Vorstellung begonnen hatte.",
      "Bevor die Vorstellung begann, schaltete ich mein Handy aus.",
    ],
  ],
  [
    [
      "فقط اگر قیمت پایین بیاید، سفارش را تأیید می‌کنیم.",
      "condition",
      "We'll confirm the order if the price falls.",
      "We'll confirm the order only if the price falls.",
      "Wir bestätigen die Bestellung, wenn der Preis sinkt.",
      "Wir bestätigen die Bestellung nur, wenn der Preis sinkt.",
    ],
    [
      "با اینکه فرصت کافی داشتند، قرارداد را بررسی نکردند.",
      "polarity",
      "Although they had enough time, they reviewed the contract.",
      "They didn't review the contract although they had enough time.",
      "Obwohl sie genug Zeit hatten, haben sie den Vertrag geprüft.",
      "Sie haben den Vertrag nicht geprüft, obwohl sie genug Zeit hatten.",
    ],
  ],
  [
    [
      "اگر گزارش را پیش از جلسه خوانده بودم، اشتباه را پیدا می‌کردم.",
      "hypothesis",
      "If I read the report before the meeting, I will find the mistake.",
      "Had I read the report before the meeting, I would have found the mistake.",
      "Wenn ich den Bericht vor der Sitzung lese, werde ich den Fehler finden.",
      "Hätte ich den Bericht vor der Sitzung gelesen, hätte ich den Fehler gefunden.",
    ],
    [
      "فقط بعضی از ساکنان فکر می‌کردند که ساخت پل ضروری است.",
      "quantifier",
      "All the residents thought it was essential to build the bridge.",
      "Only some residents considered the bridge necessary.",
      "Alle Anwohner hielten den Bau der Brücke für notwendig.",
      "Nur einige Anwohner meinten, der Bau der Brücke sei notwendig.",
    ],
  ],
  [
    [
      "بعید است که یک تغییر کوچک به تنهایی اختلاف میان دو گروه را از بین ببرد.",
      "certainty",
      "A minor change alone is certain to eliminate the discrepancy between the two groups.",
      "A minor change alone is unlikely to eliminate the gap between the two groups.",
      "Eine kleine Änderung allein wird den Unterschied zwischen den beiden Gruppen mit Sicherheit beseitigen.",
      "Es ist unwahrscheinlich, dass eine kleine Änderung allein den Unterschied zwischen den beiden Gruppen beseitigt.",
    ],
    [
      "این تفاوت لزوماً نشان نمی‌دهد که یکی از دو روش از دیگری بهتر است.",
      "certainty",
      "This difference clearly shows that one of the methods is superior to the other.",
      "This difference doesn't necessarily mean one method is better than the other.",
      "Dieser Unterschied zeigt eindeutig, dass eine Methode der anderen überlegen ist.",
      "Der Unterschied bedeutet nicht zwangsläufig, dass eine Methode besser ist als die andere.",
    ],
  ],
];
const checkGrammar = {
  en: [
    [
      "My brother have a small garden.|have|has",
      "I want a orange for my sister.|a orange|an orange",
    ],
    [
      "We arrived in Friday evening.|in Friday|on Friday",
      "He can brings the chairs tomorrow.|brings|bring",
    ],
    [
      "He explained me the reason.|me the reason|the reason to me",
      "We discussed about the changes after lunch.|discussed about|discussed",
    ],
    [
      "They insisted that she sends the signed copy immediately.|sends|send",
      "The judge insisted that he appears in person at the hearing.|appears|appear",
    ],
    [
      "Seldom we see such careful analysis in an initial report.|we see|do we see",
      "The costs had doubled. Neverthe less, the board decided to proceed.|Neverthe less|Nevertheless",
    ],
    [
      "No sooner had the debate ended when the chair called for a second vote.|when|than",
      "The authors acknowledged the limitations. Furtherm ore, they published the raw data.|Furtherm ore|Furthermore",
    ],
  ],
  de: [
    [
      "Ich kaufe eine Heft für die Schule.|eine Heft|ein Heft",
      "Ich möchte eine Geschenk für meinen Vater.|eine Geschenk|ein Geschenk",
    ],
    [
      "Heute wir fahren mit dem Bus.|wir fahren|fahren wir",
      "Wir wohnen seit neun Jahre in München.|Jahre|Jahren",
    ],
    [
      "Ich glaube, dass sie hat heute Zeit.|hat heute Zeit|heute Zeit hat",
      "Er hat vergessen die Tasche mitzunehmen.|vergessen|vergessen,",
    ],
    [
      "Die Vertreterin widersprach die Empfehlung.|die Empfehlung|der Empfehlung",
      "Trotz des Zeitdrucks, arbeiteten wir sorgfältig.|Zeitdrucks,|Zeitdrucks",
    ],
    [
      "Der Plan, auf dem sich der Vorschlag bezieht, wurde verworfen.|auf dem|auf den",
      "Je länger wir darüber diskutierten, desto wir verstanden weniger.|wir verstanden weniger|weniger verstanden wir",
    ],
    [
      "Die Quellen, auf denen sich der Artikel stützt, fehlen im Verzeichnis.|auf denen|auf die",
      "Hätte er die Folgen berücksichtigt, er hätte dem Vorschlag widersprochen.|er hätte|hätte er",
    ],
  ],
};
// Written after freezing the .13 corrections. One additional meaning pair
// and one writing pair per language and level, separate from the two reruns.
const validationContrasts = [
  [
    [
      "امروز به پارک نمی‌روم.",
      "polarity",
      "I'm going to the park today.",
      "Today I'm not going to the park.",
      "Heute gehe ich in den Park.",
      "Ich gehe heute nicht in den Park.",
    ],
  ],
  [
    [
      "پدرم بعد از شام کار می‌کند.",
      "time",
      "My father works before dinner.",
      "My dad works after dinner.",
      "Mein Vater arbeitet vor dem Abendessen.",
      "Nach dem Abendessen arbeitet mein Vater.",
    ],
  ],
  [
    [
      "پس از اینکه جلسه شروع شد، تلفن همراه را روشن کردم.",
      "time",
      "I switched on my phone before the meeting started.",
      "After the meeting started, I turned on my phone.",
      "Bevor die Besprechung begann, schaltete ich mein Handy ein.",
      "Ich habe mein Handy eingeschaltet, nachdem die Besprechung begonnen hatte.",
    ],
  ],
  [
    [
      "فقط اگر هزینهٔ اجاره کاهش پیدا کند، اینجا می‌مانیم.",
      "condition",
      "We'll stay here if the rent falls.",
      "We will stay here only if the rent falls.",
      "Wir bleiben hier, wenn die Miete sinkt.",
      "Nur wenn die Miete sinkt, bleiben wir hier.",
    ],
  ],
  [
    [
      "اگر قرارداد را پیش از سفر خوانده بودی، زودتر تصمیم می‌گرفتی.",
      "hypothesis",
      "If you read the contract before the trip, you will decide sooner.",
      "If you had read the contract before the trip, you would have made up your mind sooner.",
      "Wenn du den Vertrag vor der Reise liest, wirst du dich früher entscheiden.",
      "Hättest du den Vertrag vor der Reise gelesen, hättest du dich früher entschieden.",
    ],
  ],
  [
    [
      "این نتیجه لزوماً ثابت نمی‌کند که علت اصلی نابرابری از بین رفته است.",
      "certainty",
      "This finding clearly proves that the underlying cause of inequality has disappeared.",
      "This finding does not necessarily prove that the underlying cause of inequality has disappeared.",
      "Dieses Ergebnis beweist eindeutig, dass die eigentliche Ursache der Ungleichheit verschwunden ist.",
      "Dieses Ergebnis beweist nicht zwingend, dass die Hauptursache der Ungleichheit beseitigt ist.",
    ],
  ],
];
const validationGrammar = {
  en: [
    ["My brother have two bicycles.|have|has"],
    ["They arrived in Wednesday evening.|in Wednesday|on Wednesday"],
    ["She explained us the decision.|us the decision|the decision to us"],
    ["The manager insists that he brings the receipt in person.|brings|bring"],
    [
      "The committee insisted that she finishes the review by noon.|finishes|finish",
    ],
    [
      "The analysis was thorough. Nevertheles s, the conclusions warrant further scrutiny.|Nevertheles s|Nevertheless",
    ],
  ],
  de: [
    ["Ich kaufe eine Ticket für das Konzert.|eine Ticket|ein Ticket"],
    ["Am Wochenende wir fahren nach Aachen.|wir fahren|fahren wir"],
    [
      "Ich denke, dass er hat morgen genug Zeit.|hat morgen genug Zeit|morgen genug Zeit hat",
    ],
    ["Trotz der Kälte, arbeiteten sie im Freien.|Kälte,|Kälte"],
    [
      "Der Vorschlag, auf dem sich der Ausschuss bezieht, wird noch diskutiert.|auf dem|auf den",
    ],
    [
      "Die Belege, auf denen sich der Antrag stützt, wurden inzwischen veröffentlicht.|auf denen|auf die",
    ],
  ],
};
// Use --strict to fail on a missed target or an altered control.
const rounds = [
  [developmentContrasts, developmentGrammar],
  [secondContrasts, secondGrammar],
  [thirdContrasts, thirdGrammar],
  [fourthContrasts, fourthGrammar],
  [heldContrasts, heldGrammar],
  [releaseContrasts, releaseGrammar],
  [finalContrasts, finalGrammar],
  [challengeContrasts, challengeGrammar],
  [trialContrasts, trialGrammar],
  [checkContrasts, checkGrammar],
  [transferContrasts, transferGrammar],
  [extensionContrasts, extensionGrammar],
  [reserveContrasts, reserveGrammar],
  [followupContrasts, followupGrammar],
  [validationContrasts, validationGrammar],
];
const round = [
  "--development",
  "--round-two",
  "--round-three",
  "--round-four",
  "--round-five",
  "--round-six",
  "--round-seven",
  "--round-eight",
  "--round-nine",
  "--round-ten",
  "--transfer",
  "--contrast",
  "--reserve",
  "--followup",
].findIndex((arg) => process.argv.includes(arg));
const [contrasts, grammar] = rounds[round === -1 ? rounds.length - 1 : round];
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
      const [text, from] = test.split("|");
      assert.equal(
        text.indexOf(from),
        text.lastIndexOf(from),
        "Ambiguous edit target: " + test,
      );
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
  if (
    process.argv.includes("--strict") &&
    (total.identified !== contrasts.flat().length ||
      total.exact !== grammar[language].flat().length ||
      total.falseAlerts ||
      total.cleanChanges)
  )
    process.exitCode = 1;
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
