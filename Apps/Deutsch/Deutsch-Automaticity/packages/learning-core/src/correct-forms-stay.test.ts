import { describe, expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

type Language = "en" | "de";
const review = (
  language: Language,
  response: string,
  supportLanguage: "en" | "fa" | "de" = "en",
) =>
  buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage,
  });
const untouched = (language: Language, texts: readonly string[]) => {
  for (const text of texts) {
    const r = review(language, text);
    expect(r.correction ?? null, text).toBeNull();
    expect(r.points, text).toHaveLength(0);
    expect(r.response, text).toBe(text);
  }
};
const repaired = (
  language: Language,
  pairs: readonly (readonly [string, string])[],
) => {
  for (const [wrong, right] of pairs) {
    const r = review(language, wrong);
    expect(r.correction ?? null, wrong).toBe(right);
    expect(r.verdict, wrong).toBe("not_assessed");
    expect(
      r.points.every((p) => p.explanation.trim().length > 10),
      wrong,
    ).toBe(true);
    expect(review(language, right).correction ?? null, right).toBeNull();
  }
};

describe("a rare German word is not turned into a common one", () => {
  test("nouns, verbs and names of their own stay", () => {
    untouched("de", [
      "Die Aberkennung des Titels war ein Schock.",
      "Die Bewirtung der Gäste war sehr freundlich.",
      "Eine Bakterie ist kein Virus.",
      "Die Pisten sind heute gesperrt.",
      "Das Gewürz kommt in den Mörser.",
      "Ein Scheich besuchte die Stadt.",
      "Die Ausdrucke liegen noch im Drucker.",
      "Der Verleih öffnet um neun.",
      "Wir möchten morgen mitreisen.",
      "Sie durften nicht ausreisen.",
      "Das Bild war an die Wand genagelt.",
      "Sie hat sich die Haare geföhnt.",
      "Volker wohnt in Leuven.",
    ]);
  });

  test("regular endings and short verb forms stay", () => {
    untouched("de", [
      "Trotz des Ausschlusses blieb er ruhig.",
      "Sie kam mit furchtbarem Lärm herein.",
      "An schulfreien Tagen schlafe ich lange.",
      "Wir hatten einen kundigen Führer.",
      "Würfle noch einmal!",
      "Verleih dein Rad nicht an Fremde.",
      "Dürers Bilder hängen in Wien.",
      "Genuas Hafen ist sehr alt.",
      "Er ging mir aus dem Wege.",
      "Das Morgen beginnt mit dem Heute.",
      "Mir fehlt noch das Teil für das Regal.",
    ]);
  });

  test("three equal letters and spellings without ß or dots stay", () => {
    untouched("de", [
      "Er wollte die Maschine stilllegen.",
      "Die Schifffahrt ruht im Winter.",
      "Wir haben viel Spass auf der Strasse.",
      "Das Wasser muss ueber Nacht fliessen.",
      "Es waere schoen, dich zu sehen.",
      "Wir laden alle Freund:innen ein.",
      "Die Lehrer*innen treffen sich am Montag.",
    ]);
  });

  test("real slips in similar words are still repaired", () => {
    repaired("de", [
      ["Ich möchte den Vertrag kundigen.", "Ich möchte den Vertrag kündigen."],
      ["Ich gehe huete ins Kino.", "Ich gehe heute ins Kino."],
      [
        "Das Protokol liegt auf dem Tisch.",
        "Das Protokoll liegt auf dem Tisch.",
      ],
      ["Die Reperatur war teuer.", "Die Reparatur war teuer."],
      ["Wir essen heute im Restaurent.", "Wir essen heute im Restaurant."],
      ["Er hat mich verlasen.", "Er hat mich verlassen."],
    ]);
  });
});

describe("the spelling with ß before 1996", () => {
  test("a short vowel takes ss today", () => {
    repaired("de", [
      ["Ich glaube, daß er recht hat.", "Ich glaube, dass er recht hat."],
      [
        "Der Fluß ist im Winter sehr kalt.",
        "Der Fluss ist im Winter sehr kalt.",
      ],
      ["Sie hat es nicht gewußt.", "Sie hat es nicht gewusst."],
      ["Wir haben ein bißchen Zeit.", "Wir haben ein bisschen Zeit."],
      ["Er schmiß die Tür zu.", "Er schmiss die Tür zu."],
    ]);
  });

  test("a long vowel and words of their own keep ß", () => {
    untouched("de", [
      "Die Straße ist groß und heiß.",
      "Das Kind sitzt auf ihrem Schoß.",
      "Wir bauen ein Floß.",
      "Sie wohnt im dritten Geschoß.",
      "Er aß außerdem zwei süße Klöße.",
    ]);
  });

  test("the reason is given in the help language", () => {
    const reason = (support: "en" | "fa" | "de") =>
      review("de", "Der Fluß ist kalt.", support).points[0]!.explanation;
    expect(reason("en")).toMatch(/short vowel/u);
    expect(reason("de")).toMatch(/kurzen Vokal/u);
    expect(reason("fa")).toMatch(/[\u0600-\u06ff]/u);
    expect(reason("fa")).not.toMatch(/short vowel|kurzen Vokal/u);
  });
});

describe("a clause is read up to its real end", () => {
  test("a phrase in front is no dependent clause", () => {
    untouched("de", [
      "Seit gestern habe ich Fieber, ich bleibe im Bett.",
      "Als Kind war ich oft krank, ich hatte wenig Freunde.",
      "Als Lehrerin arbeitet sie viel, sie hat kaum Zeit.",
      "Bis morgen bin ich in Köln, ich rufe dich danach an.",
      "Wie heißt du, ich habe deinen Namen vergessen?",
      "Wenn möglich komme ich früher, ich will dir helfen.",
      "Falls nötig rufe ich dich an, ich habe deine Nummer.",
      "Wie immer kommt er zu spät, er hat den Bus verpasst.",
    ]);
    repaired("de", [
      [
        "Bevor es regnet, ich gehe nach Hause.",
        "Bevor es regnet, gehe ich nach Hause.",
      ],
      [
        "Als ich klein war, ich hatte einen Hund.",
        "Als ich klein war, hatte ich einen Hund.",
      ],
      [
        "Während ich koche, er liest die Zeitung.",
        "Während ich koche, liest er die Zeitung.",
      ],
      [
        "Seit er in Berlin ist, er arbeitet viel.",
        "Seit er in Berlin ist, arbeitet er viel.",
      ],
    ]);
  });

  test("a dash, a bracket or three dots end it", () => {
    untouched("de", [
      "Er kommt mit, wenn er will – ich warte hier auf ihn.",
      "Er hilft dir, wenn er kann (ich helfe auch).",
      "Obwohl ich nachts durch die Straßen gehe – es ist gegen meine Gewohnheit.",
      "Wenn Sie bei uns arbeiten möchten – ich habe noch eine Stelle frei.",
      "Er bleibt, wenn sie wollen …",
      "Sie sagte, sie würde um halb drei anrufen …",
      "Er kam zu spät – wie immer.",
      "Der Plan (er ist zwei Seiten lang) liegt auf dem Tisch.",
    ]);
    repaired("de", [
      [
        "Er bleibt zu Hause, weil er ist krank – das weiß ich.",
        "Er bleibt zu Hause, weil er krank ist – das weiß ich.",
      ],
      [
        "Er bleibt zu Hause, weil er ist krank (das weiß ich).",
        "Er bleibt zu Hause, weil er krank ist (das weiß ich).",
      ],
    ]);
  });

  test("two verbs can share one subject", () => {
    untouched("de", [
      "Sie kaufte ein Rad und war sehr zufrieden.",
      "Sie wurde krank und konnte nicht kommen.",
      "Alle wollen das Fenster öffnen und sind dann erkältet.",
      "Viele kommen zu spät und haben keine Ausrede.",
    ]);
  });

  test("um can belong to the verb of the infinitive group", () => {
    untouched("de", [
      "Ich habe versucht, ihn um Hilfe zu bitten.",
      "Sie hat vergessen, um neun Uhr anzurufen.",
      "Er weigert sich, um das Haus zu gehen.",
    ]);
  });
});

describe("German words with two jobs", () => {
  test("das can open a relative clause or stand before eine", () => {
    untouched("de", [
      "Das Haus, das mein Onkel gebaut hat, steht leer.",
      "Das ist ein Problem, das jeder kennt.",
      "Ich suche ein Hotel, das am See liegt.",
      "Das eine Kind schläft, das andere spielt noch.",
    ]);
    repaired("de", [
      ["Ich weiß, das er heute kommt.", "Ich weiß, dass er heute kommt."],
      ["Sie hofft, das alles gut wird.", "Sie hofft, dass alles gut wird."],
    ]);
  });

  test("alle belongs to the pronoun, not to the next noun", () => {
    untouched("de", [
      "Heute haben wir alle verschiedene Aufgaben.",
      "Ja, wir haben alle verschiedene Wünsche.",
    ]);
  });

  test("the number of an object is no question", () => {
    for (const text of [
      "Die Schlüssel hat er.",
      "Die Koffer hatte der Fahrer schon.",
    ]) {
      untouched("de", [text]);
      expect(review("de", text).usageNote, text).toBeUndefined();
    }
    expect(review("de", "Die Lehrer hat eine Frage.").usageNote?.kind).toBe(
      "clarify",
    );
  });

  test("an order can name du", () => {
    untouched("de", [
      "Arbeite du für ihn, ich habe keine Zeit.",
      "Fahre du, ich bin zu müde.",
      "Wenn die anderen nicht kommen, dann arbeite du für sie, oder?",
    ]);
    repaired("de", [
      ["Heute gehe du nach Hause?", "Heute gehst du nach Hause?"],
    ]);
  });

  test("an exclamation keeps its adjective", () => {
    untouched("de", ["Du liebe Zeit, ist das teuer!", "Du liebe Güte!"]);
  });
});

describe("English words and names", () => {
  test("rare words stay", () => {
    untouched("en", [
      "He fought the fiends in the old tale.",
      "They covered the wood with tarps.",
      "The rivet in the sash was loose.",
      "The tickets are fully cancellable.",
    ]);
    repaired("en", [
      ["They are my best fiends.", "They are my best friends."],
      ["The report has a small defecit.", "The report has a small deficit."],
      [
        "He read two exerpts from the book.",
        "He read two excerpts from the book.",
      ],
    ]);
  });

  test("no one is two words", () => {
    untouched("en", ["No one was at home."]);
    repaired("en", [
      ["Noone was at home.", "No one was at home."],
      ["I saw noone in the park.", "I saw no one in the park."],
    ]);
    for (const support of ["en", "fa", "de"] as const)
      expect(
        review("en", "I saw noone in the park.", support).points[0]!
          .explanation,
      ).not.toBe("");
  });

  test("an address names the country without an article", () => {
    untouched("en", [
      "I live in London, UK, and I love it.",
      "She moved to Leeds, UK, last year.",
      "I was born in Boston, USA, I think.",
    ]);
    repaired("en", [
      ["I live in UK with my family.", "I live in the UK with my family."],
      [
        "We work in Iran, UK, and Germany.",
        "We work in Iran, the UK, and Germany.",
      ],
    ]);
  });

  test("the period of a short form does not end the sentence", () => {
    untouched("en", [
      "He works for Smith Ltd Co. as an engineer.",
      "I have worked for Smith & Co. since May.",
    ]);
  });
});

describe("a clause is read with its real subject", () => {
  test("Sie can be the object of a question", () => {
    untouched("de", [
      "Hat Sie gestern jemand angerufen?",
      "Wann holt Sie der Fahrer ab?",
      "Morgen besucht Sie ein Techniker.",
      "Interessiert Sie die Stelle?",
      "Hat Sie der Brief überrascht?",
      "Stört Sie das?",
      "Hat sie mein Vater angerufen?",
      "Untersucht sie ein Kollege?",
      "Ich frage mich, ob Sie jemand abgeholt hat.",
    ]);
    repaired("de", [
      ["Hat Sie einen Hund?", "Haben Sie einen Hund?"],
      ["Hat Sie den Film gesehen?", "Haben Sie den Film gesehen?"],
      ["Wohnt Sie in Berlin?", "Wohnen Sie in Berlin?"],
      ["Freut Sie sich auf den Urlaub?", "Freuen Sie sich auf den Urlaub?"],
      ["Haben Sie mein Vater angerufen?", "Haben Sie meinen Vater angerufen?"],
    ]);
  });

  test("a form that fits another verb is no slip", () => {
    untouched("de", ["Du wachst jeden Morgen zu früh auf."]);
    repaired("de", [["Er wachst schnell.", "Er wächst schnell."]]);
  });

  test("da and seitdem can open a main clause", () => {
    untouched("de", [
      "Ich fahre nach Spanien, da ist es warm.",
      "Da bin ich müde.",
      "Er ist umgezogen, seitdem ist er glücklich.",
    ]);
    repaired("de", [
      [
        "Ich bleibe zu Hause, weil ist es kalt.",
        "Ich bleibe zu Hause, weil es kalt ist.",
      ],
      [
        "Da bin ich krank, bleibe ich zu Hause.",
        "Da ich krank bin, bleibe ich zu Hause.",
      ],
    ]);
  });

  test("an exclamation in front does not turn the next clause around", () => {
    untouched("de", [
      "Was für ein Glück, wir haben noch Karten bekommen.",
      "Wie schön, du hast an mich gedacht.",
      "Wie schade, ich habe heute keine Zeit.",
      "Wie erwartet, der Zug hat Verspätung.",
    ]);
    repaired("de", [
      [
        "Wie ich gehört habe, du bist krank.",
        "Wie ich gehört habe, bist du krank.",
      ],
      [
        "Wenn ich nach Hause komme, ich koche.",
        "Wenn ich nach Hause komme, koche ich.",
      ],
    ]);
  });

  test("a second clause inside the first keeps its order", () => {
    untouched("de", [
      "Falls du merkst, es klappt nicht, ruf mich bitte an.",
      "Wenn Sie das Gefühl haben, es wird zu viel, machen Sie eine Pause.",
      "Er öffnete die Fenster, auf dass frische Luft hereinkomme.",
      "Es wurde still, kaum dass der Film begonnen hatte.",
      "Vielleicht dass er den Bus verpasst hat.",
      "Man lernt viel, wenn man, so wie ich, jeden Tag schreibt.",
      "Herr Brandt, ein Kollege von mir, möchte Sie sprechen.",
    ]);
  });

  test("several infinitives or helpers share one finite verb", () => {
    untouched("de", [
      "Ich wusste, dass sie ihn nicht hatte kommen hören.",
      "Er schreibt, dass er nie habe reisen können.",
      "Man sagt, dass man reich sein und trotzdem einsam bleiben kann.",
      "Ich hoffe, dass wir morgen wandern, baden und grillen können.",
      "Sie sagt, dass es weder regnen noch schneien wird.",
      "Mein Vater will kochen, putzen und waschen.",
      "Sein Hobby ist lesen, schreiben und malen.",
      "Du hast um deine Rechte zu kämpfen.",
    ]);
    repaired("de", [
      [
        "Mein Vater kochen, putzen und arbeiten.",
        "Mein Vater kocht, putzt und arbeitet.",
      ],
      [
        "Das Kind spielt, malt und schlafen.",
        "Das Kind spielt, malt und schläft.",
      ],
      [
        "Ich weiß, dass man hier Deutsch lernen können.",
        "Ich weiß, dass man hier Deutsch lernen kann.",
      ],
    ]);
  });

  test("sein can agree with a plural behind it", () => {
    untouched("de", [
      "Der Grund sind meistens kleine Fehler.",
      "Unsere Zukunft sind die Kinder.",
      "Meine Familie sind nur meine Mutter und ich.",
      "Ein Problem sind auch die vielen Baustellen.",
    ]);
    repaired("de", [
      ["Mein Vater sind Lehrer.", "Mein Vater ist Lehrer."],
      ["Das Haus sind zwei Jahre alt.", "Das Haus ist zwei Jahre alt."],
    ]);
  });

  test("a noun can govern um", () => {
    untouched("de", ["Du brauchst dir keine Sorgen um mich zu machen."]);
    repaired("de", [
      [
        "Er ist nach Köln gefahren um seine Tante zu besuchen.",
        "Er ist nach Köln gefahren, um seine Tante zu besuchen.",
      ],
    ]);
  });
});

describe("a word is read in its place", () => {
  test("the same letters can be a verb, an adjective or a noun", () => {
    untouched("de", [
      "Die anderen folgen uns in zwei Stunden.",
      "Sie konnte ihn von den anderen kaum unterscheiden.",
      "Ich glaube, dass mein Vater damit recht hat.",
      "Heute kommen alle besuchen, die Zeit haben.",
      "Am Sonntag wollen wir alle besuchen.",
      "Sie verbringt viel Zeit mit dem Spielen von Karten.",
      "Die Arbeiten sollen 2027 erfolgen.",
      "Er wirkt ruhig und erwachsen.",
      "Das Dorf sah leer und verlassen aus.",
      "Die Lage scheint schwierig und verfahren.",
      "Jedes Morgen bringt neue Fragen.",
      "Ihr Männer seid heute für das Essen zuständig.",
    ]);
    repaired("de", [
      [
        "Die folgen des Sturms sind schlimm.",
        "Die Folgen des Sturms sind schlimm.",
      ],
      ["Lern die regeln jetzt!", "Lern die Regeln jetzt!"],
      ["Man muss alle regeln lernen.", "Man muss alle Regeln lernen."],
      ["Ich will heute koche.", "Ich will heute kochen."],
      ["Die Tür ist öffen.", "Die Tür ist offen."],
      [
        "Um die Datei zu öffen, brauche ich ein Programm.",
        "Um die Datei zu öffnen, brauche ich ein Programm.",
      ],
    ]);
  });

  test("a comparative keeps -er and takes the ending as well", () => {
    untouched("de", [
      "Rom ist eine schönere Stadt als Berlin.",
      "Er hat einen kleineren Hund als wir.",
      "Das ist ein besseres Buch als dieses.",
    ]);
    repaired("de", [
      [
        "Berlin ist eine schöner Stadt als Rom.",
        "Berlin ist eine schönere Stadt als Rom.",
      ],
      [
        "Er hat einen kleiner Hund als wir.",
        "Er hat einen kleineren Hund als wir.",
      ],
      ["Wir suchen eine größer Wohnung.", "Wir suchen eine größere Wohnung."],
      ["Ich habe ein schöner Haus.", "Ich habe ein schönes Haus."],
    ]);
  });

  test("a stem in -t or -d keeps its e and its tense", () => {
    repaired("de", [
      ["Gestern arbeitte ich lange.", "Gestern arbeitete ich lange."],
      ["Ich redte lange mit ihm.", "Ich redete lange mit ihm."],
      ["Er öffnte die Tür.", "Er öffnete die Tür."],
      ["Sie hat geheiratt.", "Sie hat geheiratet."],
    ]);
  });

  test("rare nouns, names and older forms stay", () => {
    untouched("de", [
      "Er legt ein Holzscheit ins Feuer.",
      "Sie wärmt sich an einem Holzscheit.",
      "Baron von Hauser kommt später.",
      "Karl von Stuck malte viele Bilder.",
      "Ottilie Presburg wohnt nebenan.",
      "Morgen treffen wir den Reimann im Büro.",
      "Das war unedel und unklug.",
      "Wir sahen ein Licht im dunkeln Wald.",
      "Sie singen von der trunknen Nacht.",
      "Der bittre Tee schmeckt mir nicht.",
      "Der abgeschossene Pfeil kommt nicht zurück.",
      "Ich wollt’ es dir gestern schon sagen.",
      "Ich danke Gott, dass Er mich beschützt.",
      "Was er hört, geht ins eine Ohr hinein und zum anderen hinaus.",
      "Wer das behauptet, der irrt, um so mehr als er es besser weiß.",
    ]);
    repaired("de", [
      ["Die Hauser sind groß.", "Die Häuser sind groß."],
      ["Ich mag Tom, weil Er nett ist.", "Ich mag Tom, weil er nett ist."],
      ["Ich fahre mit dem Freunden.", "Ich fahre mit den Freunden."],
    ]);
  });

  test("a question about the past asks for no second verb", () => {
    for (const text of [
      "Wo bist du zur Zeit?",
      "Wann ist sie nach Hause gekommen?",
    ])
      expect(review("de", text).draftHint, text).toBeUndefined();
    expect(review("de", "Wann bist du nach Hause?").draftHint).toBeTruthy();
  });

  test("English names, terms and inserted clauses stay", () => {
    untouched("en", [
      "If, by any chance, he were late, we would wait.",
      "She wants something complete.",
      "I don't think Tom and I are ready.",
      "It seems Anna and I are late.",
      "They tested the Big Five model of personality.",
      "A pluot is a kind of plum.",
      "Shirley Temple was a child star.",
      "The rest of the soup has gone into the freezer.",
      "Few of the songs she wrote as a girl have stayed as popular.",
    ]);
  });
});

describe("one form for one and for several", () => {
  test("the article shows the number of Fahrer, Drucker and Zimmer", () => {
    untouched("de", [
      "Die Fahrer sind müde.",
      "Diese Fahrer arbeiten hier.",
      "Der Fahrer ist müde.",
      "Die Drucker sind kaputt.",
      "Unsere Zimmer liegen im ersten Stock.",
      "Ich kenne eine Firma, die Fahrer hat.",
      "Eine Person, die Lehrer ist, weiß das.",
    ]);
    repaired("de", [
      ["Der Fahrer sind müde.", "Der Fahrer ist müde."],
      ["Mein Computer sind alt.", "Mein Computer ist alt."],
      ["Wir wohnen in dem Bergen.", "Wir wohnen in den Bergen."],
    ]);
  });

  test("a question shows both sentences when the number is open", () => {
    for (const [text, one, several] of [
      [
        "Die Mädchen lacht viel.",
        "Das Mädchen lacht viel.",
        "Die Mädchen lachen viel.",
      ],
      [
        "Die Kuchen schmeckt gut.",
        "Der Kuchen schmeckt gut.",
        "Die Kuchen schmecken gut.",
      ],
    ] as const) {
      const result = review("de", text);
      expect(result.correction ?? text, text).toBe(text);
      expect(result.usageNote?.example, text).toBe(`${one} · ${several}`);
    }
  });

  test("an address and an impersonal es keep their verb form", () => {
    untouched("de", [
      "Herr Brandt, ein Kollege von mir, möchte Sie sprechen.",
      "Frau Koch, warten Sie bitte hier!",
    ]);
    repaired("de", [
      [
        "Frau Koch, wartet Sie bitte hier!",
        "Frau Koch, warten Sie bitte hier!",
      ],
      [
        "Herr Wolf, nimmt Sie bitte Platz!",
        "Herr Wolf, nehmen Sie bitte Platz!",
      ],
      ["Es bin schon spät.", "Es ist schon spät."],
    ]);
  });
});

describe("a listed plural takes a plural verb", () => {
  test("the whole sentence is repaired, not only the adjective", () => {
    repaired("de", [
      ["Die Blumen ist rot.", "Die Blumen sind rot."],
      ["Die neue Farben ist schön.", "Die neuen Farben sind schön."],
      [
        "Wir bleiben zu Hause und spielt Karten.",
        "Wir bleiben zu Hause und spielen Karten.",
      ],
      [
        "Die Farbe der neue Autos gefällt mir.",
        "Die Farbe der neuen Autos gefällt mir.",
      ],
    ]);
  });

  test("a plural in front can be the object, and no question is asked", () => {
    const texts = [
      "Die Blumen hat, wie immer, Tom gekauft.",
      "Die Kinder hat, glaube ich, Tom abgeholt.",
      "Die Fragen beantwortet heute der Chef.",
      "Die Koffer hat gestern niemand gesehen.",
      "Die Koffer hat die Bahn verloren.",
      "Die Branchen hat noch niemand verglichen.",
      "Wenn Tom die Schlüssel hat, ist alles gut.",
      "Wer die Schlüssel hat, soll kommen.",
      "Der neue Arbeiter ist da.",
      "Am Montag kommt der neue Arbeiter.",
      "Wir sind verlobt und verliebt.",
    ];
    untouched("de", texts);
    for (const text of texts)
      expect(review("de", text).usageNote, text).toBeUndefined();
  });

  test("der with a plural is left open where nothing decides", () => {
    // Der gute Freund or die guten Freunde: a repaired ending alone would
    // leave the sentence wrong.
    for (const text of ["Der gute Freunde kommt.", "Der neue Kollegen ist da."])
      expect(review("de", text).correction ?? null, text).toBeNull();
  });

  test("colours, tools and a modal verb behind the infinitive stay", () => {
    untouched("de", [
      "Er trägt heute einen beigen Mantel.",
      "Sie sucht einen beigen, warmen Pullover.",
      "Der Locher liegt neben dem Drucker.",
      "Ist das dein Locher?",
      "Ich habe den Locher im Büro vergessen.",
      "Die Suppe schmeckt süßsauer.",
      "Die Verpackung ist recycelbar.",
      "Das ist eine Frage, die zu klären du versuchen solltest.",
    ]);
    // The slips next to these forms are still repaired.
    repaired("de", [
      ["Wir müssen rechts abbeigen.", "Wir müssen rechts abbiegen."],
      ["Der Pullover hat zwei Locher.", "Der Pullover hat zwei Löcher."],
      ["Unser Bucher liegen im Regal.", "Unsere Bücher liegen im Regal."],
      ["Der Backer kommt um fünf.", "Der Bäcker kommt um fünf."],
      ["Ich glaube, du verstehen das.", "Ich glaube, du verstehst das."],
    ]);
  });

  test("den in front of a plural takes the ending -n", () => {
    repaired("de", [
      ["In den Häuser ist es warm.", "In den Häusern ist es warm."],
      [
        "Zwischen den Bäume steht eine Bank.",
        "Zwischen den Bäumen steht eine Bank.",
      ],
      ["In den alten Bücher steht viel.", "In den alten Büchern steht viel."],
    ]);
    untouched("de", [
      "Er stellt die Vase auf den Tisch.",
      "In den Zimmern ist es kalt.",
      "Wir gehen in den Garten.",
      "In den Ferien fahren wir weg.",
    ]);
  });

  test("a verb behind alle, die drei or alle anderen is no noun", () => {
    untouched("de", [
      "Alle kämpfen weiter.",
      "Alle beide sprachen sehr leise.",
      "Alle anderen folgen uns gern.",
      "Die drei sprachen kein Wort.",
      "Die meisten kämpfen jeden Tag.",
      "Heute spielen alle beide Karten.",
      "Ich glaube, dass alle beide Karten spielen.",
    ]);
    repaired("de", [
      ["Alle sprachen sind schwer.", "Alle Sprachen sind schwer."],
      ["Er spricht vier sprachen.", "Er spricht vier Sprachen."],
      ["Wir haben zwei stunden Zeit.", "Wir haben zwei Stunden Zeit."],
      ["Die beide Kinder spielen.", "Die beiden Kinder spielen."],
    ]);
  });

  test("the verb after a short opener belongs to the next subject", () => {
    untouched("de", [
      "Gut, ich bin ein guter Freund und komme mit.",
      "Ja, ich wohne hier und arbeite dort.",
      "Wie gesagt, ich bin heute müde.",
      "Wie mein Vater immer sagt, es gibt kein schlechtes Wetter.",
      "Wie die Nachbarn schon gesagt haben, es ist zu laut.",
    ]);
    untouched("en", [
      "Yes, I work here and live there.",
      "Well, we know him and like his music.",
    ]);
    repaired("de", [
      [
        "Ja, er arbeitet hier und wohnen dort.",
        "Ja, er arbeitet hier und wohnt dort.",
      ],
    ]);
  });

  test("two people share the plural verb behind und and and", () => {
    untouched("de", [
      "Es war spät und meine Frau und ich waren müde.",
      "Er kocht gern und mein Bruder und du esst gern.",
      "Es regnet, aber Tom und ich gehen spazieren.",
    ]);
    untouched("en", [
      "You are right and Tom and I are wrong.",
      "He is old and his wife and he are ill.",
      "It was late and my little sister and he were tired.",
      "She left, so Mr Brown and he have time.",
    ]);
    repaired("de", [
      [
        "Er liest und du sucht deine Brille.",
        "Er liest und du suchst deine Brille.",
      ],
    ]);
    repaired("en", [
      ["He is old and she are ill.", "He is old and she is ill."],
      ["He has a car and he drive fast.", "He has a car and he drives fast."],
    ]);
  });

  test("what somebody thinks has a subject and verbs of its own", () => {
    untouched("en", [
      "I think my brother works here and lives there.",
      "We know this bus leaves at six and gets there at ten.",
      "They hope their son has time and helps us.",
    ]);
    repaired("en", [
      [
        "She knows my brother and visit him often.",
        "She knows my brother and visits him often.",
      ],
    ]);
  });

  test("a bullet, a bracket or a label is no part of the sentence", () => {
    untouched("de", [
      "a) Seid ihr weg?",
      "- Geht ihr weg?",
      "(Wir gehen alle weg.)",
      "- Seit die Preise für Milch steigen, kaufe ich weniger.",
      "(Würfle noch einmal!)",
      "- Klingle zweimal!",
      "Frage 1: Tom, wie kommt es, dass du lachst?",
    ]);
  });

  test("weg is a noun only behind an article or an adjective", () => {
    untouched("de", [
      "Kinder, die Spielsachen müssen alle weg.",
      "Gut, dann sind jetzt alle weg.",
      "Morgen fahren wir weg.",
      "Der Hund läuft immer weg.",
    ]);
    repaired("de", [
      ["Er kennt den weg.", "Er kennt den Weg."],
      ["Das ist ihr weg.", "Das ist ihr Weg."],
      ["Wir suchen einen neuen weg.", "Wir suchen einen neuen Weg."],
    ]);
  });

  test("a remark or a condition leaves the question direct", () => {
    untouched("de", [
      "Offen gesagt, wo ist das Problem?",
      "Ehrlich gesagt, wann beginnt der Kurs?",
      "Wenn ich mich irre, wie kann ich dir dann helfen?",
      "Falls es regnet, wo ist der Schirm?",
    ]);
    repaired("de", [
      [
        "Ich weiß nicht, wie kann ich dir helfen.",
        "Ich weiß nicht, wie ich dir helfen kann.",
      ],
      [
        "Wenn ich komme, weißt du, wo ist der Schlüssel?",
        "Wenn ich komme, weißt du, wo der Schlüssel ist?",
      ],
    ]);
  });

  test("das alles can be the subject of a main clause", () => {
    untouched("de", [
      "Er sagt, das alles sind nur Teile.",
      "Ich glaube, das alles war umsonst.",
      "Sie meint, das hier ist zu teuer.",
    ]);
    repaired("de", [
      [
        "Er glaubt, das alles ein Fehler ist.",
        "Er glaubt, dass alles ein Fehler ist.",
      ],
    ]);
  });

  test("a relative pronoun has to fit the noun in front of it", () => {
    untouched("de", [
      "Mein Freund, die Kinder spielen, lachen und singen.",
      "Meine Liebe, die Gäste warten, essen und trinken.",
    ]);
    repaired("de", [
      [
        "Mein Bruder, den alle kennen, wohnen hier.",
        "Mein Bruder, den alle kennen, wohnt hier.",
      ],
      [
        "Meine Eltern, die Tom kennt, wohnt hier.",
        "Meine Eltern, die Tom kennt, wohnen hier.",
      ],
    ]);
  });
});
