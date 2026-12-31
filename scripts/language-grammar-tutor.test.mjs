import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { compatibleTutorEdits } from "../shared/learning-core/src/writing-conflicts.ts";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "../shared/learning-core/src/correction-feedback.ts";

const source = readFileSync(
  new URL("../shared/language-web/grammar-tutor.js", import.meta.url),
  "utf8",
);
function setup(entries = [], responses = []) {
  const calls = [];
  const window = {
    AutomaticityText: {
      compatibleTutorEdits,
      buildCorrectionFeedback,
      renderCorrectionFeedback,
      personalAI: {
        async review(body, allowed) {
          calls.push({ options: { method: "GET" } });
          const status = responses.shift();
          if (!status?.connected) return status;
          if (!allowed()) return { reason: "disabled" };
          calls.push({
            options: { method: "POST", body: JSON.stringify(body) },
          });
          return responses.shift();
        },
      },
    },
  };
  vm.runInNewContext(source, {
    window,
    localStorage: { getItem: (key) => new Map(entries).get(key) ?? null },
    fetch: async (url, options) => {
      calls.push({ url, options });
      const body = responses.shift();
      if (body instanceof Error) throw body;
      return { ok: true, json: async () => body };
    },
    AbortSignal,
  });
  return { tutor: window.languageGrammarTutor, calls, window };
}
const request = {
  language: "de",
  topic: "Perfekt",
  rule: "haben + teilgenommen",
  prompt: "Schreibe einen Satz",
  response: "Ich bin teilgenommen.",
  intendedMeaningFa: "من شرکت کرده‌ام.",
};
test("the grammar report respects the selected explanation language on both sites", () => {
  for (const [language, saved, explicit, expected] of [
    ["de", "Deutsch", undefined, "de"],
    ["de", "English", undefined, "en"],
    ["en", "de", undefined, "de"],
    ["en", "en", undefined, "en"],
    ["en", "fa", "Deutsch", "de"],
    ["de", "Deutsch", "فارسی", "fa"],
    ["de", "Deutsch", "en", "en"],
    ["en", "invalid", undefined, "fa"],
  ]) {
    const key =
      language === "en"
        ? "english-explanation-language"
        : "deutsch-automaticity:explanation-language";
    const { tutor, window } = setup([[key, saved]]);
    let seen;
    window.AutomaticityText.buildCorrectionFeedback = (input) => {
      seen = input;
      return buildCorrectionFeedback(input);
    };
    tutor.render({ ...request, language, supportLanguage: explicit });
    expect(seen.supportLanguage).toBe(expected);
  }
});

test("a grammatical rewrite cannot replace the speaker or reverse the meaning in the browser", async () => {
  for (const [language, response, altered, fragment, replacement] of [
    [
      "de",
      "Ich kann den Graphen erklären.",
      "Wir können den Graphen erklären.",
      "Ich kann",
      "Wir können",
    ],
    [
      "en",
      "I cannot explain the algorithm.",
      "I can explain the algorithm.",
      "cannot",
      "can",
    ],
  ]) {
    for (const [correctedSentence, correctedGerman, original, correction] of [
      [altered, altered, response, altered],
      [response, response, fragment, replacement],
      [response, altered, response, response],
    ]) {
      const evaluation = {
        verdict: "needs_revision",
        targetUsed: true,
        complete: true,
        correctedSentence,
        correctedGerman,
        feedbackPoints: [{ type: "grammar", message: "Check" }],
        issueTypes: ["grammar"],
        errors: [
          {
            category: "grammar",
            original,
            correction,
            kind: "error",
            explanation: "Suggestion",
          },
        ],
      };
      const { tutor } = setup(
        [],
        [{ connected: true }, { text: JSON.stringify(evaluation) }],
      );
      expect(
        (await tutor.request({ ...request, language, response }, true)).reason,
      ).toBe("invalid_response");
    }
  }
});
test("the graph still checks an explicit pass when no local rewrite is displayed", async () => {
  const response = "Can you explains the algorithm?";
  const evaluation = {
    verdict: "correct",
    targetUsed: true,
    complete: true,
    correctedSentence: response,
    feedbackPoints: [{ type: "grammar", message: "ok" }],
    issueTypes: [],
    errors: [],
  };
  const { tutor, window } = setup(
    [],
    [{ connected: true }, { text: JSON.stringify(evaluation) }],
  );
  // A stale local presentation layer need not have supplied a rewrite.
  window.AutomaticityText.buildCorrectionFeedback = () => ({
    correction: null,
  });
  expect(
    (await tutor.request({ ...request, language: "en", response }, true))
      .reason,
  ).toBe("invalid_response");
});
test("new learners can opt in to personal feedback, explicit disabled choices stay disabled", async () => {
  expect(setup().tutor.allowed("de")).toBe(true);
  expect(setup().tutor.allowed("en")).toBe(true);
  for (const [language, key, value] of [
    ["de", "GrammarAutomaticityV11_de", { learner: { allowOnlineAI: false } }],
    [
      "en",
      "study-suite:learner-profile:v1",
      { privacy: { allowOnlineAI: false } },
    ],
  ]) {
    const { tutor, calls } = setup([[key, JSON.stringify(value)]]);
    expect(tutor.allowed(language)).toBe(false);
    expect((await tutor.request({ ...request, language }, true)).reason).toBe(
      "disabled",
    );
    expect(calls).toHaveLength(0);
  }
});
test("unreadable preferences fail closed rather than transmitting a learner sentence", async () => {
  const { tutor, calls } = setup([["GrammarAutomaticityV11_de", "{broken"]]);
  expect((await tutor.request(request, true)).reason).toBe(
    "preferences_unreadable",
  );
  expect(calls).toHaveLength(0);
});
test("an active stored refusal wins across current profile sources; retired data cannot undo a new current choice", () => {
  expect(
    setup([
      [
        "study-suite:learner-profile:v1",
        JSON.stringify({ privacy: { allowOnlineAI: true } }),
      ],
      [
        "grammar-automaticity:v27",
        JSON.stringify({ settings: { onlineFeedback: false } }),
      ],
    ]).tutor.allowed("en"),
  ).toBe(false);
  expect(
    setup([
      [
        "study-suite:learner-profile:v1",
        JSON.stringify({ privacy: { allowOnlineAI: true } }),
      ],
      [
        "GrammarAutomaticityV11_en",
        JSON.stringify({ learner: { allowOnlineAI: false } }),
      ],
    ]).tutor.allowed("en"),
  ).toBe(true);
});
test("connection failure is distinct from a learner disabling online feedback", async () => {
  const { tutor, calls } = setup(
    [],
    [{ connected: false, reason: "provider_disconnected" }],
  );
  expect((await tutor.request(request, true)).reason).toBe(
    "provider_disconnected",
  );
  expect(calls).toHaveLength(1);
});
test("turning online feedback off while status loads prevents sending the sentence", async () => {
  let stored = null;
  const calls = [];
  const window = {
    AutomaticityText: {
      personalAI: {
        async review(_body, allowed) {
          calls.push("GET");
          stored = JSON.stringify({ learner: { allowOnlineAI: false } });
          return allowed() ? {} : { reason: "disabled" };
        },
      },
    },
  };
  vm.runInNewContext(source, {
    window,
    AbortSignal,
    localStorage: {
      getItem: (key) => (key === "GrammarAutomaticityV11_de" ? stored : null),
    },
    fetch: async (_url, options) => {
      calls.push(options.method || "GET");
      stored = JSON.stringify({ learner: { allowOnlineAI: false } });
      return { ok: true, json: async () => ({ connected: true }) };
    },
  });
  expect(
    (await window.languageGrammarTutor.request(request, true)).reason,
  ).toBe("disabled");
  expect(calls).toEqual(["GET"]);
});
test("both target languages send an explicit authorized request and retain rich tutor feedback", async () => {
  for (const language of ["de", "en"]) {
    // Sprachabhängige Antwort und Korrektur müssen dieselbe Aussage tragen.
    const response =
      language === "de" ? request.response : "I has participated.";
    const evaluation = {
      verdict: "needs_revision",
      targetUsed: true,
      complete: true,
      correctedSentence:
        language === "de" ? "Ich habe teilgenommen." : "I have participated.",
      feedbackPoints: [
        { type: "grammar", message: "Use the correct auxiliary." },
      ],
      issueTypes: ["grammar"],
      errors: [
        {
          category: "Auxiliary",
          original: language === "de" ? "bin" : "has",
          correction: language === "de" ? "habe" : "have",
          explanation:
            language === "de" ? "Perfekt with haben" : "I takes have",
        },
      ],
      translationFa: "من شرکت کرده‌ام.",
    };
    const { tutor, calls } = setup(
      [],
      [
        { connected: true },
        {
          text: JSON.stringify(evaluation),
          providerLabel: "OpenAI",
          model: "test",
        },
      ],
    );
    const result = await tutor.request(
      { ...request, language, response },
      true,
    );
    expect(result.ok).toBe(true);
    expect(result.evaluation.translationFa).toBe(evaluation.translationFa);
    const sent = JSON.parse(calls[1].options.body);
    expect(sent.consent).toBe(true);
    expect(sent.targetLanguage).toBe(language);
    expect(sent.learnerInput).toBe(response);
  }
});
test("malformed and contradictory AI outputs never become a valid correction", async () => {
  for (const text of [
    "not JSON",
    JSON.stringify({
      verdict: "correct",
      targetUsed: true,
      complete: true,
      feedbackPoints: [],
      errors: [{ kind: "error" }],
    }),
  ]) {
    const { tutor } = setup([], [{ connected: true }, { text }]);
    expect((await tutor.request(request, true)).reason).toBe(
      "invalid_response",
    );
  }
});
test("desktop feedback rejects a correct verdict that also reports real issues", async () => {
  const window = {};
  window.AutomaticityText = {
    personalAI: {
      status: async () => ({ connected: true }),
      review: async () => ({
        text: JSON.stringify({
          verdict: "correct",
          targetUsed: true,
          complete: true,
          feedbackPoints: [{ type: "grammar", message: "Wrong auxiliary." }],
          issueTypes: ["target_grammar"],
        }),
      }),
    },
  };
  vm.runInNewContext(source, {
    window,
    localStorage: { getItem: () => null },
    AbortSignal,
  });
  expect(
    (await window.languageGrammarTutor.request(request, true)).reason,
  ).toBe("invalid_response");
});
test("offline guidance explains the reported German sentence and leaves unknown models unverified", () => {
  const { tutor } = setup();
  const example = tutor.render(
    {
      language: "de",
      response: "Ich bin bis B2 in Deutschkurs teilgenommen.",
      verdict: "not_assessed",
    },
    { ok: false, message: "Offline" },
  );
  expect(example).toContain(
    "Ich habe an einem Deutschkurs bis zum Niveau B2 teilgenommen.",
  );
  expect(example).toContain("یادگیری ماشین");
  expect(example).toContain("فعل کمکی");
  const unknown = tutor.render(
    {
      language: "de",
      response: "unknown response",
      correction: "unrelated model",
      verdict: "not_assessed",
    },
    { ok: false },
  );
  expect(unknown).not.toContain("unrelated model");
});
test("malformed nested feedback cannot throw during rendering", async () => {
  const broken = {
    verdict: "needs_revision",
    targetUsed: true,
    complete: true,
    feedbackPoints: [{ type: "grammar", message: "Check" }],
    issueTypes: [],
    errors: "invalid",
    grammarRule: { examples: "invalid" },
  };
  const { tutor } = setup(
    [],
    [{ connected: true }, { text: JSON.stringify(broken) }],
  );
  expect((await tutor.request(request, true)).reason).toBe("invalid_response");
});
test("the legacy German-only desktop bridge never receives English production", async () => {
  let sent = 0;
  const window = {
    studyAI: {
      status: async () => ({ connected: true }),
      explain: async () => {
        sent++;
      },
    },
  };
  vm.runInNewContext(source, {
    window,
    AbortSignal,
    localStorage: { getItem: () => null },
  });
  expect(
    (
      await window.languageGrammarTutor.request(
        { ...request, language: "en" },
        true,
      )
    ).reason,
  ).toBe("personal_required");
  expect(sent).toBe(0);
});

test("the offline open-writing tutor shows bounded edits and preserves meaning and explicit closed assessments", () => {
  const { tutor, calls } = setup();
  for (const [language, response, expected] of [
    ["en", "She go to school.", "She goes to school."],
    ["de", "Ich gehen zur Schule.", "Ich gehe zur Schule."],
  ]) {
    const context = { ...request, language, response };
    const html = tutor.render(context, { ok: false, message: "Offline" });
    expect(html).toContain(expected);
    expect(html).toContain(response);
    expect(html).toContain("not_assessed");
    expect(html).toContain(request.intendedMeaningFa);
    expect(
      tutor.render({
        ...context,
        verdict: "not_assessed",
        correction: "a reference",
      }),
    ).not.toContain(expected);
    expect(calls).toHaveLength(0);
  }
});
test("reject fabricated quotes and a purportedly correct response silently rewritten by a model", async () => {
  const sample = {
    complete: true,
    targetUsed: true,
    verdict: "correct",
    feedbackPoints: [{ type: "grammar", message: "ok" }],
    issueTypes: [],
    correctedSentence: "Ich habe teilgenommen.",
  };
  for (const evaluation of [
    sample,
    {
      ...sample,
      verdict: "needs_revision",
      errors: [
        {
          category: "grammar",
          original: "unrelated phrase",
          correction: "habe",
          explanation: "not the response",
        },
      ],
    },
    { ...sample, correctedSentence: "She go to school." },
  ]) {
    const { tutor } = setup(
      [],
      [{ connected: true }, { text: JSON.stringify(evaluation) }],
    );
    const context =
      evaluation.correctedSentence === "She go to school."
        ? { ...request, language: "en", response: evaluation.correctedSentence }
        : request;
    expect((await tutor.request(context, true)).reason).toBe(
      "invalid_response",
    );
  }
});

test("a normal free-writing check never contacts any provider even with legacy online permission", async () => {
  const { tutor, calls } = setup([
    [
      "GrammarAutomaticityV11_de",
      JSON.stringify({ learner: { allowOnlineAI: true } }),
    ],
  ]);
  expect((await tutor.request(request)).ok).toBe(false);
  expect(calls).toHaveLength(0);
});

test("offline comparison prompts preserve uncertainty and separate meaning from grammar in both languages", async () => {
  const { tutor, calls } = setup();
  for (const [language, may, number, negative] of [
    [
      "en",
      "I will definitely be there.",
      "I have 50 tickets.",
      "If it rains, we won't go.",
    ],
    [
      "de",
      "Ich komme bestimmt.",
      "Ich habe 50 Karten.",
      "Wenn es regnet, gehen wir nicht.",
    ],
  ]) {
    for (const [intent, response, expected] of [
      ["شاید بیایم.", may, "احتمال"],
      ["۱۵ بلیت دارم.", number, "عدد"],
      ["اگر باران ببارد، می‌رویم.", negative, "نفی"],
    ]) {
      const context = {
        ...request,
        language,
        response,
        intendedMeaningFa: intent,
      };
      const result = await tutor.request(context);
      const html = tutor.render(context, result);
      expect(html).toContain(expected);
      expect(html).toContain('data-correction-verdict="not_assessed"');
    }
  }
  expect(calls).toHaveLength(0);
});

test("verified positive feedback stays readable, escaped and ungraded in each support language", async () => {
  for (const supportLanguage of ["fa", "de", "en"]) {
    const context = {
      ...request,
      supportLanguage,
      response: "Ich habe teilgenommen.",
    };
    const evaluation = {
      verdict: "correct",
      complete: true,
      targetUsed: true,
      issueTypes: [],
      correctedGerman: context.response,
      feedbackPoints: [
        {
          type: "target_grammar",
          message: "Good use of <haben> with this verb.",
        },
      ],
    };
    const { tutor, calls } = setup(
      [],
      [{ connected: true }, { text: JSON.stringify(evaluation) }],
    );
    const result = await tutor.request(context, true);
    expect(result.ok).toBe(true);
    const html = tutor.render(context, result);
    expect(html).toContain('data-correction-verdict="not_assessed"');
    expect(html.replace(/<\/?bdi\b[^>]*>/gu, "")).toContain(
      "Good use of &lt;haben&gt; with this verb.",
    );
    expect(html).not.toContain("<haben>");
    expect(JSON.parse(calls.at(-1).options.body).language).toBe(
      { fa: "فارسی", de: "Deutsch", en: "English" }[supportLanguage],
    );
  }
});
