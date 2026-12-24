import { expect, test } from "bun:test";
import { conversationFollowup } from "./conversation-followup";

test("a follow-up responds to a learner's local text and asks for more detail", () => {
  expect(conversationFollowup("en", "I live in Berlin.")?.kind).toBe("place");
  expect(
    conversationFollowup("en", "I like it because the parks are nearby.")?.kind,
  ).toBe("reason");
  expect(conversationFollowup("de", "Ich wohne in Berlin.")?.kind).toBe(
    "place",
  );
  expect(
    conversationFollowup("de", "Ich mag das, weil ich Freunde treffe.")?.kind,
  ).toBe("reason");
  expect(conversationFollowup("en", "What do you like?")?.kind).toBe(
    "question",
  );
  expect(conversationFollowup("de", "?")).toBeNull();
  expect(conversationFollowup("en", "   ")).toBeNull();
});

test("a learner's introductory question gets a simulated reply, not a request to answer it again", () => {
  const english = conversationFollowup(
    "en",
    "My name is Sara. I live in Berlin. I like art. How about you?",
  );
  expect(english?.kind).toBe("question");
  expect(english?.prompt).toContain("practice conversation");
  expect(english?.prompt).not.toContain("answer the question you just asked");
  const german = conversationFollowup("de", "Ich wohne in Berlin. Und du?");
  expect(german?.kind).toBe("question");
  expect(german?.prompt).toContain("Übungsgespräch");
  expect(german?.prompt).not.toContain("selbst beantworten");
});

test("directions and negative descriptions get relevant follow-ups without invented facts", () => {
  expect(
    conversationFollowup("en", "How can I get to the station?")?.prompt,
  ).toMatch(/starting|start/i);
  expect(
    conversationFollowup("en", "I live in Berlin, but I dislike it.")?.prompt,
  ).not.toMatch(/what do you like/i);
});

test("reciprocal questions follow the stated context and repeated prompts are avoided", () => {
  const english = conversationFollowup(
    "en",
    "I work as a teacher. How about you?",
  );
  expect(english?.prompt).toMatch(/work|team/i);
  expect(english?.prompt).toContain("practice conversation");
  const german = conversationFollowup(
    "de",
    "Ich arbeite als Lehrerin. Und du?",
  );
  expect(german?.prompt).toMatch(/Arbeit|arbeite/i);
  expect(
    conversationFollowup("en", "I don't work. How about you?")?.prompt,
  ).toMatch(/work options/i);
  expect(
    conversationFollowup("de", "Ich bin arbeitslos. Und du?")?.prompt,
  ).toMatch(/Arbeitssuche/i);
  const first = conversationFollowup("en", "Here is my answer.");
  const second = conversationFollowup("en", "Another answer.", {
    avoidPrompt: first?.prompt ?? "",
  });
  expect(second?.prompt).not.toBe(first?.prompt);
});

test("reciprocal replies distinguish studying, occupations, and looking for work", () => {
  const student = conversationFollowup("en", "I am a student. How about you?");
  expect(student?.prompt).toMatch(/stud(?:y|ies)/iu);
  expect(student?.prompt).not.toContain("your work");
  expect(
    conversationFollowup("en", "I am a nurse. How about you?")?.prompt,
  ).toContain("work");
  expect(
    conversationFollowup("de", "Ich bin Studentin. Und du?")?.prompt,
  ).toMatch(/studium/iu);
  expect(
    conversationFollowup("de", "Ich suche eine Stelle. Und du?")?.prompt,
  ).toMatch(/arbeitssuche/iu);
  expect(
    conversationFollowup("en", "I am not a student. How about you?")?.prompt,
  ).not.toContain("your studies");
  expect(
    conversationFollowup("de", "Ich bin keine Studentin. Und du?")?.prompt,
  ).not.toContain("deinem Studium");
});

test("four follow-up turns avoid all earlier prompts without grading the text", () => {
  for (const language of ["en", "de"] as const) {
    const questions: string[] = [];
    for (let turn = 0; turn < 4; turn++) {
      const prompt = conversationFollowup(language, "A simple answer.", {
        avoidPrompts: questions,
      })?.prompt;
      expect(prompt).toBeDefined();
      expect(questions).not.toContain(prompt);
      if (prompt) questions.push(prompt);
    }
    expect(new Set(questions).size).toBe(4);
  }
});

test("guided conversation changes with the selected level and topic", () => {
  const response = "I enjoy learning because it helps me understand new ideas.";
  const beginner = conversationFollowup("en", response, {
    level: "A1",
    topic: "Introducing yourself",
    task: "Introduce yourself and ask your partner a question.",
  });
  const advanced = conversationFollowup("en", response, {
    level: "C2",
    topic: "What counts as reliable knowledge",
    task: "Discuss the limits of evidence.",
  });
  expect(beginner?.prompt).not.toBe(advanced?.prompt);
  expect(advanced?.prompt).toMatch(/premise|assumption|evidence/i);
  expect(advanced?.goalFa).toBeTruthy();
  const travel = conversationFollowup("en", response, {
    level: "A1",
    topic: "A trip",
    task: "Ask about travel plans.",
  });
  expect(travel?.prompt).not.toBe(beginner?.prompt);
});

test("all twelve language-level paths provide eight distinct contextual turns and stop", () => {
  for (const language of ["en", "de"] as const) {
    for (const level of ["A1", "A2", "B1", "B2", "C1", "C2"] as const) {
      const previousTurns: { prompt: string; answer: string }[] = [];
      const response =
        language === "en"
          ? "For example, I learn with a friend."
          : "Zum Beispiel lerne ich mit einer Freundin.";
      for (let turn = 0; turn < 8; turn++) {
        const result = conversationFollowup(language, response, {
          level,
          topic: "Learning",
          task: "Talk about learning together.",
          previousTurns,
        });
        expect(result).not.toBeNull();
        expect(previousTurns.map((row) => row.prompt)).not.toContain(
          result!.prompt,
        );
        expect(result!.prompt.length).toBeLessThanOrEqual(500);
        expect(result!.goalFa).toBeTruthy();
        previousTurns.push({ prompt: result!.prompt, answer: response });
      }
      expect(
        conversationFollowup(language, response, { level, previousTurns }),
      ).toBeNull();
    }
  }
});

test("guided replies react to disagreement, uncertainty, questions and the preceding exchange", () => {
  const options = {
    level: "C1",
    topic: "Evidence",
    task: "Compare sources.",
  } as const;
  const uncertain = conversationFollowup(
    "en",
    "I am not sure whether that is reliable.",
    options,
  );
  const disagree = conversationFollowup(
    "en",
    "I disagree with this claim.",
    options,
  );
  const reason = conversationFollowup(
    "en",
    "I prefer it because the source is independent.",
    options,
  );
  const question = conversationFollowup("en", "What about you?", options);
  expect(
    new Set([
      uncertain?.prompt,
      disagree?.prompt,
      reason?.prompt,
      question?.prompt,
    ]).size,
  ).toBe(4);
  expect(uncertain?.prompt).toMatch(/uncertain|uncertainty/i);
  expect(disagree?.prompt).toMatch(/another|alternative|different/i);
  expect(question?.prompt).toMatch(/role-play/i);
  const next = conversationFollowup("en", "A specific answer.", {
    ...options,
    previousTurns: [{ prompt: reason!.prompt, answer: "I disagree." }],
  });
  expect(next?.reviewFa).toBeTruthy();
  expect(next?.prompt).not.toBe(reason?.prompt);
});

test("guided replies respond to the learner's actual wording while keeping the saved question stable", () => {
  const options = { level: "C2", topic: "Evidence", task: "Compare sources." };
  const children = conversationFollowup(
    "en",
    "The participants were children, and the intervention was banned.",
    options,
  );
  const adults = conversationFollowup(
    "en",
    "The participants were adults, and the intervention was mandatory.",
    options,
  );
  expect(children?.responseCue).toContain("children");
  expect(children?.responseCue).toContain("restriction");
  expect(adults?.responseCue).toContain("adults");
  expect(adults?.responseCue).toContain("requirement");
  expect(children?.responseCue).not.toBe(adults?.responseCue);
  expect(children?.prompt).toBe(adults?.prompt);
  const negative = conversationFollowup(
    "en",
    "The policy was not banned.",
    options,
  );
  expect(negative?.responseCue).toContain("not banned");
  expect(negative?.responseCue).not.toContain("policy is banned");
  const german = conversationFollowup("de", "Die Regel war verboten.", options);
  expect(german?.responseCue).toContain("verboten");
  expect(german?.responseCue).toContain("Einschränkung");
  const bounded = conversationFollowup(
    "en",
    `A statement \u202e${"x".repeat(800)}`,
    options,
  );
  expect(bounded?.responseCue?.length).toBeLessThan(300);
  expect(bounded?.responseCue).not.toContain("\u202e");
});

test("guided dialogue asks different source-specific questions without changing saved prompt keys", () => {
  for (const level of ["A1", "A2", "B1", "B2", "C1", "C2"]) {
    const options = { level, topic: "Evidence", task: "Compare sources." };
    const experiment = conversationFollowup(
      "en",
      "Reliable knowledge comes from repeatable experiments.",
      options,
    );
    const expert = conversationFollowup(
      "en",
      "Reliable knowledge comes from expert testimony.",
      options,
    );
    expect(experiment?.prompt).toBe(expert?.prompt);
    expect(experiment?.responseCue).toMatch(/experiment.*\?/iu);
    expect(expert?.responseCue).toMatch(/expert.*\?/iu);
    expect(experiment?.responseCue).not.toBe(expert?.responseCue);
    const both = conversationFollowup(
      "en",
      "Experiments and expert testimony both need checking.",
      options,
    );
    expect(both?.responseCue).toMatch(/experiment.*expert.*\?/iu);
    const negated = conversationFollowup(
      "en",
      "I do not trust expert testimony.",
      options,
    );
    expect(negated?.responseCue).toContain("do not trust");
    expect(negated?.responseCue).not.toMatch(/you trust|you agree/iu);
  }
  const options = { level: "C2", topic: "Wissen", task: "Quellen prüfen." };
  const experiment = conversationFollowup(
    "de",
    "Verlässliches Wissen stammt aus wiederholbaren Experimenten.",
    options,
  );
  const expert = conversationFollowup(
    "de",
    "Verlässliches Wissen stammt aus den Aussagen von Fachleuten.",
    options,
  );
  expect(experiment?.prompt).toBe(expert?.prompt);
  expect(experiment?.responseCue).toMatch(/Experiment.*\?/iu);
  expect(expert?.responseCue).toMatch(/Fachleut.*\?/iu);
});

test("a relevant learner question receives a bounded role-play answer", () => {
  const en = conversationFollowup(
    "en",
    "How can we evaluate expert testimony?",
    {
      level: "C2",
      topic: "Evidence",
    },
  );
  const de = conversationFollowup(
    "de",
    "Wie prüfen wir Aussagen von Fachleuten?",
    {
      level: "C2",
      topic: "Wissen",
    },
  );
  expect(en?.responseCue).toMatch(/expert.*(?:independen|qualif)/iu);
  expect(de?.responseCue).toMatch(/Fachleut.*(?:unabhängig|Qualifikation)/iu);
  expect(en?.prompt).toBe(
    "Topic: Evidence. For my part in this role-play, I would check where a claim came from. Identify an implicit premise in your position. What evidence would warrant it?",
  );
  expect(de?.prompt).toBe(
    "Thema: Wissen. Als Gegenrolle in diesem Rollenspiel: Ich würde zuerst die Herkunft der Aussage prüfen. Benenne eine implizite Prämisse deiner Position. Welche Belege würden sie rechtfertigen?",
  );
  // A direct introduction question must not be overridden by an earlier mention.
  expect(
    conversationFollowup("en", "I read about experts. What is your name?", {
      level: "C2",
      topic: "Evidence",
    })?.prompt,
  ).toMatch(/name is Alex/iu);
});

test("questions containing uncertainty are answered as questions", () => {
  const en = conversationFollowup("en", "Might an expert be mistaken?", {
    level: "C2",
    topic: "Evidence",
  });
  const de = conversationFollowup("de", "Könnte ein Experte irren?", {
    level: "C2",
    topic: "Wissen",
  });
  expect(en?.kind).toBe("question");
  expect(de?.kind).toBe("question");
  expect(en?.responseCue).toMatch(/expert.*qualif/iu);
  expect(de?.responseCue).toMatch(/Fachleut.*Qualifikation/iu);
  // These original prompts remain the lookup keys for previously saved drafts.
  expect(en?.prompt).toBe(
    "Topic: Evidence. Let's keep that uncertainty visible. Two agreeing sources may depend on the same original source. Identify an implicit premise in your position. What evidence would warrant it?",
  );
  expect(de?.prompt).toBe(
    "Thema: Wissen. Halten wir diese Unsicherheit fest. Zwei übereinstimmende Quellen können dieselbe Ursprungsquelle haben. Benenne eine implizite Prämisse deiner Position. Welche Belege würden sie rechtfertigen?",
  );
});

test("guided conversation bounds inputs and never turns empty text into a response", () => {
  expect(conversationFollowup("en", "?", { level: "C2" })).toBeNull();
  expect(
    conversationFollowup("en", "x".repeat(10001), { level: "C2" }),
  ).toBeNull();
  const result = conversationFollowup("en", "A response.", {
    level: "C2",
    topic: "x".repeat(2000),
    task: "y".repeat(5000),
  });
  expect(result?.prompt.length).toBeLessThanOrEqual(500);
  expect(result?.prompt).not.toContain("undefined");
});

test("guided questions get a simulated answer for names, place, work and study", () => {
  const probes = {
    en: [
      ["What is your name?", "Alex"],
      ["Where do you live?", "small town"],
      ["What are you studying?", "languages"],
      ["What do you do?", "small team"],
      ["How do I get to the station?", "starting point"],
    ],
    de: [
      ["Wie heißt du?", "Alex"],
      ["Wo wohnst du?", "kleinen Stadt"],
      ["Was studierst du?", "Sprachen"],
      ["Was machst du beruflich?", "kleinen Team"],
      ["Wie komme ich zum Bahnhof?", "Startpunkt"],
    ],
  } as const;
  for (const language of ["en", "de"] as const) {
    for (const [response, phrase] of probes[language]) {
      expect(
        conversationFollowup(language, response, {
          level: "A1",
          topic: "A conversation",
        })?.prompt,
      ).toContain(phrase);
    }
    for (const topic of [
      "Travel",
      "Learning",
      "Technology",
      "Evidence",
      "Work",
      "Health",
      "Society",
      "Everyday",
    ]) {
      const prompt = conversationFollowup(language, "A response.", {
        level: "B2",
        topic,
      })?.prompt;
      expect(prompt).toContain(topic);
      expect(prompt?.length).toBeLessThanOrEqual(500);
    }
  }
});

test("German guided reactions also distinguish uncertainty, disagreement and reason", () => {
  const options = { level: "C2", topic: "Quellen und Wissen" } as const;
  const prompts = [
    "Ich bin unsicher.",
    "Ich widerspreche.",
    "Das stimmt, weil die Quelle unabhängig ist.",
    "Zum Beispiel gibt es zwei Quellen.",
    "Und du?",
    "Eine kurze Aussage.",
  ].map((response) => conversationFollowup("de", response, options)?.prompt);
  expect(new Set(prompts).size).toBe(6);
  expect(prompts[0]).toContain("Unsicherheit");
  expect(
    conversationFollowup("de", "Eine Aussage.", { level: "Z9" }),
  ).toBeNull();
  const avoided = Array.from(
    { length: 8 },
    (_, count) =>
      conversationFollowup("de", "Eine Aussage.", {
        ...options,
        previousTurns: Array.from({ length: count }, () => ({
          prompt: "Earlier question",
          answer: "Earlier answer",
        })),
      })!.prompt,
  );
  expect(
    conversationFollowup("de", "Eine Aussage.", {
      ...options,
      avoidPrompts: avoided,
    }),
  ).toBeNull();
});

test("W32 guided follow-up uses an explicit student introduction without guessing from a negation", () => {
  for (const [language, positive, negative, quote, phrase] of [
    [
      "en",
      "I am a student. How about you?",
      "I am not a student. How about you?",
      "She said “I am a student.” How about you?",
      "studies",
    ],
    [
      "de",
      "Ich bin Studentin. Und du?",
      "Ich bin keine Studentin. Und du?",
      "Sie sagte „Ich bin Studentin.“ Und du?",
      "Studium",
    ],
  ] as const) {
    const next = (text: string) =>
      conversationFollowup(language, text, {
        level: "A1",
        topic: language === "en" ? "Introducing yourself" : "Sich vorstellen",
      });
    expect(next(positive)?.prompt).toContain(phrase);
    expect(next(positive)?.goalFa).toContain("تحصیل");
    expect(next(negative)?.prompt).not.toContain(phrase);
    expect(next(quote)?.prompt).not.toContain(phrase);
  }
});
