import { describe, expect, it } from "bun:test";

import {
  analyzeClosedAnswer,
  applyLanguageToolMatches,
  detectAnswerLanguage,
  evaluateAnswer,
  getTaskIssues,
  targetEvidencePresent,
} from "./evaluation";

const perfekt = {
  title: "Perfekt",
  rule: "haben oder sein + Partizip II",
  examples: ["Ich bin nach Berlin gefahren."],
} as const;

describe("R35: German edits share the original answer as their reference", () => {
  const grammar = {
    title: "Modalverben",
    rule: "Infinitiv",
    examples: ["Ich kann den Fehler suchen."],
  };
  const text = "Ich kann den Fehler sucht.";
  const edit = (value: string, offset = 20, length = 5) => ({
    offset,
    length,
    replacements: [{ value }],
  });
  const run = (matches: Parameters<typeof applyLanguageToolMatches>[1]) =>
    evaluateAnswer(text, grammar, "free", { online: true, matches });

  it("does not promote either side of a conflict to a correction or a grade", () => {
    const report = run([{ ...edit("suchte"), message: "Schreibe suchte!" }]);
    expect(report).toMatchObject({
      original: text,
      corrected: text,
      changed: false,
      verified: false,
      ok: false,
      practiceReady: false,
      accuracyScore: null,
      matches: [],
    });
    expect(report.issues).toHaveLength(1);
    expect(report.issues[0]?.message).toContain("widersprechen");
    expect(report.issues[0]?.suggestion).toBeUndefined();
    expect(JSON.stringify(report.issues)).not.toContain("suchte");
    expect(JSON.stringify(report.issues)).not.toContain("suchen");
  });
  it("withholds the edit if the provider cited an earlier answer", () => {
    const current = "Ich kann den Fehler suchen.";
    for (const context of [
      { text: "Ich kann den Fehler finden.", offset: 20, length: 6 },
      { text: "suchen", offset: 1, length: 6 },
      { text: "suchen", offset: 0 },
      { text: "finden" },
    ]) {
      const result = evaluateAnswer(current, grammar, "free", {
        online: true,
        matches: [{ ...edit("suchte", 20, 6), context }],
      });
      expect(result.corrected).toBe(current);
      expect(result.verified).toBe(false);
      expect(result.accuracyScore).toBeNull();
    }
    expect(
      run([
        {
          ...edit("suchen"),
          context: { text: "Fehler sucht.", offset: 7, length: 5 },
        },
      ]).corrected,
    ).toBe(current);
  });
  it("rejects a lone suggestion that introduces a local modal error", () => {
    const original = "Ich kann den Fehler suchen.";
    const result = evaluateAnswer(original, grammar, "free", {
      online: true,
      matches: [edit("sucht", 20, 6)],
    });
    expect(result.corrected).toBe(original);
    expect(result.matches).toEqual([]);
    expect(result.verified).toBe(false);
    expect(result.accuracyScore).toBeNull();
  });
  it("never downgrades an incomplete or disputed short answer to a simple language hint", () => {
    for (const provider of [
      { online: false, matches: [], incomplete: true },
      { online: true, matches: [edit("Hof", 0, 5), edit("Hotels", 0, 5)] },
    ]) {
      const result = evaluateAnswer("Hotel", grammar, "review", provider);
      expect(result.accuracyScore).toBeNull();
      expect(result.issues[0]?.type).toBe("Prüfung offen");
    }
  });
  it("keeps a safe edit without transplanting its old error into another sentence", () => {
    const source = "Ich kann den Fehler sucht. Ich kann den Fehler suchen.";
    const report = evaluateAnswer(source, grammar, "free", {
      online: true,
      matches: [edit("sucht", source.indexOf("suchen"), 6)],
    });
    expect(report.corrected).toBe(
      "Ich kann den Fehler suchen. Ich kann den Fehler suchen.",
    );
    expect(report.verified).toBe(false);
    expect(report.accuracyScore).toBeNull();
    expect(report.matches).toEqual([]);
  });
  it("counts agreement once even if two providers selected different spans", () => {
    const local = run([]);
    for (const match of [edit("suchen"), edit("Fehler suchen", 13, 12)]) {
      const report = run([match, match]);
      expect(report.corrected).toBe("Ich kann den Fehler suchen.");
      expect(report.issues).toEqual(local.issues);
      expect(report.matches.length).toBeLessThanOrEqual(1);
      expect(report.accuracyScore).toBe(local.accuracyScore);
      expect(report.ok).toBe(false);
    }
  });
  it("keeps disjoint changes and suppresses conflicting raw suggestions", () => {
    const spelling = edit("heute", 36, 6);
    const report = evaluateAnswer(
      text + " Ich habe heutte Zeit.",
      grammar,
      "free",
      { online: true, matches: [edit("suchte"), edit("suchen"), spelling] },
    );
    expect(report.corrected).toBe(text + " Ich habe heute Zeit.");
    expect(report.matches).toEqual([spelling]);
    expect(report.issues).toHaveLength(2);
    expect(report.verified).toBe(false);
    expect(report.accuracyScore).toBeNull();
  });
  it("never applies a stale provider suggestion while offline", () => {
    const report = evaluateAnswer(text, grammar, "free", {
      online: false,
      matches: [edit("suchte")],
    });
    expect(report.verified).toBe(false);
    expect(report.corrected).toBe("Ich kann den Fehler suchen.");
    expect(report.matches).toHaveLength(0);
    expect(report.issues).toHaveLength(1);
  });
  it("does not convert a missing match list into an empty, successful check", () => {
    const report = evaluateAnswer(
      "Ich kann den Fehler finden.",
      grammar,
      "free",
      {
        online: true,
        // Simulate an untyped response crossing the runtime boundary.
        matches: null as unknown as Parameters<
          typeof applyLanguageToolMatches
        >[1],
      },
    );
    expect(report.verified).toBe(false);
    expect(report.ok).toBe(false);
    expect(report.accuracyScore).toBeNull();
    expect(report.practiceReady).toBe(false);
  });
  it("resolves shuffled replacements and duplicate spans without offset drift", () => {
    const source = "Ich geht heutte.";
    const earlier = edit("gehe", 4, 4);
    const later = edit("heute", 9, 6);
    expect(applyLanguageToolMatches(source, [later, earlier, later])).toBe(
      "Ich gehe heute.",
    );
    expect(
      applyLanguageToolMatches(text, [edit("suchen"), edit("suchte")]),
    ).toBe(text);
  });
  it("keeps the original if alternatives disagree, a match is stale or no edit is known", () => {
    for (const match of [
      {
        offset: 20,
        length: 5,
        replacements: [{ value: "suchen" }, { value: "suchte" }],
      },
      { offset: 20, length: 5 },
      edit("X", -1),
      edit("X", 100),
      edit("X", 1.3),
    ]) {
      const report = evaluateAnswer(
        "Ich kann den Fehler finden.",
        grammar,
        "free",
        { online: true, matches: [match] },
      );
      expect(report.corrected).toBe(report.original);
      expect(report.issues[0]?.suggestion).toBeUndefined();
      expect(report.verified).toBe(false);
      expect(report.accuracyScore).toBeNull();
      expect(report.practiceReady).toBe(false);
    }
  });
  it("keeps a disputed auxiliary out of the target fallback and counts its offline evidence once", () => {
    const report = evaluateAnswer(
      "Ich habe nach Berlin gegangen.",
      perfekt,
      "free",
      { online: true, matches: [edit("wurde", 4, 4)] },
    );
    expect(report.corrected).toBe(report.original);
    expect(report.issues).toHaveLength(1);
    expect(report.issues[0]?.suggestion).toBeUndefined();
    expect(report.targetHit).toBe(false);
    expect(report.ok).toBe(false);
    const offline = evaluateAnswer("Ich habe gegangen.", perfekt, "free", {
      online: false,
      matches: [],
    });
    expect(offline.corrected).toBe("Ich bin gegangen.");
    expect(offline.issues.filter((issue) => issue.suggestion)).toHaveLength(1);
  });
});

describe("answer language and orthography boundaries", () => {
  it("W09 punctuation and Persian digits do not turn German letters into another script", () => {
    expect(detectAnswerLanguage("Ich lerne heute؛ wir üben ۲ Sätze؟")).toBe(
      "de",
    );
    expect(detectAnswerLanguage("Ich lerne فارسی")).toBe("other");
  });
  it.each([
    "Hello my friend",
    "Bonjour tout le monde",
    "Hola amigo",
    "Alex",
    "Hotel",
    "quux blorp",
    "A hat costs money.",
  ])("does not assume arbitrary Latin input is German: %s", (text) =>
    expect(detectAnswerLanguage(text)).not.toBe("de"),
  );

  it.each([
    "Ich arbeite mit einer erfahrenen Kollegin.",
    "Gestern hat er das Fenster geöffnet.",
    "Obwohl es regnet, gehen wir spazieren.",
    "Der Bericht muss geprüft werden.",
    "Könnten Sie mir bitte helfen?",
  ])("recognises German evidence across constructions: %s", (text) => {
    expect(detectAnswerLanguage(text)).toBe("de");
  });

  it("keeps mixed and unknown language unassessed even if the provider reports no errors", () => {
    for (const text of [
      "Hotel",
      "Bonjour tout le monde",
      "Ich have the book.",
      "A hat costs money.",
    ]) {
      const report = evaluateAnswer(text, perfekt, "free", {
        matches: [],
        online: true,
      });
      expect(report).toMatchObject({
        status: "language_uncertain",
        answerLanguage: "other",
        accuracyScore: null,
        verified: false,
        ok: false,
        targetHit: false,
      });
      expect(
        report.issues.some(
          (issue) => issue.category === "wrong_output_language",
        ),
      ).toBe(false);
    }
  });

  it("uses authored closed alternatives to assess short ambiguous forms", () => {
    for (const answer of ["Hotel", "Danke", "geöffnet", "Berlin"]) {
      expect(analyzeClosedAnswer(answer, answer)).toMatchObject({
        correct: true,
        status: "correct",
      });
    }
    expect(analyzeClosedAnswer("Morgen", "Heute", ["Morgen"]).correct).toBe(
      true,
    );
    expect(analyzeClosedAnswer("Hotel", "Bahnhof")).toMatchObject({
      correct: null,
      status: "language_uncertain",
    });
  });

  it.each([
    ["Ich lese ein buch.", "Ich lese ein Buch."],
    ["Wir helfen ihnen.", "Wir helfen Ihnen."],
    ["das Lernen macht Spaß.", "Das Lernen macht Spaß."],
    ["Sie kommt?", "Sie kommt."],
    ["Ich weiß dass er kommt.", "Ich weiß, dass er kommt."],
    ["Bist du bereit?.", "Bist du bereit?"],
    ["Du bist bereit!.", "Du bist bereit!"],
    ["Du bist bereit...", "Du bist bereit."],
    ["Du bist bereit. .", "Du bist bereit."],
    ["Du bist bereit... .", "Du bist bereit..."],
  ])("preserves meaningful orthography: %s", (answer, expected) => {
    expect(analyzeClosedAnswer(answer, expected).correct).toBe(false);
  });

  it("allows whitespace, canonical Unicode and an optional final full stop", () => {
    expect(
      analyzeClosedAnswer("  Die  Tu\u0308r ist offen  ", "Die Tür ist offen.")
        .correct,
    ).toBe(true);
    for (const expected of [
      "Bist du bereit?",
      "Du bist bereit!",
      "Du bist bereit...",
    ]) {
      expect(analyzeClosedAnswer(expected, expected).correct).toBe(true);
    }
  });
});

describe("legacy-compatible evaluator", () => {
  it("detects Persian before attempting German grammar evaluation", () => {
    expect(detectAnswerLanguage("یه سوپرمارکت سر خیابون ما هست")).toBe("fa");
    const result = analyzeClosedAnswer(
      "یه سوپرمارکت سر خیابون ما هست",
      "In meiner Straße gibt es einen Supermarkt.",
    );

    expect(result.status).toBe("wrong_language");
    expect(result.issues[0]?.category).toBe("wrong_output_language");
  });

  it("isolates the Dativ error in the es gibt example", () => {
    const result = analyzeClosedAnswer(
      "In meine Straße gibt es einen Supermarkt.",
      "In meiner Straße gibt es einen Supermarkt.",
    );

    expect(result.status).toBe("nearly_correct");
    expect(result.corrected).toBe("In meiner Straße gibt es einen Supermarkt.");
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]).toMatchObject({
      category: "wrong_case",
      userText: "In meine Straße",
      correctedText: "In meiner Straße",
      hint: "die Straße → in meiner Straße",
    });
  });

  it("accepts canonical and valid reordered answers", () => {
    const expected = "In meiner Straße gibt es einen Supermarkt.";
    expect(analyzeClosedAnswer(expected, expected).correct).toBe(true);
    expect(
      analyzeClosedAnswer(
        "Es gibt einen Supermarkt in meiner Straße.",
        expected,
        ["Es gibt einen Supermarkt in meiner Straße."],
      ).correct,
    ).toBe(true);
  });

  it("explains the masculine Akkusativ article correction", () => {
    const result = analyzeClosedAnswer(
      "Ich sehe der Mann.",
      "Ich sehe den Mann.",
    );

    expect(result.status).toBe("nearly_correct");
    expect(result.corrected).toBe("Ich sehe den Mann.");
    expect(result.issues[0]).toMatchObject({
      category: "wrong_case",
      correctedText: "den Mann",
    });
  });

  it("explains geben as Dativ recipient plus Akkusativ object", () => {
    const result = analyzeClosedAnswer(
      "Ich gebe der Mann dem Buch.",
      "Ich gebe dem Mann das Buch.",
    );

    expect(result.status).toBe("nearly_correct");
    expect(result.issues[0]).toMatchObject({
      category: "wrong_case",
      userText: "der Mann dem Buch",
      correctedText: "dem Mann das Buch",
      hint: "der Mann → dem Mann; dem Buch → das Buch",
    });
  });

  it("akzeptiert eine kurze direkte Perfekt-Antwort ohne kopierte Aufgabenwörter", () => {
    const report = evaluateAnswer(
      "Ich habe heute gearbeitet.",
      {
        title: "Perfekt",
        rule: "Bilde das Perfekt mit haben oder sein und dem Partizip II.",
        examples: ["Ich habe heute gearbeitet."],
      },
      "sentences",
      { matches: [], online: false },
      "Berichte über eine abgeschlossene Handlung aus deinem Alltag.",
    );

    expect(report.practiceReady).toBe(true);
    expect(report.relevant).toBe(true);
  });
  it("detects target evidence for Perfekt", () => {
    expect(
      targetEvidencePresent("Ich bin nach Berlin gefahren.", perfekt),
    ).toBe(true);
    expect(targetEvidencePresent("Ich fahre nach Berlin.", perfekt)).toBe(
      false,
    );
  });

  it("rejects duplicate three-sentence production", () => {
    const issues = getTaskIssues(
      "Ich bin gefahren. Ich bin gefahren. Ich bin gefahren.",
      perfekt,
      "sentences",
    );

    expect(issues.some((issue) => issue.type === "Aufgabe")).toBe(true);
  });

  it("cannot pass when LanguageTool is unavailable", () => {
    const result = evaluateAnswer(
      "Ich bin nach Berlin gefahren.",
      perfekt,
      "free",
      {
        matches: [],
        online: false,
        networkError: "offline",
      },
    );

    expect(result.ok).toBe(false);
    expect(result.practiceReady).toBe(true);
    expect(result.verified).toBe(false);
    expect(result.networkError).toBe("offline");
  });

  it("rejects repeated filler as unrelated production", () => {
    const result = evaluateAnswer(
      "bin bin bin bin bin bin gefahren",
      perfekt,
      "free",
      { matches: [], online: true },
      "Erkläre eine Reise nach Berlin.",
    );

    expect(result.relevant).toBe(false);
    expect(result.practiceReady).toBe(false);
    expect(result.issues.some((issue) => issue.type === "Aufgabenbezug")).toBe(
      true,
    );
  });

  it("repairs the wrong Perfekt auxiliary deterministically", () => {
    const result = evaluateAnswer(
      "Ich habe nach Berlin gegangen.",
      perfekt,
      "free",
      { matches: [], online: true },
    );

    expect(result.ok).toBe(false);
    expect(result.corrected).toBe("Ich bin nach Berlin gegangen.");
    expect(result.issues.some((issue) => issue.type === "Zielgrammatik")).toBe(
      true,
    );
    expect(result.issues[0]?.errorClass).toBe("auxiliary");
    expect(result.nextAction).toBe("repair");
    expect(result.accuracyScore).toBeLessThan(100);
  });
});
