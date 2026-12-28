import { describe, expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
import { matchesOf } from "./rule-matches";

// Only ungraded learner writing uses these checks. A quiet result cannot turn
// into a pass, and a rejected suggestion must not leak via a spelling draft.
type Language = "en" | "de";
function review(
  language: Language,
  response: string,
  supportLanguage: Language | "fa" = "en",
) {
  const result = buildCorrectionFeedback({
    language,
    response,
    supportLanguage,
    openWriting: true,
    verdict: "not_assessed",
  });
  expect(result.verdict, response).toBe("not_assessed");
  expect(result.response, response).toBe(response);
  return result;
}
function stays(language: Language, sentence: string) {
  const result = review(language, sentence);
  expect(result.correction ?? null, sentence).toBe(null);
  expect(result.spellingRevision ?? null, sentence).toBe(null);
  expect(result.points, sentence).toHaveLength(0);
}
function repaired(language: Language, draft: string, wanted: string) {
  const result = review(language, draft);
  expect(result.correction ?? null, draft).toBe(wanted);
  expect(result.points.length, draft).toBeGreaterThan(0);
  stays(language, wanted);
}

// A plural time unit is the object of the number. The second noun is an
// amount, even when the time unit has the same ending as an adjective.
describe("time, genitives and noun boundaries in German", () => {
  for (const sentence of [
    "Der Flug ist mit fünf Minuten Verspätung gestartet.",
    "Sie kam mit zwei Stunden Verspätung an.",
    "Das sind vier Tage Arbeit.",
    "Wegen der großen Unterschiede blieb sie da.",
    "Trotz der hohen Preise kauft er weiter ein.",
    "Es ist trotz der jüngsten Fortschritte noch viel zu tun.",
    "Das hat den Interessen der Frauen geschadet.",
    "Ich glaube, dass er den Interessen der Frauen geschadet hat.",
  ])
    test(sentence, () => stays("de", sentence));

  // Matching a shorter stem after a failed lookahead corrupts the whole
  // group, including its article. A second complete match still has to work.
  test("a named noun cannot end inside a word or before a linking hyphen", () => {
    const pattern = /(?<n>\p{Lu}\p{Ll}+)(?!-)/du;
    const matches = [...matchesOf(pattern, "Ost-West-Bahn und Zug")];
    expect(matches.map((m) => m[0])).toEqual(["Zug"]);
  });

  // Preserve actual number, case and agreement corrections in the same frames.
  for (const [draft, wanted] of [
    ["Sie hat zwei neue Buch.", "Sie hat zwei neue Bücher."],
    [
      "Ich spreche mit zwei neuen Freund.",
      "Ich spreche mit zwei neuen Freunden.",
    ],
    [
      "Wegen das schlechte Wetter bleibe ich daheim.",
      "Wegen des schlechten Wetters bleibe ich daheim.",
    ],
    ["Das hat der Kindern geschadet.", "Das hat den Kindern geschadet."],
    [
      "Ich weiß, dass er der Kindern geholfen hat.",
      "Ich weiß, dass er den Kindern geholfen hat.",
    ],
  ] as const)
    test(draft, () => repaired("de", draft, wanted));
});

// An auxiliary or an article outside the relevant phrase does not establish
// what the learner meant. Prefer a question when the two readings compete.
describe("German participles with two plausible source verbs", () => {
  for (const [draft, wanted] of [
    [
      "Ich habe den Kindern bei den Hausaufgaben geholen.",
      "Ich habe den Kindern bei den Hausaufgaben geholfen.",
    ],
    [
      "Wir haben unseren Freunden geholen.",
      "Wir haben unseren Freunden geholfen.",
    ],
    [
      "Das Mädchen hat den Eltern geholen.",
      "Das Mädchen hat den Eltern geholfen.",
    ],
    [
      "Sie hat ihm eine Stunde lang geholen.",
      "Sie hat ihm eine Stunde lang geholfen.",
    ],
    ["Der Mann hat mir sehr geholen.", "Der Mann hat mir sehr geholfen."],
    ["Sie hat mir den Koffer geholen.", "Sie hat mir den Koffer geholt."],
    [
      "Er hat den Kindern das Buch geholen.",
      "Er hat den Kindern das Buch geholt.",
    ],
    [
      "Ich habe Milch aus dem Kühlschrank geholen.",
      "Ich habe Milch aus dem Kühlschrank geholt.",
    ],
    ["Wir haben beim Umzug geholen.", "Wir haben beim Umzug geholfen."],
    [
      "Wir haben ein Gespräch im Zug gefuhrt.",
      "Wir haben ein Gespräch im Zug geführt.",
    ],
    [
      "Wir sind mit dem Bus zur Schule gefuhrt.",
      "Wir sind mit dem Bus zur Schule gefahren.",
    ],
    ["Sie wurde an der Hand gefuhrt.", "Sie wurde an der Hand geführt."],
    [
      "Ich habe die Untersuchung durchgefuhrt.",
      "Ich habe die Untersuchung durchgeführt.",
    ],
    [
      "Er hat den Gästen beim Kochen geholen.",
      "Er hat den Gästen beim Kochen geholfen.",
    ],
  ] as const)
    test(draft, () => repaired("de", draft, wanted));

  // The writer chooses. No intermediate spelling correction should decide it.
  for (const [draft, choices] of [
    ["Ich habe gestern gefuhrt.", ["geführt", "gefahren"]],
    ["Ich habe den Zug gefuhrt.", ["geführt", "gefahren"]],
    ["Wir sind gefuhrt worden.", ["geführt", "gefahren"]],
    ["Sie wurde von ihrer Tante gefuhrt.", ["geführt", "gefahren"]],
    ["Er hat geholen.", ["geholt", "geholfen"]],
    ["Ich habe den Kunden geholen.", ["geholt", "geholfen"]],
    ["Er hat im Bett gelagt.", ["gelegt", "gelegen"]],
  ] as const)
    test(draft, () => {
      stays("de", draft);
      expect(
        review("de", draft).spellingChoice?.options.map((x) => x.word),
        draft,
      ).toEqual(choices);
    });
});

// Neighbouring words may distinguish two spellings. Only resolve a choice
// with positive evidence. Keep both readings when the clue is absent.
describe("English near-neighbours and the words around them", () => {
  for (const [draft, wanted] of [
    [
      "The child was scaping from danger.",
      "The child was escaping from danger.",
    ],
    [
      "Two prisoners were scaping through a tunnel.",
      "Two prisoners were escaping through a tunnel.",
    ],
    [
      "She was scaping paint off an old door.",
      "She was scraping paint off an old door.",
    ],
    [
      "They were scaping the ice off the steps.",
      "They were scraping the ice off the steps.",
    ],
    [
      "My brother were scaping from danger.",
      "My brother was escaping from danger.",
    ],
    ["She wore high - heeld boots.", "She wore high - heeled boots."],
    ["It was my priviledge to meet her.", "It was my privilege to meet her."],
    ["I am priviledge to meet them.", "I am privileged to meet them."],
    ["My friend likes futboll.", "My friend likes football."],
    ["We work on different thigs.", "We work on different things."],
    ["I used my moviel phone.", "I used my mobile phone."],
    ["First and formast, keep moving.", "First and foremost, keep moving."],
    ["This tool is wlidly used.", "This tool is widely used."],
    ["Envide your friends to dinner.", "Invite your friends to dinner."],
    [
      "The policy applies to childrens like mine.",
      "The policy applies to children like mine.",
    ],
    ["The letters are slightly rised.", "The letters are slightly raised."],
    ["The water level rised.", "The water level rose."],
    ["The childrens books are here.", "The children's books are here."],
    ["He is famous of his art.", "He is famous for his art."],
    ["She is eleven year old.", "She is eleven years old."],
  ] as const)
    test(draft, () => repaired("en", draft, wanted));

  // Meaning is uncertain even though one word is closer in a spelling table.
  for (const [draft, choices] of [
    ["Look, she is scaping.", ["escaping", "scraping"]],
    ["He was scaping the wall.", ["escaping", "scraping"]],
    ["She held my hand strongely.", ["strongly", "strangely"]],
    ["They are cutting proces this month.", ["prices", "process"]],
    ["Think about all these factores.", ["factors", "factories"]],
    ["They wlidly use this tool.", ["widely", "wildly"]],
  ] as const)
    test(draft, () => {
      stays("en", draft);
      expect(
        review("en", draft).spellingChoice?.options.map((x) => x.word),
        draft,
      ).toEqual(choices);
    });

  // Preserve a name, a valid adjective, and legitimate noun complements.
  for (const text of [
    "My sister sukh loves music.",
    "They have a solidary obligation.",
    "The most famous of these songs is from Spain.",
    "One of the most famous of the paintings is missing.",
    "It can do more good than harm.",
    "We have a three-year-old dog.",
    "The artist was scraping paint off the desk.",
    "The visitors were escaping through a side door.",
    "She said “I was scaping from danger.”",
    "Check https://example.org/scaping first.",
  ])
    test(text, () => stays("en", text));

  // Age is singular before a noun. Never suggest the hybrid "years old girl".
  test("an age used attributively remains singular", () => {
    const draft = "I am 28 year old woman.";
    const r = review("en", draft);
    expect(r.correction ?? "").not.toContain("years old woman");
    expect(
      r.points.some((p) => p.original === "year" && p.corrected === "years"),
    ).toBe(false);
  });

  // A second spelling-only view must not bring back the rejected verb.
  test("compound feedback preserves meaning in all three support languages", () => {
    for (const support of ["en", "de", "fa"] as const) {
      const r = review("en", "My brother were scaping from danger.", support);
      expect(r.correction).toBe("My brother was escaping from danger.");
      expect(r.spellingRevision ?? "").not.toContain("scraping");
      expect(
        r.points.some(
          (p) => p.original === "scaping" && p.corrected === "escaping",
        ),
      ).toBe(true);
      expect(
        r.points.some((p) => p.original === "were" && p.corrected === "was"),
      ).toBe(true);
    }
  });

  // Show how the verb is formed and used. The shared spelling fallback
  // only compares letters and would repeat itself in the next panel.
  for (const [draft, verb] of [
    ["The child was scaping from danger.", "escape"],
    ["She was scaping paint off an old door.", "scrape"],
  ] as const)
    test("explain the meaning and ending of " + verb, () => {
      for (const support of ["en", "de", "fa"] as const) {
        const answer = review("en", draft, support);
        const point = answer.points.find((p) => p.original === "scaping");
        expect(point?.explanation).toContain(verb);
        expect(point?.explanation).toContain("-ing");
        expect(answer.example).toContain(point?.corrected ?? "missing");
        expect(answer.example === answer.correction).toBe(false);
      }
    });
});

// Distinguish lexical ambiguity from inflection or omitted umlauts. A bad
// spelling must not turn a subject, occupation or relative into another one.
describe("German lexical conflicts in the review queue", () => {
  for (const [draft, wanted] of [
    [
      "Die Regierung hat eine Reform eingefuhrt.",
      "Die Regierung hat eine Reform eingeführt.",
    ],
    [
      "Der Zug ist in den Bahnhof eingefuhrt.",
      "Der Zug ist in den Bahnhof eingefahren.",
    ],
    [
      "Die neuen Regeln wurden eingefuhrt.",
      "Die neuen Regeln wurden eingeführt.",
    ],
    [
      "Ich habe drei Jahre in Bremen gewhonnen.",
      "Ich habe drei Jahre in Bremen gewohnt.",
    ],
    ["Wir haben das Endspiel gewhonnen.", "Wir haben das Endspiel gewonnen."],
    ["Sie ist neugierieg.", "Sie ist neugierig."],
    ["Wie oft durft ich gehen?", "Wie oft durfte ich gehen?"],
    ["Ihr durft gehen.", "Ihr dürft gehen."],
    ["Wiviel Kinder spielen hier?", "Wie viele Kinder spielen hier?"],
    ["Wiviel Zeit hast du?", "Wie viel Zeit hast du?"],
    [
      "Ich möchte fließig Deutsch sprechen.",
      "Ich möchte fließend Deutsch sprechen.",
    ],
  ] as const)
    test(draft, () => repaired("de", draft, wanted));

  // If a valid alternative exists, keep the original instead of selecting
  // a different name, river, country or personal pronoun based on frequency.
  for (const text of [
    "Der Titel des Themes ist kurz.",
    "Eine Theme war unklar.",
    "Heute sind alle Lädern zu.",
    "Frau Schencke wartet.",
    "Sie hat den Titel cand. ling. erhalten.",
    "Sie haben gewhonnen.",
    "Wie lange haben Sie saiet?",
    "Diese Arbeit muss heute fertig werden.",
    "Tom haben die Kinder eingeladen.",
    "Das gibt einem Arbeit.",
    "Er macht einen Radschlag.",
    "Aus der Beobachtung kann man nichts folgern.",
  ])
    test(text, () => stays("de", text));

  // Leave the modal or participant undecided if no local cue licenses it.
  for (const [text, unsafe] of [
    ["Er brauchts jeden Tag.", "brauchst"],
    ["Sie weiß, dass er gehen wiel.", "weil"],
    ["Die Frist, in denem alles fertig sein muss, endet morgen.", "deinem"],
    ["Der Markt ist besättigt.", "bestätigt"],
    ["Ich bleibe für drei Monaten in Wien.", "seit"],
    ["Er geht für zwei Jahren nach Kanada.", "seit"],
    ["Söine Grüße aus Hamburg!", "Seine"],
  ] as const)
    test(text, () => {
      const report = review("de", text);
      expect(report.correction ?? "", text).not.toContain(unsafe);
      expect(
        report.points.some((p) => p.corrected === unsafe),
        text,
      ).toBe(false);
    });
});

// An article before a subject, an accusative inside a subject infinitive
// and a relative pronoun can look alike to a word-at-a-time case checker.
describe("whole-clause evidence outranks a shorter case or spelling match", () => {
  for (const sentence of [
    "Ich glaube, dass einen Hund zu retten wichtig ist.",
    "Ich finde, dass einen anderen Menschen zu verletzen falsch ist.",
    "Das sind Kollegen, die im Ausland arbeiten, aber die hohe Gehälter bekommen.",
    "Sie kennt Männer, die hier leben und die gute Bücher schreiben.",
    "Ich bleibe für drei Monate in Wien.",
    "Die Gäste bleiben für zwei Wochen hier.",
    "This may do more good than bad.",
    "It does more good than harm.",
    "It has a solidary purpose.",
  ])
    test(sentence, () =>
      stays(
        sentence.startsWith("It ") || sentence.startsWith("This ")
          ? "en"
          : "de",
        sentence,
      ),
    );

  // If a second repair exists, resolve the disputed word without discarding
  // the verified change elsewhere in the sentence.
  for (const [language, draft, wanted] of [
    [
      "en",
      "Richards parents are a good neighbours.",
      "Richard's parents are good neighbours.",
    ],
    [
      "en",
      "The childrens like me study at a univerity.",
      "The children like me study at a university.",
    ],
    [
      "en",
      "They saw a possibilty of scaping from prison.",
      "They saw a possibility of escaping from prison.",
    ],
    [
      "de",
      "Ich bleibe für drei Monaten in Wien.",
      "Ich bleibe für drei Monate in Wien.",
    ],
    [
      "de",
      "Er geht für zwei Jahren nach Kanada.",
      "Er geht für zwei Jahre nach Kanada.",
    ],
    [
      "de",
      "Er muss für drei Jahren nach Frankreich gehen.",
      "Er muss für drei Jahre nach Frankreich gehen.",
    ],
    [
      "de",
      "Wir haben eine neue Regel eingefuhrt.",
      "Wir haben eine neue Regel eingeführt.",
    ],
  ] as const)
    test(draft, () => repaired(language, draft, wanted));

  // A second occurrence, an authored grade and a proper name must not
  // inherit the answer to an ungraded spelling question.
  test("no blanket replacement of two different meanings", () => {
    const draft =
      "She was scaping from danger while he was scaping ice off a car.";
    const r = review("en", draft);
    expect(r.correction ?? "").not.toContain("scraping from danger");
    expect(r.correction ?? "").not.toContain("escaping ice");
  });
  test("explicit decisions and supplied text are preserved", () => {
    const input = {
      language: "en",
      response: "We were scaping from danger.",
      supportLanguage: "en",
      verdict: "needs_repair",
      source: "human",
      correction: "We were getting away from danger.",
      openWriting: true,
    } as const;
    const r = buildCorrectionFeedback(input);
    expect(r.correction).toBe(input.correction);
    expect(r.verdict).toBe(input.verdict);
    expect(r.spellingChoice).toBeUndefined();
  });
});

// Check the address and the person in the same constructions that were
// affected by the Unicode case mismatch. The lower-case reading is different.
describe("formal address and the object of einführen", () => {
  for (const [draft, wanted] of [
    [
      "Wir haben das im Ihrem Inserat gelesen.",
      "Wir haben das in Ihrem Inserat gelesen.",
    ],
    [
      "Wir haben das im ihrem Inserat gelesen.",
      "Wir haben das in ihrem Inserat gelesen.",
    ],
    [
      "Ich möchte im Ihren Firma arbeiten.",
      "Ich möchte in Ihrer Firma arbeiten.",
    ],
    [
      "Hier wurden neue Studiengänge eingefuhrt.",
      "Hier wurden neue Studiengänge eingeführt.",
    ],
    [
      "Das Bachelorstudium wurde eingefuhrt.",
      "Das Bachelorstudium wurde eingeführt.",
    ],
  ] as const)
    test(draft, () => repaired("de", draft, wanted));
  test("a pay multiplier is not a set of subjects", () => {
    const report = review("de", "Ich werde drei fach für die Arbeit bezahlt.");
    expect(report.correction ?? "").not.toContain("Fächer");
  });
});

// A lower-case word may match an uppercase Unicode property with /iu in
// one runtime but not another. Sentence roles have to survive both readings.
describe("same writing advice with and without Unicode case folding", () => {
  // An event, time or location after on need not be the object of a feeling.
  for (const sentence of [
    "She was angry on arrival.",
    "I am proud on graduation day.",
    "I am angry on the bus.",
    "We were angry on Monday.",
    "A three month course is short.",
    "She said her name.",
    "He said you should go home.",
  ])
    test(sentence, () => stays("en", sentence));

  // A reciprocal object, a topic, a duration and an indirect object are
  // identifiable without inferring that the adjacent word is a person's name.
  for (const [draft, wanted] of [
    [
      "I am interested on working with your team.",
      "I am interested in working with your team.",
    ],
    [
      "The two were angry on each other.",
      "The two were angry with each other.",
    ],
    ["I am proud on what we achieved.", "I am proud of what we achieved."],
    [
      "The coach said me that I was right.",
      "The coach told me that I was right.",
    ],
    [
      "Our new trainer saied me that I was ready.",
      "Our new trainer told me that I was ready.",
    ],
    [
      "A course that lasts three month is enough.",
      "A course that lasts three months is enough.",
    ],
    [
      "A class that lasts thre month is short.",
      "A class that lasts three months is short.",
    ],
  ] as const)
    test(draft, () => repaired("en", draft, wanted));

  // A prior capitalized noun can finish the subject. It must not be read
  // as an adjective blocking an independent verb repair. Das can stand alone.
  for (const [draft, wanted] of [
    [
      "Ich weiß, dass die Frauen für ihre Rechte kampften.",
      "Ich weiß, dass die Frauen für ihre Rechte kämpften.",
    ],
    [
      "Sie sagt, dass die Männer haßen und lieben.",
      "Sie sagt, dass die Männer hassen und lieben.",
    ],
    [
      "Wir blieben zu Hause, weil das ist zu teuer.",
      "Wir blieben zu Hause, weil das zu teuer ist.",
    ],
    [
      "Ich bleibe hier, weil das ist gegen meine Religion.",
      "Ich bleibe hier, weil das gegen meine Religion ist.",
    ],
    [
      "Ich weiß, dass Deutsch ist schwer.",
      "Ich weiß, dass Deutsch schwer ist.",
    ],
    [
      "Ich weiß, dass Tom kann gut schwimmen.",
      "Ich weiß, dass Tom gut schwimmen kann.",
    ],
  ] as const)
    test(draft, () => repaired("de", draft, wanted));

  // A leading adverb alone is insufficient evidence of the clause's subject.
  test("no noun inferred from an adverb", () => {
    stays("de", "Hier sieht man, dass offensichtlich kann das passieren.");
  });

  // With the substitute infinitive the finite auxiliary comes before
  // the two infinitives, even with a named subject in a subordinate clause.
  for (const sentence of [
    "Ich weiß, dass Tom hat arbeiten müssen.",
    "Sie sagt, dass ihre Schwester hat helfen können.",
    "Er kommt nicht, weil er hat arbeiten müssen.",
    "Sie erzählt, dass sie hatte arbeiten müssen.",
  ])
    test(sentence, () => stays("de", sentence));
  test("the auxiliary returns to the front of the infinitive pair", () => {
    repaired(
      "de",
      "Er kommt nicht, weil er arbeiten müssen hat.",
      "Er kommt nicht, weil er hat arbeiten müssen.",
    );
  });
});

// For a count followed by a verb or adverb, explain the actual cue in
// the learner's sentence. A generic example with a different cue is confusing.
describe("German quantities keep their own explanation", () => {
  for (const [draft, cue, noun, plural] of [
    ["Wir mussten zehn Stunde lang warten.", "zehn", "Stunde", "Stunden"],
    ["Viele Frage stammen von uns.", "viele", "Frage", "Fragen"],
    [
      "Sie möchte mehrere Fremdsprache zu Hause lernen.",
      "mehrere",
      "Fremdsprache",
      "Fremdsprachen",
    ],
  ] as const)
    test(draft, () => {
      for (const support of ["de", "en", "fa"] as const) {
        const answer = review("de", draft, support);
        expect(answer.correction).toBe(draft.replace(noun, plural));
        const point = answer.points.find((p) => p.original === noun);
        expect(point?.explanation.toLowerCase()).toContain(cue);
        if (cue !== "viele") expect(point?.explanation).not.toContain("viele");
      }
    });
});

// The open writing screen always supplies a Persian plan. Keep it as a
// second, independent check for a reading, never as a translation command.
describe("the learner's plan and the surrounding words must agree", () => {
  function planned(response: string, intendedMeaningFa: string) {
    const report = buildCorrectionFeedback({
      language: "en",
      supportLanguage: "fa",
      verdict: "not_assessed",
      openWriting: true,
      response,
      intendedMeaningFa,
    });
    expect(report.verdict).toBe("not_assessed");
    expect(report.response).toBe(response);
    expect(report.intendedMeaningFa).toBe(intendedMeaningFa);
    return report;
  }
  for (const [draft, meaning, result] of [
    [
      "My brother were scaping from danger.",
      "برادرم در حال فرار از خطر بود.",
      "My brother was escaping from danger.",
    ],
    [
      "We were scaping from danger.",
      "ما داشتیم از خطر فرار می‌کردیم.",
      "We were escaping from danger.",
    ],
    [
      "She was scaping paint off an old door.",
      "او داشت رنگ را از روی در قدیمی می‌تراشید.",
      "She was scraping paint off an old door.",
    ],
    [
      "I was scaping ice off the steps.",
      "داشتم یخ را از روی پله‌ها می‌تراشیدم.",
      "I was scraping ice off the steps.",
    ],
  ] as const)
    test(draft, () => {
      expect(planned(draft, meaning).correction).toBe(result);
      expect(planned(result, meaning).correction ?? null).toBe(null);
    });

  // An unrelated gloss, negation, competing readings and a vague context
  // leave the decision with the learner rather than choosing a translation.
  for (const [draft, meaning] of [
    ["We were scaping from danger.", "ما داشتیم رنگ را از روی در می‌تراشیدیم."],
    ["She was scaping paint off the door.", "او در حال فرار بود."],
    ["She was scaping from the police.", "او در حال فرار نبود."],
    ["She was scaping from the police.", "او قصد فرار نداشت."],
    ["We were scaping from danger.", "ما از خطر فرار نمی‌کردیم."],
    [
      "She was scaping from the police.",
      "او فرار کرد یا داشت رنگ را می‌تراشید؟",
    ],
    ["We were scaping from danger.", "منظور دلخواه"],
    ["She was scaping.", "او در حال فرار از خطر بود."],
  ] as const)
    test("ask for clarification / " + meaning, () => {
      const report = planned(draft, meaning);
      expect(report.correction ?? null).toBe(null);
      expect(report.spellingChoice?.options.map((x) => x.word)).toEqual([
        "escaping",
        "scraping",
      ]);
    });
});
