import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { detectAnswerLanguage } from "./evaluation";

const runtimeSource = readFileSync(
  new URL(
    "../../../apps/web/public/replacements/de/grammar-runtime.js",
    import.meta.url,
  ),
  "utf8",
);
const textBrowserSource = readFileSync(
  new URL("../../../apps/web/public/learning-core/text.js", import.meta.url),
  "utf8",
);
const dailyBrowserSource = readFileSync(
  new URL(
    "../../../apps/web/public/device-access/german-daily-session.js",
    import.meta.url,
  ),
  "utf8",
);
const lessonDependencies = ["writing.js", "grammar-drafts.js"]
  .map((file) =>
    readFileSync(
      new URL(
        `../../../apps/web/public/device-access/${file}`,
        import.meta.url,
      ),
      "utf8",
    ),
  )
  .join("\n");
const tutorBrowserSource = readFileSync(
  new URL(
    "../../../apps/web/public/device-access/grammar-tutor.js",
    import.meta.url,
  ),
  "utf8",
);

interface TestElement {
  value: string;
  innerHTML: string;
  textContent: string;
  className: string;
  querySelectorAll: () => readonly never[];
  focus: () => void;
  showModal: () => void;
  setAttribute: () => void;
  addEventListener: (event: string, handler: () => void) => void;
  classList: { add: () => void; remove: () => void };
  append: (...children: TestElement[]) => void;
}

interface AiVerdict {
  verdict: "correct" | "needs_revision";
  targetUsed: boolean;
  complete: boolean;
}

function grammarPage(
  expected: string,
  options: {
    open?: boolean;
    support?: "Deutsch" | "English" | "فارسی";
    alternatives?: string[];
    ai?: AiVerdict;
    skipRecoveryWrite?: boolean;
    skipHistoryWrite?: boolean;
    lockRequest?: (name: string, callback: () => void) => Promise<void>;
    noLock?: boolean;
    sharedStorage?: Map<string, string>;
    title?: string;
    search?: string;
  } = {},
) {
  const storage = options.sharedStorage ?? new Map<string, string>();
  if (options.ai)
    storage.set(
      "GrammarAutomaticityV11_de",
      JSON.stringify({ learner: { allowOnlineAI: true } }),
    );
  const elements = new Map<string, TestElement>();
  const listeners = new Map<string, () => void>();
  const element = (selector: string): TestElement => {
    if (!elements.has(selector))
      elements.set(selector, {
        value: "",
        innerHTML: "",
        textContent: "",
        className: "",
        querySelectorAll: () => [],
        focus: () => {},
        showModal: () => {},
        setAttribute: () => {},
        addEventListener: (event, handler) =>
          listeners.set(`${selector}:${event}`, handler),
        classList: { add: () => {}, remove: () => {} },
        append: (...children) => {
          const target = elements.get(selector)!;
          target.innerHTML += children
            .map((child) => child.innerHTML || child.textContent)
            .join("");
        },
      });
    return elements.get(selector)!;
  };
  const aiReply = (body: unknown) =>
    Promise.resolve({ ok: true, json: () => Promise.resolve(body) });
  const postBodies: unknown[] = [];
  const fetch = (_url: string, init?: { method?: string; body?: string }) => {
    if (init?.method === "POST") postBodies.push(JSON.parse(init.body || "{}"));
    return init?.method === "POST"
      ? aiReply({
          providerLabel: "Test AI",
          model: "test-model",
          text: JSON.stringify({
            ...options.ai,
            correctedSentence: "In meiner Stadt gibt es einen großen Park.",
            correctedGerman: "In meiner Stadt gibt es einen großen Park.",
            translationFa: "در شهر من یک پارک بزرگ وجود دارد.",
            errors:
              options.ai?.verdict === "needs_revision"
                ? [
                    {
                      category: "word_order",
                      original: "In meiner Stadt es gibt",
                      correction: "In meiner Stadt gibt es",
                      explanation: "Modellhinweis.",
                      kind: "error",
                    },
                  ]
                : [],
            grammarRule: {
              title: "Verbposition",
              explanation: "Modellhinweis.",
              examples: ["In meiner Stadt gibt es einen Park."],
            },
            reminders: ["Das konjugierte Verb steht an Position zwei."],
            nextExercise: {
              prompt: "Was gibt es in deinem Viertel?",
              translationFa: "در محله‌ات چه چیزی هست؟",
              meaningExampleFa: "در محلهٔ من یک کتابخانه وجود دارد.",
            },
            issueTypes:
              options.ai?.verdict === "needs_revision" ? ["word_order"] : [],
            feedbackPoints: [{ type: "check", message: "Modellhinweis." }],
          }),
        })
      : aiReply({ connected: true });
  };
  const fixture = {
    level: "A2",
    title: options.title ?? "Grammatik im Kontext",
    rule: "Formuliere die Bedeutung.",
    examples: [expected],
    exercises: [
      [
        "Antworte auf Deutsch.",
        expected,
        {
          mode: options.open ? "open_production" : "closed_recall",
          acceptedAnswers: options.alternatives ?? [],
          minimumSentences: 1,
        },
      ],
    ],
  };
  const context = {
    selectedSupport: options.support ?? "Deutsch",
    draftState: {
      assisted: false,
      markAssisted() {
        this.assisted = true;
      },
    },
    window: {
      GERMAN_GRAMMAR_UNITS: [fixture],
      location: { search: options.search ?? "" },
      dispatchEvent: (_event: Event) => true,
    },
    // Das reale Speichern verlangt Web Locks oder IndexedDB. Normale
    // Testseiten simulieren den Browser-Lock; ohne beide APIs wird separat geprueft.
    navigator: options.noLock
      ? undefined
      : {
          locks: {
            request:
              options.lockRequest ??
              ((_name: string, callback: () => void) =>
                Promise.resolve().then(callback)),
          },
        },
    Event,
    AbortSignal,
    URLSearchParams,
    fetch,
    setTimeout: () => 0,
    clearTimeout: () => {},
    document: {
      querySelector: element,
      readyState: "loading",
      addEventListener: () => {},
      createElement: (tag: string) => element(`#created:${tag}`),
    },
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) =>
        (options.skipRecoveryWrite && key.includes(":recovery:")) ||
        (options.skipHistoryWrite &&
          key === "deutsch-automaticity:grammar-open-responses:v1")
          ? storage
          : storage.set(key, value),
    },
    harness: {} as {
      checkAnswer: () => Promise<void>;
      dailyContext?: { returnTo: string } | null;
      detectAnswerLanguage: (text: string) => string;
      saveTodayChoice?: (unit: typeof fixture) => void;
    },
  };
  // Load the actual runtime and expose its handler without starting unrelated UI setup.
  const instrumented = runtimeSource.replace(
    /\n\}\)\(\);\s*$/u,
    "\n explanationLanguage = selectedSupport; drafts = draftState; globalThis.harness = { checkAnswer, dailyContext, detectAnswerLanguage, saveTodayChoice: typeof saveTodayChoice === 'function' ? saveTodayChoice : undefined };\n})();",
  );
  runInNewContext(
    `${dailyBrowserSource}\n${textBrowserSource}\nwindow.AutomaticityText = globalThis.AutomaticityText;\n${lessonDependencies}\n${tutorBrowserSource}\n${instrumented}`,
    context,
  );
  if (typeof context.harness.checkAnswer !== "function") {
    throw new Error("The complete Grammar Lab runtime did not initialize");
  }
  return {
    detect: context.harness.detectAnswerLanguage,
    dailyContext: context.harness.dailyContext,
    storage,
    draftState: context.draftState,
    chooseToday: () => context.harness.saveTodayChoice?.(fixture),
    feedback: element("#feedback"),
    input: element("#answerInput"),
    postBodies,
    showModel: () => listeners.get("#showModelBtn:click")?.(),
    async answer(text: string, plan = "معنی دلخواه") {
      element("#answerInput").value = text;
      element("#intentInput").value = options.open ? plan : "";
      await context.harness.checkAnswer();
    },
  };
}

describe("active Grammar-Labor answer handler", () => {
  it.each(["?", "\u061f", "\u06f1", "\u200c"])(
    "rejects a non-linguistic intent without recording progress: %s",
    async (intent) => {
      const page = grammarPage("Ich spiele heute Fußball.", { open: true });
      await page.answer("Ich spiele heute Fußball.", intent);
      expect(page.feedback.className).toContain("bad");
      expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
        false,
      );
    },
  );
  it.each(["\u200c", "---", "123"])(
    "rejects a non-linguistic open response: %s",
    async (response) => {
      const page = grammarPage("Ich spiele heute Fußball.", { open: true });
      await page.answer(
        response,
        "\u0645\u0646 \u0628\u0627\u0632\u06cc \u0645\u06cc\u200c\u06a9\u0646\u0645",
      );
      expect(page.feedback.className).toContain("bad");
      expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
        false,
      );
    },
  );
  it.each([
    [
      "Die Kollegin, die neben mir sitzt, spricht auch Spanisch.",
      "همکار خانمی که کنارم می‌نشیند اسپانیایی هم صحبت می‌کند.",
    ],
    [
      "Der ältere der beiden Brüder arbeitet als Fahrer.",
      "از آن دو برادر، برادر بزرگ‌تر راننده است.",
    ],
    ["Die Frau nebenan arbeitet als Übersetzerin.", "خانم همسایه مترجم است."],
    [
      "Der Musiker spricht ausgezeichnet Französisch.",
      "موسیقی‌دان عالی فرانسوی حرف می‌زند.",
    ],
  ])(
    "previews noun-led open drafts without storing progress for %s",
    async (input, plan) => {
      const page = grammarPage("Ein anderes Beispiel.", { open: true });
      await page.answer(input, plan);
      expect(page.feedback.innerHTML).toContain(
        'data-correction-verdict="not_assessed"',
      );
      expect(page.input.value).toBe(input);
      expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
        false,
      );
    },
  );
  it.each([
    // This German question has no high-confidence single-language word.
    // Its idiom may still receive a local correction, without any progress.
    [
      "Wie gefällt dir diese Art und weise?",
      "از این شیوه خوشت می‌آید؟",
      "Wie gefällt dir diese Art und Weise?",
    ],
    [
      "Die Kidner spielen draußen.",
      "بچه‌ها بیرون بازی می‌کنند.",
      "Die Kinder spielen draußen.",
    ],
    [
      "Der Zug kommt funf Minuten später.",
      "قطار پنج دقیقه دیرتر می‌رسد.",
      "Der Zug kommt fünf Minuten später.",
    ],
    [
      "Die These gewinnt an Überzeugungskraft, soabld man die Gegenbeispiele in die Betrachtuung einbezieht.",
      "لطفاً املا را بررسی کن.",
      "Die These gewinnt an Überzeugungskraft, sobald man die Gegenbeispiele in die Betrachtung einbezieht.",
    ],
    ["Prufung", "امتحان", "Prüfung"],
    ["Fruend", "دوست", "Freund"],
    ["Er trinkt morgens tee.", "منظور دلخواه", "Er trinkt morgens Tee."],
    [
      "Er wohnt seit neun Monate in Dresden.",
      "او نه ماه است در درسدن زندگی می‌کند.",
      "Er wohnt seit neun Monaten in Dresden.",
    ],
    [
      "Die Forscher widersprechen die These.",
      "این پژوهشگران با فرضیه مخالفند.",
      "Die Forscher widersprechen der These.",
    ],
    [
      "Der Erfolg hängt auf der Unterstützung aller ab.",
      "این موفقیت به حمایت همه بستگی دارد.",
      "Der Erfolg hängt von der Unterstützung aller ab.",
    ],
    [
      "Sara bat Mina, kurz zu bleiben.",
      "مینا از سارا خواست کمی بماند.",
      'data-meaning-kind="roles"',
    ],
    [
      "In der letzten Umfrage änderten höchstens 32 Prozent der Befragten ihre Meinung.",
      "حداقل ۳۲ درصد از شرکت‌کنندگان در نظرسنجی نظرشان را تغییر دادند.",
      'data-meaning-kind="bound"',
    ],
    ["Ich trinke Milch.", "من شیر نمی‌نوشم.", 'data-meaning-kind="polarity"'],
    ["Heute ist Sonntag.", "فردا یکشنبه است.", 'data-meaning-kind="date"'],
  ])(
    "offers local feedback for %s without granting credit or bypassing the minimum",
    async (input, plan, target) => {
      const page = grammarPage("Ein anderes Beispiel.", { open: true });
      await page.answer(input, plan);
      expect(page.feedback.innerHTML).toContain(
        'data-correction-verdict="not_assessed"',
      );
      expect(page.feedback.innerHTML).toContain(target);
      expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
        false,
      );
    },
  );
  for (const [support, language] of [
    ["Deutsch", "de"],
    ["English", "en"],
    ["فارسی", "fa"],
  ] as const) {
    it(`keeps an isolated spelling preview ungraded in ${support}`, async () => {
      for (const [answer, target] of [
        ["Prufung", "Prüfung"],
        ["Fruend", "Freund"],
      ] as const) {
        const page = grammarPage("Ein anderes Beispiel.", {
          open: true,
          support,
        });
        await page.answer(answer, "املا را بررسی کن.");
        expect(page.feedback.innerHTML).toContain(
          `class="correction-feedback" lang="${language}"`,
        );
        expect(page.feedback.innerHTML).toContain(
          'data-correction-verdict="not_assessed"',
        );
        expect(page.feedback.innerHTML).toContain(target);
        expect(
          page.storage.has("deutsch-automaticity:grammar-progress:v3"),
        ).toBe(false);
        expect(page.postBodies).toHaveLength(0);
      }
    });
  }
  it.each([
    // A borrowed phrase inside a mixed-language question must not unlock feedback.
    "Wie gefällt dir this Art und weise?",
    "Wie gefällt dir diese art and style?",
    "These arguments are not very convincing.",
    "Die These gewinnt with the revised evidence.",
    "Hotel Taxi Radio Berlin.",
    "Berlin",
    "Lösung",
    "Er trinkt the milk today.",
    "او چای می‌نوشد.",
    "We drink tea every day.",
  ])("keeps the language guard for %s", async (input) => {
    const page = grammarPage("Ein anderes Beispiel.", { open: true });
    await page.answer(input);
    expect(page.feedback.innerHTML).not.toContain("data-correction-verdict");
    expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
      false,
    );
  });

  it("keeps an unmatched answer unscored and its model hidden until requested", async () => {
    const answer = "Ich lese jeden Morgen.";
    const expected = "Ich lese ein Buch.";
    const page = grammarPage(expected);
    await page.answer(answer);
    expect(page.feedback.className).toBe("feedback show");
    expect(page.feedback.innerHTML).toContain(
      'data-correction-verdict="not_assessed"',
    );
    expect(page.feedback.innerHTML).not.toContain(expected);
    expect(page.feedback.innerHTML).toContain('id="showModelBtn"');
    expect(page.input.value).toBe(answer);
    const originalHistory = page.storage.get(
      "deutsch-automaticity:grammar-open-responses:v1",
    );
    page.showModel();
    expect(page.feedback.innerHTML).toContain(expected);
    expect(page.input.value).toBe(answer);
    expect(page.draftState.assisted).toBe(true);
    expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
      false,
    );
    expect(
      page.storage.get("deutsch-automaticity:grammar-open-responses:v1"),
    ).toBe(originalHistory);
  });

  it("shows a known grammar error's correction and five-part explanation immediately without completing it", async () => {
    const expected = "Ich sehe den Mann.";
    const page = grammarPage(expected);
    await page.answer("Ich sehe der Mann.");
    expect(page.feedback.className).toBe("feedback show bad");
    expect(page.feedback.innerHTML).toContain("Akkusativ");
    expect(page.feedback.innerHTML).toContain(expected);
    for (const section of [
      "correction",
      "errors",
      "rule",
      "remember",
      "next",
    ]) {
      expect(page.feedback.innerHTML).toContain(
        `data-correction-section="${section}"`,
      );
    }
    expect(page.feedback.innerHTML).toContain("<table>");
    expect(page.input.value).toBe("Ich sehe der Mann.");
    expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
      false,
    );
  });

  it("checks a repair against accepted alternatives and keeps the original attempt immutable", async () => {
    const page = grammarPage("Heute bleibt sie zu Hause.", {
      alternatives: ["Sie bleibt heute zu Hause."],
    });
    await page.answer("Heute bleibt sie zu hause.");
    const historyKey = "deutsch-automaticity:grammar-open-responses:v1";
    const original = JSON.parse(page.storage.get(historyKey)!)[0];
    await page.answer("Sie bleibt heute zu Hause.");
    expect(page.feedback.className).toContain("good");
    expect(page.feedback.innerHTML).toContain(
      "kein Nachweis selbstständiger Beherrschung",
    );
    const history = JSON.parse(page.storage.get(historyKey)!);
    expect(history[0]).toEqual(original);
    expect(history[0].assistanceUsed).toBe(false);
    expect(history[1].assistanceUsed).toBe(true);
    expect(history[1].outcome).toBe("guided-practice");
    expect(
      [...page.storage.keys()].some((key) => key.includes("mastery")),
    ).toBe(false);
  });

  it("keeps a repeated error wrong and an unmatched repair unscored", async () => {
    const page = grammarPage("Ich lese ein Buch.");
    await page.answer("Ich lese ein buch.");
    await page.answer("Ich lese ein buch.");
    expect(page.feedback.className).toBe("feedback show bad");
    await page.answer("Ich lese jeden Morgen.");
    expect(page.feedback.className).toBe("feedback show");
    expect(page.feedback.innerHTML).toContain(
      'data-correction-verdict="not_assessed"',
    );
    expect(page.feedback.innerHTML).not.toContain(
      'class="correction-sentence"',
    );
    expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
      false,
    );
  });

  it.each(["{broken", "null", "[]", '{"version":99,"level":"A2"}'])(
    "preserves unreadable canonical choice bytes before explicit replacement: %s",
    (raw) => {
      const page = grammarPage("Ich lerne heute.");
      const key = "automaticity:v2:de:choice";
      page.storage.set(key, raw);
      page.chooseToday();
      const recovery = [...page.storage].filter(([savedKey]) =>
        savedKey.startsWith(`${key}:recovery:`),
      );
      expect(recovery.map(([, value]) => value)).toContain(raw);
      expect(JSON.parse(page.storage.get(key)!)).toMatchObject({
        version: 1,
        level: "A2",
        topic: "Grammatik im Kontext",
      });
    },
  );

  it("preserves unreadable legacy choice bytes before explicit replacement", () => {
    const page = grammarPage("Ich lerne heute.");
    const key = "deutsch-automaticity:today-grammar",
      raw = "{invalid legacy";
    page.storage.set(key, raw);
    page.chooseToday();
    expect(
      [...page.storage]
        .filter(([savedKey]) => savedKey.startsWith(`${key}:recovery:`))
        .map(([, value]) => value),
    ).toContain(raw);
  });

  it("refuses replacement when the unreadable-choice backup is not persisted", () => {
    const page = grammarPage("Ich lerne heute.", { skipRecoveryWrite: true });
    const key = "automaticity:v2:de:choice",
      raw = "{broken";
    const legacy = JSON.stringify({
      level: "B1",
      topic: "Saved lesson",
      updatedAt: "2026-11-03T10:00:00Z",
    });
    page.storage.set(key, raw);
    page.storage.set("deutsch-automaticity:today-grammar", legacy);
    expect(() => page.chooseToday()).toThrow("choice backup");
    expect(page.storage.get(key)).toBe(raw);
    expect(page.storage.get("deutsch-automaticity:today-grammar")).toBe(legacy);
  });
  it("an explicit use-today choice is shared without replacing stored learner data", () => {
    const page = grammarPage("Ich lerne heute.");
    const existing = JSON.stringify({
      learner: { displayName: "Learner" },
      answers: ["kept"],
    });
    page.storage.set("GrammarAutomaticityV11_de", existing);
    page.chooseToday();
    expect(
      JSON.parse(page.storage.get("automaticity:v2:de:choice") ?? "null"),
    ).toMatchObject({
      version: 1,
      level: "A2",
      topic: "Grammatik im Kontext",
    });
    expect(
      JSON.parse(
        page.storage.get("deutsch-automaticity:today-grammar") ?? "null",
      ),
    ).toMatchObject({
      level: "A2",
      topic: "Grammatik im Kontext",
    });
    expect(page.storage.get("GrammarAutomaticityV11_de")).toBe(existing);
  });
  it.each([
    ["Ich lese ein buch.", "Ich lese ein Buch."],
    ["Wir helfen ihnen.", "Wir helfen Ihnen."],
    ["Sie kommt?", "Sie kommt."],
    ["Ich weiß dass er kommt.", "Ich weiß, dass er kommt."],
    ["Bist du bereit?.", "Bist du bereit?"],
    ["Du bist bereit!.", "Du bist bereit!"],
    ["Du bist bereit...", "Du bist bereit."],
    ["Du bist bereit. .", "Du bist bereit."],
    ["Du bist bereit... .", "Du bist bereit..."],
  ])(
    "does not complete a changed orthographic answer: %s",
    async (answer, expected) => {
      const page = grammarPage(expected);
      await page.answer(answer);
      expect(page.feedback.className).toContain("bad");
      expect(page.feedback.innerHTML).toContain(
        'data-correction-verdict="needs_repair"',
      );
      expect(page.feedback.innerHTML).toContain('class="correction-sentence"');
      expect(page.draftState.assisted).toBe(true);
      expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
        false,
      );
    },
  );

  it.each([
    ["Die Tür ist offen.", "  Die  Tu\u0308r ist offen  "],
    ["geöffnet", "geöffnet"],
    ["Hotel", "Hotel"],
    ["Bist du bereit?", "Bist du bereit?"],
    ["Du bist bereit!", "Du bist bereit!"],
    ["Du bist bereit...", "Du bist bereit..."],
  ])(
    "completes canonical German forms without relying on language clues: %s",
    async (expected, answer) => {
      const page = grammarPage(expected);
      await page.answer(answer);
      expect(page.feedback.className).toContain("good");
      expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
        true,
      );
    },
  );

  it("accepts reviewed alternatives with different word order", async () => {
    const page = grammarPage("Heute bleibt sie zu Hause.", {
      alternatives: ["Sie bleibt heute zu Hause."],
    });
    await page.answer("Sie bleibt heute zu Hause.");
    expect(page.feedback.className).toContain("good");
  });

  it.each([
    "Hotel",
    "Bonjour tout le monde",
    "Ich have the book.",
    "A hat costs money.",
  ])("leaves unknown or mixed answers unassessed: %s", async (answer) => {
    const page = grammarPage("Ich lese ein Buch.");
    await page.answer(answer);
    expect(page.feedback.className).toBe("feedback show");
    expect(page.feedback.innerHTML).toContain("noch nicht bewertet");
    expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
      false,
    );
    expect(
      JSON.parse(
        page.storage.get("deutsch-automaticity:grammar-open-responses:v1")!,
      )[0].response,
    ).toBe(answer);
  });

  it("does not use an open task's inspiration to disambiguate the learner's language", async () => {
    const page = grammarPage("Hotel", { open: true });
    await page.answer("Hotel");
    expect(page.feedback.innerHTML).toContain("noch nicht bewertet");
    expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
      false,
    );
    expect(
      JSON.parse(
        page.storage.get("deutsch-automaticity:grammar-open-responses:v1")!,
      )[0].response,
    ).toBe("Hotel");
  });

  it.each([
    [{ verdict: "correct", targetUsed: true, complete: true }, "feedback show"],
    [
      { verdict: "needs_revision", targetUsed: true, complete: true },
      "feedback show",
    ],
  ] as const)(
    "ordinary checks stay local even with a provider and never certify open answers: %o",
    async (ai, className) => {
      const page = grammarPage("In meiner Stadt gibt es viele Parks.", {
        open: true,
        support: "فارسی",
        ai,
      });
      await page.answer(
        ai.verdict === "correct"
          ? "In meiner Stadt gibt es einen großen Park."
          : "In meiner Stadt es gibt einen großen Park.",
      );
      expect(page.feedback.className).toBe(className);
      expect(page.feedback.innerHTML).toContain("نمرهٔ تأییدشدهٔ تسلط نیست");
      expect(page.feedback.innerHTML).toContain(
        'data-correction-verdict="not_assessed"',
      );
      expect(page.feedback.innerHTML).not.toContain("Modellhinweis.");
      expect(page.postBodies).toHaveLength(0);
      expect(page.draftState.assisted).toBe(true);
      expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
        true,
      );
      expect(
        JSON.parse(
          page.storage.get("deutsch-automaticity:grammar-open-responses:v1")!,
        )[0].outcome,
      ).toBe("submitted-unassessed");
    },
  );

  it("checks language without a topic-specific hint or completion", async () => {
    const page = grammarPage("Der Bericht wird geprüft.");
    await page.answer("Hello my friend");
    expect(page.feedback.className).toContain("bad");
    expect(page.feedback.innerHTML).not.toContain("Supermarkt");
    expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
      false,
    );
    expect(
      JSON.parse(
        page.storage.get("deutsch-automaticity:grammar-open-responses:v1")!,
      )[0].response,
    ).toBe("Hello my friend");
  });

  it("keeps corrupt response history and the unsaved answer when storage fails", async () => {
    const page = grammarPage("Ich bin hier.");
    const key = "deutsch-automaticity:grammar-open-responses:v1";
    page.storage.set(key, "{incomplete");
    await page.answer("Ich bin hier.");
    expect(page.storage.get(key)).toBe("{incomplete");
    expect(page.feedback.textContent).toContain("nicht gespeichert");
    expect(page.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
      false,
    );
  });

  it("keeps domain and browser language decisions aligned on boundary cases", () => {
    const page = grammarPage("Danke");
    for (const text of [
      "",
      "Ja",
      "Berlin",
      "Danke",
      "Ich bin hier.",
      "Die Tür ist offen.",
      "The book is here.",
      "Ich have the book.",
      "A hat costs money.",
      "سلام",
      "سلام Ich",
      "مرحبا",
      "Привет",
      "quux",
      "Sie kommt?",
      "Ich\nbin hier.",
    ]) {
      expect(page.detect(text)).toBe(detectAnswerLanguage(text));
    }
  });
});

describe("grammar progress across tabs", () => {
  const key = "deutsch-automaticity:grammar-progress:v3";
  it("merges distinct new completions from two already-open pages", async () => {
    const sharedStorage = new Map<string, string>();
    const first = grammarPage("Ich bin müde.", {
      sharedStorage,
      title: "sein",
    });
    const second = grammarPage("Ich habe Zeit.", {
      sharedStorage,
      title: "haben",
    });
    await first.answer("Ich bin müde.");
    await second.answer("Ich habe Zeit.");
    expect(JSON.parse(sharedStorage.get(key)!)).toEqual({
      "A2:sein": [0],
      "A2:haben": [0],
    });
  });
  it("does not restore a previous completion after an explicit reset", async () => {
    const sharedStorage = new Map<string, string>([
      [key, JSON.stringify({ "A2:sein": [0] })],
    ]);
    const tab = grammarPage("Ich habe Zeit.", {
      sharedStorage,
      title: "haben",
    });
    sharedStorage.delete(key);
    await tab.answer("Ich habe Zeit.");
    expect(JSON.parse(sharedStorage.get(key)!)).toEqual({ "A2:haben": [0] });
  });
  it("preserves unreadable stored progress instead of reporting success", async () => {
    const sharedStorage = new Map<string, string>();
    const tab = grammarPage("Ich habe Zeit.", {
      sharedStorage,
      title: "haben",
    });
    sharedStorage.set(key, "{corrupt");
    await tab.answer("Ich habe Zeit.");
    expect(sharedStorage.get(key)).toBe("{corrupt");
    expect(tab.feedback.className).toContain("bad");
  });
});

describe("grammar response persistence", () => {
  const history = "deutsch-automaticity:grammar-open-responses:v1";
  const progress = "deutsch-automaticity:grammar-progress:v3";
  it("does not grant credit or overwrite the draft without Web Locks and IndexedDB", async () => {
    const tab = grammarPage("Ich bin müde.", { noLock: true });
    await tab.answer("Ich bin müde.");
    expect(tab.storage.has(history)).toBe(false);
    expect(tab.storage.has(progress)).toBe(false);
    expect(tab.input.value).toBe("Ich bin müde.");
    expect(tab.feedback.className).toContain("bad");
  });
  it("does not grant credit when the browser silently drops the response write", async () => {
    const tab = grammarPage("Ich bin müde.", { skipHistoryWrite: true });
    await tab.answer("Ich bin müde.");
    expect(tab.storage.has(history)).toBe(false);
    expect(tab.storage.has(progress)).toBe(false);
    expect(tab.feedback.className).toContain("bad");
  });
  it("serializes response appends in two loaded tabs", async () => {
    const storage = new Map<string, string>();
    const requests: string[] = [];
    let queue = Promise.resolve();
    const lockRequest = (name: string, callback: () => void) => {
      requests.push(name);
      const current = queue.then(callback);
      queue = current.catch(() => {});
      return current;
    };
    const first = grammarPage("Ich bin müde.", {
      sharedStorage: storage,
      title: "sein",
      lockRequest,
    });
    const second = grammarPage("Ich habe Zeit.", {
      sharedStorage: storage,
      title: "haben",
      lockRequest,
    });
    await Promise.all([
      first.answer("Ich bin müde."),
      second.answer("Ich habe Zeit."),
    ]);
    expect(requests.filter((key) => key === history)).toHaveLength(2);
    expect(
      JSON.parse(storage.get(history)!).map(
        (r: { response: string }) => r.response,
      ),
    ).toEqual(["Ich bin müde.", "Ich habe Zeit."]);
  });
  it("saves the submitted answer but never grades text changed while waiting for a history lock", async () => {
    let release: (() => void) | undefined;
    const lockRequest = (name: string, callback: () => void) =>
      name === history
        ? new Promise<void>((resolve) => {
            release = () => {
              callback();
              resolve();
            };
          })
        : Promise.resolve().then(callback);
    const tab = grammarPage("Ich bin müde.", { lockRequest });
    const pending = tab.answer("Ich bin müde.");
    expect(release).toBeDefined();
    tab.input.value = "Ich müde bin.";
    release!();
    await pending;
    expect(JSON.parse(tab.storage.get(history)!)[0].response).toBe(
      "Ich bin müde.",
    );
    expect(tab.storage.has(progress)).toBe(false);
    expect(tab.feedback.className).not.toContain("good");
  });
});
describe("grammar error notebook persistence", () => {
  const notebook = "deutschflow:grammar-error-patterns:v1";
  it("preserves unreadable error notebook bytes and keeps the submitted correction", async () => {
    const tab = grammarPage("Ich sehe den Mann.");
    tab.storage.set(notebook, "{corrupt");
    await tab.answer("Ich sehe der Mann.");
    expect(tab.storage.get(notebook)).toBe("{corrupt");
    expect(tab.feedback.innerHTML).toContain("Akkusativ");
  });
  it("serializes repeated error pattern updates in two loaded tabs", async () => {
    const storage = new Map<string, string>();
    const requests: string[] = [];
    let queue = Promise.resolve();
    const lockRequest = (name: string, callback: () => void) => {
      requests.push(name);
      const current = queue.then(callback);
      queue = current.catch(() => {});
      return current;
    };
    const first = grammarPage("Ich sehe den Mann.", {
      sharedStorage: storage,
      lockRequest,
    });
    const second = grammarPage("Ich sehe den Mann.", {
      sharedStorage: storage,
      lockRequest,
    });
    await Promise.all([
      first.answer("Ich sehe der Mann."),
      second.answer("Ich sehe der Mann."),
    ]);
    expect(requests.filter((key) => key === notebook)).toHaveLength(2);
    expect(JSON.parse(storage.get(notebook)!)[0].occurrences).toBe(2);
  });
});

describe("daily grammar launch integrity", () => {
  const key = "deutsch-automaticity:daily-session:v1";
  it("uses only the actual daily return route for a forged URL and does not roll old completion forward", async () => {
    const tab = grammarPage("Ich bin müde.", {
      title: "sein",
      search:
        "?from=daily&activity=1&level=A2&topic=sein&return=https://example.invalid/",
    });
    tab.storage.set(
      key,
      JSON.stringify({
        sessionDay: "2000-01-01",
        completedActivities: [2, 3],
        mistakes: [{ answer: "old" }],
      }),
    );
    await tab.answer("Ich bin müde.");
    expect(tab.dailyContext?.returnTo).toBe("/heute");
    const state = JSON.parse(tab.storage.get(key)!);
    expect(state.completedActivities).toEqual([1]);
    expect(state.mistakes).toEqual([]);
    expect(state.pastSessions[0].completedActivities).toEqual([2, 3]);
  });
  it.each(["activity=2&topic=sein", "activity=4&topic=haben"])(
    "does not grant daily credit to wrong routing: %s",
    async (query) => {
      const tab = grammarPage("Ich bin müde.", {
        title: "sein",
        search: "?from=daily&level=A2&" + query,
      });
      await tab.answer("Ich bin müde.");
      expect(tab.storage.has(key)).toBe(false);
    },
  );
  it("preserves unreadable daily session bytes while retaining grammar progress", async () => {
    const tab = grammarPage("Ich bin müde.", {
      title: "sein",
      search: "?from=daily&activity=1&level=A2&topic=sein",
    });
    tab.storage.set(key, "{bad");
    await tab.answer("Ich bin müde.");
    expect(tab.storage.get(key)).toBe("{bad");
    expect(tab.storage.has("deutsch-automaticity:grammar-progress:v3")).toBe(
      true,
    );
  });
});
