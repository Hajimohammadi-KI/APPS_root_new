import type { Language, Modality } from "./contracts";

interface InstructionView {
  text: string;
  expanded: string | null;
  meaning: boolean;
  hasExample: boolean;
}

/** Adapt only known directions. The original task still supplies the rubric,
 * definition hash, model answer and transcript history. */
function spokenDirections(prompt: string, language: Language): string {
  if (
    language === "de" &&
    /^(Sprich deine Antwort |Nimm deine (?:gesprochene )?Antwort )/u.test(
      prompt,
    )
  ) {
    return prompt
      .replace(/([.?!] )Schreibe (?=den |die |beide )/gu, "$1Sage ")
      .replace(/ und schreibe (?=den |die |beide )/gu, " und sage ");
  }
  if (
    language === "en" &&
    /^(Say your answer aloud |Say and record your response |Record your spoken response\.)/u.test(
      prompt,
    )
  ) {
    return prompt
      .replace(/([.?!] )Write (?=the |a |one |about |both |two )/gu, "$1Say ")
      .replace(/( and | then )write the full /gu, "$1say the full ")
      .replace(/([.’] )Rewrite (this |the )/gu, "$1Rephrase $2")
      .replace(". Say about a past state", ". Talk about a past state");
  }
  return prompt;
}

// Optional situations for the open daily-life task. These are starting points,
// never model sentences, assessment criteria or requirements for an answer.
const situations: readonly [RegExp, string, string][] = [
  [
    /used to|past habits/iu,
    "describe a routine that has changed",
    "eine frühere Gewohnheit beschreiben",
  ],
  [
    /conditional|wish|unreal|counterfactual|konjunktiv ii|konditional/iu,
    "imagine a day off with no plans",
    "dir einen freien Tag ohne Termine vorstellen",
  ],
  [
    /future|going to|futur i/iu,
    "share a plan for next weekend",
    "von deinen Plänen fürs Wochenende erzählen",
  ],
  [
    /past|perfect|perfekt|präteritum|wenn und als/iu,
    "tell someone about a trip you took",
    "von deinem letzten Ausflug erzählen",
  ],
  [
    /comparison|comparative|superlative|as and like|komparativ|je\.\.\.desto/iu,
    "compare two places you know",
    "zwei Orte vergleichen, die du kennst",
  ],
  [
    /questions?|fragen/iu,
    "ask a friend about meeting up",
    "jemanden nach einem Treffen fragen",
  ],
  [
    /imperativ|advice/iu,
    "tell a visitor how to find your home",
    "jemandem den Weg zu dir erklären",
  ],
  [
    /passiv|causative|lassen/iu,
    "describe a repair at home",
    "eine Reparatur zu Hause beschreiben",
  ],
  [
    /report|indirekte rede|konjunktiv i\b/iu,
    "pass on news from a friend",
    "eine Nachricht aus deinem Freundeskreis weitergeben",
  ],
  [
    /quantifi|countable|much|some\/any|plural|mengenwörter/iu,
    "describe what you need for dinner",
    "erzählen, was du fürs Abendessen brauchst",
  ],
  [
    /time|frequency|present simple|zeit|häufigkeit|temporal|präsens|trennbare verben|reflexive verben/iu,
    "describe your morning routine",
    "beschreiben, wie dein Morgen abläuft",
  ],
  [
    /place|lokale präpositionen|wechselpräpositionen|there is|es gibt/iu,
    "describe your favourite room",
    "dein Lieblingszimmer beschreiben",
  ],
  [
    /possessiv|article|artikel|have\/has|^haben$|genitiv/iu,
    "describe something in your bag",
    "etwas aus deiner Tasche beschreiben",
  ],
  [
    /modal|probability|deduction|certainty|hedging|vermutung/iu,
    "suggest why a train is late",
    "überlegen, warum ein Zug zu spät kommt",
  ],
  [
    /relative|relativsätze|pronouns|pronomen/iu,
    "introduce someone you know",
    "eine Person vorstellen, die du kennst",
  ],
  [
    /register|style|stil|genre|textsorte|rhythmus|rhetori/iu,
    "share a piece of good news",
    "eine gute Nachricht weitergeben",
  ],
  [
    /discourse|cohesion|contrasting|konnektor|kohäsion|kausal|konzessiv|obwohl|nebensatz|deshalb|denn und/iu,
    "explain a change of plans",
    "eine Planänderung erklären",
  ],
  [
    /verb be|adjectiv|intensifier|too\/enough|adjektiv|partizip/iu,
    "describe a favourite meal",
    "dein Lieblingsessen beschreiben",
  ],
  [
    /can\/can|must\/have|infinitiv|purpose|for and since|um\.\.\.zu|brauchen/iu,
    "share a skill you are learning",
    "erzählen, was du gerade lernst",
  ],
  [
    /emphasis|inversion|fronting|cleft|order|parallel|wortstellung|vorfeld|nachfeld|satzklammer/iu,
    "highlight a surprising moment",
    "beschreiben, was dich überrascht hat",
  ],
  [
    /academic|nominal|subordination|wissenschaft|berichten|einbettung|informationsdichte/iu,
    "summarise a project you worked on",
    "ein eigenes Projekt kurz vorstellen",
  ],
  [
    /editing|punctuation|ambigui|ellipsis|substitution|deixis|interpunktion|reparatur|reformulierung/iu,
    "clear up a misunderstanding",
    "ein Missverständnis aufklären",
  ],
  [
    /preposition|phrasal|akkusativ|dativ|präposition|komposita|pronominaladverbien/iu,
    "describe a gift you chose",
    "ein Geschenk beschreiben, das du ausgesucht hast",
  ],
];

function dailyIdea(language: Language, title: string) {
  const topic = situations.find(([pattern]) => pattern.test(title));
  return language === "en"
    ? (topic?.[1] ?? "share something you noticed on your way home")
    : (topic?.[2] ?? "erzählen, was dir auf dem Heimweg aufgefallen ist");
}

export function lessonInstructions(
  language: Language,
  task: { modality: Modality; prompt: string },
): InstructionView {
  const spoken = task.modality === "speaking";
  const { prompt } = task;
  const meaning =
    language === "de" &&
    !spoken &&
    prompt.includes(
      "Formuliere zuerst deine beabsichtigte Bedeutung auf Persisch.",
    );
  const directions = spoken ? spokenDirections(prompt, language) : prompt;
  const basic = {
    text: directions,
    expanded: null,
    meaning,
    hasExample: false,
  };
  // The text after the colon is highlighted as the draft. Keep the request
  // for an explanation above it without changing historical task content.
  if (language === "de" && !spoken) {
    const editing = /^([^:\n]+): (.+) Erkläre deine Änderung kurz\.$/u.exec(
      prompt,
    );
    if (editing)
      return {
        ...basic,
        text: editing[1] + ". Erkläre deine Änderung kurz: " + editing[2],
      };
  }
  const compact = (text: string, hasExample = false): InstructionView =>
    text.length < prompt.length
      ? { text, expanded: directions, meaning, hasExample }
      : basic;
  // Match complete templates only. A unit heading is a label, not a phrase
  // we can put after an English infinitive or a German case-governing verb.
  const daily =
    language === "en"
      ? /^Use ([^.!?\n]+) to explain something from your own life\. Keep the meaning clear\. Different correct answers are possible\.$/u.exec(
          prompt,
        )
      : /^Verwende ((?:[^.!?\n]|\.\.\.)+), um etwas aus deinem eigenen Alltag zu erklären\. Achte auf eine klare Bedeutung\. Verschiedene richtige Antworten sind möglich\.$/u.exec(
          prompt,
        );
  if (daily) {
    const title = daily[1]!;
    const idea = dailyIdea(language, title);
    const action =
      language === "en"
        ? spoken
          ? "Record a voice note about your life."
          : "Write about a moment in your life."
        : spoken
          ? "Erzähle aus deinem Alltag und nimm dich auf."
          : "Schreibe über deinen Alltag.";
    return {
      ...basic,
      text:
        language === "en"
          ? `${action} You could ${idea}.\nFocus · ${title}`
          : `${action} Du könntest ${idea}.\nSchwerpunkt · ${title}`,
    };
  }
  const recall =
    language === "en"
      ? /^(?:Say your answer aloud and record it\. )?Without reopening the explanation, give a new example of ([^.!?\n]+) and explain its meaning\.$/u.exec(
          prompt,
        )
      : /^(?:Sprich deine Antwort laut und nimm sie auf\. )?Gib ohne erneute Erklärung ein neues Beispiel für ((?:[^.!?\n]|\.\.\.)+) und erkläre seine Bedeutung\.$/u.exec(
          prompt,
        );
  if (recall) {
    const title = recall[1]!;
    return {
      ...basic,
      text:
        language === "en"
          ? `Keep the explanation closed. ${spoken ? "Record" : "Write"} a new example and explain what it means.\nFocus · ${title}`
          : `Lass die Erklärung geschlossen. ${spoken ? "Nimm ein neues Beispiel auf" : "Schreibe ein neues Beispiel"} und erkläre seine Bedeutung.\nSchwerpunkt · ${title}`,
    };
  }
  if (
    language === "en" &&
    /^Use (?:tend|likely) to to limit the claim: /u.test(prompt)
  ) {
    return {
      ...basic,
      text: prompt.replace(/^Use ((?:tend|likely) to) /u, "Use “$1” "),
    };
  }
  // Only fold repeated boilerplate with known boundaries. Preserve the actual example.
  const variation =
    language === "en"
      ? /^Practise “(.+)” by changing this example:\n([^\n]+)\n(?:Write|Say and record) two new versions\. In the first, change one detail, .+Give the complete sentences themselves\.$/u.exec(
          prompt,
        )
      : /^Übe „(.+)“, indem du dieses Beispiel veränderst:\n([^\n]+)\n(?:Schreibe zwei neue Fassungen|Sprich zwei neue Fassungen und nimm sie auf)\. Ändere in der ersten ein Detail, .+Formuliere die vollständigen Sätze\.$/u.exec(
          prompt,
        );
  if (variation) {
    const sample = variation[2]!;
    return compact(
      language === "en"
        ? (spoken ? "Record" : "Write") +
            " two complete versions:\n" +
            sample +
            "\nChange a different detail each time. Keep the pattern."
        : (spoken
            ? "Sprich zwei ganze Sätze und nimm sie auf"
            : "Schreibe zwei ganze Sätze") +
            ":\n" +
            sample +
            "\nÄndere jedes Mal ein anderes Detail. Behalte das Muster bei.",
      true,
    );
  }
  const transfer =
    language === "en"
      ? /^You are sending a short message to a new classmate\. Choose an event or plan from your daily life\. (?:Write|Say and record) two connected sentences using “(.+)”\. Give enough context for your classmate to understand\. Give the message itself, not a claim about your grammar ability\.$/u.exec(
          prompt,
        )
      : /^Du schickst einem neuen Kursmitglied eine kurze Nachricht\. Wähle ein Ereignis oder einen Plan aus deinem Alltag\. (?:Schreibe zwei zusammenhängende Sätze|Sprich zwei zusammenhängende Sätze und nimm sie auf)\. Verwende dabei „(.+)“\. Gib genug Kontext, damit die andere Person dich versteht\. Formuliere die Nachricht selbst, keine Aussage über dein Grammatikkönnen\.$/u.exec(
          prompt,
        );
  if (transfer)
    return compact(
      language === "en"
        ? (spoken ? "Record" : "Write") +
            " a message to a new classmate about a plan or event in your life. Use two connected sentences with “" +
            transfer[1] +
            "”."
        : (spoken
            ? "Sprich eine Nachricht für ein neues Kursmitglied und nimm sie auf."
            : "Schreibe einem neuen Kursmitglied.") +
            " Erzähle in zwei verbundenen Sätzen von einem Plan oder Erlebnis. Verwende „" +
            transfer[1] +
            "“.",
    );
  if (meaning)
    return compact(
      prompt.replace(
        " Formuliere zuerst deine beabsichtigte Bedeutung auf Persisch. Das Beispiel wird erst nach deinem ersten Versuch gezeigt.",
        "",
      ),
    );
  if (
    language === "en" &&
    prompt.includes("one or two connected English sentences using ")
  ) {
    const full = prompt.replace(
      /one or two connected English sentences using ([^.!?\n]+)\. (.+)$/u,
      "one or two connected English sentences. $2\nFocus · $1",
    );
    // Keep every direction in view when expanding would restore a doubled verb.
    if (prompt.includes("English sentences using Using as and like."))
      return { ...basic, text: full };
    return compact(
      full.replace(
        / (?:Write|Say) the sentences themselves rather than a grammar rule or a claim about your ability\. Choose your own details\.(?=\nFocus · |$)/u,
        " Choose your own details.",
      ),
    );
  }
  return basic;
}
