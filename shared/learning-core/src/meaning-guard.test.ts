import { describe, expect, test } from "bun:test";
import { meaningChanges, type MeaningKind } from "./meaning-guard";

// Each line holds a draft and a suggestion that says something else. The
// guard has to notice it, whatever the reason for the suggestion was.
type Pairs = readonly (readonly [draft: string, suggestion: string])[];
const changes: Record<
  string,
  { kinds: readonly MeaningKind[]; en: Pairs; de: Pairs }
> = {
  "who does what to whom": {
    kinds: ["roles", "person", "name", "content", "number", "incomplete"],
    en: [
      ["The dog chased the cat.", "The cat chased the dog."],
      ["Anna called Peter.", "Peter called Anna."],
      ["He helped her.", "She helped him."],
      ["The boys Tom knows live here.", "The boys Tom know live here."],
      ["My sister visited my aunt.", "My aunt visited my sister."],
    ],
    de: [
      ["Tom haben die Kinder eingeladen.", "Tom hat die Kinder eingeladen."],
      ["Den Hund beißt der Mann.", "Der Hund beißt den Mann."],
      ["Anna ruft Peter an.", "Peter ruft Anna an."],
      ["Er hilft ihr.", "Sie hilft ihm."],
      [
        "Die Lehrerin sehen die Kinder oft.",
        "Die Lehrerin sieht die Kinder oft.",
      ],
    ],
  },
  "yes or no": {
    kinds: ["polarity", "certainty"],
    en: [
      ["I do not like this film.", "I do like this film."],
      ["She never eats meat.", "She always eats meat."],
      ["The answer was useful.", "The answer was useless."],
      ["Nobody knew the way.", "Everybody knew the way."],
      ["We left without money.", "We left with money."],
      ["This rule is important.", "This rule is unimportant."],
    ],
    de: [
      ["Ich mag diesen Film nicht.", "Ich mag diesen Film."],
      ["Sie isst nie Fleisch.", "Sie isst immer Fleisch."],
      ["Ich habe kein Auto.", "Ich habe ein Auto."],
      ["Niemand kannte den Weg.", "Jeder kannte den Weg."],
      ["Wir gingen ohne Geld los.", "Wir gingen mit Geld los."],
      ["Das ist möglich.", "Das ist unmöglich."],
    ],
  },
  "now, then or later": {
    kinds: ["tense", "certainty", "mood"],
    en: [
      ["She works in a bank.", "She worked in a bank."],
      ["They lived near the river.", "They live near the river."],
      ["The shop is closed.", "The shop was closed."],
      ["I have seen the film.", "I had seen the film."],
      ["The train leaves at six.", "The train left at six."],
    ],
    de: [
      ["Sie arbeitet in einer Bank.", "Sie arbeitete in einer Bank."],
      ["Wir wohnten am Fluss.", "Wir wohnen am Fluss."],
      ["Der Laden ist geschlossen.", "Der Laden war geschlossen."],
      ["Ich habe den Film gesehen.", "Ich hatte den Film gesehen."],
      ["Er verliert oft seinen Schlüssel.", "Er verlor oft seinen Schlüssel."],
      ["Sie erinnert sich an den Tag.", "Sie erinnerte sich an den Tag."],
    ],
  },
  "real or imagined": {
    kinds: ["mood", "certainty", "tense"],
    en: [
      ["I will help you.", "I would help you."],
      ["We could meet on Friday.", "We can meet on Friday."],
      [
        "It is vital that she know the rule.",
        "It is vital that she knows the rule.",
      ],
    ],
    de: [
      ["Ich habe Zeit.", "Ich hätte Zeit."],
      ["Er sagt, er sei krank.", "Er sagt, er ist krank."],
      ["Wir würden gern kommen.", "Wir werden gern kommen."],
      ["Das wäre eine gute Lösung.", "Das war eine gute Lösung."],
    ],
  },
  "one or several": {
    kinds: ["number", "unclear", "roles", "content"],
    en: [
      ["I bought the book yesterday.", "I bought the books yesterday."],
      [
        "She was putting the children to bed.",
        "She was putting the child to bed.",
      ],
      ["We met the neighbours.", "We met the neighbour."],
    ],
    de: [
      ["Ich habe das Buch gekauft.", "Ich habe die Bücher gekauft."],
      ["Wir trafen die Freunde.", "Wir trafen den Freund."],
      ["Die Lampen sind neu.", "Die Lampe ist neu."],
    ],
  },
  "names of people and places": {
    kinds: ["name", "content", "roles"],
    en: [
      ["We met Laura in Bremen.", "We met Laura in Berlin."],
      ["Marta wrote the letter.", "Maria wrote the letter."],
      ["Jana wrote the letter.", "Jan wrote the letter."],
      ["They moved to Leeds.", "They moved."],
    ],
    de: [
      ["Wir trafen Laura in Bremen.", "Wir trafen Laura in Berlin."],
      ["Marta schrieb den Brief.", "Maria schrieb den Brief."],
      ["Sie zogen nach Halle.", "Sie zogen nach Hause."],
    ],
  },
  "numbers, dates and times": {
    kinds: ["quantity", "time", "amount", "content"],
    en: [
      ["The course costs 40 euros.", "The course costs 14 euros."],
      ["We need three chairs.", "We need two chairs."],
      ["The meeting is on Monday.", "The meeting is on Tuesday."],
      ["She was born in 1987.", "She was born in 1978."],
      ["The train leaves at 7:15.", "The train leaves at 7:50."],
      ["We leave tomorrow.", "We leave today."],
    ],
    de: [
      ["Der Kurs kostet 40 Euro.", "Der Kurs kostet 14 Euro."],
      ["Wir brauchen drei Stühle.", "Wir brauchen zwei Stühle."],
      ["Das Treffen ist am Montag.", "Das Treffen ist am Dienstag."],
      ["Sie wurde 1987 geboren.", "Sie wurde 1978 geboren."],
      ["Der Zug fährt um 7:15 Uhr.", "Der Zug fährt um 7:50 Uhr."],
      ["Wir fahren morgen.", "Wir fahren heute."],
    ],
  },
  "cause, condition and result": {
    kinds: ["relation", "content"],
    en: [
      ["I stayed because it rained.", "I stayed although it rained."],
      ["She left before he arrived.", "She left after he arrived."],
      ["Call me if you need help.", "Call me unless you need help."],
      [
        "He was ill, so he stayed at home.",
        "He was ill, but he stayed at home.",
      ],
    ],
    de: [
      ["Ich blieb, weil es regnete.", "Ich blieb, obwohl es regnete."],
      ["Sie ging, bevor er kam.", "Sie ging, nachdem er kam."],
      [
        "Er war krank, deshalb blieb er zu Hause.",
        "Er war krank, trotzdem blieb er zu Hause.",
      ],
      ["Wir warten, bis der Bus kommt.", "Wir warten, wenn der Bus kommt."],
    ],
  },
  "certain, possible, allowed or required": {
    kinds: ["certainty", "mood"],
    en: [
      ["You must wear a helmet.", "You can wear a helmet."],
      ["She may be at home.", "She must be at home."],
      ["The plan will probably work.", "The plan will certainly work."],
      ["It might rain.", "It will rain."],
    ],
    de: [
      ["Du musst einen Helm tragen.", "Du kannst einen Helm tragen."],
      ["Sie darf heute kommen.", "Sie muss heute kommen."],
      ["Er kommt vielleicht mit.", "Er kommt sicher mit."],
      ["Wir sollen hier warten.", "Wir wollen hier warten."],
    ],
  },
  "how much or how many": {
    kinds: ["amount", "quantity"],
    en: [
      ["All students passed.", "Some students passed."],
      ["Few people came.", "Many people came."],
      ["We always eat at noon.", "We often eat at noon."],
    ],
    de: [
      ["Alle Gäste blieben.", "Einige Gäste blieben."],
      ["Wenige Leute kamen.", "Viele Leute kamen."],
      ["Wir essen immer um zwölf.", "Wir essen oft um zwölf."],
    ],
  },
  "long sentences with several clauses": {
    kinds: [
      "polarity",
      "relation",
      "tense",
      "certainty",
      "mood",
      "roles",
      "person",
      "quantity",
      "number",
      "amount",
      "time",
      "name",
    ],
    en: [
      [
        "Although the report was late, the board accepted it because no figure was wrong.",
        "Because the report was late, the board accepted it although no figure was wrong.",
      ],
      [
        "The teacher who praised Anna said that the test had not been easy.",
        "The teacher who praised Anna said that the test had been easy.",
      ],
      [
        "If the bridge is closed, we will take the ferry that leaves at nine.",
        "If the bridge is closed, we would take the ferry that leaves at nine.",
      ],
    ],
    de: [
      [
        "Obwohl der Bericht spät kam, nahm der Rat ihn an, weil keine Zahl falsch war.",
        "Weil der Bericht spät kam, nahm der Rat ihn an, obwohl keine Zahl falsch war.",
      ],
      [
        "Die Lehrerin, die Anna lobte, sagte, dass der Test nicht leicht gewesen sei.",
        "Die Lehrerin, die Anna lobte, sagte, dass der Test leicht gewesen sei.",
      ],
      [
        "Wenn die Brücke gesperrt ist, nehmen wir die Fähre, die um neun Uhr fährt.",
        "Wenn die Brücke gesperrt ist, nehmen wir die Fähre, die um zehn Uhr fährt.",
      ],
    ],
  },
};

describe("a suggestion with another meaning is withheld", () => {
  for (const [title, { kinds, en, de }] of Object.entries(changes))
    for (const [language, pairs] of [
      ["en", en],
      ["de", de],
    ] as const)
      test(`${language}: ${title}`, () => {
        for (const [draft, suggestion] of pairs) {
          const found = meaningChanges(language, draft, suggestion);
          expect({ draft, suggestion, found: found.length > 0 }).toEqual({
            draft,
            suggestion,
            found: true,
          });
          expect(kinds).toContain(found[0]!.kind);
        }
      });
});

describe("a correction that keeps the meaning passes", () => {
  const pass: Record<"en" | "de", Pairs> = {
    en: [
      // agreement, verb form and articles
      ["She go to school every day.", "She goes to school every day."],
      [
        "The evidence collected in two towns suggest a trend.",
        "The evidence collected in two towns suggests a trend.",
      ],
      [
        "The suggestion that both plans should be dropped have been discussed.",
        "The suggestion that both plans should be dropped has been discussed.",
      ],
      ["Yesterday I go to the market.", "Yesterday I went to the market."],
      [
        "My sister have bought two ticket and she want to invite a friend.",
        "My sister has bought two tickets and she wants to invite a friend.",
      ],
      ["He bought a umbrella.", "He bought an umbrella."],
      [
        "They found several error that was easy to fix.",
        "They found several errors that were easy to fix.",
      ],
      ["She can sings.", "She can sing."],
      ["I have went home.", "I have gone home."],
      [
        "How long have this machine be here?",
        "How long has this machine been here?",
      ],
      // words that are easy to mix up
      ["You could of told me.", "You could have told me."],
      ["I very like this song.", "I really like this song."],
      [
        "We received two useful informations.",
        "We received two useful pieces of information.",
      ],
      [
        "Prices raised from 10 to 15 dollars.",
        "Prices rose from 10 to 15 dollars.",
      ],
      ["Their views differ to ours.", "Their views differ from ours."],
      ["It depends of the weather.", "It depends on the weather."],
      // spelling
      ["We attended two evening cources.", "We attended two evening courses."],
      ["I study every moring.", "I study every morning."],
      ["It was a great honr to meet you.", "It was a great honor to meet you."],
      ["The fahter's bike was stolen.", "The father's bike was stolen."],
      ["We flew to Lodnon.", "We flew to London."],
      // word order
      ["Where you live?", "Where do you live?"],
      ["I like very much music.", "I like music very much."],
    ],
    de: [
      ["Ich gehe zu Schule.", "Ich gehe zur Schule."],
      ["Gestern gehe ich ins Kino.", "Gestern ging ich ins Kino."],
      ["Er hat den Brief geschreibt.", "Er hat den Brief geschrieben."],
      ["Die Straße ist gesperrt geworden.", "Die Straße ist gesperrt worden."],
      ["Ich habe nach Hause gegangen.", "Ich bin nach Hause gegangen."],
      [
        "Das ist das Foto, dass mein Bruder gemacht hat.",
        "Das ist das Foto, das mein Bruder gemacht hat.",
      ],
      ["Kannst du mir hilfst?", "Kannst du mir helfen?"],
      [
        "Er sprach mit den örtlichen Vereine.",
        "Er sprach mit den örtlichen Vereinen.",
      ],
      ["Ich trinke gern heiße Tee.", "Ich trinke gern heißen Tee."],
      [
        "Der Einfluss der Regeln auf die Preise sind groß.",
        "Der Einfluss der Regeln auf die Preise ist groß.",
      ],
      ["Weil ich habe keine Zeit.", "Weil ich keine Zeit habe."],
      ["Heute ich gehe ins Büro.", "Heute gehe ich ins Büro."],
      ["Ich freue mich auf der Urlaub.", "Ich freue mich auf den Urlaub."],
      ["Er wartet für den Bus.", "Er wartet auf den Bus."],
      ["Ich interessiere mich über Musik.", "Ich interessiere mich für Musik."],
      ["Das ist miene Tasche.", "Das ist meine Tasche."],
      ["Der Kurs könnte morgen beginen.", "Der Kurs könnte morgen beginnen."],
      ["Mein Auto ist teuer als deins.", "Mein Auto ist teurer als deins."],
      [
        "Entgegen der weit verbreitete Annahme stimmt das.",
        "Entgegen der weit verbreiteten Annahme stimmt das.",
      ],
      [
        "Viele lernende wünschen sich mehr Zeit.",
        "Viele Lernende wünschen sich mehr Zeit.",
      ],
    ],
  };
  for (const language of ["en", "de"] as const)
    for (const [draft, suggestion] of pass[language])
      test(`${language}: ${draft}`, () => {
        expect(meaningChanges(language, draft, suggestion)).toEqual([]);
      });
});

describe("a half correction and an open question are withheld too", () => {
  const cases: readonly (readonly [
    "en" | "de",
    string,
    string,
    MeaningKind,
  ])[] = [
    // salts, helped: the change does not lead to a correct sentence.
    ["en", "I need a few salt.", "I need a few salts.", "incomplete"],
    ["en", "Who did called you?", "Who did call you?", "incomplete"],
    ["en", "It snow last night.", "It snows last night.", "incomplete"],
    [
      "en",
      "Althought it rained, we left.",
      "Although't it rained, we left.",
      "incomplete",
    ],
    [
      "de",
      "Er interessiert ihm für Musik.",
      "Er interessiert ihn für Musik.",
      "incomplete",
    ],
    [
      "de",
      "Er ist besoffen geworden.",
      "Er ist besoffen worden.",
      "incomplete",
    ],
    [
      "de",
      "Sie ist bekannt geworden.",
      "Sie ist bekannt worden.",
      "incomplete",
    ],
    // I agree or I am agreeing, one door or several?
    ["en", "I am agree with you.", "I am agreeing with you.", "unclear"],
    [
      "en",
      "I want to invet something.",
      "I want to invest something.",
      "unclear",
    ],
    ["de", "Die Tür sind offen.", "Die Tür ist offen.", "unclear"],
    ["de", "Die Fasche ist leer.", "Die Tasche ist leer.", "unclear"],
  ];
  for (const [language, draft, suggestion, kind] of cases)
    test(`${language}: ${draft} → ${suggestion}`, () => {
      expect(
        meaningChanges(language, draft, suggestion).map((c) => c.kind),
      ).toContain(kind);
    });
});

test("the same sentence has no change", () => {
  for (const language of ["en", "de"] as const)
    for (const same of [
      "",
      "Hallo!",
      "We leave at 7:15.",
      "Tom haben die Kinder eingeladen.",
    ])
      expect(meaningChanges(language, same, same)).toEqual([]);
});
