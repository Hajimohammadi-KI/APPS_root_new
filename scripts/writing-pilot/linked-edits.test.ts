// Exercise the real consent and reveal gates with synthetic model outputs.
// The teacher can compare edits, never send a model's multi-edit rewrite.
import { expect, test } from "bun:test";
import { WritingDesk, type Work } from "./queue";
import type {
  ReviewRow,
  Proposal,
} from "../../shared/learning-core/src/writing-pilot-contract";

const textEn =
  "My sister have bought two ticket and she want to invite a friend.";
const goalEn =
  "My sister has bought two tickets and she wants to invite a friend.";
const textDe = "Die Studien zeigt dass die Methode funktioniert.";
const goalDe = "Die Studien zeigen, dass die Methode funktioniert.";

// Construct the same job the private local runner finishes. No real learner
// text, account, model, persistence service or network is necessary here.
function reveal(
  language: "en" | "de",
  text: string,
  qwen: string,
  gemma: string,
  vote = "accept",
) {
  const jobs: Work[] = [];
  const desk = new WritingDesk(
    (job) => jobs.push(job),
    () => 1000,
  );
  const request = (staff: boolean, body: unknown) =>
    desk.handle(language, staff, body);
  const token = "c".repeat(64),
    queue = () =>
      request(true, { action: "queue" }).body as { rows: ReviewRow[] };
  expect(
    request(false, {
      action: "request",
      level: "C2",
      text,
      consent: true,
      token,
    }).status,
  ).toBe(202);
  const proposed = (replacement: string): Proposal =>
    replacement === text
      ? { action: "keep", replacement: "" }
      : { action: "edit", replacement };
  const work = jobs[0]!,
    id = work.id;
  work.finish(proposed(qwen), proposed(gemma), { decision: vote });
  expect(queue().rows[0]?.linked).toBeUndefined();
  expect(request(true, { action: "reveal", initial: "edit", id }).status).toBe(
    200,
  );
  const row = queue().rows[0]!;
  expect(row.comparison?.eligible).toBe(false);
  const decision = {
    action: "decide",
    id,
    checked: true,
    note: "Read each clause again.",
    category: "agreement",
  };
  expect(request(true, { ...decision, decision: "suggest" }).status).toBe(409);
  const status = () => request(false, { action: "status", token }).body;
  expect(JSON.stringify(status())).not.toContain("linked");
  expect(request(true, { ...decision, decision: "clarify" }).status).toBe(200);
  for (const key of ["linked", "comparison", "suggestion", "grade", "score"])
    expect(JSON.stringify(status())).not.toContain(key);
  expect(queue().rows).toHaveLength(0);
  return row.linked;
}

// UTF-16 offsets refer only to the initial text. Reconstruct the two
// complete outputs independently, including insertions and repeated tokens.
function restore(
  source: string,
  spans: NonNullable<ReviewRow["linked"]>["spans"],
  key: "qwen" | "gemma",
) {
  let result = "",
    at = 0;
  for (const span of spans) {
    expect(span.start).toBeGreaterThanOrEqual(at);
    expect(span.end).toBeGreaterThanOrEqual(span.start);
    expect(span.end).toBeLessThanOrEqual(source.length);
    result += source.slice(at, span.start) + span[key];
    at = span.end;
  }
  return result + source.slice(at);
}

for (const [lang, text, corrected] of [
  ["en", textEn, goalEn],
  ["de", textDe, goalDe],
  [
    "en",
    "My friend don't likes his new job, but he want to stay.",
    "My friend doesn't like his new job, but he wants to stay.",
  ],
  [
    "de",
    "Ich weiß dass er heute nicht kommen kann weil er gestern krank geworden hat.",
    "Ich weiß, dass er heute nicht kommen kann, weil er gestern krank geworden ist.",
  ],
] as const)
  test("private full comparison / " + lang + " " + text, () => {
    const linked = reveal(lang, text, corrected, corrected);
    expect(linked?.draft).toBe(corrected);
    expect(linked?.basis).toBe("both");
    expect(linked!.spans.length).toBeGreaterThanOrEqual(2);
    for (const key of ["qwen", "gemma"] as const)
      expect(restore(text, linked!.spans, key)).toBe(corrected);
  });

// Teachers need one explanation for each supported correction, not
// a copied first explanation or one synthesized by a transformer.
test("every independently reproduced English edit has a localized reason", () => {
  const a = textEn.replace("have", "has").replace("ticket", "tickets"),
    b = textEn.replace("want", "wants").replace("ticket", "tickets");
  const rows = reveal("en", textEn, a, b)!.spans;
  expect(rows).toHaveLength(3);
  for (const row of rows) {
    expect(row.lesson?.fa).toMatch(/\p{Script=Arabic}/u);
    expect(row.lesson?.de).toBeTruthy();
    expect(row.lesson?.en).toBeTruthy();
    expect(row.lesson?.fa).not.toContain("{cue}");
  }
  expect(rows[1]!.lesson?.en).toContain("two");
  expect(rows[0]!.lesson?.en).not.toBe(rows[1]!.lesson?.en);
  expect(rows[2]!.lesson?.en).toBe(rows[0]!.lesson?.en);
});

// Agreement between two models is not evidence that the author meant a
// different, unspecified report or colleague. Keep raw proposals separate.
for (const [lang, source, draft] of [
  [
    "en",
    "I filed the report and signed the document.",
    "I filed a report and signed a document.",
  ],
  [
    "de",
    "Sie traf die Kollegin im Büro und las den Bericht.",
    "Sie traf eine Kollegin im Büro und las einen Bericht.",
  ],
] as const)
  test("no determiner rewrite on agreement alone / " + lang, () => {
    const linked = reveal(lang, source, draft, draft)!;
    expect(linked.draft).toBeUndefined();
    expect(linked.held).toBe("context");
    expect(linked.spans.some((span) => span.lesson)).toBeFalse();
  });

// The rule may quote the next retained word to explain a deletion.
// Tie the explanation to that exact neighbouring text and the same cut.
test("deletion notes keep the surviving complement, in all three guides", () => {
  const original = "I am agree that she work hard.",
    goal = "I agree that she works hard.";
  const r = reveal("en", original, goal, goal)!;
  expect(r.draft).toBe(goal);
  for (const language of ["en", "de", "fa"] as const) {
    const why = r.spans.find((x) => x.qwen === "")!.lesson?.[language];
    expect(why).toBeString();
    expect(why).not.toEqual(
      r.spans.find((x) => x.qwen === "works")!.lesson?.[language],
    );
  }
  expect(r.spans.find((x) => x.qwen === "")!.lesson?.en).toContain("Agree");
});

// A model-only deletion, even when both drafts match, is never a rule.
test("unconfirmed changes of an article have no teaching claim", () => {
  const original = "They did not went to the school yesterday.",
    goal = "They did not go to school yesterday.";
  const r = reveal("en", original, goal, goal)!;
  expect(r.spans.find((x) => x.qwen === "")!.lesson).toBeUndefined();
});

// One deleted word usually takes a following or preceding space with it.
// That space is not another grammatical error. Do not lose the exact cut.
for (const [language, source, goal, word] of [
  [
    "en",
    "I am agree that she work hard.",
    "I agree that she works hard.",
    "am",
  ],
  [
    "de",
    "Ich bin arbeite heute und meine Schwester spielen Tennis.",
    "Ich arbeite heute und meine Schwester spielt Tennis.",
    "bin",
  ],
] as const) {
  test(
    "one deletion and a verb repair, without a blank row / " + language,
    () => {
      const r = reveal(language, source, goal, goal)!;
      expect(r.spans).toHaveLength(2);
      const cut = r.spans.find((x) => x.qwen === "" && x.gemma === "")!;
      expect(source.slice(cut.start, cut.end).trim()).toBe(word);
      for (const name of ["qwen", "gemma"] as const)
        expect(restore(source, r.spans, name)).toBe(goal);
    },
  );
}

// A skipped word and an alternative wording cannot silently complete
// one another. Keep both versions exactly recoverable and withhold a draft.
test("different deletion coverage cannot become agreement", () => {
  const text = "I am agree that he live here.",
    a = "I agree that he lives here.",
    b = "I am sure that he lives here.";
  const r = reveal("en", text, a, b)!;
  expect(r.spans).toHaveLength(3);
  expect(r.spans.some((s) => s.qwen === "" && s.gemma === "am ")).toBeTrue();
  expect(r.held).toBe("coverage");
  expect(r.draft).toBeUndefined();
  expect(restore(text, r.spans, "qwen")).toBe(a);
  expect(restore(text, r.spans, "gemma")).toBe(b);
});

// Two identical tokens still make the position unknowable, even if a
// single word and its whitespace can be displayed on one line.
test("a visually grouped deletion of a repeated word is still ambiguous", () => {
  const text = "The results is very very clear.",
    goal = "The results are very clear.";
  const r = reveal("en", text, goal, goal)!;
  expect(r.spans).toHaveLength(2);
  expect(r.held).toBe("position");
  expect(r.spans.some((s) => s.lesson)).toBeFalse();
  expect(r.draft).toBeUndefined();
  expect(restore(text, r.spans, "qwen")).toBe(goal);
});

// Preserve independently anchored evidence even if a different edit
// is missing from one model. No partial combination may be offered.
test("only the shared, locally explained position survives missing coverage", () => {
  const one = textEn.replace("have", "has"),
    two = one.replace("ticket", "tickets");
  const result = reveal("en", textEn, two, one);
  expect(result?.held).toBe("coverage");
  expect(result?.draft).toBeUndefined();
  expect(result?.basis).toBeUndefined();
  const lessons = result!.spans.filter((s) => s.lesson);
  expect(lessons).toHaveLength(1);
  expect(lessons[0]?.qwen).toBe("has");
  expect(lessons[0]?.lesson?.fa).toContain("فعل");
  expect(
    result!.spans.some((s) => s.local === "tickets" && s.lesson),
  ).toBeFalse();
});

test("a shared German comma can be explained without adopting a disputed full text", () => {
  const partial = textDe.replace("zeigt", "zeigt,");
  const result = reveal("de", textDe, partial, partial);
  expect(result?.held).toBe("coverage");
  expect(result?.draft).toBeUndefined();
  expect(result!.spans.filter((s) => s.lesson)).toHaveLength(1);
  expect(result!.spans.find((s) => s.qwen === ",")?.lesson?.fa).toContain(
    "ویرگول",
  );
});

// No independent grammar evidence can excuse a changed number,
// agreement by just one model, a rejected vote or an invented fact.
test("unsafe neighbouring proposals do not inherit synchronized notes", () => {
  const one = textEn.replace("have", "has"),
    two = one.replace("ticket", "tickets");
  for (const result of [
    reveal("en", textEn, two, one, "reject"),
    reveal("en", textEn, two, one.replace("two", "five")),
    reveal("en", textEn, two, one.replace("sister", "brother")),
    reveal("en", textEn, two, textEn),
  ]) {
    expect(result?.draft).toBeUndefined();
    expect(result?.spans.some((s) => s.lesson)).toBeFalse();
  }
});

test("a comma gets a punctuation explanation even directly after an inflected German verb", () => {
  const rows = reveal("de", textDe, goalDe, goalDe)!.spans;
  expect(rows).toHaveLength(2);
  expect(rows[0]!.lesson?.fa).toContain("فعل");
  expect(rows[1]!.lesson?.fa).toContain("ویرگول");
  expect(rows[1]!.lesson?.en).toMatch(/comma/iu);
  expect(rows[1]!.lesson?.de).toMatch(/Komma/u);
});

// A disputed reading is not a teaching rule. Do not assign a misplaced
// diagnostic to a repeated verb or to a model-only change.
test("conflicting rewrites never carry endorsed teaching points", () => {
  for (const output of [
    reveal("en", textEn, goalEn, goalEn.replace("has", "had")),
    reveal("de", textDe, goalDe, goalDe.replace("Studien", "Studie")),
    reveal("de", textDe, goalDe, goalDe, "reject"),
    reveal(
      "en",
      textEn,
      goalEn.replace("two", "three"),
      goalEn.replace("two", "three"),
    ),
  ]) {
    expect(output?.draft).toBeUndefined();
    expect(output?.spans.every((s) => !s.lesson)).toBe(true);
  }
});

// No model supplied this entire draft. Require independent local evidence
// for every span, different coverage by both models and no dissent.
test("complementary partial drafts can corroborate an entire local correction", () => {
  const a = textEn.replace("have", "has").replace("ticket", "tickets"),
    b = textEn.replace("want", "wants").replace("ticket", "tickets");
  const linked = reveal("en", textEn, a, b);
  expect(linked?.draft).toBe(goalEn);
  expect(linked?.basis).toBe("local");
  expect(restore(textEn, linked!.spans, "qwen")).toBe(a);
  expect(restore(textEn, linked!.spans, "gemma")).toBe(b);
  expect(linked!.spans.map((s) => s.local)).toEqual([
    "has",
    "tickets",
    "wants",
  ]);
});

// Two different changes to the same spelling are not corroboration. A
// replacement at the other occurrence must not hide this disagreement.
test("repeated words, accents, punctuation and emoji keep their original positions", () => {
  const original =
    "🙂 Marie said that it work and that it work. José said it work too.";
  const a = original.replace("work", "works").replace("too.", ", too.");
  const b = original.replace("work.", "works.").replace("too.", "too!");
  const linked = reveal("en", original, a, b);
  expect(linked?.draft).toBeUndefined();
  expect(
    linked!.spans.some(
      (p) =>
        p.start === original.indexOf("work") &&
        p.qwen === "works" &&
        p.gemma === "work",
    ),
  ).toBe(true);
  expect(
    linked!.spans.some(
      (p) =>
        p.start === original.indexOf("work.") &&
        p.gemma === "works" &&
        p.qwen === "work",
    ),
  ).toBe(true);
  expect(restore(original, linked!.spans, "qwen")).toBe(a);
  expect(restore(original, linked!.spans, "gemma")).toBe(b);
});

// Two identical rewrites can share the same factual or grammatical error.
// They must never be shown as a supported joint draft.
for (const [lang, text, proposal] of [
  ["en", textEn, goalEn.replace("two", "three")],
  ["de", textDe, goalDe.replace("funktioniert", "nicht funktioniert")],
  ["en", textEn, goalEn.replace("sister", "brother")],
  ["en", textEn, goalEn.replace("wants", "want")],
  ["de", textDe, goalDe.replace("Studien", "Studie")],
  [
    "en",
    "The two dogs is here. Alice paid 20 euros in 2024.",
    "The two dogs are here. Alice paid 20 euros in 2025.",
  ],
  [
    "de",
    "Die Ergebnisse ist klar. Mia bezahlt 20 Euro.",
    "Die Ergebnisse sind klar. Mia bezahlt 20 Dollar.",
  ],
  [
    "en",
    "The results is clear. Only Ben can see the file.",
    "The results are clear. Ben can only see the file.",
  ],
  [
    "en",
    "The results is clear. She wrote “hello”.",
    "The results are clear. She wrote “goodbye”.",
  ],
  [
    "de",
    "Die Ergebnisse ist klar. Lena hilft Mia.",
    "Die Ergebnisse sind klar. Mia hilft Lena.",
  ],
] as const)
  test("two models are not proof / " + proposal, () => {
    const linked = reveal(lang, text, proposal, proposal);
    expect(linked?.draft).toBeUndefined();
  });

// A rejection or unresolved local conflict is stronger than a matching vote.
test("no candidate after a rejection, a contradictory change or incomplete coverage", () => {
  expect(reveal("en", textEn, goalEn, goalEn, "reject")?.draft).toBeUndefined();
  expect(
    reveal("en", textEn, goalEn, goalEn.replace("has", "had"))?.draft,
  ).toBeUndefined();
  expect(
    reveal(
      "en",
      textEn,
      textEn.replace("have", "has"),
      textEn.replace("want", "wants"),
    )?.draft,
  ).toBeUndefined();
  expect(reveal("en", textEn, goalEn, textEn)?.draft).toBeUndefined();
});
