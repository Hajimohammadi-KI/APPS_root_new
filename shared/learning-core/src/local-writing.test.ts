import { describe, test, expect } from "bun:test";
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

test("W29 use local evidence to distinguish omissions, doubled keys and endings without grading", () => {
  for (const [lang, draft, target] of [
    ["en", "She goves us some advice.", "She gives us some advice."],
    [
      "en",
      "The train leaes in ten minutes.",
      "The train leaves in ten minutes.",
    ],
    ["en", "He decied to leave early.", "He decided to leave early."],
    [
      "en",
      "We can help, provied that you agree.",
      "We can help, provided that you agree.",
    ],
    [
      "en",
      "The lack of fundong delayed the trial.",
      "The lack of funding delayed the trial.",
    ],
    ["en", "Meet us at our usual plaace.", "Meet us at our usual place."],
    ["de", "Wir planen die Riese im Mai.", "Wir planen die Reise im Mai."],
    ["de", "Ich lese mein Het.", "Ich lese mein Heft."],
    ["de", "Battere", "Batterie"],
    ["de", "Müdli", "Müsli"],
    [
      "de",
      "Der kleine Unterschird ist wichtig.",
      "Der kleine Unterschied ist wichtig.",
    ],
    ["de", "Bitte settze dich hin.", "Bitte setze dich hin."],
    ["de", "Ich weiß, dass ich gern lernne.", "Ich weiß, dass ich gern lerne."],
    ["de", "Ist sie schin angekommen?", "Ist sie schon angekommen?"],
    ["de", "Du hast eien Fehler gemacht.", "Du hast einen Fehler gemacht."],
    [
      "de",
      "Die Kinder müssen sich trennne.",
      "Die Kinder müssen sich trennen.",
    ],
    ["de", "Er hat bar beahlt.", "Er hat bar bezahlt."],
    ["de", "Das ist eine dumklere Farbe.", "Das ist eine dunklere Farbe."],
    ["de", "Ich hötte ihr zu.", "Ich hörte ihr zu."],
  ] as const) {
    const r = check(lang, draft);
    expect(r.verdict).toBe("not_assessed");
    expect(r.response).toBe(draft);
    expect(r.correction, draft).toBe(target);
    expect(check(lang, target).correction, target).toBeNull();
  }
});
test("W29 clarify genuine alternatives including real words, number and negation", () => {
  for (const [lang, draft, words] of [
    ["en", "bitter", ["bitter", "butter"]],
    ["en", "Please pass the bitter.", ["bitter", "butter"]],
    ["en", "toel", ["towel", "tool"]],
    ["en", "I know his excusse.", ["excuse", "excuses"]],
    ["de", "Bitter", ["Bitter", "Butter"]],
    ["de", "Jake", ["Jake", "Jacke"]],
    ["de", "Riese", ["Riese", "Reise"]],
    ["de", "Het", ["Heft", "Hut"]],
    ["de", "Hode", ["Hose", "Mode"]],
    ["de", "Ich habe mich verählt.", ["verwählt", "verzählt"]],
    ["de", "Er gibt seinne Fehler zu.", ["seine", "seinen"]],
    ["de", "Lass ihn lrben!", ["leben", "loben"]],
    ["de", "Er hat kenen Sinn für Humor.", ["keinen", "einen"]],
    ["de", "Alle andeern gehen.", ["andern", "anderen"]],
  ] as const) {
    const r = check(lang, draft);
    expect(r.correction, draft).toBeNull();
    expect(r.response).toBe(draft);
    expect(r.verdict).toBe("not_assessed");
    for (const word of words)
      expect(
        r.spellingChoice?.options.map((x) => x.word),
        draft,
      ).toContain(word);
  }
  for (const [lang, draft] of [
    ["en", "The tea is bitter."],
    ["en", "A bitter wind blew."],
    ["de", "Der Riese ist groß."],
    ["de", "Jake kommt morgen."],
    ["de", "Ich heiße Jake."],
    ["de", "Bitter schmeckt der Tee."],
    ["de", "Wir können heute gehen."],
    ["de", "Die Leute, denen ich helfe, sind nett."],
    ["de", "Wir sehen die Reise als Chance."],
    ["de", "Ich habe mich verzählt."],
    ["de", "Het is een boek."],
    ["de", "Herr Battere wohnt hier."],
  ] as const) {
    const r = check(lang, draft);
    expect(r.correction, draft).toBeNull();
    expect(r.spellingChoice, draft).toBeUndefined();
  }
});

test("W29 keep an independent spelling hint when a second word depends on intent", () => {
  const r = check("de", "Wer von denen Feunden kann helfen?");
  expect(r.spellingChoice?.options.map((x) => x.word)).toContain("deinen");
  expect(r.correction).toBeNull();
  expect(r.points.map((p) => [p.original, p.corrected])).toEqual([
    ["Feunden", "Freunden"],
  ]);
  const html = renderCorrectionFeedback(r);
  expect(html).toContain("Freunden");
  expect(html).not.toContain("correction-sentence");
  expect(
    check("de", "Wer von denen kann helfen?").spellingChoice,
  ).toBeUndefined();
  expect(
    check("de", "Wer von denen Peter heißt, weiß ich nicht.").spellingChoice,
  ).toBeUndefined();
});
test("W29 distinguish German conditional auxiliaries and preserve abbreviations and quoted words", () => {
  for (const [draft, expected] of [
    [
      "Wenn ich dort gewesen wäre, htte ich geholfen.",
      "Wenn ich dort gewesen wäre, hätte ich geholfen.",
    ],
    ["Ich htte einen Termin.", null],
    ["Ich hätte einen Termin.", null],
    ["Er hatte einen Plan.", null],
  ] as const)
    expect(check("de", draft).correction, draft).toBe(expected);
  expect(
    check("de", "Ich htte einen Termin.").spellingChoice?.options.map(
      (x) => x.word,
    ),
  ).toContain("hätte");
  for (const draft of [
    "My GP is very helpful.",
    "GP",
    "Call your gp today.",
    "'gp'",
    "The GP between us is a friend.",
  ]) {
    const r = check("en", draft);
    expect(r.correction, draft).toBeNull();
    expect(r.spellingChoice, draft).toBeUndefined();
  }
  expect(check("en", "There is a gp between the houses.").correction).toBe(
    "There is a gap between the houses.",
  );
  expect(
    check("en", "gp").spellingChoice?.options.map((x) => x.word),
  ).toContain("gap");
});

test("W29 protect real place names and infer plural -es and abstract noun endings from known forms", () => {
  for (const [lang, draft, expected] of [
    ["de", "Ich fahre nach Suhl.", null],
    ["de", "Der Suhl ist kaputt.", "Der Stuhl ist kaputt."],
    ["de", "Ihre Gelassenheiit half uns.", "Ihre Gelassenheit half uns."],
    ["de", "Seine Ehrlichketi ist bekannt.", "Seine Ehrlichkeit ist bekannt."],
    ["de", "Nüchternhit", "Nüchternheit"],
    ["de", "Das Verfahrn dauert lange.", "Das Verfahren dauert lange."],
    ["de", "Besonnneheit", "Besonnenheit"],
    ["en", "His estimats were accurate.", "His estimates were accurate."],
    ["en", "The debates were civil.", null],
    ["en", "She is making cakes.", null],
    ["en", "Donna lives in Nance.", null],
  ] as const)
    expect(check(lang, draft).correction, draft).toBe(expected);
  for (const [draft, word] of [
    ["Humd", "Hund"],
    ["Humd", "Hemd"],
    ["Suhl", "Suhl"],
    ["Suhl", "Stuhl"],
  ] as const)
    expect(
      check("de", draft).spellingChoice?.options.map((x) => x.word),
      draft,
    ).toContain(word);
});

test("W29 distinguish the noun wit from informal or older uses of wot", () => {
  expect(check("en", "She is known for her sharp wot.").correction).toBe(
    "She is known for her sharp wit.",
  );
  expect(
    check("en", "wot").spellingChoice?.options.map((x) => x.word),
  ).toContain("wit");
  for (const s of [
    "I wot not.",
    "Wot is that?",
    "I love her sharp wit.",
    "WOT",
    "He asked 'wot'.",
  ]) {
    expect(check("en", s).correction, s).toBeNull();
    expect(check("en", s).spellingChoice, s).toBeUndefined();
  }
});

test("W29 ask about similar verbs or adjectives, use a direct object or predicate when decisive", () => {
  for (const [lang, draft, words] of [
    ["de", "spieen", ["speien", "spielen"]],
    ["en", "loely", ["lonely", "lovely"]],
    ["en", "wjite", ["write", "white"]],
    ["en", "widy", ["windy", "wide"]],
    ["en", "gae", ["gate", "game"]],
    ["de", "vol", ["voll", "von"]],
  ] as const) {
    const r = check(lang, draft);
    expect(r.correction, draft).toBeNull();
    for (const x of words)
      expect(
        r.spellingChoice?.options.map((o) => o.word),
        draft,
      ).toContain(x);
  }
  for (const [lang, draft, fix] of [
    ["de", "Wir spieen Fußball.", "Wir spielen Fußball."],
    ["de", "Drachen spieen Feuer.", "Drachen speien Feuer."],
    ["de", "Die Kinder spielen.", null],
    ["de", "Die Ampel ist rto.", "Die Ampel ist rot."],
    ["de", "Das Glas ist vol.", "Das Glas ist voll."],
    ["de", "Du kommst von dort.", null],
    ["en", "I have a wjite dog.", "I have a white dog."],
    ["en", "Please wjite a letter.", "Please write a letter."],
    ["en", "It is widy today.", "It is windy today."],
    ["en", "It's a loely day.", "It's a lovely day."],
    ["en", "The data are inconsisent.", "The data are inconsistent."],
    ["en", "The gae was closed.", "The gate was closed."],
    ["de", "Sie bestätogen die Zahlung.", "Sie bestätigen die Zahlung."],
    ["en", "She spoke delinerately.", "She spoke deliberately."],
    [
      "de",
      "Seine Ausrede war fademscheinig.",
      "Seine Ausrede war fadenscheinig.",
    ],
    ["de", "Das utergräbt das Vertrauen.", "Das untergräbt das Vertrauen."],
  ] as const) {
    const r = check(lang, draft);
    expect(r.correction, draft).toBe(fix);
    expect(r.verdict).toBe("not_assessed");
    if (fix) expect(check(lang, fix).correction, fix).toBeNull();
  }
});

test("W29 distinguish German placement from location and keep valid alternatives", () => {
  const examples = [
    ["Wir lernen im Bibliothek.", "Wir lernen in der Bibliothek."],
    ["Ich gehe in dem Schule.", "Ich gehe in die Schule."],
    ["Die Karte ist im Tasche.", "Die Karte ist in der Tasche."],
    ["Er geht zum Apotheke.", "Er geht zur Apotheke."],
    ["Er sitzt sich auf den Stuhl.", "Er setzt sich auf den Stuhl."],
    [
      "Ich sitze mich an den Schreibtisch.",
      "Ich setze mich an den Schreibtisch.",
    ],
    ["Ich setze mich au dem Sofa.", "Ich setze mich auf das Sofa."],
    ["Wir setzen uns auf dem Stuhl.", "Wir setzen uns auf den Stuhl."],
    ["Ich liege das Buch in der Tasche.", "Ich lege das Buch in die Tasche."],
    [
      "Ich lege das rote Heft in den Tüte.",
      "Ich lege das rote Heft in die Tüte.",
    ],
    ["Das Heft liegt in die Schublade.", "Das Heft liegt in der Schublade."],
    [
      "Sie stellt das Glas auf der Tisch.",
      "Sie stellt das Glas auf den Tisch.",
    ],
    [
      "Ich esse etwas, weil ich Hunger war.",
      "Ich esse etwas, weil ich Hunger hatte.",
    ],
    ["Er sucht das kleines Buch.", "Er sucht das kleine Buch."],
    ["Ich brauche kein großen Messer.", "Ich brauche kein großes Messer."],
    ["Sie hat ein kleine Brot.", "Sie hat ein kleines Brot."],
    ["Ich arbeite mit dem neues Messer.", "Ich arbeite mit dem neuen Messer."],
    [
      "Er arbeitet mit einem kleine Gerät.",
      "Er arbeitet mit einem kleinen Gerät.",
    ],
    [
      "Das ist der Titel eines Kleine Buch.",
      "Das ist der Titel eines kleinen Buchs.",
    ],
    [
      "Die Klinge eines scharfen Messer ist neu.",
      "Die Klinge eines scharfen Messers ist neu.",
    ],
    ["Ich esse ein halbes ein Brot.", "Ich esse ein halbes Brot."],
    ["Ich habe ein Stück Brot gegesen.", "Ich habe ein Stück Brot gegessen."],
    [
      "Ich habe einen Frei Termin gefunden.",
      "Ich habe einen freien Termin gefunden.",
    ],
    ["Deswegen schneiden ich das Gemüse.", "Deswegen schneide ich das Gemüse."],
    ["Deswegen ich bleibe heute hier.", "Deswegen bleibe ich heute hier."],
    ["Ich Lerne heute zu Hause.", "Ich lerne heute zu Hause."],
    ["Bitte Planen Sie das Treffen.", "Bitte planen Sie das Treffen."],
    ["Entschuldigung Sie die Verspätung.", "Entschuldigen Sie die Verspätung."],
    ["Sie wird morgen zum Arzt anrufen.", "Sie wird morgen den Arzt anrufen."],
    [
      "Sie ruft an, um fragen zu, ob es geht.",
      "Sie ruft an, um zu fragen, ob es geht.",
    ],
    ["Danke für die netten Gesprächen.", "Danke für die netten Gespräche."],
    [
      "Wir werden das Regal am 8 December Abbauen.",
      "Wir werden das Regal am 8. Dezember abbauen.",
    ],
    [
      "Ich habe mich gedacht, dass es regnet.",
      "Ich habe mir gedacht, dass es regnet.",
    ],
    ["Ich fahre mit dem bus.", "Ich fahre mit dem Bus."],
    ["Sie geht auf der Toilette.", "Sie geht auf die Toilette."],
    ["Wir warten in der kleine Praxis.", "Wir warten in der kleinen Praxis."],
    [
      "Heute habe ich ein vierteles Brot gegessen.",
      "Heute habe ich ein Viertel Brot gegessen.",
    ],
    [
      "Im Anhang finden Sie der Nachweis.",
      "Im Anhang finden Sie den Nachweis.",
    ],
    [
      "Ich habe die Karte in der Tüte gelegt.",
      "Ich habe die Karte in die Tüte gelegt.",
    ],
    [
      "Sie möchte mit der Aufgabe weiter machen.",
      "Sie möchte mit der Aufgabe weitermachen.",
    ],
    ["Ich sehe die großes Messer nicht.", "Ich sehe das große Messer nicht."],
    ["Wir gehen in dem Praxis.", "Wir gehen in die Praxis."],
  ];
  for (const [draft, target] of examples) {
    if (!draft || !target) throw new Error("Missing practice pair");
    const r = check("de", draft);
    expect(r.response).toBe(draft);
    expect(r.verdict).toBe("not_assessed");
    expect(r.correction, draft).toBe(target);
    expect(r.points.length).toBeGreaterThan(0);
    expect(check("de", target).correction, target).toBeNull();
  }
  for (const draft of [
    "Wir gehen in der Schule spazieren.",
    "Ich gehe im Zimmer auf und ab.",
    "Ich gehe in der Bibliothek spazieren.",
    "Er fährt in der Stadt mit dem Bus.",
    "Ich lege das Buch in der Küche auf den Tisch.",
    "Sie sitzt am Tisch.",
    "Ich setze mich auf den Tisch.",
    "Er sitzt auf dem Tisch.",
    "Ich setze mich für die Kinder ein.",
    "Ich gehe zur Toilette.",
    "Ich bin auf der Toilette.",
    "Ich bleibe in dem Zimmer.",
    "Ich sitze an dem Tisch.",
    "Ich liege in der Sonne.",
    "Ich habe ein halbes Brot.",
    "Ich habe ein kleines Messer.",
    "Ich sehe die großen Messer.",
    "Mit kleinen Messern geht das.",
    "Der Titel eines kleinen Buches ist kurz.",
    "Das Wasser ist kalt.",
    "Deswegen esse ich nicht das Brot, sondern den Kuchen.",
    "Deswegen esse ich das Brot nicht.",
    "Ich schneide das Brot mit dem kleinen Messer.",
    "Sie hat keinen Hunger.",
    "Ich wäre Ihnen dankbar, wenn Sie mir bald antworten könnten.",
    "Ich bin mit dem Ergebnis zufrieden.",
    "Vielen Dank für Ihre netten Gespräche.",
    "Er wird beim Arzt anrufen.",
    "Wir sprechen am 8. Dezember.",
    "Wir werden das Regal abbauen.",
    "Ich gehe in die Bibliothek.",
    "Ich suche die Praxis der Ärztin.",
    "Sie geht auf der Straße.",
    "Er ist auf der Leiter.",
    "Ich fahre zum Bahnhof.",
    "Morgen werde ich zum Arzt gehen.",
    "Das ist die Hälfte eines kleinen Brötchens.",
    "Ich habe keinen freien Termin.",
    "Ich brauche eine neue Tasche.",
  ]) {
    const r = check("de", draft);
    expect(r.correction, draft).toBeNull();
    expect(r.spellingChoice, draft).toBeUndefined();
  }
});
test("W29 separate the intended object from grammar and offer short practice only on ungraded drafts", () => {
  for (const [language, intendedMeaningFa, response, keyword] of [
    ["de", "روی صندلی نشسته‌ام.", "Ich sitze auf dem Tisch.", "صندلی"],
    ["de", "به اتاق می‌روم.", "Ich gehe in die Bibliothek.", "اتاق"],
    ["de", "روی میز می‌نشینم.", "Ich setze mich auf den Stuhl.", "میز"],
    ["en", "روی صندلی نشسته‌ام.", "I am sitting on the table.", "صندلی"],
  ] as const) {
    const r = buildCorrectionFeedback({
      language,
      verdict: "not_assessed",
      openWriting: true,
      intendedMeaningFa,
      response,
    });
    expect(r.correction).toBeNull();
    expect(r.points).toHaveLength(0);
    expect(r.meaningQuestion, response).toContain(keyword);
  }
  for (const [intendedMeaningFa, response] of [
    ["کنار میز روی صندلی نشستم.", "Ich saß am Tisch."],
    ["به کتابخانه می‌روم.", "Ich gehe in die Bibliothek."],
    ["روی میز ننشستم.", "Ich sitze auf dem Stuhl."],
    ["املای واژه را بررسی کن.", "Ich sitze auf dem Tisch."],
    ["میز یا صندلی؟", "Ich sitze auf dem Stuhl."],
  ] as const)
    expect(
      buildCorrectionFeedback({
        language: "de",
        verdict: "not_assessed",
        openWriting: true,
        intendedMeaningFa,
        response,
      }).meaningQuestion,
      response,
    ).toBeUndefined();
  const input = {
    language: "de",
    response: "Sie legt die Karte auf dem Tisch.",
    verdict: "not_assessed",
    openWriting: true,
  } as const;
  const r = buildCorrectionFeedback(input);
  expect(r.example).toContain("liegt");
  expect(r.nextExercise).toContain("مقصد");
  expect(
    buildCorrectionFeedback({ ...input, nextExercise: "Übung 3" }).nextExercise,
  ).toBe("Übung 3");
  for (const verdict of ["pass", "needs_repair"] as const)
    expect(
      buildCorrectionFeedback({ ...input, verdict }).correction,
    ).toBeNull();
  expect(
    buildCorrectionFeedback({
      ...input,
      response: "„Sie legt die Karte auf dem Tisch.“",
    }).correction,
  ).toBeNull();
});
test("W29 protect collection, passive locations and a separated particle, handle mixed slips together", () => {
  for (const [draft, expected] of [
    ["Wir warten im Bibliotetk.", "Wir warten in der Bibliothek."],
    ["Ich lese im Bibliothek.", "Ich lese in der Bibliothek."],
    ["Die Abholung ist am Montag.", null],
    ["Bitte planen Sie die Abholung.", null],
    ["Bitte setze uns am Bahnhof ab.", null],
    ["Ich lege den Stift auf dem Tisch ab.", null],
    ["Ich habe die Karte in der Küche gefunden.", null],
    ["Das habe ich in der Küche auf den Tisch gelegt.", null],
    ["Sie möchte im Garten auf dem Stuhl sitzen.", null],
    ["Wir werden am Freitag zum Arzt gehen.", null],
    ["Er wird die Ärztin anrufen.", null],
    ["Die Würde des Menschen ist unantastbar.", null],
    [
      "Heute habe ich bis jetzt keinem Ergebnis erhalten.",
      "Heute habe ich bis jetzt kein Ergebnis erhalten.",
    ],
    [
      "ich lege das großes Buch auf dem Tisch.",
      "Ich lege das große Buch auf den Tisch.",
    ],
    ["Ich rufe die Ärztin Praxis an.", "Ich rufe die Praxis der Ärztin an."],
    [
      "Entschuldigung Sie bitte, dass ich Ihnen Email geschickt habe.",
      "Entschuldigen Sie bitte, dass ich Ihnen eine E-Mail geschickt habe.",
    ],
    ["Er hat mir eine E-Mail geschrieben.", null],
    ["Guten Morgen ,", "Guten Morgen,"],
    ["Hallo Nochmal,", "Hallo noch mal,"],
    ["Das Gehäuse ist aus Email.", null],
  ] as const)
    expect(check("de", draft).correction, draft).toBe(expected);
});
test("W29 avoid suggesting a half-repaired transcript or supplying an unstated tense", () => {
  for (const draft of [
    "Deswegen deswegen nehme ich das Buch.",
    "Deswegen ich gehe ich heute nach Hause.",
    "Ich habe das Buch in die Tasche.",
    "Ich sitze an dem (am) Tisch.",
  ]) {
    const r = check("de", draft);
    expect(r.correction, draft).toBeNull();
    expect(r.draftHint, draft).toBeTruthy();
    expect(r.points).toHaveLength(0);
    expect(r.verdict).toBe("not_assessed");
    expect(renderCorrectionFeedback(r)).toContain("data-draft-hint");
    expect(
      buildCorrectionFeedback({
        language: "de",
        response: draft,
        openWriting: true,
        verdict: "pass",
      }).draftHint,
    ).toBeUndefined();
  }
  for (const s of [
    "Ich habe das Buch in der Tasche.",
    "Ich habe das Buch in die Tasche gelegt.",
    "Wir haben den Stuhl in der Küche.",
  ])
    expect(check("de", s).draftHint, s).toBeUndefined();
});

test("W29 protect motion with sein, speech restarts and scope of negation", () => {
  for (const draft of [
    "Ich bin in die Schule gegangen.",
    "Sie ist auf den Stuhl geklettert.",
    "Der Stift ist auf den Tisch gefallen.",
    "Wir sind in den Park gelaufen.",
    "Sie sind in die Wohnung gezogen.",
    "Die Bibliothek ist im Zentrum.",
    "Ich gehe auf der Straße spazieren.",
    "Ich esse nicht das Brot, sondern das Obst.",
    "Ich habe ein Viertel Brot gegessen.",
    "Ich arbeite seit einem Monat hier.",
  ]) {
    const r = check("de", draft);
    expect(r.correction, draft).toBeNull();
    expect(r.draftHint, draft).toBeUndefined();
  }
  for (const [lang, draft] of [
    ["de", "Er hat das Brot gegessen hat, weil er Hunger hatte."],
    ["de", "Ich schreibe mit dem neues Gerät mit dem neuen Gerät."],
    ["de", "Wie viel dauer die Überweisung?"],
    ["de", "Ich habe in der neuen Praxis warten."],
    ["en", "Say main purpose of this meeting."],
  ] as const) {
    const r = check(lang, draft);
    expect(r.correction, draft).toBeNull();
    expect(r.draftHint, draft).toBeTruthy();
    expect(r.verdict).toBe("not_assessed");
  }
  for (const [lang, draft, expected] of [
    ["en", "Wich one do you prefer?", "Which one do you prefer?"],
    ["en", "Wahy is that important?", "Why is that important?"],
    ["de", "Sie schreibt an die Artztin.", "Sie schreibt an die Ärztin."],
    ["de", "Ich sitters am Tisch.", "Ich sitze am Tisch."],
    ["de", "Die Tasche der Artztin fehlt.", "Die Tasche der Ärztin fehlt."],
    ["de", "Mein Nachweis ist angehängt.", null],
  ] as const)
    expect(check(lang, draft).correction, draft).toBe(expected);
});

test("W29 warten auf has an accusative object even when the noun can denote a place", () => {
  for (const draft of [
    "Ich warte auf den Bus.",
    "Wir warten auf den Zug.",
    "Sie wartet auf das Auto.",
    "Er wartet auf die Karte.",
    "Sie warten am Bahnhof auf den Bus.",
    "Sie warten auf dem Bahnsteig.",
    "Ich warte in der Küche.",
    "Ich warte auf die Apotheke.",
    "Wir warten auf die Schule.",
  ]) {
    const r = check("de", draft);
    expect(r.correction, draft).toBeNull();
    expect(r.spellingChoice, draft).toBeUndefined();
  }
});

test("W29 check punctuation and second nouns even in a short standalone fragment", () => {
  expect(check("de", "Hallo ,").correction).toBe("Hallo,");
  expect(check("de", "Stuhl, tisch.").correction).toBe("Stuhl, Tisch.");
  expect(check("de", "Guten Tag,").correction).toBeNull();
  expect(check("de", "Hallo, ich bin da.").correction).toBeNull();
  expect(check("de", "Tisch, Stuhl.").correction).toBeNull();
});

test("W29 revise only constrained parts of messages, preserving names and hours", () => {
  for (const [lang, draft, expected] of [
    ["de", "MIT dem zug, nach …", "mit dem Zug, nach …"],
    [
      "de",
      "gestern habe ich lange gearbeitet, jist jetzt 9 Uhr",
      "Gestern habe ich lange gearbeitet. Es ist jetzt 9 Uhr.",
    ],
    [
      "de",
      "Sehr geehrte Frau.Prof.dr.Stein,\nherzlich vielen Dank für die Antwort.",
      "Sehr geehrte Frau Prof. Dr. Stein,\nvielen Dank für die Antwort.",
    ],
    [
      "de",
      "Deshalb ist einen online Termin mir besser.",
      "Deshalb ist ein Online-Termin für mich besser.",
    ],
    [
      "de",
      "Ein altes Buch liege ich in die Tasche.",
      "Ein altes Buch lege ich in die Tasche.",
    ],
    [
      "en",
      "We would appreciate if you could reply today.",
      "We would appreciate it if you could reply today.",
    ],
  ] as const) {
    const r = check(lang, draft);
    expect(r.correction, draft).toBe(expected);
    expect(r.response).toBe(draft);
    expect(r.verdict).toBe("not_assessed");
    expect(check(lang, expected).correction, expected).toBeNull();
  }
});
test("W29 separate optional wording from errors, isolate examples and leave the grade alone", () => {
  for (const [lang, draft, fragment] of [
    ["de", "Er sitzt auf dem Tisch.", "Stuhl"],
    ["de", "Sie geht in die Bibliothek.", "Zimmer"],
    ["de", "Ein frisches Brot.", "das frische Brot"],
    ["de", "Wir lernen in dem Haus.", "im Haus"],
    ["de", "Ich lege nicht das Buch auf den Tisch.", "nicht"],
    [
      "de",
      "Wir können nicht das neue Buch finden.",
      "das neue Buch nicht finden",
    ],
    ["de", "Heute bis 16 Uhr oder morgen bis 8 Uhr.", "16 Uhr"],
    [
      "de",
      "Ich wäre dankbar, wenn Sie mir die Unterlagen schicken.",
      "könnten",
    ],
    ["de", "Ich schneide mit dem scharfen Messer.", "einem scharfen Messer"],
    ["de", "Wir werden die Praxis der Ärztin anrufen.", "Arztpraxis"],
    ["de", "Mein Dokument ist angehängt.", "im Anhang"],
    ["en", "She is sitting on a table.", "chair"],
    ["en", "We went to the library.", "room"],
    ["en", "I would be grateful if you send me the files.", "could"],
    ["en", "A new notebook.", "the new notebook"],
  ] as const) {
    const r = check(lang, draft),
      out = renderCorrectionFeedback(r);
    expect(r.usageNote?.example, draft).toContain(fragment);
    expect(r.correction, draft).toBeNull();
    expect(r.verdict).toBe("not_assessed");
    expect(r.points).toHaveLength(0);
    expect(out).toContain("data-usage-note");
    expect(out).toContain('lang="' + lang + '" dir="ltr"');
    expect(out).not.toContain("correction-sentence");
    expect(out).not.toContain("تحلیل خطاها");
  }
});
test("W29 offer one next step when a fragment or transcription is ambiguous", () => {
  for (const [draft, word] of [
    ["Setze mich jetzt.", "Ich setze mich"],
    ["eines großes", "großen"],
    ["kein Buch oder keines Buch", "keines Buches"],
    ["die Klinge ein großes Messer", "eines großen Messers"],
    ["امروز die Farbe ein alten ein alten Buch", "eines alten Buches"],
    ["Ich habe gestern im باشگاه eine Analyse gemacht.", "Fitnessstudio"],
    [
      "Deshalb werde ich die Praxis die Arztpraxis anrufen, ob sie Zeit haben.",
      "um zu fragen",
    ],
    ["Welche Artikel von Namen sind das?", "Nomen"],
    ["Deshalb kann ich nicht deshalb esse ich nicht das Brot.", "kann"],
    ["Deshalb bilde ich heute die Arztpraxis anrufen.", "werde"],
    [
      "Ich möchte meine Aufgabe weiter machen oder abschließen.",
      "weitermachen",
    ],
    ["Zur oder auf der Toilette, which one is correct?", "auf die Toilette"],
  ] as const) {
    const r = check("de", draft);
    expect(r.usageNote?.example, draft).toContain(word);
    expect(r.correction, draft).toBeNull();
    expect(r.points).toHaveLength(0);
    expect(r.verdict).toBe("not_assessed");
  }
});
test("W29 retain independent grammar edits alongside an optional note", () => {
  for (const [draft, fix, note] of [
    ["Ich Lerne in dem Büro.", "Ich lerne in dem Büro.", "im Büro"],
    ["Du sitzt dich auf den Tisch.", "Du setzt dich auf den Tisch.", "Stuhl"],
    [
      "Ich kann nicht die großes Buch finden.",
      "Ich kann nicht das große Buch finden.",
      "das große Buch nicht finden",
    ],
    [
      "Um zu fragen, ob sie morgen einen Frei Termin haben?",
      "Um zu fragen, ob sie morgen einen freien Termin haben?",
      "um zu fragen, ob sie morgen einen freien Termin haben.",
    ],
    ["Stuhl, tisch.", "Stuhl, Tisch.", "der Stuhl"],
  ] as const) {
    const r = check("de", draft);
    expect(r.correction, draft).toBe(fix);
    expect(r.usageNote?.example, draft).toContain(note);
    expect(renderCorrectionFeedback(r)).toContain("data-usage-note");
  }
});
test("W29 guidance excludes closed work, quotes, contrasts, unrelated input and explicit meaning conflicts", () => {
  const base = {
    language: "de",
    response: "Ich sitze auf dem Tisch.",
    verdict: "not_assessed",
    openWriting: true,
  } as const;
  for (const x of [
    { openWriting: false },
    { verdict: "pass" },
    { verdict: "needs_repair" },
    { correction: "Vorgabe." },
    { source: "human" },
    { source: "ai" },
    { points: [] },
    { comparison: [] },
    { intendedMeaningFa: "روی صندلی نشسته‌ام." },
  ] as const)
    expect(
      buildCorrectionFeedback({ ...base, ...x }).usageNote,
    ).toBeUndefined();
  for (const s of [
    "Ich schneide nicht das Brot, sondern das Gemüse.",
    "Eine Antwort auf dem Tisch.",
    "Ich lege das Heft auf dem Tisch ab.",
    "Der Griff der Messer ist schwarz.",
    "Ich bin auf der Toilette.",
    "Die Analyse im Labor ist fertig.",
    "Ich lerne in dem Haus, das mir gehört.",
    "„Ich sitze auf dem Tisch.“",
    "Ich sitze auf dem Tisch. https://example.org",
    "Ich sitze auf dem Tisch. <b>",
    "Ich sitze auf dem Tisch. من",
    "Heute bis 52 Uhr oder morgen bis 10 Uhr.",
    "Ich denke an die Zeit, in der wir zusammen waren.",
  ]) {
    const r = check("de", s);
    expect(r.usageNote, s).toBeUndefined();
    expect(r.correction, s).toBeNull();
  }
  for (const s of [
    "I appreciate your message.",
    "We would appreciate it if you could call.",
    "The book is on the table.",
    "I like the table in my room.",
  ]) {
    const r = check("en", s);
    expect(r.usageNote, s).toBeUndefined();
    expect(r.correction, s).toBeNull();
  }
});

test("W29 distinguish German initials, case, ellipses and formal wording", () => {
  for (const draft of [
    "Ich will meine Übung weiter machen oder beenden.",
    "Sie möchte ihre Arbeit weiter machen oder erledigen.",
  ]) {
    expect(check("de", draft).usageNote?.example).toContain("weitermachen");
  }
  for (const s of [
    "Deswegen werde ich den Zahnarzt anrufen.",
    "Wir lernen in dem Haus, das dort steht.",
    "Sie ist auf dem Tisch gestanden.",
    "Ein altes Heft liege ich in die Tasche ab.",
    "Wir haben die Ärztin angerufen.",
    "Erst ab 13 Uhr ist die Praxis besetzt.",
    "Ich wäre dankbar, wenn Sie mir den Datei schicken.",
    "I would be grateful if you send me the files.",
    "Sie ruft an, aber den Termin vereinbart jemand anderes.",
    "Seitdem habe ich bisher kein Ergebnis erhalten.",
    "Sage ich Ich schneide nicht das Brot?",
  ]) {
    expect(check("de", s).usageNote, s).toBeUndefined();
  }
  for (const supportLanguage of ["fa", "en", "de"] as const) {
    const r = buildCorrectionFeedback({
      language: "de",
      response: "Ein frisches Brötchen.",
      verdict: "not_assessed",
      openWriting: true,
      supportLanguage,
    });
    expect(r.usageNote?.message).toBeTruthy();
    expect(renderCorrectionFeedback(r)).toContain(
      'lang="' + supportLanguage + '"',
    );
  }
});

test("W29 protect contextual details, don't copy a malformed premise into an example", () => {
  for (const [draft, word] of [
    ["Die Klinge ein altes Messer", "die Klinge eines alten Messers"],
    [
      "Deswegen kaufe ich nicht das Brot.",
      "Deswegen kaufe ich das Brot nicht.",
    ],
    [
      "Ich habe kein Geld, deswegen kaufe ich nicht das Buch.",
      "Deswegen kaufe ich das Buch nicht.",
    ],
    ["Die Farbe ein neues Auto", "die Farbe eines neuen Autos"],
    [
      "Ich möchte meine Arbeit weiter machen oder erledigen.",
      "mit der Arbeit weitermachen",
    ],
  ] as const) {
    const r = check("de", draft);
    expect(r.usageNote?.example, draft).toContain(word);
    expect(r.verdict).toBe("not_assessed");
  }
  for (const s of [
    "Wie sagt man er kann nicht das Brot kaufen?",
    "Ich möchte wissen, warum ich nicht das Buch kaufen kann.",
    "Ich weiß, dass ich nicht das Brot esse.",
    "Heute ist es 14 Uhr.",
    "Das ist nicht das Brot.",
    "Die Farbe eines neuen Autos ist wichtig.",
  ])
    expect(check("de", s).usageNote, s).toBeUndefined();
  const report = check("de", "Ein frisches Brötchen.");
  expect(
    renderCorrectionFeedback({ ...report, feedback: "Ein Satz fehlt." }),
  ).toContain("Ein Satz fehlt.");
  const test = renderCorrectionFeedback({
    ...report,
    usageNote: {
      kind: "example",
      message: "<b>Hinweis</b>",
      example: "<img src=x>",
    },
  });
  expect(test).not.toContain("<img");
  expect(test).toContain("&lt;img");
  expect(test).not.toContain("<b>Hinweis");
});

test("W29 recover the dropped i in -ig plus an independent internal swap without changing the ending", () => {
  for (const [draft, expected] of [
    [
      "In der Hoffung auf eine Antwort warf sie mir einen wissbeigergen Blick zu.",
      "In der Hoffnung auf eine Antwort warf sie mir einen wissbegierigen Blick zu.",
    ],
    [
      "Ein wissbegierges Kind fragt nach.",
      "Ein wissbegieriges Kind fragt nach.",
    ],
    [
      "Die wissbeigergen Kinder lernen gern.",
      "Die wissbegierigen Kinder lernen gern.",
    ],
    [
      "Mit neugiergem Blick schaut sie zu.",
      "Mit neugierigem Blick schaut sie zu.",
    ],
    ["Er ist wissbegierg.", "Er ist wissbegierig."],
  ] as const) {
    const r = check("de", draft);
    expect(r.correction, draft).toBe(expected);
    expect(r.response).toBe(draft);
    expect(r.verdict).toBe("not_assessed");
    expect(check("de", expected).correction).toBeNull();
  }
});
test("W29 collect contextual and model spelling edits in source order across punctuation and repeated words", () => {
  for (const [language, draft, expected, n] of [
    [
      "en",
      "Every moring my techer eats breakfest at the libary.",
      "Every morning my teacher eats breakfast at the library.",
      4,
    ],
    [
      "de",
      "Jeden Mogen esse ich mein Frühstük, gehe in die Schuhle und besuche die Bibilothek.",
      "Jeden Morgen esse ich mein Frühstück, gehe in die Schule und besuche die Bibliothek.",
      4,
    ],
    [
      "en",
      "The studnet and the teahcer read at the shcool each moring, then visit the libary.",
      "The student and the teacher read at the school each morning, then visit the library.",
      5,
    ],
    [
      "en",
      "My freind, my freind and my freind went to the libary after shcool.",
      "My friend, my friend and my friend went to the library after school.",
      5,
    ],
    [
      "de",
      "Mein Brduer hat seine Hausaufgben in der Bibilothek am Mitwoch gemahct.",
      "Mein Bruder hat seine Hausaufgaben in der Bibliothek am Mittwoch gemacht.",
      5,
    ],
  ] as const) {
    const r = check(language, draft);
    expect(r.correction, draft).toBe(expected);
    expect(r.points.length).toBe(n);
    expect(r.response).toBe(draft);
    expect(r.verdict).toBe("not_assessed");
    let cursor = 0;
    for (const p of r.points) {
      const i = draft.indexOf(p.original, cursor);
      expect(i).toBeGreaterThanOrEqual(cursor);
      cursor = i + p.original.length;
    }
    expect(check(language, expected).correction).toBeNull();
  }
});
test("W29 ambiguous words keep unrelated spelling hints and show all distinct choices beside a partial correction", () => {
  for (const [language, draft, words, fixes, partial] of [
    [
      "en",
      "My freind saw a kitcen and a priate near the libary after shcool.",
      ["kitchen", "kitten", "pirate", "private"],
      ["friend", "library", "school"],
      "My friend saw a kitcen and a priate near the library after school.",
    ],
    [
      "de",
      "Jeden Mogen stehen eine Fasche und eine Tasce vor der Schuhle und der Bibilothek.",
      ["Flasche", "Tasche", "Tasse"],
      ["Morgen", "Schule", "Bibliothek"],
      "Jeden Morgen stehen eine Fasche und eine Tasce vor der Schule und der Bibliothek.",
    ],
  ] as const) {
    const r = check(language, draft),
      html = renderCorrectionFeedback(r);
    // The open words stay in the text. Nothing calls it a finished sentence.
    expect(r.correction, draft).toBe(partial);
    expect(html).toMatch(/Only the certain parts|فقط بخش‌های مطمئن/u);
    expect(r.verdict).toBe("not_assessed");
    expect(r.points.map((p) => p.corrected)).toEqual([...fixes]);
    for (const w of words)
      expect(html, draft).toContain('dir="ltr">' + w + "<");
    // What is certain is shown. The open words are still the learner's own.
    expect(html).toContain("correction-sentence");
  }
});
test("W29 multiple slips do not override closed, marked, protected or mixed examples", () => {
  const base = {
    language: "en",
    response: "Every moring the techer goes to the libary.",
    openWriting: true,
    verdict: "not_assessed",
  } as const;
  for (const options of [
    { openWriting: false },
    { verdict: "pass" },
    { source: "human" },
    { source: "ai" },
    { points: [] },
    { comparison: [] },
  ] as const) {
    const r = buildCorrectionFeedback({ ...base, ...options });
    expect(r.correction).toBeNull();
    expect(r.points).toHaveLength(0);
  }
  for (const [l, s] of [
    ["de", "Die wissbegierigen Kinder lernen sorgfältig."],
    ["de", "Dr. Mogen ist neugierig."],
    ["de", "Frau Wissbegierg kommt später."],
    ["de", "Ich zitiere „Jeden Mogen mein Frühstük“."],
    ["en", "Every moring at www.example.com"],
    ["en", "Wrong: every moring. Correct: every morning."],
    ["en", "I wrote the files to libary_4."],
    ["en", "My teacher saw a kitten, a kitchen and a pirate."],
    ["en", "Every moring من"],
    ["en", "Please contact teacher@libary.co.uk."],
  ] as const)
    expect(check(l, s).correction, s).toBeNull();
});

test("W29 recheck disputed spellings once using repaired neighbours, preserving separate senses and offsets", () => {
  for (const [language, draft, expected] of [
    ["de", "Wir speilen heute im Graten.", "Wir spielen heute im Garten."],
    [
      "de",
      "Die Kinder speilen im Graten, und die Drachen speilen Feure.",
      "Die Kinder spielen im Garten, und die Drachen speien Feuer.",
    ],
    [
      "en",
      "My freind says the kitcen tble is clean.",
      "My friend says the kitchen table is clean.",
    ],
    [
      "en",
      "We feedd the kitcen and read a boook.",
      "We feed the kitten and read a book.",
    ],
    ["de", "Die Küce fressen heute Gras.", "Die Kühe fressen heute Gras."],
    ["de", "Die Küce stehen auf der Weide.", "Die Kühe stehen auf der Weide."],
    ["de", "Wir warten auf einen Zgu.", "Wir warten auf einen Zug."],
    ["de", "In der Küce steht ein Tishc.", "In der Küche steht ein Tisch."],
    ["en", "The insturctions are explcit.", "The instructions are explicit."],
  ] as const) {
    const r = check(language, draft);
    expect(r.correction, draft).toBe(expected);
    expect(check(language, expected).correction).toBeNull();
    expect(r.verdict).toBe("not_assessed");
  }
  const amb = check(
    "de",
    "Wir speilen im Prak, sehen eine Fasche und eine Tasce.",
  );
  // Certain parts are corrected, open words stay as the learner wrote them.
  expect(amb.correction).toBe(
    "Wir spielen im Park, sehen eine Fasche und eine Tasce.",
  );
  expect(amb.spellingChoice?.original).toBe("Fasche");
  expect(amb.points.map((e) => e.corrected)).toEqual(["spielen", "Park"]);
  for (const s of ["Die Küce.", "Ich sehe die Küce."]) {
    const r = check("de", s);
    expect(r.correction).toBeNull();
    expect(r.spellingChoice?.options.map((o) => o.word)).toEqual([
      "Küche",
      "Kühe",
    ]);
  }
  for (const s of [
    "Wir wohnen in einem kleinen Kaff.",
    "Eine Kuh steht auf der Weide.",
    "Sie ist gekommen, weil er sie gerufen hat.",
    "Wir brauchen einen Zug.",
    "Frau Kaffe kommt am Montag.",
  ])
    expect(check("de", s).correction, s).toBeNull();
});

test("W29 distinguish housing, participles and nominal inflections even if neighbours are misspelled", () => {
  for (const [language, draft, expected] of [
    [
      "en",
      "My parnets live in a samll huose.",
      "My parents live in a small house.",
    ],
    [
      "en",
      "They fixed the garden huose yesterday.",
      "They fixed the garden hose yesterday.",
    ],
    [
      "en",
      "The partners are commited to substancial changes.",
      "The partners are committed to substantial changes.",
    ],
    [
      "en",
      "We omited a paragraph after submiting the proposal.",
      "We omitted a paragraph after submitting the proposal.",
    ],
    [
      "de",
      "Trotz unserer Bedenekn stimmten die Beteilgten zu.",
      "Trotz unserer Bedenken stimmten die Beteiligten zu.",
    ],
  ] as const) {
    const r = check(language, draft);
    expect(r.correction, draft).toBe(expected);
    expect(check(language, expected).correction).toBeNull();
  }
  for (const s of [
    "The benefits were limited.",
    "She edits the paper.",
    "They are visiting a friend.",
    "We live in a small house.",
    "The horse stood beside a garden hose.",
    "She is committed to reading every day.",
  ]) {
    const r = check("en", s);
    expect(r.correction, s).toBeNull();
    expect(r.spellingChoice, s).toBeUndefined();
  }
  expect(check("en", "huose").correction).toBeNull();
  expect(
    check("en", "huose").spellingChoice?.options.map((x) => x.word),
  ).toEqual(["house", "hose"]);
});

test("W29 protect intentionally incorrect teaching contrasts even with a typo in the label", () => {
  for (const [lang, s] of [
    ["de", "Nihct: Ich watre für den Bus. Sondren: auf den Bus."],
    ["de", "Nicht: Wir schrieben gerstern. Sondren: Wir schrieben gestern."],
    ["en", "Worng: he go to the shcool. Correct: he goes to school."],
    ["en", "Wrong: my freind. Corerct: my friend."],
    ["en", "My freind at www.books.org"],
    ["de", "Frau Mülelr hat einen Termin."],
    ["de", "Wir hören die Musik nicht."],
    ["de", "Meine Nichte kennt keine dieser Personen."],
    ["en", "Three are left."],
    ["en", "Three are available now."],
    ["en", "The flies are everywhere."],
  ] as const) {
    const r = check(lang, s);
    expect(r.correction, s).toBeNull();
    expect(r.verdict).toBe("not_assessed");
  }
});
test("W29 allow genuine punctuation, units, initial words and exact spelling permutations", () => {
  for (const [lang, s, t] of [
    ["en", "Waetr biols at 100°C.", "Water boils at 100°C."],
    [
      "de",
      "Die Methdoe – das zegien die Dtaen – ist robsut.",
      "Die Methode – das zeigen die Daten – ist robust.",
    ],
    [
      "de",
      "Thsee → Begrünudng → Einawnd → Abwgäung",
      "These → Begründung → Einwand → Abwägung",
    ],
    ["de", "Ich kmome huete nihct.", "Ich komme heute nicht."],
    [
      "de",
      "Nciht alle Kidner speilen im Graten.",
      "Nicht alle Kinder spielen im Garten.",
    ],
    ["en", "Somenoe left a msesage.", "Someone left a message."],
    ["en", "She lievd in Spian.", "She lived in Spain."],
    ["en", "Rraely do we see such resluts.", "Rarely do we see such results."],
    ["de", "Wir haben kenie Ziet.", "Wir haben keine Zeit."],
    ["de", "Es gibt keienn Banhhof.", "Es gibt keinen Bahnhof."],
    [
      "de",
      "Die Teilnehmneden sßaen im Lbaor.",
      "Die Teilnehmenden saßen im Labor.",
    ],
    ["en", "I am reday for the braek.", "I am ready for the break."],
  ] as const) {
    const r = check(lang, s);
    expect(r.correction, s).toBe(t);
    expect(check(lang, t).correction).toBeNull();
    expect(r.verdict).toBe("not_assessed");
  }
});

test("W29 respect contracted German adjectives, similar names and genuine verbs", () => {
  for (const draft of [
    "Ein sichrer Weg ist mir lieber.",
    "Das ist ein sichrer Hafen.",
    "Das ist ein teurer Mantel.",
    "Der Regent hielt eine Rede.",
    "Sie weiß, dass er heute abreitet.",
    "Frau Becker geht heute früher.",
    "Der Mann verzog keine Miene.",
  ]) {
    const result = check("de", draft);
    expect(result.correction, draft).toBeNull();
  }
  expect(check("de", "Owbohl es regent.").correction).toBe("Obwohl es regnet.");
  expect(
    check("de", "Je länger wir üben, umso sciherer werden wir.").correction,
  ).toBe("Je länger wir üben, umso sicherer werden wir.");
});

describe("W29 recheck word order and spelling across a repaired phrase without grading", () => {
  for (const [lang, draft, target] of [
    [
      "en",
      "Three aren’t any eggs in the firdge.",
      "There aren’t any eggs in the fridge.",
    ],
    [
      "en",
      "They’ve been to Lodnon there tmies.",
      "They’ve been to London three times.",
    ],
    [
      "en",
      "If the pacrel arrvies toady, I will send you a msesage.",
      "If the parcel arrives today, I will send you a message.",
    ],
    [
      "en",
      "Yestreday I was able to fix the copmuter atfer there hours.",
      "Yesterday I was able to fix the computer after three hours.",
    ],
    ["en", "This metohd may redcue errros.", "This method may reduce errors."],
    [
      "en",
      "So surprisnig was the reslut that nboody beleived it.",
      "So surprising was the result that nobody believed it.",
    ],
    [
      "en",
      "Stragne as it may seem, the plan wokred.",
      "Strange as it may seem, the plan worked.",
    ],
    [
      "de",
      "Menie Kolleign abreitet sehr schnlel. Wie macht sie das?",
      "Meine Kollegin arbeitet sehr schnell. Wie macht sie das?",
    ],
    [
      "de",
      "Lieder habe ich Irhen Vorshclag nciht gesehen.",
      "Leider habe ich Ihren Vorschlag nicht gesehen.",
    ],
    [
      "de",
      "Komm btite hreein. Kmomt btite herein. Kommen Sie bitte herein.",
      "Komm bitte herein. Kommt bitte herein. Kommen Sie bitte herein.",
    ],
    [
      "de",
      "Schrieb die Bdeeutungen in Notoin und mach wetier.",
      "Schreib die Bedeutungen in Notion und mach weiter.",
    ],
    [
      "de",
      "Ich lese zeurst den Text und schriebe daanch eine Zusammenfasusng.",
      "Ich lese zuerst den Text und schreibe danach eine Zusammenfassung.",
    ],
    [
      "de",
      "Es rgenet. Daurm nheme ich den Bus.",
      "Es regnet. Darum nehme ich den Bus.",
    ],
    [
      "de",
      "Ich habe mit Hrern Becekr Kontkat aufgenomemn.",
      "Ich habe mit Herrn Becker Kontakt aufgenommen.",
    ],
    [
      "de",
      "Ich verusche, fürher aufuzstehen.",
      "Ich versuche, früher aufzustehen.",
    ],
    [
      "de",
      "Nihct: daarn bei enier Perosn. Sondern: an ihn oder an sie.",
      "Nicht: daran bei einer Person. Sondern: an ihn oder an sie.",
    ],
    [
      "de",
      "Nihct: Du braucsht nciht kmomen in formeller Standardsprache. Besser: nicht zu kommen.",
      "Nicht: Du brauchst nicht kommen in formeller Standardsprache. Besser: nicht zu kommen.",
    ],
    [
      "de",
      "Ich schikce Inhen Foots von dem gemedleten Schaden.",
      "Ich schicke Ihnen Fotos von dem gemeldeten Schaden.",
    ],
    [
      "de",
      "Es hat sich gezegit, dass regemläßiger Arbuf entschediend ist.",
      "Es hat sich gezeigt, dass regelmäßiger Abruf entscheidend ist.",
    ],
    [
      "de",
      "Flals der Terimn ausflält, inofrmieren wir Sie sofort.",
      "Falls der Termin ausfällt, informieren wir Sie sofort.",
    ],
    [
      "de",
      "Eine Qulelenklammer ohne grammaticshe Einebttung mahct den Bezug oft unklar.",
      "Eine Quellenklammer ohne grammatische Einbettung macht den Bezug oft unklar.",
    ],
    [
      "de",
      "Die Maßanhme knönte Foglen haebn, die unbeabsichtigt sind.",
      "Die Maßnahme könnte Folgen haben, die unbeabsichtigt sind.",
    ],
    [
      "en",
      "Three aren't any seats in the romo.",
      "There aren't any seats in the room.",
    ],
    [
      "en",
      "After there mintues the train stopped.",
      "After three minutes the train stopped.",
    ],
    ["en", "The letter arrivde toady.", "The letter arrived today."],
    [
      "de",
      "Falls der Bus ausfällt, knönte das Foglen haebn.",
      "Falls der Bus ausfällt, könnte das Folgen haben.",
    ],
    [
      "de",
      "Mein Bruder abreitet sehr schnell.",
      "Mein Bruder arbeitet sehr schnell.",
    ],
    [
      "de",
      "Flals du Ziet hast, ruf mich an.",
      "Falls du Zeit hast, ruf mich an.",
    ],
  ] as const) {
    test(lang + " " + draft, () => {
      const report = check(lang, draft);
      expect(report.correction, draft).toBe(target);
      expect(report.response).toBe(draft);
      expect(report.verdict).toBe("not_assessed");
      expect(check(lang, target).correction, target).toBeNull();
      let offset = 0;
      for (const point of report.points) {
        const index = draft.indexOf(point.original, offset);
        expect(index, draft).toBeGreaterThanOrEqual(offset);
        offset = index + point.original.length;
      }
    });
  }
});

test("W29 genuine readings, explicit names and deliberate contrasts stay intact", () => {
  for (const [lang, text] of [
    ["en", "Three aren't ready yet."],
    ["en", "Three are not available."],
    ["en", "We got there three hours early."],
    ["en", "They went there hours ago."],
    ["en", "I have been there many times."],
    ["en", "That toady follows the king."],
    ["en", "They promised to toady to the boss."],
    ["de", "Lieder habe ich früher oft gehört."],
    ["de", "Lieder habe ich nicht gesungen."],
    ["de", "Schrieb die Lehrerin das Wort an die Tafel?"],
    ["de", "Ich wünschte, ich schriebe besser."],
    ["de", "Wenn ich klüger wäre, schriebe ich das anders."],
    ["de", "Die Reiterin weiß, dass er gleich abreitet."],
    ["de", "Wir kennen Herrn Becekr."],
    ["de", "Mit Herrn Becekr habe ich Kontakt aufgenommen."],
    ["de", "Nicht: Ich warte für den Bus. Sondern: auf den Bus."],
    ["de", "Nicht: Du brauchst nicht kommen. Besser: nicht zu kommen."],
    ["de", "Nihct: Ich watre für den Bus. Sondren: auf den Bus."],
    ["de", "Nihct: das Wort. Sondern: die Worte."],
    ["de", "Nihct: Er shcreibt enien Brife. Sondern: Er schreibt einen Brief."],
    ["de", "Herr Flals kommt heute."],
    ["de", "Frau Arbuf ruft gleich an."],
    ["de", "Er heißt Flals und ich heiße Eva."],
    ["en", "Dr Stragne as well as Mr Smith arrived."],
  ] as const) {
    expect(check(lang, text).correction, text).toBeNull();
  }
});
test("W29 show uncertainty for a possible transposed family name, respect an explicit spelling", () => {
  const response = "Ich habe mit Hrern Becekr Kontkat aufgenomemn.";
  for (const supportLanguage of ["fa", "en", "de"] as const) {
    const report = buildCorrectionFeedback({
      language: "de",
      supportLanguage,
      response,
      verdict: "not_assessed",
      openWriting: true,
    });
    const note = report.points.find((p) => p.original === "Becekr");
    expect(note?.kind).toBe("comparison");
    expect(renderCorrectionFeedback(report)).toContain("data-name-check");
    expect(renderCorrectionFeedback(report)).toContain(
      { fa: "نام خانوادگی", en: "surname", de: "Nachnamen" }[supportLanguage],
    );
  }
  const explicit = buildCorrectionFeedback({
    language: "de",
    response,
    verdict: "not_assessed",
    openWriting: true,
    intendedMeaningFa: "نام او Becekr است.",
  });
  expect(explicit.correction).toContain("Becekr");
  expect(explicit.correction).not.toContain("Becker");
});

test("W29 distinguish existential clauses from a count, a comparison or a duration", () => {
  for (const s of [
    "Three aren't any better.",
    "Three aren't any good.",
    "Three are not any worse.",
    "Three are two years old.",
    "Three are three times as big.",
    "Three are our best players.",
    "We have been there three times.",
    "They were there hours before us.",
  ]) {
    expect(check("en", s).correction, s).toBeNull();
  }
  for (const [s, t] of [
    ["Three are two praks.", "There are two parks."],
    [
      "Three are not many charis in the room.",
      "There are not many chairs in the room.",
    ],
    [
      "Three are trhee boexs on the talbe.",
      "There are three boxes on the table.",
    ],
  ] as const)
    expect(check("en", s).correction, s).toBe(t);
});

test("W29 contextual German words respect music, names, verb forms and stated readings", () => {
  for (const s of [
    "Lieder habe ich dazu noch nicht gefunden.",
    "Lieder habe ich auf dieser Seite nicht gesehen.",
    "Schrieb die Frau und machte eine Pause?",
    "Ich lese den Text und schriebe lieber einen Brief.",
    "Sie sagte, dass der Mann abreitet.",
    "Flogen die Vögel nach Süden?",
    "Seine Miene blieb unverändert.",
    "Mit Herrn Mülelr telefoniere ich oft.",
    "Ich habe mit Herrn Becekr Kontakt aufgenommen.",
  ])
    expect(check("de", s).correction, s).toBeNull();
  for (const [s, t] of [
    [
      "Die Maßanhme hat unbeasbichtigte Flogen.",
      "Die Maßnahme hat unbeabsichtigte Folgen.",
    ],
    [
      "Birnge btite miene bisheirgen Materialien mit.",
      "Bringe bitte meine bisherigen Materialien mit.",
    ],
  ] as const)
    expect(check("de", s).correction, s).toBe(t);
});

test("W29 protect the meaning of a field of study, an appointment and a replacement infinitive", () => {
  for (const [lang, draft, target] of [
    [
      "en",
      "I am gonig to stdy Geramn next year.",
      "I am going to study German next year.",
    ],
    [
      "en",
      "We want to stdy French next year.",
      "We want to study French next year.",
    ],
    [
      "de",
      "Wir müssen zeurst eine neue Wohnung finnden. Erst daanch können wir über eien Umzugstermin sprechen.",
      "Wir müssen zuerst eine neue Wohnung finden. Erst danach können wir über einen Umzugstermin sprechen.",
    ],
    ["de", "Wir sprechen über eien Termin.", "Wir sprechen über einen Termin."],
    ["de", "Sattt zu lenren, sah sie fern.", "Statt zu lernen, sah sie fern."],
    [
      "de",
      "Sattt zu warten, ging er nach Hause.",
      "Statt zu warten, ging er nach Hause.",
    ],
  ] as const) {
    const report = check(lang, draft);
    expect(report.correction, draft).toBe(target);
    expect(check(lang, target).correction).toBeNull();
    expect(report.response).toBe(draft);
    expect(report.verdict).toBe("not_assessed");
  }
  for (const [lang, draft] of [
    ["de", "Ich freue mich über eine Einladung."],
    ["de", "Sie sind satt und zufrieden."],
    ["de", "Er behauptet, satt zu sein."],
    ["de", "Statt zu spielen, lernt er."],
    ["en", "I am going to stay in Germany next year."],
    ["en", "They study German history."],
    ["en", "The child wants to stay German."],
  ] as const)
    expect(check(lang, draft).correction, draft).toBeNull();
});
test("W29 use local evidence for omitted, repeated or swapped letters across a clause", () => {
  for (const [lang, draft, target] of [
    [
      "en",
      "Trhee women are wating at the door.",
      "Three women are waiting at the door.",
    ],
    ["en", "These flders are rady.", "These folders are ready."],
    ["en", "We study evry day.", "We study every day."],
    ["en", "He is worried abut the exam.", "He is worried about the exam."],
    [
      "en",
      "They have been waiting sice Monday.",
      "They have been waiting since Monday.",
    ],
    [
      "en",
      "I would appreciate it if you cold reply soon.",
      "I would appreciate it if you could reply soon.",
    ],
    ["en", "The sample was smll.", "The sample was small."],
    ["en", "The new system woked well.", "The new system worked well."],
    ["de", "Ich denke an minen Bruder.", "Ich denke an meinen Bruder."],
    [
      "de",
      "Bveor ich losafhre, rufe ich dich an.",
      "Bevor ich losfahre, rufe ich dich an.",
    ],
    ["de", "Steze dich btte hierhin.", "Setze dich bitte hierhin."],
    [
      "de",
      "Der Umbau könnte zu Verzögerungen fürhen.",
      "Der Umbau könnte zu Verzögerungen führen.",
    ],
    ["de", "Sie hat lägner abeiten msüsen.", "Sie hat länger arbeiten müssen."],
    [
      "de",
      "Die Studie bestätigt den Effket.",
      "Die Studie bestätigt den Effekt.",
    ],
    ["de", "Das ist miene Tasche.", "Das ist meine Tasche."],
  ] as const) {
    const r = check(lang, draft);
    expect(r.correction, draft).toBe(target);
    expect(check(lang, target).correction).toBeNull();
  }
  for (const [lang, draft] of [
    ["en", "The gardens abut the park."],
    ["en", "I have a cold."],
    ["en", "The cold reply came a week later."],
    ["en", "She wound the hose around the reel."],
    ["en", "He has not relied on me."],
    ["de", "Wir besprechen die Dauer."],
    ["de", "Ich kenne Herrn Flals."],
    ["de", "Der Plan könnte scheitern."],
    ["de", "Die Lage ist unklar."],
    ["de", "Ich nehme diese Order an."],
  ] as const)
    expect(check(lang, draft).correction, draft).toBeNull();
});

test("W29 allow plural possessives, not quoted material or unconfirmed modal meanings", () => {
  for (const [lang, draft, target] of [
    [
      "en",
      "The students’ prjoects are rady.",
      "The students’ projects are ready.",
    ],
    [
      "en",
      "The teachers' meetnig is tomororw.",
      "The teachers' meeting is tomorrow.",
    ],
    [
      "en",
      "My chrager is black. The wite one is yours.",
      "My charger is black. The white one is yours.",
    ],
    [
      "en",
      "My sister is the best student in the cass.",
      "My sister is the best student in the class.",
    ],
    ["en", "There is a samll mtal desk.", "There is a small metal desk."],
    ["de", "Vilee Teilnehmende brachen ab.", "Viele Teilnehmende brachen ab."],
    [
      "de",
      "Die Wörter haben denselben Realitätsgard.",
      "Die Wörter haben denselben Realitätsgrad.",
    ],
    [
      "de",
      "Laut der Sutdie msse die Methode wetier geeprüft werden.",
      "Laut der Studie müsse die Methode weiter geprüft werden.",
    ],
    ["de", "Das wirkt andres als gestern.", "Das wirkt anders als gestern."],
    [
      "de",
      "Ich habe gsetern Hrrn Bekcer kontakktiert.",
      "Ich habe gestern Herrn Becker kontaktiert.",
    ],
  ] as const) {
    const r = check(lang, draft);
    expect(r.correction, draft).toBe(target);
    expect(check(lang, target).correction, target).toBeNull();
    if (target.includes("Herrn Becker"))
      expect(renderCorrectionFeedback(r)).toContain("data-name-check");
  }
  for (const s of [
    "The word 'studnets' is wrong.",
    "He wrote ‘the students’ prjoects’.",
    "She wrote: 'The students' prjoects are rady.'",
    "The students’ projects are ready.",
    "'trainers' and 'shoes'",
  ])
    expect(check("en", s).correction, s).toBeNull();
  const r = check("de", "Das Proejkt knnte scehitern.");
  expect(r.correction).toBeNull();
  expect(r.spellingChoice?.options.map((x) => x.word)).toEqual([
    "konnte",
    "könnte",
  ]);
  expect(r.points.map((x) => x.corrected)).toEqual(["Projekt", "scheitern"]);
});

test("W29 protect real insects, directions and descriptions of groups", () => {
  for (const draft of [
    "We caught this moth.",
    "They studied each moth under a microscope.",
    "They catalogued every moth.",
    "We went in there hours ago.",
    "All three are ready.",
    "A toady can be hard to spot.",
    "The three aren't any better than the others.",
    "I waited for the next moth.",
  ]) {
    expect(check("en", draft).correction, draft).toBeNull();
  }
  expect(
    check("en", "We are going to get the car painted next moth.").correction,
  ).toBe("We are going to get the car painted next month.");
});

test("W29 distinguish frequency from intensity and keep adjacent time units and repeated vowels", () => {
  for (const [lang, draft, target] of [
    ["en", "I pracitce English evry day.", "I practice English every day."],
    ["en", "We study French evry morning.", "We study French every morning."],
    ["en", "Evry week I work late.", "Every week I work late."],
    ["en", "They are evry happy.", "They are very happy."],
    ["en", "On that evry day we met.", "On that very day we met."],
    ["en", "Nobdoy is waaiting outsdie.", "Nobody is waiting outside."],
    [
      "en",
      "The guests have been waiting for two horus.",
      "The guests have been waiting for two hours.",
    ],
    ["en", "They lived here for ten yars.", "They lived here for ten years."],
    ["en", "How much waetr do you drnk?", "How much water do you drink?"],
    ["de", "Du fähsrt nach Huse.", "Du fährst nach Hause."],
    ["de", "Die Methode ist sehr gnau.", "Die Methode ist sehr genau."],
    [
      "de",
      "Dieese Einschränkung betirfft alle Ergebnisse.",
      "Diese Einschränkung betrifft alle Ergebnisse.",
    ],
  ] as const) {
    const r = check(lang, draft);
    expect(r.correction, draft).toBe(target);
    expect(check(lang, target).correction, target).toBeNull();
  }
  for (const s of [
    "The very day we met was sunny.",
    "We tried every day.",
    "They were very kind.",
    "The god Horus appears in the story.",
    "She saw two flies on her laptop.",
    "Nveer say that.",
  ]) {
    expect(check("en", s).correction, s).toBeNull();
  }
});

describe("W29 each previous multi-error miss has a complete reading, without grading or rewriting the draft", () => {
  for (const [language, draft, target] of [
    [
      "en",
      "How can I open the flies on my latpop?",
      "How can I open the files on my laptop?",
    ],
    ["en", "He lvies in Ledes.", "He lives in Leeds."],
    [
      "en",
      "Three is a yelllow cup on the talbe.",
      "There is a yellow cup on the table.",
    ],
    ["en", "I thnik it’ll rain latter.", "I think it’ll rain later."],
    [
      "en",
      "We usually chagne bses near the hopsital.",
      "We usually change buses near the hospital.",
    ],
    [
      "en",
      "Can you birng a twel to the siwmming pool?",
      "Can you bring a towel to the swimming pool?",
    ],
    [
      "en",
      "She has wroked in Prais snice 2020.",
      "She has worked in Paris since 2020.",
    ],
    [
      "en",
      "Although she was tried, she finished the rpeort.",
      "Although she was tired, she finished the report.",
    ],
    ["en", "He stlil has not relied.", "He still has not replied."],
    [
      "en",
      "I have nveer forgtoten the adivce my ucnle gave me.",
      "I have never forgotten the advice my uncle gave me.",
    ],
    [
      "en",
      "Biult in 1900, the hose nedes repars.",
      "Built in 1900, the house needs repairs.",
    ],
    [
      "en",
      "We are giong to get the hose painetd next moth.",
      "We are going to get the house painted next month.",
    ],
    [
      "en",
      "If I had leanred to dive, I wolud have a car now.",
      "If I had learned to drive, I would have a car now.",
    ],
    [
      "en",
      "Nveer have I seen such a reslt.",
      "Never have I seen such a result.",
    ],
    [
      "en",
      "I would rahter disscuss this mtater when evryone is present.",
      "I would rather discuss this matter when everyone is present.",
    ],
    ["en", "paralell frms.", "parallel forms."],
    [
      "en",
      "The etxent to which the findings can be genrealised deepnds on how the participants were selected.",
      "The extent to which the findings can be generalised depends on how the participants were selected.",
    ],
    [
      "en",
      "Were the findings to be interpreted in isolation, the apaprent contradiction wuld perisst.",
      "Were the findings to be interpreted in isolation, the apparent contradiction would persist.",
    ],
    [
      "en",
      "Howeevr persuasive the explanation may seem, it fails to account for the abrupt reveral.",
      "However persuasive the explanation may seem, it fails to account for the abrupt reversal.",
    ],
    [
      "en",
      "No sooner had the amendmnet been adopted than its uninttended consequecnes bcame apparent.",
      "No sooner had the amendment been adopted than its unintended consequences became apparent.",
    ],
    [
      "de",
      "Wir tirnken mogens zsuammen Kafee.",
      "Wir trinken morgens zusammen Kaffee.",
    ],
    [
      "de",
      "Menie Schwester wont in eienm keinen Haus.",
      "Meine Schwester wohnt in einem kleinen Haus.",
    ],
    ["de", "Ich nheme diese Order.", "Ich nehme diese Ordner."],
    [
      "de",
      "Gestern habe ich miene Farhkarte velroren.",
      "Gestern habe ich meine Fahrkarte verloren.",
    ],
    [
      "de",
      "Kannst du mir mogren beim Einkauen heflen?",
      "Kannst du mir morgen beim Einkaufen helfen?",
    ],
    [
      "de",
      "Nach dem Fürhstück rumen wir die Kcühe auf.",
      "Nach dem Frühstück räumen wir die Küche auf.",
    ],
    [
      "de",
      "Hinsihctlich der Ergebnisse blieben mherere Fragen offen.",
      "Hinsichtlich der Ergebnisse bleiben mehrere Fragen offen.",
    ],
    [
      "de",
      "Viele Beschfätigte wüsnchen sich flexilbere Arbetiszeiten.",
      "Viele Beschäftigte wünschen sich flexiblere Arbeitszeiten.",
    ],
    [
      "de",
      "Htäte ich früher von der Ändeerung erfahren, wäre ich zu Huase gebieben.",
      "Hätte ich früher von der Änderung erfahren, wäre ich zu Hause geblieben.",
    ],
    [
      "de",
      "Die geplanten Änderungen stßoen insbesondere bei kleneren Betreiben auf Widerstand.",
      "Die geplanten Änderungen stoßen insbesondere bei kleineren Betrieben auf Widerstand.",
    ],
    [
      "de",
      "Die Untersuchnug lässt offfen, inwiweeit die Ergebnisse übertraagbar sind.",
      "Die Untersuchung lässt offen, inwieweit die Ergebnisse übertragbar sind.",
    ],
    ["de", "Das Proejkt knnte scehitern.", "Das Projekt könnte scheitern."],
    [
      "de",
      "Der Leherr lote den Schüler, der gewonnen hatte.",
      "Der Lehrer lobte den Schüler, der gewonnen hatte.",
    ],
    [
      "de",
      "Die Annahme, beide Vefrahren seien gleichwertig, beadrf einer sorfgältigeren Begründung.",
      "Die Annahme, beide Verfahren seien gleichwertig, bedarf einer sorgfältigeren Begründung.",
    ],
    [
      "de",
      "Kaum war der Beshcluss öffentlich geworen, wruden bereits Forderungen nach eiiner Überarbeitung laut.",
      "Kaum war der Beschluss öffentlich geworden, wurden bereits Forderungen nach einer Überarbeitung laut.",
    ],
    [
      "de",
      "Der Versuch, die Verantwortung einduetig zuzuordnen, scheitert an der lückehaften Dokumentation.",
      "Der Versuch, die Verantwortung eindeutig zuzuordnen, scheitert an der lückenhaften Dokumentation.",
    ],
    [
      "de",
      "Selsbt wenn sämtliche Voraussetzungen erfüllt wren, ließe sich der Erfolg kaum vohrersagen.",
      "Selbst wenn sämtliche Voraussetzungen erfüllt wären, ließe sich der Erfolg kaum vorhersagen.",
    ],
    [
      "de",
      "So enileuchtend die Erklärung zunächst erschheinen mag, einer genaueren Prüfung hält sie kaum stnad.",
      "So einleuchtend die Erklärung zunächst erscheinen mag, einer genaueren Prüfung hält sie kaum stand.",
    ],
  ] as const) {
    test(`${language} / ${draft}`, () => {
      const result = check(language, draft);
      expect(result.verdict).toBe("not_assessed");
      expect(result.response).toBe(draft);
      expect(
        result.correction === target ||
          result.spellingChoice?.options.some((o) => o.sentence === target),
        target,
      ).toBe(true);
      const clean = check(language, target);
      expect(clean.correction, target).toBeNull();
      expect(clean.spellingChoice, target).toBeUndefined();
    });
  }
});

test("W29 keep real words, names, negation, time and unrelated contexts", () => {
  for (const [lang, draft] of [
    ["en", "Three is a number."],
    ["en", "There are flies on the laptop."],
    ["en", "He has not relied on me."],
    ["en", "I prefer the latter."],
    ["en", "She was tried for theft."],
    ["en", "Our garden hose needs repairs."],
    ["en", "If I learn to dive, I can swim."],
    ["en", "Nveer say that."],
    ["en", "He lives in Ledes."],
    ["en", "Ms. Prais is here."],
    ["de", "Ich nehme diese Order an."],
    ["de", "Die Fragen blieben offen."],
    ["de", "Ich brauche keinen Mantel."],
    ["de", "Ich habe mit Frau Prais gesprochen."],
    ["de", "Die Kühe grasen auf der Weide."],
    ["de", "Auf sein Betreiben wurde der Plan geändert."],
    ["de", "Sie machte eine finstere Miene."],
  ] as const) {
    const r = check(lang, draft);
    expect(r.correction, draft).toBeNull();
    expect(r.spellingChoice, draft).toBeUndefined();
  }
});

test("W29 show conditional sentences with the same independent repairs, never promote a guess", () => {
  for (const [lang, draft, first, second] of [
    [
      "de",
      "Das Proejkt knnte scehitern.",
      "Das Projekt konnte scheitern.",
      "Das Projekt könnte scheitern.",
    ],
    [
      "de",
      "Die Frgaen blieben offen.",
      "Die Fragen blieben offen.",
      "Die Fragen bleiben offen.",
    ],
    [
      "en",
      "Although he was tried, he finihsed the work.",
      "Although he was tried, he finished the work.",
      "Although he was tired, he finished the work.",
    ],
  ] as const) {
    const r = check(lang, draft);
    expect(r.correction, draft).toBeNull();
    expect(
      r.spellingChoice?.options.map((x) => x.sentence),
      draft,
    ).toEqual([first, second]);
    const html = renderCorrectionFeedback(r);
    expect(html.match(/data-spelling-reading/gu)?.length).toBe(2);
    expect(html).toContain(first);
    expect(html).toContain(second);
  }
  expect(
    check(
      "de",
      "Das Proejkt knnte scheitern und sie knnte helfen.",
    ).spellingChoice?.options.some((o) => o.sentence),
  ).toBeFalsy();
});

test("W29 use unique internal transpositions in less common words only with supporting spelling evidence", () => {
  for (const [lang, draft, target] of [
    [
      "en",
      "We worte about amenmdent procedures.",
      "We wrote about amendment procedures.",
    ],
    [
      "de",
      "Sie schreibbt über Bescähftigte.",
      "Sie schreibt über Beschäftigte.",
    ],
    [
      "de",
      "Nach dem Essen rumen wir die Kcühe auf.",
      "Nach dem Essen räumen wir die Küche auf.",
    ],
    [
      "en",
      "He has not relied on my advcie.",
      "He has not relied on my advice.",
    ],
    [
      "de",
      "Die Frgaen blieben damals offen.",
      "Die Fragen blieben damals offen.",
    ],
  ] as const)
    expect(check(lang, draft).correction, draft).toBe(target);
});

test("W29 keep an explicit time or probability cue, and do not infer tense from an unrelated clause", () => {
  for (const [intendedMeaningFa, expected] of [
    ["شاید پروژه شکست بخورد", "Das Projekt könnte scheitern."],
    ["می‌توانست", "Das Projekt konnte scheitern."],
    ["دیروز گفت شاید پروژه شکست بخورد", null],
    ["", null],
  ] as const) {
    const r = buildCorrectionFeedback({
      language: "de",
      response: "Das Proejkt knnte scehitern.",
      openWriting: true,
      verdict: "not_assessed",
      intendedMeaningFa,
    });
    expect(r.correction, intendedMeaningFa).toBe(expected);
    expect(r.verdict).toBe("not_assessed");
  }
  for (const supportLanguage of ["fa", "de", "en"] as const) {
    const r = buildCorrectionFeedback({
      language: "de",
      supportLanguage,
      response: "Meine Schwester wohnt in eienm keinen Haus.",
      openWriting: true,
      verdict: "not_assessed",
    });
    expect(r.spellingChoice?.options.map((o) => o.sentence)).toEqual([
      "Meine Schwester wohnt in einem kleinen Haus.",
      "Meine Schwester wohnt in keinem Haus.",
    ]);
    expect(r.correction).toBeNull();
  }
});

describe("W29 revise the first validation misses across word families and recover play instead of win or sift", () => {
  for (const [lang, draft, target] of [
    [
      "en",
      "My ucnle woks in a folwer shop.",
      "My uncle works in a flower shop.",
    ],
    [
      "en",
      "My glasess were beehind the ktichen clck.",
      "My glasses were behind the kitchen clock.",
    ],
    [
      "en",
      "Wuold you like to shre a snadwich with me?",
      "Would you like to share a sandwich with me?",
    ],
    [
      "en",
      "The meeting wuold have eded sonoer if everyone had read the reprt.",
      "The meeting would have ended sooner if everyone had read the report.",
    ],
    [
      "en",
      "It was the fisrt time I had spooken in frnot of such a large crwd.",
      "It was the first time I had spoken in front of such a large crowd.",
    ],
    [
      "en",
      "Conrtary to expectations, the revissed timetable led to fewer canecllations.",
      "Contrary to expectations, the revised timetable led to fewer cancellations.",
    ],
    [
      "en",
      "The appaernt precision of the fiigures disugises how little is kown about their reliability.",
      "The apparent precision of the figures disguises how little is known about their reliability.",
    ],
    [
      "de",
      "Die Knider brinegn ihre Schutlaschen mit.",
      "Die Kinder bringen ihre Schultaschen mit.",
    ],
    [
      "de",
      "Im Garetn sielen drei kliene Hunde.",
      "Im Garten spielen drei kleine Hunde.",
    ],
    [
      "de",
      "Heute traegn wir unsere nuen Schuhe.",
      "Heute tragen wir unsere neuen Schuhe.",
    ],
    [
      "de",
      "Jdeen Moren öfnfe ich das Fenstter.",
      "Jeden Morgen öffne ich das Fenster.",
    ],
    [
      "de",
      "Ich suhce ein Gecshenk für miene Kollegin.",
      "Ich suche ein Geschenk für meine Kollegin.",
    ],
    [
      "de",
      "Könnten Sie mir bitte den Weg zur Bühcerei ziegen?",
      "Könnten Sie mir bitte den Weg zur Bücherei zeigen?",
    ],
    [
      "de",
      "Für die Riese brauhcen wir noch zwei kleine Handtcüher.",
      "Für die Reise brauchen wir noch zwei kleine Handtücher.",
    ],
    [
      "de",
      "Wleche Straßenbahn fhrt zum Krankenhaus?",
      "Welche Straßenbahn fährt zum Krankenhaus?",
    ],
    [
      "de",
      "Nachdem wir die Kühce aufgerämut hatten, haebn wir zusammen ferngesehen.",
      "Nachdem wir die Küche aufgeräumt hatten, haben wir zusammen ferngesehen.",
    ],
    [
      "de",
      "Ich bin mir nicht sihcer, ob ich die richtige Adresse augeschrieben habe.",
      "Ich bin mir nicht sicher, ob ich die richtige Adresse aufgeschrieben habe.",
    ],
    [
      "de",
      "Owbohl der Laen geschlossen war, brannte drinnen noch Lciht.",
      "Obwohl der Laden geschlossen war, brannte drinnen noch Licht.",
    ],
    [
      "de",
      "Beovr eine Entscheidung getroffen wird, msüsen die Betroffneen angehört wreden.",
      "Bevor eine Entscheidung getroffen wird, müssen die Betroffenen angehört werden.",
    ],
    [
      "de",
      "Die Kollegen, mit denen ich das Projekt geplant htate, warren beretis informiert.",
      "Die Kollegen, mit denen ich das Projekt geplant hatte, waren bereits informiert.",
    ],
    [
      "de",
      "Ich hätte gern gweusst, weshalb meeine Bestellung noch nciht verschickt wuurde.",
      "Ich hätte gern gewusst, weshalb meine Bestellung noch nicht verschickt wurde.",
    ],
    [
      "de",
      "Die Beewrberin wuurde gebeten, ihre Zegunisse bis Freitag nchzureichen.",
      "Die Bewerberin wurde gebeten, ihre Zeugnisse bis Freitag nachzureichen.",
    ],
    [
      "de",
      "Sttat die Kirtik grundsätzlich zurückzuweiesn, sollten wir ihre Berechtigung prüfen.",
      "Statt die Kritik grundsätzlich zurückzuweisen, sollten wir ihre Berechtigung prüfen.",
    ],
    [
      "de",
      "Der Ausschuss lenhte es ab, sich ohne zusätzlliche Informtaionen festulegen.",
      "Der Ausschuss lehnte es ab, sich ohne zusätzliche Informationen festzulegen.",
    ],
    [
      "de",
      "Inwieweit die vermeintliche Verbesserung ldeiglich auf veränderten Msesbedingungen beruht, ist bislang ungeklärt.",
      "Inwieweit die vermeintliche Verbesserung lediglich auf veränderten Messbedingungen beruht, ist bislang ungeklärt.",
    ],
    [
      "de",
      "Eine derart weitreichende Schlussfolgerung ließe sich allenfalls unter erhbelichen Vorebhalten vertreten.",
      "Eine derart weitreichende Schlussfolgerung ließe sich allenfalls unter erheblichen Vorbehalten vertreten.",
    ],
    [
      "de",
      "Htäte man die langfristigen Flogen berücksichtigt, wäre die Entscheidung womöglcih anders ausgefallen.",
      "Hätte man die langfristigen Folgen berücksichtigt, wäre die Entscheidung womöglich anders ausgefallen.",
    ],
    [
      "de",
      "Dass der Atuor auf eine eindeutige Auuflösung verzichtet, verlieht der Erzählung iren besonderen Reiz.",
      "Dass der Autor auf eine eindeutige Auflösung verzichtet, verleiht der Erzählung ihren besonderen Reiz.",
    ],
  ] as const) {
    test(lang + " " + draft, () => {
      const r = check(lang, draft);
      expect(r.response).toBe(draft);
      expect(r.verdict).toBe("not_assessed");
      expect(r.correction).toBe(target);
      const control = check(lang, target);
      expect(control.correction, target).toBeNull();
      expect(control.spellingChoice, target).toBeUndefined();
    });
  }
});

test("W29 avoid unsupported readings, protect animals, dates, occupations and objects", () => {
  for (const [lang, draft] of [
    ["en", "My uncle sells woks in his shop."],
    ["en", "They cook with two woks."],
    ["de", "Wir fahren um sieben Uhr."],
    ["de", "Die Spieler siegen im Finale."],
    ["de", "Die Köche sieben das Mehl."],
    ["de", "Sie zeigen ihre Arbeit."],
    ["de", "Die Ziegen stehen im Garten."],
    ["de", "Die Kühe grasen im Garten."],
    ["de", "Der Riese ist müde."],
    ["de", "Sie zieht eine traurige Miene."],
    ["de", "Der Mann verlieh ihr einen Orden."],
    ["de", "Die Iren haben gewonnen."],
    ["de", "Die Kinder spielen im Hof."],
  ] as const) {
    const f = check(lang, draft);
    expect(f.correction, draft).toBeNull();
    expect(f.spellingChoice, draft).toBeUndefined();
  }
  const r = check("de", "Die Kinedr sielen draußen.");
  expect(r.correction).toBe("Die Kinder spielen draußen.");
  const unclear = check("de", "Wir sielen huete.");
  expect(unclear.spellingChoice?.options.map((x) => x.word)).toContain(
    "spielen",
  );
  expect(unclear.spellingChoice?.options.every((x) => !x.sentence)).toBe(true);
});

describe("W29 recover the 27 partial corrections and resolve the food reading of Huete", () => {
  for (const [lang, draft, target] of [
    [
      "en",
      "My freind lieks cehese and braed.",
      "My friend likes cheese and bread.",
    ],
    ["en", "The docotr wars a whtie coat.", "The doctor wears a white coat."],
    [
      "en",
      "I lsiten to muic in the morning.",
      "I listen to music in the morning.",
    ],
    [
      "en",
      "Thsee trosers are much chepaer than thse.",
      "These trousers are much cheaper than those.",
    ],
    [
      "en",
      "We decided to oragnise a concert to rise money.",
      "We decided to organise a concert to raise money.",
    ],
    [
      "en",
      "Our filght was deayed bceause of hevy snow.",
      "Our flight was delayed because of heavy snow.",
    ],
    [
      "en",
      "My nieghbour offered to collect the chidren from school.",
      "My neighbour offered to collect the children from school.",
    ],
    [
      "en",
      "The resaturant now serves a wider selection of vegetarian meeals.",
      "The restaurant now serves a wider selection of vegetarian meals.",
    ],
    [
      "en",
      "Scarecly had the inquiry resumed when conflicting acccounts began to eemrge.",
      "Scarcely had the inquiry resumed when conflicting accounts began to emerge.",
    ],
    [
      "en",
      "Were it not for the footntoes, much of the irny would escape the modern reaedr.",
      "Were it not for the footnotes, much of the irony would escape the modern reader.",
    ],
    [
      "de",
      "Huete essen wir Kartoffeln mit Fsich.",
      "Heute essen wir Kartoffeln mit Fisch.",
    ],
    ["de", "Die Lmape seht nbeen dem Bett.", "Die Lampe steht neben dem Bett."],
    ["de", "Das Wsaser ist hete warm.", "Das Wasser ist heute warm."],
    [
      "de",
      "Wir müssen huete noch die Rechnung bezalen.",
      "Wir müssen heute noch die Rechnung bezahlen.",
    ],
    [
      "de",
      "Sietdem ich nher am Büro wohne, farhe ich meistens mit dem Rad.",
      "Seitdem ich näher am Büro wohne, fahre ich meistens mit dem Rad.",
    ],
    [
      "de",
      "Ich wüdre gene wsisen, ob noch Pätze frei sind.",
      "Ich würde gerne wissen, ob noch Plätze frei sind.",
    ],
    [
      "de",
      "Wenn du die Qiuttung findest, kannnst du die Jcake umtaushen.",
      "Wenn du die Quittung findest, kannst du die Jacke umtauschen.",
    ],
    [
      "de",
      "Wer an der Vreanstaltung teilehmen mcöhte, muss sich vorher anmelden.",
      "Wer an der Veranstaltung teilnehmen möchte, muss sich vorher anmelden.",
    ],
    [
      "de",
      "Das Konezrt msste wegen eines technischen Problems vesrchoben werden.",
      "Das Konzert musste wegen eines technischen Problems verschoben werden.",
    ],
    [
      "de",
      "Erst als die genauen Zahlen vorlagen, wrude das Ausmaß des Shadens deutlich.",
      "Erst als die genauen Zahlen vorlagen, wurde das Ausmaß des Schadens deutlich.",
    ],
    [
      "de",
      "Aufgrund der knappen First sah sich die Bhörde gezwungen, eine Ausnamhe zuzulassen.",
      "Aufgrund der knappen Frist sah sich die Behörde gezwungen, eine Ausnahme zuzulassen.",
    ],
    [
      "de",
      "Die nhäeren Umstände des Vofalls sind bisalng weitgehend ungeeklärt.",
      "Die näheren Umstände des Vorfalls sind bislang weitgehend ungeklärt.",
    ],
    [
      "de",
      "Der Bericht lsäst mehrrere Aspetke unberücksichtigt, die für die Bewertung entschedend sind.",
      "Der Bericht lässt mehrere Aspekte unberücksichtigt, die für die Bewertung entscheidend sind.",
    ],
    [
      "de",
      "Ungeachtet der finanziellen Schwierigkeiten wurde das Vohraben fortesetzt.",
      "Ungeachtet der finanziellen Schwierigkeiten wurde das Vorhaben fortgesetzt.",
    ],
    [
      "de",
      "Was zunähcst als Widerspruch erscheint, erweist sich bei nährer Betrahctung als notwendige Egänzung.",
      "Was zunächst als Widerspruch erscheint, erweist sich bei näherer Betrachtung als notwendige Ergänzung.",
    ],
    [
      "de",
      "Nicht zuletzt der Umstand, dass die Qulelen eiander widersprechen, mhant zur Vorsicht.",
      "Nicht zuletzt der Umstand, dass die Quellen einander widersprechen, mahnt zur Vorsicht.",
    ],
    [
      "de",
      "Die Entshceidung dürffte, sofern sich die Prognosen bestätigen, weitreichende Konesquenzen haaben.",
      "Die Entscheidung dürfte, sofern sich die Prognosen bestätigen, weitreichende Konsequenzen haben.",
    ],
    [
      "de",
      "Die Duetung gewinnt erst dann an Plausibiltät, wenn man den historischen Hinterrgund einbezieeht.",
      "Die Deutung gewinnt erst dann an Plausibilität, wenn man den historischen Hintergrund einbezieht.",
    ],
  ] as const) {
    test(lang + " " + draft, () => {
      const r = check(lang, draft);
      expect(r.verdict).toBe("not_assessed");
      expect(r.response).toBe(draft);
      if (draft.includes("msste")) {
        expect(r.correction).toBeNull();
        expect(
          r.spellingChoice?.options.some((o) => o.sentence === target),
        ).toBe(true);
      } else expect(r.correction).toBe(target);
      const c = check(lang, target);
      expect(c.correction, target).toBeNull();
      expect(c.spellingChoice, target).toBeUndefined();
    });
  }
});
test("W29 prefer grammatical context without suppressing a real noun, time, or a stated meaning", () => {
  for (const [lang, draft] of [
    ["en", "The wars ended a century ago."],
    ["en", "Prices are likely to rise in spring."],
    ["en", "The doctor studies wars and their causes."],
    ["en", "We watched the bread rise."],
    ["en", "She bought these and kept those."],
    ["en", "The music teacher wears a green jacket."],
    ["de", "Auf dem Dach ist der First gut zu sehen."],
    ["de", "Ihr seht neben dem Tisch eine Lampe."],
    ["de", "Die Gene sind wichtig."],
    ["de", "Die Hüte liegen im Regal."],
    ["de", "Heute essen wir Kartoffeln mit Fisch."],
    ["de", "Das Konzert müsste verschoben werden."],
    ["de", "Das Konzert musste verschoben werden."],
    ["de", "Ich möchte heute nicht teilnehmen."],
    ["de", "Sie treffen sich bei Frau First."],
  ] as const) {
    const r = check(lang, draft);
    expect(r.correction, draft).toBeNull();
    expect(r.spellingChoice, draft).toBeUndefined();
  }
  expect(
    check("de", "Huete").spellingChoice?.options.map((x) => x.word),
  ).toEqual(["Heute", "Hüte"]);
  expect(check("de", "Die bunten Huete leigen dort.").correction).toBe(
    "Die bunten Hüte liegen dort.",
  );
  expect(
    check(
      "de",
      "Huete tragen wir schwarze Mäntel.",
    ).spellingChoice?.options.map((x) => x.word),
  ).toContain("Hüte");
  expect(check("de", "Huete kochen wir Nudeln mit Tomaetn.").correction).toBe(
    "Heute kochen wir Nudeln mit Tomaten.",
  );
});
test("W29 separate past obligation and the conditional, while keeping independent spelling fixes", () => {
  const response = "Das Konezrt msste verschoben werden.";
  const r = check("de", response);
  expect(r.correction).toBeNull();
  expect(r.spellingChoice?.options.map((x) => x.sentence)).toEqual([
    "Das Konzert musste verschoben werden.",
    "Das Konzert müsste verschoben werden.",
  ]);
  expect(r.points.map((x) => x.corrected)).toEqual(["Konzert"]);
  for (const [intendedMeaningFa, modal] of [
    ["مجبور بود", "musste"],
    ["در حالت فرضی", "müsste"],
  ] as const) {
    const f = buildCorrectionFeedback({
      language: "de",
      response,
      verdict: "not_assessed",
      openWriting: true,
      intendedMeaningFa,
    });
    expect(f.correction).toBe("Das Konzert " + modal + " verschoben werden.");
    expect(f.verdict).toBe("not_assessed");
  }
});
test("W29 recover missing internal letters and doubled keys in unfamiliar multi-error contexts", () => {
  for (const [lang, draft, target] of [
    [
      "en",
      "She lsitens to muic after school.",
      "She listens to music after school.",
    ],
    ["en", "My borther wars a blue jacket.", "My brother wears a blue jacket."],
    [
      "en",
      "Those chiras are cheaper than thse.",
      "Those chairs are cheaper than these.",
    ],
    [
      "de",
      "Ihr seht neben der Lampe ein Bcuh.",
      "Ihr seht neben der Lampe ein Buch.",
    ],
    ["de", "Sie wüdre gene mit uns kommen.", "Sie würde gerne mit uns kommen."],
    [
      "de",
      "Die Flasche seht neben dem Tishc.",
      "Die Flasche steht neben dem Tisch.",
    ],
    [
      "de",
      "Wir wollen am Trefefn teilehmen.",
      "Wir wollen am Treffen teilnehmen.",
    ],
  ] as const)
    expect(check(lang, draft).correction, draft).toBe(target);
});

test("W29 when two dictionary edits compete, require an object, verb or contrast that licenses the reading", () => {
  const misses: string[] = [];
  for (const [lang, draft, target] of [
    [
      "en",
      "My charger is blck. The white one is yurs.",
      "My charger is black. The white one is yours.",
    ],
    [
      "de",
      "Die Mitarbeiterin erkläte, dass die Lieferung bereits verscickt worden sei.",
      "Die Mitarbeiterin erklärte, dass die Lieferung bereits verschickt worden sei.",
    ],
    [
      "de",
      "Selbst wenn sämtliche Vorussetzungen erfüllt wären, liße sich der Erfolg kaum vorhersagen.",
      "Selbst wenn sämtliche Voraussetzungen erfüllt wären, ließe sich der Erfolg kaum vorhersagen.",
    ],
    [
      "en",
      "The distintion on which the entre analysis rests becomes increasingly difficult to sustain.",
      "The distinction on which the entire analysis rests becomes increasingly difficult to sustain.",
    ],
    [
      "en",
      "The narrator deliberately leaes unresolved whether the apology was sinere or merely convenient.",
      "The narrator deliberately leaves unresolved whether the apology was sincere or merely convenient.",
    ],
    [
      "de",
      "Mene Tochter möchte im Sommer schwimmen leren.",
      "Meine Tochter möchte im Sommer schwimmen lernen.",
    ],
    [
      "de",
      "Gestern habe ich eien Termin beim Zahnarzt vereinbrt.",
      "Gestern habe ich einen Termin beim Zahnarzt vereinbart.",
    ],
    [
      "de",
      "Die Bewerberin wurde gebeen, ihre Zeugnisse bis Freiag nachzureichen.",
      "Die Bewerberin wurde gebeten, ihre Zeugnisse bis Freitag nachzureichen.",
    ],
    [
      "en",
      "The manager insisted that evry cmplaint should be recorded.",
      "The manager insisted that every complaint should be recorded.",
    ],
    [
      "de",
      "Der Vorwurf, man habe die Öffentlichkeit bewusst gtäuscht, entbhrt jeder Grundlage.",
      "Der Vorwurf, man habe die Öffentlichkeit bewusst getäuscht, entbehrt jeder Grundlage.",
    ],
  ] as const) {
    const r = check(lang, draft);
    expect(r.verdict).toBe("not_assessed");
    if (r.correction !== target) misses.push(draft);
    expect(check(lang, target).correction, target).toBeNull();
  }
  expect(misses).toEqual([]);
});
test("W29 shorter internal typing slips need the correct syntactic frame", () => {
  for (const [lang, draft, target] of [
    ["en", "Those chiras are broken.", "Those chairs are broken."],
    ["en", "We moved these tables yesterday.", null],
    [
      "de",
      "Trootz der Kälte blieben wir draußen.",
      "Trotz der Kälte blieben wir draußen.",
    ],
    ["de", "Ich fahre mit Frau Trtoz.", null],
    ["de", "Wir haben uns niccht verpsätet.", "Wir haben uns nicht verspätet."],
    ["de", "Bei Frau Mene liegt ein Brief.", null],
    ["de", "Der First des Daches ist sehr hoch.", null],
    ["de", "Ihr seht neben dem Haus einen Baum.", null],
    ["de", "Sie können schwimmen und lernen Deutsch.", null],
    ["en", "A black and white cat is back.", null],
    ["en", "We lease a small flat.", null],
    ["en", "He found a block of wood.", null],
    ["de", "Ich erkälte mich selten.", null],
  ] as const)
    expect(check(lang, draft).correction, draft).toBe(target);
});

describe("W29 distinguish object, predicate and time in additional multi-error drafts", () => {
  for (const [lang, draft, target] of [
    [
      "en",
      "My fahter coks rice on Friadys.",
      "My father cooks rice on Fridays.",
    ],
    ["en", "The gadren gate is aways open.", "The garden gate is always open."],
    [
      "en",
      "Three was a long qeuue at the etnrance.",
      "There was a long queue at the entrance.",
    ],
    [
      "en",
      "She boguht a preent for her younegst bother.",
      "She bought a present for her youngest brother.",
    ],
    [
      "en",
      "I have nveer styaed in a tent before.",
      "I have never stayed in a tent before.",
    ],
    [
      "en",
      "The drievr stoped to help a wmoan with a flat tyre.",
      "The driver stopped to help a woman with a flat tyre.",
    ],
    [
      "en",
      "They wanetd to know wether the tikcet included a meal.",
      "They wanted to know whether the ticket included a meal.",
    ],
    [
      "en",
      "The aritcle was amed at redaers with little exerience of gardening.",
      "The article was aimed at readers with little experience of gardening.",
    ],
    [
      "en",
      "I would rather discuss the dteails afer everoyne has arried.",
      "I would rather discuss the details after everyone has arrived.",
    ],
    [
      "en",
      "Litlte atteniton has been paid to the long-term effetcs of the chagne.",
      "Little attention has been paid to the long-term effects of the change.",
    ],
    [
      "en",
      "The passage dervies much of its frce from what the narrator leaves unsaid.",
      "The passage derives much of its force from what the narrator leaves unsaid.",
    ],
    [
      "en",
      "Howveer meticulously the records were kept, they cold nveer capure the complexity of daily life.",
      "However meticulously the records were kept, they could never capture the complexity of daily life.",
    ],
    [
      "en",
      "The eivdence lnds credibility to an interpretation once dismissed as speculative.",
      "The evidence lends credibility to an interpretation once dismissed as speculative.",
    ],
    [
      "de",
      "Zwei Fruaen waten vor der Bank.",
      "Zwei Frauen warten vor der Bank.",
    ],
    [
      "de",
      "Mein Burder kuft frische Äpefl.",
      "Mein Bruder kauft frische Äpfel.",
    ],
    [
      "de",
      "Unesr Lerer scrheibt einen Satz.",
      "Unser Lehrer schreibt einen Satz.",
    ],
    [
      "de",
      "Deise Schhue sind mir lieder zu kelin.",
      "Diese Schuhe sind mir leider zu klein.",
    ],
    [
      "de",
      "Könenn wir den Termin auf Dinstag vesrchieben?",
      "Können wir den Termin auf Dienstag verschieben?",
    ],
    [
      "de",
      "Die Nahcbarin hat uns zum Esen eingeladen.",
      "Die Nachbarin hat uns zum Essen eingeladen.",
    ],
    [
      "de",
      "Als wir am Bahhnof anamen, war der Zug scohn weg.",
      "Als wir am Bahnhof ankamen, war der Zug schon weg.",
    ],
    [
      "de",
      "Seit ich regelämßig übe, verstehe ich die Nachrichten beser.",
      "Seit ich regelmäßig übe, verstehe ich die Nachrichten besser.",
    ],
    [
      "de",
      "Wir haben uns enstchieden, die Kühce slebst zu srteichen.",
      "Wir haben uns entschieden, die Küche selbst zu streichen.",
    ],
    [
      "de",
      "Der Betrieb bietet seienn Mitarbeiitern die Möglickheit, sich weiterzubilen.",
      "Der Betrieb bietet seinen Mitarbeitern die Möglichkeit, sich weiterzubilden.",
    ],
    [
      "de",
      "Ohne die Unterstützung der Gemeinde wäre die Ausstelulng kaum zutande gekommen.",
      "Ohne die Unterstützung der Gemeinde wäre die Ausstellung kaum zustande gekommen.",
    ],
    [
      "de",
      "Die Verantwortung für die Verözgerung läässt sich kiener einzelnen Person zuschreiben.",
      "Die Verantwortung für die Verzögerung lässt sich keiner einzelnen Person zuschreiben.",
    ],
    [
      "de",
      "Dass beide Vrefahren zu ähnlichen Ergebnissen fhren, sagt wenig über ihre jeweilige Zuverlässikgeit aus.",
      "Dass beide Verfahren zu ähnlichen Ergebnissen führen, sagt wenig über ihre jeweilige Zuverlässigkeit aus.",
    ],
    [
      "de",
      "Dem Einwand, die Untersuchung sei zu eng agnelegt, ist durhcaus Geiwcht biezumessen.",
      "Dem Einwand, die Untersuchung sei zu eng angelegt, ist durchaus Gewicht beizumessen.",
    ],
    [
      "de",
      "Erst aus der Gegenüberstellnug beider Fassungen erschließt sich die Tagweite der Änderugnen.",
      "Erst aus der Gegenüberstellung beider Fassungen erschließt sich die Tragweite der Änderungen.",
    ],
    [
      "de",
      "Der Text lebt von der Spannnug ziwschen dem ausdrücklich Geasgten und dem bloß Angedetueten.",
      "Der Text lebt von der Spannung zwischen dem ausdrücklich Gesagten und dem bloß Angedeuteten.",
    ],
    [
      "de",
      "Aleln Bedenken zum Trotz hilt der Ausschuss an seinem ursprünglichen Vorschalg fest.",
      "Allen Bedenken zum Trotz hielt der Ausschuss an seinem ursprünglichen Vorschlag fest.",
    ],
  ] as const) {
    test(`${lang} / ${draft}`, () => {
      const r = check(lang, draft);
      expect(r.response).toBe(draft);
      expect(r.verdict).toBe("not_assessed");
      expect(r.correction).toBe(target);
      expect(check(lang, target).correction, target).toBeNull();
    });
  }
});
test("W29 do not turn an animal into a room, a walk in water into a wait or a cold into a modal", () => {
  for (const [lang, draft] of [
    ["en", "I have a cold."],
    ["en", "It was cold in the kitchen."],
    ["en", "There is a wether in that field."],
    ["en", "Please do not bother the driver."],
    ["en", "Three was a lucky number."],
    ["en", "The room is free from smoke."],
    ["de", "Wir waten durch das Wasser."],
    ["de", "Zwei Frauen waten vor der Brücke durch das Wasser."],
    ["de", "Die Lieder gefallen mir."],
    ["de", "Ich treffe Frau Esen."],
    ["de", "Sie helfen keiner anderen Person."],
    ["de", "Die Kühe stehen im Stall."],
    ["de", "Die Kühe streicheln wir gerne."],
    ["de", "Wir streichen die Wand."],
  ] as const) {
    expect(check(lang, draft).correction, draft).toBeNull();
  }
  expect(check("de", "Wir wollen die Kühce neu streichen.").correction).toBe(
    "Wir wollen die Küche neu streichen.",
  );
  expect(
    check("en", "The argument draws its frce from these details.").correction,
  ).toBe("The argument draws its force from these details.");
  expect(check("de", "Ich sehe drei Kühce auf der Weide.").correction).toBe(
    "Ich sehe drei Kühe auf der Weide.",
  );
});

test("R35 preserve names beyond the first token of an introduction or title", () => {
  for (const [language, draft] of [
    ["de", "Ich heiße Anna Wihle."],
    ["de", "Mein Name ist Hans Wihle."],
    ["de", "Ich spreche mit Herrn Max Wihle."],
    ["de", "Frau Dr. med. Wihle kommt."],
    ["de", "Meine Kollegin Wiliam ist da."],
    ["en", "My name is George Lodon."],
    ["en", "My name’s Lodon."],
    ["en", "This is Ms. A. Lodon."],
    ["en", "Dear James Greman, thank you."],
    ["en", "My friend Lodon is here."],
    ["en", "Professor John Lodon called."],
  ] as const) {
    const feedback = check(language, draft);
    expect(feedback.correction, draft).toBeNull();
    expect(feedback.verdict).toBe("not_assessed");
  }
  // The same word can be an unrelated city later in the same response.
  expect(check("en", "Dr Jane Lodon lives in Lodon.").correction).toBe(
    "Dr Jane Lodon lives in London.",
  );
  expect(
    check("de", "Ich habe mit Frau Anna Wihle gesprohcen.").correction,
  ).toBe("Ich habe mit Frau Anna Wihle gesprochen.");
});

test("R35 preserve evaluation in academic German while repairing verb placement", () => {
  for (const draft of [
    "Wir müssen die Daten evaluieren.",
    "Wir evaluieren das Modell.",
    "Er evaluiert das Modell.",
    "Die Daten sollen evaluiert werden.",
    "Wir müssen das Gebiet evakuieren.",
  ])
    expect(check("de", draft).correction, draft).toBeNull();
  expect(check("de", "Dann wir evaluieren das Modell.").correction).toBe(
    "Dann evaluieren wir das Modell.",
  );
});

test("R35 a time or reason adjunct is not an adjective's prepositional object", () => {
  for (const draft of [
    "I was interested for half an hour.",
    "She was interested for almost a year.",
    "I was interested for more than a year.",
    "I was interested for no particular reason.",
    "I was interested for financial reasons.",
    "I was interested on and off.",
    "I was interested on both occasions.",
    "I was interested for the first time.",
    "She was interested for three weeks.",
    "He seemed interested for a moment.",
    "I was interested for a few minutes.",
    "They were interested for a long time.",
    "I am interested for personal reasons.",
    "You are interested for good reason.",
    "I was interested on the first day.",
    "I was interested on my first visit.",
    "He was afraid from the start.",
    "He was afraid from the very beginning.",
    "He was afraid from the moment he arrived.",
    "He was afraid from day one.",
    "I was afraid from childhood.",
    "I was afraid from then on.",
    "I was afraid from that moment on.",
    "I was afraid from a young age.",
    "I was interested on my birthday.",
    "She seemed interested for only a few moments.",
  ])
    expect(check("en", draft).correction, draft).toBeNull();
  expect(check("en", "I am interested for the project.").correction).toBe(
    "I am interested in the project.",
  );
  expect(check("en", "He was afraid from the dog.").correction).toBe(
    "He was afraid of the dog.",
  );
  // A later adjunct must not hide a genuine complement error.
  expect(
    check("en", "I am interested for the project this year.").correction,
  ).toBe("I am interested in the project this year.");
  expect(
    check("en", "My sister is interested on photography these days.")
      .correction,
  ).toBe("My sister is interested in photography these days.");
});
