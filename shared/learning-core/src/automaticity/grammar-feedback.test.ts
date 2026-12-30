import { expect, test } from "bun:test";
import { parseGrammarFeedback, parseGrammarProvider } from "./grammar-feedback";
import {
  handleGrammarFeedback,
  createGrammarRateLimiter,
} from "./grammar-feedback-route";

const edit = (offset: number, length: number, ...values: string[]) => ({
  offset,
  length,
  message: "Suggestion " + values.join("/"),
  replacements: values.map((value) => ({ value })),
});
const draft = "I can explains it.";
const base = edit(6, 8, "explain");
const other = edit(6, 8, "explained");

// The same parser drives the online transcript and the Studio mistake list.
// Neither the input order nor a hidden fourth choice is evidence of agreement.
test("disputed-only suggestions never look like a checked sentence", () => {
  for (const matches of [
    [base, other],
    [other, base],
    [base, edit(13, 1, "d")],
    [edit(6, 8, "explain", "explain", "explain", "explained")],
    [edit(6, 8)],
    [base, edit(6, 8)],
    [edit(6, 8, "explains")],
  ])
    expect(() => parseGrammarProvider({ matches }, draft)).toThrow();
});

test("an agreed correction survives unrelated disputes exactly once across the wire", () => {
  const text = draft + " I is ready.";
  const safe = edit(text.indexOf("is ready"), 2, "am", "am");
  const matches = [base, safe, other, edit(safe.offset - 2, 4, "I am")];
  for (const order of [matches, [...matches].reverse()]) {
    const result = parseGrammarProvider({ matches: order }, text);
    expect(result.corrected).toBe(draft + " I am ready.");
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]?.message).not.toContain("explain");
    expect(result.issues[0]?.replacements).toHaveLength(1);
    expect(parseGrammarFeedback(result, text)).toEqual(result);
  }
});

test("the browser rejects an ambiguous legacy first-choice rewrite", () => {
  const result = parseGrammarProvider({ matches: [base] }, draft);
  expect(() =>
    parseGrammarFeedback(
      {
        ...result,
        issues: [
          { ...result.issues[0], replacements: ["explain", "explained"] },
        ],
      },
      draft,
    ),
  ).toThrow();
});

test("wrong offsets, stale context, protected roles and years cannot become online mistakes", () => {
  for (const [original, match] of [
    ["Ich interessiere mich an Wochenenden für Musik.", edit(22, 2, "für")],
    ["I was afraid from dawn to dusk.", edit(13, 4, "of")],
    ["The course began in 2021.", edit(23, 1, "2")],
    ["😀 OK", edit(1, 1, "a")],
    [
      draft,
      {
        ...base,
        context: { text: "I can approach it.", offset: 6, length: 8 },
      },
    ],
    [
      draft,
      {
        ...base,
        context: { text: "I may explains it.", offset: 6, length: 8 },
      },
    ],
    [draft, { ...base, context: { text: draft, offset: -1, length: 8 } }],
    [draft, { ...base, context: { text: draft, offset: 6, length: 5 } }],
  ] as const)
    expect(() =>
      parseGrammarProvider({ matches: [match] }, original),
    ).toThrow();
  expect(() =>
    parseGrammarProvider(
      { matches: [], warnings: { incompleteResults: true } },
      draft,
    ),
  ).toThrow();
  expect(
    parseGrammarProvider(
      {
        matches: [
          {
            ...base,
            context: { text: "...can explains it.", offset: 7, length: 8 },
          },
        ],
      },
      draft,
    ).corrected,
  ).toBe("I can explain it.");
});

test("the complete question must satisfy the conversational constraints after merging", () => {
  for (const [original, replacement] of [
    ["Do you know where is they going?", "Do you know where they is going?"],
    ["Where is the station?", "Where the station is?"],
    ["Wo ist der Bahnhof?", "Wo der Bahnhof ist?"],
    ["Ich weiß nicht, wann kommt wir.", "Ich weiß nicht, wann wir kommt."],
  ] as const)
    expect(() =>
      parseGrammarProvider(
        { matches: [edit(0, original.length, replacement)] },
        original,
      ),
    ).toThrow();
  const result = parseGrammarProvider(
    { matches: [edit(8, 5, "help")] },
    "Can she helps me?",
  );
  expect(result.corrected).toBe("Can she help me?");
  expect(parseGrammarFeedback(result, result.original)).toEqual(result);
  const german = parseGrammarProvider(
    { matches: [edit(14, 6, "helfen")] },
    "Kannst du mir hilfst?",
  );
  expect(german.corrected).toBe("Kannst du mir helfen?");
  expect(parseGrammarFeedback(german, german.original)).toEqual(german);
});

test("disputed transcript checks return an ungraded failure without provider advice", async () => {
  const result = await handleGrammarFeedback(
    new Request("http://fixture", {
      method: "POST",
      body: JSON.stringify({ text: draft, consent: true, language: "en" }),
    }),
    "http://fixture",
    (async () => Response.json({ matches: [other, base] })) as typeof fetch,
    createGrammarRateLimiter(),
  );
  expect(result.status).toBe(502);
  expect(await result.text()).not.toContain("explained");
});

test("grammar rate limiter caps novel keys without evicting active windows", () => {
  let at = 1000;
  const limiter = createGrammarRateLimiter({
    limit: 1,
    windowMs: 2000,
    maxClients: 2,
    now: () => at,
  });
  expect(limiter.take("first")).toBe(0);
  at = 1100;
  expect(limiter.take("second")).toBe(0);
  expect(limiter.take("third")).toBe(2);
  expect(limiter.take("first")).toBe(2);
  at = 3000;
  // Only the first window expired: second still has its original limit.
  expect(limiter.take("third")).toBe(0);
  expect(limiter.take("second")).toBe(1);
  expect(limiter.take("fourth")).toBe(1);
  at = 3100;
  expect(limiter.take("fourth")).toBe(0);
});
