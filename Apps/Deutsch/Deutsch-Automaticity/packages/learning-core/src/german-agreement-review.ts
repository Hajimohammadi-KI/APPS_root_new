// A complete relative clause can be the subject of the next verb.
import { freeRelativeEnd } from "./advanced-german-clauses";
import { nounGender, onlyPlural } from "./german-noun-review";
import { genderOfNoun, onlyNumber } from "./german-noun-group";
import {
  feminineNoun,
  keepsForm,
  personWord,
  pluralNoun,
} from "./german-subjects";
import { germanVerbForms } from "./german-verb-table";
import { receives } from "./german-word-roles";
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
  modalUmlaut: [
    "Im Infinitiv und im Plural haben müssen, können, dürfen und mögen einen Umlaut, im Singular Präsens nicht: ich muss, wir müssen.",
    "müssen، können، dürfen و mögen در مصدر و در جمع زمان حال اوملاوت دارند، اما در مفرد زمان حال نه: ich muss, wir müssen.",
    "müssen, können, dürfen and mögen have an umlaut in the infinitive and in the plural of the present tense, but not in the present singular: ich muss, wir müssen.",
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
  "fallen falle fällst fällt fallen fallt",
  "fangen fange fängst fängt fangen fangt",
  "halten halte hältst hält halten haltet",
  "brechen breche brichst bricht brechen brecht",
  "vergessen vergesse vergisst vergisst vergessen vergesst",
  "verlassen verlasse verlässt verlässt verlassen verlasst",
  "waschen wasche wäschst wäscht waschen wascht",
  "werfen werfe wirfst wirft werfen werft",
  "sterben sterbe stirbst stirbt sterben sterbt",
  "schlagen schlage schlägst schlägt schlagen schlagt",
  "wachsen wachse wächst wächst wachsen wachst",
  "empfehlen empfehle empfiehlst empfiehlt empfehlen empfehlt",
  "helfen helfe hilfst hilft helfen helft",
  "feiern feiere feierst feiert feiern feiert",
  "wechseln wechsle wechselst wechselt wechseln wechselt",
  "lächeln lächle lächelst lächelt lächeln lächelt",
  "sammeln sammle sammelst sammelt sammeln sammelt",
  "wandern wandere wanderst wandert wandern wandert",
  "klettern klettere kletterst klettert klettern klettert",
  "rechnen rechne rechnest rechnet rechnen rechnet",
  "zeichnen zeichne zeichnest zeichnet zeichnen zeichnet",
  "atmen atme atmest atmet atmen atmet",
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
for (const lemma of "liegen freuen funktionieren besuchen danken antworten brauchen passen sagen stehen warten kommen lernen machen suchen spielen arbeiten wohnen studieren gehen bleiben beginnen zahlen bezahlen erzählen reisen kaufen holen kochen hören wünschen bekommen glauben denken stellen bestellen lachen leben fehlen fragen benutzen bringen duschen fliegen frühstücken fühlen gewinnen hassen heiraten heißen hoffen kennen legen leihen lieben malen mieten planen putzen reden rennen rufen schenken schließen schneiden schwimmen singen tanzen trinken üben verkaufen verlieren versuchen weinen ziehen telefonieren reparieren probieren fotografieren interessieren informieren organisieren trainieren gratulieren passieren reservieren kontrollieren korrigieren sparen dienen teilen verdienen verstehen betonen zeigen scheinen kosten bieten sitzen unterstützen".split(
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
    // "Die Blumen ist rot": a listed plural behind die or meine is several.
    if (
      noun &&
      /^\p{Lu}/u.test(noun) &&
      !plural.has(noun) &&
      onlyPlural(noun) &&
      /^(?:die|diese|meine|deine|seine|unsere|eure)$/u.test(token)
    )
      return { person: 3, next: index + 1, nominal: true, impersonal: false };
    if (noun && (plural.has(noun) || singular.has(noun))) {
      // These nouns keep their singular form in the plural. Require an
      // explicit number cue rather than treating every Mädchen as singular.
      // Der Fehler and die Fehler also share a spelling. A passive
      // modal still agrees with this subject, even after werden.
      const invariant = keepsForm(noun);
      // der Kurse, ein Kinder: no subject. The number stays open.
      if (
        !invariant &&
        plural.has(noun) &&
        /^(?:der|dieser|das|dieses|ein|mein|dein|sein|unser|euer)$/u.test(token)
      )
        return;
      // "Die Rechte hat gewonnen": the right, not several rights.
      if (noun === "Rechte") return;
      // "Ihr Leute müsst kommen": ihr addresses them. With a possessive the
      // plural would be ihre, so the number and the person stay open.
      if (token === "ihr" && (invariant || plural.has(noun))) return;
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
function competingSubject(lemma: string, rest: string[], person = false) {
  // "Die Frau, die hier wohnt, haben zwei Kinder": children do not have a
  // woman, so the first noun stays the subject.
  if (
    person &&
    lemma === "haben" &&
    /^(?:(?:schon|auch|nur|noch|jetzt) )?(?:zwei|drei|vier|fünf|sechs|viele|mehrere|keine|einen?|eine) (?:\p{Ll}+en? )?(?:Kind|Kinder|Sohn|Söhne|Tochter|Töchter|Bruder|Brüder|Schwester|Schwestern|Geschwister|Hund|Hunde|Katze|Katzen|Auto|Autos|Haus|Häuser|Wohnung|Wohnungen|Job|Jobs|Beruf|Termin|Termine)$/u.test(
      rest.join(" "),
    )
  )
    return false;
  // "Meine Schwester kaufen drei Bücher": nor do books buy anything.
  if (
    person &&
    /^(?:kaufen|lesen|essen|trinken|schreiben|brauchen|bestellen|kochen|backen|suchen|bezahlen|verkaufen|mieten|haben)$/u.test(
      lemma,
    ) &&
    /^(?:(?:schon|auch|nur|noch|jetzt|heute|gern|gerne|oft|immer|jeden Tag|morgen) )*(?:(?:zwei|drei|vier|fünf|sechs|zehn|viele|mehrere|einige|keine|ein|einen|eine|die|das|den|ihre|seine|neue) )?(?:\p{Ll}+e[ns]? )?(?:Buch|Bücher|Zeitung|Zeitungen|Brief|Briefe|Brot|Brote|Apfel|Äpfel|Ei|Eier|Kuchen|Karten?|Fahrkarten?|Blumen?|Tisch|Tische|Stuhl|Stühle|Hefte?|Schuhe?|Kleid|Kleider|Hemd|Hemden|Geschenke?|Tassen?|Bananen?|Tomaten?|Kartoffeln?|Fotos?|Tickets?|Möbel|Lebensmittel|Getränke|Flaschen?|Taschen?|Computer|Fahrrad|Fahrräder|Wasser|Kaffee|Tee|Milch|Suppe|Fleisch|Gemüse|Obst|Reis|Pizza|Geld|Hilfe|Zeit|E-Mails?)$/u.test(
      rest.join(" "),
    )
  )
    return false;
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
/**
 * "Die Zukunft sind nur Gedanken", "Meine Familie sind mein Vater und ich": sein
 * takes its number from a plural behind it. "Mein Vater sind Lehrer" stays open
 * to correction, and so does "Das Haus sind zwei Jahre alt".
 */
function pluralPredicate(rest: readonly string[]) {
  let at = 0;
  while (
    /^(?:aber|allein|allerdings|also|auch|bloß|deshalb|eben|eigentlich|ganz|häufig|hauptsächlich|heute|immer|ja|jedoch|jetzt|leider|lediglich|meist|meistens|natürlich|nicht|nun|nur|oft|schon|selbst|übrigens|vielleicht|vielmehr|vor|allem|wohl|zumeist|zunächst)$/u.test(
      rest[at] ?? "",
    )
  )
    at++;
  const own = determiner.test(rest[at] ?? "");
  let noun = at;
  while (noun < rest.length && !/^\p{Lu}/u.test(rest[noun]!)) noun++;
  const head = rest[noun];
  if (
    !head ||
    rest
      .slice(at, noun)
      .some((w) =>
        /^(?:an|am|auf|aus|bei|beim|durch|für|gegen|im|in|mit|nach|neben|ohne|seit|über|um|unter|von|vom|vor|wegen|wie|zu|zum|zur|zwischen)$/u.test(
          w,
        ),
      )
  )
    return false;
  if (
    /^(?:alt|breit|entfernt|groß|her|hoch|jünger|lang|schwer|später|tief|weit|älter)$/u.test(
      rest[noun + 1] ?? "",
    )
  )
    return false;
  if (own && rest[noun + 1] === "und") return true;
  return (
    pluralNoun(head) ||
    (keepsForm(head) &&
      !/^(?:Arbeiter|Besucher|Fahrer|Künstler|Lehrer|Mitarbeiter|Schüler|Spieler|Verkäufer)$/u.test(
        head,
      ))
  );
}
const subordinator =
  /^(?:weil|obwohl|wenn|als|ob|dass|bevor|nachdem|sobald|falls|während|damit|wo|was|wann|warum|wie|welche|welcher|welches|der|die|das)$/iu;
const prefield =
  /^(?:gestern|heute|morgen|jetzt|damals|früher|inzwischen|deshalb|trotzdem|dann|danach|vielleicht|leider|schon|hier|dort|warum|wann|wo|wohin|wie)$/iu;
/** "… jemand …", "… Ihr Bruder …", "… Tom …": who does it stands further back. */
const laterNominative = (tail: readonly string[]) =>
  tail.some((w, i) => {
    if (/^(?:niemand|(?:irgend)?jemand|keiner|man)$/u.test(w)) return true;
    const next = tail[i + 1] ?? "";
    // "Hat Sie das überrascht?": a lone das in front of the last verb.
    if (/^(?:das|dies|etwas|alles|nichts)$/u.test(w))
      return (
        i + 1 >= tail.length ||
        (i + 2 >= tail.length && affects.test(tail[i + 1]!))
      );
    if (!/^\p{Lu}\p{Ll}+$/u.test(w) || next === "und") return false;
    const before = tail
      .slice(Math.max(0, i - 2), i)
      .reverse()
      .find((x) => !/^\p{Ll}+er?$/u.test(x) || articleForm.test(x));
    // der stands before a man, or before a woman in the dative.
    if (/^(?:der|dieser|jeder)$/u.test(before ?? ""))
      return !feminineNoun(w) && nounGender(w) !== "f" && !pluralNoun(w);
    if (/^(?:ein|kein|mein|dein|sein|[Ii]hr|unser|euer)$/u.test(before ?? ""))
      return nounGender(w) === "m" || personWord(w);
    return (
      personWord(w) &&
      !pluralNoun(w) &&
      !/^(?:Eltern|Großeltern|Kinder|Leute|Geschwister|Freunde|Männer|Frauen)$/u.test(
        w,
      ) &&
      (!before ||
        /^(?:die|das|(?:ein|kein|mein|dein|sein|[Ii]hr|unser|eur|dies|jed)e|dieses|jedes|(?!Ihre[mnrs])\p{Lu}\p{Ll}+)$/u.test(
          before,
        ) ||
        /^(?:schon|heute|gestern|auch|denn|eigentlich|wirklich|noch|nicht|immer|oft|bereits|vielleicht)$/u.test(
          before,
        ))
    );
  });
// What a thing or an event can do to somebody.
const affects =
  /^(?:be(?:drück|eindruck|einfluss|geister|lästig|ruhig|schäftig|unruhig)|enttäusch|erschreck|erschrock|er?freu|ge(?:ärger|freu|stör|wunder|tröst|rühr|troff|quäl|nervt)|ärger|freu|interessier|irritier|langweil|gelangweil|motivier|nerv|quäl|rühr|schockier|stör|treff|tröst|überrasch|überzeug|verletz|verärger|verunsicher|verwirr|wunder)\p{Ll}*$/u;
const articleForm =
  /^(?:der|dieser|jeder|die|(?:ein|kein|mein|dein|sein|[Ii]hr|unser|eur|dies|jed)e[mnrs]?|euer|unser)$/u;

function checkClause(
  words: Token[],
  add: Add,
  antecedent?: Subject,
  relativeHead?: Subject,
  headNoun?: string,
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
  // "die zu nutzen du verstehen solltest": the modal verb behind the infinitive
  // already agrees with du.
  if (
    !verbFirst &&
    verb.lemma === form &&
    verbAt === words.length - 2 &&
    /^(?:k[aö]nn(?:st|en|t)?|konnte(?:st|n|t)?|könnte(?:st|n|t)?|muss(?:t|te(?:st|n|t)?)?|müss(?:en|t|te(?:st|n|t)?)|will(?:st)?|woll(?:en|t|te(?:st|n|t)?)|soll(?:st|en|t|te(?:st|n|t)?)?|darf(?:st)?|d[uü]rf(?:en|t|te(?:st|n|t)?)|m[aö]g(?:st|en|t)?|m[oö]chte(?:st|n|t)?|w[iü]rde?(?:st|n|t)?|werden?|werdet)$/u.test(
      words.at(-1)!.value,
    )
  )
    return;
  if (
    dependent &&
    !antecedent &&
    !relativeHead &&
    /^(?:es|Sie|ihr)$/u.test(words[at]?.value ?? "")
  ) {
    const one = verb.forms[2] === form,
      many = verb.forms[3] === form;
    // "Leute, die es gesehen haben", "der Mann, der Sie gesehen hat": the
    // relative pronoun is the subject and the pronoun behind it the object.
    if (
      /^(?:der|die|das|was|wer|welche[rs]?)$/iu.test(probe) &&
      (one || (many && /^(?:die|welche)$/iu.test(probe)))
    )
      return;
    // "wenn Sie der Lehrer fragt": so is a later nominative.
    const later = words
      .slice(at + 1, verbAt)
      .map((w) => w.value)
      .join(" ");
    if (
      one &&
      /(?:^| )(?:(?:der|ein|kein|mein|dein|sein|ihr|unser|euer|dieser|jeder) (?:\p{Ll}+er? )?\p{Lu}\p{Ll}+|(?:die|eine|keine|meine|deine|seine|ihre|unsere|eure) (?:\p{Ll}+e )?(?:Mutter|Schwester|Tochter|Frau|Tante|Oma|Freundin|\p{Lu}\p{Ll}+erin|Chefin|Ärztin|Kollegin|Polizei|Firma)|niemand|jemand|keiner|jeder|einer|man)(?: |$)/u.test(
        later,
      )
    )
      return;
  }
  const tail = words
    .slice(verbFirst && !antecedent ? subj.next : verbAt + 1)
    .map((w) => w.value);
  // "Hat Sie schon jemand gefragt?", "Kann Sie Ihr Bruder abholen?": the verb
  // goes with a later nominative, and Sie is its object.
  if (
    verbFirst &&
    !antecedent &&
    !relativeHead &&
    words[at + 1]?.value === "Sie" &&
    verb.forms[2] === form &&
    // Nobody has a person: "Hat Sie ein Hund?" means einen Hund.
    (verb.lemma !== "haben" ||
      germanVerbForms(tail.at(-1) ?? "").some((r) => r[1] === "participle")) &&
    // "Interessiert Sie die Stelle?": the thing is the subject.
    (laterNominative(tail) ||
      (affects.test(form) &&
        !tail.includes("sich") &&
        tail.some((w) => /^\p{Lu}/u.test(w))))
  )
    return;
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
    // A verb without an object needs the noun as its subject.
    !/^(?:gehen|kommen|laufen|rennen|fahren|fliegen|schlafen|arbeiten|wohnen|leben|bleiben|warten|stehen|sitzen|liegen|lachen|weinen|spielen|haben|sein|werden|können|müssen|wollen|sollen|dürfen|helfen|funktionieren|passen|fehlen|passieren|antworten|kosten|beginnen|enden|studieren|kochen|singen|tanzen|schwimmen|reisen|sterben|fallen|steigen|sinken|wachsen|scheinen|regnen|dauern)$/u.test(
      form,
    )
  )
    return;
  // "Eine Wohnung mieten ist schwer": the whole group is the subject.
  if (
    subj.nominal &&
    !dependent &&
    !antecedent &&
    !relativeHead &&
    !verbFirst &&
    verb.lemma === form &&
    /n$/u.test(form) &&
    tail.some((w, i) => i < 4 && forms.get(w)?.forms[2] === w)
  )
    return;
  // "…, wo wir zurzeit leben kennt": the last verb closes an earlier clause.
  const held = dependent ? forms.get(rest.at(-1) ?? "") : undefined;
  if (
    held &&
    subj.person !== undefined &&
    held.forms[subj.person] === rest.at(-1) &&
    !modal.has(verb.lemma) &&
    !/^(?:haben|hatte|hätte|sein|war|wäre|werden|wurde|gehen|lassen|sehen|hören|helfen|lernen|bleiben)$/u.test(
      verb.lemma,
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
    ((!languageObject &&
      competingSubject(
        verb.lemma,
        rest,
        /^(?:Frau|Mann|Mutter|Vater|Schwester|Bruder|Freundin|Freund|Nachbarin|Nachbar|Kollegin|Kollege|Lehrerin|Lehrer|Chefin|Chef|Ärztin|Arzt|Studentin|Student|Tante|Onkel|Familie|Kind|Junge|Mädchen|Sohn|Tochter|Cousin|Cousine|Oma|Opa|Baby|Nachbarn?|Schüler|Schülerin|Verkäufer|Verkäuferin)$/u.test(
          headNoun ??
            (dependent || verbFirst ? "" : (words[subj.next - 1]?.value ?? "")),
        ),
      )) ||
      (/en$/u.test(form) &&
        tail.some((w, i) => w === "zu" && /en$/u.test(tail[i + 1] ?? ""))) ||
      (verbFirst && !antecedent))
  )
    return;
  if (subj.impersonal && !dependent && verb.lemma !== "geben") return;
  // "Es geben sich alle Mühe", "Es geben uns viele Leute recht": es only
  // fills the first place, and the subject follows.
  if (
    subj.impersonal &&
    !dependent &&
    /^(?:sich|mir|dir|ihm|ihr|uns|euch|ihnen|Ihnen)$/u.test(rest[0] ?? "")
  )
    return;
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
        /^(?:hat|hast|habe|hätte|ist|bin|wird|sind|mag|magst|mögen|möge|mochte(?:n|st|t)?)$/u.test(
          w,
        ),
    )
  )
    return;
  // "dass er sie nicht hatte kommen hören", "ob ich ihn begleiten werde
  // können": the clause has its finite verb, so the last word is an infinitive.
  if (
    dependent &&
    verb.lemma === form &&
    rest.some((w) =>
      /^(?:hab(?:e|en|t)|h[aä]tte(?:n|st|t)?|werde(?:n|t)?|wirst|würde(?:n|st|t)?)$/u.test(
        w,
      ),
    )
  )
    return;
  // "als ich mich entschloss in ihr Land zu fahren": the clause ends in an
  // infinitive group, so its last word is not the finite verb.
  if (dependent && verb.lemma === form && rest.at(-1) === "zu") return;
  const last = rest.at(-1),
    person = subj.person;
  // "das Land, wollen man lebt": the last word is already the finite verb
  // of man. The word in front is a slip for wo or wenn, not a modal verb.
  if (
    verbFirst &&
    modal.has(verb.lemma) &&
    person !== undefined &&
    verb.forms[person] !== form &&
    last &&
    last !== forms.get(last)?.lemma &&
    forms.get(last)?.forms[person] === last
  )
    return;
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
    !receives(rest) &&
    travelAuxiliary(verb.lemma, beforeLast, participle);
  const chosen = moved ? forms.get(moved)! : verb;
  // "…, weil ich meine Oma besucht": besuche, or besucht habe? Only the
  // writer knows which of the two is missing.
  if (
    dependent &&
    person !== undefined &&
    chosen.forms[person] !== form &&
    /t$/u.test(form) &&
    germanVerbForms(form).some((r) => r[1] === "participle")
  )
    return;
  // Keep reported speech in Konjunktiv I, including "er habe".
  const reported =
    person === 2 &&
    form.endsWith("e") &&
    verb.forms[0] === form &&
    verb.forms[2] !== form;
  if (person !== undefined && !reported && chosen.forms[person] !== form) {
    if (
      subj.nominal &&
      verb.lemma === "sein" &&
      verb.forms[3] === form &&
      pluralPredicate(rest)
    )
      return;
    // "Du wachst um sechs auf": wachen, not wachsen, and the form is right.
    const speaker = ["one", "du", "one", "many", "ihr"][person];
    if (
      !moved &&
      germanVerbForms(form).some(
        ([lemma, tense, number]) =>
          lemma !== chosen.lemma &&
          tense === "present" &&
          number === speaker &&
          (person !== 0 || form.endsWith("e")) &&
          (person !== 2 || !form.endsWith("e")),
      )
    )
      return;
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
    const target =
      modalParticiple.get(last) ??
      forms.get(last)?.lemma ??
      // Ich möchte einen Termin vereinbare
      (/e$/u.test(last)
        ? germanVerbForms(last).find(
            (r) => r[1] === "present" && r[2] === "one",
          )?.[0]
        : undefined);
    if (
      !target ||
      target === last ||
      !/(?:en|ern|eln)$/u.test(target) ||
      modal.has(target)
    )
      return;
    if (target === "werden" && last !== "wird") return;
    // "… sehen müssen, welche Vorteile es gibt" without its comma: the last
    // verb can belong to the question word.
    if (
      beforeLast.some((w) =>
        /^(?:welche[mnrs]?|was|wer|wen|wem|wie|wo|wohin|woher|warum|wann|weshalb|worüber|worauf|woran|womit|wofür)$/u.test(
          w,
        ),
      )
    )
      return;
    // "die ihr eine Ernte wollt": a noun behind its article is the object.
    if (
      /^\p{Lu}/u.test(lastToken.value) &&
      /^(?:d(?:as|e[mnrs]|ie)|(?:k?ein|mein|dein|sein|ihr|unser|eu(?:e)?r)\p{Ll}*|\p{Ll}+e[mnrs]?)$/u.test(
        beforeLast.at(-1) ?? "",
      )
    )
      return;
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

/**
 * "Mein Freund, die Kinder spielen, lachen und singen": die cannot point back
 * to Freund. The middle part is then a clause of its own and no relative one.
 */
function pointsBack(
  head: readonly Token[],
  several: boolean,
  clause: readonly Token[],
) {
  const at = /^(?:der|die|das|dem|den)$/u.test(clause[0]?.value ?? "") ? 0 : 1;
  const pronoun = clause[at]?.value ?? "";
  const article = head[0]!.value.toLowerCase();
  const fits = several
    ? /^(?:die|den|denen|deren)$/u
    : /e$/u.test(article)
      ? /^(?:die|der|deren)$/u
      : /^(?:das|dieses)$/u.test(article)
        ? /^(?:das|dem|dessen)$/u
        : /^(?:der|dieser)$/u.test(article)
          ? /^(?:der|den|dem|dessen)$/u
          : /^(?:der|den|das|dem|dessen)$/u;
  if (!fits.test(pronoun)) return false;
  // "Meine Liebe, die Gäste warten, essen und trinken": die Gäste belongs
  // together, because one person would need wartet.
  const noun = clause[at + 1]?.value ?? "";
  const numbers = germanVerbForms(clause.at(-1)?.value ?? "").map((f) => f[2]);
  return !(
    at === 0 &&
    (nounGender(noun) || onlyPlural(noun)) &&
    numbers.length > 0 &&
    !numbers.includes(several ? "many" : "one")
  );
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
  // A dash or a bracket ends a clause as well: "Sie können gehen – ich
  // bleibe". A hyphen inside a word does not.
  for (const s of text.matchAll(
    /(?:[^.!?;\n\r:–—()-]|-(?=\p{L})|(?<=\p{L})-)+/gu,
  )) {
    const raw = s[0];
    // In a bounded genitive prefield or je/desto comparison the fronted
    // constituent cannot govern the matrix verb. Only explicit number cues
    // or a passive with a distributive nominative provide a repair.
    const prefieldModal =
      /^\s*(?:Angesichts|Wegen|Trotz|Infolge) (?:der|die) (?:\p{Ll}+en )?\p{Lu}\p{Ll}+ (\p{Ll}+) (das|der) (\p{Lu}\p{Ll}+) (?:seine|ihre) (\p{Lu}\p{Ll}+) \p{Ll}+(?:en|ern|eln)$/du.exec(
        raw,
      );
    if (prefieldModal) {
      const [, form, article, noun, object] = prefieldModal;
      const verb = forms.get(form!);
      if (
        verb &&
        modal.has(verb.lemma) &&
        verb.forms[3] === form &&
        genderOfNoun(noun!) === (article === "das" ? "n" : "m") &&
        onlyNumber(object!) === "one"
      ) {
        add(
          { value: form!, start: s.index! + prefieldModal.indices![1]![0] },
          verb.forms[2]!,
          "finiteAgreement",
        );
      }
    }
    const compare =
      /^\s*Je \p{Ll}+er die (\p{Lu}\p{Ll}+) (ist|war|w\u00e4re), (?:desto|umso) \p{Ll}+er (\p{Ll}+) jeder (?:\p{Ll}+e )?\p{Lu}\p{Ll}+ (?:\p{Ll}+t|\p{Ll}+en) werden$/du.exec(
        raw,
      );
    if (compare && onlyNumber(compare[1]!) === "many") {
      const verb = forms.get(compare[2]!);
      if (verb && verb.forms[2] === compare[2])
        add(
          { value: compare[2]!, start: s.index! + compare.indices![2]![0] },
          verb.forms[3]!,
          "finiteAgreement",
        );
    }
    // The second half of a comparison has its own independent number cue.
    const passive =
      /, (?:desto|umso) \p{Ll}+er (\p{Ll}+) jeder (?:\p{Ll}+e )?\p{Lu}\p{Ll}+ (?:\p{Ll}+t|\p{Ll}+en) werden$/du.exec(
        raw,
      );
    if (passive) {
      const verb = forms.get(passive[1]!);
      if (verb && modal.has(verb.lemma) && verb.forms[3] === passive[1])
        add(
          { value: passive[1]!, start: s.index! + passive.indices![1]![0] },
          verb.forms[2]!,
          "finiteAgreement",
        );
    }
    if (raw.length > 450 || /["«»„“]/u.test(raw)) continue;
    // "Ich tanzen? Niemals!" repeats an idea in surprise.
    if (
      text[s.index! + raw.length] === "?" &&
      /^\s*(?:Ich|Du|Er|Wir|Ihr) \p{Ll}+n$/u.test(raw)
    )
      continue;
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
        /^(?:und|aber|oder|noch|sondern|dann|danach|später|auch|anschließend)$/iu.test(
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
      // "Wenn man, so wie ich jetzt, viele Probleme hat": the verb belongs to
      // the subject in front of the remark.
      const opened = pieces[i - 2];
      if (
        opened &&
        opened.length > 1 &&
        opened.length < 5 &&
        subordinator.test(opened[0]!.value) &&
        !subordinator.test(piece[0]?.value ?? "") &&
        readSubject(opened, 1) &&
        !opened.slice(1).some((w) => forms.has(w.value))
      )
        continue;
      // "Herr Weber, ein Freund von mir, möchte Sie treffen": the subject
      // stands in front of the insertion, and Sie is the object.
      if (
        i > 0 &&
        piece[1]?.value === "Sie" &&
        forms.has(piece[0]!.value) &&
        text[s.index! + raw.length] !== "?" &&
        // "Frau Koch, wartet Sie hier!": only an address stands in front.
        (i > 1 ||
          (text[s.index! + raw.length] !== "!" &&
            piece[2]?.value !== "bitte")) &&
        (/^(?:Der|Die|Das)$/u.test(pieces[0]![0]?.value ?? "") ||
          !subordinator.test(pieces[0]![0]?.value ?? "")) &&
        !pieces[0]!.some((w) => /^\p{Ll}/u.test(w.value) && forms.has(w.value))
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
        if (
          np?.nominal &&
          np.next === pieces[0]?.length &&
          pointsBack(pieces[0], np.person === 3, pieces[1]!)
        )
          antecedent = np;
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
          // Gestern kann eine Rückschau oder historisches Präsens
          // markieren. Bei unklarer Zeitlesart beide Formen erläutern.
          if (
            id === "finiteAgreement" &&
            relativeHead &&
            piece[1]?.value === "gestern" &&
            index === 2 &&
            token.value === "kommt" &&
            replacement === "kommen" &&
            /^Die (?:Leute|Kinder|Männer|Frauen|Eltern|Schüler|Studenten|Mitarbeiter)$/u.test(
              pieces[0]!.map((w) => w.value).join(" "),
            )
          )
            return;
          // "Die Blumen hat, wie immer, Tom gekauft": a remark stands between
          // the verb and its subject.
          if (
            id === "finiteAgreement" &&
            index > 0 &&
            index === piece.length - 1 &&
            pieces[i + 2] &&
            pieces[i + 1]!.length < 6 &&
            !/^(?:weil|obwohl|wenn|als|ob|dass|bevor|nachdem|sobald|falls|während|damit|wo|was|wann|warum|wie)$/iu.test(
              piece[0]!.value,
            ) &&
            !/^(?:weil|obwohl|wenn|als|ob|dass|bevor|nachdem|sobald|falls|während|damit|wo|was|der|die|das|und|aber|oder|denn|sondern|ich|du|er|sie|es|wir|ihr|Sie)$/u.test(
              pieces[i + 1]![0]?.value ?? "",
            )
          )
            return;
          // "Arbeite du für sie mit!", "Fahre du!": an order can name du.
          if (
            id === "finiteAgreement" &&
            piece[index + 1]?.value === "du" &&
            /e$/u.test(token.value) &&
            (text[s.index! + raw.length] !== "?" ||
              /, (?:oder|ja|okay|bitte|nicht wahr)$/iu.test(raw))
          )
            return;
          // "Sie sagt, dass Sie es machen wird": one person so far, so
          // this is sie rather than the polite Sie.
          if (
            id === "finiteAgreement" &&
            i > 0 &&
            piece.some((w, at) => w.value === "Sie" && at < index) &&
            !/en$/u.test(token.value) &&
            /(?:^|\s)[Ss]ie (?:\p{Ll}{2,}t|\p{Ll}{2,}te|ist|war|wurde|kann|muss|will|soll|darf|mag|weiß)(?= |,)/u.test(
              raw.slice(0, piece[0]!.start - s.index!),
            )
          )
            return;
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
        antecedent && pieces[0]!.at(-1)?.value,
        // Keep the complement in its own clause for independent review.
        pieces[i + 1]?.[0]?.value === "dass",
      );
      normalized.forEach((token, index) => {
        if (token !== piece[index] && !handled.has(token.start))
          add(
            piece[index]!,
            token.value,
            !/ß/u.test(piece[index]!.value) &&
              /^(?:m(?:üss|ög)en|(?:könn|dürf)en|(?:müss|könn|dürf|mög)t|muss?t?|kanns?t?|darfs?t?|mags?t?)$/iu.test(
                token.value,
              )
              ? "modalUmlaut"
              : "modalSpelling",
          );
      });
    }
  }
  return result;
}
