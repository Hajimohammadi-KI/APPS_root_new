import { describe, expect, test } from "bun:test";
import { WritingDesk, decidePair, type Work } from "./queue";

// Synthetic answers only. A matching model vote must never become feedback or a grade.
const original =
  "The findings, which may affect only 16 people, was published yesterday.";
const corrected = original.replace("was", "were");
const edit = (replacement: string) => ({ action: "edit", replacement });
const keep = { action: "keep", replacement: "" };
const vote = { decision: "accept" };
const token = "a".repeat(64);
const request = {
  action: "request",
  token,
  level: "C2",
  text: original,
  consent: true,
};
const status = { action: "status", token };
const first = (id: string, initial = "edit") => ({
  action: "reveal",
  id,
  initial,
});
const release = (id: string, decision = "suggest") => ({
  action: "decide",
  id,
  decision,
  checked: true,
  note: "The plural subject controls the verb.",
  category: "agreement",
});
function fixture() {
  let now = 1000;
  const jobs: Work[] = [];
  const desk = new WritingDesk(
    (job) => jobs.push(job),
    () => now,
  );
  const learner = (body: unknown) => desk.handle("en", false, body);
  const staff = (body: unknown) => desk.handle("en", true, body);
  const open = () => {
    expect(learner(request).status).toBe(202);
    return jobs[0]!;
  };
  return {
    desk,
    jobs,
    learner,
    staff,
    open,
    advance: (ms: number) => (now += ms),
  };
}
describe("opt-in writing requests", () => {
  test("requires explicit consent, B2–C2, valid capabilities and bounded complete writing", () => {
    const { learner, jobs } = fixture();
    // Neither missing consent nor a leaked course label is permission to ask the models.
    for (const extra of [
      { consent: false },
      { consent: "true" },
      { level: "B1" },
      { level: "A1" },
      { level: "C3" },
      { token: "short" },
      { text: " " },
      { text: "x".repeat(1501) },
      { text: "a\u0000b" },
      { text: "a\u202eb" },
      { language: "de" },
      { grade: "pass" },
      { role: "teacher" },
    ])
      expect(learner({ ...request, ...extra }).status).toBe(400);
    expect(jobs).toHaveLength(0);
    for (const [i, level] of ["B2", "C1", "C2"].entries())
      expect(
        learner({ ...request, level, token: String(i).repeat(64) }).status,
      ).toBe(202);
    expect(jobs).toHaveLength(3);
  });
  test("raw writing is preserved, retries are idempotent and accounts cannot cross languages", () => {
    const { desk, learner, jobs, staff } = fixture();
    const text = "  " + original + "\n\nThe trial may continue. ";
    expect(learner({ ...request, text }).status).toBe(202);
    expect(learner({ ...request, text }).status).toBe(202);
    expect(learner(request).status).toBe(409);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]!.text).toBe(text);
    expect(desk.handle("de", false, status).status).toBe(404);
    expect(learner({ ...status, token: "b".repeat(64) }).status).toBe(404);
    expect(learner({ action: "queue" }).status).toBe(403);
    // Inspect the entire serialized response, including nested fields.
    expect(JSON.stringify(staff({ action: "queue" }).body)).not.toContain(
      token,
    );
    expect(
      JSON.stringify(desk.handle("de", true, { action: "queue" })),
    ).not.toContain(original);
  });
  test("withdrawal and expiry invalidate in-flight results and prevent resurrection", () => {
    const { open, learner, staff, jobs, advance } = fixture(),
      job = open();
    expect(learner({ action: "withdraw", token }).status).toBe(200);
    expect(job.signal.aborted).toBeTrue();
    job.finish(edit(corrected), edit(corrected), vote);
    expect(learner(status).status).toBe(404);
    expect(learner(request).status).toBe(409);
    expect(learner({ ...request, token: "b".repeat(64) }).status).toBe(202);
    advance(60 * 60 * 1000);
    expect(learner({ ...status, token: "b".repeat(64) }).status).toBe(404);
    expect(jobs[1]!.signal.aborted).toBeTrue();
    expect(JSON.stringify(staff({ action: "queue" }))).not.toContain(
      "findings",
    );
  });
  test("queue limits bound GPU work, including repeated calls while the service is slow", () => {
    const { learner, jobs } = fixture();
    for (let i = 0; i < 4; i++)
      expect(learner({ ...request, token: String(i).repeat(64) }).status).toBe(
        202,
      );
    expect(learner(request).status).toBe(429);
    expect(jobs).toHaveLength(4);
  });
});
describe("preserving meaning and withholding automation", () => {
  test("rejects shared factual changes even after a confirming vote", () => {
    for (const target of [
      corrected.replace("16", "17"),
      corrected.replace("only ", ""),
      corrected.replace("may", "will"),
      corrected.replace("yesterday", "tomorrow"),
      corrected.replace("people", "companies"),
      corrected.replace("people", "people in London"),
      corrected + "\u202e",
    ]) {
      const checked = decidePair(
        "en",
        original,
        edit(target),
        edit(target),
        vote,
      );
      expect(checked.eligible).toBeFalse();
      expect(checked.flags.length).toBeGreaterThan(0);
    }
    // Two fluent-sounding rewrites can silently turn a plural referent into a singular one.
    const de =
      "Die im Jahr 2014 verfasste Gutachten, auf die sich der Senat berief, liegt inzwischen vollständig vor.";
    const bad = edit(de.replace("Die", "Das").replace("auf die", "auf das"));
    expect(decidePair("de", de, bad, bad, vote).eligible).toBeFalse();
    expect(
      decidePair("en", original, edit(corrected), edit(corrected), vote)
        .eligible,
    ).toBeTrue();
  });
  test("blocks swapped actors, quotation changes, paraphrases and punctuation-only polishing", () => {
    for (const [from, to] of [
      [
        "Maria told Lena that the file was missing.",
        "Lena told Maria that the file was missing.",
      ],
      ["She called it ‘probably temporary’.", "She called it ‘temporary’."],
      [
        "He trusted her because she helped him.",
        "She trusted him because he helped her.",
      ],
      ["I think the idea is sound.", "I believe the idea is sound."],
      [
        "The sample was labelled at the centre.",
        "The sample was labeled at the center.",
      ],
      ["The report was made public.", "The report was made public!"],
    ])
      expect(
        decidePair("en", from!, edit(to!), edit(to!), vote).eligible,
      ).toBeFalse();
  });
  test("shared suffixes are not proof of a necessary verb agreement edit", () => {
    // Both models can accidentally change a referent, a quoted error, a speaker,
    // or a grammatical counterfactual. Matching strings alone cannot allow these.
    for (const [language, source, target] of [
      [
        "en",
        "I interviewed twelve students in May.",
        "I interviewed twelve student in May.",
      ],
      [
        "en",
        "The only winner was a student.",
        "The only winner was a students.",
      ],
      ["en", "No remains were found.", "No remain were found."],
      [
        "en",
        "If I were asked, I would reconsider.",
        "If I was asked, I would reconsider.",
      ],
      [
        "en",
        "I am fairly certain this is accurate.",
        "I is fairly certain this is accurate.",
      ],
      ["en", "The children were pleased.", "The children was pleased."],
      ["de", "Ich arbeite seit Mai in Bonn.", "Ich arbeitet seit Mai in Bonn."],
      [
        "de",
        "Die Autorin schreibt, sie habe die Unterlagen.",
        "Die Autorin schreibt, sie hat die Unterlagen.",
      ],
      [
        "de",
        "Sie sind seit März für den Bericht zuständig.",
        "Sie ist seit März für den Bericht zuständig.",
      ],
      [
        "de",
        "Er sagte: ‚Die Hinweise ist klar.‘",
        "Er sagte: ‚Die Hinweise sind klar.‘",
      ],
    ] as const) {
      const proposal = edit(target);
      expect(
        decidePair(language, source, proposal, proposal, vote).eligible,
        source,
      ).toBeFalse();
    }
  });
  test("a narrow third-person disagreement stays reviewable after two independent edits", () => {
    // Keep an explicit positive control in each language so a blanket block cannot pass.
    for (const [language, source, target] of [
      [
        "en",
        "The results, despite the caveat, remains useful.",
        "The results, despite the caveat, remain useful.",
      ],
      [
        "de",
        "Die Lage, trotz der Vorbehalte, bleiben unklar.",
        "Die Lage, trotz der Vorbehalte, bleibt unklar.",
      ],
    ] as const) {
      const proposal = edit(target);
      expect(
        decidePair(language, source, proposal, proposal, vote).eligible,
        source,
      ).toBeTrue();
    }
  });
  test("an apostrophe inside speech does not terminate a quotation", () => {
    // Keep literal errors intact inside nested and unfinished quotes. A
    // quoted noun elsewhere must not disqualify an external verb by itself.
    for (const [language, source, word, repair] of [
      [
        "en",
        "The note reads ‘It’s clear the costs is rising.’",
        " is ",
        " are ",
      ],
      [
        "en",
        "One witness wrote: 'It's obvious the costs is rising.'",
        " is ",
        " are ",
      ],
      [
        "en",
        "The witness started to quote: “The findings was",
        " was",
        " were",
      ],
      [
        "de",
        "Der Zeuge sagte: „Dort stand ‚Die Folgen ist klar.‘“",
        " ist ",
        " sind ",
      ],
      ["de", "Die Meldung lautete »Die Unterlagen ist da.«", " ist ", " sind "],
    ] as const) {
      const suggestion = edit(source.replace(word, repair));
      const pair = decidePair(language, source, suggestion, suggestion, vote);
      expect(pair.flags, source).toContain("quotation");
      expect(pair.eligible).toBeFalse();
    }
    const text = "The findings labelled ‘preliminary’ was published.";
    const proposal = edit(text.replace(" was ", " were "));
    expect(
      decidePair("en", text, proposal, proposal, vote).eligible,
    ).toBeTrue();
  });
  test("withholds disagreement, optional edits, uncertain votes and malformed replies", () => {
    for (const [q, g, r] of [
      [edit(corrected), keep, vote],
      [keep, keep, null],
      [edit(corrected), edit(corrected), { decision: "reject" }],
      [edit(corrected), edit(corrected), { decision: "unsure" }],
      [edit(corrected), edit(corrected), { ...vote, reason: "necessary" }],
      [edit(original), edit(original), vote],
      [null, edit(corrected), vote],
      [{ ...keep, replacement: corrected }, keep, null],
    ])
      expect(decidePair("en", original, q, g, r).eligible).toBeFalse();
  });
  test("requires a blind first reading, explicit confirmation and a note, then shares only reviewed feedback", () => {
    const { open, learner, staff } = fixture(),
      job = open();
    job.stage("gemma");
    expect(learner(status).body).toMatchObject({ stage: "gemma" });
    job.finish(edit(corrected), edit(corrected), vote);
    const id = job.id;
    expect(learner(status).body).toMatchObject({
      stage: "teacher",
      text: original,
    });
    expect(JSON.stringify(learner(status))).not.toContain(corrected);
    expect(JSON.stringify(staff({ action: "queue" }))).not.toContain(corrected);
    expect(learner(first(id)).status).toBe(403);
    expect(learner(release(id)).status).toBe(403);
    expect(staff(release(id)).status).toBe(409);
    expect(staff(first(id)).status).toBe(200);
    expect(JSON.stringify(staff({ action: "queue" }))).toContain(corrected);
    expect(staff(first(id, "keep")).status).toBe(409);
    for (const extra of [
      { note: "" },
      { checked: false },
      { decision: "pass" },
      { replacement: "overwrite" },
      { category: "score" },
    ])
      expect(staff({ ...release(id), ...extra }).status).toBe(400);
    expect(JSON.stringify(learner(status))).not.toContain(corrected);
    expect(staff(release(id)).status).toBe(200);
    const result = learner(status);
    expect(result.body).toMatchObject({
      stage: "reviewed",
      text: original,
      feedback: { decision: "suggest", suggestion: corrected },
    });
    expect(JSON.stringify(result)).not.toMatch(
      /qwen|gemma|flags|pass|grade|score|verdict|mastery|progress|token/iu,
    );
    expect(staff(release(id)).status).toBe(409);
    expect(JSON.stringify(staff({ action: "queue" }))).not.toContain(original);
  });
  test("no direct approval for flagged or incompatible results, even by staff", () => {
    for (const [q, g, r, initial] of [
      [edit(corrected), keep, vote, "edit"],
      [keep, keep, null, "keep"],
      [edit(corrected), edit(corrected), vote, "keep"],
      [edit(corrected), edit(corrected), { decision: "unsure" }, "edit"],
      [
        edit(corrected.replace("16", "17")),
        edit(corrected.replace("16", "17")),
        vote,
        "edit",
      ],
    ] as const) {
      const { open, learner, staff } = fixture(),
        job = open();
      job.finish(q, g, r);
      expect(staff(first(job.id, initial)).status).toBe(200);
      expect(staff(release(job.id)).status).toBe(409);
      expect(
        staff({
          ...release(job.id, "clarify"),
          note: "Who is included in the sample?",
        }).status,
      ).toBe(200);
      expect(JSON.stringify(learner(status))).not.toContain("suggestion");
    }
  });
  test("unavailable models cannot silently fall back or emit a positive decision", () => {
    const { open, learner, staff } = fixture(),
      job = open();
    job.fail();
    expect(learner(status).body).toMatchObject({
      stage: "unavailable",
      text: original,
    });
    expect(staff(first(job.id)).status).toBe(409);
    expect(JSON.stringify(learner(status))).not.toContain("feedback");
  });
});
