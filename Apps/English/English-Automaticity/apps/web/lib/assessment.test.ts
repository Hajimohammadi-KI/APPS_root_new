import { describe, expect, test } from "bun:test";
import { normalizeAppState } from "@/features/store/app-store";
import { evaluateResponse } from "@/lib/assessment";
import { assessLessonOutput } from "@/lib/lesson-output-assessment";
import { buildAttemptVerticalSlice } from "@automaticity/learning-core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AssessmentSummary } from "@/features/components/assessment-summary";

const modalGrammar = {
  title: "Modal verbs",
  rule: "Use a modal verb before the base form.",
  examples: ["I can explain the result."],
};

const presentPerfectGrammar = {
  title: "Present perfect",
  rule: "Use have or has with a past participle for a result connected to now.",
  examples: ["I have just finished the task."],
};

describe("practice and mastery assessment", () => {
  test("W09 wrong output language cannot pass through a custom target pattern", async () => {
    const result = await evaluateResponse(
      "Ich kann heute mit dir lernen.",
      { grammar: modalGrammar, patterns: ["kann"], minWords: 3 },
      { ...normalizeAppState(null).settings, onlineFeedback: false },
    );
    expect(result.pass).toBe(false);
    expect(result.masteryEligible).toBe(false);
  });
  test("an exact participle suggestion does not rewrite, pass or promote a learner response", async () => {
    const result = await evaluateResponse(
      "I have went to work.",
      { grammar: presentPerfectGrammar, patterns: ["have"], minWords: 3 },
      { ...normalizeAppState(null).settings, onlineFeedback: false },
    );
    expect(result.online).toBe(false);
    expect(result.changed).toBe(false);
    expect(result.grammarIssues[0]?.replacements).toEqual([{ value: "gone" }]);
    expect(result.pass).toBe(false);
    expect(result.masteryEligible).toBe(false);
    expect(result.checkReasons.grammar).toContain("past participle");
  });
  test("offline grammar issues without replacements block an otherwise eligible response", async () => {
    const result = await evaluateResponse(
      "I have walk to work.",
      { grammar: presentPerfectGrammar, patterns: ["have"], minWords: 3 },
      { ...normalizeAppState(null).settings, onlineFeedback: false },
    );
    expect(result.online).toBe(false);
    expect(result.changed).toBe(false);
    expect(result.targetUses).toBe(1);
    expect(result.complete).toBe(true);
    expect(result.relevant).toBe(true);
    expect(result.grammarIssues[0]?.replacements).toEqual([]);
    expect(result.pass).toBe(false);
    expect(result.masteryEligible).toBe(false);
    expect(result.checkReasons.grammar).toContain("past participle");
  });
  test("recognizes am, is, and are as the verb-be target", async () => {
    const settings = normalizeAppState(null).settings;
    const result = await evaluateResponse(
      "Today my normal activity with a friend is a long conversation.",
      {
        grammar: {
          title: "Verb be: am/is/are",
          rule: "Use be to identify, describe, locate, and state age or condition.",
          examples: ["I am a student.", "She is tired."],
        },
        minWords: 3,
        requiredTargetUses: 1,
        taskPrompt:
          "Write one complete sentence about a normal activity today.",
      },
      { ...settings, onlineFeedback: false },
    );

    expect(result.targetUses).toBe(1);
    expect(result.relevant).toBe(true);
  });

  test("accepts a short direct answer without copied prompt words", async () => {
    const settings = normalizeAppState(null).settings;
    const result = await evaluateResponse(
      "I am tired.",
      {
        grammar: {
          title: "Verb be: am/is/are",
          rule: "Use be to identify, describe, locate, and state age or condition.",
          examples: ["I am a student.", "She is tired."],
        },
        minWords: 3,
        requiredTargetUses: 1,
        taskPrompt:
          "Write one complete sentence about a normal activity today.",
      },
      { ...settings, onlineFeedback: false },
    );

    expect(result.pass).toBe(true);
    expect(result.relevant).toBe(true);
  });

  test("allows sound offline practice without granting mastery evidence", async () => {
    const settings = normalizeAppState(null).settings;
    const result = await evaluateResponse(
      "I can explain the result clearly.",
      {
        grammar: modalGrammar,
        minWords: 5,
        requiredTargetUses: 1,
        taskPrompt: "Explain the result with a modal verb.",
      },
      { ...settings, onlineFeedback: false },
    );

    expect(result.pass).toBe(true);
    expect(result.masteryEligible).toBe(false);
    expect(result.relevant).toBe(true);
  });

  test("rejects repeated filler even when it contains the target form", async () => {
    const settings = normalizeAppState(null).settings;
    const result = await evaluateResponse(
      "can can can can can can",
      {
        grammar: modalGrammar,
        minWords: 5,
        requiredTargetUses: 1,
        taskPrompt: "Explain the result with a modal verb.",
      },
      { ...settings, onlineFeedback: false },
    );

    expect(result.pass).toBe(false);
    expect(result.relevant).toBe(false);
  });

  test("rejects and repairs malformed Present Perfect even when LanguageTool reports no matches", async () => {
    const settings = normalizeAppState(null).settings;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          original: "I have not still an activity same hiking tried.",
          corrected: "I have not still an activity same hiking tried.",
          changed: false,
          online: true,
          matches: [],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      )) as unknown as typeof fetch;

    try {
      const result = await evaluateResponse(
        "I have not still an activity same hiking tried.",
        {
          grammar: presentPerfectGrammar,
          minWords: 3,
          requiredTargetUses: 1,
          taskPrompt:
            "At home, explain a recent result that is visible now, such as finishing a task.",
          inputMode: "written",
        },
        { ...settings, onlineFeedback: true },
      );

      expect(result.online).toBe(true);
      expect(result.pass).toBe(false);
      expect(result.grammarIssues.length).toBeGreaterThan(0);
      expect(result.targetUses).toBe(0);
      expect(result.relevant).toBe(false);
      expect(result.corrected).toBe(
        "I still have not tried the same hiking activity.",
      );
      expect(result.checkReasons.target).toContain("have/has");
      expect(result.taskExample).toContain("have just finished");
      expect(result.conversationFeedback.partB.pronunciation_score).toBeNull();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("recognizes a valid negative Present Perfect form", async () => {
    const settings = normalizeAppState(null).settings;
    const result = await evaluateResponse(
      "I still have not finished the task, so no result is visible.",
      {
        grammar: presentPerfectGrammar,
        minWords: 3,
        requiredTargetUses: 1,
        taskPrompt: "Explain a recent result that is visible now.",
      },
      { ...settings, onlineFeedback: false },
    );

    expect(result.targetUses).toBe(1);
    expect(result.relevant).toBe(true);
  });
});

describe("assessment API response validation", () => {
  const text = "I can explain the result clearly.";
  const valid = {
    original: text,
    corrected: text,
    changed: false,
    online: true,
    matches: [],
  };
  const invalidPayloads: Array<[string, unknown]> = [
    ["partial evaluation", { ...valid, warnings: { incompleteResults: true } }],
    [
      "malformed completion flag",
      { ...valid, warnings: { incompleteResults: "false" } },
    ],
    ["missing matches", { ...valid, matches: undefined }],
    ["null matches", { ...valid, matches: null }],
    ["non-array matches", { ...valid, matches: {} }],
    ["null match", { ...valid, matches: [null] }],
    [
      "invalid replacement",
      {
        ...valid,
        matches: [
          {
            message: "test",
            offset: 0,
            length: 1,
            replacements: [{ value: 5 }],
          },
        ],
      },
    ],
    [
      "out-of-bounds diagnostic",
      {
        ...valid,
        matches: [
          { message: "test", offset: 1000, length: 1, replacements: [] },
        ],
      },
    ],
    [
      "negative offset",
      {
        ...valid,
        matches: [{ message: "test", offset: -1, length: 1, replacements: [] }],
      },
    ],
    [
      "fractional length",
      {
        ...valid,
        matches: [
          { message: "test", offset: 0, length: 0.5, replacements: [] },
        ],
      },
    ],
    [
      "overlapping edits",
      {
        ...valid,
        matches: [
          {
            message: "test",
            offset: 0,
            length: 5,
            replacements: [{ value: "We" }],
          },
          {
            message: "test",
            offset: 2,
            length: 3,
            replacements: [{ value: "may" }],
          },
        ],
      },
    ],
    [
      "invalid context",
      {
        ...valid,
        matches: [
          {
            message: "test",
            offset: 0,
            length: 1,
            replacements: [],
            context: { text: "I", offset: 0, length: 2 },
          },
        ],
      },
    ],
    [
      "invalid category",
      {
        ...valid,
        matches: [
          {
            message: "test",
            offset: 0,
            length: 1,
            replacements: [],
            rule: { id: "TEST", category: { name: 5 } },
          },
        ],
      },
    ],
    ["non-boolean online", { ...valid, online: "true" }],
    ["different source", { ...valid, original: "Another response." }],
    [
      "inconsistent correction",
      { ...valid, corrected: "Another response.", changed: true },
    ],
    ["inconsistent change flag", { ...valid, changed: true }],
  ];

  for (const [name, payload] of [
    ["valid empty matches", valid],
    ...invalidPayloads,
  ] as Array<[string, unknown]>) {
    test(`${name} cannot silently change assessment trust`, async () => {
      const originalFetch = globalThis.fetch;
      globalThis.fetch = (async () =>
        Response.json(payload)) as unknown as typeof fetch;
      try {
        const result = await evaluateResponse(
          text,
          { grammar: modalGrammar },
          {
            ...normalizeAppState(null).settings,
            onlineFeedback: true,
          },
        );
        expect(result.online).toBe(name === "valid empty matches");
        expect(result.masteryEligible).toBe(name === "valid empty matches");
        expect(result.pass).toBe(name === "valid empty matches");
        if (name !== "valid empty matches")
          expect(result.error).toContain("Invalid assessment API response");
      } finally {
        globalThis.fetch = originalFetch;
      }
    });
  }

  test("W06 RED lesson assessment sends the learner's spelling variant", async () => {
    const originalFetch = globalThis.fetch;
    const sent: unknown[] = [];
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body)));
      return Response.json(valid);
    }) as unknown as typeof fetch;
    try {
      const settings = normalizeAppState(null).settings;
      for (const englishVariant of ["en-GB", "en-US"] as const)
        await evaluateResponse(
          text,
          { grammar: modalGrammar },
          { ...settings, onlineFeedback: true, englishVariant },
        );
      expect(
        sent.map((body) => (body as { language: string }).language),
      ).toEqual(["en-GB", "en-US"]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("accepts a valid correction and retains the original error evidence", async () => {
    const originalFetch = globalThis.fetch;
    const original = "  I can explains it.  ";
    globalThis.fetch = (async () =>
      Response.json({
        original,
        corrected: "  I can explain it.  ",
        changed: true,
        online: true,
        matches: [
          {
            message: "Use the base form after can.",
            offset: 8,
            length: 8,
            replacements: [{ value: "explain" }],
            rule: { id: "MODAL_BASE" },
          },
        ],
      })) as unknown as typeof fetch;
    try {
      const result = await evaluateResponse(
        original,
        { grammar: modalGrammar },
        {
          ...normalizeAppState(null).settings,
          onlineFeedback: true,
        },
      );
      expect(result.online).toBe(true);
      expect(result.corrected).toBe("  I can explain it.  ");
      expect(result.grammarIssues).toHaveLength(1);
      expect(result.masteryEligible).toBe(false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("invalid JSON falls back to practice without mastery eligibility", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response("{broken")) as unknown as typeof fetch;
    try {
      const result = await evaluateResponse(
        text,
        { grammar: modalGrammar },
        {
          ...normalizeAppState(null).settings,
          onlineFeedback: true,
        },
      );
      expect(result.online).toBe(false);
      expect(result.masteryEligible).toBe(false);
      expect(result.error).toContain("Online evaluation failed");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("times out unavailable API requests without granting mastery", async () => {
    const originalFetch = globalThis.fetch;
    const originalSetTimeout = globalThis.setTimeout;
    let requestedTimeout = 0;
    globalThis.setTimeout = ((callback: () => void, delay: number) => {
      requestedTimeout = delay;
      return originalSetTimeout(callback, 1);
    }) as typeof setTimeout;
    globalThis.fetch = ((_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener(
          "abort",
          () => reject(new DOMException("Aborted", "AbortError")),
          { once: true },
        );
      })) as typeof fetch;
    try {
      const result = await evaluateResponse(
        text,
        { grammar: modalGrammar },
        {
          ...normalizeAppState(null).settings,
          onlineFeedback: true,
        },
      );
      expect(result.online).toBe(false);
      expect(result.masteryEligible).toBe(false);
      expect(requestedTimeout).toBe(15_000);
    } finally {
      globalThis.fetch = originalFetch;
      globalThis.setTimeout = originalSetTimeout;
    }
  });
});

describe("R35 conflict-aware English assessment", () => {
  for (const grammar of [modalGrammar, presentPerfectGrammar]) {
    test(
      grammar.title +
        " missing targets and length prompts cannot create model answers from disputed drafts",
      async () => {
        const text = "I read it";
        await withProvider(
          text,
          text,
          [
            {
              ...conflict,
              offset: 2,
              length: 4,
              replacements: [{ value: "saw" }, { value: "wrote" }],
            },
          ],
          async () => {
            const lesson = await assessLessonOutput(text, grammar, 2, settings);
            expect(lesson.verified).toBe(false);
            expect(
              lesson.issues.some((issue) => issue.code === "missing_target"),
            ).toBe(true);
            expect(
              lesson.issues.some(
                (issue) => issue.code === "unfinished_sentence",
              ),
            ).toBe(true);
            expect(lesson.issues.every((issue) => issue.corrected === "")).toBe(
              true,
            );
          },
        );
      },
    );
  }
  test("failed online assessments give neither credit nor unsupported praise", async () => {
    const before = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response("", { status: 502 })) as unknown as typeof fetch;
    try {
      const result = await evaluateResponse(
        "I can read it.",
        { grammar: modalGrammar },
        settings,
      );
      expect(result.online).toBe(false);
      expect(result.pass).toBe(false);
      expect(result.masteryEligible).toBe(false);
      expect(result.unresolved).toBe(true);
      expect(result.accuracyScore).toBeNull();
      expect(result.conversationFeedback.partB.grammar_score).toBeNull();
      expect(result.conversationFeedback.partB.word_choice_score).toBeNull();
      expect(result.conversationFeedback.partB.grammar_feedback).not.toContain(
        "strong",
      );
      expect(result.conversationFeedback.grammar.join(" ")).not.toContain(
        "controlled",
      );
      expect(result.conversationFeedback.wordChoice.join(" ")).not.toContain(
        "clear",
      );
      expect(result.checkReasons.grammar).not.toContain("No grammar issue");
    } finally {
      globalThis.fetch = before;
    }
  });
  test("guarded and older mixed previews resolve to the same neutral feedback", async () => {
    const text = "I was afraid from dawn to dusk. The dog went hom.";
    for (const corrected of [
      text,
      text.replace("from", "of"),
      text.replace("from", "of").replace("hom.", "home."),
    ]) {
      await withProvider(
        text,
        corrected,
        [
          {
            ...conflict,
            offset: text.indexOf("from"),
            length: 4,
            replacements: [{ value: "of" }],
          },
          {
            ...conflict,
            offset: text.indexOf("hom"),
            length: 3,
            replacements: [{ value: "home" }, { value: "him" }],
          },
        ],
        async () => {
          const result = await evaluateResponse(
            text,
            { grammar: modalGrammar },
            settings,
          );
          expect(result.online).toBe(true);
          expect(result.corrected).toBe(text);
          expect(result.unresolved).toBe(true);
          expect(result.matches).toHaveLength(2);
          expect(result.matches.every((m) => !m.replacements.length)).toBe(
            true,
          );
          expect(result.correctionReview).toBeNull();
          expect(result.masteryEligible).toBe(false);
        },
      );
    }
  });
  const settings = {
    ...normalizeAppState(null).settings,
    onlineFeedback: true,
  };
  const original = "I can explains it.";
  const conflict = {
    message: "Use explained here.",
    offset: 6,
    length: 8,
    replacements: [{ value: "explained" }],
    rule: { id: "A", category: { id: "GRAMMAR" } },
  };
  // Keep the provider deterministic: these are interface tests, not evidence
  // about the quality of a live grammar service.
  async function withProvider(
    text: string,
    corrected: string,
    matches: unknown[],
    body: () => Promise<void>,
  ) {
    const fetchBefore = globalThis.fetch;
    globalThis.fetch = (async () =>
      Response.json({
        original: text,
        corrected,
        changed: text !== corrected,
        online: true,
        matches,
      })) as unknown as typeof fetch;
    try {
      await body();
    } finally {
      globalThis.fetch = fetchBefore;
    }
  }
  test("a competing modal correction stays undecided in feedback and lesson history", async () => {
    await withProvider(
      original,
      "I can explained it.",
      [conflict],
      async () => {
        const result = await evaluateResponse(
          original,
          { grammar: modalGrammar, patterns: ["can"] },
          settings,
        );
        expect(result.corrected).toBe(original);
        expect(result.changed).toBe(false);
        expect(result.grammarIssues).toHaveLength(1);
        expect(result.grammarIssues[0]?.replacements).toEqual([]);
        expect(result.grammarIssues[0]?.message).toContain("disagree");
        expect(result.correctionReview).toBeNull();
        expect(result.pass).toBe(false);
        expect(result.masteryEligible).toBe(false);
        expect(JSON.stringify(result)).not.toContain("explained");
        const html = renderToStaticMarkup(
          createElement(AssessmentSummary, { result }),
        );
        expect(html).toContain('data-assessment="unassessed"');
        expect(html).not.toContain("Corrected answer");
        const lesson = await assessLessonOutput(
          original,
          modalGrammar,
          1,
          settings,
        );
        expect(lesson.verified).toBe(false);
        expect(lesson.corrected).toBe("");
        expect(lesson.masteryEligible).toBe(false);
        expect(lesson.issues).toHaveLength(1);
        expect(lesson.issues[0]?.corrected).toBe("");
      },
    );
  });
  test("preserve a separate edit while withholding a competing replacement in a wider span", async () => {
    const text = "I can explains itt.";
    await withProvider(
      text,
      "I can explained it.",
      [
        {
          ...conflict,
          offset: 15,
          length: 3,
          message: "Correct the pronoun.",
          replacements: [{ value: "it" }],
        },
        {
          ...conflict,
          offset: 2,
          length: 12,
          replacements: [{ value: "can explained" }],
        },
      ],
      async () => {
        const result = await evaluateResponse(
          text,
          { grammar: modalGrammar },
          settings,
        );
        expect(result.corrected).toBe("I can explains it.");
        expect(result.matches).toHaveLength(2);
        expect(result.correctionReview).toBeNull();
        expect(result.masteryEligible).toBe(false);
      },
    );
  });
  test("equivalent edits on nested spans count once and retain the blocking grammar class", async () => {
    await withProvider(
      original,
      "I can explain it.",
      [
        {
          ...conflict,
          offset: 2,
          length: 12,
          message: "Use the base form.",
          rule: { id: "SPELLING" },
          replacements: [{ value: "can explain" }],
        },
      ],
      async () => {
        const result = await evaluateResponse(
          original,
          { grammar: modalGrammar },
          { ...settings, spellingAffectsMastery: false },
        );
        expect(result.corrected).toBe("I can explain it.");
        expect(result.matches).toHaveLength(1);
        expect(result.grammarIssues).toHaveLength(1);
        expect(result.pass).toBe(false);
      },
    );
  });
  for (const corrected of ["I can record it.", "I can read it."]) {
    test(
      "distinct alternatives never infer intent from order in an old or current provider response: " +
        corrected,
      async () => {
        const text = "I can read it.";
        await withProvider(
          text,
          corrected,
          [
            {
              ...conflict,
              message: "Try record or write.",
              offset: 6,
              length: 4,
              replacements: [{ value: "record" }, { value: "write" }],
            },
          ],
          async () => {
            const result = await evaluateResponse(
              text,
              { grammar: modalGrammar },
              settings,
            );
            expect(result.corrected).toBe(text);
            expect(result.pass).toBe(false);
            expect(result.masteryEligible).toBe(false);
            expect(result.matches[0]?.replacements).toEqual([]);
            expect(result.correctionReview).toBeNull();
          },
        );
      },
    );
  }
  test("stale source evidence cannot authorize a replacement", async () => {
    const text = "I can read it.";
    await withProvider(
      text,
      "I can write it.",
      [
        {
          ...conflict,
          message: "Try write.",
          offset: 6,
          length: 4,
          context: { text: "I can type it.", offset: 6, length: 4 },
          replacements: [{ value: "write" }],
        },
      ],
      async () => {
        const result = await evaluateResponse(
          text,
          { grammar: modalGrammar },
          settings,
        );
        expect(result.corrected).toBe(text);
        expect(result.pass).toBe(false);
        expect(result.matches[0]?.replacements).toEqual([]);
      },
    );
  });
  test("a diagnostic with no replacement does not turn the original into a model or count as a pass", async () => {
    const text = "I can read it.";
    await withProvider(
      text,
      text,
      [
        {
          ...conflict,
          rule: { id: "SPELLING" },
          offset: 6,
          length: 4,
          message: "Unknown form.",
          replacements: [],
        },
      ],
      async () => {
        const result = await evaluateResponse(
          text,
          { grammar: modalGrammar },
          { ...settings, spellingAffectsMastery: false },
        );
        expect(result.pass).toBe(false);
        expect(result.masteryEligible).toBe(false);
        expect(result.corrected).toBe(text);
        expect(result.unresolved).toBe(true);
      },
    );
  });
  test("a second analysis cannot reintroduce a withheld agreement repair", async () => {
    const text = "He have worked all day.";
    await withProvider(
      text,
      "He had worked all day.",
      [
        {
          ...conflict,
          offset: 3,
          length: 4,
          message: "Change to had.",
          replacements: [{ value: "had" }],
        },
      ],
      async () => {
        const lesson = await assessLessonOutput(
          text,
          presentPerfectGrammar,
          1,
          settings,
        );
        expect(lesson.corrected).toBe("");
        expect(lesson.verified).toBe(false);
        expect(lesson.issues).toHaveLength(1);
        expect(lesson.issues[0]?.corrected).toBe("");
        expect(lesson.issues[0]?.original).toBe("have");
      },
    );
  });
  test("a partial provider edit cannot turn a remaining local mistake into a model sentence", async () => {
    const text = "I can explains teh answer.";
    await withProvider(
      text,
      "I can explains the answer.",
      [
        {
          ...conflict,
          offset: 15,
          length: 3,
          message: "Typo",
          replacements: [{ value: "the" }],
        },
      ],
      async () => {
        const result = await evaluateResponse(
          text,
          { grammar: modalGrammar },
          settings,
        );
        expect(result.correctionReview).toBeNull();
        expect(
          result.matches.map((match) => match.replacements[0]?.value),
        ).toEqual(["explain", "the"]);
        const html = renderToStaticMarkup(
          createElement(AssessmentSummary, { result }),
        );
        expect(html).not.toContain("Corrected answer");
        const lesson = await assessLessonOutput(
          text,
          modalGrammar,
          1,
          settings,
        );
        expect(lesson.corrected).toBe("");
        expect(lesson.masteryEligible).toBe(false);
      },
    );
  });
  test("a provider with no matches cannot certify an advisory local rewrite", async () => {
    await withProvider(original, original, [], async () => {
      const result = await evaluateResponse(
        original,
        { grammar: modalGrammar },
        settings,
      );
      expect(result.corrected).toBe(original);
      expect(result.unresolved).toBe(true);
      expect(result.matches[0]?.replacements).toEqual([{ value: "explain" }]);
      expect(result.masteryEligible).toBe(false);
      const lesson = await assessLessonOutput(
        original,
        modalGrammar,
        1,
        settings,
      );
      expect(lesson.corrected).toBe("");
    });
  });
  test("a new grammar error in a proposed rewrite is not taught, even for an uncontested provider edit", async () => {
    const text = "I can explain it. It is teh answer.";
    await withProvider(
      text,
      "I can explains it. It is the answer.",
      [
        {
          ...conflict,
          message: "Try explains.",
          offset: 6,
          length: 7,
          replacements: [{ value: "explains" }],
        },
        {
          ...conflict,
          message: "Typo.",
          offset: text.indexOf("teh"),
          length: 3,
          replacements: [{ value: "the" }],
        },
      ],
      async () => {
        const result = await evaluateResponse(
          text,
          { grammar: modalGrammar },
          settings,
        );
        expect(result.corrected).toBe("I can explain it. It is the answer.");
        expect(result.matches[0]?.replacements).toEqual([]);
        expect(result.matches[1]?.replacements).toEqual([{ value: "the" }]);
        expect(result.correctionReview).toBeNull();
        expect(result.masteryEligible).toBe(false);
      },
    );
  });
  test("a context change can create a new error just outside the changed span", async () => {
    const text = "They have finished.";
    await withProvider(
      text,
      "She have finished.",
      [
        {
          ...conflict,
          message: "Use She.",
          offset: 0,
          length: 4,
          replacements: [{ value: "She" }],
        },
      ],
      async () => {
        const result = await evaluateResponse(
          text,
          { grammar: presentPerfectGrammar },
          settings,
        );
        expect(result.corrected).toBe(text);
        expect(result.matches[0]?.replacements).toEqual([]);
        expect(result.correctionReview).toBeNull();
      },
    );
  });
});

describe("lesson output caller integrity", () => {
  const examples = [
    {
      grammar: modalGrammar,
      text: "I can explain this choice today. I can describe the result clearly. We can practise our conversation together. She can discuss her plans tomorrow.",
    },
    {
      grammar: presentPerfectGrammar,
      text: "I have worked on this project today. I have finished the first report. She has given me useful feedback. We have written three clear examples. He has seen the final result. They have made a new plan.",
    },
  ];
  for (const example of examples) {
    for (const valid of [false, true]) {
      test(`${example.grammar.title} preserves ${valid ? "valid online" : "unassessed"} evidence through the lesson caller`, async () => {
        const originalFetch = globalThis.fetch;
        let requests = 0;
        globalThis.fetch = (async () => {
          requests += 1;
          return Response.json(
            valid
              ? {
                  original: example.text,
                  corrected: example.text,
                  changed: false,
                  online: true,
                  matches: [],
                }
              : {
                  original: example.text,
                  corrected: example.text,
                  changed: false,
                  online: true,
                },
          );
        }) as unknown as typeof fetch;
        try {
          const analysis = await assessLessonOutput(
            example.text,
            example.grammar,
            4,
            {
              ...normalizeAppState(null).settings,
              onlineFeedback: true,
            },
          );
          expect(requests).toBe(1);
          expect(analysis.verified).toBe(valid);
          expect(analysis.masteryEligible).toBe(valid);
          expect(analysis.corrected).toBe(example.text);
          const bundle = buildAttemptVerticalSlice({
            attemptId: "caller-regression",
            occurredAt: "2026-09-04T12:00:00.000Z",
            language: "en",
            contentVersion: "test",
            topic: example.grammar.title,
            mode: "writing",
            inputText: example.text,
            correctedText: analysis.corrected,
            targetHit: analysis.targetHit,
            accuracyScore: analysis.score,
            attemptVerified: analysis.verified,
            assessedBy: analysis.verified ? "online" : "offline",
            sessionMinutes: 15,
          });
          expect(bundle.evidence.verification.status).toBe(
            valid ? "verified" : "unverified",
          );
          // Provider validation establishes a checked response. This legacy
          // caller supplies no independent-attempt provenance.
          expect(bundle.evidence.masteryEligible).toBe(false);
        } finally {
          globalThis.fetch = originalFetch;
        }
      });
    }
  }

  test("an offline practice pass is labelled unassessed, without grammar or spelling checkmarks", async () => {
    const result = await evaluateResponse(
      "I can explain the result clearly.",
      { grammar: modalGrammar },
      {
        ...normalizeAppState(null).settings,
        onlineFeedback: false,
      },
    );
    expect(result.pass).toBe(true);
    const html = renderToStaticMarkup(
      createElement(AssessmentSummary, { result }),
    );
    expect(html).toContain('data-assessment="unassessed"');
    expect(html).toContain("Answer not assessed");
    expect(html).not.toContain("Answer accepted");
    expect(html).toContain("Not assessed:");
    expect(html).not.toContain("This task remains locked");
  });
});

describe("R96 configured target phrases use canonical whole tokens", () => {
  const settings = {
    ...normalizeAppState(null).settings,
    onlineFeedback: false,
  };
  const check = (text: string, pattern: string) =>
    evaluateResponse(
      text,
      { grammar: modalGrammar, patterns: [pattern], minWords: 3 },
      settings,
    );
  test("a target substring inside another word does not count", async () => {
    const r = await check("I enjoy candy every day.", "can");
    expect(r.targetUses).toBe(0);
    expect(r.pass).toBe(false);
  });
  test("typographic apostrophe matches the configured contraction", async () => {
    const r = await check("I don\u2019t like this movie.", "don\u0027t");
    expect(r.targetUses).toBe(1);
  });
  test("nonbreaking whitespace matches the same phrase without modifying original text", async () => {
    const text = "I can\u00a0explain the result.";
    const r = await check(text, "can explain");
    expect(r.targetUses).toBe(1);
    expect(r.original).toBe(text);
  });
  test("normal whole-word target remains usable", async () => {
    const r = await check("I can explain the result.", "can");
    expect(r.targetUses).toBe(1);
  });
  test("a phrase cannot jump across a sentence boundary", async () => {
    const r = await check("I can. Explain the result later.", "can explain");
    expect(r.targetUses).toBe(0);
  });
  test("NFC composed and decomposed target letters compare without rewriting input", async () => {
    const text = "I prefer cafe\u0301 coffee today.";
    const r = await check(text, "caf\u00e9");
    expect(r.targetUses).toBe(1);
    expect(r.original).toBe(text);
  });
});
