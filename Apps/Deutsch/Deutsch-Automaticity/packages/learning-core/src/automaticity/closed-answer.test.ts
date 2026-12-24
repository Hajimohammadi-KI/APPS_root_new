import { expect, test } from "bun:test";
import { checkClosedAnswer, closedResponseKind } from "./closed-answer";

const labTask = (prompt: string, ...acceptedAnswers: string[]) => ({
  prompt,
  responseKind: closedResponseKind(prompt),
  acceptedAnswers,
  modality: "writing" as const,
  terminalFullStop: true,
});

test("a one-word gap answer asks for the complete sentence without a misleading list of missing words", () => {
  for (const [language, prompt, answer, fragment] of [
    [
      "en",
      "Complete and write the full sentence: I ___ ready. (be)",
      "I am ready.",
      "am",
    ],
    [
      "de",
      "Ergänze und schreibe den ganzen Satz: Ich ___ bereit. (sein)",
      "Ich bin bereit.",
      "bin",
    ],
  ] as const) {
    expect(
      checkClosedAnswer(labTask(prompt, answer), fragment, language),
    ).toMatchObject({
      verdict: "not_assessed",
      reason: "incomplete",
      spans: [],
    });
  }
});

test("a full declarative cloze may end in an exclamation mark without becoming a grammar error", () => {
  for (const [language, prompt, expected, response] of [
    [
      "en",
      "Complete with am, is or are. Write the full sentence: I ___ ready for the lesson.",
      "I am ready for the lesson.",
      "I am ready for the lesson!",
    ],
    [
      "de",
      "Setze die fehlende Form ein und schreibe die vollständige Antwort auf Deutsch: Ich ___ Studentin.",
      "Ich bin Studentin.",
      "Ich bin Studentin!",
    ],
  ] as const) {
    expect(
      checkClosedAnswer(labTask(prompt, expected), response, language),
    ).toMatchObject({ verdict: "pass", reason: "accepted" });
  }
});

test("a full-sentence gap still accepts an expressive ending when the curriculum calls it a transformation", () => {
  for (const [language, prompt, expected, response] of [
    [
      "en",
      "At a station, two friends are late. Complete with am, is or are; write the full sentence: They ___ late for the train.",
      "They are late for the train.",
      "They are late for the train!",
    ],
    [
      "de",
      "Ergänze die passende Form von sein und schreibe den ganzen Satz: Ihr ___ im richtigen Raum.",
      "Ihr seid im richtigen Raum.",
      "Ihr seid im richtigen Raum!",
    ],
  ] as const) {
    const task = {
      ...labTask(prompt, expected),
      responseKind: "transformation" as const,
    };
    expect(checkClosedAnswer(task, response, language)).toMatchObject({
      verdict: "pass",
      reason: "accepted",
    });
    expect(
      checkClosedAnswer(task, response.replace(/!$/u, "?"), language).verdict,
    ).not.toBe("pass");
    expect(
      checkClosedAnswer(
        { ...task, prompt: `${prompt} End with a full stop.` },
        response,
        language,
      ).verdict,
    ).not.toBe("pass");
  }
});

test("an otherwise matching expressive ending outside the proven full-sentence scope is saved without a score", () => {
  for (const [language, prompt, expected, response] of [
    [
      "en",
      "Complete the sentence with is or are: My parents ___ at home today.",
      "My parents are at home today.",
      "My parents are at home today!",
    ],
    ["de", "Ergänze: Sie ___ .", "Sie kommt.", "Sie kommt!"],
  ] as const) {
    const task = labTask(prompt, expected);
    expect(checkClosedAnswer(task, response, language)).toMatchObject({
      verdict: "not_assessed",
      reason: "unmatched",
    });
    expect(
      checkClosedAnswer(
        { ...task, prompt: `${prompt} End with a full stop.` },
        response,
        language,
      ).verdict,
    ).toBe("needs_repair");
  }
});

test("expressive punctuation cannot excuse wrong words, an explicitly requested full stop, or a question mark", () => {
  const task = labTask(
    "Complete with am, is or are. Write the full sentence: I ___ ready for the lesson.",
    "I am ready for the lesson.",
  );
  expect(
    checkClosedAnswer(task, "I be ready for the lesson!", "en").verdict,
  ).not.toBe("pass");
  expect(
    checkClosedAnswer(task, "I am ready for the lesson?", "en").verdict,
  ).not.toBe("pass");
  expect(
    checkClosedAnswer(
      { ...task, prompt: task.prompt + " End with a full stop." },
      "I am ready for the lesson!",
      "en",
    ).verdict,
  ).not.toBe("pass");
  expect(
    checkClosedAnswer(
      { ...task, prompt: task.prompt + " Copy the punctuation exactly." },
      "I am ready for the lesson!",
      "en",
    ).verdict,
  ).not.toBe("pass");
  expect(
    checkClosedAnswer(task, "I am ready for the lesson!!", "en").verdict,
  ).not.toBe("pass");
});

test("bare be cannot pass or remain unexplained in an explicitly present-tense am/is/are gap", () => {
  const task = labTask(
    "Complete with am, is or are. Write the full sentence: I ___ ready for the lesson.",
    "I am ready for the lesson.",
  );
  expect(
    checkClosedAnswer(task, "I be ready for the lesson.", "en"),
  ).toMatchObject({ verdict: "needs_repair", reason: "agreement" });
  // A different context never inherits this bounded present-tense decision.
  expect(
    checkClosedAnswer(
      { ...task, prompt: "Complete: It is essential that I ___ ready." },
      "I be ready for the lesson.",
      "en",
    ).verdict,
  ).toBe("not_assessed");
});

test("a Lab prompt names its response kind as the learning path does", () => {
  expect(closedResponseKind("Complete the sentence: I ___ here.")).toBe(
    "cloze",
  );
  expect(closedResponseKind("Correct the sentence: She go home.")).toBe(
    "correction",
  );
  expect(
    closedResponseKind(
      "Korrigiere die vorgegebene Form: Ich bin gestern krank.",
    ),
  ).toBe("correction");
  expect(
    closedResponseKind(
      "Wähle die passende Form und schreibe sie vollständig auf Deutsch: A: drei Kinder / B: drei Kinds",
    ),
  ).toBe("choice");
  expect(closedResponseKind("Rewrite the sentence in the passive.")).toBe(
    "transformation",
  );
});

test("only a stored form passes; the other offered option is certainly wrong", () => {
  const task = labTask(
    "Complete the sentence with so or such: The film was _____ exciting.",
    "The film was so exciting.",
  );
  expect(
    checkClosedAnswer(task, "The film was so exciting", "en"),
  ).toMatchObject({ verdict: "pass", reason: "accepted", spans: [] });
  const option = checkClosedAnswer(task, "The film was such exciting.", "en");
  expect(option).toMatchObject({ verdict: "needs_repair", reason: "option" });
  expect(option.feedback).toBe(
    "This is one of the given options, but not the one that fits here. The stored answer has “so” where you wrote “such”.",
  );
  expect(option.spans).toHaveLength(1);
});

test("an answer that is not certainly wrong is saved without a score, never marked wrong", () => {
  const task = labTask(
    "Ergänze die Lücke: Es regnet; ___ gehe ich raus. (obwohl / trotzdem)",
    "Es regnet; trotzdem gehe ich raus.",
  );
  const other = checkClosedAnswer(
    task,
    "Es regnet; dennoch gehe ich raus.",
    "de",
  );
  expect(other).toMatchObject({ verdict: "not_assessed", reason: "unmatched" });
  expect(other.feedback.startsWith("Ohne Bewertung gespeichert: ")).toBe(true);
  expect(
    checkClosedAnswer(task, "Es regnet; obwohl gehe ich raus.", "de").verdict,
  ).toBe("needs_repair");
});

test("the unchanged sentence to correct and a wrong case are certainly wrong", () => {
  const task = labTask(
    "Correct the sentence: She go to work every day.",
    "She goes to work every day.",
  );
  expect(
    checkClosedAnswer(task, "She go to work every day.", "en").reason,
  ).toBe("unchanged");
  expect(
    checkClosedAnswer(task, "she goes to work every day.", "en").reason,
  ).toBe("case");
});

test("the same words with a different mark are certainly wrong; a possibly optional comma is not", () => {
  const statement = labTask("Ergänze: Sie ___.", "Sie kommt.");
  for (const answer of ["Sie kommt?", "Sie kommt...", "Sie kommt. ."])
    expect(
      `${answer} ${checkClosedAnswer(statement, answer, "de").reason}`,
    ).toBe(`${answer} punctuation`);
  expect(checkClosedAnswer(statement, "Sie kommt!", "de").verdict).toBe(
    "not_assessed",
  );
  const clause = labTask(
    "Ergänze: Ich weiß, ___ er kommt.",
    "Ich weiß, dass er kommt.",
  );
  expect(
    checkClosedAnswer(clause, "Ich weiß dass er kommt.", "de"),
  ).toMatchObject({
    verdict: "needs_repair",
    reason: "punctuation",
  });
  // A comma before an infinitive group without um/ohne/statt may be left out.
  const infinitive = labTask(
    "Ergänze: Ich versuche, früher ___. (aufstehen)",
    "Ich versuche, früher aufzustehen.",
  );
  expect(
    checkClosedAnswer(infinitive, "Ich versuche früher aufzustehen.", "de")
      .verdict,
  ).toBe("not_assessed");
  const purpose = labTask(
    "Ergänze: Sie lernt, ___ die Prüfung zu bestehen.",
    "Sie lernt, um die Prüfung zu bestehen.",
  );
  expect(
    checkClosedAnswer(purpose, "Sie lernt um die Prüfung zu bestehen.", "de")
      .reason,
  ).toBe("punctuation");
  // English commas are often optional: a comma-only difference stays unscored.
  const english = labTask(
    "Complete the sentence: After lunch, we ___ home.",
    "After lunch, we went home.",
  );
  expect(
    checkClosedAnswer(english, "After lunch we went home.", "en").verdict,
  ).toBe("not_assessed");
  expect(
    checkClosedAnswer(english, "After lunch, we went home?", "en").reason,
  ).toBe("punctuation");
});

test("a confirmed typo in fixed cloze text prompts a repair only when the rest matches", () => {
  for (const [language, prompt, answer, typo, word] of [
    [
      "de",
      "Ergänze: Ich ___ jeden Morgen um sieben Uhr auf.",
      "Ich stehe jeden Morgen um sieben Uhr auf.",
      "Mogen",
      "Morgen",
    ],
    [
      "en",
      "My friend ___ coffee every morning. (drink)",
      "My friend drinks coffee every morning.",
      "mornig",
      "morning",
    ],
  ] as const) {
    const task = labTask(prompt, answer);
    const response = answer.replace(word, typo);
    const check = checkClosedAnswer(task, response, language);
    expect(check).toMatchObject({
      verdict: "needs_repair",
      reason: "spelling",
    });
    expect(check.spans).toHaveLength(1);
    expect(response.slice(check.spans[0]!.start, check.spans[0]!.end)).toBe(
      typo,
    );
    expect(check.feedback).toContain(word);
    expect(checkClosedAnswer(task, answer, language).verdict).toBe("pass");
    expect(
      checkClosedAnswer(task, response + " Again.", language).verdict,
    ).toBe("not_assessed");
    expect(
      checkClosedAnswer({ ...task, modality: "speaking" }, response, language)
        .verdict,
    ).toBe("not_assessed");
    expect(
      checkClosedAnswer({ ...task, prompt: "___" }, response, language).verdict,
    ).toBe("not_assessed");
  }
  expect(
    checkClosedAnswer(
      labTask("I ___ every morning.", "I walk every morning."),
      "I talk every morning.",
      "en",
    ).verdict,
  ).toBe("not_assessed");
});
