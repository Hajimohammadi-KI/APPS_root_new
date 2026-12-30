import { describe, expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
import { pastForm } from "./german-word-roles";

const review = (language: "en" | "de", response: string) =>
  buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage: "en",
  });
const untouched = (language: "en" | "de", texts: readonly string[]) => {
  for (const text of texts) {
    const r = review(language, text);
    expect(r.correction ?? null, text).toBeNull();
    expect(r.points, text).toHaveLength(0);
    expect(r.spellingChoice, text).toBeUndefined();
    expect(r.draftHint, text).toBeUndefined();
    expect(r.response, text).toBe(text);
  }
};
const repaired = (
  language: "en" | "de",
  pairs: readonly (readonly [string, string])[],
) => {
  for (const [wrong, right] of pairs) {
    const r = review(language, wrong);
    expect(r.correction ?? null, wrong).toBe(right);
    expect(r.verdict, wrong).toBe("not_assessed");
    expect(review(language, right).correction ?? null, right).toBeNull();
  }
};

describe("a rare verb form is not a spelling mistake", () => {
  test("hypothetical and past forms that fit their clause stay", () => {
    untouched("de", [
      "Was wäre gewonnen, wenn wir den Termin ein weiteres Mal verschöben?",
      "Der Hinweis, den ich zunächst überlas, war entscheidend.",
      "Es wäre schade, wenn die Hitze das Gemüse verdürbe.",
      "Es wäre klüger, wenn sie die Entscheidung verschöbe.",
      "Wenn die Eltern mehr Zeit mitbrächten, bliebe es ruhiger.",
      "Es wäre gut, wenn alle ihre Einwände sorgfältig abwögen.",
      "Es half niemandem, dass er die Warnung überlas.",
      "Die Lehrerin, die den Text laut vorlas, sprach langsam.",
      "Wenn wir die Regel aufhöben, gäbe es Streit.",
      "Ihr bewiest viel Geduld.",
      "Du verwiest auf den zweiten Absatz.",
      "Ihr rietet uns zur Vorsicht.",
      "Es wäre schön, wenn die Kinder ein Lied mitsängen.",
    ]);
  });

  test("a misspelled participle, imperative or person is still repaired", () => {
    repaired("de", [
      ["Er hat mich verlasen.", "Er hat mich verlassen."],
      ["Er bewiest viel Mut.", "Er beweist viel Mut."],
      ["Sie wollen das Gesetz erlasen.", "Sie wollen das Gesetz erlassen."],
      ["Bitte überlas das mir.", "Bitte überlass das mir."],
      ["Das ist teilwiese richtig.", "Das ist teilweise richtig."],
      [
        "Ich lese zuerst den Text und schriebe danach eine Mail.",
        "Ich lese zuerst den Text und schreibe danach eine Mail.",
      ],
    ]);
  });

  test("the form decides who can be the subject", () => {
    expect([...pastForm("überlas")!]).toEqual(["any"]);
    expect([...pastForm("verwiest")!].sort()).toEqual(["du", "ihr"]);
    expect(pastForm("verschöben")).toBeDefined();
    for (const word of ["gelas", "gekam", "schreibe", "kaufte", "Termin"])
      expect(pastForm(word), word).toBeUndefined();
  });

  test("ge- with a past stem leads to the participle of the same verb", () => {
    repaired("de", [
      ["Ich habe das Buch gelasen.", "Ich habe das Buch gelesen."],
      ["Er hat eine Rede gehielt.", "Er hat eine Rede gehalten."],
      ["Ich habe laut gerieft.", "Ich habe laut gerufen."],
      [
        "Wir haben den Schlüssel gefanden.",
        "Wir haben den Schlüssel gefunden.",
      ],
      ["Sie hat zu viel Kaffee getrank.", "Sie hat zu viel Kaffee getrunken."],
    ]);
    untouched("de", [
      "Der Film gefiel uns sehr.",
      "Er gestand den Fehler sofort.",
      "Das Wasser gefror über Nacht.",
    ]);
  });
});

describe("seit is a conjunction or a preposition", () => {
  test("the subject of a seit clause keeps its case", () => {
    untouched("de", [
      "Seit das Kind allein einschläft, sind die Abende ruhiger.",
      "Seit der Zug wieder fährt, komme ich pünktlich an.",
      "Seit mein Bruder in Köln studiert, telefonieren wir jeden Sonntag.",
      "Seit die Kinder zur Schule gehen, arbeitet sie wieder.",
      "Seit das Geschäft schließen musste, steht das Haus leer.",
      "Seit das alte Kino umgebaut wurde, ist dort mehr los.",
      "Es ist ruhiger, seit das Kind zur Schule geht.",
      "Er ist zufrieden, seit der Umbau fertig ist.",
    ]);
  });

  test("the preposition still takes the dative", () => {
    untouched("de", [
      "Seit dem Umzug wohnt sie in Bern.",
      "Seit der Operation geht es ihm besser.",
      "Weil ich seit einem Jahr hier wohne, kenne ich alle.",
    ]);
    repaired("de", [
      [
        "Seit das Umzug wohnt sie in Bern.",
        "Seit dem Umzug wohnt sie in Bern.",
      ],
      [
        "Seit die Operation geht es ihm besser.",
        "Seit der Operation geht es ihm besser.",
      ],
      [
        "Ich lerne seit ein Jahr Deutsch.",
        "Ich lerne seit einem Jahr Deutsch.",
      ],
      [
        "Weil ich seit ein Jahr hier wohne, kenne ich alle.",
        "Weil ich seit einem Jahr hier wohne, kenne ich alle.",
      ],
      [
        "Seit die Planung für den Umbau steht lässt sich der Termin nennen.",
        "Seit die Planung für den Umbau steht, lässt sich der Termin nennen.",
      ],
    ]);
  });
});

describe("a verb after a pronoun is not a noun", () => {
  test("das, die and den can stand alone", () => {
    untouched("de", [
      "Das frage ich mich auch.",
      "Wir wollen das regeln.",
      "Er hat mir das angeboten.",
      "Den treffen wir heute.",
      "Dem folge ich gern.",
      "Ich weiß, dass er das unterschied.",
      "Die stellen wir später vor.",
      "Wer behauptet, die Notiz, auf die ich mich berufe, sei gefälscht, muss das belegen.",
      "Wer so etwas sagt, sollte das auch belegen.",
      "Kannst du das berichten?",
    ]);
  });

  test("a noun after its article still needs a capital", () => {
    repaired("de", [
      ["Ich kenne die regeln.", "Ich kenne die Regeln."],
      ["Die frage ist schwer.", "Die Frage ist schwer."],
      ["Das belegen ist schwer.", "Das Belegen ist schwer."],
      ["Wir haben zwei stunden Zeit.", "Wir haben zwei Stunden Zeit."],
    ]);
  });
});

describe("literary word order is not an error", () => {
  test("a condition that starts with its verb allows both orders", () => {
    untouched("de", [
      "Hätte es noch eines Beweises für ihre Entschlossenheit bedurft, sie hätte ihn an jenem Abend erbracht.",
      "Wäre ihm auch nur ein Hauch von Zweifel anzumerken gewesen, ich hätte nachgefragt.",
      "Wäre nicht das Rauschen gewesen, wir hätten uns längst im Landesinneren gewähnt.",
      "Hätte er gefragt, die Kollegin hätte geholfen.",
      "Wären die Karten billiger gewesen, wir wären alle gekommen.",
      "Was auch geschieht, ich bleibe hier.",
      "Ob es regnet oder schneit, wir gehen jeden Tag hinaus.",
      "Was mich betrifft, ich bin zufrieden.",
      "Wie gesagt, ich bin morgen nicht da.",
      "Wenn du mich fragst, ich würde den früheren Zug nehmen.",
    ]);
    for (const text of [
      "Hätte er gefragt, sie hätte geholfen.",
      "Wäre nicht das Rauschen gewesen, wir hätten uns längst im Landesinneren gewähnt.",
    ])
      expect(review("de", text).usageNote, text).toBeUndefined();
  });

  test("an unclear case gets an optional style or grammar note, never a correction", () => {
    const cases = [
      "Sollte die Nachfrage sinken, wir würden den Preis anpassen.",
      "Hätte ich mehr Zeit, ich würde jeden Tag kochen.",
      "Wenn ich du wäre, ich würde das nicht machen.",
      "Wenn wir das gewusst hätten, wir hätten früher angerufen.",
      "Wenn du mich brauchst, ich bin im Büro.",
      "Wenn Sie Fragen haben, ich bin bis fünf erreichbar.",
    ];
    untouched("de", cases);
    for (const text of cases) {
      const note = review("de", text).usageNote;
      // Irreale wenn-Sätze erläutern nun die grammatische V2-Regel;
      // literarische und gesprochene Anschlüsse bleiben Stilhinweise.
      expect(note?.kind, text).toBe(
        /^(?:Wenn ich du wäre|Wenn wir das gewusst hätten)/u.test(text)
          ? "grammar"
          : "style",
      );
      expect(note?.message, text).not.toMatch(
        /wrong|incorrect|error|mistake/iu,
      );
    }
  });

  test("a clause with its own conjunction still puts the verb first", () => {
    repaired("de", [
      [
        "Wenn ich Zeit habe, ich gehe ins Kino.",
        "Wenn ich Zeit habe, gehe ich ins Kino.",
      ],
      [
        "Weil ich krank bin, ich bleibe zu Hause.",
        "Weil ich krank bin, bleibe ich zu Hause.",
      ],
      [
        "Wenn du kommst, wir gehen ins Kino.",
        "Wenn du kommst, gehen wir ins Kino.",
      ],
      ["Wenn du gehst, ich bin traurig.", "Wenn du gehst, bin ich traurig."],
      [
        "Wenn ich Geld hätte, ich kaufe ein Auto.",
        "Wenn ich Geld hätte, kaufe ich ein Auto.",
      ],
    ]);
  });
});

describe("the whole noun group decides", () => {
  test("no question about a noun that is already specific", () => {
    for (const text of [
      "The rest of the money has gone towards a new roof.",
      "Some of the money is still in the drawer.",
      "Part of the money was spent on books.",
      "All the money is in the bank.",
      "The money has arrived.",
      "The money should be enough for two weeks.",
      "The education she received helped her find a job.",
      "Most of the public transport here is free on Sundays.",
    ]) {
      const r = review("en", text);
      expect(r.correction ?? null, text).toBeNull();
      expect(r.usageNote, text).toBeUndefined();
      expect(r.meaningQuestion, text).toBeUndefined();
    }
  });

  test("a claim about the noun in general still gets the question", () => {
    for (const text of [
      "The money is important.",
      "I think the money is important for people.",
      "The money can't buy love.",
      "In my opinion, the education is very important.",
      "The public transport should be cheaper.",
      "The education plays an important role in life.",
    ])
      expect(review("en", text).usageNote?.kind, text).toBe("meaning");
  });

  test("as with a role does not open a new clause", () => {
    untouched("en", [
      "His experiences as a nurse have changed him.",
      "Her duties as a manager include travel.",
      "Few of the lectures I attended as a student have proved half as memorable.",
      "Several of the books I read as a child have stayed with me.",
      "Many of the people I met as a volunteer have become friends.",
    ]);
    repaired("en", [
      [
        "As a nurse, she have helped many people.",
        "As a nurse, she has helped many people.",
      ],
      ["One of my friends have a dog.", "One of my friends has a dog."],
    ]);
  });
});

test("a modal at the end of an indirect question stays after its infinitive", () => {
  untouched("de", [
    "Haben Sie sich schon überlegt, wohin die Reise gehen soll?",
    "Hast du dir überlegt, wann der Kurs beginnen soll?",
    "Wissen Sie schon, wer die Gruppe leiten wird?",
  ]);
  repaired("de", [
    ["Er hofft, dass wir können gehen.", "Er hofft, dass wir gehen können."],
  ]);
});

describe("an open reading gets no single correction", () => {
  test("one or several: the noun has the same form", () => {
    const open = [
      "Die Computer ist teuer.",
      "Meine Zimmer ist oben.",
      "Die Schlüssel ist klein.",
      "Diese Lehrer ist sehr nett.",
    ];
    untouched("de", open);
    for (const text of open)
      expect(review("de", text).usageNote?.kind, text).toBe("clarify");
    repaired("de", [["Die Bücher ist teuer.", "Die Bücher sind teuer."]]);
    untouched("de", [
      "Der Computer ist teuer.",
      "Die Computer sind teuer.",
      "Meine Zimmer sind oben.",
    ]);
    expect(review("de", "Die Computer sind teuer.").usageNote).toBeUndefined();
  });

  test("the question shows the learner's own sentence in both readings", () => {
    for (const [text, one, several] of [
      [
        "Die Fehler ist noch nicht behoben.",
        "Der Fehler ist noch nicht behoben.",
        "Die Fehler sind noch nicht behoben.",
      ],
      [
        "Meine Computer ist kaputt.",
        "Mein Computer ist kaputt.",
        "Meine Computer sind kaputt.",
      ],
      [
        "Diese Mädchen hat Hunger.",
        "Dieses Mädchen hat Hunger.",
        "Diese Mädchen haben Hunger.",
      ],
      [
        "Die Lehrer wird morgen kommen.",
        "Der Lehrer wird morgen kommen.",
        "Die Lehrer werden morgen kommen.",
      ],
      [
        "Wir sind da. Ich glaube, die Zimmer war klein. Danach gehen wir.",
        "Ich glaube, das Zimmer war klein.",
        "Ich glaube, die Zimmer waren klein.",
      ],
    ] as const) {
      const r = review("de", text);
      expect(r.correction ?? null, text).toBeNull();
      expect(r.usageNote?.kind, text).toBe("clarify");
      expect(r.usageNote?.example, text).toBe(`${one} · ${several}`);
      expect(review("de", one).usageNote, one).toBeUndefined();
      expect(review("de", several).usageNote, several).toBeUndefined();
    }
  });

  test("an infinitive with its object can be a noun group", () => {
    untouched("de", [
      "Das Rechnung schreiben ist langweilig.",
      "Ich mag das Zeitung lesen.",
      "Beim Wohnung putzen hört sie Musik.",
    ]);
    repaired("de", [
      ["Das Rechnung ist falsch.", "Die Rechnung ist falsch."],
      [
        "Ich will heute das Zeitung lesen.",
        "Ich will heute die Zeitung lesen.",
      ],
    ]);
  });

  test("a word can be mentioned instead of used", () => {
    untouched("en", [
      "They is a pronoun.",
      "I is a letter.",
      "You was the name of the song.",
      "He have is wrong English.",
    ]);
    repaired("en", [
      ["They is my friends.", "They are my friends."],
      ["You was late yesterday.", "You were late yesterday."],
    ]);
  });

  test("a word that belongs to something else is left alone", () => {
    untouched("de", [
      "Am Nachmittag sollst du nach ihn draußen bringen.",
      "Das ist das Land, wollen man lebt.",
      "Ich habe eine ein Party in ein paar Tagen.",
      "Wenn du etwas kaufen wolltest, ich habe noch Blumen.",
      "Die Straße heißt Los Mártires.",
    ]);
    repaired("de", [
      ["Er fragt nach ihn.", "Er fragt nach ihm."],
      ["Ich habe ein Party.", "Ich habe eine Party."],
      ["Wollen du mitkommen?", "Willst du mitkommen?"],
    ]);
    untouched("en", [
      "Los Mártires is a district of the city.",
      "Could you please correct my family name.",
      "It was a cold week. Which was the best thing we could have hoped for.",
      "What can I say is you will regret it.",
    ]);
    repaired("en", [
      ["Where do you live.", "Where do you live?"],
      ["Can you see how easy it is.", "Can you see how easy it is?"],
    ]);
  });

  test("zwar and nicht open a clause together with weil", () => {
    untouched("de", [
      "Er sagte nichts, und zwar weil er müde war.",
      "Er arbeitet viel, einerseits weil er muss und andererseits weil er will.",
      "Sie bekam die Stelle, aber nur weil sie gut war und nicht weil sie Glück hatte.",
      "Er weint, teils weil er traurig ist, teils weil er müde ist.",
    ]);
    repaired("de", [
      ["Er geht nicht weil er müde ist.", "Er geht nicht, weil er müde ist."],
      ["Ich weiß dass er kommt.", "Ich weiß, dass er kommt."],
      ["Sie sagt nicht dass sie kommt.", "Sie sagt nicht, dass sie kommt."],
    ]);
  });

  test("a short order keeps its object", () => {
    untouched("de", [
      "Zu das Fenster!",
      "Aus das Licht!",
      "Es ist kalt. Zu die Tür!",
    ]);
    repaired("de", [
      ["Zu das Haus gehört ein Garten.", "Zu dem Haus gehört ein Garten."],
      ["Er kommt aus das Haus!", "Er kommt aus dem Haus!"],
      ["Mit das Auto!", "Mit dem Auto!"],
    ]);
  });

  test("than asks for the comparative", () => {
    repaired("en", [
      [
        "The city is noisyest than the village.",
        "The city is noisier than the village.",
      ],
      [
        "The blue bag is the heavyest of all.",
        "The blue bag is the heaviest of all.",
      ],
    ]);
  });
});
