import { commonMisspellings } from "./common-misspellings";
import { distinctWord } from "./distinct-words";
import type { Lexicon, WritingLanguage } from "./local-writing-model";

// Reviewed spellings for everyday administration and abstract writing that
// may be absent from a conversational corpus. These are candidate forms,
// never mappings from a learner's answer to an exercise solution.
const supplementary = {
  en: "acquiescence consensus acquiescent conscientious confidentiality accountability eligibility independently disproportionately comprehensibility transparency transparently simultaneously counterintuitive counterproductive disambiguation interoperability misunderstanding misrepresentation unsurprising surprisingly unsubstantiated indisputably implementation ramifications reconciliation evidence infrastructure feasibility foreseeable indispensable entrepreneur entrepreneurial bureaucracy sustainability unambiguously irreconcilable inadvertent comparatively unnecessarily sophistication unequivocally accommodation accommodations acknowledgement enrolment fulfilment judgement travelling labelled modelling cancelled colour colourless centre licence favour behaviour labour honour favourite neighbour organisation programme theatre tyre analyse apologise recognise realise specialise emphasise prioritise summarise minimise standardise defence practise travelled skilful jewellery marvellous marvelled",
  de: "Plausibilität Plausibilitätsprüfung einbeziehen einbezieht einbezogen Paradox Grenzwert Grenzwertes tragfähig Abschlussprüfung Ausbildungsplatz Aufenthaltsgenehmigung Aufenthaltstitel Arbeitsvertrag Arbeitgeberin Arbeitsbescheinigung Arbeitsunfähigkeitsbescheinigung Anmeldeformular Anmeldebestätigung Antragstellung Ausländerbehörde Autobus Beratungsstelle Bestätigungsschreiben Bewerbungsgespräch Bewerbungsunterlagen Datenschutz Datensicherheit Durchführbarkeit Einbürgerung Einkommensnachweis Einwohnermeldeamt Eindeutigkeit Erreichbarkeit Vielschichtigkeit Ausweglosigkeit Alternativlosigkeit Beständigkeit Chancengleichheit Fehleinschätzung Fristverlängerung Gebührenbescheid Gleichberechtigung Gleichbehandlung Glaubwürdigkeit Grundvoraussetzung Haftpflichtversicherung Handlungsspielraum Handlungsmöglichkeiten Haushaltsführung Krankenversicherung Krankenkasse Lebenslauf Meinungsfreiheit Mehrdeutigkeit Meldebescheinigung Mietvertrag Mietwohnung Missverständnis Missverständnisse Nachvollziehbarkeit Nebenkosten Nebenkostenabrechnung Neuorientierung Oberflächlichkeit Öffentlichkeitsarbeit Rechtfertigung Rechtmäßigkeit Reisekostenabrechnung Reisepass Rückerstattung Rückmeldung Sachverständige Sorgfaltspflicht Sprachkenntnisse Sprachprüfung Stellungnahme Steuererklärung Straßenverkehr Terminkalender Terminvereinbarung Überzeugungskraft Übergangsfrist Umsetzbarkeit Unabhängigkeit Unantastbarkeit Unbedenklichkeit Unentbehrlichkeit Ungewissheit Unmittelbarkeit Unverhältnismäßigkeit Unvereinbarkeit Unvoreingenommenheit Unterstellung Verallgemeinerung Mietspiegel Wohnungssuche Wohnungsbesichtigung Rücksprache Projektleitung Projektleiter Abteilungsleiter Sachbearbeiter Mitarbeiter Entwickler Teilnehmer Bewerber Patient unbeabsichtigt gemeldet Attributstellung Verantwortungsbewusstsein Bewusstsein Selbstbewusstsein Verkehrsmittel Verlässlichkeit Verhältnismäßigkeit Vertragsfreiheit Vertragsbedingungen Voraussetzung Voraussetzungen Vorsorgeuntersuchung Widersprüchlichkeit Wirkungslosigkeit Wirkungsweise Wirtschaftlichkeit Wissenschaftlichkeit Zahlungsaufforderung Zeitverschiebung Zuverlässigkeit Zusammengehörigkeit Zuständigkeit Zugänglichkeit Übereinstimmung Überzeugungsarbeit",
};
function forms(text: string) {
  return new Map(text.split(" ").map((form) => [form.toLowerCase(), form]));
}
const reviewed = { en: forms(supplementary.en), de: forms(supplementary.de) };
const datesAndLanguages =
  /^(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?$|^(?:january|february|march|april|june|july|august|september|october|november|december|christmas|halloween|english|german|french|spanish|italian|japanese|chinese|persian|portuguese|korean|arabic|russian|brazilian|american|canadian|germany|england|austria|britain|berlin|london|france|australia|canada|america|europe|japan|china|italy|internet|spain|british|portugal|switzerland|belgium|netherlands|sweden|mexico)$/u;
const initialWord =
  /^(?:the|and|please|thanks|before|while|after|though|although|whether|because|despite|unless|without|instead|should|could|would|everyone|everything|everybody|nothing|nobody|something|somebody|anything|anyone|everywhere|whoever|whatever|whenever|excuse|explain|listen|during|today|yesterday|tomorrow|however|moreover|furthermore|nevertheless|additionally|otherwise|meanwhile|consequently|finally|unfortunately|sometimes|always|usually|since|therefore|thousands|children|people|besides|remember|perhaps|through|between|another|neither|either|several|every|really|many|which|about|their|there|where|these|those|think|consider|imagine|immediately|different|according|suppose|follow|first|help|check|learning|describe|compare|watch|continue|things|others|rephrase|water|until|someone|rarely|older|younger|earlier|occasionally|fortunately)$|(?:ing|ously|ally|tely|ably|edly|ently|antly)$/u;
const modalForms = [
  "couldn't",
  "wouldn't",
  "shouldn't",
  "mustn't",
  "needn't",
  "doesn't",
  "didn't",
  "haven't",
  "hasn't",
  "hadn't",
  "wasn't",
  "weren't",
  "aren't",
  "isn't",
  "could've",
  "would've",
  "should've",
  "might've",
  "must've",
];

// Accept a single missing letter or swap in a modal, keeping the suffix
// exactly as typed. Never turn a positive form into a negative one.
export function contraction(token: string) {
  const input = token.toLowerCase().replace("’", "'");
  if (!/^[a-z]{3,8}'(?:ve|t)$/u.test(input) || modalForms.includes(input))
    return;
  const matches = modalForms.filter((form) => {
    if (!form.endsWith(input.slice(input.indexOf("'"))) || form[0] !== input[0])
      return false;
    for (let i = 1; i < form.indexOf("'") - 1; i++) {
      const a = form.slice(0, i),
        b = form.slice(i + 1);
      if (a + b === input || a + b[0] + form[i] + b.slice(1) === input)
        return true;
    }
    return false;
  });
  if (matches.length !== 1) return;
  return (
    token[0] +
    matches[0]!.slice(1).replace("'", token.includes("’") ? "’" : "'")
  );
}

// Broader test before proposing an unseen compound. A possible reading
// of the original noun is enough to abstain, even if its parts have
// different initial case (Lese-, -reden) or its head is a short noun.
export function possibleCompound(lex: Lexicon, w: string) {
  for (let i = 3; i <= w.length - 3; i++) {
    const a = w.slice(0, i),
      b = w.slice(i);
    if (lex.id(b) < 0) continue;
    if (
      lex.id(a) >= 0 ||
      lex.id(a + "n") >= 0 ||
      lex.id(a + "en") >= 0 ||
      (a.endsWith("s") && lex.id(a.slice(0, -1)) >= 0)
    )
      return true;
  }
  return false;
}
const protectedForms = {
  en: new Set(
    "throughput throughputs fibreglass funnest nobble belies trussed reinvesting parcelled licences analysed organising travelling organisations programmes judgement centres honour favourites neighbour metres realise criticised recognised travellers recognise learnt burnt whilst amongst medallist medallists medalist medalists peen peened peening gigged gigging scrapped scrapping ticker tickers comune comuni".split(
      " ",
    ),
  ),
  de: new Set(
    "beige beiger beiges beigem süßsauer süßsaurer süßsaures recycelbar recycelbare recycelbaren recycelbarer recycelbares recycelbarem abholung abholungen abholtermin abholtermine abholzeit abholzeiten warteschlange nachweis arztpraxis sekretariat waten bieder garben reede quäntchen fliehn gehn stehn sehn kohlenhydrat kommiss achillessehne sehne losung losungen schrot leibchen zehne eisbar bewahrung herhaben beredet schiffsfahrt masse mass busse schlosse rate kasse erbe arbeiten deren eure bessre andre siehts gibts wars gehts".split(
      " ",
    ),
  ),
};
// An uncommon role, instrument, unit or technical term cannot safely
// be replaced by a more frequent everyday word. These are vetoes only:
// none of these stems becomes a spelling suggestion or an accepted answer.
const distinctNouns = new Set(
  "rater prion wight dram sower corer cot clod inset sorter caret drier coder ricer tankful filer wader coupe covey shogun setter maser rial caper miter minster caster delver ester caner brae borer hart sipper wold".split(
    " ",
  ),
);
// For example, "inured" and "injured", "temping" and "tempting"
// express different states. A verbal ending is not a typo signal.
const distinctReadings = new Set(
  (
    "singe singes singed singeing inure inures inured inuring appal appals " +
    "gab gabbed gabbing pry pries pried prying prise prises prised prising " +
    "stave staves staved staving trilled trilling temp temped temping " +
    "potting potted cashes bleaches gabled reveling revelling keeling ruing " +
    "serous sopping celerity uneatable inanely inanity suppler personalty sightly gradated"
  ).split(" "),
);
function independentSpelling(lang: WritingLanguage, w: string) {
  if (lang === "en") {
    // Keep number and possessives, including the plural in "two cots".
    const noun = w.replace(/(?:['’]s|s['’])$/u, "");
    return (
      distinctReadings.has(w) ||
      distinctNouns.has(noun) ||
      (noun.endsWith("s") && distinctNouns.has(noun.slice(0, -1)))
    );
  }
  // German case, plural endings and nominalized verbs can all survive
  // a context in which the higher-frequency word would be grammatical.
  return /^(?:(?:tube|schelle)n?|(?:vereidigung|veraltung|verirrung)(?:en)?|einritt(?:s|es|e|en)?|zuber[ns]?|siels?|(?:veralten|stauen)s?|tauende[ns]?|gelebte[nrms]?)$/u.test(
    w,
  );
}
export function keepSpelling(lex: Lexicon, lang: WritingLanguage, w: string) {
  // Check genuine competing readings before scoring the nearest word.
  if (independentSpelling(lang, w) || distinctWord(lang, w)) return true;
  // A funder need not be the founder. A payer need not be a player.
  // Protect possessives as well as both numbers before ranking typos.
  if (lang === "en" && /^(?:funder|payer)(?:s['’]?|['’]s)?$/u.test(w))
    return true;
  // Rektion is a grammatical relation. Adding an 'a' changes the
  // subject to a reaction, even if the longer word is more frequent.
  if (lang === "de" && /^rektion(?:en)?$/u.test(w)) return true;
  // Anreise and Abreise are opposite parts of a trip. A one-letter
  // difference is not a typo. Keep the same distinction for registration.
  if (
    lang === "de" &&
    /^(?:an|ab)(?:reise[n]?|fahrt(?:en)?|meldung(?:en)?|melden|gemeldet|gereist)$/u.test(
      w,
    )
  )
    return true;
  // These are independent nouns, even when conversational data favours
  // Auswertung, Begründung or Anstellung. Never teach a different action.
  if (
    lang === "de" &&
    /^(?:ausweitung|aufwertung|begrünung|abstellung)(?:en)?$/u.test(w)
  )
    return true;
  // British spelling and ordinary technical words can be one keystroke
  // away from an unrelated common word. Do not change their meanings.
  if (
    lang === "en" &&
    /^(?:centrepieces?|slatted|laterally|treasuries|barbels?|discuses|deifications?|miliary)$/u.test(
      w,
    )
  )
    return true;
  // Rare but correct words one letter away from floating, livers or clear.
  if (lang === "en" && /^(?:flout(?:s|ed|ing)?|livres?)$/u.test(w)) return true;
  // A step on a scale is a gradation. Protect both numbers before
  // candidate scoring can prefer the more frequent graduation.
  if (lang === "en" && /^gradations?$/u.test(w)) return true;
  // The conversation corpus favours "evakuieren". A one-key substitution
  // would change the meaning of the coach's academic verb "evaluieren".
  if (lang === "de" && /^evaluier(?:e|st|t|en|te|test|ten|tet)?$/u.test(w))
    return true;
  // Corpus membership includes occasional misspellings.
  if (commonMisspellings[lang].has(w)) return false;
  return (
    lex.protectedWord(w) || reviewed[lang].has(w) || protectedForms[lang].has(w)
  );
}

// Keep the inflection intact. Only a reviewed adjective may lose the i of
// -ig, possibly together with a nearby keyboard transposition in its stem.
const igStems = new Set(
  "wissbegier lernbegier neugier geldgier begier ehrgeiz sorgfält zuverläss eigenständ selbstständ selbständ regelmäß vollständ gegenseit unabhäng eindeut notwend".split(
    " ",
  ),
);
export function droppedAdjectiveVowel(word: string) {
  const m = /^([a-zäöüß]{6,20})g(e[mnrs]?)?$/u.exec(word);
  if (!m) return;
  const stem = m[1]!,
    ending = m[2] ?? "";
  if (igStems.has(stem)) return stem + "ig" + ending;
  if (stem.length < 8) return;
  let candidate: string | undefined;
  for (let i = 1; i < stem.length - 1; i++) {
    if (stem[i] === stem[i + 1]) continue;
    const y = stem.slice(0, i) + stem[i + 1] + stem[i] + stem.slice(i + 2);
    if (!igStems.has(y)) continue;
    if (candidate) return;
    candidate = y + "ig" + ending;
  }
  return candidate;
}
// German occupational nouns, weak plurals and attributive endings often fall
// outside the table. Use these as swap targets only, never to change case.
export function inflectedSwap(lex: Lexicon, w: string, capital: boolean) {
  if (w.length < 8) return;
  if (capital && /(?:innen|erin|ern)$/u.test(w)) {
    const base = candidateForm(lex, "de", w.replace(/(?:innen|in|n)$/u, ""));
    if (base && /^\p{Lu}/u.test(base)) return w[0]!.toUpperCase() + w.slice(1);
  }
  if (/(?:e|em|en|er|es)$/u.test(w)) {
    const stem = w.replace(/e[mnrs]?$/u, "");
    if (
      /(?:lich|sam|haft|isch|bar|iert|ig|igt|ten|et|nd)$/u.test(stem) &&
      candidateForm(lex, "de", stem) === stem
    )
      return w;
  }
  return;
}
export function candidateForm(lex: Lexicon, lang: WritingLanguage, w: string) {
  return reviewed[lang].get(w) ?? lex.words[lex.id(w)];
}

export function asTyped(
  lang: WritingLanguage,
  target: string,
  capital: boolean,
  left: string,
  right: string,
  swap: boolean,
) {
  const y = target.toLowerCase(),
    initial = !left || /^[.!?]$/u.test(left);
  if (lang === "en") {
    if (capital) {
      if (
        datesAndLanguages.test(y) ||
        /^(?:americans|canadians|australian|european|asians|asiatic|irish|russian|chinese|indian|europeans|iranian|indians)$/u.test(
          y,
        )
      )
        return y[0]!.toUpperCase() + y.slice(1);
      if (
        !initial ||
        !initialWord.test(y) ||
        target !== y ||
        (!swap && y.length < 7) ||
        /^(?:said|asked|called|replied|answered|told|wrote|says)$/u.test(right)
      )
        return;
      return y[0]!.toUpperCase() + y.slice(1);
    }
    if (target !== y) return;
    return y;
  }
  if (capital) {
    if (target !== y) return target;
    if (
      swap &&
      (initial ||
        /^(?:das|der|die|dem|den|ein|eine|einer|eines|einem|einen|beim|zum|im|am|vom|seine|ihre|deine|viel|etwas|nichts|mit|auf|zu)$/u.test(
          left,
        ))
    )
      return y[0]!.toUpperCase() + y.slice(1);
    return;
  }
  // German capitalisation can distinguish verbs, adjectives and substantives.
  // Preserve lower case when the exact surface is also attested as a noun.
  if (
    target === y ||
    (swap && /(?:en|te|ten|er|es|e|em|st|lich|isch)$/u.test(y))
  )
    return y;
  return;
}

// A German noun may be a compound missing from the frequency table. Require
// two independently attested parts, including a noun on the right. Never
// generate new words by substituting or appending arbitrary compound parts.
export function compound(lex: Lexicon, w: string) {
  if (w.length < 9) return false;
  const noun = (s: string) => /^\p{Lu}/u.test(lex.words[lex.id(s)] ?? "");
  for (let i = 4; i <= w.length - 4; i++) {
    const a = w.slice(0, i),
      b = w.slice(i);
    if (!noun(b)) continue;
    if (
      noun(a) ||
      (a.endsWith("s") && noun(a.slice(0, -1))) ||
      (a.length >= 5 && lex.id(a + "en") >= 0)
    )
      return true;
  }
  return false;
}
export function plausibleForm(
  lex: Lexicon,
  lang: WritingLanguage,
  w: string,
  capital: boolean,
) {
  const exists = (s: string) => lex.id(s) >= 0;
  if (lang === "en") {
    if (
      /(?:is(?:e[ds]?|ing|ation[s]?)|(?<![aeiou]{2})ll(?:ed|ing|er[s]?))$/u.test(
        w,
      ) &&
      exists(
        w
          .replace(/is(?=e[ds]?$|ing$|ations?$)/u, "iz")
          .replace(/ll(?=ed$|ing$|ers?$)/u, "l"),
      )
    )
      return true;
    if (/(?:ed|ing|s)$/u.test(w)) {
      const root = w.replace(/(?:ed|ing|s)$/u, "");
      if (
        exists(root) ||
        exists(root + "e") ||
        exists(root.replace(/i$/u, "y"))
      )
        return true;
    }
    if (
      /^(?:re|un|dis|over|under)/u.test(w) &&
      exists(w.replace(/^(?:re|un|dis|over|under)/u, ""))
    )
      return true;
    return false;
  }
  if (capital && compound(lex, w)) return true;
  // genagelt, geföhnt: verbs made from Nagel and Föhn.
  const made = capital
    ? undefined
    : /^(?:ge|ver|zer|ent|be)(\p{L}{4,}?)t$/u.exec(w)?.[1];
  const names = (s: string) => /^\p{Lu}/u.test(lex.words[lex.id(s)] ?? "");
  if (
    made &&
    // Doubling or losing a letter is a slip, not another noun.
    !/(.)\1\1/u.test(made) &&
    names(made)
  )
    return true;
  if (!capital) {
    const stem = w.replace(
      /^(?:zurück|zusammen|entgegen|zu|ab|auf|an|mit|hin|nach|unter|um|bei|fort|vor|aus|über|her|ein|weg)/u,
      "",
    );
    if (stem !== w && stem.length >= 4 && lex.words[lex.id(stem)] === stem)
      return true;
  }
  if (
    capital &&
    !/(?:ss|nn)$/u.test(w) &&
    /(?:ern|en|n|s|chen)$/u.test(w) &&
    exists(w.replace(/(?:n|s|chen)$/u, ""))
  )
    return true;
  if (
    !capital &&
    !/([a-z])\1\1$/u.test(w) &&
    /(?:st|tet|te|ten|et|e|t|en|est)$/u.test(w)
  ) {
    const stem = w.replace(/(?:est|st|tet|te|ten|et|e|t|en)$/u, "");
    if (stem.length >= 4 && exists(stem + "en")) return true;
  }
  return false;
}

// A rarer, well-formed word is not a typo just because a substitution
// produces a common word. Only consider specific learner spelling contrasts.
export function spellingContrast(w: string, y: string, index: number) {
  const pair = w[index]! + y[index]!;
  return (
    /^(?:ei|ie|ea|ae|ia|ai|sc|cs|sx|xs)$/u.test(pair) &&
    /(?:[ae]n(?:t|cy|ce|ces|tly)|[aei]ble|[aei]bly|rate[ds]?|[cs]ive|[cs]ence|ient|ience)$/u.test(
      y,
    )
  );
}

// A key two places early/late rotates three letters. For short words
// require a plural determiner, a plural predicate and one common noun.
export function pluralRotation(
  lex: Lexicon,
  w: string,
  left: string,
  right: string,
) {
  if (
    !/^(?:these|those|several|many|both)$/u.test(left) ||
    !/^(?:are|were|have|look|cost|need|belong)$/u.test(right) ||
    !/^[a-z]{4,7}s$/u.test(w) ||
    keepSpelling(lex, "en", w) ||
    plausibleForm(lex, "en", w, false)
  )
    return;
  const found = new Set<string>();
  for (let i = 1; i <= w.length - 4; i++) {
    const block = w.slice(i, i + 3);
    for (const n of [1, 2]) {
      const key =
        w.slice(0, i) + block.slice(n) + block.slice(0, n) + w.slice(i + 3);
      if (
        lex.frequency(lex.id(key)) >= 6 &&
        candidateForm(lex, "en", key) === key &&
        lex.id(key.slice(0, -1)) >= 0
      )
        found.add(key);
    }
  }
  return found.size === 1 ? [...found][0] : undefined;
}

// Use this second pass only in a draft with an independent spelling repair.
// Keep both ends of a word intact and abstain if a different short edit also
// leads to a dictionary form. Context can support a rare word, not a name.
export function internalRepair(
  lex: Lexicon,
  lang: WritingLanguage,
  token: string,
  before: string,
  after: string,
) {
  const w = token.toLowerCase(),
    capital = w !== token;
  if (
    w.length < 4 ||
    !/^\p{Lu}?\p{Ll}+$/u.test(token) ||
    /^(?:nicht|kein|never|non|un|anti|without)/u.test(w) ||
    keepSpelling(lex, lang, w) ||
    plausibleForm(lex, lang, w, capital)
  )
    return;
  const left = before.match(/(\p{L}+)\s+$/u)?.[1] ?? "";
  const right = after.match(/^\s+(\p{L}+)/u)?.[1]?.toLowerCase() ?? "";
  if (
    capital &&
    (lang === "en" ||
      !/^(?:über|an|die|der|das|den|mit|eine[nmrs]?|dem|des|viele|alle|sämtliche|einzelne|mehrere|einige|bei|für|unsere|ihre|von)$/u.test(
        left,
      ) ||
      possibleCompound(lex, w))
  )
    return;

  const candidates = new Set<string>();
  const unusual = lex.unseenWindows(w).length > 0;
  let supported = false;
  function consider(key: string, kind: "swap" | "repeat" | "missing") {
    const form = candidateForm(lex, lang, key);
    if (
      !form ||
      /^(?:(?:no|not|nor|none)$|never|kein|nicht|non|un|anti|without)/u.test(
        key,
      )
    )
      return;
    const id = lex.id(key);
    // Title case in the corpus can come from headings or from an adjective
    // used as a noun. Project only productive forms to the typed case.
    let target = form;
    if (capital !== (form !== key)) {
      if (
        lang === "en" &&
        !capital &&
        /(?:ment|ments|tion|tions|ness)$/u.test(key)
      )
        target = key;
      else if (
        lang === "de" &&
        capital &&
        /(?:igte|igten|ierende|ierenden|stellte|stellten)$/u.test(key)
      )
        target = token[0] + key.slice(1);
      else return;
    }
    candidates.add(target);
    const freq = lex.frequency(id);
    const pair = Math.max(
      lex.association(lex.id(left), id),
      lex.association(id, lex.id(right)),
    );
    if (kind === "swap") {
      supported ||= w.length >= 9 && unusual && freq >= 4;
    } else if (kind === "repeat") {
      supported ||=
        (key.length >= 5 && freq >= 7) ||
        (key.length >= 7 && freq >= 3) ||
        (key.length >= 9 && reviewed[lang].has(key));
    } else {
      // A short fragment may stand for several function words. Require
      // a strong adjacent word pair or a longer, identifiable stem.
      supported ||=
        (freq >= 7 && pair >= 5) ||
        (w.length >= 6 && freq >= 7) ||
        (w.length >= 8 && freq >= 4) ||
        (w.length >= 10 && (freq >= 2 || reviewed[lang].has(key))) ||
        (capital &&
          w.length >= 6 &&
          freq >= 2 &&
          (unusual || /^(?:dem|des)$/u.test(left)));
    }
  }
  const alphabet =
    lang === "en"
      ? "abcdefghijklmnopqrstuvwxyz"
      : "abcdefghijklmnopqrstuvwxyzäöüß";
  for (let i = 1; i < w.length - 1; i++) {
    const prefix = w.slice(0, i),
      suffix = w.slice(i);
    if (i < w.length - 2 && w[i] !== w[i + 1])
      consider(prefix + w[i + 1] + w[i] + suffix.slice(2), "swap");
    if (w[i - 1] === w[i]) consider(prefix + suffix.slice(1), "repeat");
    // Inserting an e or n at the end can change agreement, case or tense.
    if (
      lang === "de" &&
      i === w.length - 2 &&
      /(?:en|te|es|em|er|st)$/u.test(suffix)
    )
      continue;
    for (const c of alphabet) consider(prefix + c + suffix, "missing");
    if (candidates.size > 1) return;
  }
  return supported && candidates.size === 1 ? [...candidates][0] : undefined;
}

// A second adjacent swap or a short transposition across one or two
// intervening letters. Only try this after the single-edit search abstains.
export function widerSwap(
  lex: Lexicon,
  lang: WritingLanguage,
  word: string,
  capital: boolean,
) {
  if (word.length < 8 || (lang === "en" && capital)) return;
  const found = new Set<string>();
  const offer = (s: string) => {
    const target = candidateForm(lex, lang, s);
    if (!target || target === word || capital !== (target !== s)) return;
    if (lex.frequency(lex.id(s)) >= 5 || s.length >= 11) found.add(target);
  };
  const exchange = (w: string, i: number, j: number) =>
    w.slice(0, i) + w[j] + w.slice(i + 1, j) + w[i] + w.slice(j + 1);
  for (let i = 1; i < word.length - 2; i++) {
    for (let d = 2; d <= 3 && i + d < word.length; d++)
      if (word[i] !== word[i + d]) offer(exchange(word, i, i + d));
    if (word[i] === word[i + 1]) continue;
    const swapped = exchange(word, i, i + 1);
    // A letter entered early and then repeated at its actual position.
    if (word.length >= 12 && word[i + 2] === word[i + 4])
      offer(swapped.slice(0, i + 2) + swapped.slice(i + 3));
    for (let j = i + 1; j < word.length - 1; j++) {
      if (swapped[j] !== swapped[j + 1]) offer(exchange(swapped, j, j + 1));
    }
  }
  return found.size === 1 ? [...found][0] : undefined;
}
