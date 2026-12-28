import type { CurriculumPack } from "../../shared/learning-core/src/automaticity/curriculum";
import { applyPracticeEdits, type PracticeEdit } from "./a1-practice-revisions";
import { germanWritingExamples } from "./german-writing-examples";
import { germanEditing, germanWordBanks } from "./german-editing-practice";

// Each variation asks for complete versions, so its starting point must be
// something learners can say or write in full, without guessing an ellipsis.
const variationModels = {
  en: {
    "025": "We have many ideas but not much time to finish the work.",
    "031": "I have lived here for two years and worked at this shop since May.",
    "059": "The committee’s decision to postpone the vote surprised us.",
    "067":
      "A carefully designed longitudinal study of adult learners revealed a gradual shift.",
    "069": "The study has demonstrated a link between sleep and recall.",
    "075":
      "Only volunteers responded to the survey. This limitation makes generalisation difficult.",
    "080": "The survey revealed a sharp decline in visitor numbers.",
    "082":
      "I strongly recommend that the team revise its proposal before Friday.",
    "083":
      "The report outlines the problem, evaluates two options and recommends a trial.",
  },
  de: {
    "040": "Wegen des Wetters haben wir das Ende des Kurses verschoben.",
    "041": "Mit einem guten Lehrer macht der neue Kurs mehr Spaß.",
    "046": "Nach Abschluss der Studie begann die Auswertung der Daten.",
    "047": "Ich spreche mit dem Studenten über seinen neuen Kollegen.",
    "048": "Die wartenden Gäste stehen vor der geschlossenen Tür.",
    "054":
      "Bevor wir eine Entscheidung treffen, ziehen wir beide Angebote in Betracht.",
    "060": "Die im Rahmen der Studie erhobenen Daten bleiben vertraulich.",
    "070": "Wir wollen die Untersuchung planen, durchführen und auswerten.",
    "077": "Wer eine Entscheidung trifft, muss dafür Verantwortung übernehmen.",
    "081":
      "Der Umbau ist teuer. Dennoch halte ich ihn für sinnvoll, weil er allen den Zugang ermöglicht.",
    "084":
      "Wir haben den Entwurf fertiggestellt, genauer gesagt, die erste Fassung liegt vor.",
    "120": "Die im Seminar diskutierten Ergebnisse werfen neue Fragen auf.",
  },
} as const;

// A new sentence replaces the old fragment as a pair, including its spoken
// example. The voice task stays open even when its written partner has a key.
type Pair = readonly [
  unit: string,
  instruction: string,
  input: string,
  model: string,
  suffix?: string,
  alternatives?: string[],
];
const englishSentences: Pair[] = [
  [
    "022",
    "Remove the double comparative",
    "This route is more easier than that one.",
    "This route is easier than that one.",
  ],
  [
    "023",
    "Remove the double superlative",
    "This is the most easiest exercise.",
    "This is the easiest exercise.",
  ],
  [
    "025",
    "Change only the quantity word before the plural noun",
    "There are much books on the shelf.",
    "There are many books on the shelf.",
  ],
  [
    "031",
    "Use the preposition for a duration",
    "We have lived here since two years.",
    "We have lived here for two years.",
    "0",
    ["We’ve lived here for two years."],
  ],
  [
    "034",
    "Express a real future possibility. Change only the if-clause",
    "If I will have time, I will visit you.",
    "If I have time, I will visit you.",
    "0",
    ["If I have time, I’ll visit you."],
  ],
  [
    "035",
    "Express an imagined situation now. Change only the if-clause",
    "If I would have time, I would join you.",
    "If I had time, I would join you.",
    "0",
    ["If I had time, I’d join you."],
  ],
  [
    "042",
    "Put enough in its usual position after the adjective",
    "The instructions are enough clear.",
    "The instructions are clear enough.",
  ],
  [
    "049",
    "Use the past perfect for the unreal past choice and keep its present result",
    "If I would have taken the job, I would live abroad now.",
    "If I had taken the job, I would live abroad now.",
    "0.forms-202611012",
    [
      "If I’d taken the job, I would live abroad now.",
      "If I had taken the job, I’d live abroad now.",
      "If I’d taken the job, I’d live abroad now.",
    ],
  ],
  [
    "056",
    "Keep Never first and invert the subject and auxiliary",
    "Never I have seen such a clear sky.",
    "Never have I seen such a clear sky.",
  ],
  [
    "058",
    "Complete the inverted past conditional with the past participle",
    "Had I knew the price, I would have waited.",
    "Had I known the price, I would have waited.",
    "0",
    ["Had I known the price, I’d have waited."],
  ],
  [
    "121",
    "Use neutral size-before-material order in the full sentence",
    "We bought a wooden small chair.",
    "We bought a small wooden chair.",
    "supplement",
  ],
];
const germanSentences: Pair[] = [
  [
    "022",
    "Verschiebe nur das Verb im weil-Satz",
    "Ich fahre mit dem Rad, weil ich wohne in der Nähe.",
    "Ich fahre mit dem Rad, weil ich in der Nähe wohne.",
  ],
  [
    "023",
    "Setze das Verb im dass-Satz ans Ende",
    "Ich hoffe, dass er kommt heute.",
    "Ich hoffe, dass er heute kommt.",
  ],
  [
    "024",
    "Es geht um ein einzelnes Erlebnis in der Vergangenheit. Ändere nur das erste Wort",
    "Wenn ich gestern ankam, war die Tür zu.",
    "Als ich gestern ankam, war die Tür zu.",
  ],
  [
    "039",
    "Beginne den Nebensatz mit einer unterordnenden Konjunktion des Gegensatzes",
    "Trotzdem es regnet, gehen wir hinaus.",
    "Obwohl es regnet, gehen wir hinaus.",
    "0",
    [
      "Obgleich es regnet, gehen wir hinaus.",
      "Wenngleich es regnet, gehen wir hinaus.",
    ],
  ],
  [
    "041",
    "Ergänze die Adjektivendung",
    "Sie liest ein gut Buch.",
    "Sie liest ein gutes Buch.",
  ],
  [
    "095",
    "Korrigiere die Adjektivendung",
    "Er trägt einen warme Mantel.",
    "Er trägt einen warmen Mantel.",
  ],
  [
    "096",
    "Stelle das Verb im Relativsatz ans Ende",
    "Ich kenne die Frau, die wohnt nebenan.",
    "Ich kenne die Frau, die nebenan wohnt.",
  ],
  [
    "097",
    "Ordne die indirekte Frage nach ob",
    "Ich weiß nicht, ob findet der Kurs statt.",
    "Ich weiß nicht, ob der Kurs stattfindet.",
  ],
  [
    "099",
    "Beginne den zweiten Teil mit sondern und stelle das Subjekt vor das Verb",
    "Ich fahre nicht, sondern gehe ich zu Fuß.",
    "Ich fahre nicht, sondern ich gehe zu Fuß.",
  ],
  [
    "118",
    "Behalte Dennoch am Satzanfang und korrigiere die Wortstellung",
    "Dennoch die Analyse war hilfreich.",
    "Dennoch war die Analyse hilfreich.",
  ],
  [
    "153",
    "Ändere nur den Artikel des zusammengesetzten Nomens",
    "Das Haustür ist offen.",
    "Die Haustür ist offen.",
    "supplement",
  ],
];

// Where the old sentence has its own valid reading, give the writer a
// context and a requested transformation. Keep every accepted variant.
const transformations: Record<
  "en" | "de",
  readonly [string, string, string][]
> = {
  en: [
    [
      "016.retrieve.checks-202611022-1",
      "Describe a general preference in the simple present",
      "I am liking this song.",
    ],
    [
      "024.retrieve.checks-202611022-0",
      "Say the fridge contains no eggs. Use a neutral negative with any",
      "There aren’t some eggs in the fridge.",
    ],
    [
      "087.repair.0.forms-202611012",
      "Describe her skill using the preposition at",
      "She is good in maths.",
    ],
    [
      "088.repair.0",
      "Describe how the speaker felt during the lecture. Change the adjective ending",
      "I was boring during the lecture.",
    ],
    [
      "096.repair.0",
      "Describe a former home using used to",
      "We would live in Madrid.",
    ],
    [
      "101.repair.0",
      "State that teaching is his actual job. Change only the preposition",
      "He works like a teacher at the school.",
    ],
    [
      "108.repair.0",
      "Say that the speaker gave up the habit. Use stop with an -ing form",
      "I stopped to smoke last year.",
    ],
    [
      "111.repair.0",
      "Use a past form after it’s time to express urgency now",
      "It’s time we leave.",
    ],
    [
      "123.repair.supplement",
      "Make a formal recommendation using the mandative base form or should",
      "I recommend that he is present.",
    ],
    [
      "061.retrieve.checks-202611022-1",
      "Present speed as a second benefit. Replace the contrast marker with an additive one",
      "The plan is cheap. However, it is also fast.",
    ],
    [
      "078.retrieve.checks-202611022-1",
      "Use the conventional fixed expression with may",
      "Come what will, we will finish the project.",
    ],
    [
      "080.retrieve.checks-202611022-0",
      "Replace the informal phrasal verb with a single reporting verb in the past tense",
      "The survey found out that sales had dropped.",
    ],
  ],
  de: [
    [
      "026.repair.0",
      "Beschreibe den Kurs ohne Vergleich. Verwende die Grundform des Adjektivs",
      "Der Kurs ist interessanter.",
    ],
    [
      "112.repair.content-20261101",
      "Formuliere den Satz für einen formellen Brief mit brauchen und zu",
      "Du brauchst heute nicht kommen.",
    ],
    [
      "114.repair.content-20261101",
      "Verwende nach während den Genitiv der formellen Schriftsprache",
      "Während dem Unterricht bleibt das Handy aus.",
    ],
    [
      "065.repair.content-20261101",
      "Drücke statt eines Grundes eine Einräumung aus. Ersetze nur die Konjunktion",
      "Weil die Stichprobe klein ist, sind die Ergebnisse relevant.",
    ],
    [
      "084.repair.content-20261101",
      "Stelle die Empfängerangabe im zweiten Teil für einen neutralen schriftlichen Bericht vor das Partizip",
      "Gestern hat das Team die Analyse beendet und den Bericht geschickt an alle.",
    ],
  ],
};

export function reviseAdvancedPractice(source: CurriculumPack): CurriculumPack {
  const lang = source.language,
    edits = new Map<string, PracticeEdit>();
  const set = (key: string, edit: PracticeEdit) => {
    const id = lang + ".c." + key;
    if (edits.has(id)) throw Error("Duplicate exercise revision " + id);
    edits.set(id, edit);
  };
  const speak =
    lang === "en"
      ? "Say your answer aloud and record it. "
      : "Sprich deine Antwort laut und nimm sie auf. ";
  // Retain distinct spoken instructions and allow original contracted forms.
  for (const [u, model] of Object.entries(variationModels[lang]))
    for (const mode of ["writing", "speaking"])
      set(u + ".vary.pattern-20261002." + mode, { prompt: model });
  for (const [u, cue, body, solution, suffix = "0", alternatives] of lang ===
  "en"
    ? englishSentences
    : germanSentences) {
    const prompt = cue + ": " + body;
    set(u + ".repair." + suffix + ".writing", {
      prompt,
      solution,
      ...(alternatives ? { alternatives } : {}),
    });
    set(
      u +
        ".repair." +
        (suffix === "supplement" ? "supplement" : "98") +
        ".speaking",
      { prompt: speak + prompt, solution },
    );
  }
  // With a valid starting sentence an unchanged submission must not be
  // labelled a grammar error. Account for historical aliases of written keys.
  for (const [id, cue, body] of transformations[lang]) {
    const prompt = cue + ": " + body;
    set(id + ".writing", { prompt, kind: "transformation" });
    if (!id.includes(".repair.")) continue;
    const sibling =
      id.replace(/.forms-[0-9]+$/u, "").replace(/.repair.0$/u, ".repair.98") +
      ".speaking";
    set(sibling, { prompt: speak + prompt });
  }
  if (lang === "de") {
    // Name the reporting mode and antecedent before asking for a single
    // verb form. The spoken prompt retains the same interpretation.
    for (const [suffix, spoken, cue, body] of [
      [
        "053.retrieve.1.distinct-202611022",
        "053",
        "Mit sie ist jeweils dieselbe Frau gemeint. Verwende den Konjunktiv I",
        "Sie sagt, sie ___ keine Zeit. (haben)",
      ],
      [
        "053.retrieve.3.cues-202611013",
        null,
        "Die Sprecherin berichtet über sich selbst. Verwende den Konjunktiv I",
        "Sie sagt, sie ___ müde. (sein)",
      ],
      [
        "057.retrieve.1.distinct-202611022",
        "057",
        "Gib die Aussage des Ministers im Konjunktiv I der Vergangenheit wieder",
        "Der Minister erklärte, er ___ nichts davon gewusst. (haben)",
      ],
      [
        "057.retrieve.3.cues-202611013.distinct-202611022",
        null,
        "Gib die Aussage im Konjunktiv I der Gegenwart wieder",
        "Die Forscher betonen, die Methode ___ zuverlässig. (sein)",
      ],
      [
        "063.retrieve.1.distinct-202611022",
        "063",
        "Gemeint ist eine Frau. Ergänze das Hilfsverb im Perfekt",
        "Gestern ___ sie einen wichtigen Fehler gefunden. (haben)",
      ],
    ] as const) {
      set(suffix + ".writing", {
        prompt: cue + ". Schreibe den ganzen Satz: " + body,
      });
      if (spoken)
        set(
          spoken + ".retrieve.98.distinct-202611022.sample-202612244.speaking",
          { prompt: speak + cue + ". Sage den ganzen Satz: " + body },
        );
    }
    // Word banks are independent of the correction prompt. Every printed
    // group appears in the model exactly once, including punctuation.
    for (const [unit, parts] of Object.entries(germanWordBanks)) {
      const [first, second, ...rest] = parts.split("|");
      if (!first || !second || !rest.length)
        throw Error("Incomplete German sentence " + unit);
      set(unit + ".retrieve.2.writing", {
        prompt:
          "Ordne die Teile und schreibe einen vollständigen deutschen Satz: " +
          [second, ...rest.reverse(), first].join(" / "),
        solution: parts.replaceAll("|", " "),
      });
    }
    for (const [unit, [prompt, solution]] of Object.entries(germanEditing))
      set(unit + ".repair.99.writing", {
        prompt: prompt + " Erkläre deine Änderung kurz.",
        solution,
      });
    for (const [unit, solution] of Object.entries(germanWritingExamples))
      set(unit + ".retrieve.4.writing", { prompt: "", solution });
  }
  return applyPracticeEdits(source, edits, "higher");
}
