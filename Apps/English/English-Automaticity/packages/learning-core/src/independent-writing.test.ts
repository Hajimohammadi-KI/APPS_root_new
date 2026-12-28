// Original letters, everyday situations and essays. The optional fourth
// column is another valid wording. Do not silently force that interpretation
// (e.g. a different scope for 'the' or a stylistic change to German Nachfeld).
import { expect, test } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";

// A reference may express a different scope or register. Keep the
// justified edits and display the alternative outside the error list.
for (const [language, response, retained, kind, example] of [
  [
    "en",
    "In my opinion the public transport should be more cheaper and more reliable.",
    "In my opinion, the public transport should be cheaper and more reliable.",
    "meaning",
    "Public transport",
  ],
  [
    "en",
    "Some people believe that the money are the most important thing in life.",
    "Some people believe that the money is the most important thing in life.",
    "meaning",
    "Money",
  ],
  [
    "en",
    "I agree with you that the government should invest more money on the education.",
    "I agree with you that the government should invest more money in the education.",
    "meaning",
    "Education",
  ],
  [
    "en",
    "The article describe the advantages and disadvantages of work from home.",
    "The article describes the advantages and disadvantages of work from home.",
    "style",
    "working from home",
  ],
  [
    "de",
    "Ich schreibe Ihnen weil ich mich für den Kurs interessiere und mehr Informationen brauche über die Prüfung.",
    "Ich schreibe Ihnen, weil ich mich für den Kurs interessiere und mehr Informationen brauche über die Prüfung.",
    "style",
    "Informationen über",
  ],
  [
    "de",
    "Weil ich gestern krank war ich konnte nicht zu die Arbeit gehen.",
    "Weil ich gestern krank war, konnte ich nicht zu der Arbeit gehen.",
    "style",
    "zur Arbeit",
  ],
  [
    "de",
    "Ein Vorteil ist das man von zu Hause arbeiten kann und keine Zeit verliert im Verkehr.",
    "Ein Vorteil ist, dass man von zu Hause arbeiten kann und keine Zeit verliert im Verkehr.",
    "style",
    "im Verkehr",
  ],
] as const) {
  test("writing choices / " + language + " / " + response, () => {
    const messages = new Set<string>();
    for (const supportLanguage of ["fa", "en", "de"] as const) {
      const f = buildCorrectionFeedback({
        language,
        response,
        openWriting: true,
        verdict: "not_assessed",
        supportLanguage,
      });
      expect(f.response).toBe(response);
      expect(f.correction).toBe(retained);
      expect(f.verdict).toBe("not_assessed");
      expect(f.usageNote?.kind).toBe(kind);
      expect(f.usageNote?.example).toContain(example);
      expect(renderCorrectionFeedback(f)).toContain(
        'data-usage-note="' + kind + '"',
      );
      messages.add(f.usageNote!.message);
      // A retry can still include the intentional choice. Do not mark
      // any part of that choice as a further grammar error.
      const again = buildCorrectionFeedback({
        language,
        response: retained,
        openWriting: true,
        verdict: "not_assessed",
        supportLanguage,
      });
      expect(again.correction).toBeNull();
      expect(again.points).toHaveLength(0);
    }
    expect(messages.size).toBe(3);
  });
}

// Identified referents and existing emphasis must stay outside the optional prompt.
for (const [language, response] of [
  ["en", "The money we raised is in the bank."],
  ["en", "The education she received helped her find a job."],
  ["en", "The public transport in Berlin is reliable."],
  ["en", "I work from home on Fridays."],
  ["de", "Ich fahre zu der Arbeit, die ich gestern begonnen habe."],
  ["de", "Wir haben im Verkehr Zeit verloren."],
  ["de", "Ich brauche Informationen über die Prüfung."],
] as const) {
  test("explicit context / " + response, () => {
    const f = buildCorrectionFeedback({
      language,
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage: "fa",
    });
    expect(f.usageNote).toBeUndefined();
    expect(f.points).toHaveLength(0);
    expect(f.correction).toBeNull();
  });
}

const examples = [
  // Learners may fix only one marked place before checking again. Each
  // remaining error must stand on its own. A genuinely ambiguous past or
  // present conditional still needs a question instead of either rewrite.
  [
    "en",
    "Although the team has agreed to proceed the director still insists on reviewing both proposal.",
    "Although the team has agreed to proceed, the director still insists on reviewing both proposals.",
  ],
  [
    "en",
    "Although the team has agreed to proceed the director still insists on reviewing both proposals.",
    "Although the team has agreed to proceed, the director still insists on reviewing both proposals.",
  ],
  [
    "en",
    "Children who lives near the school often go there on foot.",
    "Children who live near the school often go there on foot.",
  ],
  [
    "en",
    "If I had more time I would spend it with my family.",
    "If I had more time, I would spend it with my family.",
  ],
  [
    "en",
    "The author claims that these measures will leads to a reduction in costs.",
    "The author claims that these measures will lead to a reduction in costs.",
  ],
  [
    "de",
    "Seit ich in Deutschland wohne spreche ich jeden Tag deutsch.",
    "Seit ich in Deutschland wohne, spreche ich jeden Tag Deutsch.",
  ],
  [
    "de",
    "Seit ich in Deutschland wohne spreche ich jeden Tag Deutsch.",
    "Seit ich in Deutschland wohne, spreche ich jeden Tag Deutsch.",
  ],
  [
    "de",
    "Die Zahl der Teilnehmer ist gestiegen obwohl es weniger Plätze gab, als wir erwartet haben.",
    "Die Zahl der Teilnehmer ist gestiegen, obwohl es weniger Plätze gab, als wir erwartet haben.",
  ],
  // Both the people and the tool can be responsible for reducing costs.
  // Keep the remaining subject choice with the writer and test both readings.
  [
    "en",
    "They likes it because it saves time and reduce costs.",
    null,
    "They like it because it saves time and reduces costs.",
  ],
  [
    "en",
    "They like it because it saves time and reduce costs.",
    null,
    "They like it because it saves time and reduces costs.",
  ],
  [
    "en",
    "I would like to know when you will arrive and where can I meet you.",
    "I would like to know when you will arrive and where I can meet you.",
  ],
  [
    "de",
    "Hätte ich gewusst dass du kommst, hätte ich einen Kuchen gebacken.",
    "Hätte ich gewusst, dass du kommst, hätte ich einen Kuchen gebacken.",
  ],
  [
    "de",
    "Wir besuchen die Schule morgen. Die Studien zeigt dass die Methode funktioniert. Wenn ich hätte mehr Geld würde ich eine größere Wohnung mieten.",
    "Wir besuchen die Schule morgen. Die Studien zeigen, dass die Methode funktioniert. Wenn ich mehr Geld hätte, würde ich eine größere Wohnung mieten.",
  ],
  [
    "de",
    "Wir besuchen die Schule morgen. Die Studien zeigt dass die Methode funktioniert. Wenn ich hätte mehr Geld, würde ich eine größere Wohnung mieten.",
    "Wir besuchen die Schule morgen. Die Studien zeigen, dass die Methode funktioniert. Wenn ich mehr Geld hätte, würde ich eine größere Wohnung mieten.",
  ],
  [
    "de",
    "Wenn ich hätte mehr Geld, würde ich eine größere Wohnung mieten.",
    "Wenn ich mehr Geld hätte, würde ich eine größere Wohnung mieten.",
  ],
  [
    "de",
    "Falls wir hätten mehr Zeit, wir würden öfter zusammen üben.",
    "Falls wir mehr Zeit hätten, würden wir öfter zusammen üben.",
  ],
  [
    "en",
    "I need to know why she left and when will she come back.",
    "I need to know why she left and when she will come back.",
  ],
  [
    "en",
    "Can you tell us when the class begins and where can we meet?",
    "Can you tell us when the class begins and where we can meet?",
  ],
  [
    "en",
    "If I had more time I would spent it with my family.",
    null,
    "If I had more time, I would spend it with my family.",
  ],
  [
    "en",
    "If I had more time, I would spent it with my family.",
    null,
    "If I had more time, I would spend it with my family.",
  ],
  // Each pair combines errors in more than one place. Keep legitimate collective
  // and informal agreement even when another verb needs an independent change.
  [
    "en",
    "We received your email yesterday. However, the two attachment you mentioned is missing.",
    "We received your email yesterday. However, the two attachments you mentioned are missing.",
  ],
  [
    "en",
    "The number of students who lives abroad have risen significantly.",
    "The number of students who live abroad has risen significantly.",
  ],
  [
    "en",
    "Although the price of tickets have doubled, many people still prefers the train.",
    "Although the price of tickets has doubled, many people still prefer the train.",
  ],
  [
    "en",
    "It depend on whether the company agree to pay for our accommodation.",
    "It depends on whether the company agree to pay for our accommodation.",
    "It depends on whether the company agrees to pay for our accommodation.",
  ],
  [
    "en",
    "Each of the children have to bring two photo to school.",
    "Each of the children has to bring two photos to school.",
  ],
  [
    "en",
    "The woman who live next door work in the library.",
    "The woman who lives next door works in the library.",
  ],
  [
    "en",
    "The man who works in the shop have already sold three bike today.",
    "The man who works in the shop has already sold three bikes today.",
  ],
  [
    "en",
    "I would like to know when will you arrive and where can I meet you.",
    "I would like to know when you will arrive and where I can meet you.",
  ],
  [
    "en",
    "In my opinion, online courses gives students more freedom and allows them to choose their own pace.",
    "In my opinion, online courses give students more freedom and allow them to choose their own pace.",
  ],
  [
    "en",
    "People who lives alone sometimes feels lonely.",
    "People who live alone sometimes feel lonely.",
  ],
  [
    "en",
    "One of my friend live in Berlin, but I have never visited her.",
    "One of my friends lives in Berlin, but I have never visited her.",
  ],
  [
    "en",
    "I am responsible of organising the conference and look forward to meet the speakers.",
    "I am responsible for organising the conference and look forward to meeting the speakers.",
  ],
  [
    "en",
    "I didn't knew that he had already went home.",
    "I didn't know that he had already gone home.",
  ],
  [
    "en",
    "She has wrote to me twice, but I haven't wrote back yet.",
    "She has written to me twice, but I haven't written back yet.",
  ],
  [
    "en",
    "If we had knew about the strike, we would have took the bus.",
    "If we had known about the strike, we would have taken the bus.",
  ],
  [
    "en",
    "I believe that children should spends less time online and should plays more sport.",
    "I believe that children should spend less time online and should play more sport.",
  ],
  [
    "en",
    "I have been looking for a flat since six month.",
    "I have been looking for a flat for six months.",
  ],
  [
    "en",
    "The new rules was introduced last year, but very few people knows about them.",
    "The new rules were introduced last year, but very few people know about them.",
  ],
  [
    "en",
    "Neither of these solutions are perfect. It is important to considers the long-term effects.",
    "Neither of these solutions are perfect. It is important to consider the long-term effects.",
    "Neither of these solutions is perfect. It is important to consider the long-term effects.",
  ],
  [
    "en",
    "Thank you for answer my questions. I would be grateful if you could sends me a copy of the contract.",
    "Thank you for answering my questions. I would be grateful if you could send me a copy of the contract.",
  ],
  [
    "en",
    "There is several reasons why more and more people wants to work from home.",
    "There are several reasons why more and more people want to work from home.",
  ],
  [
    "en",
    "Not only does the new system saves time, but it also reduce costs.",
    "Not only does the new system save time, but it also reduces costs.",
  ],
  [
    "en",
    "The evidence suggest that these measures could of prevented the accident.",
    "The evidence suggests that these measures could have prevented the accident.",
  ],
  [
    "en",
    "Had the report been published earlier, the committee might have came to a different conclusion. The results was available in June.",
    "Had the report been published earlier, the committee might have come to a different conclusion. The results were available in June.",
  ],
  [
    "de",
    "Ich schreibe Ihnen weil ich interessiere mich für Ihren Deutschkurs.",
    "Ich schreibe Ihnen, weil ich mich für Ihren Deutschkurs interessiere.",
  ],
  [
    "de",
    "Könnten Sie mir bitte sagen wann beginnt der Kurs und wie viel kostet er?",
    "Könnten Sie mir bitte sagen, wann der Kurs beginnt und wie viel er kostet?",
  ],
  [
    "de",
    "Ich möchte wissen ob ich kann an dem Kurs teilnehmen.",
    "Ich möchte wissen, ob ich an dem Kurs teilnehmen kann.",
  ],
  [
    "de",
    "Obwohl ich habe wenig Zeit ich möchte weiter Deutsch lernen.",
    "Obwohl ich wenig Zeit habe, möchte ich weiter Deutsch lernen.",
  ],
  [
    "de",
    "Wenn ich hätte mehr Geld würde ich eine größere Wohnung mieten.",
    "Wenn ich mehr Geld hätte, würde ich eine größere Wohnung mieten.",
  ],
  [
    "de",
    "Ich bin der Meinung dass die Regierung muss mehr für die Umwelt tun.",
    "Ich bin der Meinung, dass die Regierung mehr für die Umwelt tun muss.",
  ],
  [
    "de",
    "Es ist wichtig dass die Kinder haben genug Zeit zum Spielen.",
    "Es ist wichtig, dass die Kinder genug Zeit zum Spielen haben.",
  ],
  [
    "de",
    "Meine Freundin hat mir erzählt dass sie hat eine neue Stelle gefunden.",
    "Meine Freundin hat mir erzählt, dass sie eine neue Stelle gefunden hat.",
  ],
  [
    "de",
    "Viele Menschen arbeitet von zu Hause weil sie möchten Zeit sparen.",
    "Viele Menschen arbeiten von zu Hause, weil sie Zeit sparen möchten.",
  ],
  [
    "de",
    "Wir sind mit die neuen Regeln nicht zufrieden weil sie sind zu kompliziert.",
    "Wir sind mit den neuen Regeln nicht zufrieden, weil sie zu kompliziert sind.",
  ],
  [
    "de",
    "Ich habe ein Problem mit meine Wohnung und möchte mit der Vermieter sprechen.",
    "Ich habe ein Problem mit meiner Wohnung und möchte mit dem Vermieter sprechen.",
  ],
  [
    "de",
    "Ich habe gestern mit meine Schwester telefoniert und ihr von mein Problem erzählt.",
    "Ich habe gestern mit meiner Schwester telefoniert und ihr von meinem Problem erzählt.",
  ],
  [
    "de",
    "Ich gehe jeden Tag mit meine Kinder in den Park weil wir haben keinen Garten.",
    "Ich gehe jeden Tag mit meinen Kindern in den Park, weil wir keinen Garten haben.",
  ],
  [
    "de",
    "Ich habe mich für ein Sprachkurs angemeldet weil ich will in Deutschland arbeiten.",
    "Ich habe mich für einen Sprachkurs angemeldet, weil ich in Deutschland arbeiten will.",
  ],
  [
    "de",
    "Die Ergebnisse der Studie zeigt dass viele Menschen mit dem Angebot zufrieden ist.",
    "Die Ergebnisse der Studie zeigen, dass viele Menschen mit dem Angebot zufrieden sind.",
  ],
  [
    "de",
    "Die Frau die neben mir wohnt hat mir geholfen.",
    "Die Frau, die neben mir wohnt, hat mir geholfen.",
  ],
  [
    "de",
    "Die Kinder die in der Stadt leben haben weniger Platz zum Spielen.",
    "Die Kinder, die in der Stadt leben, haben weniger Platz zum Spielen.",
  ],
  [
    "de",
    "Das Buch das du mir empfohlen hast hat mir sehr gut gefallen.",
    "Das Buch, das du mir empfohlen hast, hat mir sehr gut gefallen.",
  ],
  [
    "de",
    "Ich weiß nicht warum er gestern nicht gekommen ist und ob er wird morgen kommen.",
    "Ich weiß nicht, warum er gestern nicht gekommen ist und ob er morgen kommen wird.",
  ],
  [
    "de",
    "Es ist nicht einfach eine Wohnung zu finden die bezahlbar ist.",
    "Es ist nicht einfach, eine Wohnung zu finden, die bezahlbar ist.",
  ],
  [
    "de",
    "Ich freue mich das du kommst und hoffe das du lange bleibst.",
    "Ich freue mich, dass du kommst und hoffe, dass du lange bleibst.",
  ],
  [
    "de",
    "Die Kollegin hat gesagt das sie kann uns helfen.",
    "Die Kollegin hat gesagt, dass sie uns helfen kann.",
  ],
  [
    "de",
    "Die Daten wurde bereits ausgewertet aber die Ergebnisse wurde noch nicht veröffentlicht.",
    "Die Daten wurden bereits ausgewertet, aber die Ergebnisse wurden noch nicht veröffentlicht.",
  ],
  [
    "de",
    "Hätte ich gewusst dass du kommst hätte ich einen Kuchen gebacken.",
    "Hätte ich gewusst, dass du kommst, hätte ich einen Kuchen gebacken.",
  ],
  // Applications and travel.
  [
    "en",
    "I am writing to you becuase I would like to apply to the job you advertised last week.",
    "I am writing to you because I would like to apply for the job you advertised last week.",
  ],
  [
    "en",
    "Could you please tell me how much does the course cost and when does it start?",
    "Could you please tell me how much the course costs and when it starts?",
  ],
  [
    "en",
    "I look forward to hear from you and I hope to recieve an answer soon.",
    "I look forward to hearing from you and I hope to receive an answer soon.",
  ],
  [
    "en",
    "Thank you for send me the informations about your summer courses.",
    "Thank you for sending me the information about your summer courses.",
  ],
  [
    "en",
    "I am very interested on your offer because I want to improve my english.",
    "I am very interested in your offer because I want to improve my English.",
  ],
  [
    "en",
    "I will arrive to London in Monday and stay for three night.",
    "I will arrive in London on Monday and stay for three nights.",
  ],
  [
    "en",
    "I have been living here since three years and my wife work in a hospital.",
    "I have been living here for three years and my wife works in a hospital.",
  ],
  [
    "en",
    "We decided going by train because it was more cheaper than flying.",
    "We decided to go by train because it was cheaper than flying.",
  ],
  // Personal accounts.
  [
    "en",
    "She enjoys to read books and listening music after work.",
    "She enjoys reading books and listening to music after work.",
  ],
  [
    "en",
    "I didn't went to the party because I had to finish my homeworks.",
    "I didn't go to the party because I had to finish my homework.",
  ],
  [
    "en",
    "My parents lives in a small village and they doesn't have a car.",
    "My parents live in a small village and they don't have a car.",
  ],
  [
    "en",
    "I have never saw such a beautiful place. I hope I can visits it again.",
    "I have never seen such a beautiful place. I hope I can visit it again.",
  ],
  [
    "en",
    "Yesterday I have bought a new phone but it doesn't works.",
    "Yesterday I bought a new phone but it doesn't work.",
  ],
  [
    "en",
    "When I arrived to the station the train had already left.",
    "When I arrived at the station, the train had already left.",
  ],
  [
    "en",
    "I'm looking for a accomodation near the city centre and I need some advices.",
    "I'm looking for accommodation near the city centre and I need some advice.",
  ],
  [
    "en",
    "There is many reasons why young people prefers to live in cities.",
    "There are many reasons why young people prefer to live in cities.",
  ],
  // Public life.
  [
    "en",
    "In my opinion the public transport should be more cheaper and more reliable.",
    "In my opinion, the public transport should be cheaper and more reliable.",
    "In my opinion public transport should be cheaper and more reliable.",
  ],
  [
    "en",
    "Many people thinks that children should spent less time on the internet.",
    "Many people think that children should spend less time on the internet.",
  ],
  [
    "en",
    "One of the biggest problem is that there are not enough place for everyone.",
    "One of the biggest problems is that there are not enough places for everyone.",
  ],
  [
    "en",
    "Children who lives near the school often goes there on foot.",
    "Children who live near the school often go there on foot.",
  ],
  [
    "en",
    "Most of students in our class are interested in learn another language.",
    "Most of the students in our class are interested in learning another language.",
  ],
  [
    "en",
    "Nowadays more and more people is using the internet for find a job.",
    "Nowadays more and more people are using the internet to find a job.",
  ],
  [
    "en",
    "Some people believe that the money are the most important thing in life.",
    "Some people believe that the money is the most important thing in life.",
    "Some people believe that money is the most important thing in life.",
  ],
  [
    "en",
    "Despite of the bad weather we managed arriving on time.",
    "Despite the bad weather we managed to arrive on time.",
  ],
  // Conditional and relative clauses.
  [
    "en",
    "I agree with you that the government should invest more money on the education.",
    "I agree with you that the government should invest more money in the education.",
    "I agree with you that the government should invest more money in education.",
  ],
  [
    "en",
    "The number of students who wants to study abroad have increased considerably.",
    "The number of students who want to study abroad has increased considerably.",
  ],
  [
    "en",
    "If I would have more time I would spent it with my family.",
    "If I had more time, I would spend it with my family.",
  ],
  [
    "en",
    "If we had knew about the delay, we would have took a different train.",
    "If we had known about the delay, we would have taken a different train.",
  ],
  [
    "en",
    "I wish I had went to the meeting because I could have spoke to the manager.",
    "I wish I had gone to the meeting because I could have spoken to the manager.",
  ],
  [
    "en",
    "The article describe the advantages and disadvantages of work from home.",
    "The article describes the advantages and disadvantages of work from home.",
    "The article describes the advantages and disadvantages of working from home.",
  ],
  [
    "en",
    "The author claims that this measures will leads to a reduction in costs.",
    "The author claims that these measures will lead to a reduction in costs.",
  ],
  [
    "en",
    "The results of the survey shows that most of the participants was satisfied.",
    "The results of the survey show that most of the participants were satisfied.",
  ],
  // Interpreting reports.
  [
    "en",
    "There has been several attempts to explain why this problems occur.",
    "There have been several attempts to explain why these problems occur.",
  ],
  [
    "en",
    "The main advantage of these two approach is that they can be use together.",
    "The main advantage of these two approaches is that they can be used together.",
  ],
  [
    "en",
    "The evidence suggest that the policy may have lead to higher prices.",
    "The evidence suggests that the policy may have led to higher prices.",
  ],
  [
    "en",
    "Neither of the alternatives are likely to solve both problem.",
    null,
    "Neither of the alternatives is likely to solve both problems.",
  ],
  [
    "en",
    "Although I agree with the author I do not think that his arguments is convincing.",
    "Although I agree with the author, I do not think that his arguments are convincing.",
  ],
  [
    "en",
    "The findings must be interpret with caution because the sample contain only 26 participants.",
    "The findings must be interpreted with caution because the sample contains only 26 participants.",
  ],
  [
    "en",
    "The question is whether these results can be generalised to other country or whether further research are needed.",
    // One country or several: the note under the text asks.
    "The question is whether these results can be generalised to other country or whether further research is needed.",
  ],
  [
    "en",
    "Had the new measures been introduce earlier, some of the problems could have been avoid.",
    "Had the new measures been introduced earlier, some of the problems could have been avoided.",
  ],
  // Formal requests.
  [
    "de",
    "Ich schreibe Ihnen weil ich mich für den Kurs interessiere und mehr Informationen brauche über die Prüfung.",
    "Ich schreibe Ihnen, weil ich mich für den Kurs interessiere und mehr Informationen brauche über die Prüfung.",
    "Ich schreibe Ihnen, weil ich mich für den Kurs interessiere und mehr Informationen über die Prüfung brauche.",
  ],
  [
    "de",
    "Ich habe Ihre Anzeige in der Zeitung gelessen und interessiere mich für einen Praktikum.",
    "Ich habe Ihre Anzeige in der Zeitung gelesen und interessiere mich für ein Praktikum.",
  ],
  [
    "de",
    "Ich möchte gern wissen wann beginnt der Kurs und wie viel kostet er.",
    "Ich möchte gern wissen, wann der Kurs beginnt und wie viel er kostet.",
  ],
  [
    "de",
    "Könnten Sie mir bitte sagen ob es noch freie Plätze gibt und wann kann ich anfangen?",
    "Könnten Sie mir bitte sagen, ob es noch freie Plätze gibt und wann ich anfangen kann?",
  ],
  [
    "de",
    "Ich würde mich freuen wenn Sie mir ein schnelle Antwort schicken könnten.",
    "Ich würde mich freuen, wenn Sie mir eine schnelle Antwort schicken könnten.",
  ],
  [
    "de",
    "Vielen Dank für Ihre Email. Ich möchte mich bei Ihnen für die Verspätung entschuldigen weil mein Zug ausgefallen ist.",
    "Vielen Dank für Ihre E-Mail. Ich möchte mich bei Ihnen für die Verspätung entschuldigen, weil mein Zug ausgefallen ist.",
  ],
  [
    "de",
    "Ich freue mich Sie nächste Woche kennen zu lernen und hoffe dass wir genug Zeit haben.",
    "Ich freue mich, Sie nächste Woche kennen zu lernen, und hoffe, dass wir genug Zeit haben.",
  ],
  [
    "de",
    "Ich wohne seit zwei Jahre in Deutschland und arbeite bei eine Firma in Berlin.",
    "Ich wohne seit zwei Jahren in Deutschland und arbeite bei einer Firma in Berlin.",
  ],
  // Travel and routines.
  [
    "de",
    "Ich bin vor drei Monate nach Deutschland gekommen weil ich hier studieren möchte.",
    "Ich bin vor drei Monaten nach Deutschland gekommen, weil ich hier studieren möchte.",
  ],
  [
    "de",
    "Jeden Morgen ich fahre mit den Bus zur Arbeit.",
    "Jeden Morgen fahre ich mit dem Bus zur Arbeit.",
  ],
  [
    "de",
    "Letzte Woche habe ich mit meine Freunde ein Ausflug gemacht.",
    "Letzte Woche habe ich mit meinen Freunden einen Ausflug gemacht.",
  ],
  [
    "de",
    "Am Wochenende möchte ich mit mein Bruder ins Kino gehen aber er hat keine Zeit.",
    "Am Wochenende möchte ich mit meinem Bruder ins Kino gehen, aber er hat keine Zeit.",
  ],
  [
    "de",
    "Wir haben uns entschieden ein Auto zu kaufen weil wir auf dem Land wohnen.",
    "Wir haben uns entschieden, ein Auto zu kaufen, weil wir auf dem Land wohnen.",
  ],
  [
    "de",
    "Seit ich in Deutschland wohne ich spreche jeden Tag deutsch.",
    "Seit ich in Deutschland wohne, spreche ich jeden Tag Deutsch.",
  ],
  [
    "de",
    "Ich habe gestern meine Freundin angeruft und ihr gesagt dass ich später komme.",
    "Ich habe gestern meine Freundin angerufen und ihr gesagt, dass ich später komme.",
  ],
  [
    "de",
    "Weil ich gestern krank war ich konnte nicht zu die Arbeit gehen.",
    "Weil ich gestern krank war, konnte ich nicht zu der Arbeit gehen.",
    "Weil ich gestern krank war, konnte ich nicht zur Arbeit gehen.",
  ],
  // School and work.
  [
    "de",
    "Die meisten Menschen in meiner Stadt fährt mit dem Auto obwohl die öffentlichen Verkehrsmittel gut sind.",
    "Die meisten Menschen in meiner Stadt fahren mit dem Auto, obwohl die öffentlichen Verkehrsmittel gut sind.",
  ],
  [
    "de",
    "Meiner Meinung nach die Kinder sollen mehr Zeit mit ihre Eltern verbringen.",
    "Meiner Meinung nach sollen die Kinder mehr Zeit mit ihren Eltern verbringen.",
  ],
  [
    "de",
    "Viele Leute glauben das man eine Fremdsprache nur im Ausland lernen können.",
    "Viele Leute glauben, dass man eine Fremdsprache nur im Ausland lernen kann.",
  ],
  [
    "de",
    "Ich denke dass es wichtig ist jeden Tag ein bisschen zu üben.",
    "Ich denke, dass es wichtig ist, jeden Tag ein bisschen zu üben.",
  ],
  [
    "de",
    "Es gibt viele Gründe warum immer mehr Menschen in die Stadt zieht.",
    "Es gibt viele Gründe, warum immer mehr Menschen in die Stadt ziehen.",
  ],
  [
    "de",
    "Ein Vorteil ist das man von zu Hause arbeiten kann und keine Zeit verliert im Verkehr.",
    "Ein Vorteil ist, dass man von zu Hause arbeiten kann und keine Zeit verliert im Verkehr.",
    "Ein Vorteil ist, dass man von zu Hause arbeiten kann und keine Zeit im Verkehr verliert.",
  ],
  [
    "de",
    "Wenn ich mehr Geld hätte ich würde mir ein neues Fahrrad kaufen.",
    "Wenn ich mehr Geld hätte, würde ich mir ein neues Fahrrad kaufen.",
  ],
  [
    "de",
    "Die Kinder die in der Stadt lebt haben weniger Platz zum Spielen.",
    "Die Kinder, die in der Stadt leben, haben weniger Platz zum Spielen.",
  ],
  // Explanations and arguments.
  [
    "de",
    "Es ist schwierig eine gute Wohnung zu finden die nicht zu teuer ist.",
    "Es ist schwierig, eine gute Wohnung zu finden, die nicht zu teuer ist.",
  ],
  [
    "de",
    "Das Problem besteht darin das viele Familien nicht genug Geld hat.",
    "Das Problem besteht darin, dass viele Familien nicht genug Geld haben.",
  ],
  [
    "de",
    "Die Zahl der Menschen die von zu Hause arbeiten sind stark gestiegen.",
    "Die Zahl der Menschen, die von zu Hause arbeiten, ist stark gestiegen.",
  ],
  [
    "de",
    "Die Ergebnisse der Studie zeigt dass der Einfluss der Medien oft unterschätzt wird.",
    "Die Ergebnisse der Studie zeigen, dass der Einfluss der Medien oft unterschätzt wird.",
  ],
  [
    "de",
    "Die Untersuchung kommt zu den Ergebnis das die Maßnahmen nicht ausreichen.",
    "Die Untersuchung kommt zu dem Ergebnis, dass die Maßnahmen nicht ausreichen.",
  ],
  [
    "de",
    "Die Regierung muss sich mit die Frage beschäftigen wie die Kosten gesenkt werden können.",
    "Die Regierung muss sich mit der Frage beschäftigen, wie die Kosten gesenkt werden können.",
  ],
  [
    "de",
    "Immer mehr Menschen legen Wert auf eine gesunde Ernährung weil sie wissen wie wichtig sie ist.",
    "Immer mehr Menschen legen Wert auf eine gesunde Ernährung, weil sie wissen, wie wichtig sie ist.",
  ],
  [
    "de",
    "Je mehr man übt desto einfacher fällt es einem die Sprache zu verstehen.",
    "Je mehr man übt, desto einfacher fällt es einem, die Sprache zu verstehen.",
  ],
  // Claims and conditions.
  [
    "de",
    "Obwohl die Maßnahme sehr teuer ist hat die Regierung beschlossen sie zu verlängern.",
    "Obwohl die Maßnahme sehr teuer ist, hat die Regierung beschlossen, sie zu verlängern.",
  ],
  [
    "de",
    "Die Frage ist ob die Vorteile die Nachteile überwiegt.",
    "Die Frage ist, ob die Vorteile die Nachteile überwiegen.",
  ],
  [
    "de",
    "In dem Artikel wird behauptet dass die Situation sich in den letzten Jahren verschlechtert haben.",
    "In dem Artikel wird behauptet, dass die Situation sich in den letzten Jahren verschlechtert hat.",
  ],
  [
    "de",
    "Es lässt sich nicht ausschließen das die Entscheidung auf falsche Annahmen beruht.",
    "Es lässt sich nicht ausschließen, dass die Entscheidung auf falschen Annahmen beruht.",
  ],
  [
    "de",
    "Die Tatsache das immer mehr Menschen im Ausland studieren zeigen wie wichtig Fremdsprachen sind.",
    "Die Tatsache, dass immer mehr Menschen im Ausland studieren, zeigt, wie wichtig Fremdsprachen sind.",
  ],
  [
    "de",
    "Hätte ich früher gewusst dass die Prüfung so schwer ist hätte ich mich besser vorbereitet.",
    "Hätte ich früher gewusst, dass die Prüfung so schwer ist, hätte ich mich besser vorbereitet.",
  ],
  [
    "de",
    "Die Zahl der Teilnehmer ist gestiegen obwohl es weniger Plätze gab als wir erwartet haben.",
    "Die Zahl der Teilnehmer ist gestiegen, obwohl es weniger Plätze gab, als wir erwartet haben.",
  ],
  [
    "de",
    "Um die Situation zu verbessern müssen weitere Maßnahmen ergriffen werden die allen zugutekommen.",
    "Um die Situation zu verbessern, müssen weitere Maßnahmen ergriffen werden, die allen zugutekommen.",
  ],
] as const;

for (const [language, response, goal, alternate] of examples) {
  const review = (text: string, supportLanguage: "fa" | "en" | "de") =>
    buildCorrectionFeedback({
      language,
      response: text,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage,
    });
  // Require an explicit clarification when register or meaning is ambiguous.
  test("independent writing / " + language + " / " + response, () => {
    for (const guide of ["fa", "en", "de"] as const) {
      const f = review(response, guide);
      expect(f.response).toBe(response);
      expect(f.verdict).toBe("not_assessed");
      expect(f.correction).toBe(goal);
      if (goal === null) expect(f.draftHint).toBeTruthy();
      else {
        expect(f.points.length).toBeGreaterThan(0);
        expect(
          f.points.every(
            (p) => !!p.explanation.trim() && !p.explanation.includes("{cue}"),
          ),
        ).toBe(true);
      }
    }
  });
  // Feed the reference as a new answer, never as input to the checker.
  test("stable writing / " + language + " / " + response, () => {
    for (const valid of [goal, alternate])
      if (valid) {
        const f = review(valid, "fa");
        expect(f.correction).toBeNull();
        expect(f.points).toHaveLength(0);
      }
  });
}

// Verify the boundaries of each new rule on ordinary grammatical readings.
// A separate question, a noun modifier or an auxiliary in a different clause
// must not borrow a subject from the preceding words.
const linkedControls = {
  en: [
    // An explicit subject or a fresh question closes the first clause.
    "They like it because it saves time and they reduce costs.",
    "They like it because it saves time and it reduces costs.",
    "I know where he works, and when will you arrive?",
    "I know when you will arrive. Where can we meet?",
    "I know how you feel and I can help you.",
    "The public likes it because it saves time and reduces costs.",
    "The benefits of these measures may lead to more investment.",
    "We should of course consider the alternatives.",
    "The woman who lives next door works in the library.",
    "The man who works in the shop has already sold three bikes today.",
    "One of my friends and his colleague live nearby.",
    "The number of students who enjoy sports has risen.",
    "The two attachment points you mentioned are missing.",
    "The two report covers I ordered are here.",
    "People who work from home sometimes feel lonely.",
    "The people who work live on the campus.",
    "My grandfather and the woman who lives next door work here.",
    "The company agrees to cover the cost.",
    "The company agree on the new schedule.",
    "Neither of these solutions is perfect.",
    "Neither of these solutions are perfect.",
    "I wondered whether she could help. Where can I meet her?",
    "Can you tell us the time, and where can I put the bags?",
    "Let me know your answer, and when will you arrive?",
    "If you can, of course, send the form today.",
    "It could of course have been a mistake.",
    "He should of his own accord have withdrawn.",
    "The courses give students more freedom and the tutor allows them to choose.",
    "The book gives students freedom and allows them to choose their own pace.",
    "I gave the children two drinks and three slices of bread.",
    "Not only does the new system save money, but it also reduces waste.",
    "It is important to some students.",
    "Please give my regards to Ji and Mary.",
  ],
  de: [
    // Commas can already be present when the learner returns to a draft.
    "Hätte ich gewusst, dass du kommst, hätte ich etwas vorbereitet.",
    "Obwohl ich wenig Zeit habe, möchte ich weiter Deutsch lernen.",
    "Er war schon hier, als wir ankamen, obwohl er wenig Zeit hatte.",
    "Wenn ich genug Zeit habe, lerne ich etwas Neues.",
    "Ich weiß nicht, ob ich die Aufgabe hätte lösen können.",
    "Wenn ich müde wäre, würde ich ins Bett gehen.",
    "Die Frau, die neben mir wohnt, hat mir geholfen.",
    "Das Buch, das du mir empfohlen hast, hat mir sehr gut gefallen.",
    "Das Buch hat mir der Lehrer empfohlen.",
    "Die Frau hat die neue Kollegin eingeladen.",
    "Die Kinder, die allein spielen wollen, haben Zeit.",
    "Ich fahre mit der Vermieterin nach Berlin.",
    "Ich habe mit der Vermieterin der Wohnung gesprochen.",
    "Ich möchte mit der Vermieterin und dem Vermieter sprechen.",
    "Die Daten wurden ausgewertet, aber die Studie wurde noch nicht veröffentlicht.",
    "Die Auswertung der Daten wurde verschoben.",
    "Die Daten verarbeitet das Programm automatisch.",
    "Ich weiß nicht, warum er nicht kommt und ob er morgen Zeit hat.",
    "Sie fragte, wie es mir geht, und ob ich Hilfe brauche, wollte er wissen.",
    "Ich weiß, dass sie heute arbeitet. Wird sie morgen kommen?",
    "Ich sehe, dass die Kinder Zeit haben zum Spielen.",
    "Wir sind zufrieden, weil sie zufrieden sind.",
    "Ich bin froh, weil ich mich sehr für den Beruf interessiere.",
    "Hätte ich gewusst, dass du kommst, hätte ich einen Kuchen gebacken.",
    "Wenn ich mehr Geld hätte, würde ich eine größere Wohnung mieten.",
    "Ich glaube, dass er noch mehr hätte tun können.",
    "Er meint, dass er das Buch hat lesen müssen.",
    "Der Kurs, für den ich mich interessiere, ist ausgebucht.",
    "Ich freue mich auf die neue Stelle, die ich morgen antrete.",
    "Das Haus, in dem wir wohnen, war früher eine Schule.",
  ],
} as const;
for (const language of ["en", "de"] as const) {
  for (const response of linkedControls[language]) {
    test("linked boundary / " + language + " / " + response, () => {
      const review = buildCorrectionFeedback({
        language,
        response,
        openWriting: true,
        verdict: "not_assessed",
        supportLanguage: "fa",
      });
      expect(review.correction).toBeNull();
      expect(review.points).toHaveLength(0);
      expect(review.response).toBe(response);
      expect(review.verdict).toBe("not_assessed");
    });
  }
}
