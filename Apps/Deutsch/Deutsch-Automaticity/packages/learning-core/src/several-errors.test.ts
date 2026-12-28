import { describe, expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
import { joinedClauses } from "./joined-clauses";
import { meaningChanges } from "./meaning-guard";

type Language = "en" | "de";
type Pair = readonly [wrong: string, right: string];
const review = (
  language: Language,
  response: string,
  supportLanguage: "fa" | "en" | "de" = "en",
) =>
  buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage,
  });
const words = (text: string): string[] =>
  text.match(/[\p{L}\p{M}\d]+(?:['’-][\p{L}\p{M}\d]+)*|[^\s\p{L}\p{M}\d]/gu) ??
  [];
/** Words that only one of the two sentences has. */
const changed = (a: string, b: string) => {
  const left = words(b);
  const gone = words(a).filter((w) => {
    const at = left.indexOf(w);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
  return [...gone, ...left];
};
/** The sentence is right as it stands: no change, no remark about an error. */
const untouched = (language: Language, texts: readonly string[]) => {
  for (const text of texts) {
    const r = review(language, text);
    expect(r.correction ?? null, text).toBeNull();
    expect(r.points, text).toHaveLength(0);
    expect(r.response, text).toBe(text);
  }
};
/**
 * The whole sentence is right afterwards, every changed word has a reason of
 * its own in all three help languages, and a second look finds nothing more.
 */
const repaired = (language: Language, pairs: readonly Pair[]) => {
  for (const [wrong, right] of pairs) {
    for (const help of ["fa", "en", "de"] as const) {
      const r = review(language, wrong, help);
      expect(r.correction ?? null, wrong).toBe(right);
      expect(r.verdict, wrong).toBe("not_assessed");
      const named = r.points.flatMap((p) => [
        ...words(p.original),
        ...words(p.corrected),
      ]);
      for (const word of changed(wrong, right))
        expect(named, wrong + " · " + word).toContain(word);
      for (const point of r.points) {
        expect(point.original, wrong).not.toBe(point.corrected);
        expect(point.explanation.trim().length, wrong).toBeGreaterThan(11);
      }
      const reasons = r.points.map((p) => p.original + ">" + p.corrected);
      expect(reasons.length, wrong).toBeGreaterThan(0);
    }
    const again = review(language, right);
    expect(again.correction ?? null, right).toBeNull();
    expect(again.points, right).toHaveLength(0);
  }
};
/** The offline guard sees the same meaning before and after. */
const sameMeaning = (language: Language, pairs: readonly Pair[]) => {
  for (const [wrong, right] of pairs)
    expect(meaningChanges(language, wrong, right), wrong).toEqual([]);
};

describe("two to six errors in one sentence", () => {
  const english: readonly Pair[] = [
    [
      "He go to work evry day by car, but yesterday he walk.",
      "He goes to work every day by car, but yesterday he walked.",
    ],
    [
      "The train stoped at the village yesterday, and we was late.",
      "The train stopped at the village yesterday, and we were late.",
    ],
    [
      "Yesterday we goes to the park and we watch an film.",
      "Yesterday we went to the park and we watched a film.",
    ],
    [
      "She have two brother and they lives in Rome.",
      "She has two brothers and they live in Rome.",
    ],
    [
      "The childrens was happy becaus the bus were early.",
      "The children were happy because the bus was early.",
    ],
    [
      "I has three orange and she have a apple.",
      "I have three oranges and she has an apple.",
    ],
    [
      "We doesn't has time today, but tomorrow we can to meet.",
      "We don't have time today, but tomorrow we can meet.",
    ],
    [
      "She cook dinner and wash the plates.",
      "She cooks dinner and washes the plates.",
    ],
  ];
  const german: readonly Pair[] = [
    [
      "Ich hat zwei Bruder und meine Schwester wohnen in Bonn.",
      "Ich habe zwei Brüder und meine Schwester wohnt in Bonn.",
    ],
    [
      "Er wartet auf den Bus und lest ein Buch.",
      "Er wartet auf den Bus und liest ein Buch.",
    ],
    [
      "Meine Bruder ist krank, deshalb er bleibt heute zu Hause.",
      "Mein Bruder ist krank, deshalb bleibt er heute zu Hause.",
    ],
    [
      "Ich bin ins Kino gegangen und einen Film gesehen.",
      "Ich bin ins Kino gegangen und habe einen Film gesehen.",
    ],
    [
      "Mein Vater kauft ein Tisch und zwei Stuhl.",
      "Mein Vater kauft einen Tisch und zwei Stühle.",
    ],
    [
      "Wir hat gestern nach Berlin gefahren und haben viele Foto gemacht.",
      "Wir sind gestern nach Berlin gefahren und haben viele Fotos gemacht.",
    ],
    [
      "Weil ich ein Hund habe, ich gehe oft spazieren.",
      "Weil ich einen Hund habe, gehe ich oft spazieren.",
    ],
    [
      "Heute kaufe ich ein neuer Tisch und meine Schwester kaufen drei Buch.",
      "Heute kaufe ich einen neuen Tisch und meine Schwester kauft drei Bücher.",
    ],
  ];
  test("English", () => {
    repaired("en", english);
    sameMeaning("en", english);
    repaired("en", [
      [
        "My brother eat meat and drink milk.",
        "My brother eats meat and drinks milk.",
      ],
      [
        "My sister play tennis every day and sing in a choir.",
        "My sister plays tennis every day and sings in a choir.",
      ],
      [
        "My mother cook dinner and wash the plates.",
        "My mother cooks dinner and washes the plates.",
      ],
      [
        "The teacher open the door and sit down.",
        "The teacher opens the door and sits down.",
      ],
    ]);
  });
  test("German", () => {
    repaired("de", german);
    sameMeaning("de", german);
    repaired("de", [
      [
        "Am Montag wir haben ein Prüfung und der Bus fahren nicht.",
        "Am Montag haben wir eine Prüfung und der Bus fährt nicht.",
      ],
      [
        "Die Kinder hat im Garten gespielt und dann sie haben gegessen.",
        "Die Kinder haben im Garten gespielt und dann haben sie gegessen.",
      ],
      [
        "Die Frau, die hier wohnt, haben zwei Kind.",
        "Die Frau, die hier wohnt, hat zwei Kinder.",
      ],
    ]);
  });
  test("one word with two mistakes gets both reasons at once", () => {
    for (const [wrong, right] of [
      ["Ich hat nach Hause gegangen.", "Ich bin nach Hause gegangen."],
      ["Er haben nach Hause gegangen.", "Er ist nach Hause gegangen."],
      ["Wir hat nach Berlin gefahren.", "Wir sind nach Berlin gefahren."],
      ["Ich hat gestern angekommen.", "Ich bin gestern angekommen."],
    ] as const) {
      const r = review("de", wrong, "de");
      expect(r.correction, wrong).toBe(right);
      expect(r.points, wrong).toHaveLength(1);
      expect(r.points[0]!.explanation, wrong).toContain("sein");
      expect(r.points[0]!.explanation, wrong).toContain("Subjekt");
    }
  });
});

describe("a second verb shares the subject of the first one", () => {
  test("its ending follows that subject", () => {
    repaired("de", [
      ["Wir kochen und isst am Abend.", "Wir kochen und essen am Abend."],
      [
        "Mein Vater arbeitet in einer Schule und fahrt mit dem Rad.",
        "Mein Vater arbeitet in einer Schule und fährt mit dem Rad.",
      ],
      [
        "Sie liest die Zeitung und trinken Tee.",
        "Sie liest die Zeitung und trinkt Tee.",
      ],
    ]);
    repaired("en", [
      [
        "She gets up at six and have breakfast.",
        "She gets up at six and has breakfast.",
      ],
      [
        "He lives in Rome and work in a bank.",
        "He lives in Rome and works in a bank.",
      ],
    ]);
  });
  test("an infinitive, a noun or another subject behind und stays", () => {
    untouched("de", [
      "Ich will den Bus nehmen und die Karte kaufen.",
      "Er will essen und schlafen.",
      "Es gibt teure und billige Wohnungen.",
      "Eine Wohnung mieten ist hier teuer.",
      "Er lese viel und schreibe wenig, sagt seine Schwester.",
      "Meine Mutter kocht und mein Vater deckt den Tisch.",
      "Sie geht gern spazieren und liest viel.",
    ]);
    untouched("en", [
      "She likes books and plays.",
      "He wants to eat and sleep.",
      "They live and work in Rome.",
      "It means more people know its brand and use its products.",
      "He came home and cooked dinner.",
      "I saw my brother play tennis and sing.",
    ]);
  });
});

describe("a relative as the subject of an everyday verb", () => {
  test("the verb takes its ending even where it could be a noun", () => {
    repaired("en", [
      ["My brother drink milk.", "My brother drinks milk."],
      ["My mother cook dinner.", "My mother cooks dinner."],
      ["My baby sleep in this room.", "My baby sleeps in this room."],
      ["The film start at eight.", "The film starts at eight."],
      [
        "The nurse have changed the bandage.",
        "The nurse has changed the bandage.",
      ],
    ]);
    repaired("de", [
      ["Meine Schwester kaufen Brot.", "Meine Schwester kauft Brot."],
      ["Der Mann lesen ein Buch.", "Der Mann liest ein Buch."],
      ["Das Kind trinken Milch.", "Das Kind trinkt Milch."],
    ]);
  });
  test("a compound noun, an object in front or a wish stays", () => {
    untouched("en", [
      "The student work on display impressed me.",
      "The dog walk in the park made us happy.",
      "The office work is hard.",
      "I saw my brother play tennis.",
    ]);
    untouched("de", [
      "Meine Schwester haben zwei Kinder gesehen.",
      "Das Kind suchen zwei Frauen.",
    ]);
  });
});

describe("each half of a joined sentence is read on its own", () => {
  const halves = (language: Language, text: string) =>
    joinedClauses(text, language)?.map((c) => text.slice(c.start, c.end));
  test("where both halves are whole sentences", () => {
    expect(halves("de", "Er liest und du suchst deine Brille.")).toEqual([
      "Er liest",
      "du suchst deine Brille",
    ]);
    expect(halves("en", "The bus was late, and you are early today.")).toEqual([
      "The bus was late",
      "you are early today",
    ]);
  });
  test("not where the second part may still belong to the first", () => {
    for (const text of [
      "Ich will den Bus und die Bahn nehmen.",
      "Er liest und schreibt viel.",
      "Mein Bruder und meine Schwester wohnen in Rom.",
    ])
      expect(halves("de", text), text).toBeUndefined();
    for (const text of [
      "My brother and my sister live in Rome.",
      "She sings and dances.",
      "I know Tom and his sister well.",
    ])
      expect(halves("en", text), text).toBeUndefined();
  });
});

describe("how many", () => {
  test("a number above one takes the plural", () => {
    repaired("de", [
      ["Auf dem Tisch liegen drei Buch.", "Auf dem Tisch liegen drei Bücher."],
      ["Sie kommt mit zwei Kind.", "Sie kommt mit zwei Kindern."],
      ["Ich habe viele Freund.", "Ich habe viele Freunde."],
    ]);
    repaired("en", [
      ["I have two question.", "I have two questions."],
      [
        "There are three box in the kitchen.",
        "There are three boxes in the kitchen.",
      ],
      ["He has many friend.", "He has many friends."],
    ]);
  });
  test("a cardinal in the place of an ordinal is left open", () => {
    for (const open of [
      "Der drei Bus fährt zum Markt.",
      "Die zwei Tür ist rechts.",
      "Das ist die drei Frage.",
    ])
      expect(review("de", open).correction ?? null, open).toBeNull();
  });
  test("measures, labels, verbs and mass nouns stay", () => {
    untouched("de", [
      "Ich trinke zwei Glas Wein.",
      "Das kostet drei Euro.",
      "Ich brauche noch einige Zeit.",
      "Sie legen viel Wert auf Ruhe.",
      "Wir haben Zimmer drei und Tisch vier.",
      "Er fragt, warum viele die Ausbildung abbrechen.",
    ]);
    untouched("en", [
      "She bought two orange shirts.",
      "It is a two hour flight.",
      "Several argue for a freeze and two reason from precedent.",
      "Many question the result.",
      "We saw two sheep and three fish.",
    ]);
  });
});

describe("a masculine direct object", () => {
  test("takes -en once the subject is known", () => {
    repaired("de", [
      ["Wir nehmen der Bus.", "Wir nehmen den Bus."],
      ["Sie isst ein Apfel.", "Sie isst einen Apfel."],
      ["Mein Vater nimmt der Bus.", "Mein Vater nimmt den Bus."],
      ["Er trägt ein roter Schal.", "Er trägt einen roten Schal."],
      ["Wir haben der Zug verpasst.", "Wir haben den Zug verpasst."],
      [
        "Mein Vater kauft ein Tisch und ein Stuhl.",
        "Mein Vater kauft einen Tisch und einen Stuhl.",
      ],
    ]);
  });
  test("a subject, a predicate noun or an open reading stays", () => {
    untouched("de", [
      "Er ist ein guter Freund.",
      "Das ist mein Hund.",
      "Den Kuchen isst der Hund.",
      "Heute kommt ein Freund und hilft mir.",
      "Ich kaufe Brot und ein Freund holt Milch.",
    ]);
    // The physician may be the visitor: Meine Mutter besucht der Arzt.
    for (const open of [
      "Meine Mutter besucht der Arzt.",
      "Meine Mutter erreicht der Brief nicht.",
      "Meine Schwester sucht ein Hund.",
      "Sie trifft ein Ball.",
    ])
      expect(review("de", open).correction ?? null, open).toBeNull();
  });
});

describe("the article of a subject", () => {
  test("fits the noun", () => {
    repaired("de", [
      ["Die Mann arbeitet heute.", "Der Mann arbeitet heute."],
      ["Mein Mutter kocht gern.", "Meine Mutter kocht gern."],
      ["Diese Buch ist neu.", "Dieses Buch ist neu."],
      ["Das Kinder spielen im Hof.", "Die Kinder spielen im Hof."],
    ]);
  });
  test("with a plural verb it is the noun that lacks its plural", () => {
    repaired("de", [
      ["Die Haus sind alt.", "Die Häuser sind alt."],
      ["Die Kind spielen im Garten.", "Die Kinder spielen im Garten."],
      ["Die Mann arbeiten viel.", "Die Männer arbeiten viel."],
    ]);
    untouched("de", ["Die Lehrer sind nett.", "Die Zimmer sind hell."]);
  });
  test("a dative, a relative or an open reading stays", () => {
    untouched("de", [
      "Der Frau hilft niemand.",
      "Der Mutter gefällt das Kleid.",
      "Dem Kind ist kalt.",
      "Den Kindern geht es gut.",
      "Der See ist kalt und die See ist rau.",
    ]);
    expect(
      review("de", "Der Kind sucht der Hund.").correction ?? null,
    ).toBeNull();
  });
});

describe("a finished time", () => {
  test("puts the verb into the past", () => {
    repaired("en", [
      ["Yesterday I go to the cinema.", "Yesterday I went to the cinema."],
      ["Last week we visit my aunt.", "Last week we visited my aunt."],
      ["We play football two days ago.", "We played football two days ago."],
    ]);
  });
  test("a habit, a plan or the present stays", () => {
    untouched("en", [
      "Every day I go to school.",
      "I still remember the film we saw last week.",
      "She lives in the house that they built last year.",
      "I go to school by bus.",
    ]);
  });
  test("a time in front of an English clause hides no other mistake", () => {
    repaired("en", [
      ["Tomorrow we can to meet.", "Tomorrow we can meet."],
      ["Every day my father go to work.", "Every day my father goes to work."],
      [
        "On Mondays my sister play tennis.",
        "On Mondays my sister plays tennis.",
      ],
      ["In the morning he drink coffee.", "In the morning he drinks coffee."],
    ]);
    untouched("en", ["Every day life is hard.", "Now the train is late."]);
  });
});

describe("small words and regular slips", () => {
  test("a word that cannot stand here is replaced", () => {
    repaired("en", [
      ["I have alot of work.", "I have a lot of work."],
      ["I cant come today.", "I can't come today."],
      ["Do you know were the station is?", "Do you know where the station is?"],
      ["I met a lot of peoples.", "I met a lot of people."],
      ["Is this you bag?", "Is this your bag?"],
      ["I was at home wen you called.", "I was at home when you called."],
      ["The childrens' books are here.", "The children's books are here."],
      ["She maked a cake.", "She made a cake."],
      ["We goed to school.", "We went to school."],
    ]);
    repaired("de", [
      ["Er hat einen Kuchen gebackt.", "Er hat einen Kuchen gebacken."],
      ["Du fahrst mit dem Bus.", "Du fährst mit dem Bus."],
      ["Er lest ein Buch.", "Er liest ein Buch."],
      ["Es gibt viele Problme.", "Es gibt viele Probleme."],
    ]);
  });
  test("where two words fit equally well, neither is chosen", () => {
    for (const open of [
      "Wir haben Problme mit der Familie.",
      "Er fährt nach eine andere Land.",
      "Sie hat ein Paket gekommen.",
    ])
      expect(review("de", open).correction ?? null, open).toBeNull();
    for (const open of [
      "The man run to his friends and sought help.",
      "People build big and laxuries houses.",
    ])
      expect(review("en", open).correction ?? null, open).toBeNull();
  });
  test("the same spellings stay where they are right", () => {
    untouched("en", [
      "They were at home.",
      "The peoples of Europe have many languages.",
      "I hope you like it.",
      "He is used to cant and jargon.",
    ]);
    untouched("de", [
      "Während des letzten Jahres haben sie viel gelernt.",
      "Nach einer langen Reise sind wir müde.",
      "Meiner Meinung nach ist das eine gute Idee.",
      "Er ist gestern mit dem Bus gekommen.",
      "Sie hat ein Paket bekommen.",
    ]);
  });
});
