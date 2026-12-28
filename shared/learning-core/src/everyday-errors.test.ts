import { describe, expect, test } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";

// Everyday mistakes in short sentences of our own, each with its repaired
// sentence. The repaired sentence has to stay as it is.
type Language = "en" | "de";
const review = (language: Language, response: string) =>
  buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage: "en",
  });
const untouched = (language: Language, texts: readonly string[]) => {
  for (const text of texts) {
    const r = review(language, text);
    expect(r.correction ?? null, text).toBeNull();
    expect(r.points, text).toHaveLength(0);
  }
};
const repaired = (
  language: Language,
  pairs: readonly (readonly [string, string])[],
) => {
  for (const [wrong, right] of pairs) {
    const r = review(language, wrong);
    expect(r.correction ?? null, wrong).toBe(right);
    // Free writing is explained and never graded.
    expect(r.verdict, wrong).toBe("not_assessed");
    for (const p of r.points)
      expect(p.explanation.trim().length, wrong).toBeGreaterThan(10);
    expect(review(language, right).correction ?? null, right).toBeNull();
  }
};

describe("everyday English", () => {
  test("Articles", () => {
    repaired("en", [
      ["I have dog at home.", "I have a dog at home."],
      ["She is teacher in Berlin.", "She is a teacher in Berlin."],
      ["My father is engineer.", "My father is an engineer."],
      ["He works as waiter.", "He works as a waiter."],
      ["I need umbrella today.", "I need an umbrella today."],
      ["I want to become doctor.", "I want to become a doctor."],
      ["I live in small village.", "I live in a small village."],
      ["What beautiful house!", "What a beautiful house!"],
      ["I have a good news.", "I have good news."],
      ["We need more informations.", "We need more information."],
      ["The furnitures are old.", "The furniture is old."],
      [
        "He is an honest man and a engineer.",
        "He is an honest man and an engineer.",
      ],
      ["We had a dinner at seven.", "We had dinner at seven."],
      ["I play the football every day.", "I play football every day."],
      ["Sun is very hot today.", "The sun is very hot today."],
    ]);
  });
  test("Several errors in one sentence", () => {
    repaired("en", [
      ["She has brother and sister.", "She has a brother and a sister."],
      ["I live here since five years.", "I have lived here for five years."],
      ["She don't likes coffee.", "She doesn't like coffee."],
      [
        "She don't have no money and she need a job.",
        "She doesn't have any money and she needs a job.",
      ],
      [
        "I am living here since two years and I likes it.",
        "I have been living here for two years and I like it.",
      ],
      [
        "Yesterday we goed to cinema and see a good film.",
        "Yesterday we went to the cinema and saw a good film.",
      ],
      [
        "He have many informations about this city.",
        "He has a lot of information about this city.",
      ],
      [
        "I enjoys reading book and cooking.",
        "I enjoy reading books and cooking.",
      ],
      [
        "There is two reason why I didn't came.",
        "There are two reasons why I didn't come.",
      ],
      [
        "She is more happier than before because she have a new job.",
        "She is happier than before because she has a new job.",
      ],
      [
        "The childrens was playing with there toys.",
        "The children were playing with their toys.",
      ],
    ]);
  });
  test("Plural", () => {
    repaired("en", [
      ["I like reading book.", "I like reading books."],
      ["She loves watching film.", "She loves watching films."],
      ["I have many friend.", "I have many friends."],
      [
        "There are a lot of tourist in my city.",
        "There are a lot of tourists in my city.",
      ],
      ["He has two childs.", "He has two children."],
      ["These shoe are nice.", "These shoes are nice."],
      ["One of my friend lives here.", "One of my friends lives here."],
      ["Some people doesn't like it.", "Some people don't like it."],
      ["Every students has a book.", "Every student has a book."],
      ["Each of the boys have a bike.", "Each of the boys has a bike."],
    ]);
  });
  test("Agreement", () => {
    repaired("en", [
      ["He like football.", "He likes football."],
      ["She don't like coffee.", "She doesn't like coffee."],
      ["My brother work in a bank.", "My brother works in a bank."],
      ["People is friendly here.", "People are friendly here."],
      ["My parents lives in Iran.", "My parents live in Iran."],
      ["It make me happy.", "It makes me happy."],
      ["There is many shops.", "There are many shops."],
      ["There are a problem.", "There is a problem."],
      ["The news are bad.", "The news is bad."],
      ["My friend and I am tired.", "My friend and I are tired."],
      ["Tom and Anna is here.", "Tom and Anna are here."],
      ["Does he likes tea?", "Does he like tea?"],
      ["He doesn't likes tea.", "He doesn't like tea."],
      [
        "The book which are on the table is mine.",
        "The book which is on the table is mine.",
      ],
      ["The news are good today.", "The news is good today."],
      [
        "Everyone in the class have a laptop.",
        "Everyone in the class has a laptop.",
      ],
      [
        "One of my friends work in a bank.",
        "One of my friends works in a bank.",
      ],
      [
        "There is many people in the park.",
        "There are many people in the park.",
      ],
      ["The books on the shelf is old.", "The books on the shelf are old."],
      ["He have two brothers.", "He has two brothers."],
    ]);
  });
  test("Tense", () => {
    repaired("en", [
      ["Yesterday I go to the cinema.", "Yesterday I went to the cinema."],
      ["Last year we visit Italy.", "Last year we visited Italy."],
      ["I have seen him yesterday.", "I saw him yesterday."],
      ["I am living here since 2010.", "I have been living here since 2010."],
      ["He has went home.", "He has gone home."],
      ["I didn't went there.", "I didn't go there."],
      [
        "She was cook dinner when I arrived.",
        "She was cooking dinner when I arrived.",
      ],
      ["I have never saw it.", "I have never seen it."],
      [
        "When I was young, I play football every day.",
        "When I was young, I played football every day.",
      ],
      ["We are going to visited her.", "We are going to visit her."],
      ["I will going there tomorrow.", "I will go there tomorrow."],
      ["He is work now.", "He is working now."],
      ["I am agree with you.", "I agree with you."],
      [
        "She has lived here since three years.",
        "She has lived here for three years.",
      ],
      [
        "If I will have time, I will call you.",
        "If I have time, I will call you.",
      ],
      [
        "If I would have money, I would buy it.",
        "If I had money, I would buy it.",
      ],
      [
        "When I will arrive, I will call you.",
        "When I arrive, I will call you.",
      ],
      ["I wish I can fly.", "I wish I could fly."],
    ]);
  });
  test("Verb patterns", () => {
    repaired("en", [
      ["I want go home.", "I want to go home."],
      ["I want that you come.", "I want you to come."],
      ["She must to go.", "She must go."],
      ["He can swims.", "He can swim."],
      ["I enjoy to read.", "I enjoy reading."],
      ["We decided going home.", "We decided to go home."],
      ["He suggested to go out.", "He suggested going out."],
      [
        "I am interested in learn English.",
        "I am interested in learning English.",
      ],
      ["Thank you for help me.", "Thank you for helping me."],
      ["I look forward to see you.", "I look forward to seeing you."],
      ["Before go to bed, I read.", "Before going to bed, I read."],
      ["She made me to cry.", "She made me cry."],
      ["Let me to explain.", "Let me explain."],
      ["I would like to buying a car.", "I would like to buy a car."],
      [
        "It is important learn languages.",
        "It is important to learn languages.",
      ],
      ["I am used to get up early.", "I am used to getting up early."],
      ["He avoided to answer.", "He avoided answering."],
    ]);
  });
  test("Prepositions", () => {
    repaired("en", [
      ["I arrived to Berlin.", "I arrived in Berlin."],
      ["She is married with a doctor.", "She is married to a doctor."],
      ["It depends of the weather.", "It depends on the weather."],
      ["I listen music.", "I listen to music."],
      ["We discussed about the problem.", "We discussed the problem."],
      ["He is good in maths.", "He is good at maths."],
      ["I am waiting my friend.", "I am waiting for my friend."],
      ["In Monday I work.", "On Monday I work."],
      ["On the morning I drink tea.", "In the morning I drink tea."],
      ["I was born in 5 May.", "I was born on 5 May."],
      ["At summer we swim.", "In summer we swim."],
      ["He explained me the rule.", "He explained the rule to me."],
      ["She entered in the room.", "She entered the room."],
      ["I am afraid from dogs.", "I am afraid of dogs."],
      ["We are interested for music.", "We are interested in music."],
      ["I go to home at five.", "I go home at five."],
      ["He asked to me a question.", "He asked me a question."],
      ["I spend money for clothes.", "I spend money on clothes."],
      ["I saw it in the TV.", "I saw it on TV."],
      ["I am good in maths.", "I am good at maths."],
      ["We arrived to the airport late.", "We arrived at the airport late."],
      ["He depends of his parents.", "He depends on his parents."],
      ["They discussed about the plan.", "They discussed the plan."],
      ["Please explain me the rule.", "Please explain the rule to me."],
      [
        "I have lived here since three years.",
        "I have lived here for three years.",
      ],
      ["The meeting is in Monday.", "The meeting is on Monday."],
      ["I will see you in the weekend.", "I will see you at the weekend."],
      ["He is waiting the bus.", "He is waiting for the bus."],
      ["We listened music all evening.", "We listened to music all evening."],
      ["I am agree with you.", "I agree with you."],
    ]);
  });
  test("Pronouns", () => {
    repaired("en", [
      ["Her is my sister.", "She is my sister."],
      ["I like she.", "I like her."],
      ["He gave it to I.", "He gave it to me."],
      ["This is she book.", "This is her book."],
      ["The man which lives here is nice.", "The man who lives here is nice."],
      ["Is very cold today.", "It is very cold today."],
      ["We enjoyed ourself.", "We enjoyed ourselves."],
      ["Her is my best friend.", "She is my best friend."],
      ["The dog wagged it's tail.", "The dog wagged its tail."],
      ["He hurt hisself.", "He hurt himself."],
      ["This book is my.", "This book is mine."],
      ["Is very cold today.", "It is very cold today."],
    ]);
  });
  test("Word order", () => {
    repaired("en", [
      ["I like very much pizza.", "I like pizza very much."],
      ["I don't know where is he.", "I don't know where he is."],
      ["Where you live?", "Where do you live?"],
      ["What means this word?", "What does this word mean?"],
      ["Why you are sad?", "Why are you sad?"],
      ["Always I drink tea.", "I always drink tea."],
      ["I drink always tea.", "I always drink tea."],
      ["She speaks very well English.", "She speaks English very well."],
      ["Can you tell me what time is it?", "Can you tell me what time it is?"],
      ["He asked me where did I live.", "He asked me where I lived."],
      ["I have a car red.", "I have a red car."],
      ["How much costs it?", "How much does it cost?"],
      [
        "I don't know where is the station.",
        "I don't know where the station is.",
      ],
      ["She has a car red.", "She has a red car."],
      ["Can you tell me what time is it?", "Can you tell me what time it is?"],
    ]);
  });
  test("Comparison", () => {
    repaired("en", [
      ["She is more tall than me.", "She is taller than me."],
      ["This is the most cheap hotel.", "This is the cheapest hotel."],
      ["He is more better.", "He is better."],
      ["My house is bigger then yours.", "My house is bigger than yours."],
      ["It is the better day of my life.", "It is the best day of my life."],
      ["She is as tall than me.", "She is as tall as me."],
      ["It was the worse film ever.", "It was the worst film ever."],
      ["He is taller as his brother.", "He is taller than his brother."],
      ["My car is as fast than yours.", "My car is as fast as yours."],
    ]);
  });
  test("Word forms", () => {
    repaired("en", [
      ["He speaks English good.", "He speaks English well."],
      ["The film was very interested.", "The film was very interesting."],
      ["She drives careful.", "She drives carefully."],
      ["I have a lot of works to do.", "I have a lot of work to do."],
      [
        "I am very exciting about the trip.",
        "I am very excited about the trip.",
      ],
      ["It is a beauty city.", "It is a beautiful city."],
      ["He is a success man.", "He is a successful man."],
      ["I have much friends.", "I have many friends."],
      ["There is too many traffic.", "There is too much traffic."],
    ]);
  });
  test("Negation", () => {
    repaired("en", [
      ["I don't have no money.", "I don't have any money."],
      ["I not like it.", "I don't like it."],
      ["Nobody didn't come.", "Nobody came."],
      ["He no works here.", "He doesn't work here."],
    ]);
  });
  test("Passive", () => {
    repaired("en", [
      ["The house was build in 1990.", "The house was built in 1990."],
      ["English is speak here.", "English is spoken here."],
      ["The letter was wrote by him.", "The letter was written by him."],
      ["I was borned in Tehran.", "I was born in Tehran."],
      ["The house was build in 1950.", "The house was built in 1950."],
    ]);
  });
  test("Tenses", () => {
    repaired("en", [
      ["I have seen him yesterday.", "I saw him yesterday."],
      [
        "She is living here since 2015.",
        "She has been living here since 2015.",
      ],
      [
        "When I was young, I play football.",
        "When I was young, I played football.",
      ],
      ["He didn't went to work.", "He didn't go to work."],
      ["I am knowing the answer.", "I know the answer."],
      ["They was playing tennis.", "They were playing tennis."],
      ["I will can help you tomorrow.", "I will be able to help you tomorrow."],
    ]);
  });
  test("Gerund and infinitive", () => {
    repaired("en", [
      ["I enjoy to read books.", "I enjoy reading books."],
      ["We decided going home.", "We decided to go home."],
      ["I look forward to meet you.", "I look forward to meeting you."],
      ["She can to swim very well.", "She can swim very well."],
      ["I'm used to get up early.", "I'm used to getting up early."],
      ["They made me to wait.", "They made me wait."],
      [
        "Before go to bed, I read a book.",
        "Before going to bed, I read a book.",
      ],
    ]);
  });
  test("Countability", () => {
    repaired("en", [
      [
        "I need some informations about the course.",
        "I need some information about the course.",
      ],
      ["We have much friends here.", "We have many friends here."],
      ["She has a lot of homeworks.", "She has a lot of homework."],
      ["I bought two breads.", "I bought two loaves of bread."],
    ]);
  });
  test("Number", () => {
    repaired("en", [
      ["I have two childs.", "I have two children."],
      ["This books are interesting.", "These books are interesting."],
      ["He is one of the best player.", "He is one of the best players."],
    ]);
  });
  test("Relative clauses", () => {
    repaired("en", [
      [
        "The man which lives next door is a doctor.",
        "The man who lives next door is a doctor.",
      ],
      [
        "This is the book who I told you about.",
        "This is the book that I told you about.",
      ],
      [
        "The house where I grew up in is gone.",
        "The house where I grew up is gone.",
      ],
      [
        "I know a girl she speaks five languages.",
        "I know a girl who speaks five languages.",
      ],
    ]);
  });
  test("Conditionals", () => {
    repaired("en", [
      [
        "If I will have time, I will call you.",
        "If I have time, I will call you.",
      ],
      [
        "If I would be rich, I would travel.",
        "If I were rich, I would travel.",
      ],
    ]);
  });
  test("Modals", () => {
    repaired("en", [
      ["You must to stop now.", "You must stop now."],
      ["You should went to the doctor.", "You should go to the doctor."],
    ]);
  });
  test("Confusables", () => {
    repaired("en", [
      ["I am boring in this lesson.", "I am bored in this lesson."],
      ["He is to tired to work.", "He is too tired to work."],
      ["Their are three rooms.", "There are three rooms."],
      ["I will learn you to swim.", "I will teach you to swim."],
      ["She said me the truth.", "She told me the truth."],
    ]);
  });
});

describe("everyday German", () => {
  test("Artikel Genus", () => {
    repaired("de", [
      ["Der Wohnung ist zu klein.", "Die Wohnung ist zu klein."],
      ["Die Tisch ist neu.", "Der Tisch ist neu."],
      ["Das Lampe steht hier.", "Die Lampe steht hier."],
      ["Ein Katze sitzt im Garten.", "Eine Katze sitzt im Garten."],
      ["Das ist eine gutes Buch.", "Das ist ein gutes Buch."],
      [
        "In unserem Gesellschaft gibt es viele Probleme.",
        "In unserer Gesellschaft gibt es viele Probleme.",
      ],
    ]);
  });
  test("Akkusativ", () => {
    repaired("de", [
      ["Ich habe ein Hund.", "Ich habe einen Hund."],
      ["Ich sehe der Mann.", "Ich sehe den Mann."],
      ["Es gibt ein Park in der Nähe.", "Es gibt einen Park in der Nähe."],
      ["Ich habe kein Hunger.", "Ich habe keinen Hunger."],
      ["Ich besuche meine Vater.", "Ich besuche meinen Vater."],
    ]);
  });
  test("several errors in one sentence", () => {
    repaired("de", [
      ["Wir kaufen ein neuer Tisch.", "Wir kaufen einen neuen Tisch."],
      ["Das ist ein guter Idee.", "Das ist eine gute Idee."],
      [
        "Der alte Mann hat ein großer Hund.",
        "Der alte Mann hat einen großen Hund.",
      ],
      ["Mit freundliche Grüße", "Mit freundlichen Grüßen"],
      ["Wir haben ein schöne Garten.", "Wir haben einen schönen Garten."],
      ["Ich habe Lust ins Kino gehen.", "Ich habe Lust, ins Kino zu gehen."],
      ["Ich lerne deutsch in der schule.", "Ich lerne Deutsch in der Schule."],
      ["Wir sprechen mit die Kinder.", "Wir sprechen mit den Kindern."],
      [
        "Morgen treffen wir der neue Trainer.",
        "Morgen treffen wir den neuen Trainer.",
      ],
      [
        "Wegen das schlechte Wetter bleiben wir hier.",
        "Wegen des schlechten Wetters bleiben wir hier.",
      ],
      ["Sie hilft die alte Frau.", "Sie hilft der alten Frau."],
      [
        "Es ist wichtig viel Wasser trinken.",
        "Es ist wichtig, viel Wasser zu trinken.",
      ],
      [
        "Gestern ich habe mein Freund besucht.",
        "Gestern habe ich meinen Freund besucht.",
      ],
      [
        "Mein Schwester wohnt in ein großen Stadt.",
        "Meine Schwester wohnt in einer großen Stadt.",
      ],
      [
        "Ich habe gestern ein neue Fahrrad gekauft und bin zu mein Oma gefahren.",
        "Ich habe gestern ein neues Fahrrad gekauft und bin zu meiner Oma gefahren.",
      ],
      [
        "Die Kinder spielt im Garten mit ein Ball.",
        "Die Kinder spielen im Garten mit einem Ball.",
      ],
      ["Ich freue mich an der Urlaub.", "Ich freue mich auf den Urlaub."],
      [
        "Wenn ich bin müde, ich trinke ein Kaffee.",
        "Wenn ich müde bin, trinke ich einen Kaffee.",
      ],
      [
        "Meine Freundin arbeiten als Lehrerin und sie hat viele Buch.",
        "Meine Freundin arbeitet als Lehrerin und sie hat viele Bücher.",
      ],
      [
        "In der Sommer wir fahren an die See mit unsere Kinder.",
        "Im Sommer fahren wir an die See mit unseren Kindern.",
      ],
      [
        "Der Lehrer hat uns erklären, warum ist das falsch.",
        "Der Lehrer hat uns erklärt, warum das falsch ist.",
      ],
    ]);
  });
  test("Akkusativ Präpositionen", () => {
    repaired("de", [["Das ist für dir.", "Das ist für dich."]]);
  });
  test("Dativ Präpositionen", () => {
    repaired("de", [
      ["Ich fahre mit der Zug.", "Ich fahre mit dem Zug."],
      ["Ich fahre mit den Bus.", "Ich fahre mit dem Bus."],
      ["Er kommt aus die Schweiz.", "Er kommt aus der Schweiz."],
      ["Sie spielt mit ihre Kinder.", "Sie spielt mit ihren Kindern."],
      ["Nach der Kurs gehen wir essen.", "Nach dem Kurs gehen wir essen."],
      ["Ich spreche mit meine Mutter.", "Ich spreche mit meiner Mutter."],
      [
        "Er wohnt mit seine Freunde zusammen.",
        "Er wohnt mit seinen Freunden zusammen.",
      ],
      ["Komm mit mich!", "Komm mit mir!"],
    ]);
  });
  test("Dativ Plural", () => {
    repaired("de", [
      ["Ich helfe den Kinder.", "Ich helfe den Kindern."],
      ["In den meisten Länder ist es so.", "In den meisten Ländern ist es so."],
      ["Seit drei Jahre wohne ich hier.", "Seit drei Jahren wohne ich hier."],
      [
        "Vor zwei Monate habe ich angefangen.",
        "Vor zwei Monaten habe ich angefangen.",
      ],
    ]);
  });
  test("Plural", () => {
    repaired("de", [
      ["Ich habe zwei Bruder.", "Ich habe zwei Brüder."],
      ["Viele Mensch haben Angst.", "Viele Menschen haben Angst."],
      ["Die Kindern spielen im Park.", "Die Kinder spielen im Park."],
      ["Ich habe viele Freunden.", "Ich habe viele Freunde."],
    ]);
  });
  test("Wechselpräposition", () => {
    repaired("de", [
      ["Ich wohne in die Stadt.", "Ich wohne in der Stadt."],
      ["Das Bild hängt an die Wand.", "Das Bild hängt an der Wand."],
      ["Das Buch liegt auf den Tisch.", "Das Buch liegt auf dem Tisch."],
      ["Ich lege das Buch auf dem Tisch.", "Ich lege das Buch auf den Tisch."],
      ["Sie sitzt auf das Sofa.", "Sie sitzt auf dem Sofa."],
      ["Wir fahren im Stadt.", "Wir fahren in die Stadt."],
    ]);
  });
  test("Adjektive", () => {
    repaired("de", [
      ["Ich habe ein neue Handy.", "Ich habe ein neues Handy."],
      [
        "Das kleine Kind trägt ein roten Hut.",
        "Das kleine Kind trägt einen roten Hut.",
      ],
      ["Ich mag kalte Wasser.", "Ich mag kaltes Wasser."],
      ["Schöne Wochenende!", "Schönes Wochenende!"],
      [
        "Das ist die beste Restaurant der Stadt.",
        "Das ist das beste Restaurant der Stadt.",
      ],
      ["Das ist ein gute Buch.", "Das ist ein gutes Buch."],
      ["Er hat ein neue Auto gekauft.", "Er hat ein neues Auto gekauft."],
    ]);
  });
  test("Verb Präsens", () => {
    repaired("de", [
      ["Er gehen nach Hause.", "Er geht nach Hause."],
      ["Ich gehst zur Arbeit.", "Ich gehe zur Arbeit."],
      ["Wir geht ins Kino.", "Wir gehen ins Kino."],
      ["Die Kinder spielt im Garten.", "Die Kinder spielen im Garten."],
      ["Er fahrt nach Berlin.", "Er fährt nach Berlin."],
      ["Ich kann gut schwimme.", "Ich kann gut schwimmen."],
      ["Er muss heute arbeitet.", "Er muss heute arbeiten."],
      [
        "Mein Bruder und ich gehe heute ins Kino.",
        "Mein Bruder und ich gehen heute ins Kino.",
      ],
      ["Peter und Maria kommt morgen.", "Peter und Maria kommen morgen."],
      ["Die Leute ist freundlich.", "Die Leute sind freundlich."],
    ]);
  });
  test("Perfekt", () => {
    repaired("de", [
      ["Ich habe nach Hause gegangen.", "Ich bin nach Hause gegangen."],
      ["Er ist einen Kuchen gegessen.", "Er hat einen Kuchen gegessen."],
      [
        "Wir haben gestern nach Hamburg gefahren.",
        "Wir sind gestern nach Hamburg gefahren.",
      ],
      ["Ich habe ein Buch gelest.", "Ich habe ein Buch gelesen."],
      ["Sie hat Tee getrinkt.", "Sie hat Tee getrunken."],
      ["Ich habe das nicht verstehen.", "Ich habe das nicht verstanden."],
      ["Wir haben viel gelernen.", "Wir haben viel gelernt."],
      ["Ich bin um acht Uhr aufgestehen.", "Ich bin um acht Uhr aufgestanden."],
      ["Ich habe die Tür zugemachen.", "Ich habe die Tür zugemacht."],
    ]);
  });
  test("trennbar", () => {
    repaired("de", [
      ["Ich aufstehe um sieben Uhr.", "Ich stehe um sieben Uhr auf."],
      ["Der Zug abfährt um neun Uhr.", "Der Zug fährt um neun Uhr ab."],
      ["Wir einkaufen am Samstag.", "Wir kaufen am Samstag ein."],
    ]);
  });
  test("Wortstellung", () => {
    repaired("de", [
      ["Heute ich gehe ins Kino.", "Heute gehe ich ins Kino."],
      ["Gestern wir haben gearbeitet.", "Gestern haben wir gearbeitet."],
      ["Am Montag ich habe keine Zeit.", "Am Montag habe ich keine Zeit."],
      [
        "Ich bleibe zu Hause, weil ich bin krank.",
        "Ich bleibe zu Hause, weil ich krank bin.",
      ],
      ["Ich weiß, dass er kommt morgen.", "Ich weiß, dass er morgen kommt."],
      ["Wenn ich habe Zeit, komme ich.", "Wenn ich Zeit habe, komme ich."],
      ["Wenn ich Zeit habe, ich komme.", "Wenn ich Zeit habe, komme ich."],
      ["Ich möchte lernen Deutsch.", "Ich möchte Deutsch lernen."],
      ["Er hat gekauft ein Auto.", "Er hat ein Auto gekauft."],
      ["Wo du wohnst?", "Wo wohnst du?"],
      ["Warum du bist traurig?", "Warum bist du traurig?"],
      ["Ich nicht verstehe.", "Ich verstehe nicht."],
      [
        "Ich weiß nicht, wo ist der Bahnhof.",
        "Ich weiß nicht, wo der Bahnhof ist.",
      ],
      ["Er fragt, ob kommst du.", "Er fragt, ob du kommst."],
      [
        "Ich gehe nicht, weil habe ich keine Zeit.",
        "Ich gehe nicht, weil ich keine Zeit habe.",
      ],
      ["Deshalb ich lerne jeden Tag.", "Deshalb lerne ich jeden Tag."],
      [
        "Obwohl es regnet, wir gehen spazieren.",
        "Obwohl es regnet, gehen wir spazieren.",
      ],
      [
        "Ich glaube, dass er kommt morgen.",
        "Ich glaube, dass er morgen kommt.",
      ],
      [
        "Er kann sehr gut spielen Klavier.",
        "Er kann sehr gut Klavier spielen.",
      ],
      ["Ich habe gekauft ein Buch.", "Ich habe ein Buch gekauft."],
      [
        "Ich weiß nicht, wann beginnt der Kurs.",
        "Ich weiß nicht, wann der Kurs beginnt.",
      ],
    ]);
  });
  test("zu Infinitiv", () => {
    repaired("de", [
      ["Ich versuche Deutsch lernen.", "Ich versuche Deutsch zu lernen."],
      ["Es ist wichtig, viel üben.", "Es ist wichtig, viel zu üben."],
      ["Ich will zu gehen.", "Ich will gehen."],
      ["Er kann gut zu kochen.", "Er kann gut kochen."],
    ]);
  });
  test("Verb + Präposition", () => {
    repaired("de", [
      ["Ich warte für den Bus.", "Ich warte auf den Bus."],
      ["Ich interessiere mich an Musik.", "Ich interessiere mich für Musik."],
      [
        "Ich freue mich für das Wochenende.",
        "Ich freue mich auf das Wochenende.",
      ],
      ["Wir sprechen über dem Film.", "Wir sprechen über den Film."],
      ["Ich warte auf dem Bus.", "Ich warte auf den Bus."],
      ["Sie hat Angst für Hunde.", "Sie hat Angst vor Hunden."],
      ["Er träumt über ein Haus.", "Er träumt von einem Haus."],
    ]);
  });
  test("Pronomen", () => {
    repaired("de", [
      ["Ich helfe dich.", "Ich helfe dir."],
      ["Er hat mich geholfen.", "Er hat mir geholfen."],
      ["Kannst du mich helfen?", "Kannst du mir helfen?"],
      ["Ich liebe dir.", "Ich liebe dich."],
      ["Ich habe er gesehen.", "Ich habe ihn gesehen."],
      ["Ich danke Sie.", "Ich danke Ihnen."],
      ["Das Auto gehört mich.", "Das Auto gehört mir."],
      ["Ich freue mir auf dich.", "Ich freue mich auf dich."],
      ["Er interessiert für Sport.", "Er interessiert sich für Sport."],
    ]);
  });
  test("Dativobjekt", () => {
    repaired("de", [
      ["Ich helfe meine Mutter.", "Ich helfe meiner Mutter."],
      ["Das Buch gehört mein Bruder.", "Das Buch gehört meinem Bruder."],
      [
        "Ich gebe meine Mutter ein Geschenk.",
        "Ich gebe meiner Mutter ein Geschenk.",
      ],
    ]);
  });
  test("Relativ", () => {
    repaired("de", [
      [
        "Der Mann, das hier wohnt, ist nett.",
        "Der Mann, der hier wohnt, ist nett.",
      ],
      [
        "Die Frau, der hier arbeitet, heißt Anna.",
        "Die Frau, die hier arbeitet, heißt Anna.",
      ],
      ["Das Buch, die ich lese, ist gut.", "Das Buch, das ich lese, ist gut."],
      [
        "Der Film, der ich gesehen habe, war gut.",
        "Der Film, den ich gesehen habe, war gut.",
      ],
    ]);
  });
  test("Konjunktiv", () => {
    repaired("de", [
      ["Ich mochte einen Kaffee, bitte.", "Ich möchte einen Kaffee, bitte."],
      [
        "An deiner Stelle ich würde warten.",
        "An deiner Stelle würde ich warten.",
      ],
    ]);
  });
  test("Passiv", () => {
    repaired("de", [
      ["Das Fenster wurde öffnen.", "Das Fenster wurde geöffnet."],
      ["Das Haus wurde in 1990 gebaut.", "Das Haus wurde 1990 gebaut."],
    ]);
  });
  test("Komma Groß", () => {
    repaired("de", [
      ["Ich glaube dass er kommt.", "Ich glaube, dass er kommt."],
      ["Er sagt das er müde ist.", "Er sagt, dass er müde ist."],
    ]);
  });
  test("Vergleich", () => {
    repaired("de", [
      ["Er ist größer wie ich.", "Er ist größer als ich."],
      ["Sie ist so alt als ich.", "Sie ist so alt wie ich."],
      ["Das ist am besten Restaurant.", "Das ist das beste Restaurant."],
      [
        "Mein Auto ist schneller wie deins.",
        "Mein Auto ist schneller als deins.",
      ],
      ["Sie ist so groß als ich.", "Sie ist so groß wie ich."],
      [
        "Heute ist es mehr kalt als gestern.",
        "Heute ist es kälter als gestern.",
      ],
    ]);
  });
  test("Negation", () => {
    repaired("de", [
      ["Ich habe nicht Geld.", "Ich habe kein Geld."],
      ["Ich bin kein müde.", "Ich bin nicht müde."],
      ["Das ist nicht ein Problem.", "Das ist kein Problem."],
      ["Ich habe nicht Geld.", "Ich habe kein Geld."],
      ["Das ist kein richtig.", "Das ist nicht richtig."],
    ]);
  });
  test("Präposition Ort Zeit", () => {
    repaired("de", [
      ["Ich fahre zu Berlin.", "Ich fahre nach Berlin."],
      ["Ich gehe zu Hause.", "Ich gehe nach Hause."],
      ["Ich fahre nach die Türkei.", "Ich fahre in die Türkei."],
      ["In Montag habe ich Kurs.", "Am Montag habe ich Kurs."],
      ["Am Sommer fahren wir ans Meer.", "Im Sommer fahren wir ans Meer."],
      [
        "Am 2020 bin ich nach Deutschland gekommen.",
        "2020 bin ich nach Deutschland gekommen.",
      ],
      [
        "Für zwei Jahren lerne ich Deutsch.",
        "Seit zwei Jahren lerne ich Deutsch.",
      ],
    ]);
  });
  test("Kasus", () => {
    repaired("de", [
      ["Sie wohnt in die Stadt.", "Sie wohnt in der Stadt."],
      ["Wir gehen zum Schule.", "Wir gehen zur Schule."],
      ["Es gibt der Kurs am Montag.", "Es gibt den Kurs am Montag."],
      ["Wir haben zwei Hund.", "Wir haben zwei Hunde."],
      ["Ich warte für den Bus.", "Ich warte auf den Bus."],
      ["Ich habe Angst für Hunde.", "Ich habe Angst vor Hunden."],
      ["Ich bin gut geschlafen.", "Ich habe gut geschlafen."],
      ["Man muss ein Antrag stellen.", "Man muss einen Antrag stellen."],
    ]);
  });
  test("Artikel", () => {
    repaired("de", [
      ["Der Arbeit macht mir Spaß.", "Die Arbeit macht mir Spaß."],
    ]);
  });
  test("Kongruenz", () => {
    repaired("de", [["Die Zahlen stimmt nicht.", "Die Zahlen stimmen nicht."]]);
  });
  test("Präteritum", () => {
    repaired("de", [
      [
        "Sie entschiedete sich für die blaue Jacke.",
        "Sie entschied sich für die blaue Jacke.",
      ],
      ["Er gehte langsam nach Hause.", "Er ging langsam nach Hause."],
    ]);
  });
  test("Reflexiv", () => {
    repaired("de", [
      [
        "Ich interessiere für Geschichte.",
        "Ich interessiere mich für Geschichte.",
      ],
      [
        "Wir treffen uns und freuen auf den Abend.",
        "Wir treffen uns und freuen uns auf den Abend.",
      ],
    ]);
  });
  test("Präposition", () => {
    repaired("de", [
      ["Ich interessiere mich an Kunst.", "Ich interessiere mich für Kunst."],
      ["Ich fahre mit Bus zur Arbeit.", "Ich fahre mit dem Bus zur Arbeit."],
      ["Er kommt von Iran.", "Er kommt aus dem Iran."],
    ]);
  });
  test("Infinitiv", () => {
    repaired("de", [
      [
        "Ich muss in kurzer Zeit eine kleine Wohnung zu finden.",
        "Ich muss in kurzer Zeit eine kleine Wohnung finden.",
      ],
    ]);
  });
});

describe("a participle that can belong to two verbs", () => {
  test("the sentence says which verb is meant", () => {
    repaired("de", [
      ["Er hat ein Gespräch gefuhrt.", "Er hat ein Gespräch geführt."],
      ["Wir sind nach Köln gefuhrt.", "Wir sind nach Köln gefahren."],
      [
        "Ich habe das Heft auf den Tisch gelagt.",
        "Ich habe das Heft auf den Tisch gelegt.",
      ],
      ["Ich habe Milch geholen.", "Ich habe Milch geholt."],
      ["Er hat mir oft geholen.", "Er hat mir oft geholfen."],
      ["Ich habe in Bonn gewohnen.", "Ich habe in Bonn gewohnt."],
      ["Wir haben das Spiel gewohnen.", "Wir haben das Spiel gewonnen."],
      ["Er hat sich den Arm gebrocht.", "Er hat sich den Arm gebrochen."],
      ["Sie hat mir Tee gebrocht.", "Sie hat mir Tee gebracht."],
      ["Ich bin zu Hause gelieben.", "Ich bin zu Hause geblieben."],
      ["Sie hat ihn geretten.", "Sie hat ihn gerettet."],
      ["Ich habe den Film gesaht.", "Ich habe den Film gesehen."],
    ]);
  });
  test("where it does not, nothing is changed", () => {
    for (const text of [
      "Wer hat gewohnen?",
      "Er hat gelasen.",
      "Ich habe mein Handy zu Hause gelasen.",
      "Er hat im Bett gelagt.",
    ])
      expect(review("de", text).correction ?? null, text).toBeNull();
  });
});

describe("a second verb is not always the verb of the first subject", () => {
  test("Art und Weise, danke, and a subject behind the verb", () => {
    repaired("de", [
      ["Mir gefällt die Art und weise.", "Mir gefällt die Art und Weise."],
      ["Am Abend Ich war in Bonn.", "Am Abend war ich in Bonn."],
      ["Die Kollege sind nett.", "Die Kollegen sind nett."],
      ["Die Student sind müde.", "Die Studenten sind müde."],
      [
        "Ich habe mich sofort für drei Monaten angemeldet.",
        "Ich habe mich sofort für drei Monate angemeldet.",
      ],
      ["Ich wohne hier für drei Jahren.", "Ich wohne hier seit drei Jahren."],
    ]);
    for (const text of [
      "Der Kurs ist sehr bekannt und danke an alle Helfer.",
      "Wir haben als Gruppe - und hat der Staat - noch viel zu tun.",
    ])
      expect(review("de", text).correction ?? null, text).toBeNull();
  });
  test("use to is a past habit or a habit of today", () => {
    for (const text of [
      "He use to play tennis.",
      "My sister use to be shy.",
      "I use to live here.",
    ])
      expect(review("en", text).correction ?? null, text).toBeNull();
    repaired("en", [
      ["He use a car every day.", "He uses a car every day."],
      [
        "There are nearly 70 billions people.",
        "There are nearly 70 billion people.",
      ],
    ]);
  });
});

test("sein takes the nominative, also with Student and Kollege", () => {
  repaired("de", [
    ["Mein Bruder ist einen Student.", "Mein Bruder ist ein Student."],
    ["Das ist einen Kollege.", "Das ist ein Kollege."],
    ["Er ist einen Lehrer.", "Er ist ein Lehrer."],
    ["Ich bin einen neuen Student.", "Ich bin ein neuer Student."],
    ["Ich kenne einen Student.", "Ich kenne einen Studenten."],
  ]);
});

describe("the same words where they are right", () => {
  test("English", () => {
    untouched("en", [
      "The changes they suggested to the plan were small.",
      "She has worked here on and off for years.",
      "He asked for a week off.",
      "They speak very good French.",
      "The results were clean by any standard.",
      "People like a good story.",
      "I arrived two years before my brother did.",
      "The office gives advice, information and support.",
      "This time tomorrow I will be working.",
      "You may do either, or do neither.",
      "The team are proud of their work.",
      "There is a bus and two trains every hour.",
      "She made him tell the truth.",
      "I look forward to the weekend.",
      "He used to live here, and he is used to living alone.",
      "They stopped to smoke, and then they stopped smoking.",
      "I have never been there.",
      "Did she say she had gone home?",
      "Hardly anybody came.",
      "The news that he brought was good.",
      "We discussed about twenty ideas.",
      "The prince succeeded to the throne.",
      "We married in May.",
      "A number of people were waiting.",
      "He is the best player I have ever seen.",
      "What a good idea!",
      "The neatest room is upstairs.",
      "(The other day, I stopped at a shop.)",
      "He says the aliens embed themselves here and take our food.",
      "She thinks the owls nest here and hunt at night.",
      "They were queueing for an hour.",
      "The army bought new materiel.",
    ]);
  });
  test("German", () => {
    untouched("de", [
      "Ich gebe ihr Buch zurück.",
      "Das sind mit meine besten Freunde.",
      "Aus das Licht!",
      "Er ist mehr breit als lang.",
      "Er ist durch und durch ein Mann.",
      "Unter anderen Bedingungen wäre das möglich.",
      "Die Hilfe soll kleinen Betrieben zugutekommen.",
      "Ich freue mich auf den Sommer und über deinen Brief.",
      "Man kann mit einem Freund Freundschaft schließen.",
      "Sie ist eine der Ihren.",
      "Er sorgt sich um das Morgen.",
      "Wir helfen mit, das Zimmer aufzuräumen.",
      "Diese Arbeit muss heute erledigt werden.",
      "Diese Woche sind viele krank.",
      "Diese Arbeit können nur Fachleute machen.",
      "Das merken wir nicht, aber viele Tiere sondern starke Gerüche ab.",
      "Wirf den alten weg!",
      "Ich wollt’ nur kurz fragen.",
      "Um acht Uhr zu frühstücken ist schön.",
      "Was kann man daraus folgern?",
      "Er ist ein derber Kerl.",
      "Der Radschlag gelang ihr sofort.",
      "Willst du mittun?",
      "Der Fisch atmet durch die Kiemen.",
      "Die Abgase verseuchen die Luft.",
      "Er lugt um die Ecke.",
      "Ich habe eine Karte gemacht – ich mag meine Geschichten erzählen.",
      "Im Laden war nichts los, weil Sonntag war …",
      "Ich bin nicht dumm oder wir suchten unseren kleinen Hund.",
      "Ich sehe ein Haus und das neue Auto kann fahren und hat vier Türen.",
      "Sie ist einen Lehrer besuchen gegangen.",
      "Wir sind unseren Lehrern dankbar.",
      "Das gibt einem Arbeit.",
      "Es kostet einen Zeit, wenn man wartet.",
      "Das nimmt keinem Arbeit ab.",
      "Sie haben keine Zeit, aber sollen früher kommen.",
      "Weißt du, wann sie den Pass fälschen sollten?",
      "Er wollte Tango steppen.",
      "Wir wollen das Auto leasen.",
      "Die Resetlogik ist fertig.",
      "Ich löffle die Suppe.",
      "Das war ein heitrer Abend.",
      "Das Video ist in Belo Horizonte entstanden.",
      "Boris Becker spielt heute nicht.",
      "Das Present perfect ist eine englische Zeitform.",
    ]);
  });
});

describe("two readings get a question and no correction", () => {
  const asked = (language: Language, text: string) => {
    const r = review(language, text);
    expect(r.correction ?? null, text).toBeNull();
    return r.usageNote ?? r.spellingChoice;
  };
  test("one or several", () => {
    for (const text of [
      "Diese Aufgabe sind schwer.",
      "Diese neue Regel sind kompliziert.",
    ])
      expect(asked("de", text), text).toBeTruthy();
    const note = review("de", "Diese Aufgabe sind schwer.").usageNote;
    expect(note?.example).toBe("diese Aufgabe ist · diese Aufgaben sind");
  });
  test("a word between two others", () => {
    const r = review("en", "I bought peper in town.");
    expect(r.correction ?? null).toBeNull();
    expect(r.spellingChoice?.options.map((o) => o.word)).toEqual([
      "paper",
      "pepper",
    ]);
    // No meaning is known for these words, so no empty line is shown.
    expect(renderCorrectionFeedback(r)).not.toMatch(
      /<(?:small|span|p)[^>]*>\s*<\/(?:small|span|p)>/u,
    );
  });
});

test("a word that is also a name in the program does no harm", () => {
  const names = Object.getOwnPropertyNames(Object.prototype);
  for (const name of [...names, "prototype", "length"])
    for (const [language, frame] of [
      ["en", "She didn't _ it, and they _ every day."],
      ["en", "The _ is here, so we need a _."],
      ["de", "Ich habe viel für _ getan, weil _ ist gut."],
      ["de", "Diese _ sind schwer, und er hat _ gegangen."],
    ] as const)
      expect(
        () =>
          renderCorrectionFeedback(
            review(language, frame.replaceAll("_", name)),
          ),
        name,
      ).not.toThrow();
});

const finalText = (language: "de" | "en", response: string) => {
  const found = buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage: "en",
  });
  return found.spellingChoice ? "asks" : (found.correction ?? null);
};
test("a rule does not follow the wrong reading of the sentence", () => {
  for (const [language, draft, target] of [
    // vier has no ending, two Stock are floors, neun may mean neue.
    [
      "de",
      "Ich habe die letzte vier Jahren in Köln gewohnt.",
      "Ich habe die letzten vier Jahre in Köln gewohnt.",
    ],
    ["de", "Das Haus hat zwei oder drei Stock.", null],
    ["de", "Ich suche eine neun Wohnung.", null],
    [
      "de",
      "Es gibt auch eine andere Typ von Menschen.",
      "Es gibt auch einen anderen Typ von Menschen.",
    ],
    // The verb belongs to another subject than ich.
    ["de", "Ich habe gemerkt, dass ich mein Traum Beruf ist.", null],
    [
      "de",
      "Ich passe auf das Kind auf, und hat mein Mann das Essen gekocht.",
      null,
    ],
    [
      "de",
      "Damit man über Filme reden kann, und seine Bücher liest, muss man viel lernen.",
      null,
    ],
    [
      "de",
      "Er wohnt seit neun Monate in Dresden.",
      "Er wohnt seit neun Monaten in Dresden.",
    ],
    [
      "de",
      "Es ist klar, dass einen anderen Menschen zu töten ein Mord ist.",
      null,
    ],
    ["en", "They closed all sites that people use to organize a party.", null],
    // um du … kannst, kommen wurde, einer schöne Stadt
    [
      "de",
      "Ich gebe dir Geld, um du nach Berlin fahren kannst.",
      "Ich gebe dir Geld, damit du nach Berlin fahren kannst.",
    ],
    [
      "de",
      "Ich denke, dass er gern kommen wurde.",
      "Ich denke, dass er gern kommen würde.",
    ],
    ["de", "Ich weiß, dass das Haus gebaut wurde.", null],
    ["de", "München ist einer schöne Stadt.", "München ist eine schöne Stadt."],
    ["de", "Das ist einer alten Frau passiert.", null],
    [
      "de",
      "Es wäre schön, wenn ich nach die Schweiz als Au-pair gehe.",
      "Es wäre schön, wenn ich in die Schweiz als Au-pair gehe.",
    ],
    // The participle and the infinitive go to the end as well.
    [
      "de",
      "Er kommt nicht, weil sein Bruder hat gespielt im Garten.",
      "Er kommt nicht, weil sein Bruder im Garten gespielt hat.",
    ],
    [
      "de",
      "Man sagt, dass man soll lernen nur für die Prüfung.",
      "Man sagt, dass man nur für die Prüfung lernen soll.",
    ],
    [
      "de",
      "Das System ist in vielen Ländern eingefuhrt.",
      "Das System ist in vielen Ländern eingeführt.",
    ],
    ["en", "He is 18 years old student.", "He is an 18-year-old student."],
    ["en", "I am 28 years old and I live here.", null],
    [
      "en",
      "The letters on the card are slightly rised.",
      "The letters on the card are slightly raised.",
    ],
    [
      "en",
      "The bus is used by childrens like me.",
      "The bus is used by children like me.",
    ],
    [
      "en",
      "The childrens room is upstairs.",
      "The children's room is upstairs.",
    ],
    ["en", "My trip was in August of two thousand and eleven year.", null],
    ["en", "When I see him, I ask him how do you do.", null],
  ] as const)
    expect(finalText(language, draft), draft).toBe(target);
});
test("a spelling suggestion fits its place in the sentence", () => {
  for (const [language, draft, target] of [
    ["de", "Morgen fahre ich weg und Kätze bleiben im Haus.", null],
    ["de", "Mein Hund brauchts dreimal am Tag Futter.", null],
    ["de", "Du brauchts Geld.", "Du brauchst Geld."],
    [
      "de",
      "Ich bin freundlich und neugierieg.",
      "Ich bin freundlich und neugierig.",
    ],
    [
      "de",
      "Die Bedeutung des Themes ist klar.",
      "Die Bedeutung des Themas ist klar.",
    ],
    ["de", "Ein Sportler muss psysisch stark sein.", "asks"],
    [
      "en",
      "The thief was scaping from the police.",
      "The thief was escaping from the police.",
    ],
    ["en", "He was scaping the paint off the wall.", "asks"],
    [
      "en",
      "I had the priviledge of meeting her.",
      "I had the privilege of meeting her.",
    ],
    ["en", "He gave the book to sukh.", null],
    ["en", "Envide your friends to the party.", null],
    [
      "en",
      "There are many factores in this area.",
      "There are many factors in this area.",
    ],
    ["en", "I go to school evryday.", "I go to school every day."],
    [
      "en",
      "It was part of my evryday life.",
      "It was part of my everyday life.",
    ],
  ] as const)
    expect(finalText(language, draft), draft).toBe(target);
});
