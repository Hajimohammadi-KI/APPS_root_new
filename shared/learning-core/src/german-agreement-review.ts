// A complete relative clause can be the subject of the next verb.
import { freeRelativeEnd } from "./advanced-german-clauses";
import type { WritingIssue } from "./writing-rules";
import {
  modals,
  verbs,
  subjectPerson,
  type Person,
  type Verb,
} from "./grammar-lexicon";

type Language = "de" | "fa" | "en";
// Use the requested explanation language even when the exercise is German.
const messageIndex = { de: 0, fa: 1, en: 2 } as const;
const messages = {
  // An orthographic fix alone must not suggest a different tense or mood.
  modalSpelling: [
    "Behalte die Zeitform bei und verwende die heutige Schreibung des Verbs.",
    "زمان فعل را نگه دار و املای معیار امروزی آن را به کار ببر.",
    "Keep the tense and use the modern spelling of the verb.",
  ],
  finiteAgreement: [
    "Die Personalform des Verbs muss zum Subjekt passen.",
    "شکل صرف‌شدهٔ فعل باید با شخص و شمار فاعل هماهنگ باشد.",
    "Match the finite verb to the person and number of the subject.",
  ],
  // Distinguish a missing umlaut in a conditional from a passive verb.
  conditionalReport: [
    "Für eine Vermutung mit Infinitiv passt hier der Konjunktiv II von werden.",
    "برای بیان نظر احتمالی همراه با مصدر، اینجا از شکل التزامی دوم فعل werden استفاده کن.",
    "To express a possibility with an infinitive, use the Konjunktiv II form of werden here.",
  ],
  modalInfinitive: [
    "Das Modalverb trägt die Personalendung. Das zweite Verb steht im Infinitiv.",
    "فعل وجهی صرف می‌شود و فعل دوم به شکل مصدر می‌آید.",
    "Conjugate the modal verb and use the infinitive of the second verb.",
  ],
  movementPerfect: [
    "Für diese Bewegung zu einem Ziel bildet man das Perfekt mit sein.",
    "برای این حرکت به سوی مقصد، زمان پرفکت را با sein بساز.",
    "For this movement towards a destination, form the Perfekt with sein.",
  ],
  participlePerfect: [
    "Hier folgt auf das Hilfsverb das Partizip II des Vollverbs.",
    "در این ساخت پرفکت پس از فعل کمکی از شکل سوم فعل اصلی استفاده کن.",
    "The auxiliary verb takes the past participle (Partizip II) of the main verb here.",
  ],
} as const;

// Keep tense and mood separate. A matched finite form selects one
// paradigm. Only the subject's person and number may change within it.
const forms = new Map<string, Verb>();
const modal = new Set<string>();
function register(verb: Verb, isModal = false) {
  if (isModal) modal.add(verb.lemma);
  for (const word of verb.forms) forms.set(word, verb);
}
for (const v of verbs.de) register(v);
for (const v of modals.de) register(v, true);
function paradigm(line: string, isModal = false) {
  const [lemma, ...words] = line.split(" ");
  register({ lemma: lemma!, forms: words }, isModal);
}
for (const line of [
  "sein bin bist ist sind seid",
  "war war warst war waren wart",
  "wäre wäre wärst wäre wären wärt",
  "haben habe hast hat haben habt",
  "hatte hatte hattest hatte hatten hattet",
  "hätte hätte hättest hätte hätten hättet",
  "werden werde wirst wird werden werdet",
  "wurde wurde wurdest wurde wurden wurdet",
  "wissen weiß weißt weiß wissen wisst",
  "dauern dauere dauerst dauert dauern dauert",
  "öffnen öffne öffnest öffnet öffnen öffnet",
  "geben gebe gibst gibt geben gebt",
  "sprechen spreche sprichst spricht sprechen sprecht",
  "fahren fahre fährst fährt fahren fahrt",
  "sehen sehe siehst sieht sehen seht",
  "nehmen nehme nimmst nimmt nehmen nehmt",
  "treffen treffe triffst trifft treffen trefft",
  "schlafen schlafe schläfst schläft schlafen schlaft",
  "laufen laufe läufst läuft laufen lauft",
  "essen esse isst isst essen esst",
  "tragen trage trägst trägt tragen tragt",
  "regnen regne regnest regnet regnen regnet",
  "klingeln klingle klingelst klingelt klingeln klingelt",
])
  paradigm(line);
for (const past of [
  "konnte",
  "musste",
  "durfte",
  "wollte",
  "sollte",
  "würde",
  "müsste",
  "dürfte",
])
  register(
    { lemma: past, forms: [past, past + "st", past, past + "n", past + "t"] },
    true,
  );
// Include verbs used with the longer quantified and relative subjects
// below. Reuse an existing irregular conjugation whenever one is known.
// Omit meinen because the finite form meine also introduces a noun.
for (const lemma of "liegen freuen funktionieren besuchen danken antworten brauchen passen sagen stehen warten kommen lernen machen suchen spielen arbeiten wohnen studieren gehen bleiben beginnen zahlen bezahlen erzählen reisen kaufen holen kochen hören wünschen bekommen glauben denken stellen bestellen lachen leben fehlen sparen dienen teilen verdienen verstehen betonen zeigen scheinen kosten bieten sitzen unterstützen".split(
  " ",
)) {
  if (forms.has(lemma)) continue;
  const root = lemma.slice(0, -2),
    stem = /[dt]$/u.test(root) ? root + "e" : root;
  register({
    lemma,
    forms: [
      root + "e",
      stem + (/[ßszx]$/u.test(stem) ? "t" : "st"),
      stem + "t",
      lemma,
      stem + "t",
    ],
  });
}
const plural = new Set(
  "Eltern Kinder Leute Kollegen Kolleginnen Freunde Freundinnen Schüler Schülerinnen Gäste Lehrerinnen Studenten Studentinnen Nachbarn Züge Busse Wohnungen Briefe Pakete Kurse Mitarbeiterinnen Familien Häuser Bücher Autos Preise Kosten Unterlagen Geschwister Großeltern".split(
    " ",
  ),
);
const singular = new Set(
  "Mutter Vater Schwester Bruder Tochter Sohn Mann Frau Kind Familie Kollege Kollegin Freund Freundin Nachbar Nachbarin Schüler Schülerin Lehrer Lehrerin Student Studentin Gast Arzt Ärztin Chef Chefin Kunde Kundin Mädchen Junge Hund Bus Zug Kurs Schule Sprachkurs Prüfung Anmeldung Computer Drucker Telefon Schlüssel Fahrrad Wohnung Zimmer Haus Hotel Termin Rechnung Karte Brief Problem Fehler Frage Antwort Stelle Job Arbeit Unterricht Paket Umzug Dienstplan Auto Reise Plan Wetter Fenster Küche Laden Supermarkt Wochenende Bahn Stadt".split(
    " ",
  ),
);
const determiner =
  /^(?:der|die|das|ein|eine|mein|meine|dein|deine|sein|seine|ihr|ihre|unser|unsere|euer|eure|dieser|diese|dieses)$/iu;
// Academic and workplace subjects often appear with a quantity instead of
// an article. Keep singular and plural inventories separate, and never
// infer number by treating an unfamiliar ending as a plural suffix.
// Exclude invariant forms such as Unternehmen and Arbeitgeber. They are
// equally common as singular nouns, including in complex subjects.
for (const noun of "Frauen Männer Menschen Schulen Universitäten Hochschulen Arbeitsplätze Berufe Aufgaben Entscheidungen Firmen Absolventen Länder Studien Gruppen Gründe Möglichkeiten Rechte Probleme Beispiele Situationen Städte Fragen Antworten Vorteile Nachteile Ergebnisse Prüfungen Lösungen".split(
  " ",
))
  plural.add(noun);
for (const noun of "Ausbildung Bildung Universität Hochschule Beruf Arbeitsplatz Arbeit Gesellschaft Entscheidung Situation Möglichkeit Zukunft Frage Antwort Leben Welt Sprache Bedeutung Entwicklung Regierung Forschung Prüfung Bevölkerung Grund Lösung Gewinn Ergebnis Wert Gesetz Abschluss Staat Wirtschaft Mensch Fahrer".split(
  " ",
))
  singular.add(noun);
const quantity =
  /^(?:beide|alle|viele|manche|mehrere|einige|zahlreiche|wenige|einzelne|unterschiedliche)$/u;
type Token = { value: string; start: number };
type Subject = {
  person: Person | undefined;
  next: number;
  nominal: boolean;
  impersonal: boolean;
};
function readSubject(
  words: Token[],
  at: number,
  verbFirst = false,
): Subject | undefined {
  const original = words[at]?.value;
  if (!original) return;
  const token = original.toLowerCase();
  // Standalone "viele" is plural only if it heads a finite clause. In
  // "viele neue Ideen", it is the noun that would need to be identified.
  if (quantity.test(token)) {
    const next = words[at + 1]?.value;
    if (next && plural.has(next))
      return { person: 3, next: at + 2, nominal: true, impersonal: false };
    if (
      next &&
      forms.has(next) &&
      /^(?:beide|alle|viele|manche|mehrere|einige|wenige)$/u.test(token)
    )
      return { person: 3, next: at + 1, nominal: true, impersonal: false };
    return;
  }
  if (determiner.test(token)) {
    const index =
      at +
      1 +
      Number(
        /^(?:beiden|zwei|neuen|neue|kleine|ältere|älteren|kleinen|große|großen)$/u.test(
          words[at + 1]?.value ?? "",
        ),
      );
    const noun = words[index]?.value;
    if (noun && (plural.has(noun) || singular.has(noun))) {
      // These nouns keep their singular form in the plural. Require an
      // explicit number cue rather than treating every Mädchen as singular.
      // Der Fehler and die Fehler also share a spelling. A passive
      // modal still agrees with this subject, even after werden.
      const invariant =
        /^(?:Lehrer|Schüler|Schlüssel|Computer|Drucker|Mädchen|Zimmer|Fenster|Fehler)$/u.test(
          noun,
        );
      const count = invariant
        ? /^(?:die|meine|deine|seine|ihre|unsere|eure|diese)$/u.test(token)
          ? 3
          : 2
        : plural.has(noun)
          ? 3
          : 2;
      return {
        person: count,
        next: index + 1,
        nominal: true,
        impersonal: false,
      };
    }
  }
  const possible = subjectPerson(token, "de");
  if (!possible && !/^(?:niemand|man|jemand)$/u.test(token)) return;
  const person =
    token === "sie"
      ? original === "Sie" && at > 0
        ? 3
        : undefined
      : token === "ihr" && !verbFirst
        ? undefined
        : (possible?.[0] ?? 2);
  return { person, next: at + 1, nominal: false, impersonal: token === "es" };
}
type Add = (
  token: Token,
  replacement: string,
  id: keyof typeof messages,
) => void;
const wrongParticiple = new Map(
  "bekommt:bekommen vergesst:vergessen vergesstet:vergessen gekommt:gekommen gefahrt:gefahren geschreibt:geschrieben geschreibtet:geschrieben gedauern:gedauert gegeht:gegangen gelauft:gelaufen getrinkt:getrunken geschlaft:geschlafen gefindet:gefunden gefliegt:geflogen genimmt:genommen gegebt:gegeben"
    .split(" ")
    .map((p) => p.split(":") as [string, string]),
);
const modalParticiple = new Map(
  "aufgestanden:aufstehen besucht:besuchen gemacht:machen gelesen:lesen gekauft:kaufen gesagt:sagen gegangen:gehen gefahren:fahren geschrieben:schreiben gebucht:buchen bestellt:bestellen geschickt:schicken bezahlt:bezahlen beantwortet:beantworten"
    .split(" ")
    .map((p) => p.split(":") as [string, string]),
);
function travelAuxiliary(lemma: string, rest: string[], participle: string) {
  if (!["haben", "hatte", "hätte"].includes(lemma)) return;
  const motion = /^(?:gekommen|gegangen|zurückgekommen)$/u.test(participle);
  const trip =
    participle === "gefahren" &&
    /^(?:(?:am \p{Lu}\p{Ll}+|heute|gestern|früh|spät|letzte Woche|schon|einmal|zweimal|noch|nicht|allein|zusammen|wieder) )*(?:mit (?:dem|der|das|den|die|einem|einer|meinem|meiner|unserem|unserer) \p{Lu}[\p{L}-]+ )?(?:nach|zur|zum|ins|in die|in den|zu) \p{Lu}[\p{L}-]+$/u.test(
      rest.join(" "),
    );
  if (motion || trip)
    return lemma === "haben" ? "sind" : lemma === "hatte" ? "waren" : "wären";
}

const durationNoun = /^(?:Stunde|Stunden|Woche|Wochen|Monate|Jahre|Tage)$/u;
function competingSubject(lemma: string, rest: string[]) {
  // In "die Fehler hat niemand gesehen" the fronted plural is an
  // object. A later nominative pronoun can govern the finite verb even
  // after intervening adverbs or in a subordinate clause.
  if (
    rest.some((word) =>
      /^(?:niemand|jemand|irgendjemand|keiner|jeder|man|einer|irgendeiner|mancher)$/u.test(
        word,
      ),
    )
  )
    return true;
  // Even an apparent intransitive can be the first part of a separable
  // verb, as in "Die Kinder geht das nichts an".
  if (/^(?:ich|du|er|sie|es|wir|ihr|Sie|man|der|die|das)$/u.test(rest[0] ?? ""))
    return true;
  if (
    /^(?:dauern|wohnen|sein|bleiben|kommen|arbeiten|beginnen|fahren|enden|gehen)$/u.test(
      lemma,
    )
  )
    return false;
  // A copular complement with its own determiner may carry the number
  // of the predicate ("ein Problem ... die Kosten sein könnten").
  if (
    modal.has(lemma) &&
    rest.at(-1) === "sein" &&
    rest.some((word) => determiner.test(word))
  )
    return true;
  if (modal.has(lemma) && /^(?:werden|wird|sein)$/u.test(rest.at(-1) ?? ""))
    return false;
  return rest.some((word, i) => {
    if (/^(?:ich|du|er|sie|es|wir|ihr|Sie|man)$/u.test(word)) return true;
    if (durationNoun.test(word) || durationNoun.test(rest[i + 1] ?? ""))
      return false;
    if (
      /^(?:Verspätung|Zeit|Angst|Hunger|Durst|Glück|Recht|Lust|Stress)$/u.test(
        word,
      )
    )
      return false;
    if (
      // Like mit, ohne governs an object, not another possible subject.
      /^(?:am|im|zum|zur|in|aus|mit|ohne|bei|nach|an|für|vor|auf|um|von|dem|den|einem|einen)$/u.test(
        rest[i - 1] ?? "",
      )
    )
      return false;
    return (
      determiner.test(word) ||
      /^(?:alle|viele|einige|beide|mehrere|zwei|drei)$/u.test(word) ||
      /^\p{Lu}/u.test(word)
    );
  });
}
const subordinator =
  /^(?:weil|obwohl|wenn|als|ob|dass|bevor|nachdem|sobald|falls|während|damit|wo|was|wann|warum|wie|welche|welcher|welches|der|die|das)$/iu;
const prefield =
  /^(?:gestern|heute|morgen|jetzt|damals|früher|inzwischen|deshalb|trotzdem|dann|danach|vielleicht|leider|schon|hier|dort|warum|wann|wo|wohin|wie)$/iu;
function checkClause(
  words: Token[],
  add: Add,
  antecedent?: Subject,
  relativeHead?: Subject,
  // A following dass clause supports a reporting verb in the conditional.
  reportsProposition = false,
) {
  // An intervening relative clause can leave just the finite verb in
  // the last segment. A single word elsewhere is insufficient evidence.
  if (words.length < (antecedent ? 1 : 2) || words.length > 48) return;
  let at = 0;
  const first = words[0]!.value;
  if (/^(?:und|aber|oder|denn|sondern)$/iu.test(first)) at++;
  const probe = words[at]?.value ?? "";
  const wh = /^(?:wann|wo|warum|wie|wohin)$/iu.test(probe);
  const question = wh && forms.has(words[at + 1]?.value ?? "");
  // A lower-case article just after a comma may actually introduce a
  // relative clause. Its object, e.g. "Arbeit", cannot govern suchen.
  if (
    /^(?:der|die|das)$/u.test(probe) &&
    at === 0 &&
    readSubject(words, at)?.nominal
  )
    return;
  const dependent =
    subordinator.test(probe) &&
    !question &&
    (!determiner.test(probe) ||
      (!readSubject(words, at)?.nominal && probe === probe.toLowerCase()));
  if (dependent) {
    at++;
    if (/^welch/iu.test(probe) && /^\p{Lu}/u.test(words[at]?.value ?? "")) at++;
  } else if (prefield.test(probe)) at++;
  else if (
    /^(?:am|im|zum|in)$/iu.test(probe) &&
    /^\p{Lu}/u.test(words[at + 1]?.value ?? "")
  )
    at += 2;
  const verbFirst =
    !dependent && forms.has(words[at]?.value.toLowerCase() ?? "");
  const subj =
    antecedent ??
    relativeHead ??
    readSubject(words, at + Number(verbFirst), verbFirst);
  if (!subj) return;
  // A relative pronoun can itself be the subject. In "die das Fenster
  // geöffnet haben" the following noun phrase cannot decide agreement.
  if (
    !relativeHead &&
    dependent &&
    subj.nominal &&
    /^(?:der|die|das|was|welche|welcher|welches)$/iu.test(probe)
  )
    return;
  const verbAt = antecedent
    ? 0
    : verbFirst
      ? at
      : dependent
        ? words.length - 1
        : subj.next;
  if (!antecedent && verbAt < subj.next && !verbFirst) return;
  const token = words[verbAt];
  if (!token) return;
  // Missing punctuation after a free relative does not license a
  // second agreement change on the following matrix verb.
  if (
    dependent &&
    token.value === "ist" &&
    freeRelativeEnd(words.map((w) => w.value).join(" "))
  )
    return;
  const form = token.value.toLowerCase();
  if (token.value !== form && verbAt !== 0) return;
  // "damit es fünfzig sind": sein agrees with the plural after es.
  if (
    dependent &&
    /^(?:sind|waren|wären|seien)$/u.test(form) &&
    words.slice(0, 3).some((word) => word.value === "es")
  )
    return;
  const verb = forms.get(form);
  if (!verb) return;
  const tail = words
    .slice(verbFirst && !antecedent ? subj.next : verbAt + 1)
    .map((w) => w.value);
  const rest = dependent
    ? words.slice(subj.next, verbAt).map((w) => w.value)
    : tail;
  // In a subordinate clause such as "dass du hättest bleiben können"
  // the earlier auxiliary already carries agreement. A final modal in
  // a complete double infinitive must not become a second finite verb.
  if (
    dependent &&
    modal.has(form) &&
    /^(?:[a-zäöüß]+(?:en|ern|eln)|sein|tun)$/u.test(rest.at(-1) ?? "") &&
    rest
      .slice(0, -1)
      .some((w) =>
        /^(?:habe|hast|hat|haben|habt|hatte|hattest|hattet|hatten|hätte|hättest|hätten|hättet|werde|wirst|wird|werden|werdet|würde|würdest|würden|würdet)$/u.test(
          w,
        ),
      )
  )
    return;
  // An isolated noun phrase followed by a transitive infinitive is
  // also a normal task label ("eine Sprache lernen"). Without another
  // clause element, its object gives no evidence for finite agreement.
  if (
    subj.nominal &&
    !dependent &&
    !antecedent &&
    !relativeHead &&
    !verbFirst &&
    !tail.length &&
    verb.lemma === form &&
    /^(?:lernen|besuchen|suchen|finden|lesen|kaufen|verstehen|lösen|teilen|unterstützen|nehmen|treffen|essen|sehen|tragen|öffnen|machen|bezahlen|ändern|benutzen|schreiben|erklären|bekommen|brauchen|beantworten|erreichen|schließen|geben|wählen|kennen|verlassen|holen|planen|bauen|erledigen|hören|sprechen)$/u.test(
      form,
    )
  )
    return;
  // A noun before an intervening relative clause is not necessarily the
  // main subject. Recheck the rest of the main clause for another actor.
  // A count of languages after sprechen is an object, not such an actor.
  const languageObject =
    antecedent &&
    verb.lemma === "sprechen" &&
    /^(?:auch |schon |fließend )?(?:(?:zwei|drei|vier|fünf|mehrere|viele) (?:Fremd)?[sS]prachen|Deutsch|Englisch|Spanisch|Französisch|Italienisch|Persisch)$/u.test(
      rest.join(" "),
    );
  // An object at the front of a main clause can look exactly like a subject.
  // Preserve e.g. "Die Kinder kennt er" and impersonal "Es sind drei ...".
  if (
    subj.nominal &&
    ((!languageObject && competingSubject(verb.lemma, rest)) ||
      (/en$/u.test(form) &&
        tail.some((w, i) => w === "zu" && /en$/u.test(tail[i + 1] ?? ""))) ||
      (verbFirst && !antecedent))
  )
    return;
  if (subj.impersonal && !dependent && verb.lemma !== "geben") return;
  if (
    subj.impersonal &&
    dependent &&
    !/^(?:regnen|sein|haben|werden|geben|funktionieren|klingeln|dauern)$/u.test(
      verb.lemma,
    )
  )
    return;
  if (
    subj.impersonal &&
    dependent &&
    ["sein", "werden", "haben"].includes(verb.lemma) &&
    rest.some((w) => /^\p{Lu}/u.test(w))
  )
    return;
  if (
    dependent &&
    rest.some(
      (w) =>
        modal.has(forms.get(w)?.lemma ?? "") ||
        /^(?:hat|hast|habe|hätte|ist|bin|wird|sind)$/u.test(w),
    )
  )
    return;
  // "als ich mich entschloss in ihr Land zu fahren": the clause ends in an
  // infinitive group, so its last word is not the finite verb.
  if (dependent && verb.lemma === form && rest.at(-1) === "zu") return;
  const last = rest.at(-1),
    person = subj.person;
  // Inverted ihr is also the dative pronoun. Keep it ambiguous unless
  // the existing finite form confirms a second-person plural reading.
  if (person === 4 && verb.forms[4] !== form) return;
  const joined = rest.some(
    (w) =>
      (!dependent && w === "da") ||
      /^(?:und|oder|aber|weil|wenn|dass|obwohl|bevor|sobald|nachdem|ob)$/u.test(
        w,
      ),
  );
  // The head alone cannot establish the number of a coordinated subject.
  if (dependent && joined) return;
  const beforeLast = rest.slice(0, -1);
  const capital = (replacement: string) =>
    form === token.value
      ? replacement
      : replacement[0]!.toUpperCase() + replacement.slice(1);
  // A reporting infinitive cannot complete a passive with wurden. Require
  // a clear complement before choosing the conditional over a participle.
  if (
    verb.lemma === "wurde" &&
    /^(?:sagen|meinen|denken|glauben|behaupten|vermuten|erwarten|hoffen|vorschlagen)$/u.test(
      last ?? "",
    )
  ) {
    if (
      reportsProposition &&
      !joined &&
      !beforeLast.length &&
      person !== undefined
    )
      add(
        token,
        capital(forms.get("würde")!.forms[person]!),
        "conditionalReport",
      );
    return;
  }
  const participle = last && (wrongParticiple.get(last) ?? last);
  const moved =
    !joined &&
    participle &&
    travelAuxiliary(verb.lemma, beforeLast, participle);
  const chosen = moved ? forms.get(moved)! : verb;
  // Keep reported speech in Konjunktiv I, including "er habe".
  const reported =
    person === 2 &&
    form.endsWith("e") &&
    verb.forms[0] === form &&
    verb.forms[2] !== form;
  if (person !== undefined && !reported && chosen.forms[person] !== form) {
    add(
      token,
      capital(chosen.forms[person]!),
      moved ? "movementPerfect" : "finiteAgreement",
    );
  }
  if (!last || !participle || joined) return;
  const lastToken = words[dependent ? verbAt - 1 : words.length - 1]!;
  if (
    /^(?:haben|hatte|hätte|sein|war|wäre)$/u.test(verb.lemma) &&
    last !== participle
  ) {
    add(lastToken, participle, "participlePerfect");
  } else if (modal.has(verb.lemma)) {
    // An existing auxiliary may already complete the modal construction.
    // Replacing a trailing finite verb would leave two infinitives in error.
    if (
      beforeLast.some(
        (w) => forms.has(w) || /^(?:zu|sein|gewesen|worden|geworden)$/u.test(w),
      )
    )
      return;
    const target = modalParticiple.get(last) ?? forms.get(last)?.lemma;
    if (
      !target ||
      target === last ||
      !/(?:en|ern|eln)$/u.test(target) ||
      modal.has(target)
    )
      return;
    if (target === "werden" && last !== "wird") return;
    if (
      (last === "bezahlt" || last === "beantwortet") &&
      !beforeLast.some((w) =>
        /^(?:die|den|das|eine?|einen|ihn|sie|es|meine|unsere)$/u.test(w),
      )
    )
      return;
    add(lastToken, target, "modalInfinitive");
  }
}
// Recognize real inflected modal forms, not arbitrary ue / oe sequences.
// In particular, keep the difference between konnte and könnte intact.
const oldModal = new Map([
  ["muß", "muss"],
  ["mußt", "musst"],
  ["mußte", "musste"],
  ["mußtest", "musstest"],
  ["mußten", "mussten"],
  ["mußtet", "musstet"],
  ["müss", "muss"],
  ["mussen", "müssen"],
  ["konnen", "können"],
  ["durfen", "dürfen"],
  ["wirdt", "wird"],
]);
const asciiModal = new Map<string, string>();
for (const [form, v] of forms) {
  if (modal.has(v.lemma) && /[öü]/u.test(form))
    asciiModal.set(form.replace("ö", "oe").replace("ü", "ue"), form);
}

export function germanAgreementReview(
  text: string,
  support: Language,
): WritingIssue[] {
  const result: WritingIssue[] = [];
  const add: Add = (token, replacement, id) => {
    if (token.value === replacement) return;
    result.push({
      start: token.start,
      end: token.start + token.value.length,
      original: token.value,
      replacement,
      ruleId: id,
      message: messages[id][messageIndex[support]],
    });
  };
  for (const s of text.matchAll(/[^.!?;\n\r:]+/gu)) {
    const raw = s[0];
    if (raw.length > 450 || /["«»„“]/u.test(raw)) continue;
    // A writer limited to an ASCII keyboard may intentionally spell ö as
    // oe. Only normalize that notation alongside an actual umlaut.
    const mixed = /[äöüÄÖÜ]/u.test(raw);
    const pieces = [...raw.matchAll(/[^,]+/gu)].map((m) =>
      [...m[0].matchAll(/\p{L}+(?:-\p{L}+)?/gu)].map((t) => ({
        start: s.index! + m.index! + t.index!,
        value: t[0],
      })),
    );
    for (const [i, piece] of pieces.entries()) {
      // Resolve canonical verb forms before checking agreement. Spelling
      // and agreement on the same token are presented as one replacement.
      const normalized = piece.map((t, index) => {
        const key = t.value.toLowerCase();
        const corrected =
          oldModal.get(key) ?? (mixed ? asciiModal.get(key) : undefined);
        if (!corrected || piece.length < 2 || (index > 0 && key !== t.value))
          return t;
        if (index === 0 && !readSubject(piece, 1, true)) return t;
        if (
          index > 0 &&
          !piece.some(
            (w) =>
              /^(?:ich|du|er|sie|es|wir|ihr|man|jemand|niemand)$/iu.test(
                w.value,
              ) || /^(?:[a-zäöüß]+(?:en|ern|eln)|sein)$/u.test(w.value),
          )
        )
          return t;
        return {
          ...t,
          value:
            key === t.value
              ? corrected
              : corrected[0]!.toUpperCase() + corrected.slice(1),
        };
      });
      // A coordinated infinitive can share a modal in the following
      // segment. The first infinitive is not a finite agreement target.
      if (
        subordinator.test(piece[0]?.value ?? "") &&
        /(?:en|ern|eln)$/u.test(piece.at(-1)?.value ?? "") &&
        /^(?:und|aber|oder|sondern|dann|danach|später|auch|anschließend)$/iu.test(
          pieces[i + 1]?.[0]?.value ?? "",
        )
      )
        continue;
      // "wie man ein Verb nehmen, es halbieren und verteilen kann": a later
      // segment supplies the modal shared by this infinitive.
      if (
        subordinator.test(piece[0]?.value ?? "") &&
        /(?:en|ern|eln)$/u.test(piece.at(-1)?.value ?? "") &&
        pieces.slice(i + 1).some((later) => {
          const [infinitive, shared] = later.slice(-2);
          return (
            !subordinator.test(later[0]?.value ?? "") &&
            /(?:en|ern|eln)$/u.test(infinitive?.value ?? "") &&
            modal.has(forms.get(shared?.value ?? "")?.lemma ?? "")
          );
        })
      )
        continue;
      let antecedent: Subject | undefined;
      if (
        i === 2 &&
        /^(?:der|die|das|dem|den|auf|mit|für|von|über)$/u.test(
          pieces[1]?.[0]?.value ?? "",
        )
      ) {
        const np = readSubject(pieces[0]!, 0);
        if (np?.nominal && np.next === pieces[0]?.length) antecedent = np;
      }
      // Only a complete preceding noun phrase can supply number to a
      // subject relative. Never reinterpret an overt subject as an object.
      let relativeHead: Subject | undefined;
      if (
        i === 1 &&
        pieces.length >= 3 &&
        /^(?:der|die|das)$/u.test(piece[0]?.value ?? "") &&
        /^(?:hier|dort|gestern|heute|immer|früher|in|am|im|aus|bei|seit|zu|gerade|schon|noch|nicht|arbeiten|wohnen)$/u.test(
          piece[1]?.value ?? "",
        )
      ) {
        const np = readSubject(pieces[0]!, 0);
        if (
          np?.nominal &&
          np.next === pieces[0]!.length &&
          (np.person !== 3 || piece[0]?.value === "die")
        )
          relativeHead = { ...np, next: 1 };
      }
      const handled = new Set<number>();
      checkClause(
        normalized,
        (token, replacement, id) => {
          const index = normalized.indexOf(token);
          const original = piece[index]!;
          handled.add(original.start);
          // A misspelled modal after an infinitive may be part of a
          // perfect or future missing its auxiliary. Avoid guessing both
          // tense and spelling from the apparent subject alone.
          if (
            id === "finiteAgreement" &&
            token !== original &&
            index === piece.length - 1 &&
            /^(?:müssen|können|dürfen)$/u.test(token.value) &&
            /^(?:[a-zäöüß]+(?:en|ern|eln)|sein)$/u.test(
              piece[index - 1]?.value ?? "",
            )
          )
            return;
          add(original, replacement, id);
        },
        antecedent,
        relativeHead,
        // Keep the complement in its own clause for independent review.
        pieces[i + 1]?.[0]?.value === "dass",
      );
      normalized.forEach((token, index) => {
        if (token !== piece[index] && !handled.has(token.start))
          add(piece[index]!, token.value, "modalSpelling");
      });
    }
  }
  return result;
}
