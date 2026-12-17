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
  readonly options: readonly { word: string; meaning: string }[];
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

// A # is the word being edited. Context ends at a sentence boundary.
// A cue for a competing reading has to be positive, not just a higher
// corpus count. Glosses are also used for short, explicit Persian intents.
const contrasts: Record<WritingLanguage, readonly (readonly Reading[])[]> = {
  en: [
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
        /^# (?:ist|bin|war|habe|hat|werde|kann|muss|will|morgen|abend|mittag|nacht)\b/u,
      ],
      [
        "Hüte",
        "کلاه‌ها",
        "hats",
        "Kopfbedeckungen",
        /(?:zwei|drei|schöne|diese|bunte|meine) #|# (?:sind|liegen|passen)\b/u,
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
  // A cue for a base form must not strip an extra letter that may
  // belong to a past-tense suffix. Leave those edits to the swap model.
  const matches = frames[lang].filter(
    ([target, cue]) =>
      word[0] === target[0]?.toLowerCase() &&
      word.length <= target.length &&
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
    const plan = normalizePlan(intent)
      .replace(/[.!؟]$/u, "")
      .trim();
    const byMeaning = plan
      ? possible.filter((row) => normalizePlan(row[1]) === plan)
      : [];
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
    return {
      original: token,
      options: possible.map((row) => ({
        word: row[0],
        meaning: row[support === "fa" ? 1 : support === "en" ? 2 : 3],
      })),
    };
  }
  if (left || right)
    return (
      (!capital ? inflection(lex, lang, w, slot) : undefined) ??
      frameMatches(lang, token, slot)
    );
}
