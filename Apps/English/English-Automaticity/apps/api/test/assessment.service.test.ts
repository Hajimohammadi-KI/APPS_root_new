import { afterEach, describe, expect, test } from "bun:test";
import {
  BadGatewayException,
  ServiceUnavailableException,
} from "@nestjs/common";
import {
  applyCorrections,
  AssessmentService,
} from "../src/assessment/assessment.service";
import type { LanguageToolMatch } from "../src/assessment/assessment.contract";
import { assessmentRequestSchema } from "../src/assessment/assessment.contract";

function match(
  offset: number,
  length: number,
  replacement: string,
): LanguageToolMatch {
  return {
    length,
    message: "test",
    offset,
    replacements: [{ value: replacement }],
    rule: { id: "TEST" },
  };
}

describe("applyCorrections", () => {
  test("protected time spans and ambiguous choices must share the browser's preview policy", () => {
    const text = "I was afraid from dawn to dusk. The dog went hom.";
    const uncertain = {
      ...match(text.indexOf("hom"), 3, "home"),
      replacements: [{ value: "home" }, { value: "him" }],
    };
    expect(
      applyCorrections(text, [match(text.indexOf("from"), 4, "of"), uncertain]),
    ).toBe(text);
    expect(applyCorrections("In 2020 we moved.", [match(6, 1, "1")])).toBe(
      "In 2020 we moved.",
    );
  });
  test("a stale source snippet is never a replacement authority", () => {
    const text = "I can read it.";
    expect(
      applyCorrections(text, [
        {
          ...match(6, 4, "write"),
          context: { text: "I can type it.", offset: 6, length: 4 },
        },
      ]),
    ).toBe(text);
  });
  test("an alternatives list is not a decision, but agreement and independent edits stay usable", () => {
    const choice = {
      ...match(6, 4, "record"),
      replacements: [{ value: "record" }, { value: "write" }],
    };
    const same = {
      ...match(11, 3, "it"),
      replacements: [{ value: "it" }, { value: "it" }],
    };
    expect(applyCorrections("I can read itt.", [choice, same])).toBe(
      "I can read it.",
    );
  });
  test("applies multiple LanguageTool replacements without offset drift", () => {
    const text = "She don't likes it.";
    const corrected = applyCorrections(text, [
      match(4, 5, "doesn't"),
      match(10, 5, "like"),
    ]);

    expect(corrected).toBe("She doesn't like it.");
  });

  test("a split contraction can use the corroborated present-tense agreement edit", () => {
    for (const [text, expected] of [
      ["She don't work here.", "She doesn't work here."],
      ["He don’t like it.", "He doesn’t like it."],
      ["It do not help.", "It does not help."],
      ["She don't work here anymore.", "She doesn't work here anymore."],
      ["She don't work here yesterday.", "She don't work here yesterday."],
      ["They don't work here.", "They don't work here."],
      ["I said, “She don't work here.”", "I said, “She don't work here.”"],
    ] as const) {
      const offset = text.indexOf("do");
      const alternative = {
        ...match(offset, 2, "did"),
        rule: { id: "HE_VERB_AGR" },
        context: { text, offset, length: 2 },
        replacements: [{ value: "did" }, { value: "does" }],
      };
      expect(applyCorrections(text, [alternative])).toBe(expected);
      expect(
        applyCorrections(text, [{ ...alternative, rule: { id: "TEST" } }]),
      ).toBe(text);
      expect(
        applyCorrections(text, [
          { ...alternative, context: { text: "go", offset: 0, length: 2 } },
        ]),
      ).toBe(text);
    }
  });

  test("only the corroborated replacement can reach the online assessment preview", async () => {
    const text = "She don't work here.";
    upstream({
      matches: [
        {
          ...match(4, 2, "does"),
          rule: { id: "HE_VERB_AGR" },
          replacements: [{ value: "does" }, { value: "did" }],
        },
      ],
    });
    const result = await new AssessmentService().assess({
      text,
      language: "en-US",
    });
    expect(result.corrected).toBe("She doesn't work here.");
    expect(result.matches[0]?.replacements).toEqual([{ value: "does" }]);
  });

  test("ignores matches without a suggested replacement", () => {
    const text = "A sentence.";
    expect(
      applyCorrections(text, [
        {
          ...match(0, 1, ""),
          replacements: [],
        },
      ]),
    ).toBe(text);
  });
});

const originalFetch = globalThis.fetch;
const originalSetTimeout = globalThis.setTimeout;

afterEach(() => {
  globalThis.fetch = originalFetch;
  globalThis.setTimeout = originalSetTimeout;
});

function upstream(payload: unknown) {
  globalThis.fetch = (async () =>
    Response.json(payload)) as unknown as typeof fetch;
}

describe("assessment provider boundary", () => {
  const text = "I can explain it.";
  const input = { text, language: "en-US" as const };

  test("preserves submitted whitespace and its correction offsets", async () => {
    // Test offsets with a real capitalization repair, without changing who spoke.
    const original = "  i can explain it.  ";
    const request = assessmentRequestSchema.parse({ text: original });
    upstream({ matches: [match(2, 1, "I")] });
    const result = await new AssessmentService().assess(request);
    expect(result.original).toBe(original);
    expect(result.corrected).toBe("  I can explain it.  ");
    expect(assessmentRequestSchema.safeParse({ text: " \n " }).success).toBe(
      false,
    );
  });

  test("accepts a valid empty result", async () => {
    upstream({ matches: [], language: { code: "en-US" } });
    expect(await new AssessmentService().assess(input)).toEqual({
      original: text,
      corrected: text,
      changed: false,
      online: true,
      matches: [],
    });
  });

  test("accepts optional LanguageTool metadata and preserves diagnostics without replacement values", async () => {
    upstream({
      matches: [
        {
          message: "Review this wording.",
          offset: 0,
          length: 1,
          replacements: [{}],
        },
      ],
    });
    const result = await new AssessmentService().assess(input);
    expect(result.corrected).toBe(text);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0]?.replacements).toEqual([]);
  });

  test("accepts documented rule/context fields and ignores additional provider metadata", async () => {
    const text = "i can explain it.";
    upstream({
      software: { name: "LanguageTool", apiVersion: 1 },
      matches: [
        {
          ...match(0, 1, "I"),
          shortMessage: "",
          sentence: text,
          context: { text, offset: 0, length: 1 },
          rule: {
            id: "TEST",
            subId: "1",
            description: "Test rule",
            urls: [],
            issueType: "grammar",
            category: {},
          },
        },
      ],
    });
    const result = await new AssessmentService().assess({ ...input, text });
    expect(result.corrected).toBe("I can explain it.");
    expect(result.matches[0]?.context?.text).toBe(text);
    expect(result.matches[0]?.rule?.category).toEqual({});
  });

  const malformed: Array<[string, unknown]> = [
    // A provider can return an empty matches list before finishing its checks.
    [
      "partial evaluation",
      { matches: [], warnings: { incompleteResults: true } },
    ],
    [
      "malformed completion flag",
      { matches: [], warnings: { incompleteResults: "false" } },
    ],
    ["missing matches", {}],
    ["null matches", { matches: null }],
    ["non-array matches", { matches: {} }],
    ["null match", { matches: [null] }],
    [
      "missing replacements",
      { matches: [{ message: "test", offset: 0, length: 1 }] },
    ],
    [
      "non-string replacement",
      { matches: [{ ...match(0, 1, "We"), replacements: [{ value: 5 }] }] },
    ],
    [
      "null replacement",
      { matches: [{ ...match(0, 1, "We"), replacements: [null] }] },
    ],
    ["negative offset", { matches: [match(-1, 1, "We")] }],
    ["fractional offset", { matches: [match(0.5, 1, "We")] }],
    ["negative length", { matches: [match(0, -1, "We")] }],
    ["fractional length", { matches: [match(0, 0.5, "We")] }],
    ["offset after source", { matches: [match(text.length + 1, 0, "!")] }],
    ["span after source", { matches: [match(text.length - 1, 2, "!")] }],
    [
      "invalid diagnostic span",
      { matches: [{ ...match(-1, 1, ""), replacements: [] }] },
    ],
    ["overlapping edits", { matches: [match(0, 5, "We"), match(2, 3, "may")] }],
    [
      "duplicate insertion positions",
      { matches: [match(0, 0, "Yes, "), match(0, 0, "Well, ")] },
    ],
    ["invalid rule", { matches: [{ ...match(0, 1, "We"), rule: { id: 3 } }] }],
    [
      "invalid context bounds",
      {
        matches: [
          {
            ...match(0, 1, "We"),
            context: { text: "I", offset: 1, length: 2 },
          },
        ],
      },
    ],
  ];
  for (const [name, payload] of malformed) {
    test(`rejects ${name} instead of reporting a clean assessment`, async () => {
      upstream(payload);
      await expect(
        new AssessmentService().assess(input),
      ).rejects.toBeInstanceOf(BadGatewayException);
    });
  }

  test("supports deletion, boundary insertion and adjacent edits", async () => {
    const text = "i  can explain it";
    upstream({
      matches: [match(0, 1, "I"), match(1, 1, ""), match(text.length, 0, "!")],
    });
    const result = await new AssessmentService().assess({ ...input, text });
    expect(result.corrected).toBe("I can explain it!");
    expect(result.changed).toBe(true);
  });

  test("retains overlapping diagnostics with no automatic replacement", async () => {
    const diagnostic = { ...match(0, 5, ""), replacements: [] };
    upstream({ matches: [diagnostic, match(0, 1, "We")] });
    const result = await new AssessmentService().assess(input);
    expect(result.matches).toHaveLength(2);
    expect(result.corrected).toBe(text);
    expect(result.matches.every((m) => !m.replacements.length)).toBe(true);
  });

  test("a suggestion to change the speaker is not delivered as a diagnostic replacement", async () => {
    upstream({ matches: [match(0, 1, "We")] });
    const result = await new AssessmentService().assess(input);
    expect(result.corrected).toBe(text);
    expect(result.changed).toBe(false);
    expect(result.matches[0]?.replacements).toEqual([]);
  });

  test("rejects invalid JSON as an invalid upstream response", async () => {
    globalThis.fetch = (async () =>
      new Response("{broken")) as unknown as typeof fetch;
    await expect(new AssessmentService().assess(input)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  test("keeps HTTP upstream failures distinct from a valid result", async () => {
    globalThis.fetch = (async () =>
      new Response("unavailable", { status: 500 })) as unknown as typeof fetch;
    await expect(new AssessmentService().assess(input)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  test("aborts timed-out requests and reports unavailable assessment", async () => {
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
    await expect(new AssessmentService().assess(input)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(requestedTimeout).toBe(12_000);
  });
});
