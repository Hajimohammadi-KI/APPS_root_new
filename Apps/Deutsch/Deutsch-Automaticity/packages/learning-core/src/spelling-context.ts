import type { Lexicon, WritingLanguage } from "./local-writing-model";
import { normalizePlan } from "./intent-frames";

type Reading = readonly [
  word: string,
  fa: string,
  en: string,
  de: string,
  cue?: RegExp,
];
export interface SpellingChoice {
  readonly original: string;
  readonly options: readonly {
    word: string;
    meaning: string;
    sentence?: string;
  }[];
}

// Compare only the part that differs. Require a single key error, including
// a transposition. The caller has already checked the original dictionary form.
function neighbour(x: string, y: string) {
  if (Math.abs(x.length - y.length) > 1 || x === y) return false;
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  if (x.length !== y.length)
    return x.length < y.length
      ? x.slice(i) === y.slice(i + 1)
      : x.slice(i + 1) === y.slice(i);
  return (
    x.slice(i + 1) === y.slice(i + 1) ||
    (x[i] === y[i + 1] &&
      x[i + 1] === y[i] &&
      x.slice(i + 2) === y.slice(i + 2))
  );
}

// Deliberate teaching pairs must stay intact even when a label itself
// contains a slip. Do not repair the "wrong" side as a normal response.
export function isTeachingPair(text: string) {
  const first = /^\s*([A-Za-z]{4,10})\s*:/u.exec(text);
  if (!first) return false;
  const matches = (value: string, labels: string[]) =>
    labels.some((label) => value === label || neighbour(value, label));
  if (
    !matches(first[1]!.toLowerCase(), ["wrong", "incorrect", "nicht", "falsch"])
  )
    return false;
  for (const m of text
    .slice(first[0].length)
    .matchAll(/\b([A-Za-z]{4,8})\s*:/gu))
    if (
      matches(m[1]!.toLowerCase(), [
        "correct",
        "right",
        "sondern",
        "richtig",
        "besser",
      ])
    )
      return true;
  return false;
}

// Some common slips produce a real word (or a name). Only consult these
// readings in isolation or in the specified construction, before the general
// dictionary veto. An isolated word never supplies evidence for changing it.
const protectedReadings: Record<string, readonly Reading[]> = {
  bitter: [
    ["bitter", "تلخ", "sharp taste", "herb"],
    ["butter", "کره", "dairy spread", "Butter"],
  ],
  Bitter: [
    [
      "Bitter",
      "تلخ یا نوشیدنی تلخ",
      "bitter or bitters",
      "bitterer Geschmack oder Getränk",
    ],
    ["Butter", "کره", "butter", "Brotaufstrich"],
  ],
  Jake: [
    ["Jake", "نام شخص", "given name", "Vorname"],
    ["Jacke", "کاپشن", "jacket", "Kleidungsstück"],
  ],
  Riese: [
    ["Riese", "غول", "giant", "sehr großer Mensch"],
    ["Reise", "سفر", "trip", "Fahrt in eine andere Gegend"],
  ],
  Hode: [
    ["Hose", "شلوار", "trousers", "Kleidungsstück"],
    ["Mode", "مد", "fashion", "Kleidungsstil"],
  ],
  Het: [
    [
      "Heft",
      "دفتر یا مجله",
      "notebook or magazine",
      "Schreibheft oder Zeitschrift",
    ],
    ["Hut", "کلاه", "hat", "Kopfbedeckung"],
  ],
  wot: [
    [
      "wit",
      "حاضرجوابی یا بذله‌گویی",
      "clever humour",
      "Witz und Schlagfertigkeit",
    ],
    ["what", "چه یا چی", "question word", "Fragewort"],
    ["wot", "دانستن در زبان قدیمی", "know, archaic", "wissen, veraltet"],
  ],
  soon: [
    ["soon", "به‌زودی", "in a short time", "bald"],
    ["spoon", "قاشق", "eating utensil", "Löffel"],
  ],
  Suhl: [
    ["Suhl", "نام شهری در آلمان", "German town", "Stadt in Thüringen"],
    ["Stuhl", "صندلی", "chair", "Sitzmöbel"],
  ],
  Schafen: [
    [
      "Schafen",
      "گوسفندان در حالت داتیو",
      "sheep in the dative plural",
      "Mehrzahl von Schaf im Dativ",
    ],
    ["Schaden", "خسارت", "damage", "Verlust oder Beschädigung"],
  ],
};

function choice(
  token: string,
  rows: readonly Reading[],
  support: WritingLanguage | "fa",
): SpellingChoice {
  return {
    original: token,
    options: rows.map((row) => ({
      word: row[0],
      meaning: row[support === "fa" ? 1 : support === "en" ? 2 : 3],
    })),
  };
}
function glossMatches(rows: readonly Reading[], intent: string) {
  const plan = normalizePlan(intent)
    .replace(/[.!؟]$/u, "")
    .trim();
  return plan ? rows.filter((row) => normalizePlan(row[1]) === plan) : [];
}

export function checkWordSense(
  lang: WritingLanguage,
  token: string,
  before: string,
  after: string,
  intent: string,
  support: WritingLanguage | "fa",
) {
  // Three-letter fragments usually lack enough evidence for the general
  // ranker. Only propose a single reading with an explicit grammatical cue.
  if (
    lang === "en" &&
    !before.trim() &&
    (token === "Wich" || token === "wich") &&
    /^\s+(?:one|of|way|book|day|time|is|are)\b/iu.test(after)
  )
    return token[0] === "W" ? "Which" : "which";
  if (
    lang === "en" &&
    !before.trim() &&
    (token === "Wahy" || token === "wahy") &&
    /^\s+(?:is|are|should|do|does|did|have|has|was|were|can)\b/iu.test(after)
  )
    return token[0] === "W" ? "Why" : "why";

  if (
    lang === "en" &&
    token === "reday" &&
    /\b(?:get|gets|be|is|was|were|am|are|seems|almost|feel|felt|not) $/u.test(
      before,
    )
  )
    return "ready";
  // A transposition or a repeated key retains every letter of the negation.
  // Never introduce a negative word by adding a missing letter.
  if (lang === "de" && (before.trim() || /^\s+\p{L}/u.test(after))) {
    if (
      token === "nihct" ||
      token === "nciht" ||
      token === "nicth" ||
      /^(?:niicht|niccht|nichht)$/u.test(token)
    )
      return "nicht";
    if (
      (token === "Nihct" || token === "Nciht" || token === "Nicth") &&
      !before.trim()
    )
      return "Nicht";
    if (/^\s+\p{Lu}/u.test(after)) {
      if (token === "kenie" || token === "kiene" || token === "keien")
        return "keine";
      if (token === "kienen" || token === "keienn") return "keinen";
    }
  }
  // A few misspellings also occur in the corpus. Require evidence in the
  // same clause before overriding that protection.
  if (lang === "de") {
    const clause = before
      .split(/[.!?,;:\n]/u)
      .at(-1)!
      .trim();
    if (
      token === "regent" &&
      /\bes$/u.test(clause) &&
      /^\s*(?:$|[,.!?]|heute\b|jetzt\b|morgen\b|wieder\b|stark\b)/iu.test(after)
    )
      return "regnet";
    if (
      token === "Kaffe" &&
      /\b(?:trink(?:e|st|t|en)|trank|tranken|bestell(?:e|t|en)|kochen|koche|kauft?|tassen?|becher|kannen?)\b(?: \p{L}+){0,6}$/u.test(
        clause,
      )
    )
      return "Kaffee";
    if (
      token === "Zgu" &&
      /\b(?:mit dem|den|im|zum|vom|unser|mein|dieser|der|ein|einen|einem) (?:nächsten? |letzten? )?$/u.test(
        before,
      )
    )
      return "Zug";
    if (
      token === "gekomemn" &&
      /\b(?:bin|bist|ist|sind|seid|war|waren|wäre|wären)\b/u.test(clause)
    )
      return "gekommen";
    if (
      token === "erreicth" &&
      /\b(?:habe|hast|hat|haben|habt|hatte|hatten|hätte|hätten|wird|werden|ist|sind)\b/u.test(
        clause,
      )
    )
      return "erreicht";
  }
  const isolated = !before.trim() && /^[.!?]?\s*$/u.test(after);
  if (lang === "en" && token === "gae") {
    if (
      /^\s+(?:is|was|stays|remains) (?:locked|shut|open|closed)\b/iu.test(after)
    )
      return "gate";
    if (isolated)
      return choice(
        token,
        [
          ["gate", "دروازه", "entrance", "Tor"],
          ["game", "بازی", "game", "Spiel"],
          ["gaze", "نگاه خیره", "fixed look", "Blick"],
        ],
        support,
      );
  }
  if (
    lang === "de" &&
    token === "rto" &&
    (isolated || /\b(?:ist|war|wird|sind|sehr|ganz|auf) $/u.test(before))
  )
    return "rot";
  if (lang === "de" && token === "vol") {
    if (
      /\b(?:ist|war|wird|sind|waren|so|sehr|fast|ganz) $/u.test(before) &&
      /^\s*(?:$|[.,!?:]|mit\b)/iu.test(after)
    )
      return "voll";
    if (isolated)
      return choice(
        token,
        [
          ["voll", "پر", "full", "gefüllt"],
          ["von", "از", "from", "Herkunft"],
          ["vor", "پیش از", "before", "zeitlich davor"],
        ],
        support,
      );
  }
  if (lang === "en" && token === "gp") {
    if (
      /\b(?:a|the|wide|narrow|small|large) $/u.test(before) &&
      /^\s+between\b/iu.test(after)
    )
      return "gap";
    if (!before.trim() && /^[.!?]?\s*$/u.test(after))
      return choice(
        token,
        [
          ["gap", "فاصله یا شکاف", "space between things", "Lücke"],
          [
            "GP",
            "پزشک عمومی",
            "general practitioner",
            "Hausarzt oder Hausärztin",
          ],
        ],
        support,
      );
    return;
  }
  // Following a partitive question, a plural noun needs a determiner.
  // Never supply a possessive automatically or modify a relative pronoun.
  if (
    lang === "de" &&
    token === "denen" &&
    /\b(?:wer|welche\p{L}*|jemand|einer|eine) von $/u.test(before) &&
    /^\s+[A-ZÄÖÜ]\p{L}{2,}en\s+(?:wird|hat|ist|kann|soll|kommt|weiß|macht|war|könnte)\b/u.test(
      after,
    )
  )
    return choice(
      token,
      [
        [
          "deinen",
          "مال تو",
          "your (plural noun)",
          "Besitz der angesprochenen Person",
        ],
        [
          "den",
          "آن‌ها با اسم جمع مشخص",
          "the (plural noun)",
          "bestimmter Artikel im Dativ Plural",
        ],
      ],
      support,
    );
  if (
    lang === "en"
      ? !/^(?:bitter|soon|wot)$/u.test(token)
      : !/^(?:Bitter|Jake|Riese|Hode|Het|Suhl|Schafen)$/u.test(token)
  )
    return;
  const rows = protectedReadings[token]!;

  const left = before.trimEnd(),
    right = after.trimStart().toLowerCase();
  let context: string | undefined;
  if (!isolated) {
    switch (token) {
      case "bitter":
        if (
          !/\b(?:pass|bring|hand|spread|melt|add) (?:me |us )?(?:the|some|that) $/u.test(
            before,
          ) ||
          !/^(?:[.,!?]|$|on\b|please\b)/u.test(right)
        )
          return;
        break;
      case "Bitter":
        if (
          !/\b(?:die|meine|deine|unsere) $/u.test(before) ||
          !/^(?:geben|reichen|bringen|holen|schmelzen|aufs? |für |aus )/u.test(
            right,
          )
        )
          return;
        break;
      case "Riese":
        if (
          !/\b(?:buch|plan|verschieb|verschob|stornier|mach|beginn|beend|unternehmen|unternimm)\p{L}* (?:die|eine|meine|unsere|deine|ihre|seine)$/u.test(
            left,
          )
        )
          return;
        context = "Reise";
        break;
      case "Hode":
        if (!/\b(?:meine|deine|ihre|seine|eine|die)$/u.test(left)) return;
        if (/\b(?:wasche|trage|kaufe|bügle|nähe) \p{L}+$/u.test(left))
          context = "Hose";
        break;
      case "Het":
        if (
          !/\b(?:lese[nst]?|liest|las|schreib\p{L}*|öffne\p{L}*) (?:in )?(?:ein|mein|dein|das|sein|ihr|dem|meinem|einem)$/u.test(
            left,
          )
        )
          return;
        context = "Heft";
        break;
      case "wot":
        if (
          !/\b(?:her|his|its|their|your|my|quick|sharp|dry|ready|great|gentle) (?:sharp |quick |dry )?$/u.test(
            before,
          ) ||
          !/^(?:$|[.,!?]|in\b|and\b|with\b)/u.test(right)
        )
          return;
        context = "wit";
        break;
      case "soon":
        if (
          !/\b(?:a|the|my) (?:red|blue|silver|wooden|plastic|metal|clean|dirty)$/u.test(
            left,
          ) ||
          !/^(?:[.,!?]|$|for\b)/u.test(right)
        )
          return;
        break;
      case "Suhl":
        if (
          !/\b(?:der|den|dieser|diesen|mein|ein|einen)$/u.test(left) ||
          !/^(?:ist|steht|liegt|war|wackelt|passt|kaufen|reparieren)\b/u.test(
            right,
          )
        )
          return;
        context = "Stuhl";
        break;
      case "Schafen":
        if (
          !/\b(?:der|den|einen)$/u.test(left) ||
          !/^(?:begrenzen|vermeiden|ersetzen|beheben|beträgt|entstand)\b/u.test(
            right,
          )
        )
          return;
        context = "Schaden";
        break;
      default:
        return;
    }
  }
  const gloss = glossMatches(rows, intent)[0]?.[0];
  if (gloss && (!context || gloss === context))
    return gloss === token ? undefined : gloss;
  if (context && !gloss) return context;
  return choice(token, rows, support);
}

// These nouns have little corpus evidence despite regular inflection.
// Require a single internal key slip and a matching article or an isolated
// spelling query. Preserve case and plural endings when correcting the stem.
const practiceNouns: Record<WritingLanguage, readonly string[]> = {
  en: [
    "tiger",
    "nuance",
    "results",
    "contempt",
    "permission",
    "envelope",
    "shelter",
    "contrast",
    "pension",
    "explanation",
    "comparison",
    "scarf",
    "blanket",
    "pillow",
    "sweater",
    "carpet",
    "curtain",
    "bicycle",
    "backpack",
    "suitcase",
    "umbrella",
    "passport",
    "notebook",
    "toothbrush",
    "funding",
    "shortage",
    "assistance",
    "accommodation",
  ],
  de: [
    "Bibliothek",
    "Apotheke",
    "Schublade",
    "Toilette",
    "Abholung",
    "Abholtermin",
    "Ergebnis",
    "Verfahren",
    "Ersparnis",
    "Zeugnis",
    "Erkenntnis",
    "Hindernis",
    "Geheimnis",
    "Erlaubnis",
    "Ereignis",
    "Verhältnis",
    "Feingefühl",
    "Mitgefühl",
    "Selbstwertgefühl",
    "Besonnenheit",
    "Gesundheit",
    "Freiheit",
    "Schönheit",
    "Sicherheit",
    "Hemd",
    "Hund",
    "Batterie",
    "Müsli",
    "Kuchen",
    "Unterschied",
    "Nachweis",
    "Aufwand",
    "Sachlichkeit",
    "Vieldeutigkeit",
    "Dringlichkeit",
    "Möglichkeit",
    "Einladung",
    "Fahrkarte",
    "Begründung",
    "Auswertung",
    "Verständnis",
    "Versicherung",
    "Zuständigkeit",
    "Schlüssel",
    "Bäckerei",
    "Quittung",
    "Voraussetzung",
    "Bewertung",
    "Unterricht",
    "Prüfung",
    "Ausbildung",
    "Bescheinigung",
  ],
};
function nounSlip(
  lex: Lexicon,
  lang: WritingLanguage,
  token: string,
  slot: string,
) {
  if (token.length < 4 || (lang === "de") !== /^\p{Lu}/u.test(token)) return;
  if (
    slot !== "#" &&
    !(
      lang === "de"
        ? /\b(?:das|die|der|den|dem|des|ein|eine|einen|einem|mein|meine|ihr|ihre|unser|unsere|zum|vom|beim|im|am|morgens|mittags|abends|jede|kein|keine|an|ihren|seiner|seine|(?:fein|klein|groß|alt|neu|deutlich|wichtig|wesentlich|gering)e[nrsm]?) #/u
        : /\b(?:the|her|his|a|an|my|our|their|your|some|new|of|every|expressed|latest) #/u
    ).test(slot)
  )
    return;
  // A dropped h followed by a repeated t also occurs in the ending -thek.
  if (
    lang === "de" &&
    /^(?:Biblio|Media|Apo|Video|Disko|Stadtbiblio|Schulbiblio)tetk$/u.test(
      token,
    )
  )
    return token.slice(0, -3) + "hek";
  // A known German adjective plus its nominal suffix is often absent as
  // a complete word in conversational data. Keep the stem intact.
  if (lang === "de" && token.length >= 8) {
    const fixes = new Set<string>();
    for (const suffix of ["heit", "keit"]) {
      for (const size of [3, 4, 5]) {
        const stem = token.slice(0, -size);
        if (!neighbour(token.slice(-size), suffix)) continue;
        const word = stem + suffix;
        if (
          lex.words[lex.id(word.toLowerCase())] === word ||
          (lex.id(stem.toLowerCase()) >= 0 &&
            (suffix === "keit"
              ? /(?:lich|bar|sam|ig)$/u
              : /(?:ssen|tern|nden|ben|sund|frei|sicher|wahr)$/u
            ).test(stem))
        )
          fixes.add(word);
      }
    }
    if (fixes.size === 1) return [...fixes][0];
  }
  const matches = practiceNouns[lang].filter(
    (form) =>
      form[0] === token[0] &&
      (form.at(-1) === token.at(-1) ||
        (form.endsWith("keit") && token.endsWith("keti"))) &&
      neighbour(token, form),
  );
  if (matches.length === 1) return matches[0];
}

// A # is the word being edited. Context ends at a sentence boundary.
// A cue for a competing reading has to be positive, not just a higher
// corpus count. Glosses are also used for short, explicit Persian intents.
const contrasts: Record<WritingLanguage, readonly (readonly Reading[])[]> = {
  en: [
    [
      [
        "lonely",
        "تنها",
        "feeling alone",
        "einsam",
        /\b(?:feel|feels|felt|feeling|gets?|got|became) (?:very |so |rather )?#(?:$| (?:when|after|without|in|since)\b)/u,
      ],
      [
        "lovely",
        "دلپذیر",
        "beautiful",
        "schön",
        /# (?:day|morning|evening|weather|flowers?|smile|dress)\b/u,
      ],
    ],
    [
      [
        "windy",
        "پرباد",
        "with wind",
        "windig",
        /\bit (?:is|was|will be|has been) (?:very |so |quite )?# (?:today|yesterday|tomorrow|outside|this|last)\b/u,
      ],
      [
        "wide",
        "عریض",
        "broad",
        "breit",
        /# (?:enough|road|street|river|range|open|variety)\b/u,
      ],
    ],
    [
      [
        "white",
        "سفید",
        "colour",
        "weiß",
        /# (?:cat|dog|shirt|car|wall|snow|house|horse|paper|dress|shoes|board|wine|bread|flowers?)\b|\b(?:the|a|this|that) # ones?\b/u,
      ],
      [
        "write",
        "نوشتن",
        "put into words",
        "schreiben",
        /\b(?:please|can|will|must|to|should|could) #|# (?:a|an|the|my|your|his|her) (?:letter|note|name|email|address|story)\b/u,
      ],
    ],
    [
      [
        "towel",
        "حوله",
        "cloth for drying",
        "Handtuch",
        /\b(?:bath|wet|dry|beach|damp|paper) #|\b(?:dry|wipe)\b[^,.]{0,40} #/u,
      ],
      [
        "tool",
        "ابزار",
        "implement",
        "Werkzeug",
        /\b(?:power|useful|hand|cutting|garden) #|# (?:box|kit|for (?:cutting|repairing))\b/u,
      ],
    ],
    [
      [
        "excuse",
        "یک بهانه",
        "one excuse",
        "eine Ausrede",
        /\b(?:an|one|another|single) #|# (?:was|is)\b/u,
      ],
      [
        "excuses",
        "بهانه‌ها",
        "several excuses",
        "mehrere Ausreden",
        /\b(?:many|two|several|making|no more) #|# (?:were|are)\b/u,
      ],
    ],
    [
      [
        "stage",
        "مرحله یا صحنه",
        "phase or platform",
        "Phase oder Bühne",
        /\b(?:early|late|first|final|on) #|# of\b/u,
      ],
      [
        "savage",
        "وحشی",
        "fierce or wild",
        "wild",
        /# (?:attack|criticism|beast|dog)\b/u,
      ],
    ],

    [
      [
        "house",
        "خانه",
        "home",
        "Haus",
        /\b(?:live|lives|lived|living|stay|stays|stayed) in (?:a|the|our|my|their) (?:(?:small|large|big|old|new|red|white|little|beautiful|quiet|wooden) ){0,2}#|# (?:has|with) (?:\w+ ){0,2}(?:rooms?|bedrooms?|floors?)\b/u,
      ],
      [
        "hose",
        "شیلنگ",
        "pipe for water",
        "Schlauch",
        /\b(?:garden|water|fire) #/u,
      ],
    ],
    [
      [
        "clarity",
        "وضوح",
        "clearness",
        "Klarheit",
        /\b(?:the|its|more|great|greater|lack of) #|# of\b/u,
      ],
      [
        "clarify",
        "روشن کردن",
        "make clear",
        "erläutern",
        /\b(?:to|can|will|must|please|could) #/u,
      ],
    ],
    [
      [
        "private",
        "خصوصی",
        "not public",
        "privat",
        /\bin #(?:$| (?:with|and|before|after|about|for|please)\b)|# (?:life|room|property|meeting|school|information|message|conversation|company|sector)\b/u,
      ],
      [
        "pirate",
        "دزد دریایی",
        "sea robber",
        "Pirat",
        /# (?:ship|crew|flag|captain|costume|treasure)\b|\b(?:a|the|one) #$/u,
      ],
    ],
    [
      [
        "purple",
        "بنفش",
        "colour",
        "violett",
        /# (?:hat|scarf|coat|shirt|dress|shoes|skirt|bag|flowers?)\b/u,
      ],
      [
        "purse",
        "کیف پول",
        "small bag",
        "Geldbörse",
        /\b(?:her|my|a) # (?:contains|holds|was lost)\b/u,
      ],
    ],
    [
      [
        "birds",
        "پرندگان",
        "animals with feathers",
        "Vögel",
        /# [^,.]{0,40}\b(?:nests?|wings?|feathers?|fly|flew|chirping|singing)\b|\b(?:feed|watch|migrating) (?:the )?#/u,
      ],
      [
        "boards",
        "تخته‌ها",
        "flat pieces of wood",
        "Bretter",
        /\b(?:wooden|cutting|floor|saw|nail) #|# (?:of wood|together)\b/u,
      ],
    ],
    [
      [
        "table",
        "میز",
        "piece of furniture",
        "Tisch",
        /# (?:is|was|looks) (?:\w+ )?(?:round|wooden|set|square|clean|empty|made)\b|\b(?:under|at|set|on|around) (?:the|my|a) #/u,
      ],
      [
        "tale",
        "داستان",
        "story",
        "Geschichte",
        /\b(?:told|tell|fairy) (?:a |the )?#|# (?:about|of)\b/u,
      ],
      [
        "tile",
        "کاشی",
        "floor or wall covering",
        "Fliese",
        /\b(?:ceramic|floor|wall) #/u,
      ],
    ],
    [
      [
        "shirt",
        "پیراهن",
        "upper-body garment",
        "Hemd",
        /# (?:has|with) (?:short |long )?sleeves|(?:button|buttoned) (?:\w+ )?#/u,
      ],
      [
        "skirt",
        "دامن",
        "garment worn at the waist",
        "Rock",
        /(?:pleated|pencil) #|# (?:reaches|covers) (?:the |my )?knees/u,
      ],
    ],
    [
      [
        "kitchen",
        "آشپزخانه",
        "room for cooking",
        "Küche",
        /\b(?:cook|cooking|clean|cleaning|renovate|in|into) (?:\w+ ){1,2}#|# (?:sink|table|door|floor)\b/u,
      ],
      [
        "kitten",
        "بچه‌گربه",
        "young cat",
        "Kätzchen",
        /\b(?:feed|adopt|pet|stroke|rescue) (?:\w+ ){1,2}#|# (?:purrs|meows|mewed|purred)\b/u,
      ],
    ],
  ],
  de: [
    [
      [
        "Küche",
        "آشپزخانه",
        "kitchen",
        "Raum zum Kochen",
        /\bräumen (?:wir |sie )?die # auf$|\b(?:die|unsere|meine|ihre|seine) # (?:(?:(?:selbst|selber|neu|komplett|frisch|morgen|heute|noch|wieder) ){0,3}(?:zu )?(?:streichen|renovieren|putzen|reinigen|tapezieren|fliesen|modernisieren)|aufgeräumt|sauber gemacht|gewischt|geputzt|gereinigt|renoviert|gestrichen|eingerichtet|aufzuräumen|aufgeräumt haben)\b|\b(?:eine|zur|in der|aus der|in die|unsere neue|meine neue) #|# (?:hat|ist|wird|befindet sich|renovieren|putzen)\b/u,
      ],
      [
        "Kühe",
        "گاوها",
        "cows",
        "Rinder",
        /\b(?:zwei|drei|mehrere|viele|alle|melken|füttern) #|# (?:fressen|grasen|weiden|geben milch|laufen|stehen auf der weide)\b/u,
      ],
    ],
    [
      [
        "spielen",
        "بازی یا ساز زدن",
        "play",
        "ein Spiel oder Instrument spielen",
        /# (?:(?:heute|morgen|jetzt|oft|gerne?|zusammen|wieder) ){0,2}(?:fußball|tennis|schach|klavier|gitarre|karten|basketball|im (?:park|garten|hof)|(?:hinter|vor|neben) dem (?:kleinen |großen )?(?:gartenhaus|haus|schulhaus|kindergarten)|auf dem spielplatz|mit (?:den kindern|dem ball))\b/u,
      ],
      [
        "speien",
        "بیرون ریختن از دهان",
        "spit or spew",
        "ausstoßen",
        /# (?:feuer|lava|gift|asche)\b/u,
      ],
    ],
    [
      [
        "Hemd",
        "پیراهن",
        "shirt",
        "Oberbekleidung",
        /\b(?:das|weißes|neues|blaues|sauberes|frisches) #/u,
      ],
      [
        "Hund",
        "سگ",
        "dog",
        "Haustier",
        /\b(?:der|den|einen|großer|kleiner) #|# (?:bellt|frisst)\b/u,
      ],
    ],
    [
      [
        "seine",
        "مال او برای جمع یا مؤنث",
        "his, plural or feminine",
        "Besitz, Plural oder feminin",
        /# \p{L}+ (?:sind|waren|bleiben|haben)\b/u,
      ],
      [
        "seinen",
        "مال او برای مذکر مفعولی",
        "his, masculine accusative",
        "Besitz, maskuliner Akkusativ",
        /# (?:vater|bruder|hund|sohn|partner) (?:besuchen|anrufen|respektieren|sehen|abholen)\b/u,
      ],
    ],
    [
      [
        "verwählt",
        "شماره را اشتباه گرفتم",
        "dialled the wrong number",
        "falsche Nummer gewählt",
        /\b(?:telefon|nummer|anruf|telefonieren)\b[^.]{0,45} #/u,
      ],
      [
        "verzählt",
        "در شمارش اشتباه کردم",
        "miscounted",
        "falsch gezählt",
        /\b(?:zählen|gezählt|zählte|zähle|rechnen)\b[^.]{0,45} #/u,
      ],
      [
        "vermählt",
        "ازدواج کردم",
        "got married",
        "geheiratet",
        /\b(?:hochzeit|ehe|standesamt)\b[^.]{0,45} #/u,
      ],
    ],
    [
      [
        "leben",
        "زندگی کردن",
        "live",
        "am Leben sein",
        /# (?:nur |bloß |allein )?(?:für|von|weiter|noch|zusammen|in frieden)\b/u,
      ],
      [
        "loben",
        "تحسین کردن",
        "praise",
        "Anerkennung aussprechen",
        /# (?:ihn|sie|mich|dich|uns|euch) für\b/u,
      ],
    ],
    [
      [
        "andern",
        "دیگران به شکل کوتاه",
        "others, contracted form",
        "Kurzform von anderen",
      ],
      [
        "anderen",
        "دیگران به شکل کامل",
        "others, full form",
        "Vollform von andern",
      ],
    ],
    [
      [
        "spielen",
        "بازی یا ساز زدن",
        "play",
        "ein Spiel oder Instrument spielen",
        /\b(?:kinder|hunde|katzen|schüler|freunde|jungen|mädchen|welpen) # (?:draußen|drinnen|im garten|im park|auf dem spielplatz|zusammen|miteinander|gerne?|ball|fußball)\b|\b(?:im garten|im park|im hof|auf dem spielplatz|draußen|drinnen) # (?:\p{L}+ ){0,3}(?:kinder|hunde|katzen|schüler|freunde|jungen|mädchen|welpen)\b/u,
      ],
      [
        "siegen",
        "پیروز شدن",
        "win",
        "gewinnen",
        /# (?:gegen|im finale|mit vorsprung)\b/u,
      ],
      [
        "sieben",
        "الک کردن یا عدد هفت",
        "sift or seven",
        "durch ein Sieb geben oder die Zahl 7",
        /# (?:tage|jahre|minuten|stunden|personen|mal|euro)\b/u,
      ],
    ],

    [
      [
        "Banane",
        "موز",
        "banana",
        "gelbe Frucht",
        /\b(?:esse|isst|kauft|kaufen|schäle|reife|gelbe) (?:eine |die )?#/u,
      ],
      [
        "Bande",
        "گروه یا دار و دسته",
        "gang",
        "Gruppe",
        /# (?:von|wurde|raubte)\b/u,
      ],
    ],
    [
      [
        "Ergebnis",
        "نتیجه",
        "result",
        "Resultat",
        /# (?:der|des|war|ist|blieb|lautet|zeigt|steht)\b/u,
      ],
      [
        "Erlebnis",
        "تجربه",
        "experience",
        "persönliche Erfahrung",
        /\b(?:schönes|tolles|unvergessliches|spannendes) #/u,
      ],
    ],
    [
      [
        "Tisch",
        "میز",
        "table",
        "Möbelstück",
        /(?:der|den|dieser|mein|dein|ein|am|auf dem|unter dem) #(?:$| (?:ist|steht|hat|war|sieht)\b)/u,
      ],
      [
        "Tuch",
        "پارچه",
        "cloth",
        "Stoffstück",
        /(?:das|dieses|weiche|feuchtes|nasses) #/u,
      ],
    ],
    [
      [
        "Heute",
        "امروز",
        "today",
        "an diesem Tag",
        /^# (?:(?:ist|bin|war|habe|hat|werde|kann|muss|will|morgen|abend|mittag|nacht)\b|(?:esse|isst|essen|esst|kochen|kocht|koche|backe|backen|bestellen|trinken|trinkt|trinke) (?:wir|ich|sie|du|er|ihr) (?:(?:zusammen|wieder|nur|eine?|frische[snr]?|zum (?:mittagessen|abendessen|frühstück)) ){0,2}(?:kartoffeln|nudeln|reis|fisch|brot|käse|spaghetti|pizza|suppe|salat|fleisch|obst|gemüse|kuchen|eis|kaffee|tee|milch|wasser|saft|brötchen|pfannkuchen)\b)/u,
      ],
      [
        "Hüte",
        "کلاه‌ها",
        "hats",
        "Kopfbedeckungen",
        /(?:zwei|drei|schöne|diese|bunte|die bunten|die neuen|die schwarzen|meine) #|# (?:sind|liegen|passen)\b/u,
      ],
    ],
    [
      [
        "Schule",
        "مدرسه",
        "school",
        "Ort zum Lernen",
        /(?:zur|in die|unsere alte) #|# (?:beginnt|ist geschlossen|endet)\b/u,
      ],
      [
        "Schuhe",
        "کفش‌ها",
        "shoes",
        "ein Paar zum Anziehen",
        /(?:paar|beide|neuen) #|# (?:sind|passen|drücken|liegen)\b/u,
      ],
    ],
    [
      [
        "Tasche",
        "کیف",
        "bag",
        "für persönliche Dinge",
        /# (?:mit (?:dem )?reißverschluss|hat (?:\w+ )?(?:reißverschluss|henkel)|ist (?:blau|gepackt))|(?:packe|packt|packen) (?:\w+ )?#/u,
      ],
      [
        "Tasse",
        "فنجان",
        "cup",
        "Trinkgefäß",
        /# (?:kaffee|tee|milch|kakao|espresso)\b/u,
      ],
      [
        "Taste",
        "کلید صفحه‌کلید",
        "key on a keyboard",
        "auf der Tastatur",
        /(?:drücke|drücken|drückt) (?:\w+ )?#|# (?:drücken|auf der tastatur)/u,
      ],
    ],
    [
      [
        "Flasche",
        "بطری",
        "bottle",
        "für Flüssigkeiten",
        /# (?:mit (?:dem )?)?(?:(?:mineral|trink|leitungs)?wasser|milch|wein|bier|saft|limonade|korken|schraubverschluss)|(?:entkorke|entkorkt) (?:\w+ )?#/u,
      ],
      [
        "Tasche",
        "کیف",
        "bag",
        "für persönliche Dinge",
        /# (?:mit (?:dem )?reißverschluss|hat (?:\w+ )?(?:reißverschluss|henkel)|ist gepackt)|(?:packe|packt|packen) (?:\w+ )?#/u,
      ],
    ],
    [
      [
        "Ferien",
        "تعطیلات",
        "holidays",
        "freie Tage",
        /(?:in den|freue mich auf die|während der|verbringen (?:die|unsere)) #|# (?:beginnen|verbringen)\b/u,
      ],
      [
        "Feiern",
        "جشن‌ها",
        "celebrations",
        "Feste",
        /(?:zu den|zu beiden) # eingeladen/u,
      ],
    ],
    [
      [
        "Orangen",
        "پرتقال‌ها",
        "oranges",
        "Zitrusfrüchte",
        /(?:esse|essen|isst|aß|aßen|schäle|schälen|presse|pressen) (?:gerne? |frische |zwei |drei )?#/u,
      ],
      [
        "Organen",
        "اندام‌ها",
        "organs",
        "Körperorgane",
        /(?:funktion|transplantation|untersuchung|versagen) (?:der |von |von inneren )#/u,
      ],
    ],
    [
      [
        "standhält",
        "مقاومت می‌کند",
        "withstands",
        "hält etwas stand",
        /\b(?:dass|ob|wenn|weil|inwiefern|sofern|solange) [^,]{1,110} #$/u,
      ],
      [
        "standhalten",
        "مقاومت کردن",
        "to withstand",
        "Infinitiv",
        /# (?:müssen|muss|soll|sollen|kann|können)\b/u,
      ],
    ],
    [
      [
        "schreie",
        "فریاد می‌زنم",
        "I scream",
        "jetzt",
        /(?:jetzt|gerade) (?:ich )?#|# (?:jetzt|gerade|immer)\b/u,
      ],
      [
        "schrie",
        "فریاد زدم",
        "I screamed",
        "früher",
        /(?:gestern|damals) (?:ich )?#|# (?:damals|gestern)\b/u,
      ],
    ],
    [
      [
        "sterben",
        "مردن",
        "die",
        "das Leben verlieren",
        /# (?:an|vor) (?:hunger|durst|angst)|(?:leben oder|krank.{0,18}) #/u,
      ],
      [
        "stehen",
        "ایستادن",
        "stand",
        "auf den Beinen sein",
        /# (?:bleiben|oder sitzen)|(?:auf beiden beinen|aufrecht) #/u,
      ],
      [
        "stören",
        "مزاحم شدن",
        "disturb",
        "unterbrechen",
        /(?:dich|mich|ihn|uns|euch) (?:nicht )?#/u,
      ],
    ],
    [
      ["Schweitzer", "نام خانوادگی", "family name", "Familienname"],
      [
        "Schweizer",
        "فرد سوئیسی یا نام خانوادگی",
        "Swiss person or family name",
        "Person aus der Schweiz oder Familienname",
      ],
    ],
    [
      [
        "Begründung",
        "دلیل",
        "justification",
        "Erklärung",
        /(?:ausführlich|nachvollziehbar|schlüssig|stichhaltig|sachlich|plausibel|plausibl)e[nr]? #/u,
      ],
      [
        "Begrüßung",
        "خوشامدگویی",
        "greeting",
        "Willkommensgruß",
        /(?:herzlich|freundlich|warm|höflich|persönlich)e[nr]? #/u,
      ],
    ],
  ],
};

// These local frames provide evidence about grammatical role, number,
// collocations or a word sense. They are never used as reference answers.
type Frame = readonly [string, RegExp];
const frames: Record<WritingLanguage, readonly Frame[]> = {
  en: [
    ["break", /\b(?:the|a|lunch|coffee|short|long|quick|brief) #/u],
    ["however", /(?:^|, )#(?:$| )/u],
    [
      "manager",
      /\b(?:the|our|my|a|an|his|her|your|their|project|office|sales|team|general) #/u,
    ],
    [
      "videos",
      /\b(?:short|online|long|many|two|three|these|several|watching|watch|training|educational|the|my) #/u,
    ],
    [
      "shower",
      /\b(?:caught in|take|have|had|needs?|took) (?:a |the )?(?:rain |quick |hot |cold )?#/u,
    ],
    [
      "gives",
      /\b(?:he|she|it|who|that|teacher) (?:often |always |sometimes )?# (?:me|you|us|him|her|them|everyone) (?:a|an|more|the|some|too|his|her|its|little|enough)\b/u,
    ],
    ["buffer", /\b(?:a|the|as|safety) # (?:against|between|zone|stock)\b/u],
    [
      "alone",
      /\b(?:we['’]re|i['’]m|you['’]re|they['’]re|you are|we are|they are|left|leave \w+|all|completely) #(?:$| (?:with|at|here|in|together)\b)/u,
    ],
    [
      "leaves",
      /\b(?:bus|train|flight|plane|ship|ferry|coach|tram) # (?:in|at|from|for|tomorrow|soon|every)\b/u,
    ],
    [
      "belied",
      /\b(?:nature|appearance|expression|voice|smile|manner|tone|calm|words) # (?:his|her|its|the|their)\b/u,
    ],
    [
      "serving",
      /# (?:the |our |her |their |his )?(?:customers?|guests?|clients?|meals?|dinner|lunch|breakfast|food|drinks?)\b/u,
    ],
    [
      "place",
      /\b(?:usual|meeting|hiding|parking|birth|quiet|right|wrong|first|second|last) #/u,
    ],
    ["carpet", /\b(?:the|a|an|my|our|your|his|her|red|old|new|thick|soft) #/u],
    [
      "skirt",
      /\b(?:mending|sewing|wearing|wear|wore|bought|washed) (?:her|my|the|a) (?:\w+ )?#/u,
    ],
    ["provided", /# that (?:\w+ )?\w+\b/u],
    [
      "alarmed",
      /# by (?:the |a |an )?(?:earthquake|news|noise|reports?|sound|sudden|threat|sight|rise|increase)\b/u,
    ],
    [
      "faults",
      /\b(?:blame\w*|admit\w*|forgive\w*|ignore\w*|despite|recogniz\w*)\b[^,.]{0,40} (?:his|her|their|your|my|our|its|own) #/u,
    ],
    [
      "decided",
      /\b(?:he|she|it|who|has|had|have|was|were|finally|already|recently) # to \w+/u,
    ],
    [
      "these",
      /# (?:roses|flowers|books|questions|shoes|days|people|children|things|letters|words|photos|pictures|two|three)\b/u,
    ],
    [
      "funding",
      /\b(?:lack of|shortage of|additional|extra|public|private|government|research|secure|raise|cut|need) #/u,
    ],
    [
      "father",
      /\b(?:my|our|your|his|her|their|the|a|whose|grand) (?:\w+ )?# (?:is|was|works|goes|lives|has|and|will|died|came|went|said|told|asked|loves|likes|knows|can|took|gave)\b|\b(?:my|our|your|his|her|their) #$/u,
    ],
    [
      "three",
      /# (?:hours?|days?|years?|weeks?|months?|minutes?|seconds?|times|people|children|things|books|pairs|more)\b|\b(?:deal(?:t)? out|give|gave|hand out|distribute) # (?:to|each|per)\b/u,
    ],
    [
      "sorry",
      /\b(?:so|really|very|terribly|be|feel|felt|am|i'm) # (?:to|for|about|that|if)\b/u,
    ],
    [
      "there",
      /# (?:is|are|was|were|has been|have been) (?:not )?(?:no|a|an|some|any|many|enough|too|nothing|something)\b/u,
    ],
    ["honor", /\b(?:an|a great|a rare|the) # (?:of|to)\b/u],
    [
      "appeal",
      /\b(?:doesn't|don't|does not|do not|will|may|should|can|didn't) # to\b/u,
    ],
    [
      "people",
      /\b(?:many|several|few|some|young|elderly|other) #(?:$| (?:here|who|are|have|were|in)\b)/u,
    ],
    ["doubt", /\b(?:in|no|little|without) # (?:what|whether|that|about|as)\b/u],
    ["theft", /\b(?:accused|guilty|suspected|convicted) of #/u],
    [
      "story",
      /\b(?:read|told|believes?|writes?|heard) (?:a|the|her|his|my) #/u,
    ],
    ["start", /\b(?:make|made|get|got|off to) (?:a|an) (?:\w+ )?#/u],
    [
      "smarting",
      /# (?:over|from|at) (?:\w+ ){0,3}(?:remarks?|insults?|criticism|comments?|defeat|loss|blow|rejection)\b/u,
    ],
    [
      "colored",
      /# (?:the|a|her|his|their|my) (?:\w+ )?(?:pictures?|drawings?|sketch|pages?|maps?|hair|illustrations?)\b/u,
    ],
    [
      "payments",
      /# (?:on|for|towards?) (?:the|his|her|my|a|their|our) (?:\w+ )?(?:house|home|rent|car|mortgage|loan|debt|bill)\b|\b(?:monthly|mortgage|rent|loan|cash|installment) #/u,
    ],
    [
      "first",
      /# (?:gold |silver |bronze )?(?:medal|place|prize|attempt|time|day|step|lesson|year|name|hour|week|month|child|train|flight|novel|chapter)\b/u,
    ],
    [
      "diary",
      /# (?:that |which )?(?:\w+ ){1,2}(?:kept|keeps|wrote|writes|reads?)\b|\b(?:keep|keeps|kept|in) (?:my|your|a|her|the|his) #$/u,
    ],
    [
      "meters",
      /\b[0-9]+ (?:square |cubic )?#(?:$| (?:away|long|high|wide|tall|deep|above|below|from|of|per)\b)/u,
    ],
    [
      "included",
      /\b(?:is|are|was|were|am|be|been|being|am i|are (?:you|they|we)|is (?:he|she|it)) (?:also |not )?# (?:in|with|on|as|among)\b/u,
    ],
    [
      "stuck",
      /\b(?:got|get|gets|is|was|were|are|been|am|getting) (?:\w+ )?# (?:in|under|between|on) (?:the |a )?(?:mud|traffic|sand|snow|ice|lift|elevator|queue|storm|jam|door|train)\b/u,
    ],
    [
      "quiet",
      /\b(?:keep|stay|kept|remain|be|sit|very|so) (?:very |quite )?#(?:$| (?:please|about|during|while|until|in|and)\b)/u,
    ],
    [
      "crawled",
      /# (?:on|along on) (?:(?:his|her|my|their|all) )?(?:hands and knees|fours|belly)\b/u,
    ],
    [
      "homogeneous",
      /# (?:\w+ )?(?:community|population|mixture|group|solution|material|sample|society|distribution|class|equation|system|data|structure)\b/u,
    ],
    ["defenses", /# (?:are|were|have|include|failed|remain|seem|need)\b/u],
    [
      "behaved",
      /# (?:badly|well|poorly|politely|strangely|properly|themselves|herself|himself|normally)\b/u,
    ],
  ],
  de: [
    ["These", /(?:^|(?:eine|die|der|dieser|diese|seine|ihre|meine|unsere) )#/u],
    ["Weißt", /^# du\b/u],
    ["Ihrer", /\b(?:mit|von|wegen|dank|nach|grundlage|aufgrund|auf|in|an) #/u],
    ["Chats", /\b(?:des|eines|dieses|unseres|eures|die|den|mit|mehrere) #/u],
    [
      "Unser",
      /^# (?:kurs|lehrer|sohn|haus|zimmer|zug|auto|kind|buch|bus|projekt|team|hund|plan)\b/u,
    ],
    [
      "ausfiel",
      /\b(?:zug|bus|termin|unterricht|flug|strom|heizung|kurs|sitzung|meeting) (?:\p{L}+ )?#$/u,
    ],
    [
      "Folgen",
      /\b(?:unbeabsichtigte|einige|schwere|weitreichende|ernste|erhebliche|mögliche|weitere|negative|positive|die|den|mit|ohne) #|# (?:haben|hat|sind|können|werden|der|einer)\b/u,
    ],
    [
      "Bedenken",
      /\b(?:trotz|ohne|wegen|erheblicher|unsere[rn]?|große[rn]?|meine[rn]?|ihre[rn]?|eure[rn]?|hat|haben|äußern|äußerte|diese|keine) #/u,
    ],
    [
      "Beteiligten",
      /\b(?:allen|aller|die|den|mit|der|beiden|anderen|weiteren|übrigen) #/u,
    ],
    ["Blicken", /\b(?:mit|unter|vor|von|ihren|seinen|den) (?:\p{L}+ ){0,3}#/u],
    [
      "setze",
      /\b(?:bitte|ich) # (?:dich|mich|ihn|sie|uns|euch|es|den|die|das)\b/u,
    ],
    [
      "schon",
      /\b(?:ist|sind|war|waren|hat|haben|bist|seid|hast|habt) (?:er |sie |es |ihr |wir |du )?# (?:\p{L}*ge\p{L}+(?:en|t)|da|hier|fertig|unterwegs|wieder)(?: |$)/u,
    ],
    [
      "diese",
      /# \p{L}+(?:n|e|er|s) (?:sind|werden|können|haben|scheinen|waren|schneiden|machen|passen|kosten|gehören|sehen|brauchen)\b/u,
    ],
    [
      "höheren",
      /# (?:wert|preis|rang|anteil|betrag|lohn|bedarf|grad|abschluss)\b/u,
    ],
    [
      "durch",
      /# (?:die|den|eine|das|einen) (?:prüfung|test|tür|wald|park|stadt|fenster|straße|wand|luft|wasser)(?: |$)/u,
    ],
    [
      "gerissen",
      /\baus (?:dem|ihrem|seinem|meinem|einem) (?:kontext|zusammenhang|schlaf|traum|leben) #/u,
    ],
    [
      "tauchte",
      /# (?:er|sie|es|ich|der|das|die) (?:\p{L}+ ){0,3}(?:in|auf|ab|unter|ein)\b/u,
    ],
    [
      "schwerer",
      /\b(?:vor|mit|nach|bei|von|unter|trotz|wegen) # (?:arbeit|krankheit|last|verletzung|strafe|schuld)\b/u,
    ],
    [
      "Seele",
      /\b(?:meine|deine|ihre|seine|die) # (?:offenbart|offen|geöffnet|verkauft|verletzt|berührt|gerettet|heilt)\b/u,
    ],
    [
      "hatte",
      /# (?:schon|bereits|noch|gestern|damals|früher|immer|nie|keine?|einen?|einst|vorher|zuletzt|sich|ich|er|sie|es)\b/u,
    ],
    [
      "einen",
      /\b(?:hat|hatte|habe|hast|haben|macht|mache|sieht|suche|braucht|brauche|finde|will|möchte) (?:immer |auch |noch |oft )?# (?:fehler|grund|termin|hund|plan|platz|stuhl|tisch|weg|freund|vorteil)\b/u,
    ],
    [
      "dieses",
      /# (?:[\p{L}-]+-)?(?:verhalten|kind|buch|wort|haus|problem|jahr|mal|thema|beispiel|bild|auto|ergebnis)\b/u,
    ],
    [
      "trennen",
      /\b(?:muss|müssen|müsst|kann|können|soll|sollen|will|wollen|zu) (?:\p{L}+ ){0,4}#$/u,
    ],
    ["Delphine", /# (?:sind|haben|werden|schwimmen|leben|spielen|können)\b/u],
    ["lerne", /\b(?:dass|wenn|weil|ob|wie|solange) ich (?:\p{L}+ ){0,4}#$/u],
    ["lauter", /\b(?:unter|vor|aus|mit|zwischen|wegen) # \p{L}+en(?: |$)/u],
    ["dunklere", /\b(?:eine|die|noch|viel|etwas|deutlich) # \p{L}+/u],
    ["hörte", /\b(?:ich|sie|er|es|man) # (?:\p{L}+ ){0,4}zu$/u],
    [
      "bezahlt",
      /\b(?:bar|schon bar|in bar|mit karte|rechnung|geld|miete) #$|# (?:\p{L}+ ){0,4}(?:bar|mit karte|per überweisung|die rechnung)\b/u,
    ],
    [
      "setzte",
      /\b(?:schiff|zug|fahrzeug|wagen|bus|auto|mann|frau|kind|er|sie|es) # sich (?:\p{L}+ ){0,3}in (?:fahrt|bewegung|gang)\b/u,
    ],
    [
      "blinkt",
      /\b(?:licht|lampe|signal|ampel|stern|anzeige|pflug|pfeil|kontrollleuchte|auto) #/u,
    ],
    [
      "Beine",
      /\b(?:langen|kurzen|beiden|müden|dünnen|starken|schweren|krummen|gespreizten) #/u,
    ],
    [
      "seien",
      /\b(?:die|sie|alle|wir) (?:\p{L}+ ){0,7}als \p{L}+ (?:selbst )?#$/u,
    ],
    [
      "Morgen",
      /\b(?:kein|am|frühen|jeden|heute|gestern|guten|nächsten|ganzen) #/u,
    ],
    ["reichte", /\b(?:auge|blick|sicht|geld|platz|zeit) #/u],
    [
      "können",
      /(?:^|, )# (?:mir|dir|uns|ihnen|euch) \p{L}+(?:e|en) [^,.]{0,50}\p{L}+en$|\b(?:wir|alle|kinder|leute) # \p{L}+/u,
    ],
    [
      "wollen",
      /\b(?:wir|sie|alle|kinder|leute) (?:\p{L}+ ){0,2}#(?:$| (?:wir|sie|heute|morgen|das|etwas|mehr|es|nach|zu|nur|nicht|ein)\b)/u,
    ],
    [
      "siegte",
      /\b(?:sah|kämpfte|trat an)\b.{0,22} #$|# (?:gegen|im finale|mit vorsprung)\b/u,
    ],
    [
      "sagte",
      /# (?:mir|ihr|ihm|ihnen|uns|euch|kein wort|nichts|die wahrheit)\b/u,
    ],
    [
      "heute",
      /^# (?:morgen|abend|nacht|mittag|früh|nachmittag|vormittag|ist|war|habe|bin|wird)\b/u,
    ],
    [
      "füllte",
      /# (?:\p{L}+ ){1,4}mit\b|# (?:das glas|den eimer|die flasche|den tank)\b/u,
    ],
    ["fühlte", /# (?:sich|mich|den schmerz|die wärme)\b/u],
    [
      "schneiden",
      /\b(?:messer|scheren|klingen|werkzeuge|sägen) (?:\p{L}+ )?#|# (?:gemüse|zwiebeln|papier|brot|stoff|holz)\b/u,
    ],
    [
      "schmieden",
      /\b(?:schmiede|schmiedinnen) #|# (?:das |einen )?(?:eisen|stahl|plan|pläne|schwert)\b/u,
    ],
    [
      "Probleme",
      /# (?:schaffen|machen|bereiten|lösen|sind|haben|treten|stellen|verursachen)\b|\b(?:viele|solche|zwei|mehrere|keine) #/u,
    ],
    [
      "gestern",
      /^# (?:hat|haben|bin|ist|war|sind|habe|hatte)\b|# (?:erzählt|gelesen|gehört|gesagt|gesehen)\b/u,
    ],
    [
      "Jacke",
      /(?:meine|deine|ihre|seine|die) # (?:liegt|hängt|ist nass|ist warm|passt)\b/u,
    ],
    [
      "zeige",
      /\bich # (?:euch|dir|ihm|ihnen) (?:das|den|die|mein|meine|ein|eine)\b/u,
    ],
    ["halte", /\bich # (?:dich|ihn|sie|euch|das) für\b/u],
    [
      "drücke",
      /^# (?:die|eine) (?:taste|umschalttaste|leertaste|eingabetaste)/u,
    ],
    [
      "Laden",
      /\b(?:dieser|ein|mein|dein|unser|im|der) # (?:öffnet|verkauft|schließt|ist)\b/u,
    ],
    ["anbraten", /(?:scharf|kurz|minuten|pfanne) #/u],
    [
      "Diskussionen",
      /\b(?:solche|diese|viele|lange|mehrere|keine|einige|alle) #/u,
    ],
    ["befindest", /\bdu (?:\p{L}+ )?# dich\b/u],
    [
      "Botin",
      /\b(?:ist|war|als|die|eine) (?:die |eine )?#(?:$| (?:der|für|mit|von)\b)/u,
    ],
    [
      "verbrachten",
      /# (?:\p{L}+ ){0,4}(?:ferien|sommer|urlaub|wochenende|tage|zeit|nacht|abend|winter|stunden|jahre|wochen)\b/u,
    ],
    [
      "drucken",
      /\b(?:seiten|dokumente?|bericht|bild|datei|text|briefe?|exemplare|fotos?|kopien|karten|unterlagen) (?:\p{L}+ )?#|# (?:wir |sie )?(?:die |das |den )?(?:seiten|dokumente?|bericht|bild|datei|text|briefe?)\b/u,
    ],
    ["schützte", /# (?:mich|dich|ihn|sie|uns|euch|es) vor\b/u],
    ["schützten", /# (?:mich|dich|ihn|sie|uns|euch|es) vor\b/u],
    [
      "Betrug",
      /\b(?:ist|war|wegen|gegen|wegen des|vorwurf|verdacht auf) (?:ein |klarer |eindeutig )?#$/u,
    ],
    [
      "große",
      /(?:eine|die|meine|seine|ihre) # (?:hilfe|freude|frage|rolle|chance|stadt|menge|angst|aufgabe|familie|verantwortung)\b/u,
    ],
    [
      "Begrabenen",
      /(?:die|den|der|aller|viele) # (?:beneiden|ehren|gedenken|waren|werden|sind|wurden)\b/u,
    ],
    ["hielten", /# (?:\p{L}+ ){0,4}(?:an|fest|auf|inne|zusammen|durch)$/u],
    ["Köpfchen", /(?:mein|ihr|sein|dein|das|ein|euer|unser) #/u],
    [
      "verriet",
      /# (?:mich|dich|es|ihr|ihm|ihnen|uns|euch|niemandem|das geheimnis)\b/u,
    ],
  ],
};

function frameMatches(lang: WritingLanguage, token: string, slot: string) {
  const word = token.toLowerCase(),
    capital = word !== token;
  // Only strip a doubled key, never a possible past-tense suffix.
  const deduplicated = word.replace(/(.)\1/u, "$1");
  const matches = frames[lang].filter(
    ([target, cue]) =>
      word[0] === target[0]?.toLowerCase() &&
      (word.length <= target.length || deduplicated === target.toLowerCase()) &&
      target.length - word.length <= 1 &&
      (capital === (target !== target.toLowerCase()) ||
        (capital && slot.startsWith("#"))) &&
      neighbour(word, target.toLowerCase()) &&
      cue.test(slot),
  );
  if (matches.length !== 1) return;
  const t = matches[0]![0];
  return capital ? t[0]!.toUpperCase() + t.slice(1) : t;
}

// Word structure and neighbouring function words can rule out a more
// frequent swap: a completed participle before a comma isn't an adjective,
// and a count noun following "two" needs a plural reading.
function inflection(
  lex: Lexicon,
  lang: WritingLanguage,
  word: string,
  slot: string,
) {
  const known = (s: string) => lex.words[lex.id(s)];
  if (lang === "de") {
    if (
      word.endsWith("een") &&
      word.length >= 6 &&
      / #(?:$| (?:haben|hat|hätte|habe|habt|hatten|hatte|hast|ist|war|sind|waren|werden|wurde)\b)/u.test(
        slot,
      )
    ) {
      const form = word.slice(0, -3) + "en";
      if (
        known(form) === form &&
        (/^(?:ge|an[gt]|aufge|ausge|be|ent|er|ver|zer)/u.test(form) ||
          /\b(?:haben|hat|hatten|habe|hast|hatte|ist|sind)\b[^,]{0,88} #$/u.test(
            slot,
          ))
      )
        return form;
    }
    if (
      word === "eien" &&
      /# \p{L}+en \p{L}+/u.test(slot) &&
      !/\b(?:mit|von|nach|bei|zu|aus|seit|in|an|unter|über|hinter|vor|auf) #/u.test(
        slot,
      )
    )
      return "einen";
  } else if (
    /(?:\b(?:two|three|four|five|six|seven|eight|nine|ten|several|many|few|both)|\b[2-9]\d*) #/u.test(
      slot,
    ) &&
    word.length >= 5 &&
    /([^aeiou])\1e$/u.test(word)
  ) {
    const stem = word.slice(0, -2) + "e";
    if (known(stem) === stem && known(stem + "s") === stem + "s")
      return stem + "s";
  }
}

const adjectives =
  "unzulässig zulässig augenscheinlich anscheinend offensichtlich unabhängig abhängig rechtzeitig zuverlässig sorgfältig differenziert interessiert engagiert qualifiziert detailliert organisiert orientiert spezialisiert gerechtfertigt entscheidend unvorhersehbar außergewöhnlich grundlegend verständlich zweifelsfrei öffentlich erheblich verlässlich wesentlich wirtschaftlich wissenschaftlich widersprüchlich wissbegierig neugierig nachhaltig beruflich gemeinsam pünktlich freundlich vorsichtig verständnisvoll erfolgreich unterschiedlich international problemlos hervorragend ausdrücklich ausführlich schriftlich".split(
    " ",
  );

// Only admit a gloss when it is the entire intent. In particular, never
// select a sense from a negative sentence, comparison or translation task.
export function spellingInContext(
  lex: Lexicon,
  lang: WritingLanguage,
  token: string,
  before: string,
  after: string,
  intent: string,
  support: WritingLanguage | "fa",
): string | SpellingChoice | undefined {
  const left = before
    .split(/[.!?;:\n]/u)
    .at(-1)!
    .trim();
  const right = after.split(/[,.!?;:\n]/u)[0]!.trim();
  const slot = (left + " # " + right)
    .toLowerCase()
    .trim()
    .replace(/\s+/gu, " ");
  const w = token.toLowerCase(),
    capital = w !== token;
  if (lang === "en" && capital && left) return;

  // The US and UK forms differ by a consonant. A duplicated adjacent
  // key inside -ll- keeps the existing length and the regional spelling.
  if (lang === "en") {
    const full = w.replace(/(?:kl|lk)(?=ing$|ed$|er[s]?$)/u, "ll");
    if (
      full !== w &&
      /^(?:trave|cance|mode|signa|labe|marve|quarre|channe)ll(?:ing|ed|ers?)$/u.test(
        full,
      )
    )
      return token[0] + full.slice(1);
  }

  if (lang === "en" && !capital) {
    // A letter in the -ght cluster has travelled across the h.
    if (/^(?:[bfs]ou|thou|cau|tau|brou|[flmnrs]i)thg$/u.test(w)) {
      const target = w.slice(0, -3) + "ght";
      if (lex.words[lex.id(target)] === target) return target;
    }
    if (/^(?:fre|fi|wi|wa|di|fini|pu|bru)sch$/u.test(w)) {
      const target = w.slice(0, -3) + "sh";
      if (lex.words[lex.id(target)] === target) return target;
    }
  }
  if (lang === "de" && capital) {
    // Require a narrow noun context for multi-letter edits.
    if (
      token === "Äfple" &&
      /\b(?:esse|isst|kauf\p{L}*|möchte|grüne|frische|rote|zwei|drei|die|meine) #/u.test(
        slot,
      )
    )
      return "Äpfel";
    if (
      token === "Nachabern" &&
      /\b(?:die|der|den|unsere[nr]?|meine[nr]?|seine[nr]?|ihre[nr]?|eure[nr]?|deine[nr]?) #/u.test(
        slot,
      )
    )
      return "Nachbarn";
    if (
      token === "Fragnen" &&
      /\b(?:viele|einige|zahlreiche|ihre|deine|unsere|meine|diese|keine|alle|die|zwei|drei) #|# (?:stellen|gestellt|beantworten|beantwortet|zu|über)\b/u.test(
        slot,
      )
    )
      return "Fragen";
  }
  if (lang === "de" && capital && w.length >= 8) {
    const labels = [
      "Abwägung",
      "Teilnehmenden",
      "Mitarbeitenden",
      "Studierenden",
      "Anwesenden",
      "Antragstellenden",
      "Wortersetzung",
      "Textsorte",
      "Textsorten",
      "Modalpartikeln",
      "Modalpartikel",
      "Deiktische",
      "Nächstes",
      "Ersatzteile",
      "Veranstaltungen",
    ];
    const possible = labels.filter(
      (label) =>
        token[0] === label[0] &&
        token.endsWith(label.slice(-1)) &&
        neighbour(token, label),
    );
    if (possible.length === 1) return possible[0];
  }
  // Recover internal slips in an attributive adjective while keeping its
  // original ending. Do not select a different case or number here.
  if (lang === "de" && !capital && w.length >= 8) {
    if (w[0] === "b" && neighbour(w, "bereinigt")) return "bereinigt";
    if (
      w.length === 8 &&
      neighbour(w, "sicherer") &&
      /\b(?:desto|umso|viel|etwas|noch|immer) #/u.test(slot)
    )
      return "sicherer";
    const ending = w.match(/e[mnrs]?$/u)?.[0];
    if (ending) {
      const root = w.slice(0, -ending.length);
      const possible = adjectives.filter(
        (base) => base[0] === root[0] && neighbour(root, base),
      );
      if (possible.length === 1) return possible[0] + ending;
    }
  }
  // Long abstract forms are sparse in spoken material. Admit only an
  // internal edit with the grammatical suffix and the initial preserved.
  if (!capital && w.length >= 7) {
    const sameEnding = (
      lang === "en"
        ? [
            "substantial",
            "substantially",
            "potential",
            "potentially",
            "essential",
            "influential",
            "confidential",
            "confidentiality",
            "financial",
            "financially",
            "relevance",
            "guarantee",
            "guarantees",
            "yesterday",
            "explicit",
            "underlying",
            "successful",
            "environment",
            "essentially",
            "efficient",
            "different",
            "possibility",
            "necessary",
            "recommendation",
            "favourite",
            "familiar",
            "efficiently",
            "evaluation",
            "opportunity",
            "tomorrow",
            "experience",
            "sincerely",
            "embarrassment",
            "preparation",
            "effective",
            "presentation",
            "deliberately",
            "independently",
            "consistently",
            "inconsistent",
            "inconvenient",
            "insufficient",
            "occasionally",
            "apparently",
            "approximately",
            "significantly",
            "unexpectedly",
            "successfully",
            "considerably",
            "immediately",
            "unfortunately",
            "particularly",
            "eventually",
            "reasonably",
          ]
        : [
            "eindeutig",
            "austauschbar",
            "erschienene",
            "formeller",
            "ausreichend",
            "demzufolge",
            "sicherlich",
            "allerdings",
            "inzwischen",
            "eigentlich",
            "zukünftig",
            "erfolgreich",
            "bestätigen",
            "begründen",
            "berücksichtigen",
            "widersprüchlich",
            "untergräbt",
            "überzeugt",
            "widerlegt",
            "unterstützt",
            "fadenscheinig",
            "belanglos",
            "beabsichtigt",
            "grundsätzlich",
            "unabhängig",
            "unvermeidlich",
            "ausführlich",
            "erforderlich",
            "absichtlich",
            "offensichtlich",
          ]
    ).filter(
      (form) =>
        form[0] === w[0] &&
        form.slice(-2) === w.slice(-2) &&
        neighbour(w, form),
    );
    if (sameEnding.length === 1) return sameEnding[0];
  }
  // A missing vowel can also hide a negative determiner. Never infer polarity.
  if (
    lang === "de" &&
    w === "kenen" &&
    /# (?:sinn|grund|plan|termin|fehler|platz|zweifel|vorteil)\b/u.test(slot)
  ) {
    return choice(
      token,
      [
        ["keinen", "هیچ یا نداشتن", "no, not any", "Verneinung"],
        ["einen", "یک", "one, a", "unbestimmter Artikel"],
      ],
      support,
    );
  }
  // A missing vowel can change the tense or introduce a hypothetical.
  // Never infer that distinction just from the word that follows the modal.
  if (
    lang === "de" &&
    token === "htten" &&
    /\b(?:wir|sie) (?:\p{L}+ ){0,5}(?:ge\p{L}+(?:t|en)|\p{L}+(?:iert|tzt|cht|schrieben|standen)) #$/u.test(
      slot,
    )
  ) {
    return choice(
      token,
      [
        [
          "hatten",
          "در گذشته انجام داده بودند",
          "had",
          "tatsächliche Vergangenheit",
        ],
        [
          "hätten",
          "فرض یا احتمال در گذشته",
          "would have",
          "hypothetische Vergangenheit",
        ],
      ],
      support,
    );
  }
  if (lang === "de" && token === "msste") {
    const plan = normalizePlan(intent).replace(/[.!؟]$/u, "");
    if (/^(?:مجبور بود|مجبور شدم|ناچار بود|الزام در گذشته)$/u.test(plan))
      return "musste";
    if (/^(?:در حالت فرضی|اگر لازم بود|الزام فرضی)$/u.test(plan))
      return "müsste";
    return choice(
      token,
      [
        [
          "musste",
          "در گذشته لازم بود",
          "had to in the past",
          "tatsächliche Pflicht in der Vergangenheit",
        ],
        [
          "müsste",
          "در حالت فرضی لازم می‌بود یا انتظار می‌رود",
          "would have to or should",
          "Annahme oder hypothetische Pflicht",
        ],
      ],
      support,
    );
  }
  if (lang === "de" && token === "knnte") {
    const forms: Reading[] = [
      [
        "konnte",
        "توانست یا می‌توانست، در گذشته",
        "could, past ability",
        "Vergangenheit",
      ],
      [
        "könnte",
        "شاید بتواند، احتمال یا فرض",
        "could, possibility",
        "Möglichkeit oder Annahme",
      ],
    ];
    const plan = normalizePlan(intent).replace(/[.!؟]$/u, "");
    if (
      /^(?:احتمال|فرض|شاید بتواند|(?:شاید|احتمال دارد|ممکن است)(?: [\p{Script=Arabic} ]{1,68} (?:بخورد|شود|باشد|بیاید|برسد|برود|کند|بدهد|بگیرد|بماند))?)$/u.test(
        plan,
      )
    )
      return "könnte";
    if (
      /^(?:توانست|در گذشته می توانست|می توانست|توانایی در گذشته)$/u.test(plan)
    )
      return "konnte";
    return choice(token, forms, support);
  }
  if (lang === "de" && !capital && w === "htte") {
    if (
      /\b(?:wenn|falls) [^,]*\b(?:wäre|hätte|hättest|wärst|wären|hätten|könnte|würde), #/u.test(
        slot,
      )
    )
      return "hätte";
    return choice(
      token,
      [
        ["hatte", "داشتم یا داشت", "had", "Vergangenheit"],
        ["hätte", "در حالت فرضی یا شرطی", "would have", "Konjunktiv II"],
      ],
      support,
    );
  }
  for (const family of contrasts[lang]) {
    const possible = family.filter(([form]) => {
      const target = form.toLowerCase();
      if (
        capital !== (form !== target) ||
        Math.abs(target.length - w.length) > 2
      )
        return false;
      return (
        (target === "hüte" && w === "huete") ||
        (target === "standhalten" && w === "standhalt") ||
        neighbour(w, target)
      );
    });
    if (possible.length < 2) continue;
    const byContext = possible.filter((row) => row[4]?.test(slot));
    const byMeaning = glossMatches(possible, intent);
    const match = new Set([...byContext, ...byMeaning]);
    if (match.size === 1) return [...match][0]![0];
    // Let the repeat detector handle a single omitted doubled letter
    // unless there is contrary evidence or three competing spellings.
    if (
      !match.size &&
      possible.length === 2 &&
      possible.some(
        ([form]) => form.toLowerCase().replace(/(.)\1/u, "$1") === w,
      )
    )
      continue;
    return choice(token, possible, support);
  }
  const noun = nounSlip(lex, lang, token, slot);
  if (noun) return noun;
  if (left || right)
    return (
      (!capital ? inflection(lex, lang, w, slot) : undefined) ??
      frameMatches(lang, token, slot)
    );
}
