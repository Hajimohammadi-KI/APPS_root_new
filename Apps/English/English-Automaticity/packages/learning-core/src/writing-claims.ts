// A provider can produce fluent prose that contradicts a fact in the draft.
// These are vetoes for external suggestions, never evidence of correctness.
// Preserve the roles of the same words even after an unrelated repair.
import { changedRelationship } from "./writing-role-claims";
import { lookupVerb, verbs } from "./grammar-lexicon";

type Language = "en" | "de";

// Compare the quantity with its unit and the reported type of change. By
// five and to five are different results. Allow 5 % and 5% as typography.
const units = new Map<string, string>([
  ["%", "%"],
  ["percent", "%"],
  ["per cent", "%"],
  ["prozent", "%"],
  ["€", "€"],
  ["euro", "€"],
  ["euros", "€"],
  ["$", "$"],
  ["dollar", "$"],
  ["dollars", "$"],
  ["£", "£"],
  ["pound", "£"],
  ["pounds", "£"],
  ["g", "g"],
  ["gram", "g"],
  ["grams", "g"],
  ["gramm", "g"],
  ["kg", "kg"],
  ["kilogramm", "kg"],
  ["mg", "mg"],
  ["ml", "ml"],
  ["l", "l"],
  ["litre", "l"],
  ["litres", "l"],
  ["liter", "l"],
  ["liters", "l"],
  ["m", "m"],
  ["meter", "m"],
  ["meters", "m"],
  ["metre", "m"],
  ["metres", "m"],
  ["km", "km"],
  ["kilometer", "km"],
  ["kilometers", "km"],
  ["kilometre", "km"],
  ["kilometres", "km"],
  ["cm", "cm"],
  ["mm", "mm"],
  ["mile", "mile"],
  ["miles", "mile"],
  ["meilen", "mile"],
  ["grad", "°"],
  ["degrees", "°"],
  ["degree", "°"],
  ["°", "°"],
  ["°c", "°c"],
  ["°f", "°f"],
  // Preserve the unit of time and allow the usual abbreviations.
  ["s", "second"],
  ["sec", "second"],
  ["seconds", "second"],
  ["second", "second"],
  ["sekunde", "second"],
  ["sekunden", "second"],
  ["min", "minute"],
  ["minute", "minute"],
  ["minutes", "minute"],
  ["minuten", "minute"],
  ["h", "hour"],
  ["hr", "hour"],
  ["hrs", "hour"],
  ["hour", "hour"],
  ["hours", "hour"],
  ["stunde", "hour"],
  ["stunden", "hour"],
  ["day", "day"],
  ["days", "day"],
  ["tag", "day"],
  ["tage", "day"],
  ["tagen", "day"],
  ["week", "week"],
  ["weeks", "week"],
  ["woche", "week"],
  ["wochen", "week"],
  ["mph", "mph"],
  ["km/h", "km/h"],
]);
function quantities(text: string) {
  const values: string[] = [];
  for (const match of text.matchAll(/\p{Nd}+(?:[.,:/]\p{Nd}+)*/gu)) {
    // Read a bounded region so a long list of numbers stays linear.
    const start = match.index!;
    const before = text.slice(Math.max(0, start - 24), start);
    const after = text.slice(
      start + match[0].length,
      start + match[0].length + 24,
    );
    const modifier =
      /(?:^|[^\p{L}])(by|to|auf|um|von|between|zwischen|from)\s*(?:[+\-−£€$%<>≤≥]\s*)*$/iu.exec(
        before,
      )?.[1];
    const sign = /[+\-−£€$<>≤≥]+\s*$/u.exec(before)?.[0].trim();
    const raw = /^\s*(per cent\b|km\/h\b|[€£$%]|°[cf]?|\p{L}+)/iu.exec(
      after,
    )?.[1];
    values.push(
      [
        modifier?.toLowerCase(),
        sign,
        match[0],
        units.get(raw?.toLowerCase() ?? ""),
      ].join("|"),
    );
  }
  return values.join(";");
}

// Group inflected forms of the same word. A grammatical change in number or
// case is possible, but a change from permission to obligation is not.
const markers = new Map<string, string>();
function group(words: string) {
  const forms = words.split(" ");
  for (const word of forms) markers.set(word, forms[0]!);
}
// Keep the modal sequence separate from dates and quantities. A verb
// may move past an adverb, but it must keep its tense and modality.
const modalForms = [
  "can",
  "may",
  "might",
  "must",
  "should",
  "would",
  "could",
  "will",
  "shall",
  // A participle replaced by the modal infinitive keeps the same meaning.
  "muss gemusst musst müssen müsst",
  "musste mussten musstet musstest",
  "müsse müssest müsset",
  "müsste müssten müsstest müsstet",
  "darf gedurft darfst dürfen dürft",
  "durfte durftest durften durftet",
  "dürfe dürfest dürfet",
  "dürfte dürftest dürften dürftet",
  // The learner spelling gekönnt still expresses ability in a modal cluster.
  "kann gekonnt gekönnt kannst können könnt",
  "konnte konntest konnten konntet",
  "könne könnest könnet",
  "könnte könntest könnten könntet",
  "soll gesollt sollst sollen sollt",
  "sollte solltest sollten solltet",
  "solle sollest sollet",
  // Agreement can change the ending, but past intent and reported
  // speech are separate claims even when both use the same verb stem.
  "wollen willst wollt",
  "wollte wolltest wollten wolltet",
  "wolle wollest wollet",
];
// Derive the marker set from exactly the same forms used for agreement.
const modalMarkers = new Set(modalForms.map((words) => words.split(" ")[0]!));
for (const words of [
  "not",
  "kein keine keinen keines keiner keinem",
  ...modalForms,
  "steigt steigen stieg stiegen stiege gestiegen",
  "sinkt sinken sank sanken sänke sänken gesunken",
  "rise rises rose risen rising",
  "fall falls fell fallen falling",
  "approve approves approved approving",
  "reject rejects rejected rejecting",
  "genehmigt genehmigen genehmigte genehmigten",
  "ablehnen lehnt lehnen lehnte lehnten abgelehnt",
  "erwartet erwarten erwartete erwarteten",
  "expect expects expected expecting",
  "require requires required requiring",
  // Certainty and possibility describe different claims in both languages.
  "possible possibly",
  "möglich mögliches mögliche möglicher möglichen möglicherweise",
  "sicher sicherer sicherlich zweifellos",
  "certain certainly",
  // Opposite trends, degrees of certainty and quantities written as words.
  "increase increases increased increasing",
  "decrease decreases decreased decreasing",
  "anstieg anstiegs anstiege",
  "rückgang rückgangs rückgänge",
  "wahrscheinlich wahrscheinliche wahrscheinlichen",
  "unwahrscheinlich unwahrscheinliche unwahrscheinlichen",
  "admit admits admitting admitted",
  "likely",
  "unlikely",
  "nearly",
  "exactly",
  "approximately",
  "etwa",
  "ungefähr",
  "exakt",
  "knapp",
])
  group(words);
// A different date or limit may escape a subject-verb graph completely.
// Preserve token order, including repeated dates in the same sentence.
// Even a one-word affirmation and its denial are claims in their own right.
for (const word of (
  "yes ja nein never nobody nowhere nothing neither nor no not without only unless before after until " +
  "nicht nie niemals niemand nirgends nichts weder ohne nur erst bereits vorläufig endgültig dagegen dafür " +
  "vorher nachher bevor nachdem gestern morgen heute übermorgen vorgestern " +
  "today yesterday tomorrow next previous earlier later " +
  "two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million " +
  "zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn zwanzig dreißig vierzig fünfzig sechzig siebzig achtzig neunzig hundert tausend million " +
  "above below fewer less more most least over under mehr weniger unter über maximal mindestens höchstens " +
  "monday tuesday wednesday thursday friday saturday sunday montag dienstag mittwoch donnerstag freitag samstag sonntag " +
  "january february march april may june july august september october november december januar februar märz mai juni juli oktober dezember"
).split(" "))
  if (!markers.has(word)) markers.set(word, word);

// Negative contractions amount to the same polarity as a separate not.
// Track German vor and nach in temporal readings only. They are also
// prepositions of place and form parts of separable verbs.
function anchors(text: string) {
  // A finite modal can move past a time adverb in an embedded question.
  // Compare modality in its own sequence so this does not change the date.
  const facts: string[] = [],
    modality: string[] = [];
  const normalized = text
    .toLowerCase()
    .replace(/['’]/gu, "'")
    .replace(/\bcan(?:not|'t)\b/gu, "can not")
    .replace(/\bwon't\b/gu, "will not")
    .replace(/\bshan't\b/gu, "shall not")
    .replace(/n't\b/gu, " not")
    // Separable umsteigen describes a transfer, not an increase.
    .replace(
      /\bsteigen ((?:(?:tatsächlich|auch|immer|dann|hier|dort|jetzt|morgen|heute|häufig|erst|noch) ){0,3})um(?=$|[.!?,;])/gu,
      "$1umsteigen",
    );
  for (const match of normalized.matchAll(/[\p{L}\p{M}]+/gu)) {
    const word = match[0];
    // An accidental doubled letter can be corrected without losing the underlying time expression.
    let marker = markers.get(word);
    if (!marker && word.length >= 6 && word.length < 28) {
      // Only collapse one adjacent repetition to a known time word.
      for (let i = 1; i < word.length; i++)
        if (word[i] === word[i - 1]) {
          const candidate = word.slice(0, i) + word.slice(i + 1);
          if (
            /^(?:gestern|heute|morgen|übermorgen|yesterday|today|tomorrow)$/u.test(
              candidate,
            )
          )
            marker = candidate;
        }
    }
    // Last can also be the verb of a duration. Restrict its time reading.
    if (
      word === "last" &&
      /^ (?:week|month|year|night|spring|summer|autumn|winter|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/u.test(
        normalized.slice(
          match.index! + word.length,
          match.index! + word.length + 16,
        ),
      )
    )
      marker = "last";
    // A German intention can move after the infinitive in a subordinate
    // clause. Require a German subject in that clause and never look back
    // through punctuation. English "will" remains its own modal.
    if (
      word === "will" &&
      /\b(?:(?:ich|er|sie|es)|(?:weil|dass|obwohl|wenn|ob|damit|falls|bevor|sobald|solange) (?:ich|er|sie|es) (?:[\p{L}\p{M}-]+ ){0,12}[\p{L}\p{M}]+(?:en|ern|eln)) $/u.test(
        normalized.slice(Math.max(0, match.index! - 192), match.index),
      )
    )
      marker = "wollen";
    if (marker) {
      if (modalMarkers.has(marker)) modality.push(marker);
      else facts.push(marker);
    }
    // Time units also matter with a written number, e.g. two days or hours.
    const unit = units.get(word);
    if (
      unit &&
      /^(?:hour|day|minute|week|second)$/u.test(unit) &&
      /\b(?:two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|zwölf|fünfzehn|zwanzig)\s+$/u.test(
        normalized.slice(Math.max(0, match.index! - 20), match.index!),
      )
    )
      facts.push(unit);
    if (
      (word === "vor" || word === "nach") &&
      /^ (?:(?:der|dem|den|dieser|diesem|einer|einem) )?(?:(?:letzten|nächsten|ersten|zweiten) )?(?:prüfung|sitzung|veröffentlichung|entscheidung|abstimmung|termin|treffen|kontrolle|operation|abschluss|unterricht|beginn|ende|ablauf|ablaufdatum|frist|reise|besuch|antrag|arbeit|pause|mittagessen|veranstaltung|gespräch|mitternacht|\d)/u.test(
        normalized.slice(
          match.index! + word.length,
          match.index! + word.length + 48,
        ),
      )
    )
      facts.push(word);
  }
  return facts.join("/") + "|" + modality.join("/");
}

// A swap of two named participants may preserve every dictionary word.
// Check names and article heads only. Moving a finite verb around a subject
// in a question does not move two independent participants past one another.
function swappedParticipants(a: string, b: string) {
  const participants = (s: string) => {
    // An alphanumeric level such as B2 must not become a name when a course description moves.
    const terms = s.match(/[\p{L}\p{M}\p{N}-]+/gu) ?? [];
    const roles: string[] = [];
    for (const [i, t] of terms.entries()) {
      if (/\p{N}/u.test(t)) continue;
      const prior = terms[i - 1]?.toLowerCase() ?? "";
      if (
        /^(?:the|a|an|der|den|dem|die|das|einen?|einem|eine|einer)$/u.test(
          prior,
        ) ||
        (/^\p{Lu}/u.test(t) &&
          !/^(?:the|a|an|der|den|dem|die|das|ein|eine|einer|einem|einen|i|we|you|he|she|it|they|ich|wir|er|sie|du|ihr|es)$/iu.test(
            t,
          ))
      )
        roles.push(t.toLowerCase());
    }
    return roles;
  };
  const x = participants(a),
    y = participants(b);
  if (x.length < 2 || y.length < 2) return false;
  // A repeated noun is not a unique anchor. Use a single linear scan.
  const positions = new Map<string, number>(),
    seen = new Set<string>(),
    duplicates = new Set<string>();
  for (const [i, t] of y.entries()) positions.set(t, positions.has(t) ? -1 : i);
  for (const t of x) {
    if (seen.has(t)) duplicates.add(t);
    seen.add(t);
  }
  let last = -1;
  for (const t of x) {
    const position = positions.get(t);
    if (position === undefined || position < 0 || duplicates.has(t)) continue;
    if (position < last) return true;
    last = position;
  }
  return false;
}

// A simple finite tense switch can change a schedule into a past event.
// A clear past-time adverb or a governed verb is outside this narrow check.
function tenseShift(a: string, b: string, language?: Language) {
  if (/\b(?:yesterday|ago|last|gestern|damals|früher)\b/iu.test(a))
    return false;
  const frame = /^(?:the|der|die|das) [\p{L}-]+ ([\p{L}]+)(?:\s|[,.!?]|$)/iu;
  const left = frame.exec(a)?.[1],
    right = frame.exec(b)?.[1];
  if (!left || !right || left === right) return false;
  const changed = (now: string, then: string) => {
    if (language !== "de" && now.endsWith("s") && now.length >= 4) {
      const base = now.slice(0, -1);
      if (then === base + (base.endsWith("e") ? "d" : "ed")) return true;
    }
    return (
      language !== "en" &&
      now.endsWith("en") &&
      then === now.slice(0, -2) + "ten"
    );
  };
  return changed(left, right) || changed(right, left);
}

// Scope depends on which clause contains the negation, not just how
// often a word occurs. Compare matching boundaries, allowing a missing
// punctuation mark to be restored in an otherwise unchanged clause.
function scopeShift(a: string, b: string) {
  const scope = (s: string) => {
    const x = s
      .toLowerCase()
      .replace(/n['’]t\b/gu, " not")
      // A missing to after the same negative request is a grammar repair. The presence and location of not remain unchanged.
      .replace(/\bcannot\b/gu, "can not")
      .replace(
        /\b((?:asked|told|urged|warned|reminded|advised|encouraged|instructed|persuaded|ordered) (?:us|me|him|her|you|them) not) to /gu,
        "$1 ",
      );
    const polar =
      x.match(/\b(?:not|never|no|nicht|nie|kein(?:e|en|em|es|er)?)\b/gu)
        ?.length ?? 0;
    const limited = /^(?:only|nur) /u.test(x.trim());
    const quantified =
      /(?:^|\s)(?:not (?:all|every|both|to)|nicht (?:alle|jeder|beide|zu))\b/u.test(
        x,
      );
    return [polar, limited, quantified].join("/");
  };
  if (scope(a) !== scope(b)) return true;
  const preposition = (s: string) =>
    /(?:^|\s)(für|gegen) (?:das|den|die|diese|diesen|dieses|eine|einen|ein) /iu
      .exec(s)?.[1]
      ?.toLowerCase();
  const old = preposition(a),
    next = preposition(b);
  if (old && next && old !== next) return true;
  const x = a.split(/[,;:](?!\d)/u),
    y = b.split(/[,;:](?!\d)/u);
  return (
    x.length > 1 &&
    x.length === y.length &&
    x.some((part, i) => scope(part) !== scope(y[i]!))
  );
}

// Compare a named actor or a simple noun subject only when both sides
// supply the same frame. A spelling or inflection repair, including
// German case changes, must not be mistaken for a different participant.
function actorShift(a: string, b: string) {
  const first = /^(I|we|you|he|she|they|it|ich|wir|er|sie|du|ihr|es)\s/iu;
  const before = first.exec(a)?.[1]?.toLowerCase(),
    after = first.exec(b)?.[1]?.toLowerCase();
  if (before && after && before !== after) return true;
  const noun =
    /^(?:(?:The|Der|Die|Das|A|An|Ein|Eine) ([\p{L}-]+)|(\p{Lu}[\p{L}-]{1,})) (.+)$/u;
  const x = noun.exec(a),
    y = noun.exec(b);
  if (x && y && Boolean(x[1]) === Boolean(y[1]) && x[3] === y[3]) {
    const left = (x[1] ?? x[2]!).toLowerCase(),
      right = (y[1] ?? y[2]!).toLowerCase();
    // An initial counterfactual auxiliary is neither a noun nor a named speaker.
    const conditional = /^(?:hätte|wäre)(?:n|st|t)?$/u;
    if (conditional.test(left) && conditional.test(right)) return false;
    // An adjective or a determiner with the same stem can acquire an ending.
    if (
      left !== right &&
      left.slice(0, 3) !== right.slice(0, 3) &&
      !/^(?:ein|eine|dies|diese|diesen|dieses|der|das|die|the|an|in|am|im|zum|zur|nach|vor|auf)$/u.test(
        left,
      )
    )
      return true;
  }
  // Hold a change of destination even if a different preposition would
  // itself be a valid grammatical repair.
  const place =
    /(?:^|\s)(?:in|nach|aus|from|to) (\p{Lu}[\p{Ll}-]{2,})(?=[.!?,;:]|$)/u;
  const city = place.exec(a)?.[1],
    destination = place.exec(b)?.[1];
  return Boolean(city && destination && city !== destination);
}

// Preserve literal quotations when only the surrounding grammar is being
// revised. Single apostrophes inside contractions are ordinary letters.
function quotations(s: string) {
  return s
    .match(/"[^"]*"|„[^“]*“|“[^”]*”|«[^»]*»|»[^«]*«|‹[^›]*›|‘[^’]*’/gu)
    ?.join("\u0000");
}

// Compare a substitution rather than a loose similarity score. An isolated
// change of participant or content word in an otherwise identical sentence
// needs stronger evidence than a spelling, agreement or case repair.
const families = new Map<string, string>();
for (const row of [
  // English object, possessive and subject cases can share the same referent.
  "i me my mine myself",
  "we us our ours ourselves",
  "you your yours yourself yourselves",
  "he him his himself",
  "she her hers herself",
  "it its itself",
  "they them their theirs themselves",
  "ich mich mir mein",
  "du dich dir dein",
  "wir uns unser",
  "er ihn ihm sein",
  "sie ihr ihre ihnen",
  // Auxiliary changes and common irregular stems that cannot be compared
  // with an ending alone. The spelling is never used to generate a proposal.
  "am is are be been being",
  "was were",
  "do does don doesn did done",
  "have has had having of",
  "will would",
  "who whom whose",
  "which what",
  "choose chose chosen",
  "see saw seen",
  // The third-person suffix follows a two-letter stem.
  // The learner's regularised past can also return to the base form after did.
  "go goes went gone goed",
  // Inversion transfers past tense to did. Keep the lexical verb attached.
  "become became",
  "leave left",
  "rewrite rewriting rewrote rewritten",
  "know knew known",
  "write wrote written",
  "come came",
  "give gave given",
  "take took taken",
  "tell told",
  "send sent",
  "bring brought",
  "buy bought",
  "think thought",
  "draw drew drawn",
  "drive drove driven",
  "break broke broken",
  "speak spoke spoken",
  "begin began begun",
  "say said",
  "eat ate eaten",
  "forget forgot forgotten",
  "pay paid",
  "keep kept",
  "child children",
  "person people",
  "man men",
  "woman women",
  "mouse mice",
  "foot feet",
  "tooth teeth",
  "bin bist ist sind seid habe hast hat hab haben habt sei seist seien seiet",
  "waren war warst wart hatten hatte hattest hattet",
  "wäre wärst wärest wären wärt wäret hätte hättest hätten hättet",
  "werden worden geworden wird werdet werde wirst",
  // German transfer errors can put a regular ending on a strong stem.
  "wollen will willst wollt wollte wollten wolle",
  "erkennen erkennt erkannte erkannt",
  "geschreibt geschrieben",
  // The strong forms below retain the same lexical predicates.
  "werfen wirft",
  "lassen gelassen",
  "bestehte bestand bestehen",
  "erfordern erfordert",
  "kennenlernen kennenzulernen",
  // Hoch loses the c before a weak or strong adjective ending.
  "hoch hohe hohem hohen hoher hohes",
  "nimmt nehmen genommen genehmt nehme teilnimmt teilnehmen",
  "der den dem die das deren dessen denen dass",
  "wer wen wem wessen",
  "ein einen einem einer eines eine",
  "mein meine meinen meinem meiner meines",
  "dein deine deinen deinem deiner deines",
  "unser unsere unseren unserem unserer unseres",
  "min mins minutes minute",
]) {
  const values = row.split(" ");
  for (const word of values) families.set(word, values[0]!);
}
function plausibleForm(oldWord: string, newWord: string) {
  const left = oldWord.toLowerCase(),
    right = newWord.toLowerCase();
  if (left === right) return true;
  // A duplicated final t on the lowercase pronoun is a spelling repair.
  // Do not lower the general three-letter threshold: ITT is an acronym,
  // and a one-letter difference can otherwise replace a whole short word.
  if (oldWord === "itt" && newWord === "it") return true;
  // Allow the infixed zu of a separable infinitive without discarding the prefix or changing the lexical stem.
  if (
    left.endsWith("en") &&
    right ===
      left.replace(
        /^(ab|an|auf|aus|bei|ein|fest|her|hin|los|mit|nach|vor|weg|zu|zurück|weiter|wieder)(?=.{3,}en$)/u,
        "$1zu",
      )
  )
    return true;
  // A strong verb may change a stem vowel (hilfst / helfen). Reuse
  // the existing paradigms instead of guessing from a letter difference.
  for (const list of [verbs.de, verbs.en]) {
    const verb = lookupVerb(list, left);
    if (verb && verb.lemma === lookupVerb(list, right)?.lemma) return true;
  }
  if (families.has(left) && families.get(left) === families.get(right))
    return true;
  // Conjugated modals, measurements and other checked groups are
  // compared separately, retaining the meaning and order of each.
  if (markers.has(left) && markers.get(left) === markers.get(right))
    return true;
  if (units.has(left) && units.get(left) === units.get(right)) return true;
  // Compare initial stems before judging a change in ending. Inflected
  // German vowels and ordinary plural endings keep the lexical identity.
  const fold = (s: string) =>
    s.normalize("NFD").replace(/\p{M}/gu, "").replace(/ß/gu, "ss");
  const a = fold(left),
    b = fold(right);
  // A consonant + y changes to i before -ed. A final l can double in
  // a British participle. Keep the root intact in both comparisons.
  if (
    (a.endsWith("y") && a.slice(0, -1) + "ied" === b) ||
    (a.endsWith("l") && a + "led" === b)
  )
    return true;
  // Many German plural nouns ending in -er or -el add -n in the
  // dative. Restrict this to nouns, never a new participant.
  if (/^\p{Lu}[\p{L}-]+e[rl]$/u.test(oldWord) && right === left + "n")
    return true;
  // Spelling preference is separate from changing a claim. This check
  // never proposes a spelling or overrides the teacher's regional flag.
  if (
    /^(?:reali|recogni|organi|apologi|generali)[sz]e(?:d|s)?$/u.test(left) &&
    left.replace(/se(?=[ds]?$)/u, "ze") === right.replace(/se(?=[ds]?$)/u, "ze")
  )
    return true;
  // A shared prefix is insufficient for e.g. price/prize or coach/coast.
  // Compare ordinary inflectional endings instead of arbitrary suffixes.
  const stem = (word: string) =>
    word.replace(/(?:ing|est|ies|ied|st|ed|er|es|en|em|et|te|ten|e|s|t)$/u, "");
  if (
    a === b ||
    (a.length >= 3 &&
      b.length >= 3 &&
      (stem(a) === b ||
        stem(b) === a ||
        (stem(a).length >= 3 && stem(a) === stem(b))))
  )
    return true;
  if (
    /^(?:[a-z]+)?(?:genehmt|genommen)$/u.test(a) &&
    a.replace(/genehmt$/u, "genommen") === b
  )
    return true;
  if (
    a.length >= 3 &&
    b.length >= 3 &&
    a.slice(0, 2) === b.slice(0, 2) &&
    a.replace(/(?:e[dnst]?|s|t|ies|y)$/u, "") ===
      b.replace(/(?:e[dnst]?|s|t|ies|y)$/u, "")
  )
    return true;
  // Function words may express governed case or articles. Their own
  // preposition, graph and polarity checks continue to apply.
  const functionWord =
    /^(?:the|a|an|in|on|at|with|for|to|of|by|about|as|than|from|since|der|das|die|dem|den|mit|bei|zu|von|vom|aus|an|am|im|zum|zur|nach|für|über|auf|um|durch|als|wie|des|ein|eine|einer|einem|eines|einen)$/u;
  if (functionWord.test(left) && functionWord.test(right)) return true;
  // Correcting a single duplicated or transposed letter is possible.
  // Never apply approximate matches to two different people's names.
  if (
    // A three-letter article can have transposed letters too. Exclude pronoun transfers and proper names.
    left.length >= 3 &&
    right.length >= 3 &&
    !(/^\p{Lu}/u.test(oldWord) && /^\p{Lu}/u.test(newWord))
  ) {
    let at = 0;
    while (at < a.length && a[at] === b[at]) at++;
    // Only repeated letters are safe deletions: contract and contact
    // are both plausible words with unrelated meanings.
    if (
      (a[at] === a[at - 1] && a.slice(at + 1) === b.slice(at)) ||
      (b[at] === b[at - 1] && b.slice(at + 1) === a.slice(at))
    )
      return true;
    if (
      a[at] === b[at + 1] &&
      a[at + 1] === b[at] &&
      a.slice(at + 2) === b.slice(at + 2)
    )
      return true;
  }
  return false;
}

// Cancel identical words with their multiplicity before checking the
// remaining changes. This permits verb movement without letting one
// real repair hide a different noun, a new actor or an omitted clause.
function unexplainedWords(before: string[], after: string[]) {
  const difference = (from: string[], subtract: string[]) => {
    const left = new Map<string, number>();
    for (const word of subtract) {
      const term = word.toLowerCase();
      left.set(term, (left.get(term) ?? 0) + 1);
    }
    return from.filter((word) => {
      const term = word.toLowerCase(),
        n = left.get(term) ?? 0;
      if (!n) return true;
      left.set(term, n - 1);
      return false;
    });
  };
  const lost = difference(before, after),
    added = difference(after, before);
  // A small grammar repair may supply an article, an infinitive marker,
  // a preposition or a missing auxiliary. Do not ignore a content word.
  const optional =
    /^(?:a|an|the|to|of|for|in|on|at|with|by|about|as|than|from|since|that|if|do|does|did|be|am|is|are|was|were|been|being|has|had|have|der|das|die|dem|den|mit|bei|zu|von|vom|aus|an|im|zum|zur|nach|für|über|auf|um|durch|als|wie|des|ein|eine|einer|einem|eines|einen|dass|ob|es|sich|sein|bin|bist|ist|sind|seid|war|waren|werden|wird|worden|haben|hat|habe|hatte|hätte|hätten)$/iu;
  // Only short, local revisions can be checked reliably. Do not search
  // a quadratic number of pairings in a long paraphrase.
  if (lost.length > 18 || added.length > 18) return true;
  for (const previous of lost) {
    // Match content to content before considering an optional helper.
    const at = added.findIndex((next) => plausibleForm(previous, next));
    if (at >= 0) added.splice(at, 1);
    else if (!optional.test(previous)) return true;
  }
  return added.some((word) => !optional.test(word));
}

// Compare a documented grammar change with its own local construction.
// These substitutions are evidence for a veto check only. They are never
// returned as a suggestion and cannot grant a score or override quotations.
function evidencedSource(source: string, target: string) {
  let aligned = source;
  // Missing apostrophes do not mean the learner intended an affirmative.
  // Require a lowercase negative after a subject and keep its polarity.
  aligned = aligned.replace(
    /\b((?:I|[Yy]ou|[Hh]e|[Ss]he|[Ww]e|[Tt]hey|[Ii]t) )((?:do|does|did|has|have|had|is|are|was|were|should|could|would|must|need)nt)(?= [a-z])/gu,
    (_, subject: string, verb: string) => subject + verb.slice(0, -1) + "'t",
  );
  // A redundant degree word is not a second quantity. Never drop more
  // before a noun, amount or bare than-clause.
  aligned = aligned.replace(
    /\bmore (?=(?:cheaper|faster|higher|lower|better|worse|easier|harder|safer|bigger|smaller|healthier|simpler|quicker|longer|shorter) than\b)/gu,
    "",
  );
  // Preserve the second modal in a counterfactual. Only possession of a
  // resource after if licenses this comparison, never a conditional result
  // or a perfect participle after would have.
  const conditional =
    /^(If (?:I|he|she|we|they|you) )would have ((?:a little |much |some |a bit )?(?:more|enough|less|extra) (?:money|time|space|experience|support|help|information|freedom|opportunities|resources|confidence|practice)),? (?:I|she|he|we|they|you|it|my [a-z]+) (?:would|could|might|wouldn['’]t|couldn['’]t) /u.exec(
      aligned,
    );
  if (
    conditional &&
    target.startsWith(conditional[1]! + "had " + conditional[2])
  )
    aligned = aligned.replace(" would have ", " had ");
  return aligned;
}

// Hold a single unexplained substitution even if the other sentences
// contain verified corrections. A finite verb may legitimately move, but
// moving only/nur to a different position changes what it restricts.
// Raw offsets can describe an unfinished word, unlike a tutor response.
function changedWord(source: string, target: string, rawOffsets: boolean) {
  // Expand negative contractions for alignment as well as polarity.
  // German um may be a separable prefix in an indirect question.
  const words = (s: string) =>
    s
      .replace(/['’]/gu, "'")
      .replace(/\bcan(?:not|'t)\b/giu, "can not")
      .replace(/\bwon't\b/giu, "will not")
      .replace(/\bshan't\b/giu, "shall not")
      .replace(/n't\b/giu, " not")
      // A language level is unchanged if its German label is supplied.
      .replace(/\bNiveau (?=[ABC][12]\b)/gu, "")
      // Only align an inflection licensed by the surrounding words.
      // Keep used to + base separate from be used to + -ing, and
      // never treat stopped as a present tense without a past cue.
      .replace(
        /\b((?:am|is|are|was|were|be|been|get|got) used to )get(?= up\b)/gu,
        "$1getting",
      )
      .replace(
        /\bstop(?= [a-z]+ing(?: [a-z]+){0,4} (?:yesterday|last (?:week|month|year))\b)/gu,
        "stopped",
      )
      .replace(
        /\b(hätte(?:n|st|t)? (?:[\p{L}-]+ ){1,8})bestehen(?=[.!?;]|$)/gu,
        "$1bestanden",
      )
      // Keep tense and number evidence: a plural noun is already
      // present and perfect/modal auxiliaries constrain the verb form.
      .replace(
        /\b([Tt])his (?=(?:measures|problems|findings|changes|questions|issues|plans|models|examples|methods|results|studies|projects|conditions|reasons|difficulties|decisions|articles|reports|advantages|disadvantages|proposals|students|rules|situations|solutions)\b)/gu,
        "$1hese ",
      )
      .replace(
        /\b((?:would|should|could|must|may|might|will|can) (?:not |never |also )?)spent\b/gu,
        "$1spend",
      )
      .replace(
        /\b((?:have|has|had) (?:already |never |not )?)spend\b/gu,
        "$1spent",
      )
      .replace(
        /\b((?:have|has|had) (?:already |never |not )?)lead(?= to )/gu,
        "$1led",
      )
      .replace(
        /\b((?:decided|decides|decide|plans?|intends?|wants?) )going(?= (?:by (?:bus|train|car|bike|plane)|to (?:the |a |an |\p{Lu})))/gu,
        "$1to go",
      )
      // A repeated s in the inflection of Ergebnis is not a general
      // exception for changed names. Email can mean enamel; require
      // explicit correspondence before aligning it with E-Mail.
      .replace(/\bErgebnise(n?)\b/gu, "Ergebnisse$1")
      .replace(
        /\b((?:(?:Vielen )?Dank für|danke für|schreibe|schreiben|erhalte|bekomme|sende|lese) (?:Ihre|deine|die|eine|seine|meine) )Email\b/gu,
        "$1E-Mail",
      )
      .replace(
        /\bEmail(?= (?:schreiben|senden|schicken|erhalten|bekommen|lesen|beantworten|geschrieben|gesendet|geschickt|gelesen|beantwortet)\b)/gu,
        "E-Mail",
      )
      .replace(/\bumsteigen\b/gu, "steigen um")
      // Reconstruct both tokens for a separable timetable verb. The
      // alignment must still preserve the subject and the exact particle.
      .replace(
        /\b(an|ab|auf|los|statt)(fängt|hört|fährt|kommt|geht|fliegt|findet)\b/gu,
        "$2 $1",
      )
      .match(/[\p{L}\p{M}-]+/gu) ?? [];
  const x = words(source),
    y = words(target);
  // Recheck insertions and deletions as carefully as replacements.
  if (x.length !== y.length) return unexplainedWords(x, y);
  // A raw, unpunctuated fragment may be an offset-only editor operation
  // on arbitrary characters. A quotation or a tutor answer is still checked,
  // even when “i agree” is the entire text. Negation and facts always apply.
  if (rawOffsets && x.length < 3 && !/[.!?\p{Lu}]/u.test(source)) return false;
  let changed = -1;
  for (let i = 0; i < x.length; i++) {
    const a = x[i]!.toLowerCase(),
      b = y[i]!.toLowerCase();
    if (a === b) continue;
    if (a === "only" || a === "nur" || b === "only" || b === "nur") return true;
    if (changed === -1) changed = i;
    else changed = -2;
  }
  // A second change must not exempt either change from review.
  if (changed === -2) return unexplainedWords(x, y);
  if (changed < 0) return false;
  const left = x[changed]!,
    right = y[changed]!;
  // A direct change between past and present in a statement is not a
  // repair of person or number without independent evidence about time.
  // Had after a modal is not a finite past tense. The modal remains the sole finite verb in the corrected clause.
  if (
    /^had$/iu.test(left) &&
    /^have$/iu.test(right) &&
    /(?:^| )(?:would|might|could|should|must)(?: not| never| still| already| probably| also| really| even){0,2}$/iu.test(
      x.slice(0, changed).join(" "),
    )
  )
    return false;
  // A future auxiliary cannot govern an active past participle
  // on its own. In a bounded irrealis result allow the matching hätte
  // form, but never a shift from a genuine future perfect with haben.
  if (
    /^Hätte(?:n|st|t)? [^,]+, (?:werde|werden|wird|wirst|werdet) (?:ich|wir|er|sie|man|du|ihr) [^,]+ (?:abgesagt|verschoben|abgelehnt|zurückgezogen|geändert|gebucht|beantragt|bestätigt|unterschrieben|storniert|verlegt|getroffen|abgebrochen)[.!?]?$/u.test(
      source,
    ) &&
    /^(?:werde|werden|wird|wirst|werdet)$/u.test(left) &&
    /^(?:hätte|hättest|hätten|hättet)$/u.test(right)
  )
    return false;
  // A completed pair of events with no sooner uses than. Keep when elsewhere.
  if (/^No sooner had\b/iu.test(source) && left === "when" && right === "than")
    return false;
  // A perfect or passive auxiliary already carries tense. Permit the
  // strong participle here without allowing e.g. "they sell" -> "they sold".
  if (
    ((/^(?:drink|drank)$/iu.test(left) && /^drunk$/iu.test(right)) ||
      (/^sell$/iu.test(left) && /^sold$/iu.test(right))) &&
    /(?:^| )(?:have|has|had|been|was|were|is|are)(?: not| never| still| already| just| yet| also| really| even){0,2}$/iu.test(
      x.slice(0, changed).join(" "),
    )
  )
    return false;
  // Changing a passive to an active can change the participant. Limit
  // this to an event a person attended, with an explicit course object.
  if (
    /^(?:am|is|are)$/iu.test(left) &&
    /^(?:have|has)$/iu.test(right) &&
    /^attended (?:an?|the|our|my|this|that) (?:[\p{L}-]+ ){0,2}(?:course|seminar|class|workshop|conference|meeting)\b/iu.test(
      x.slice(changed + 1).join(" "),
    )
  )
    return false;
  const tense = (w: string) =>
    /^(?:am|is|are|has|have|hat|haben|ist|sind)$/iu.test(w)
      ? 1
      : /^(?:was|were|had|hatte|hatten|war|waren)$/iu.test(w)
        ? 2
        : 0;
  if (tense(left) && tense(right) && tense(left) !== tense(right))
    return !/\b(?:yesterday|ago|last|gestern|damals|früher)\b/iu.test(source);
  return !plausibleForm(left, right);
}

// An article can change case or spelling without changing its referent.
// Replacing a definite reference with an indefinite one (or vice versa)
// is a meaning choice. Compare occurrences per head, not article totals:
// "an engineer met the engineer" is not interchangeable with its converse.
function referenceShift(source: string, target: string, language?: Language) {
  const articles = (text: string) => {
    const entries = new Map<string, boolean[]>();
    const remember = (head: string, definite: boolean) => {
      const key = head.toLowerCase(),
        seen = entries.get(key) ?? [];
      seen.push(definite);
      entries.set(key, seen);
    };
    if (language !== "de") {
      for (const m of text.matchAll(/\b(the|an?) +([\p{L}\p{M}]+)/giu))
        remember(m[2]!, m[1]!.toLowerCase() === "the");
    }
    if (language !== "en") {
      // A German noun carries the reference across an adjective ending.
      // Contractions such as zum include an article. A second determiner
      // starts a separate phrase in "einem die Sprache". It is not an adjective.
      for (const m of text.matchAll(
        /\b([Dd](?:er|ie|as|en|em|es)|[Ee]in(?:e|en|er|em|es)?|[Zz]um|[Zz]ur|[Ii]m|[Ii]ns|[Aa]m|[Aa]ns|[Bb]eim|[Vv]om) +(?:(?!(?:d(?:er|ie|as|en|em|es)|ein(?:e|en|er|em|es)?) +)\p{Ll}+e[nrms]? +){0,2}(\p{Lu}[\p{L}\p{M}]*)/gu,
      ))
        remember(m[2]!, !/^ein/iu.test(m[1]!));
    }
    return entries;
  };
  const before = articles(source),
    after = articles(target);
  for (const [key, prior] of before) {
    const changed = after.get(key);
    if (
      changed &&
      prior.some((v, i) => changed[i] !== undefined && v !== changed[i])
    )
      return true;
  }
  return false;
}

// This guard cannot infer a missing fact. It may decline a rewrite but
// never awards a grade. Re-evaluate the combined sentence as well as rows.
export function preservesWritingFacts(
  original: string,
  proposed: string,
  language?: Language,
  // Only the unannotated local offset editor may supply a raw fragment.
  rawOffsets = false,
) {
  if (original === proposed) return true;
  if (original.length > 12000 || proposed.length > 24000) return false;
  const a = original.normalize("NFC").trim(),
    b = proposed.normalize("NFC").trim();
  // Compare literal speech before splitting at terminal punctuation.
  if (quotations(a) !== quotations(b)) return false;
  if (quantities(a) !== quantities(b)) return false;
  // A level includes its letter as well as the digit. Matching digits
  // must never turn e.g. B2 into C2 in a learner's account.
  const levels = (s: string) =>
    s
      .toUpperCase()
      .match(/\b[ABC][12]\b/gu)
      ?.join(" ");
  if (levels(a) !== levels(b)) return false;
  const split = (s: string) =>
    s.split(/(?<=[.!?])\s+|[\r\n]+/u).filter(Boolean);
  const x = split(a),
    y = split(b);
  if (x.length !== y.length) return false;
  for (const [i, source] of x.entries()) {
    const target = y[i]!;
    if (source === target) continue;
    // Allow only the exact written contraction before a German noun.
    // The full sentence must otherwise be identical, including its facts.
    if (
      language !== "en" &&
      (source.replace(/\bin das (?=\p{Lu})/gu, "ins ") === target ||
        target.replace(/\bin das (?=\p{Lu})/gu, "ins ") === source)
    )
      continue;
    if (referenceShift(source, target, language)) return false;
    if (
      (source.endsWith("?") && target.endsWith(".")) ||
      (target.endsWith("?") && source.endsWith("."))
    )
      return false;
    // Normalize only supported local grammar before comparing polarity
    // and lexical content. Names, roles and time still see the raw text.
    const aligned = evidencedSource(source, target);
    if (
      anchors(aligned) !== anchors(target) ||
      // Even if all counts match, ownership and the scope of not can differ.
      scopeShift(aligned, target) ||
      actorShift(source, target) ||
      // Short, explicit feedback is held to the same standard as a full draft.
      changedWord(aligned, target, rawOffsets) ||
      // Case and particles can reverse a claim with no change in word order.
      changedRelationship(source, target, language) ||
      swappedParticipants(source, target) ||
      tenseShift(source, target, language)
    )
      return false;
  }
  return true;
}
