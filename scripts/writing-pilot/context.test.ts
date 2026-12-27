// Private review uses invented cases. Two models and a third vote can
// agree on a real inflection while missing a separate sentence or a choice.
import { expect, test } from "bun:test";
import { WritingDesk, decidePair, type Work } from "./queue";
import type { Language } from "../../shared/learning-core/src/automaticity/contracts";

const edit = (replacement: string) => ({ action: "edit", replacement });
const keep = { action: "keep", replacement: "" };
const vote = { decision: "accept" };
// Only one position changes in these pairs. The server used to release that
// edit after consent even when the remaining content needed a second look.
const samples: readonly [Language, string, string, string][] = [
  [
    "en",
    "The results of the investigation was announced on Friday. We shouldn't have sign the lease before reading it.",
    "The results of the investigation were announced on Friday. We shouldn't have sign the lease before reading it.",
    "residual-grammar",
  ],
  [
    "de",
    "Die Ergebnisse der Studie ist noch nicht veröffentlicht worden. Ich hätte die Schuhe umtauschen gekonnt.",
    "Die Ergebnisse der Studie sind noch nicht veröffentlicht worden. Ich hätte die Schuhe umtauschen gekonnt.",
    "residual-grammar",
  ],
  [
    "en",
    "The results of the investigation was announced on Friday. I am used to work at night.",
    "The results of the investigation were announced on Friday. I am used to work at night.",
    "context-unclear",
  ],
  [
    "de",
    "Die Ergebnisse der Studie ist noch nicht veröffentlicht worden. Wenn ich mein Schloss dabei gehabt hätte, hätte ich das Rad abschließen.",
    "Die Ergebnisse der Studie sind noch nicht veröffentlicht worden. Wenn ich mein Schloss dabei gehabt hätte, hätte ich das Rad abschließen.",
    "context-unclear",
  ],
];
for (const [lang, text, candidate, reason] of samples) {
  test("unanimity cannot overrule the rest of the draft / " + text, () => {
    const p = decidePair(lang, text, edit(candidate), edit(candidate), vote);
    expect(p.vote).toBe("accept");
    expect(p.eligible).toBeFalse();
    expect(p.flags).toContain(reason);
    expect(p.qwen?.replacement).toBe(candidate);
    expect(p.gemma?.replacement).toBe(candidate);
  });
  test(
    "withheld context is private and cannot be bypassed by choosing suggest / " +
      text,
    () => {
      const jobs: Work[] = [];
      const desk = new WritingDesk(
        (j) => jobs.push(j),
        () => 100,
      );
      const learner = (data: unknown) => desk.handle(lang, false, data);
      const teacher = (data: unknown) => desk.handle(lang, true, data);
      const token = "a".repeat(64),
        status = { action: "status", token },
        queue = { action: "queue" };
      expect(
        learner({ action: "request", text, level: "C2", token, consent: true })
          .status,
      ).toBe(202);
      const j = jobs[0]!,
        id = j.id;
      j.finish(edit(candidate), edit(candidate), vote);
      // Neither the learner nor the first independent reading sees model data.
      for (const result of [learner(status), teacher(queue)]) {
        const body = JSON.stringify(result.body);
        expect(body).not.toContain("comparison");
        expect(body).not.toContain(candidate);
        expect(body).not.toContain(reason);
      }
      expect(teacher({ action: "reveal", id, initial: "edit" }).status).toBe(
        200,
      );
      expect(JSON.stringify(teacher(queue).body)).toContain(reason);
      const decision = {
        action: "decide",
        id,
        checked: true,
        category: "agreement",
        note: "Please check the other clause.",
        decision: "suggest",
      };
      expect(teacher(decision).status).toBe(409);
      expect(teacher({ ...decision, decision: "clarify" }).status).toBe(200);
      const statusResult = learner(status),
        data = JSON.stringify(statusResult.body);
      expect(data).toContain(text);
      expect(data).toContain(decision.note);
      expect(data).not.toContain(reason);
      expect(data).not.toContain("comparison");
      expect(data).not.toContain(candidate);
      expect(data).not.toMatch(/"(score|grade|suggestion|correct|model)"/u);
    },
  );
}

// Inspect the whole candidate for changed facts even beyond the grammar
// graph. A second model's independent edit is checked on its own merits.
// Neither rejection can promote an unrelated edit or label a draft correct.
for (const [language, draft, candidate] of [
  [
    "en",
    "Not all participants passed the test.",
    "All participants did not pass the test.",
  ],
  [
    "en",
    "Anna explained the problem to Peter.",
    "Maria explained the problem to Peter.",
  ],
  [
    "de",
    "Anna erklärte Peter die Aufgabe.",
    "Maria erklärte Peter die Aufgabe.",
  ],
  [
    "en",
    "I wrote, “The trial will begin soon.”",
    "I wrote, “The trial will end soon.”",
  ],
  [
    "de",
    "Das Ergebnis ist wahrscheinlich.",
    "Das Ergebnis ist unwahrscheinlich.",
  ],
  [
    "de",
    "Der Anteil stieg auf 34,2 Prozent.",
    "Der Anteil stieg auf 342 Prozent.",
  ],
  [
    "de",
    "Die Gruppe sagt, der Kurs sei nicht geeignet.",
    "Die Gruppe sagt, der Kurs sei geeignet.",
  ],
  [
    "en",
    "The applicant wrote to the director.",
    "The director wrote to the applicant.",
  ],
] as const) {
  test("describe a changed claim / " + draft, () => {
    const joint = decidePair(
      language,
      draft,
      edit(candidate),
      edit(candidate),
      vote,
    );
    expect(joint.flags).toContain("grammar-conflict");
    expect(joint.eligible).toBeFalse();
    const other = decidePair(language, draft, keep, edit(candidate), null);
    expect(other.flags).toContain("alternative-risk");
    expect(other.eligible).toBeFalse();
  });
}
// Even a modal inflection allowed in isolation can leave a second,
// independently flagged error. Describe this risk when only Gemma edits.
test("compare a residual issue in the second candidate", () => {
  const text =
    "The figures was revised yesterday. She recommended to change the title.";
  const result = decidePair(
    "en",
    text,
    keep,
    edit(text.replace("was", "were")),
    null,
  );
  expect(result.flags).toContain("alternative-risk");
  expect(result.eligible).toBeFalse();
});

// Regionally valid spelling should not be classified as a new grammatical
// contradiction. It must still be held, even with a second positive vote.
for (const [text, alternative] of [
  [
    "I didn't enrol in the course because I realised it was online.",
    "I didn't enroll in the course because I realized it was online.",
  ],
  [
    "If I had label them sooner, I would have saved time.",
    "If I had labeled them sooner, I would have saved time.",
  ],
  [
    "They travelled to the centre together.",
    "They traveled to the center together.",
  ],
] as const) {
  test(
    "regional spelling does not justify rewriting the whole answer / " + text,
    () => {
      const p = decidePair(
        "en",
        text,
        edit(alternative),
        edit(alternative),
        vote,
      );
      expect(p.flags).toContain("regional-spelling");
      expect(p.flags).not.toContain("grammar-conflict");
      expect(p.eligible).toBeFalse();
    },
  );
}
// A different name, negative, quantity or modal is never a regional variant.
for (const [source, change] of [
  ["The centre opened in 2024.", "The center opened in 2025."],
  ["I may enrol tomorrow.", "I will enroll tomorrow."],
  ["I did not realise it.", "I realized it."],
  ["The theatre in London is open.", "The theater in Paris is open."],
  ["That was my favourite subject.", "That was his favorite subject."],
  ["The scientist analysed a sample.", "The scientist analysed the sample."],
] as const) {
  test(
    "a change in facts or reference is never just orthography / " + source,
    () => {
      const p = decidePair("en", source, edit(change), edit(change), vote);
      expect(p.flags).not.toContain("regional-spelling");
      expect(p.eligible).toBeFalse();
    },
  );
}

// A collapsed teacher note can describe *why* another look is needed, but
// never becomes an extra answer, stored choice, automatic email or score.
const diagnostic = [
  [
    "de",
    "Die Hypothese, auf der sich das Modell stützt, ist umstritten. Ob sie zutrifft, lassen sich nicht beurteilen.",
    "Die Hypothese, auf der sich das Modell stützt, ist umstritten. Ob sie zutrifft, lässt sich nicht beurteilen.",
    "der",
    "auf die",
  ],
  [
    "en",
    "Little attention have been paid to the budget. The chair asked us remain silent.",
    "Little attention has been paid to the budget. The chair asked us remain silent.",
    "remain",
    "to",
  ],
  [
    "en",
    "The results of the investigation was announced on Friday. I am used to work at night.",
    "The results of the investigation were announced on Friday. I am used to work at night.",
    "",
    "used to working",
  ],
  [
    "de",
    "Die Ergebnisse der Studie ist noch nicht veröffentlicht worden. Wenn ich mein Schloss dabei gehabt hätte, hätte ich das Rad abschließen.",
    "Die Ergebnisse der Studie sind noch nicht veröffentlicht worden. Wenn ich mein Schloss dabei gehabt hätte, hätte ich das Rad abschließen.",
    "",
    "abschließen können",
  ],
] as const;
for (const [language, text, proposed, span, clue] of diagnostic) {
  test(
    "explain the relevant rule privately after a first reading / " + text,
    () => {
      const jobs: Work[] = [];
      const desk = new WritingDesk(
        (j) => jobs.push(j),
        () => 1000,
      );
      const request = (staff: boolean, body: unknown) =>
        desk.handle(language, staff, body);
      const token = "f".repeat(64),
        queue = { action: "queue" },
        status = { action: "status", token };
      expect(
        request(false, {
          action: "request",
          token,
          level: "C2",
          text,
          consent: true,
        }).status,
      ).toBe(202);
      const job = jobs[0]!,
        id = job.id;
      job.finish(edit(proposed), edit(proposed), vote);
      expect(JSON.stringify(request(true, queue))).not.toContain('"guidance"');
      expect(
        request(true, { action: "reveal", initial: "edit", id }).status,
      ).toBe(200);
      const body = request(true, queue).body as {
        rows: import("../../shared/learning-core/src/writing-pilot-contract").ReviewRow[];
      };
      const row = body.rows[0]!;
      expect(row.comparison?.eligible).toBeFalse();
      const note = row.guidance;
      expect(note).toBeDefined();
      expect(JSON.stringify(note)).not.toContain(proposed);
      expect(JSON.stringify(note)).not.toMatch(
        /"(suggestion|corrected|replacement|grade|score|verdict|percentage)"/u,
      );
      // Pick a separate residual issue even when a model already fixed point one.
      expect(note?.focus ?? "").toBe(span);
      const messages = new Set<string>();
      for (const guide of ["fa", "en", "de"] as const) {
        const message = note!.explanation[guide]!;
        messages.add(message);
        expect(message).toContain(clue);
        expect(/\p{Script=Arabic}/u.test(message)).toBe(guide === "fa");
        expect(message.length).toBeLessThan(800);
      }
      expect(messages.size).toBe(3);
      expect(
        request(true, { action: "reveal", initial: "keep", id }).status,
      ).toBe(409);
      expect(JSON.stringify(request(false, status))).not.toContain("guidance");
      expect(
        request(true, {
          action: "decide",
          decision: "clarify",
          id,
          checked: true,
          note: "Please check the intended meaning.",
          category: "form",
        }).status,
      ).toBe(200);
      for (const r of [request(true, queue), request(false, status)]) {
        expect(JSON.stringify(r)).not.toContain("guidance");
        expect(JSON.stringify(r)).not.toContain(note!.explanation.fa);
      }
    },
  );
}

// A local warning can never promote an edit withheld under the existing
// stricter policy. Missing detection is neither evidence of success nor a grade.
for (const [lang, text, corrected, changed] of [
  [
    "en",
    "I think the risks outweighs the possible gains.",
    "I think the risks outweigh the possible gains.",
    "I think the risk outweighs the possible gains.",
  ],
  [
    "de",
    "Wenn die Kosten weiter zunähme, müsste die Stadt reagieren.",
    "Wenn die Kosten weiter zunähmen, müsste die Stadt reagieren.",
    "Wenn der Preis weiter zunähme, müsste die Stadt reagieren.",
  ],
] as const) {
  test(
    "a shared keep cannot hide an independently located issue / " + lang,
    () => {
      expect(decidePair(lang, text, keep, keep, null).flags).toContain(
        "grammar-omitted",
      );
      expect(decidePair(lang, corrected, keep, keep, null).flags).toEqual([]);
      expect(
        decidePair(lang, text, edit(corrected), edit(corrected), vote).eligible,
      ).toBeFalse();
    },
  );
  test(
    "different repairs and the second model's unsafe proposal are identified / " +
      lang,
    () => {
      const p = decidePair(lang, text, edit(changed), edit(changed), vote);
      expect(p.eligible).toBeFalse();
      expect(p.flags).toContain("grammar-conflict");
      const q = decidePair(lang, text, edit(corrected), edit(changed), vote);
      expect(q.flags).toContain("disagree");
      expect(q.flags).toContain("alternative-risk");
      expect(q.eligible).toBeFalse();
    },
  );
}

// Guard against an implementation that blocks everything, treats all
// prompts as ambiguous, or returns everyone's words to the student.
for (const [lang, text, candidate] of [
  [
    "en",
    "The findings, which may affect only 16 people, was published yesterday.",
    "The findings, which may affect only 16 people, were published yesterday.",
  ],
  [
    "de",
    "Die Folgen der Entscheidung war zunächst unklar.",
    "Die Folgen der Entscheidung waren zunächst unklar.",
  ],
  [
    "en",
    "The results of the investigation was announced on Friday.",
    "The results of the investigation were announced on Friday.",
  ],
  [
    "de",
    "Die Ergebnisse der Studie ist noch nicht veröffentlicht worden.",
    "Die Ergebnisse der Studie sind noch nicht veröffentlicht worden.",
  ],
] as const) {
  test(
    "one supported repair with no known residual issue can still reach a teacher / " +
      text,
    () => {
      const result = decidePair(
        lang,
        text,
        edit(candidate),
        edit(candidate),
        vote,
      );
      expect(result.eligible).toBeTrue();
      expect(result.flags).toEqual([]);
      expect(
        decidePair(lang, candidate, edit(text), edit(text), vote).eligible,
      ).toBeFalse();
    },
  );
}
