// Contrast valid readings independently of all examples used to develop
// the recommendations. Quote changes, not grades or guesses about intent.
import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

// Synonyms, ellipsis, scope and alternative word orders in English.
const cleanEn = `My sister can do studies at home.
Two police officers saw him leave the hotel.
She may have lead in the pipes.
They decided taking the bus was a better option.
I enjoy reading in the afternoons.
My wife and my brother work together.
I hope both work on a new project.
They use the internet for work and for fun.
The report refers to a file on the desktop.
I sent the form to both schools and applied to the other two.
The job requires experience in the education sector.
The findings suggest this measures the wrong thing.
A hundred people is a large crowd.
The number of people is growing.
The problem with young people is that they are too busy.
What many people want is more time.
Sending money is easy.
Working with people is a challenge.
One of the people who live there has called me.
The application of information is difficult.
There is some research on the subject.
The policy was in use for years.
He went to the station to meet his mother.
They live in that country and work in another country.
There is no other choice.
They turned to a different person.
We have plenty of other options.
He has finished his homework and she has finished hers.
Your help with my application made a difference.
Thank you for your support.
They will arrive in London at Monday's meeting.
We meet in the Monday session.
We arrived at school just in time.
I am going to arrive to help with the presentation.
She has a bag full of books.
They plan to make more cheaper models available.
There were more cheaper alternatives than expected.
It may be possible to apply to the job centre online.
I asked my teacher for help.
What people do in their free time is their own business.
I want to know whether money is the main concern.
The children who say that their father is ill are waiting.
He has work to do.
He has lead poisoning.
The author explains why working with young people is important.
I disagree with the author but I respect his opinion.
The list of students is long.
The majority of participants were in favour.
He said the number of people who wanted to leave was small.
We know that much research is still needed.
Most of the population lives in cities.
Those who know how to use this tool can do it themselves.
He may have been right.
I can't believe the train was late.
Some of the people have arrived.
Every one of my colleagues has replied.
Is there a better approach?
The problem is that people have to travel too far.
Most of the work was easy.
There is enough room for both of us.
I will apply to the job fair as an exhibitor.
This report is one of many that show how difficult the task is.
Both problem statements are accurate.
My sister found a job and my parents work from home.
Two reports are missing and two appear to be complete.
The key to these two approaches is flexibility.
The minister said that working with local people was a priority.
People who know the trains are late take the bus.
The man who works at home has had problems with his internet.
I think many people are happy with their lives.
We have to take the money we need for the trip.
I want to have a word with the manager.
I met the person who has made the biggest difference.
The author claims this change will help us.
Where does it end?
I wonder where it will end.
A report on the advantages of working from home is available.
No matter what she does, she always gives her best.
Most of us have already eaten.
Most of the money is theirs.
We do studies on how children read.
He does reports on marketing trends.
She does interviews at the local radio station.
Our team do their best every week.
My friend and my sister work in a hospital.
The manager and the student have agreed on a solution.
My father and I work in London.
The will states that the money must go to her son.
I can report the changes on Monday.
Our latest research suggests the policy change was unnecessary.
She insisted that he attend the meeting.
It is essential that the team have a voice in this matter.
We requested that each participant arrive at six.
If I were you, I would leave now.
If she were to have more time, she could finish the report.
If you would wait here, I will get the doctor.
What would happen if I left?
I would appreciate it if you would send the form.
If I had known that you would have more time, I would have waited.
Neither of them are ready.
Neither of the alternatives is suitable for the role.
We talked about most of last year.
Most students are happy with their results.
Most of our students have part-time jobs.
I can finish most of my homework at school.
Most of Germany was quiet that evening.
This is the most useful information I have received.
She is one of the people who want to go.
She is the only one of the students who wants to go.
The number of students who have finished is small.
A number of students have asked for help.
The number two is even.
Two study groups meet every Friday.
Many work from home on Fridays.
Two train stations have closed.
These people study law at university.
The country needs better public transport.
The public transport in London is expensive.
The public transport was the best part of our trip.
We spent the money on education.
The education I received was excellent.
He applied to the university for a teaching position.
I applied to a company in London.
These rules apply to the job as well as to training.
I arrived to find a note on my desk.
They will arrive in time to visit the station.
I will arrive at the London office on Monday.
She will arrive in May.
I want to work in a Monday class.
We travelled in the Monday morning rush.
I live in the United States.
I am interested in learning English.
I am interested in how this works.
She enjoys listening to music in her room.
Listening skills are important.
She decided that going by train would be cheaper.
We decided going by train was the best option.
They decided to leave early.
He managed working from home well.
She managed the accounting department.
The article describes the advantages of work from home.
I am working from home on Friday.
She gave me an accommodation for my disability.
Reasonable accommodations are available.
The court received two criminal informations.
The bank sent the credit advices to its customers.
The hotel provides accommodation and meals.
I bought a paper and two magazines.
She paid for three coffees.
That was a wonderful experience.
The book gives instructions for finding a job.
The advantage of going to school is clear.
The train will stop for two nights in Paris.
The train is a two hour journey from here.
They work a three night shift.
I have never seen snow.
Since yesterday I have been waiting for a reply.
Only yesterday did I learn the truth.
I have made two calls since yesterday.
Yesterday I had already finished when she arrived.
He has a book written by his friend.
They may have lead in the pipes.
There may be lead in the paint.
The researchers have lead samples from the site.
The team should be ready by noon.
The file can be open at the same time.
The idea could be of use to everyone.
There may be use for that later.
These tools could be used again.
This may be work for a specialist.
She might have to read the report.
Please tell me what it costs.
Could you tell me what time the meeting starts?
I wonder what she does for a living.
She asked me how much money I had.
Where does the course start and when does it end?
I know the answer but I will not tell you.
The results show that it was worth the effort.
I agree with the author that more research is needed.
My friend told me to listen carefully.
He listens for a noise in the hallway.
We discussed the advantages of working from home.
The time that children spend online varies.
They said that the parents of the children who live here were concerned.
The unit cost of these policies is high.
The evidence they gave was incomplete.
The evidence for both claims remains weak.
Bread and butter is a popular choice.
We have enough place settings for everyone.
Children who live abroad often speak two languages.
Two report to the director.
They can fish for hours.
They can fish for export.
My parents have been working with English learners for three years.`;

// Synonyms, ellipsis, scope and alternative word orders in German.
const cleanDe = `Die Studie zeigt, dass es viele Ausnahmen gibt.
Er wollte wissen, was ich vorhabe.
Warum die Kinder heute so spät kommen, ist mir unklar.
Ich frage mich, wer das Fenster geöffnet hat.
Das Ergebnis, das die Untersuchung lieferte, war eindeutig.
Die Tatsache, dass sie hier arbeitet, zeigt, wie wichtig ihr die Aufgabe ist.
Es ist ein Ergebnis, das für sich spricht.
Es ist das Ergebnis, das man überall sieht.
Die Frage ist das Einzige, was ihn interessiert.
Das Problem ist das Geld, das uns fehlt.
Ich weiß, dass man auch anders entscheiden kann.
Niemand behauptet, dass jede Studie zu diesem Ergebnis kommt.
Der Brief, den ich Ihnen geschrieben habe, ist gestern angekommen.
Wir haben noch eine Frage zur Anreise.
Für den Kurs brauchen Sie keine besonderen Vorkenntnisse.
Wir haben genug Zeit, uns in Ruhe kennenzulernen.
Trinkst du morgens Kaffee?
Die Menschen, die die Kinder besuchen, sind sehr freundlich.
Die Kinder, die der Lehrer sieht, sind sehr freundlich.
Die Kinder, die der Lehrer heute besucht, warten am Eingang.
Die Menschen, die diese Lehrerin unterrichtet, haben viel gelernt.
Diese Schulen, die unsere Tochter besuchen möchte, liegen in der Stadt.
Die Zahl der Menschen in unserer Stadt ist gestiegen.
Die Zahl der Kinder ist größer als im letzten Jahr.
Nachdem ich die Wohnung gesehen hatte, wollte ich sie mieten.
Sie fährt jede Woche zu ihrer Schwester, um ihr zu helfen.
Das ist schön zu hören.
Das ist einfach zu verstehen.
Mir fällt es schwer zu gehen.
Wir wollen die Entscheidung noch einmal überdenken.
Er ließ sie ungestört arbeiten.
Die Absicht, selbst zu handeln, gefiel mir.
Die Stadt, in der meine Eltern leben, gefällt mir.
Das sind die gleichen Leute wie gestern.
Mehr Menschen als erwartet waren im Saal.
Sie ist ebenso schnell wie ihr Bruder.
Sie spricht so gut Deutsch wie ihre Mutter.
Wir treffen uns, wenn es euch passt.
Die Regelung soll Firmen helfen, mehr Personal zu finden.
Die Firmen sollen kleinen Betrieben helfen.
Wer genau sagt, dass wir die Regel ändern müssen?
Warum sollte ich etwas ändern, das funktioniert?
Wenn die Kinder lernen, können wir uns unterhalten.
Er weiß, wie wichtig Fremdsprachen für seine Arbeit sind.
Das wird sich zeigen.
Sie macht sich Sorgen, ob sie den Zug erreicht.
Kann ich auch nächste Woche anfangen?
Es war Freitag, als wir nach Berlin kamen.
Ich weiß nicht, ob ich nach Berlin fahren soll.
Je weniger man schläft, desto müder ist man.
Wir lernen Deutsch und Englisch an der Schule.
Die Sprache ist Deutsch.
Sie spricht sehr gut deutsch.
Er hat ein Auto, das man auch in der Stadt nutzen kann.
Ich halte mich auf dem Laufenden.
Man spricht in dieser Region auch deutsch.
Ein Vorteil ist das gemeinsame Lernen.
Ihr wisst, dass ich das kann.
Die Regierung entscheidet, wie das Geld verwendet wird.
Jeden Morgen nach dem Frühstück fährt sie mit der Bahn.
Gestern erzählte mir meine Freundin, dass sie im Sommer heiraten wird.
Ich spreche jeden Tag mit meiner Freundin.
Die Kosten sind gesunken, da Energie günstiger geworden ist.
Ich weiß, dass alle, die Zeit haben, helfen können.
Ich kenne viele Gründe für diese Entscheidung.
Man sollte sich als Erstes für einen Kurs anmelden.
Die Untersuchung kommt zu Ergebnissen, die wir nicht erwartet hatten.
Ich möchte, dass man die Unterlagen bis morgen schickt.
Das schreibt man klein.
Die neue Regelung gilt für alle Unternehmen.
Wir möchten Ihnen mitteilen, dass es noch freie Plätze gibt.
Das ist meine E-Mail-Adresse.
Wir haben bei der Besichtigung altes Email entdeckt.
Es sieht aus wie im vergangenen Jahr.
Der Bus war schneller als das Auto.
Wir wohnen seit drei Jahren in dieser Stadt.
Es kommt darauf an, wie viel es kostet.
Das hängt davon ab, ob wir morgen fahren.
Die Verbraucher können entscheiden, welche Produkte sie kaufen.
Die Ergebnisse der Studie zeigen, dass sich die Situation verbessert hat.
Ich brauche niemanden, der mir hilft.
Die Jungen spielen im Park, und die Mädchen gehen schwimmen.
Diese Pflanzen sondern eine klebrige Flüssigkeit ab.
Nicht alle Pflanzen sondern im Winter Flüssigkeit ab.
Diese Tiere fressen nicht und sondern keinen Schleim ab.
Einige Zellen sondern keine Stoffe ab.
Zwar mögen wir die Stadt nicht, aber die Gegend ist sehr schön.
Er fährt nicht, sondern bleibt zu Hause.
Er hat kein Geld, sondern nur eine Fahrkarte dabei.
Sie hilft uns beim Umzug.
Die Kinder helfen ihren Eltern.
Heute sollen kleine Unternehmen helfen.
Nun können auch kleine Unternehmen helfen.
Es ist wichtig, dass sie pünktlich ist.
Die Frage ist, ob der Vorschlag umsetzbar ist.
Die Frage, ob wir helfen können, müssen wir heute beantworten.
Die Theorie, auf der diese Berechnung beruht, überzeugt mich.
Der Bericht, auf dem die Bücher liegen, ist wichtig.
Diese Entscheidung beruht auf einer falschen Annahme.
Diese Regel bezieht sich auf die neuen Vorschläge.
Der Verein ist auf die Hilfe der Mitglieder angewiesen.
Ich freue mich über die Ergebnisse und auf das nächste Treffen.
Ich frage mich, wie viel der Kurs kostet.
Der Professor will wissen, wann die Prüfung beginnt.
Er erzählt mir, dass er noch warten muss.
Wir wissen, dass er das Auto hat reparieren lassen.
Ihm ist nicht zu helfen.
Das hat uns geholfen.
Das ist das Problem, das ich lösen möchte.
Das ist das Beste, was wir tun können.
Gut, dass das niemand gesehen hat.
Die Zahl der Menschen, die in der Stadt leben, ist gestiegen.
Eine Reihe von Fragen ist offen.
Eine Reihe von Fragen sind offen.
Die meisten Menschen fahren mit dem Bus zur Arbeit.
Meiner Meinung nach ist das eine gute Idee.
Wir lernen die deutsche Sprache.
Sie sprechen deutsch und englisch miteinander.
Sie spricht fließend Deutsch.
Wir haben miteinander Deutsch gesprochen.
Ich möchte mehr über deutschsprachige Bücher erfahren.
Deutsch zu lernen, macht mir Spaß.
Jeden Morgen nach dem Frühstück lese ich die Zeitung.
Seit drei Jahren wohne ich in Berlin.
Seit ich hier bin, spreche ich viel mehr.
Wir fahren heute zu der Ärztin, die uns letztes Jahr geholfen hat.
Ich möchte, dass er zu der Veranstaltung kommt.
Sie ist die beste Ärztin, die ich kenne.
Er verdient mehr als sein Bruder.
Die Prüfung war schwieriger, als wir erwartet hatten.
Wir haben nicht mehr Geld als vorher.
Es war ebenso teuer wie im letzten Jahr.
Wenn ich mehr Zeit hätte, würde ich dir gerne helfen.
Wenn ich doch mehr Zeit hätte!
Hätte ich das nur früher gewusst!
Er beschloss, uns früh zu besuchen.
Er bat mich zu gehen.
Der Kurs beginnt um acht Uhr.
Wir wohnen um die Ecke.
Sie hat um ein ruhiges Zimmer gebeten.
Um das Haus herum stehen viele Bäume.
Ich werde mich um die Kinder kümmern.
Sie hilft den Kindern, ihre Hausaufgaben zu machen.
Sie hat versucht, mir zu helfen.
Wir lernen uns langsam besser kennen.
Ich freue mich, Sie persönlich kennenzulernen.
Das ist besser, als ich gedacht habe.
Je mehr man liest, desto leichter wird es.
Sie ist eine meiner besten Freundinnen.
Die Studien untersuchen wir zusammen.
Meine Mutter haben wir schon lange nicht mehr besucht.
Meine Schwester haben ihre Freunde zum Geburtstag eingeladen.
Das neue Auto haben meine Eltern gestern gekauft.
Wenn ich mit meinen Freunden spreche, denke ich oft an die Reise.
Ich schreibe Ihnen, weil ich eine Frage habe.
Ich war im Museum, und mein Bruder war im Kino.
Liebe Frau Weber, ich möchte Ihnen danken.
Guten Tag, ich interessiere mich für den Kurs.
Das Essen war lecker.
Das Auto ist mit rotem Lack überzogen.
Er hat das Geld zu Hause gelassen.
Wir haben gestern eine E-Mail bekommen.
Geduld ist für die Arbeit mit kleinen Kindern wichtig.
Sie bieten einen Kurs in Deutsch an.
Es tut mir leid, dass ich nicht kommen kann.`;

// Check every clean sentence in a fresh request, including grammatical
// counterexamples which contain the same words as a learner's mistake.
for (const [language, examples] of [
  ["en", cleanEn],
  ["de", cleanDe],
] as const) {
  for (const response of examples.split("\n"))
    test("independent control / " + language + " / " + response, () => {
      const f = buildCorrectionFeedback({
        language,
        response,
        openWriting: true,
        verdict: "not_assessed",
        supportLanguage: "fa",
      });
      expect(f.response).toBe(response);
      expect(f.correction).toBeNull();
      expect(f.points).toHaveLength(0);
      expect(f.verdict).toBe("not_assessed");
    });
}

// A conversational vocabulary misses perfectly good nouns, units and
// inflected verbs. A common neighbour can reverse what the writer meant.
// A separate agreement error must still be found at its own position.
for (const [language, examples] of [
  [
    "en",
    `The rater gave each response a score.
Please do not singe the paper.
A prion is a type of protein.
The shirts were sopping wet.
After a month, we became inured to the noise.
They measured the spices in drams.
A seed sower stood in the field.
I bought an apple corer.
We gabbed for hours.
He pries into our affairs.
They took two cots to the camp.
The tractor lifted the clods of earth.
She used a sorter to separate the coins.
The insets show two different views.
She temped at a bank last summer.
The editor put a caret above the word.
The driers need repairs.
She is a coder at the local company.
We need a potato ricer.
The TV images appal me.
She is a tax filer.
He was staving off hunger.
The whistle trilled in the stadium.
My cousin works as a programmer and a coder.
That was a tankful of water.
The fire was spreading with surprising celerity.
Two sowers worked side by side.
She grew up on the Isle of Wight.
The buyer compared two coupes.
A covey of birds crossed the road.
The child read about a shogun.
A small group of setters arrived.
A modern maser needs a power source.
The two masers were working well.
She sifts the flour.
They were reveling in the moment.
He charged us five hundred rials.
The soup was uneatable.
He found a temping job in London.
The chef added a caper.
He sighed inanely.
These rules are stricter but the material is suppler.
The builders were using a miter saw.
The builders had left their tools in the passage.
We tested two different casters.
She cashes the cheque every Friday.
I spent the day potting plants.
The main street has two gabled houses.
We visited two minsters.
The child was keeling over.
He was prising the lid off the jar.
The painter used three different bleaches.
The sentence needs two carets.
The coach was ruing the decision.
The company bought the building last year.
The book is in the cupboard.
The children were picking flowers.
The test for the coder was easy.
The serious student carefully copied the letter.
The two couples sat together.`,
  ],
  [
    "de",
    `Wir prüfen die Rektion der Verben.
Die Tuben liegen im Schrank.
Ich habe zwei Tuben Zahnpasta gekauft.
Die Vereidigung findet im Rathaus statt.
Heute besprechen wir die Veraltung der Geräte.
Sie hörte die Schelle an der Tür.
Das ist eine Verirrung.
Der Einritt in die Arena war spektakulär.
Wir beobachteten das Veralten der Technik.
Sie stellen den Zuber in den Garten.
Wir beobachten das Stauen des Wassers.
Der Name des Siels ist unbekannt.
Die Enden der Taue hängen am Boot.
Sie spricht über den Unterschied zwischen dem Gelebten und dem Erzählten.
Das Tauende fiel ins Wasser.
Der Mitarbeiter Geiser schreibt uns.
Herr Schulten hat uns angerufen.
Die Vereidigungen sind morgen.
Die Verirrungen waren peinlich.
Wir haben die Schellen gehört.
Wir sprechen über das Veralten.
Die Verteidigung hat den Antrag abgelehnt.
Die Tür hat eine hohe Schwelle.
Die Verwirrung war groß.
Die Verwaltung des Gebäudes ist teuer.
Ich interessiere mich für die Verwaltung.
Wir besuchen die Schule morgen.
Der Eintritt ist frei.
Ihre Schultern tun weh.
Die Tauben fliegen weg.
Sie füttert die Tauben auf dem Marktplatz.
Die Preise sind gestiegen.
Der Schüler versteht den Unterschied zwischen Rektion und Reaktion.
Ich arbeite seit einem Monat bei Hofmann und Partner.`,
  ],
] as const) {
  for (const response of examples.split("\n")) {
    test("keep rare and competing senses / " + response, () => {
      const read = (text: string) =>
        buildCorrectionFeedback({
          language,
          response: text,
          openWriting: true,
          verdict: "not_assessed",
          supportLanguage: "fa",
        });
      const original = read(response);
      expect(original.correction).toBeNull();
      expect(original.points).toHaveLength(0);
      // Use two clauses so ignoring the whole text is not a successful result.
      const source =
        response +
        (language === "en"
          ? " My sister have bought two ticket and she want to invite a friend."
          : " Die Studien zeigt dass die Methode funktioniert.");
      const answer = read(source);
      expect(answer.response).toBe(source);
      expect(answer.verdict).toBe("not_assessed");
      expect(answer.correction).toBe(
        response +
          (language === "en"
            ? " My sister has bought two tickets and she wants to invite a friend."
            : " Die Studien zeigen, dass die Methode funktioniert."),
      );
    });
  }
}

// A familiar spelling can denote a different person or an entirely
// different technical term. Test these alongside an unrelated real typo.
for (const [response, correction] of [
  ["Wir untersuchen die Rektion der Verben.", null],
  ["Hofmann und Hoffmann sind verschiedene Namen.", null],
  ["Kauffmann und Hofmann arbeiten hier.", null],
  ["Die Firma Schuel verkauft Bücher.", null],
  ["Das Unternehmen Rechnug wächst.", null],
  ["Ich arbeite bei Freiheiht und Partner.", null],
  [
    "Die Vorschalg AG ist neu. Die Studien zeigt dass die Methode funktioniert.",
    "Die Vorschalg AG ist neu. Die Studien zeigen, dass die Methode funktioniert.",
  ],
  [
    "Die Schuel GmbH hat geschlossen. Ich wohne neben der Schuel.",
    "Die Schuel GmbH hat geschlossen. Ich wohne neben der Schule.",
  ],
  [
    "Die Rektion ist wichtig. Die Reaktino war schnell.",
    "Die Rektion ist wichtig. Die Reaktion war schnell.",
  ],
  ["Unsere Entwicklug ist gut.", "Unsere Entwicklung ist gut."],
] as const) {
  test("keep name and technical term boundaries / " + response, () => {
    const f = buildCorrectionFeedback({
      language: "de",
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage: "fa",
    });
    expect(f.response).toBe(response);
    expect(f.correction).toBe(correction);
    expect(f.verdict).toBe("not_assessed");
    // Suggesting a protected edit in the notes is just as misleading.
    expect(
      f.points.some((p) =>
        /Rektion|Hofmann|Kauffmann|Vorschalg|Freiheiht|Rechnug/u.test(
          p.original,
        ),
      ),
    ).toBe(false);
    if (!correction) expect(f.points).toHaveLength(0);
  });
}
