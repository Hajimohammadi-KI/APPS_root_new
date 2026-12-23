import { grammarGraph, compatibleGrammarEdit } from "./grammar-graph";
import { describe, expect, test } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";
import { resolveWritingEdits } from "./writing-conflicts";
const repairs = {
  en: [
    ["Can you explains the algorithm?", "Can you explain the algorithm?"],
    ["Could you explains the method?", "Could you explain the method?"],
    ["The model detect the conflict.", "The model detects the conflict."],
    ["The models detects conflicts.", "The models detect conflicts."],
    ["My supervisor check the results.", "My supervisor checks the results."],
    [
      "My supervisor can reviews the thesis.",
      "My supervisor can review the thesis.",
    ],
    ["Can I presents my thesis?", "Can I present my thesis?"],
    ["She explain the algorithm.", "She explains the algorithm."],
    ["The algorithm compare the graphs.", "The algorithm compares the graphs."],
    [
      "Tomorrow I can presents the results.",
      "Tomorrow I can present the results.",
    ],
    ["I can call she.", "I can call her."],
    ["He helps I.", "He helps me."],
    [
      "Do you know how can I explains the results?",
      "Do you know how I can explain the results?",
    ],
    ["I cannot explains the algorithm.", "I cannot explain the algorithm."],
    ["Can you sends me the results?", "Can you send me the results?"],
    [
      "Could you please reviews my report?",
      "Could you please review my report?",
    ],
  ],
  de: [
    [
      "Kannst du den Algorithmus erklärst?",
      "Kannst du den Algorithmus erklären?",
    ],
    [
      "Ich kann der Algorithmus erklären.",
      "Ich kann den Algorithmus erklären.",
    ],
    [
      "Kann ich den Wissensgraphen zeige?",
      "Kann ich den Wissensgraphen zeigen?",
    ],
    [
      "Mein Betreuer prüfen die Ergebnisse.",
      "Mein Betreuer prüft die Ergebnisse.",
    ],
    ["Das Modell erkennen den Konflikt.", "Das Modell erkennt den Konflikt."],
    ["Die Modelle erkennt den Konflikt.", "Die Modelle erkennen den Konflikt."],
    ["Die Methode erkennen den Konflikt.", "Die Methode erkennt den Konflikt."],
    ["Ich bespreche den Methode.", "Ich bespreche die Methode."],
    ["Ich erkläre der Algorithmus.", "Ich erkläre den Algorithmus."],
    [
      "Morgen ich kann die Ergebnisse präsentieren.",
      "Morgen kann ich die Ergebnisse präsentieren.",
    ],
    [
      "Ich kann erklären den Algorithmus.",
      "Ich kann den Algorithmus erklären.",
    ],
    [
      "Weißt du, wie kann ich das Modell testen?",
      "Weißt du, wie ich das Modell testen kann?",
    ],
    ["Können Sie die Methode erklärt?", "Können Sie die Methode erklären?"],
    ["Ich helfe meinen Betreuer.", "Ich helfe meinem Betreuer."],
    ["Ich helfe ihn.", "Ich helfe ihm."],
    ["Ich muss den Graph prüfen.", "Ich muss den Graphen prüfen."],
    ["Kannst du mir den Graphen zeigst?", "Kannst du mir den Graphen zeigen?"],
    [
      "Ich kann den Graphen nicht erkläre.",
      "Ich kann den Graphen nicht erklären.",
    ],
    [
      "Ich weiß nicht, wie kann ich den Algorithmus erklären.",
      "Ich weiß nicht, wie ich den Algorithmus erklären kann.",
    ],
  ],
} as const;
const safe = {
  en: [
    "I can explain the graph.",
    "I cannot explain the algorithm.",
    "Do you know how I can explain the algorithm?",
    "Which model detects the conflict?",
    "Can you explain the method to my supervisor?",
    "I can present the results or explain the method.",
    "Explain the algorithm.",
    "I might present my thesis.",
    "The data show a conflict.",
    "I can explain the graph. They can test the model.",
  ],
  de: [
    "Ich kann den Graphen nicht erklären.",
    "Ich kann den Graphen erklären.",
    "Können Sie mir bitte die Methode erklären?",
    "Den Algorithmus erkläre ich.",
    "Der Graph, den ich erkläre, ist klein.",
    "Ich kann heute die Ergebnisse präsentieren.",
    "Ich helfe meiner Betreuerin.",
    "Sie prüfen die Ergebnisse.",
    "Sie prüft die Ergebnisse.",
    "Ich kann die Methode oder den Algorithmus erklären.",
    "Ich denke, dass das Modell den Konflikt erkennt.",
    "Können Sie mir den Graphen zeigen?",
  ],
} as const;
const unsafe = [
  ["I can explain the graph.", "We can explain the graph."],
  ["Ich kann den Graphen erklären.", "Wir können den Graphen erklären."],
  ["I cannot explain the algorithm.", "I can explain the algorithm."],
  ["Ich kann den Graphen nicht erklären.", "Ich kann den Graphen erklären."],
  ["My supervisor checks the results.", "My supervisor checks the method."],
  ["Die Modelle prüfen die Daten.", "Das Modell prüft die Daten."],
  ["I could present my thesis.", "I must present my thesis."],
  ["Wir können den Algorithmus erklären.", "Wir können die Methode erklären."],
  ["I can explain the graph.", "I can delete the graph."],
  ["I can explain the graph.", "Can I explain the graph?"],
  ["Das Modell erkennt den Konflikt.", "Das Modell erkennt der Konflikt."],
  [
    "Weißt du, wie kann ich das Modell testen?",
    "Weißt du, wie ich das Modell teste kann?",
  ],
  [
    "I can explain the graph. I cannot explain the graph.",
    "I cannot explain the graph. I can explain the graph.",
  ],
] as const;
const review = (response: string, language: "en" | "de") =>
  buildCorrectionFeedback({
    language,
    response,
    verdict: "not_assessed",
    openWriting: true,
    supportLanguage: "fa",
  });

// Keep the full technical term as evidence. The head determines number,
// including when the same phrase is the object of a different predicate.
for (const [lang, draft, corrected, subject] of [
  [
    "en",
    "The knowledge graph show the conflict.",
    "The knowledge graph shows the conflict.",
    "The knowledge graph",
  ],
  [
    "en",
    "The knowledge graphs shows the conflict.",
    "The knowledge graphs show the conflict.",
    "The knowledge graphs",
  ],
  [
    "en",
    "The language model detect the conflict.",
    "The language model detects the conflict.",
    "The language model",
  ],
  [
    "en",
    "The classifier find the error.",
    "The classifier finds the error.",
    "The classifier",
  ],
  [
    "en",
    "The program compare the sources.",
    "The program compares the sources.",
    "The program",
  ],
  [
    "en",
    "The parser identify the entity.",
    "The parser identifies the entity.",
    "The parser",
  ],
  [
    "en",
    "The research question describe the problem.",
    "The research question describes the problem.",
    "The research question",
  ],
  [
    "en",
    "My supervisor review the research questions.",
    "My supervisor reviews the research questions.",
    "My supervisor",
  ],
  [
    "en",
    "The language models identifies entities.",
    "The language models identify entities.",
    "The language models",
  ],
  [
    "en",
    "Could you compares the language models?",
    "Could you compare the language models?",
    "you",
  ],
  [
    "de",
    "Das Sprachmodell finden den Fehler.",
    "Das Sprachmodell findet den Fehler.",
    "Das Sprachmodell",
  ],
  [
    "de",
    "Die Sprachmodelle erkennt die Entitäten.",
    "Die Sprachmodelle erkennen die Entitäten.",
    "Die Sprachmodelle",
  ],
  [
    "de",
    "Der Klassifikator erkennen die Entität.",
    "Der Klassifikator erkennt die Entität.",
    "Der Klassifikator",
  ],
  [
    "de",
    "Die Parser erkennt die Fehler.",
    "Die Parser erkennen die Fehler.",
    "Die Parser",
  ],
  [
    "de",
    "Die Programme erkennt die Konflikte.",
    "Die Programme erkennen die Konflikte.",
    "Die Programme",
  ],
  [
    "de",
    "Die Forschungsfragen beschreibt den Ansatz.",
    "Die Forschungsfragen beschreiben den Ansatz.",
    "Die Forschungsfragen",
  ],
] as const) {
  test("technical noun phrase: " + draft, () => {
    const report = review(draft, lang);
    expect(report.verdict).toBe("not_assessed");
    expect(report.correction).toBe(corrected);
    expect(
      grammarGraph(draft, lang)[0]?.nodes.find((n) => n.role === "subject")
        ?.surface,
    ).toBe(subject);
    expect(review(corrected, lang).correction).toBeNull();
  });
}
test("do not guess a technical compound or silently swap its head", () => {
  for (const draft of [
    "The language model and the parser identify entities.",
    "The language model outputs identify the problem.",
    "The research team review the results.",
    "The knowledge graph data show conflicts.",
  ]) {
    expect(review(draft, "en").correction).toBeNull();
  }
  expect(
    compatibleGrammarEdit(
      "The language model detect the conflict.",
      "The knowledge graph detects the conflict.",
      "en",
    ),
  ).toBe(false);
  expect(
    review("Die Entitäten erkennt das Sprachmodell.", "de").correction,
  ).toBeNull();
});
for (const language of ["en", "de"] as const) {
  describe(language + " graph evidence in free writing", () => {
    for (const [draft, expected] of repairs[language])
      test(draft, () => {
        const report = review(draft, language);
        expect(report.correction).toBe(expected);
        expect(report.verdict).toBe("not_assessed");
        expect(report.points.length).toBeGreaterThan(0);
        expect(report.graphRelations?.length).toBeGreaterThan(0);
        expect(report.example).toBeTruthy();
        expect(report.example).not.toBe(expected);
        expect(report.exampleMeaningFa).toMatch(/\p{Script=Arabic}/u);
        expect(renderCorrectionFeedback(report)).toContain(
          "data-graph-relations",
        );
        expect(review(expected, language).correction).toBeNull();
      });
    for (const text of safe[language])
      test("preserves " + text, () => {
        const result = review(text, language);
        expect(result.correction).toBeNull();
        expect(result.draftHint).toBeUndefined();
        expect(result.verdict).toBe("not_assessed");
      });
  });
}
for (const [original, corrected] of unsafe)
  test("no meaning change: " + corrected, () => {
    const result = resolveWritingEdits(original, [
      { start: 0, end: original.length, replacement: corrected },
    ]);
    expect(result.corrected).toBe(original);
    expect(result.groups.some((x) => x.status === "agreed")).toBe(false);
  });

// The graph must be inspectable independently of the feedback renderer.
// Identical words in separate turns must not be collapsed to one node.
test("every constraint belongs to the same turn and quotes the actual source", () => {
  const text = "👋. I can explain the graph. I cannot explains the graph.";
  const clauses = grammarGraph(text, "en");
  expect(clauses.map((c) => c.status)).toEqual(["compatible", "conflict"]);
  const ids = new Set<string>();
  for (const c of clauses) {
    const here = new Set(c.nodes.map((n) => n.id));
    for (const n of c.nodes) {
      expect(ids.has(n.id)).toBe(false);
      ids.add(n.id);
      expect(text.slice(n.start, n.end)).toBe(n.surface);
    }
    for (const e of c.edges) {
      expect(here.has(e.from) && here.has(e.to)).toBe(true);
    }
  }
  expect(clauses[1]?.edges.find((e) => e.relation === "modal")?.outcome).toBe(
    "conflict",
  );
  expect(clauses[1]?.revision).toBe("I cannot explain the graph");
});
test("no unique person reading means no change", () => {
  expect(grammarGraph("Sie prüfst die Daten.", "de")[0]?.status).toBe(
    "uncertain",
  );
  expect(review("Sie prüfst die Daten.", "de").correction).toBeNull();
  for (const x of ["Sie prüfen die Daten.", "Sie prüft die Daten."])
    expect(grammarGraph(x, "de")[0]?.status).toBe("compatible");
});
test("the draft chooses an example without borrowing names or changing the verdict", () => {
  const academic = review("Can I presents my thesis?", "en");
  const everyday = review("I can call she.", "en");
  expect(academic.example).not.toBe(everyday.example);
  expect(academic.nextExercise).toMatch(/\p{Script=Arabic}/u);
  expect(academic.verdict).toBe("not_assessed");
  expect(academic.example).toMatch(/source|date|thesis|claim|knowledge|graph/i);
  const ai = buildCorrectionFeedback({
    language: "de",
    source: "ai",
    response: "Ich kann den Graphen nicht erklären.",
    correction: "Ich kann den Graphen erklären.",
    feedback: "Invented message",
    verdict: "not_assessed",
  });
  expect(ai.correction).toBeNull();
  expect(renderCorrectionFeedback(ai)).not.toContain("Invented message");
});
for (const [lang, draft] of [
  ["en", "My supervisor read the thesis."],
  ["en", "She read my report."],
  ["en", "Tomorrow can I present the results?"],
  ["en", "Can you explain the graph?"],
  ["en", "He can’t present the results."],
  ["de", "Mein Betreuer liest die Arbeit."],
  ["de", "Ich kann dir bitte helfen."],
  ["de", "Ich prüfe die Graphen."],
  ["de", "Ich kann die Ergebnisse heute präsentieren."],
] as const)
  test("does not flatten another valid reading of " + draft, () =>
    expect(review(draft, lang).correction).toBeNull(),
  );
for (const [lang, draft, expected] of [
  [
    "en",
    "The model identify the conflict.",
    "The model identifies the conflict.",
  ],
  [
    "de",
    "Ich muss den Wissensgraph erklären.",
    "Ich muss den Wissensgraphen erklären.",
  ],
  [
    "en",
    "Can you please explain the algorithm?",
    "Can you please explain the algorithm?",
  ],
  ["en", "She can’t explains the method.", "She can’t explain the method."],
  ["de", "Ich muss die Graphen prüfe.", "Ich muss die Graphen prüfen."],
] as const)
  test("inflection and written evidence " + draft, () =>
    expect(review(draft, lang).correction).toBe(
      draft === expected ? null : expected,
    ),
  );
for (const text of [
  "Du löst das Problem.",
  "Ich finde die Fehler.",
  "Ich erkenne meine Fehler.",
  "Ich prüfe die Betreuer.",
  "Wir besprechen die Treffen.",
  "Wir untersuchen die Verfahren.",
  "Das Ergebnis erklärt der Algorithmus.",
  "Die Ergebnisse erklärt der Professor.",
  "Das Modell erklären die Ergebnisse.",
  "Ich kann den Graphen erklären.",
  "Wir können die Wissensgraphen vergleichen.",
])
  test("another grammatical reading remains possible " + text, () =>
    expect(review(text, "de").correction).toBeNull(),
  );
test("an unrelated error never becomes an example for recall", () => {
  const mixed = review("The model detect the conflict. She are here.", "en");
  expect(mixed.correction).not.toBe(
    "The model detects the conflict. She are here.",
  );
  expect(
    review("The model detects the conflict. I am agree.", "en").correction,
  ).toBe("The model detects the conflict. I agree.");
});

test("an AI pass does not erase the local conflict", () => {
  const r = buildCorrectionFeedback({
    language: "en",
    response: "Can you explains the algorithm?",
    source: "ai",
    verdict: "pass",
    correction: "Can you explains the algorithm?",
  });
  expect(r.verdict).toBe("not_assessed");
  expect(r.correction).toBe("Can you explain the algorithm?");
});
test("preserve polarity, speaker and question intent even with an adjunct", () => {
  for (const [a, b] of [
    [
      "I cannot explain the algorithm today.",
      "I can explain the algorithm today.",
    ],
    [
      "Ich kann den Graphen heute nicht erklären.",
      "Ich kann den Graphen heute erklären.",
    ],
    [
      "I can explain the algorithm to my supervisor.",
      "She can explain the algorithm to my supervisor.",
    ],
    ["I can explain the graph.", "I can explain the graph?"],
    ["Kann ich den Graphen erklären?", "Kann ich den Graphen erklären."],
    [
      "We can’t explain the algorithm today.",
      "We can explain the algorithm today.",
    ],
    [
      "Heute kann ich den Graphen nicht erklären.",
      "Heute kann ich den Graphen erklären.",
    ],
  ] as const)
    expect(compatibleGrammarEdit(a, b)).toBe(false);
});

test("object-first alternatives do not disappear behind a fronted adverb", () => {
  for (const draft of [
    "Heute erklärt das Modell der Professor.",
    "Wie erklärt die Methode der Professor?",
    "Ich glaube, dass das Modell der Professor erklärt.",
  ])
    expect(review(draft, "de").correction).toBeNull();
});
test("weak noun endings must survive simultaneous verb repairs", () => {
  expect(review("Ich möchte den Kollege finde.", "de").correction).toBe(
    "Ich möchte den Kollegen finden.",
  );
  expect(review("Ich kann der Kollege finden.", "de").correction).toBe(
    "Ich kann den Kollegen finden.",
  );
  expect(review("Ich kann den Kollegen finden.", "de").correction).toBeNull();
});

for (const [lang, draft] of [
  ["en", "When I can present my thesis."],
  ["de", "Wie ich das Modell teste."],
  ["de", "Wie ich den Algorithmus erklären kann."],
  ["en", "How I can explain the method."],
] as const) {
  test("a heading is not a request for inversion " + draft, () =>
    expect(review(draft, lang).correction).toBeNull(),
  );
}
for (const [lang, draft, answer, rule] of [
  [
    "en",
    "How I can explain the method?",
    "How can I explain the method?",
    "before the subject",
  ],
  [
    "de",
    "Wie ich das Modell teste?",
    "Wie teste ich das Modell?",
    "vor dem Subjekt",
  ],
] as const) {
  test("a direct question has its own explanation " + draft, () => {
    const r = buildCorrectionFeedback({
      language: lang,
      response: draft,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage: lang,
    });
    expect(r.correction).toBe(answer);
    expect(r.points[0]?.explanation).toContain(rule);
  });
}
