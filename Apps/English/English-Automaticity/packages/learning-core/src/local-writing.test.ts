import { test, expect } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";
import { CORRECT_DE, CORRECT_EN } from "./writing-precision-fixtures";
test("W29 no unsolicited edits on reviewed controls and non-governing contexts", () => {
  for (const language of ["en", "de"] as const) {
    const controls =
      language === "de"
        ? [
            ...CORRECT_DE,
            "Sie hilft bei den Hausaufgaben.",
            "Ich komme aus der Schule.",
            "Wir helfen ab und zu einer Nachbarin.",
          ]
        : [
            ...CORRECT_EN,
            "They are married with three children.",
            "I have never been interested in cars.",
          ];
    expect(controls.filter((s) => check(language, s).correction)).toEqual([]);
  }
});
function check(language: "en" | "de", response: string) {
  return buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
  });
}
test("W29 local model proposes the edit without deciding correctness or changing the draft", () => {
  for (const [lang, before, after] of [
    ["en", "I was sick yesteday.", "I was sick yesterday."],
    [
      "en",
      "My sister is interested on photography.",
      "My sister is interested in photography.",
    ],
    ["de", "Wir haben gesterrn gekocht.", "Wir haben gestern gekocht."],
    [
      "de",
      "Das hängt von die Entscheidung ab.",
      "Das hängt von der Entscheidung ab.",
    ],
    [
      "en",
      "She go to school every moring.",
      "She goes to school every morning.",
    ],
    [
      "de",
      "Ich gehen morgen zur Schule. Wir haben gesterrn gespielt.",
      "Ich gehe morgen zur Schule. Wir haben gestern gespielt.",
    ],
  ] as const) {
    const result = check(lang, before);
    expect(result.correction, before).toBe(after);
    expect(result.response).toBe(before);
    expect(result.verdict).toBe("not_assessed");
    expect(result.source).toBe("bounded");
    expect(check(lang, after).correction).toBeNull();
  }
});
test("local inference abstains on protected text and never replaces an assessment", () => {
  for (const [lang, text] of [
    ["en", "She met Yesteday in London."],
    ["en", "You wrote “I was sick yesteday.”"],
    ["en", "I saved yesteday@host.com."],
    ["en", "This is my yesteday-report."],
    ["en", "I did not go yesterday."],
    ["en", "I'd rather she went today."],
    ["en", "I like the colour of the theatre."],
    ["de", "Er kennt Frau Mogen."],
    ["de", "Mit den Kindern lacht sie."],
    ["de", "Die Gesten sind höflich."],
    ["de", "Sie hat für die Kinder gekocht."],
    ["de", "Ich mag das Wort „gesterrn“."],
    ["de", "Ich weiß, dass sie heute kommen kann."],
    ["en", "من I was sick yesteday."],
    ["de", "<script>gesterrn</script>"],
  ] as const)
    expect(check(lang, text).correction, text).toBeNull();
  for (const verdict of ["pass", "needs_repair", "not_assessed"] as const) {
    const input = {
      language: "en",
      response: "I was sick yesteday.",
      verdict,
    } as const;
    expect(buildCorrectionFeedback(input).correction).toBeNull();
    expect(
      buildCorrectionFeedback({
        ...input,
        openWriting: true,
        source: "human",
        correction: "Reviewed as submitted.",
      }).correction,
    ).toBe("Reviewed as submitted.");
  }
});
test("leave German inflection, substantive spelling and quoted or hyphenated clauses alone", () => {
  for (const text of [
    "Pronomen dürfen nicht auf mehrere gleich plausible Referenten verweisen.",
    "Wir suchen eine flexible Lösung.",
    "Die Kinder saugten an den Strohhalmen.",
    "Diese Form der Erzielung ist ungewöhnlich.",
    "Das ist die beste Zeit meines Lebens.",
    "Er ist ein Freund meines Freunds.",
  ])
    expect(check("de", text).correction, text).toBeNull();
});
test("model-supported articles, case and auxiliary contexts", () => {
  for (const [lang, before, after] of [
    ["en", "He is a engineer.", "He is an engineer."],
    ["en", "We should have drew a map.", "We should have drawn a map."],
    [
      "de",
      "Mit die Versicherung habe ich gesprochen.",
      "Mit der Versicherung habe ich gesprochen.",
    ],
    ["de", "Ich möchte ein Termin.", "Ich möchte einen Termin."],
    [
      "de",
      "Sie bleibt, weil sie ist noch nicht fertig.",
      "Sie bleibt, weil sie noch nicht fertig ist.",
    ],
  ] as const)
    expect(check(lang, before).correction, before).toBe(after);
});
test("an offline suggestion shows its source, direction and original, without a personal key", () => {
  const r = check("en", "I was sick yesteday.");
  const h = renderCorrectionFeedback(r);
  expect(h).toContain("مدل آفلاین");
  expect(h).toContain('lang="en" dir="ltr"');
  expect(h).toContain(r.response);
  expect(h).toContain("I was sick yesterday.");
  expect(h).toContain('data-correction-verdict="not_assessed"');
});

test("W29 spelling suggestions preserve grade, punctuation, casing and the actual draft", () => {
  const failures: string[] = [];
  for (const [lang, before, after] of [
    ["en", "Nothnig has changed.", "Nothing has changed."],
    ["en", "Pleaes take another seat.", "Please take another seat."],
    ["en", "The fahter's bike was stolen.", "The father's bike was stolen."],
    ["en", "She sholud’ve phoned earlier.", "She should’ve phoned earlier."],
    ["en", "We woudln't do it.", "We wouldn't do it."],
    [
      "en",
      "Every weekend we play on Satruday.",
      "Every weekend we play on Saturday.",
    ],
    ["en", "freind", "friend"],
    ["en", "recieve", "receive"],
    ["en", "acommodation", "accommodation"],
    [
      "en",
      "She felt embarassed about the seperate files.",
      "She felt embarrassed about the separate files.",
    ],
    ["en", "They marvleled at the light.", "They marvelled at the light."],
    [
      "en",
      "I need an appoitnment tomororw.",
      "I need an appointment tomorrow.",
    ],
    ["de", "Huete ist es kalt.", "Heute ist es kalt."],
    ["de", "Prufung", "Prüfung"],
    ["de", "Fruend", "Freund"],
    [
      "de",
      "Sie wartet auf die Bestatigung.",
      "Sie wartet auf die Bestätigung.",
    ],
    ["de", "Wir trinken Waser.", "Wir trinken Wasser."],
    [
      "de",
      "Wir suchen eine Krankenversichreung.",
      "Wir suchen eine Krankenversicherung.",
    ],
    [
      "de",
      "Der Fahcrkräftemangel betrifft uns alle.",
      "Der Fachkräftemangel betrifft uns alle.",
    ],
    [
      "de",
      "Eine gute Gelegenhiet bietet sich selten.",
      "Eine gute Gelegenheit bietet sich selten.",
    ],
    [
      "de",
      "Der Sprachkusr ist gut bescuht.",
      "Der Sprachkurs ist gut besucht.",
    ],
    [
      "de",
      "Ich möchte ein Glas Waser, bitte.",
      "Ich möchte ein Glas Wasser, bitte.",
    ],
  ] as const) {
    const r = check(lang, before);
    if (r.correction !== after) failures.push(before + " -> " + r.correction);
    expect(r.response).toBe(before);
    expect(r.verdict).toBe("not_assessed");
    expect(check(lang, after).correction, after).toBeNull();
  }
  expect(failures).toEqual([]);
});
test("W29 avoid unsupported corrections on names, clean regional variants, weak rivals and identifiers", () => {
  for (const [lang, rows] of [
    [
      "en",
      [
        "The author belies our expectations.",
        "They reinvested the proceeds.",
        "They criticised how the event was organised.",
        "teh@example.org",
        "My friend Pleaes is here.",
        "I spoke to Mr. Freind.",
        "Freind called yesterday.",
        "The principal asked about the principle.",
        "We travelled in a grey aeroplane.",
        "They traveled through the neighborhood.",
        "This is a user-defined option.",
        "The file is called freind.txt.",
        "She said: “I need a freind.”",
        "I work for OpenAI.",
        "American English and British English differ.",
        "It was my teacher’s idea.",
        "Your password is XFreind42.",
        "Their car is over there.",
        "There is no reason to rush.",
        "I never said so.",
        "She is the colour of the sky.",
        "The programme centres on honour.",
        "I read this aloud.",
        "We live near Reading.",
      ],
    ],
    [
      "de",
      [
        "Maximale Verdichtung ist nicht automatisch guter Stil.",
        "Die Flugzeugtür ist offen.",
        "Das Kind hat Liebesschmerz.",
        "Ich massiere die Achillessehne.",
        "Es gab viele Pluspunkte.",
        "Er hat den Marathon gewonnen.",
        "Sie lebt von der Hoffnung.",
        "Herr Waser ist Arzt.",
        "Mein Name ist Waser.",
        "Ich treffe Frau Fruend.",
        "Ich kenne Dr. Mogen.",
        "Der See ist kalt.",
        "Die Losung ist bekannt.",
        "Der nächste Termin ist am Dienstag.",
        "Die Maße und die Masse sind verschieden.",
        "Wir wohnen in der Hauptstrasse.",
        "Wir treffen uns in Zürich.",
        "Ich schreibe ueber die Strasse.",
        "Er fährt mit dem ICE.",
        "Sie heisst Anne.",
        "Dieser E-Mail-Entwurf ist fertig.",
        "Das Treffen der Reisenden fällt aus.",
        "Es gibt mehrere Möglichkeiten.",
        "Bei euch siehts gut aus.",
        "Das Paket liegt im Hausflur.",
        "Eure Mutter macht alles selbst.",
        "Eine ruhige Nacht!",
        "Der Urheberrechtsschutz bleibt bestehen.",
      ],
    ],
  ] as const)
    for (const text of rows)
      expect(check(lang, text).correction, text).toBeNull();
});

test("rare letter sequences permit keyboard substitutions but preserve valid near-neighbours", () => {
  for (const [lang, bad, good] of [
    ["en", "I need an exampqe.", "I need an example."],
    ["en", "She works at a hospitxl.", "She works at a hospital."],
    ["de", "Das Fahrzeqg ist neu.", "Das Fahrzeug ist neu."],
    ["de", "Sie begrüßt diese Entwicklqng.", "Sie begrüßt diese Entwicklung."],
    ["en", "I need teh address.", "I need the address."],
    ["de", "Das ist mien Buch.", "Das ist mein Buch."],
  ] as const)
    expect(check(lang, bad).correction, bad).toBe(good);
  for (const [lang, text] of [
    ["en", "The funnest part of the trip was the last day."],
    ["en", "That is a real word."],
    ["de", "Zellulose ist ein Kohlenhydrat."],
    ["de", "Das geozentrische Weltbild ist veraltet."],
    ["de", "Sie sagte, du sammlest Münzen."],
    ["de", "Ich mag die Hüte."],
    ["de", "Huete"],
  ] as const)
    expect(check(lang, text).correction, text).toBeNull();
});

test("explain the actual edit in the support language", () => {
  for (const [lang, bad, rule] of [
    ["en", "freind", "جابه‌جا"],
    ["de", "Prufung", "ü"],
    ["en", "appples", "اضافی"],
  ] as const) {
    const result = check(lang, bad);
    expect(result.points[0]?.explanation).toContain(rule);
  }
});

test("preserve uncommon words, polarity and number when a similar word is more frequent", () => {
  for (const [lang, text] of [
    ["en", "The throughput is stable."],
    ["en", "This material contains fibreglass."],
    ["de", "Auf dem Feld lagen Garben."],
    ["de", "Dieser Stil wirkt bieder."],
    ["de", "Ein Quäntchen Glück genügt."],
    ["de", "Das Schiff liegt auf Reede."],
  ] as const)
    expect(check(lang, text).correction, text).toBeNull();
  for (const [lang, input, wrong] of [
    ["en", "We nevre take the train.", "nerve"],
    ["en", "I keep my promisse.", "promises"],
    ["de", "Klnnen wir kurz sprechen?", "Kennen"],
    ["de", "Du wist das verstehen.", "wisst"],
    ["en", "My fater is in the garden.", "after"],
    ["de", "Bittte ruf mich an.", "Bittet"],
  ] as const)
    expect(check(lang, input).correction ?? "", input).not.toContain(wrong);
});

test("end-of-word keyboard slips require a strong suffix or an unambiguous repeat", () => {
  for (const [lang, bad, good] of [
    ["en", "The explanatiom was clear.", "The explanation was clear."],
    [
      "en",
      "They asked for more informatiob.",
      "They asked for more information.",
    ],
    ["de", "Die Tasche ist kaputtt.", "Die Tasche ist kaputt."],
    ["de", "Wir essen frisches Gemuse.", "Wir essen frisches Gemüse."],
    ["de", "Die Erzählunh ist kurz.", "Die Erzählung ist kurz."],
    ["de", "Ich brauche mehr Präzisionn.", "Ich brauche mehr Präzision."],
  ] as const)
    expect(check(lang, bad).correction, bad).toBe(good);
  for (const [lang, text] of [
    ["en", "The jury travelled here."],
    ["en", "Our journey was cancelled."],
    ["en", "The proposal was skilfully modelled."],
    ["de", "Wir essen in einem kleinen Garten."],
    ["de", "Mit gutem Grund."],
    ["de", "Ich muss die neue Schifffahrt besprechen."],
    ["de", "Wir fahren jetzt mit einem schnellen Zug."],
  ] as const)
    expect(check(lang, text).correction, text).toBeNull();
});

test("disambiguate German noun rivals only when the context supports one reading", () => {
  for (const [text, expected] of [
    ["Wir essen gern Oragnen.", "Wir essen gern Orangen."],
    [
      "Die Funktion von Oragnen ist komplex.",
      "Die Funktion von Organen ist komplex.",
    ],
    ["Oragnen", null],
    [
      "Ich weiß, dass er dem Druck standhalt.",
      "Ich weiß, dass er dem Druck standhält.",
    ],
    ["Standhalt", null],
    ["Dann mach halt weiter.", null],
  ] as const)
    expect(check("de", text).correction, text).toBe(expected || null);
});

test("short German capitalized words need evidence for a noun, not just a common adjective", () => {
  for (const [text, correction] of [
    ["Feien", null],
    ["Schue", null],
    ["Ich freue mich auf die Feien.", "Ich freue mich auf die Ferien."],
    ["Ich mag meine Schue.", null],
    ["Meine Schue sind nass.", "Meine Schuhe sind nass."],
    ["Wir prüfen die Kosteen.", "Wir prüfen die Kosten."],
    ["Die Bäcketei öffnet um sieben.", "Die Bäckerei öffnet um sieben."],
    ["Ich mag die feine Arbeit.", null],
    ["Das Pferd ist scheu.", null],
  ] as const)
    expect(check("de", text).correction, text).toBe(correction);
});

test("disambiguate spelling by neighbours without inventing intent for a bare noun", () => {
  for (const [lang, before, after] of [
    [
      "de",
      "Der Bericht enthält eine ausführliche Begrüdung für diese Entscheidung.",
      "Der Bericht enthält eine ausführliche Begründung für diese Entscheidung.",
    ],
    [
      "de",
      "Es war eine herzliche Begrüdung.",
      "Es war eine herzliche Begrüßung.",
    ],
    ["de", "Begrüdung", null],
    [
      "de",
      "Die Rackkehr ist für morgen geplant.",
      "Die Rückkehr ist für morgen geplant.",
    ],
    ["en", "I need permissoon to leave.", "I need permission to leave."],
    ["en", "Can I open the wondow?", "Can I open the window?"],
    ["en", "We had a balloon and a spoon.", null],
    ["de", "Die Erziehung ist wichtig.", null],
    ["de", "Die Erzielung eines Gewinns ist ungewiss.", null],
  ] as const)
    expect(check(lang, before).correction, before).toBe(after);
});

test("W29 local evidence outranks frequent transpositions and preserves the original and the grade", () => {
  for (const [language, draft, expected] of [
    ["en", "Her fater lives nearby.", "Her father lives nearby."],
    ["en", "I am so sotry to hear this.", "I am so sorry to hear this."],
    ["en", "Try to keep quoet.", "Try to keep quiet."],
    ["en", "We were stck in traffic.", "We were stuck in traffic."],
    ["en", "It took theee weeks.", "It took three weeks."],
    ["en", "Travekling can be expensive.", "Travelling can be expensive."],
    ["en", "Our defenes are ready.", "Our defenses are ready."],
    ["de", "Hezte Morgen war es kalt.", "Heute Morgen war es kalt."],
    ["de", "Du befindedt dich in Berlin.", "Du befindest dich in Berlin."],
    [
      "de",
      "Sie füklte das Glas mit Wasser.",
      "Sie füllte das Glas mit Wasser.",
    ],
    ["de", "Sie füklte sich müde.", "Sie fühlte sich müde."],
    ["de", "Ich kann den Bericht deucken.", "Ich kann den Bericht drucken."],
    [
      "de",
      "Die Fenster schüzten uns vor dem Wind.",
      "Die Fenster schützten uns vor dem Wind.",
    ],
    [
      "de",
      "Solche Diskussioen dauern lange.",
      "Solche Diskussionen dauern lange.",
    ],
    [
      "de",
      "Die Scheren schmeiden schlecht.",
      "Die Scheren schneiden schlecht.",
    ],
    [
      "de",
      "Die Schmiede schmeiden das Eisen.",
      "Die Schmiede schmieden das Eisen.",
    ],
    [
      "de",
      "Kannst du die Fasche mit Mineralwasser öffnen?",
      "Kannst du die Flasche mit Mineralwasser öffnen?",
    ],
    [
      "de",
      "Die Fasche hat einen Reißverschluss.",
      "Die Tasche hat einen Reißverschluss.",
    ],
  ] as const) {
    const r = check(language, draft);
    expect(r.verdict).toBe("not_assessed");
    expect(r.response).toBe(draft);
    expect(r.correction, draft).toBe(expected);
    expect(check(language, expected).correction, expected).toBeNull();
  }
});
test("W29 one reliable isolated word can be offered without accepting the answer", () => {
  for (const [language, word, revision] of [
    ["en", "wondow", "window"],
    ["de", "Hloz", "Holz"],
    ["de", "Bäcketei", "Bäckerei"],
    ["de", "Aresse", "Adresse"],
    ["de", "Nachfrahe", "Nachfrage"],
    ["de", "Bevöllerung", "Bevölkerung"],
    ["de", "Zusammenhag", "Zusammenhang"],
  ] as const) {
    const r = check(language, word);
    expect(r.correction, word).toBe(revision);
    expect(r.response).toBe(word);
    expect(r.verdict).toBe("not_assessed");
    expect(check(language, revision).correction).toBeNull();
  }
});
test("W29 multiple plausible spellings show distinct meanings without pretending a revision is certain", () => {
  for (const [language, response, a, b] of [
    ["en", "kitcen", "kitchen", "kitten"],
    ["de", "Huete", "Heute", "Hüte"],
    ["de", "standhalt", "standhält", "standhalten"],
    ["de", "Oragnen", "Orangen", "Organen"],
    ["de", "Schue", "Schuhe", "Schule"],
    ["de", "Tasce", "Tasche", "Tasse"],
    ["de", "Fasche", "Flasche", "Tasche"],
    ["de", "Feien", "Ferien", "Feiern"],
    ["de", "Kannst du die Fasche öffnen?", "Flasche", "Tasche"],
    ["de", "Ich schree.", "schreie", "schrie"],
    ["de", "Ich kann dort nicht steren.", "sterben", "stehen"],
  ] as const) {
    const r = check(language, response),
      html = renderCorrectionFeedback(r);
    expect(r.response).toBe(response);
    expect(r.verdict).toBe("not_assessed");
    expect(r.correction, response).toBeNull();
    expect(r.points).toHaveLength(0);
    expect(html, response).toContain("data-spelling-choice");
    for (const option of [a, b])
      expect(html).toContain('dir="ltr">' + option + "<");
    expect(html).not.toContain("correction-sentence");
    expect(html).not.toContain("این جمله را تأیید");
  }
});
test("W29 short Persian gloss can select one spelling, never a guess on conflicts, names, quotes or a graded response", () => {
  for (const [language, response, meaning, result] of [
    ["en", "kitcen", "بچه گربه", "kitten"],
    ["en", "kitcen", "آشپزخانه", "kitchen"],
    ["de", "Schue", "مدرسه", "Schule"],
    ["de", "Schue", "کفش‌ها", "Schuhe"],
    [
      "de",
      "Kannst du die Fasche öffnen?",
      "بطری",
      "Kannst du die Flasche öffnen?",
    ],
    [
      "de",
      "Kannst du die Fasche öffnen?",
      "کیف",
      "Kannst du die Tasche öffnen?",
    ],
    ["de", "Huete", "کلاه‌ها", "Hüte"],
    ["de", "Fasche", "بطری یا کیف", null],
    ["de", "Fasche", "بطری نیست", null],
  ] as const) {
    const report = buildCorrectionFeedback({
      language,
      response,
      verdict: "not_assessed",
      openWriting: true,
      intendedMeaningFa: meaning,
    });
    expect(report.correction, meaning).toBe(result);
    expect(report.verdict).toBe("not_assessed");
    expect(report.response).toBe(response);
  }
  for (const response of [
    "Frau Fasche kommt.",
    "Hallo, Frau Schue.",
    "Herr Schweirzer arbeitet hier.",
    "„Fasche“",
    "Die große Hilfe.",
    "Das ist grosse Klasse.",
  ]) {
    const r = check("de", response);
    expect(r.correction, response).toBeNull();
    expect(renderCorrectionFeedback(r)).not.toContain("data-spelling-choice");
  }
  for (const text of [
    "He metes out justice.",
    "She keeps a diary.",
    "We are starting over.",
    "Please keep the quote.",
    "We are travelling.",
  ])
    expect(check("en", text).correction, text).toBeNull();
  for (const args of [
    { verdict: "pass" },
    { verdict: "needs_repair", correction: "Tasche" },
    { verdict: "not_assessed", source: "human", correction: "Flasche" },
    { verdict: "not_assessed", openWriting: false },
  ] as const) {
    const r = buildCorrectionFeedback({
      language: "de",
      response: "Fasche",
      openWriting: true,
      ...args,
    });
    expect(renderCorrectionFeedback(r)).not.toContain("data-spelling-choice");
    expect(r.verdict).toBe(args.verdict);
  }
});

test("W29 respect article, clause and verb context when a dictionary neighbour is tempting", () => {
  for (const [language, draft, result] of [
    ["de", "Er hat den Film geseheen.", "Er hat den Film gesehen."],
    [
      "de",
      "Wir haben das Paket erhalteen, das sie geschickt hat.",
      "Wir haben das Paket erhalten, das sie geschickt hat.",
    ],
    [
      "de",
      "Ich brauche eien kleinen Schrank.",
      "Ich brauche einen kleinen Schrank.",
    ],
    ["de", "Ich möchte eien neue Lampe.", "Ich möchte eine neue Lampe."],
    [
      "de",
      "Schau, was wir heute woklen, und sag Bescheid.",
      "Schau, was wir heute wollen, und sag Bescheid.",
    ],
    ["en", "I will be sotry for that.", "I will be sorry for that."],
    ["en", "If thre is a problem, call us.", "If there is a problem, call us."],
    ["en", "The tble is round.", "The table is round."],
    ["de", "Der Tsch ist rund.", "Der Tisch ist rund."],
    ["de", "Die Tasse steht auf dem Tsch.", "Die Tasse steht auf dem Tisch."],
    [
      "en",
      "It was a great honr to meet you.",
      "It was a great honor to meet you.",
    ],
    [
      "en",
      "I found two phasse of the project useful.",
      "I found two phases of the project useful.",
    ],
    ["de", "Mein Sohn heißt Jake.", null],
    ["de", "Ich kenne den Riesen.", null],
    ["de", "Wir waten durch den Bach.", null],
    ["de", "Der Riese schläft.", null],
    ["en", "I live on the shore.", null],
    ["en", "The apple was sour.", null],
  ] as const) {
    const r = check(language, draft);
    expect(r.verdict).toBe("not_assessed");
    expect(r.correction, draft).toBe(result);
    if (result) expect(check(language, result).correction, result).toBeNull();
  }
});

test("W29 protect real noun inflections and resolve transposed past-tense endings before changing tense", () => {
  for (const [draft, result] of [
    ["Inmitten von Farnen lag ein Stein.", null],
    ["Wir sahen eine Vase mit Farnen und Blumen.", null],
    ["Alle woltlen, dass ich mitkomme.", "Alle wollten, dass ich mitkomme."],
    ["Sie woklen, dass er anruft.", "Sie wollen, dass er anruft."],
    ["Ich sehe die Farben der Blumen.", null],
  ] as const)
    expect(check("de", draft).correction, draft).toBe(result);
});

test("W29 distinguish common same-distance neighbours and preserve other real words", () => {
  for (const [language, draft, result] of [
    ["en", "I'd like to speak in priate.", "I'd like to speak in private."],
    ["en", "They saw a priate ship.", "They saw a pirate ship."],
    ["en", "She is reading a cmic.", "She is reading a comic."],
    ["de", "Ich brauche eine Mtze.", "Ich brauche eine Mütze."],
    ["de", "Das Paaradox ist bekannt.", "Das Paradox ist bekannt."],
    ["en", "The soup is bitter.", null],
    ["de", "Bitter", null],
    ["de", "Jake", null],
    ["de", "Riese", null],
  ] as const)
    expect(check(language, draft).correction, draft).toBe(result);
  const r = check("en", "priate");
  expect(r.correction).toBeNull();
  expect(r.spellingChoice?.options.map((x) => x.word)).toEqual([
    "private",
    "pirate",
  ]);
  for (const lang of ["fa", "en", "de"] as const) {
    const a = buildCorrectionFeedback({
      language: "de",
      supportLanguage: lang,
      response: "Schue",
      openWriting: true,
      verdict: "not_assessed",
    });
    expect(a.spellingChoice?.options.map((x) => x.meaning)).toContain(
      { fa: "مدرسه", en: "school", de: "Ort zum Lernen" }[lang],
    );
  }
});
