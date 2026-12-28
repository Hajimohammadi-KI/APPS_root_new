type Language = "de" | "en";
type Constraint =
  "order" | "base" | "both" | "separable" | "agreement" | "incomplete";
interface Reading {
  original: string;
  // A null candidate asks for clarification. It must never become recall material.
  candidate: string | null;
  reason: Constraint;
}

const reading = (
  original: string,
  candidate: string | null,
  reason: Constraint = "order",
): Reading => ({ original, candidate, reason });

// The same sequence can be a complete direct question or the clause inside
// a request. Anchor the reporting frame before moving any words. Quotes,
// pauses, fragments and subject questions are never inferred from a wh-word.
function conversationReading(
  text: string,
  language: Language,
): Reading | undefined {
  if (text.length > 420) return;
  const line = text.trim().replace(/[.?!]$/u, "");
  if (!line || /[.?!:;“"„”\r\n]/u.test(line)) return;
  return language === "en" ? english(line) : german(line);
}

function proposed(text: string, r: Reading) {
  const start = text.lastIndexOf(r.original);
  return r.candidate && start >= 0
    ? text.slice(0, start) + r.candidate + text.slice(start + r.original.length)
    : null;
}

// A provider can suggest a different word order even when its offsets are
// valid. Compare the entire clause, keeping punctuation-only edits separate.
export function compatibleQuestionEdit(
  original: string,
  corrected: string,
): boolean {
  if (original === corrected) return true;
  // An introduction or a second conversational turn must not hide a
  // conflicting edit. Only compare aligned sentences of the same draft.
  const parts = (s: string) =>
    s
      .split(/(?:[.!?]+(?:\s+|$)|[\r\n]+)/u)
      .map((part) => part.trim())
      .filter(Boolean);
  const left = parts(original),
    right = parts(corrected);
  if (left.length !== right.length) {
    return ![...left, ...right].some(
      (s) => conversationReading(s, "de") || conversationReading(s, "en"),
    );
  }
  return left.every(
    (clause, i) => clause === right[i] || compatibleClause(clause, right[i]!),
  );
}
function compatibleClause(original: string, corrected: string): boolean {
  const words = (s: string) =>
    s
      .trim()
      .replace(/[.?!]$/u, "")
      .replace(/\s+/gu, " ");
  if (words(original) === words(corrected)) return true;
  for (const language of ["en", "de"] as const) {
    const before = conversationReading(original, language);
    if (before) {
      const result = proposed(original, before);
      if (!result || words(result) !== words(corrected)) return false;
    }
    const after = conversationReading(corrected, language);
    if (after && after.candidate !== after.original) return false;
  }
  return true;
}

const enLead =
  /^(?:(?:Can|Could|Would) you (?:please )?tell (?:me|us)|(?:Please |please )?[Tt]ell (?:me|us)|Do you know|Does (?:he|she) know|(?:I|We|They) (?:wonder|know)|(?:He|She) (?:wonders|knows)|(?:She|He|They|We|I) asked(?: me| him| her| them| us)?|(?:I|We) (?:do not|don['’]t) know|I would like to know) (?:where|when|what time|how|why|what|if|whether) /u;
const enSubject =
  "(?:I|you|we|they|he|she|it|the (?:next )?(?:train|bus|meeting|course|class|lecture|station|bank|library|hotel|hospital|airport|office|shop|school|museum|ticket office|bus stop))";
const enAux = "(?:can|could|would|will|should|must|may|do|does)";
const enOrder = new RegExp("^(" + enAux + ") (" + enSubject + ") (.+)$", "u");
const enNormal = new RegExp("^(" + enSubject + ") (" + enAux + ") (.+)$", "u");
const beQuestion = new RegExp(
  "^(am|is|are|was|were) (" + enSubject + ")( .+)?$",
  "u",
);
const beNormal = new RegExp(
  "^(" + enSubject + ") (am|is|are|was|were)( .+)?$",
  "u",
);
// Constrain the complement as well as the verb. A sound base form is
// insufficient evidence for a usable sentence if an object is missing.
const enComplements: ReadonlyMap<string, RegExp> = new Map([
  ["ask", /^(?:me|you|him|her|them|us)(?: something| a question)?$/u],
  [
    "call",
    /^(?:me|you|him|her|them|us)(?: later| today| tomorrow| tonight| now)?$/u,
  ],
  [
    "send",
    /^(?:me|you|him|her|them|us) (?:the|this|that|my|your) (?:report|file|email|address|document|link|message)$/u,
  ],
  ["talk", /^(?:later|today|tomorrow|tonight|now|about it)$/u],
  [
    "help",
    /^(?:me|you|him|her|them|us)(?: please| with (?:this|that|the project|the report))?$/u,
  ],
  [
    "tell",
    /^(?:me|you|us|them|him|her) (?:the time|the way|your name|the price|the answer|the truth)$/u,
  ],
  ["buy", /^(?:a|the|my) (?:ticket|train ticket|bus ticket|return ticket)$/u],
  [
    "get",
    /^(?:a ticket|there|home|to (?:the (?:station|airport|library|university|bus stop|hospital|bank|school)|school|work))$/u,
  ],
  [
    "find",
    /^(?:a|the) (?:ticket office|bus stop|station|bank|library|hotel|airport|office|hospital|train)$/u,
  ],
  [
    "work",
    /^(?:here|there|today|tomorrow|at home|on (?:Monday|Friday)|in (?:London|Berlin))?$/u,
  ],
  ["live", /^(?:here|there|in (?:Berlin|London))?$/u],
  ...[
    "come",
    "arrive",
    "start",
    "stop",
    "end",
    "leave",
    "begin",
    "open",
    "close",
  ].map((verb): [string, RegExp] => [
    verb,
    /^(?:here|there|today|tomorrow|now|early|late)?$/u,
  ]),
]);
function english(line: string): Reading | undefined {
  const lead = enLead.exec(line)?.[0];
  const wh =
    lead ?? /^(?:Where|When|Why|How|What time) /u.exec(line)?.[0] ?? "";
  const original = line.slice(wh.length);
  const body = wh
    ? original
    : original.charAt(0).toLowerCase() + original.slice(1);
  const be = beQuestion.exec(body),
    straight = lead && beNormal.exec(body);
  if (be || straight) {
    const finite = be?.[1] || straight![2]!,
      subject = be?.[2] || straight![1]!;
    const tail = (be || straight)![3] ?? "";
    const plural = /^(?:they|we|you)$/u.test(subject);
    const expected = /^(?:was|were)$/u.test(finite)
      ? plural
        ? "were"
        : "was"
      : plural
        ? "are"
        : subject === "I"
          ? "am"
          : "is";

    // A definite pronoun is not the first word of a longer noun phrase,
    // but a second coordinated person can still change its number.
    if (
      finite !== expected &&
      !subject.startsWith("the ") &&
      !/^ (?:and|or|not for|to )/u.test(tail) &&
      !/^were$/u.test(finite)
    )
      return reading(original, null, "agreement");
    if (!/^(?: going| coming| here| there| now| today| tomorrow)?$/u.test(tail))
      return;
    if (finite !== expected) return reading(original, null, "agreement");
    if (lead?.endsWith(" what ") && tail) return;
    return reading(original, lead ? subject + " " + finite + tail : original);
  }
  // A reply has subject–modal order even when the question used inversion.
  // Restrict replies to explicit pronouns to avoid reinterpreting a noun.
  const reply =
    !wh &&
    /^(?:I|She|He|You|We|They|It) (?:can|could|would|will|should|must|may) /u.test(
      line,
    );
  const inverted = enOrder.exec(body),
    plain = lead
      ? enNormal.exec(body)
      : reply
        ? enNormal.exec(line.startsWith("I ") ? line : body)
        : null;
  if (!inverted && !plain) return;
  const aux = inverted?.[1] ?? plain![2]!,
    subject = inverted?.[2] ?? plain![1]!;
  const third = /^(?:he|she|it|the .+)$/u.test(subject);
  const doSupport = aux === "do" || aux === "does";

  const rest = (inverted || plain)![3]!;
  const parts = /^(please )?([a-z]+)(?: (.+))?$/u.exec(rest);
  if (!parts) return;
  const [, please, form, object] = parts;
  const base = form!.replace(/s$/u, "");
  const allowed = enComplements.get(base);
  const inflected = base !== form;
  if (!allowed || !allowed.test(object ?? "")) {
    // Do not let a generic inversion rule leave "she can helps" behind.
    if (
      lead &&
      inverted &&
      /^(?:I|she|he|it|you|we|they)$/u.test(subject) &&
      ((inflected && allowed) ||
        /^(?:[a-z]{2,}(?:ches|shes|ies|oes|ed|ing)|[a-z]{2,}[^su]s|has|is|was|went|took|bought|came|knew|wrote)$/u.test(
          form!,
        ) ||
        (base === "get" &&
          /^to (?:station|airport|library|bank|bus stop)$/u.test(object ?? "")))
    )
      return reading(original, null, "incomplete");
    return;
  }
  // A noun can continue after "the bus" in "the bus drivers". Only
  // consider agreement once a complete predicate has anchored the subject.
  if (doSupport && (aux === "does") !== third)
    return reading(original, null, "agreement");
  if (lead?.endsWith(" what ") && object)
    return inverted ? reading(original, null, "incomplete") : undefined;
  // A same-person recipient may require a reflexive form or another
  // intended recipient. A verb-only fix would teach a defective phrase.
  const recipient = object?.split(" ", 1)[0];
  if (
    (subject === "I" && recipient === "me") ||
    (subject === "we" && recipient === "us") ||
    (subject === "you" && recipient === "you")
  )
    return inflected || (lead && inverted)
      ? reading(original, null, "incomplete")
      : reading(original, original);
  // Emphatic do can be intentional inside a statement. Leave it intact.
  if (plain && doSupport) return;
  if (lead && please) return;
  const lemma = base + (doSupport && lead && third ? "s" : "");
  const verb = (please ?? "") + lemma + (object ? " " + object : "");
  const ordered = lead
    ? subject + " " + (doSupport ? "" : aux + " ") + verb
    : original.slice(0, -rest.length) + verb;
  return reading(
    original,
    ordered,
    inflected ? (lead && inverted ? "both" : "base") : "order",
  );
}

const deLead =
  /^(?:[Ww]eißt du|Weisst du|Wissen Sie|(?:Kannst du|Könntest du|Können Sie|Könnten Sie) (?:mir|uns) (?:bitte )?sagen|Sag mir|Sagen Sie mir|Ich (?:weiß|weiss) (?:nicht|gern)|Ich möchte (?:gern )?wissen|Ich frage mich|Wir wissen nicht), (?:wann|wo|wie|wohin|woher|warum|ob|was) /u;
const deSubject =
  "(?:ich|wir|du|ihr|Sie|sie|er|es|der (?:Bahnhof|Bus|Zug|Kurs|Unterricht|Flughafen|Eingang|Termin)|die (?:Sitzung|Vorlesung|Bibliothek|Schule|Bank|Haltestelle|Besprechung|Prüfung|Post|Universität)|das (?:Treffen|Seminar|Hotel|Museum|Büro|Krankenhaus))";
const deFinite = [
  ["bin", "bist", "ist", "sind", "seid"],
  ["komme", "kommst", "kommt", "kommen", "kommt"],
  ["fahre", "fährst", "fährt", "fahren", "fahrt"],
  ["fange", "fängst", "fängt", "fangen", "fangt"],
  ["beginne", "beginnst", "beginnt", "beginnen", "beginnt"],
  ["ende", "endest", "endet", "enden", "endet"],
  ["gehe", "gehst", "geht", "gehen", "geht"],
  ["kann", "kannst", "kann", "können", "könnt"],
  ["soll", "sollst", "soll", "sollen", "sollt"],
  ["muss", "musst", "muss", "müssen", "müsst"],
  ["darf", "darfst", "darf", "dürfen", "dürft"],
  ["will", "willst", "will", "wollen", "wollt"],
];
const deVerb = "(?:" + [...new Set(deFinite.flat())].join("|") + ")";
const verbFirst = new RegExp(
  "^(" + deVerb + ") (" + deSubject + ")(?: (.+))?$",
  "u",
);
const actorFirst = new RegExp(
  "^(" + deSubject + ") (" + deVerb + ")(?: (.+))?$",
  "u",
);
const verbLast = new RegExp(
  "^(" + deSubject + ")(?: (.+))? (" + deVerb + ")$",
  "u",
);
// Lower-case sie may denote one or several people. Neither reading wins
// just because the other is more common in a course.
function agrees(subject: string, finite: string) {
  const person =
    subject === "ich"
      ? 0
      : subject === "du"
        ? 1
        : subject === "ihr"
          ? 4
          : /^(?:wir|Sie)$/u.test(subject)
            ? 3
            : 2;
  return deFinite.some(
    (row) => row[person] === finite || (subject === "sie" && row[3] === finite),
  );
}
// Each frame links the modal to a complete complement. Dative recipients,
// accusative objects and separable infinitives must survive a repair together.
const deReplies: readonly (readonly [RegExp, string])[] = [
  [
    /^(?:mir|dir|ihm|ihr|uns|euch|Ihnen) (?:bitte |morgen |heute |jetzt )?(helf(?:en|e|t)|hilfst|hilft)$/u,
    "helfen",
  ],
  [
    /^(?:mir|dir|ihm|ihr|uns|euch|Ihnen) (?:bitte )?(?:die Datei|die Nachricht|die Adresse|den Link|den Bericht|das Dokument) (schick(?:en|e|st|t))$/u,
    "schicken",
  ],
  [
    /^(?:mir|dir|ihm|ihr|uns|euch|Ihnen) (?:bitte )?(?:das|es|die Regel|den Fehler|den Weg) (erklär(?:en|e|st|t))$/u,
    "erklären",
  ],
  [
    /^(?:mich|dich|ihn|sie|uns|euch|Sie) (?:bitte |später |morgen |heute |jetzt )?(anruf(?:en|e|st|t))$/u,
    "anrufen",
  ],
  [
    /^(?:ein Ticket|eine Fahrkarte|das Ticket|die Fahrkarte|ein Zugticket) (kauf(?:en|e|st|t))$/u,
    "kaufen",
  ],
];
function modalTurn(line: string) {
  const frame =
    /^(?:(?:Ich (?:kann|könnte|möchte|muss|will|soll|darf)|Du (?:kannst|könntest|möchtest|musst|willst|sollst|darfst)|(?:Er|Sie|Es) (?:kann|könnte|möchte|muss|will|soll|darf)|(?:Wir|Sie) (?:können|könnten|möchten|müssen|wollen|sollen|dürfen))|(?:Kannst du|Könntest du|Können Sie|Könnten Sie|Kann ich|Darf ich|Soll ich|Können wir|Sollen wir)) (.+)$/u.exec(
      line,
    );
  if (!frame) return;
  for (const [complement, infinitive] of deReplies) {
    const form = complement.exec(frame[1]!)?.[1];
    if (form) return reading(form, infinitive, "base");
  }
}
function german(line: string): Reading | undefined {
  const turn = modalTurn(line);
  if (turn) return turn;
  const lead = deLead.exec(line)?.[0];
  const wh = lead ?? /^(?:Wo|Wann|Wie|Wohin|Woher|Warum|Was) /u.exec(line)?.[0];
  if (!wh) return;
  const original = line.slice(wh.length);
  const first = verbFirst.exec(original);
  // In "er kommen kann", kommen is an infinitive even though it also looks
  // like a plural finite verb. Prefer the final modal over that reading.
  const ending = lead ? verbLast.exec(original) : null;
  const middle = lead ? actorFirst.exec(original) : null;
  const last =
    ending &&
    (!middle ||
      /^(?:kann|könn|soll|muss|müss|darf|dürf|will|woll)/u.test(ending[3]!))
      ? ending
      : null;
  const match = first ?? last ?? middle;
  if (!match) return;
  const subject = match[first ? 2 : 1]!,
    finite = match[first ? 1 : last ? 3 : 2]!;
  const tail = match[last && !first ? 2 : 3] ?? "";
  // A pronoun-shaped determiner or a coordinated noun can extend the
  // subject. An unrecognized phrase cannot prove disagreement.
  if (
    /^(?:und|oder) /u.test(tail) ||
    (subject === "ihr" && /^[A-ZÄÖÜ]/u.test(tail))
  )
    return;
  if (lead?.endsWith(" was ") && tail && !/^(?:tun|machen)$/u.test(tail))
    return first || (middle && !last)
      ? reading(original, null, "incomplete")
      : undefined;
  const agreement = agrees(subject, finite);
  if (/^(?:kann|könn|soll|muss|müss|darf|dürf|will|woll)/u.test(finite)) {
    if (
      !/^(?:(?:ein Ticket|eine Fahrkarte|die Fahrkarte|ein Zugticket) kaufen|(?:mir|uns|dir|ihm|ihr) helfen|(?:heute |morgen )?(?:kommen|gehen|anfangen|arbeiten)|(?:das |es )?(?:tun|machen)|(?:den Bahnhof|die Haltestelle|den Eingang) finden)$/u.test(
        tail,
      )
    ) {
      if (lead && /^[a-zäöüß]{3,}(?:st|t)$/u.test(tail))
        return reading(original, null, "incomplete");
      if (lead && !agreement && /^[a-zäöüß]{3,}(?:en|ern|eln)$/u.test(tail))
        return reading(original, null, "agreement");
      return;
    }
  } else if (tail) {
    if (
      (tail === "ab" && /^(?:fähr|fahr)/u.test(finite)) ||
      (tail === "an" && /^(?:fäng|fang|komm)/u.test(finite))
    ) {
      if (!agreement) return reading(original, null, "agreement");
      return reading(
        original,
        lead ? subject + " " + tail + finite : original,
        "separable",
      );
    }
    if (/^(?:fäng|fang)/u.test(finite))
      return lead ? reading(original, null, "incomplete") : undefined;
    if (
      // "Wo bist du zur Zeit?" and "Wann ist sie nach Hause gekommen?" lack
      // nothing. Only a bare destination asks for a verb of movement.
      /^(?:zum (?:Arzt|Bahnhof|Flughafen|Hotel|Kurs|Markt|Park|Strand|Supermarkt|Unterricht|Zug)|zur (?:Apotheke|Arbeit|Bank|Bibliothek|Haltestelle|Kirche|Post|Schule|Uni|Universität)|nach Hause)$/u.test(
        tail,
      ) &&
      !/^(?:komm|geh|fahr|fähr)/u.test(finite)
    )
      return first || (middle && !last)
        ? reading(original, null, "incomplete")
        : undefined;
    if (
      !/^(?:zum Bahnhof|zur Haltestelle|zum Flughafen|zur Universität|zur Schule|zum Hotel|zur Arbeit|nach Hause|hier|heute|morgen|jetzt|pünktlich)$/u.test(
        tail,
      )
    )
      return;
  } else if (/^(?:fäng|fang)/u.test(finite)) return;
  if (!agreement) return reading(original, null, "agreement");
  if (!lead) return reading(original, original);
  return reading(original, [subject, tail, finite].filter(Boolean).join(" "));
}
// Explanations identify which constraints conflicted. They are hints for
// the learner's own words, never a reference answer or a proficiency score.
const reasons = {
  deOrder: {
    fa: "در پرسش غیرمستقیم آلمانی، فعل صرف‌شده را به آخر بند ببر. اگر مصدر هم هست، آن را پیش از فعل صرف‌شده بگذار.",
    de: "In der indirekten Frage steht das gebeugte Verb am Ende des Nebensatzes.",
    en: "Move the finite verb to the end of the embedded German question, after any infinitive.",
  },
  deBase: {
    fa: "فعل وجهی صرف شده است. فعل اصلی در پایان این جمله باید به شکل مصدر بیاید.",
    en: "The modal carries the inflection. Use the infinitive at the end of this sentence.",
    de: "Das Modalverb ist bereits gebeugt. Das zweite Verb steht hier im Infinitiv.",
  },
  order: {
    en: "Inside the question you are reporting, put the subject before the verb. Use direct question order only for the question itself.",
    de: "In der indirekten englischen Frage steht das Subjekt vor dem Verb.",
    fa: "در پرسش غیرمستقیم انگلیسی، فاعل را پیش از فعل بگذار. اگر do یا does فقط برای ساختن پرسش آمده، آن را بردار و فعل را با فاعل هماهنگ کن.",
  },
  base: {
    en: "After a modal or do, does or did, use the base form of the main verb.",
    de: "Nach einem Modalverb oder do und does steht die Grundform.",
    fa: "بعد از فعل وجهی یا فعل کمکی do یا does، فعل اصلی را به شکل پایه بیاور.",
  },
  both: {
    en: "Use subject-first order in the embedded question. Keep a modal with the base verb. If you drop question-forming does, move the ending to the main verb.",
    de: "In der indirekten Frage steht das Subjekt vor dem Verb. Nach einem Modalverb steht die Grundform. Entfällt does, wird das Vollverb gebeugt.",
    fa: "در پرسش غیرمستقیم فاعل پیش از فعل می‌آید. بعد از فعل وجهی، شکل پایه را بیاور. اگر does پرسشی حذف می‌شود، فعل اصلی را برای سوم شخص صرف کن.",
  },
  separable: {
    en: "In the embedded question, join the prefix to the finite verb at the end of the clause.",
    de: "In der indirekten Frage steht die Vorsilbe wieder am gebeugten Verb am Satzende.",
    fa: "در پرسش غیرمستقیم آلمانی، پیشوند را به فعل صرف‌شده بچسبان و فعل را به آخر بند ببر.",
  },
  agreement: {
    en: "Who is the subject of the question? Check the verb form for that person before changing word order.",
    de: "Wer ist das Subjekt der Frage? Prüfe zuerst, ob die Verbform dazu passt.",
    fa: "فاعل پرسش چه کسی است؟ اول صرف فعل را با فاعل بررسی کن و بعد سراغ جای فعل برو.",
  },
  incomplete: {
    en: "What action do you mean? Check the main verb and its complement before moving the auxiliary.",
    de: "Welche Handlung meinst du? Prüfe zuerst den Infinitiv und seine Ergänzung.",
    fa: "منظورت کدام کار است؟ قبل از جابه‌جایی فعل کمکی، شکل فعل اصلی و کامل بودن عبارت را بررسی کن.",
  },
};
export function conversationAdvice(
  text: string,
  language: Language,
  support: Language | "fa",
) {
  const r = conversationReading(text, language);
  if (!r) return;
  if (!r.candidate)
    return {
      correction: null,
      points: [],
      model: false,
      example: undefined,
      // "Weißt du, was willst du von Tom?": willst may be the main verb, but
      // its place is the same open point in both readings.
      draftHint:
        reasons[
          language === "de" &&
          r.reason === "incomplete" &&
          /, (?:was|wer|wen|wem|wie|wo|wohin|woher|wann|warum) \p{Ll}+ (?:ich|du|er|sie|es|wir|ihr|man|Sie)(?!\p{L})/u.test(
            text,
          )
            ? "deOrder"
            : r.reason
        ][support],
    };
  if (r.candidate === r.original) return null;
  const correction = proposed(text, r);
  if (!correction || !compatibleQuestionEdit(text, correction)) return null;
  const reason =
    language === "de" && r.reason === "order"
      ? "deOrder"
      : language === "de" && r.reason === "base"
        ? "deBase"
        : r.reason;
  const explanation = reasons[reason][support];
  const followup =
    r.reason === "base"
      ? {
          fa: "از همکارت با یک فعل وجهی بخواه گزارش را برایت بفرستد.",
          en: "Ask a colleague to send you the report using a modal verb.",
          de: "Bitte mit einem Modalverb um den Bericht.",
        }[support]
      : language === "de"
        ? {
            fa: "از همکلاسی‌ات غیرمستقیم بپرس جلسه چه زمانی شروع می‌شود.",
            en: "Ask a classmate indirectly when the meeting starts.",
            de: "Frage eine Person im Kurs indirekt, wann die Sitzung beginnt.",
          }[support]
        : {
            fa: "از یک همکلاسی غیرمستقیم بپرس کتابخانه کجاست.",
            en: "Ask a classmate indirectly where the library is.",
            de: "Frage im Kurs indirekt nach dem Standort der Bibliothek.",
          }[support];
  return {
    correction,
    points: [
      {
        original: r.original,
        corrected: r.candidate,
        category:
          r.reason === "base"
            ? { fa: "شکل فعل", en: "Verb form", de: "Verbform" }[support]
            : { fa: "ساختار پرسش", en: "Question structure", de: "Fragesatz" }[
                support
              ],
        explanation,
      },
    ],
    model: false,
    // Illustrate embedded word order with a different example. Do
    // not attach this practice to a request or an unresolved reading.
    example:
      r.reason === "order" || r.reason === "separable"
        ? language === "de"
          ? "Ich weiß nicht, wann die Schule anfängt."
          : "I wonder when the museum opens."
        : undefined,
    followup,
  };
}
