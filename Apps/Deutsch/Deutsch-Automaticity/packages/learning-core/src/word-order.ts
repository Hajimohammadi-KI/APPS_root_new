import type { Rule } from "./revision-patterns";
import { linkWords } from "./connector-vocabulary";
import { ENGLISH_FINITE_TO_BASE } from "./english-lexicon";

const { de, en } = linkWords;
function initials(list: string) {
  return list
    .split("|")
    .map((s) => s[0]!.toUpperCase() + s.slice(1))
    .join("|");
}
const subj = "(?:ich|wir|er|sie|du|ihr|Sie|es)";
const clauseSubject =
  "(?:" +
  subj +
  "|(?:der (?:Zug|Bus|Kurs|Unterricht|Lehrer|Arzt)|die (?:Bahn|Schule|Frau|Lehrerin|Ärztin)|das (?:Wetter|Kind|Essen|Buch)|(?:mein|dein|sein|ihr|unser) (?:Vater|Bruder|Freund)|(?:meine|deine|seine|ihre|unsere) (?:Mutter|Schwester|Freundin)))";
const finite =
  "(?:bin|bist|ist|sind|seid|war|warst|waren|wart|hat|hast|habe|haben|habt|hatte|hattest|hatten|werde|wird|wirst|werden|kann|kannst|können|könnt|will|willst|wollen|wollt|muss|musst|müssen|müsst|soll|sollst|sollen|sollt|darf|darfst|dürfen|dürft|möchte|möchtest|möchten|möchtet|würde|würdest|würden|könnte|könnten|gehe|gehst|geht|gehen|ging|gingen|komme|kommst|kommt|kommen|kam|kamen|fahre|fährst|fährt|fahren|lese|liest|lesen|esse|isst|essen|spreche|sprichst|spricht|sprechen|schlafe|schläfst|schläft|schlafen|arbeite|arbeitest|arbeitet|arbeiten|finde|findest|findet|finden|weiß|wissen|(?:lern|mach|bleib|spiel|wohn|leb|sag|kauf|trink|studier|schreib|besuch|brauch|steh|ruf|denk|hör|seh|koch|plan|fahr|frag|lauf|such|versteh|reis|üb|schaff|versuch)(?:e|st|t|en)|sieht|siehst|läuft|regnet|schneit)";
const subs = [
  de.reason,
  de.purpose,
  de.time,
  de.condition,
  de.contrast,
  de.manner,
  de.content,
].join("|");
const subordinateWords = new Set(subs.split("|"));
// Do not treat focus particles or ambiguous subordinators as a complete first constituent.
const front = [de.result, de.addition, de.contrastFront, de.sequence]
  .join("|")
  .split("|")
  .filter(
    (s) =>
      !subordinateWords.has(s) &&
      ![
        "auch",
        "insbesondere",
        "ebenfalls",
        "ebenso",
        "erst",
        "trotzdem",
        "dafür",
      ].includes(s),
  )
  .join("|");
const prefield = String.raw`(?:am (?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Abend|Morgen|Nachmittag)|um (?:[01]?\d|2[0-3]) Uhr|in [A-ZÄÖÜ][a-zäöüß]{2,20}|im (?:Sommer|Herbst|Winter|Frühling)|nach (?:der Schule|dem Essen|dem Frühstück))`;
const swap = (s: string) => s.split(" ").reverse().join(" ");
export function swapGermanPair(pair: string, match: RegExpExecArray) {
  // In "sie analysieren zu lassen", sie is an object and analysieren
  // is an infinitive. Both V2 detectors must leave the entire group intact.
  if (
    /^[Ss]ie \p{L}+(?:en|ern|eln)$/u.test(pair) &&
    /^(?: [\p{L}]+){0,5} zu [a-zäöüß]+(?:en|ern|eln)(?: |,|$)/u.test(
      match.input.slice(match.indices![1]![1]),
    )
  )
    return pair;
  return swap(pair);
}
const w2 =
  "Das erste Satzglied belegt das Vorfeld. Das finite Verb folgt direkt dahinter.";
const w2fa =
  "عبارت آغازین جایگاه اول را پُر کرده است. فعل صرف‌شده در جایگاه دوم، پیش از فاعل می‌آید.";
const end = "Im eingeleiteten Nebensatz steht das finite Verb hier am Ende.";
const endFa =
  "در این جملهٔ وابسته، فعل صرف‌شده در پایان می‌آید. در فعل جداشدنی، پیشوند و فعل به هم می‌پیوندند.";
const middle =
  "(?:(?:morgen|heute|gestern|früh|spät|hier|dort|jetzt|oft|bald|nicht|schon|sehr|noch|immer|wieder|zusammen|allein|wirklich|länger|weiter|besser|gut|wenig|viel) ){0,3}";
const complement =
  "(?:müde|krank|fertig|hungrig|glücklich|traurig|schön|pünktlich|zu spät|gesund|bereit|frei|wichtig|richtig|kalt|warm|nett|da|hier|dort|Zeit|keine Zeit|Hunger|Durst|Angst|Lust|Deutsch|Englisch|Musik|ein Buch|ein Auto|ein Fahrrad|ein Problem|eine Frage|eine Idee|einen Bruder|eine Schwester|Geld|(?:ein guter|ein netter) (?:Arzt|Mann|Freund|Lehrer)|eine (?:gute|nette) (?:Ärztin|Frau|Freundin|Lehrerin)|eine Arbeit|einen Termin|die Prüfung|die Hausaufgaben|nach Hause|zu Hause|zur Schule|zur Arbeit|zum Arzt|in der Schule|im Büro|im Park|in der Stadt|ins Kino|(?:in|nach) [A-ZÄÖÜ][a-zäöüß]{2,22})";
const infinitive =
  "(?:aufstehen|anfangen|einkaufen|anrufen|mitkommen|zurückkommen|bestehen|sein|haben|kommen|gehen|bleiben|fahren|arbeiten|lernen|wohnen|leben|spielen|lesen|schlafen|sprechen|essen|studieren|machen|helfen|warten|reisen)";
const modal =
  /^(?:muss|musst|müssen|müsst|will|willst|wollen|wollt|kann|kannst|können|könnt|soll|sollst|sollen|sollt|darf|darfst|dürfen|dürft|möchte|möchtest|möchten|möchtet|werde|werden|wird|wirst|würde|würdest|würden|könnte|könnten)$/u;
const modalTail = new RegExp(
  "^" + middle + "(?:" + complement + " )?" + infinitive + "$",
  "u",
);
const completed = new RegExp(
  "^" +
    middle +
    "(?:" +
    complement +
    " )?(?:gegessen|gelesen|gelernt|gemacht|gesagt|gearbeitet|geschlafen|gespielt|gekauft|gesehen|geschrieben|bestanden|gekommen|angekommen|aufgestanden|gefahren|gegangen|geblieben)$",
  "u",
);
const ordinaryTail = new RegExp(
  "^" +
    middle +
    "(?:" +
    complement +
    "|heute|morgen|jetzt|früh|spät|gestern|bald|nicht|wieder|oft|allein|zusammen|gleich|später|gerade|viel|gut|schnell|langsam|lange|jeden Tag)$",
  "u",
);
const separated =
  /^(?:steh(?:e|st|t|en) (?:.* )?auf|komm(?:e|st|t|en) (?:.* )?(?:an|mit|zurück)|ruf(?:e|st|t|en) (?:.* )?an|kauf(?:e|st|t|en) (?:.* )?ein|geh(?:e|st|t|en) (?:.* )?aus)$/u;
function verbLast(s: string) {
  const [verb, ...tokens] = s.split(" ");
  if (!verb || !tokens.length) return s;
  const tail = tokens.join(" ");
  if (separated.test(s)) {
    const part = tokens.pop()!;
    if (
      !tokens.length ||
      ordinaryTail.test(tokens.join(" ")) ||
      /^(?:dich|mich|ihn|sie|uns|euch)$/u.test(tokens.join(" "))
    )
      return [...tokens, part + verb].join(" ");
    return s;
  }
  if (
    modal.test(verb)
      ? modalTail.test(tail)
      : ordinaryTail.test(tail) ||
        (/^(?:hab|has|hat|bin|bis|ist|sind|seid|war)/u.test(verb) &&
          completed.test(tail))
  )
    return tail + " " + verb;
  return s;
}
const tail = String.raw`(?: [\p{L}]+){1,7}`;
const subordinateIntro =
  `(?:^(?!(?:Da|Damit|Seitdem) [^,]+$)(?:` +
  initials(subs) +
  ")|, (?:" +
  subs +
  ")) ";
// Match the regular research verbs by person so a V2 suggestion never
// moves an infinitive in front of "ich" as if it were already finite.
const researchStem =
  "(?:analysier|überprüf|prüf|vergleich|erklär|beschreib|untersuch|präsentier|diskutier|formulier|validier|evaluier|berechn|test)";
const researchPair =
  "(?:ich " + researchStem + "e|(?:wir|sie|Sie) " + researchStem + "en)";
// The final particle identifies a separable research verb. Keep it in
// place and invert only the subject and its already inflected verb.
const splitResearch =
  "(?:ich werte|wir werten)(?= (?:sie|die Daten|die Ergebnisse|die Antworten) aus$)|(?:ich reiche|wir reichen)(?= (?:ihn|sie|den Antrag|die Arbeit|den Bericht|die Bewerbung) ein$)";
const subjectVerb =
  "(" +
  subj +
  " " +
  finite +
  "|" +
  researchPair +
  "|" +
  splitResearch +
  ")(?= |,|$)";
// Da, damit and seitdem can introduce independent statements. Require a
// recognizable subject after them before inverting across a comma, since
// "Damit ist ..." already has a finite verb in second position.
const dependentStart =
  "^(?!(?:Da|Damit|Seitdem) (?!(?:" +
  subj +
  "|man|der|die|das|ein|eine) ))(?:" +
  initials(subs) +
  ") [^,;:]{1,105}, ";
// A noun can begin either a main or a dependent clause. Require both a
// subordinator and agreement before moving a copula to the clause boundary.
const singularSubject =
  "(?:(?:die|eine) (?:Kante|Methode|Aussage|Annahme|Hypothese|Lösung|Antwort|Frage|Analyse|Verbindung|Aufgabe|Information)|(?:das|ein) (?:Modell|Ergebnis|Beispiel|Problem|Verfahren|System|Netzwerk)|(?:der|ein) (?:Graph|Algorithmus|Ansatz|Wert|Satz|Fehler)|das|es)";
const pluralSubject =
  "die (?:Daten|Ergebnisse|Kanten|Knoten|Methoden|Modelle|Informationen|Werte|Beispiele|Fragen|Antworten|Graphen|Algorithmen|Annahmen|Aussagen|Lösungen)";
const predicateDe =
  "(?:(?:nicht |noch nicht |sehr |zu |noch |bereits )?(?:richtig|falsch|korrekt|fehlerhaft|vollständig|unvollständig|zuverlässig|ungenau|genau|unklar|klar|wichtig|relevant|kompliziert|komplex|schwierig|einfach|sinnvoll|möglich|unmöglich|eindeutig|mehrdeutig|gültig|ungültig|konsistent|widersprüchlich|verfügbar|bekannt|neu|geeignet))";
const nominalPredicate =
  "(?:eine (?:Bachelorarbeit|Masterarbeit|Hausarbeit|Abschlussarbeit|Prüfung|Hypothese|Annahme|Frage|Methode|Aufgabe|Lösung)|ein (?:Beispiel|Experiment|Algorithmus|Modell|Problem|Fehler|Ergebnis|Test))";
const moveCopula = (s: string) =>
  s.slice(s.indexOf(" ") + 1) + " " + s.slice(0, s.indexOf(" "));
const order = (s: string) => new RegExp(s, "du");
export const germanOrder: Rule[] = [
  // A fronted adverb or clause can leave the position correct but the
  // person ending wrong. Only edit explicitly plural, separable frames.
  [
    order(
      "(?:" +
        dependentStart +
        "|^(?:Dann|Anschließend|Deshalb|Danach|Zuerst) )((?:reiche|reichst|reicht)(?= wir (?:den Antrag|die Arbeit|den Bericht|die Bewerbung) ein$)|(?:werte|wertest|wertet)(?= wir (?:sie|die Daten|die Ergebnisse|die Antworten) aus$))",
    ),
    "DE_PERSON",
    "Auch nach dem Verb verlangt wir die erste Person Plural.",
    (s) => (s.startsWith("reich") ? "reichen" : "werten"),
  ],
  // Keep the remaining sentence, punctuation and any following main
  // clause outside the editable span. Never guess a missing continuation.
  [
    order(
      subordinateIntro +
        singularSubject +
        " ((?:ist|war) (?:" +
        predicateDe +
        "|" +
        nominalPredicate +
        "))(?=, |$)",
    ),
    "writtenCopula",
    "Im schriftlichen Standarddeutsch steht das finite Verb am Ende dieses Nebensatzes.",
    moveCopula,
    "در آلمانی معیار نوشتاری، فعل صرف‌شده را در انتهای همین جملهٔ وابسته بگذار.",
  ],
  [
    order(
      subordinateIntro +
        pluralSubject +
        " ((?:sind|waren) " +
        predicateDe +
        ")(?=, |$)",
    ),
    "writtenCopula",
    "Im schriftlichen Standarddeutsch steht das finite Verb am Ende dieses Nebensatzes.",
    moveCopula,
    "در آلمانی معیار نوشتاری، فعل صرف‌شده را در انتهای همین جملهٔ وابسته بگذار.",
  ],
  [
    order(
      "(?:^(?:" +
        initials(
          de.reason + "|" + de.condition + "|" + de.contrast + "|" + de.time,
        ) +
        ")|, (?:" +
        de.reason +
        "|" +
        de.condition +
        "|" +
        de.contrast +
        "|" +
        de.time +
        "|dass|ob)) ((?:bin|bist|ist|sind|seid|war|warst|waren|wart) " +
        subj +
        " (?:sehr |heute |noch )?(?:müde|krank|glücklich|hungrig|hier|zu Hause|spät|kalt|warm|bereit))(?=, |$)",
    ),
    "subordinateBe",
    end,
    (s) => s.slice(s.indexOf(" ") + 1) + " " + s.slice(0, s.indexOf(" ")),
    endFa,
  ],
  [
    order(
      ", (?:" +
        de.coordinate +
        ") (" +
        finite +
        " " +
        subj +
        ")(?= (?:müde|krank|hier|dort|zu Hause|in Berlin|Deutsch|Englisch|ins Kino|nach Hause|zur Schule|heute|morgen)$)",
    ),
    "coordSubject",
    "Nach dieser Konjunktion beginnt der zweite Aussagesatz hier mit dem Subjekt.",
    swap,
    "این رابط دو جملهٔ خبری مستقل را به هم وصل می‌کند. در این مثال، فاعل را پیش از فعل جملهٔ دوم بیاور.",
  ],
  [
    order(
      "(?:^Trotzdem|, trotzdem) " +
        subjectVerb +
        "(?= (?:zur Schule|zur Arbeit|nach Hause|ins Kino|nach Berlin|heute|morgen|hier|dort|zu Hause|in Berlin|müde|krank|Deutsch|Englisch|spazieren|(?:heute|morgen) (?:kommen|arbeiten|bleiben|gehen))$)",
    ),
    "concessiveOrder",
    w2,
    swap,
    w2fa,
  ],
  [
    order(
      subordinateIntro +
        clauseSubject +
        " (?:(?:heute|morgen|gestern|hier|dort|jetzt|oft|bald|nicht|schon|die Prüfung|das Buch|die Aufgabe|Deutsch|Englisch|in Berlin|nach Hause|ins Kino) ){0,2}(" +
        finite +
        tail +
        ")(?=, |$)",
    ),
    "dependentOrder",
    end,
    verbLast,
    endFa,
  ],
  [
    order(
      "^Das (?:ist|sind) (?:der|die|das|ein|eine) [A-ZÄÖÜ][a-zäöüß]+, (?:der|die|das) (" +
        finite +
        tail +
        ")(?=, |$)",
    ),
    "relativeOrder",
    "Im Relativsatz steht das finite Verb hier am Ende.",
    verbLast,
    "در جملهٔ موصولی، فعل صرف‌شده اینجا در پایان می‌آید.",
  ],
  [
    order(
      subordinateIntro +
        subj +
        " (" +
        infinitive +
        " (?:müssen|können|dürfen|wollen|sollen) (?:habe|hast|hat|haben|habt|hatte|hatten))(?=, |$)",
    ),
    "clusterOrder",
    "Bei zwei Infinitiven steht das finite Hilfsverb hier davor.",
    (s) =>
      s.slice(s.lastIndexOf(" ") + 1) + " " + s.slice(0, s.lastIndexOf(" ")),
    "در پرفکت با فعل وجهی و یک مصدر دیگر، فعل کمکی صرف‌شده پیش از هر دو مصدر قرار می‌گیرد.",
  ],
  [
    order(dependentStart + subjectVerb),
    "afterDependent",
    "Der ganze Nebensatz besetzt das Vorfeld des Hauptsatzes.",
    swapGermanPair,
    "تمام جملهٔ وابسته یک جایگاه است. بلافاصله بعد از ویرگول، فعل صرف‌شدهٔ جملهٔ اصلی را بیاور.",
  ],
  [
    order(
      "(?:^(?:" +
        initials(front) +
        "|" +
        prefield
          .replace("am ", "Am ")
          .replace("um ", "Um ")
          .replace("in ", "In ")
          .replace("im ", "Im ")
          .replace("nach ", "Nach ") +
        ")|, (?:" +
        front +
        "|" +
        prefield +
        ")) " +
        subjectVerb,
    ),
    "adverbOrder",
    w2,
    swapGermanPair,
    w2fa,
  ],
  [
    order(
      "^Je [^,]{1,90}, (?:desto|umso) (?:besser|mehr|weniger|schneller|leichter|länger|früher|öfter|höher) " +
        subjectVerb,
    ),
    "compareOrder",
    w2,
    swap,
    w2fa,
  ],
  [
    order(
      "(?:, (?:" +
        de.coordinate +
        ")|^(?:" +
        initials(de.coordinate) +
        ")) " +
        subj +
        " ((?:müde|krank|hier|dort|zu Hause|in Berlin|pünktlich|bereit|glücklich) (?:bin|bist|ist|sind|seid|war|waren))$",
    ),
    "joinOrder",
    "Diese Konjunktion verbindet zwei Hauptsätze. Behalte die Hauptsatzstellung bei.",
    (s) =>
      s.slice(s.lastIndexOf(" ") + 1) + " " + s.slice(0, s.lastIndexOf(" ")),
    "این رابط دو جملهٔ اصلی را وصل می‌کند. در جملهٔ دوم هم بعد از فاعل فعل صرف‌شده می‌آید.",
  ],
];
export const germanQuestions: Rule[] = [
  [
    order("^(?!.*, )(?:" + initials(de.question) + ") " + subjectVerb),
    "directW",
    w2,
    swapGermanPair,
    w2fa,
  ],
];

const person = "(?:I|you|he|she|it|we|they)";
const be = "(?:am|is|are|was|were)";
const aux =
  "(?:am|is|are|was|were|have|has|had|can|could|would|must|might|should|will|may|shall|do|does|did)";
const past: Readonly<Record<string, string>> = {
  left: "leave",
  called: "call",
  understood: "understand",
  realized: "realize",
  realised: "realise",
  arrived: "arrive",
  noticed: "notice",
  found: "find",
  knew: "know",
  learned: "learn",
  learnt: "learn",
  spoke: "speak",
  began: "begin",
  met: "meet",
  visited: "visit",
  started: "start",
  ...ENGLISH_FINITE_TO_BASE,
};
const present: Readonly<Record<string, string>> = {
  visits: "visit",
  speaks: "speak",
  goes: "go",
  sees: "see",
  comes: "come",
  knows: "know",
  lives: "live",
  works: "work",
  leaves: "leave",
  calls: "call",
  studies: "study",
  travels: "travel",
  watches: "watch",
  meets: "meet",
  arrives: "arrive",
  plays: "play",
  uses: "use",
  likes: "like",
  eats: "eat",
  drinks: "drink",
  talks: "talk",
  understands: "understand",
  finds: "find",
  helps: "help",
};
const presentVerbs = Object.keys(present).join("|");
const plain = Object.values(present).join("|");
const pastVerbs =
  "went|saw|came|said|wrote|took|gave|thought|left|called|understood|realized|realised|arrived|noticed|found|knew|learned|learnt|spoke|began|met|visited|started";
const pivot =
  "(" +
  person +
  " (?:" +
  aux +
  "|" +
  presentVerbs +
  "|" +
  pastVerbs +
  "|" +
  plain +
  "))(?= |$)";
const auxiliaryPattern = new RegExp("^" + aux + "$", "u");
const pastPattern = new RegExp("^(?:" + pastVerbs + ")$", "u");
const invert = (s: string, m: RegExpExecArray) => {
  const [who, v] = s.split(" ") as [string, string];
  if (/^(?:do|did|does)$/u.test(v)) return s;
  if (
    /^(?:have|has|had)$/u.test(v) &&
    /^(?: time| a | an | enough | to | lunch| dinner| breakfast)/u.test(
      m.input.slice(m.indices![1]![1]),
    )
  ) {
    return (
      (v === "has" ? "does" : v === "had" ? "did" : "do") + " " + who + " have"
    );
  }
  if (auxiliaryPattern.test(v)) return v + " " + who;
  if (present[v]) return "does " + who + " " + present[v];
  if (past[v] && pastPattern.test(v)) return "did " + who + " " + past[v];
  return "do " + who + " " + v;
};
const inversion =
  "Put the auxiliary before the subject. If you add do, does or did, use the base verb.";
const invFa =
  "بعد از عبارت منفی یا محدودکننده در ابتدای جمله، فعل کمکی را پیش از فاعل بیاور. با do و does و did، فعل اصلی ساده می‌شود.";
const ordinary =
  "Use subject–verb order in this statement. This linker does not trigger inversion.";
const ordinaryFa =
  "این رابط به‌تنهایی جای فعل را عوض نمی‌کند. در این جملهٔ خبری، فاعل را پیش از فعل بیاور.";
const predicate =
  "(?:sick|ill|tired|cold|ready|hungry|busy|happy|late|right|wrong|afraid|alone|away|here|there|at home|at work|in school|in London|in Berlin|asleep|early|raining)";
const event =
  "(?:" +
  person +
  " (?:left|arrived|returned|called(?: me| us| her| him)?|spoke|finished|came home|got home|woke up|saw (?:it|him|her|them)|tried again|heard the news|read the letter|was ready|met (?:him|her)|went home|started working|came back|asked|agreed|stopped|studied|looked back|moved away|had finished|had left)|(?:the (?:train|bus) arrived|the meeting ended|the rain stopped|the sun rose|the door opened))";
const pastMotion =
  "(?:stayed|went|came|left|called|arrived|worked|walked|drove|returned)";
const normalClause = "(?:" + be + "|" + pastMotion + ") " + person;
const academicTime =
  "^(?:Not until|Only when|Only after) (?:the (?:data|results|figures|samples) were (?:available|ready|complete)|the (?:review|analysis|report|experiment) was (?:complete|finished|ready)),? ";
const academicTail =
  " (?:the|our|my|their) (?:data|results|model|models|report|paper|findings|application|analysis)$";
export const englishOrder: Rule[] = [
  // Invert the main clause only. "Only the results ..." has a focused
  // subject and is not one of these complete fronted time clauses.
  [
    order(
      academicTime +
        "((?:we|they|you|I|he|she) (?:could|would))(?= (?:test|submit|publish|check|review|analyse|analyze|share|compare|finish)" +
        academicTail +
        ")",
    ),
    "academicInversion",
    "After this fronted time clause, put the modal before the subject of the main clause.",
    swap,
    "وقتی این عبارت زمانیِ محدودکننده را اول جمله می‌آوری، فقط در جملهٔ اصلی فعل وجهی را پیش از فاعل بگذار.",
  ],
  [
    order(
      academicTime +
        "(?:could|would) (?:we|they|you|I|he|she) (tested|submitted|published|checked|reviewed|analysed|analyzed|shared|compared|finished)(?=" +
        academicTail +
        ")",
    ),
    "EN_MODAL_BASE",
    "An inverted modal still takes the base form of the verb.",
    (s) =>
      s === "submitted"
        ? "submit"
        : s.replace(
            /(?:ed)$/u,
            /^(?:analysed|analyzed|shared|compared)$/u.test(s) ? "e" : "",
          ),
  ],
  [
    order(
      "^Not until (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|last week|yesterday|then) " +
        pivot,
    ),
    "notUntilDate",
    inversion,
    invert,
    invFa,
  ],
  [
    order(
      "^(?:Little) (" +
        person +
        " (?:knew|understood|suspected|realized|realised))(?= (?:about|what|that|how|why) )",
    ),
    "little",
    inversion,
    (s) =>
      "did " +
      s
        .replace(/suspected$/u, "suspect")
        .replace(/reali([sz])ed$/u, "reali$1e")
        .replace(/knew$/u, "know")
        .replace(/understood$/u, "understand"),
    invFa,
  ],
  [
    order(
      " (?:" + en.sub + ") (" + be + " " + person + ")(?= " + predicate + "$)",
    ),
    "reasonBe",
    ordinary,
    swap,
    ordinaryFa,
  ],
  [
    order(
      ", (?:so|but|yet|and|for|or) (" +
        normalClause +
        ")(?= (?:" +
        predicate +
        "|home|early|late|back|outside|inside|to school|to work|yesterday)$)",
    ),
    "ordinaryCoord",
    ordinary,
    swap,
    ordinaryFa,
  ],
  [
    order(
      "^(?:If|Unless) [^,]{1,85}, ((?:would|could|will|can) " +
        person +
        ")(?= (?:go|stay|help|leave|come|wait|work|travel|study)(?: |$))",
    ),
    "conditionResult",
    ordinary,
    swap,
    ordinaryFa,
  ],
  [
    order(
      " (?:because|since|although|when|after|before) " +
        person +
        " ((?:the bus|the train|the flight|the meeting|the appointment) missed)$",
    ),
    "verbObject",
    "Put the verb before its object in this clause.",
    (s) => "missed " + s.slice(0, -7),
    "در این بند پس از فاعل ابتدا فعل و سپس مفعول می‌آید.",
  ],
  [
    order(
      "^(?:" +
        initials(en.sub) +
        ") [^,]{1,80}, " +
        person +
        " ((?:already |still )?(?:sleeping|working|waiting|eating|reading|studying) (?:was|were|is|am|are))$",
    ),
    "progressiveOrder",
    "Put be before the participle in this statement.",
    (s) =>
      s.slice(s.lastIndexOf(" ") + 1) + " " + s.slice(0, s.lastIndexOf(" ")),
    "در زمان استمراری، شکل صرف‌شدهٔ be را پیش از بخش ing بیاور.",
  ],
  [
    /^No sooner (?:had (?:we|I|she|he|you|they)|(?:we|I|she|he|you|they) had) (?:arrived|left|finished|started|sat down|gone out|got home) (when)(?= \p{L})/du,
    "noSooner",
    "Pair no sooner with than.",
    () => "than",
    "در این ساختار پس از no sooner از than استفاده کن.",
  ],
  [
    order(
      "^(?:" + initials(en.negative.replace("|only once|", "|")) + ") " + pivot,
    ),
    "frontedNegative",
    inversion,
    invert,
    invFa,
  ],
  [
    order(
      "^Not only " + pivot + "(?= [^,]{1,110},? but (?:also |" + person + " ))",
    ),
    "frontedPair",
    inversion,
    invert,
    invFa,
  ],
  [
    order(
      "^(?:" +
        initials(en.rapid) +
        ") (" +
        person +
        " had)(?= [^,]{1,100},? (?:when|than|before) )",
    ),
    "timePair",
    inversion,
    swap,
    invFa,
  ],
  [
    order("^(?:" + initials(en.delayed) + ") " + event + ",? " + pivot),
    "delayedInversion",
    "Invert the main clause, keeping the time or condition clause in normal order.",
    invert,
    "در این ساختار فقط فعل کمکی جملهٔ اصلی جلو می‌آید. ترتیب فاعل و فعل در بخش وابسته تغییر نمی‌کند.",
  ],
  [
    order(
      "(?:, (?:and )?(?:neither|nor)|^(?:Neither|Nor)) (" +
        person +
        " " +
        aux +
        ")$",
    ),
    "negativeAgreement",
    "Put the auxiliary before the subject to agree with a negative statement.",
    swap,
    "برای موافقت با جملهٔ منفی، پس از neither یا nor اول فعل کمکی و بعد فاعل می‌آید.",
  ],
  [
    order(
      "^(?:If|Unless) ((?:had|should|were) " +
        person +
        ")(?= (?:known|seen|been|left|come|you|here|there|need|require|have|want|wish|decide|asked|arrived|told|to)\\b[^,]{0,80}, )",
    ),
    "ifOrder",
    "Keep subject–verb order with if. Formal conditional inversion omits if.",
    swap,
    "وقتی if در جملهٔ شرطی آمده است، فاعل پیش از فعل می‌آید. در وارونگی رسمی if حذف می‌شود.",
  ],
  [
    order(
      "^(?:" +
        initials(en.sub) +
        ") (" +
        be +
        " " +
        person +
        ")(?= " +
        predicate +
        ", )",
    ),
    "subOrder",
    ordinary,
    swap,
    ordinaryFa,
  ],
  [
    order(
      "^(?:" +
        initials(en.sub) +
        ") [^,]{1,92}, (" +
        normalClause +
        ")(?= (?:" +
        predicate +
        "|home|early|late|back|outside|inside|to school|to work|yesterday)$)",
    ),
    "afterSub",
    ordinary,
    swap,
    ordinaryFa,
  ],
  [
    order(
      "^(?:" +
        initials(en.adverb) +
        "),? (" +
        normalClause +
        ")(?= (?:" +
        predicate +
        "|home|early|late|back|outside|inside|to school|to work|yesterday)$)",
    ),
    "linkerOrder",
    ordinary,
    swap,
    ordinaryFa,
  ],
];
export const englishQuestions: Rule[] = [
  // An ability question already has a modal. Limit the second verb to
  // familiar actions so that "Does she can fruit?" keeps its lexical verb.
  [
    /^(Do (?:I|you|we|they) can|Does (?:she|he) can) (?:drive|swim|sing|dance|walk|run|cook|ski|read|write|study)(?: well| today| now| tomorrow)?$/du,
    "abilityQuestion",
    "Start the question with Can, then keep the subject and base verb.",
    (value) => "Can " + value.split(" ")[1],
    "برای پرسیدن دربارهٔ توانایی، Can را اول بیاور و بعد از فاعل از شکل سادهٔ فعل استفاده کن.",
  ],
  [
    order(
      "^(?:" +
        initials(en.question) +
        ") (" +
        person +
        " (?:doesn['’]t|don['’]t|didn['’]t|can['’]t|won['’]t|shouldn['’]t|couldn['’]t|wouldn['’]t))(?= (?:come|help|go|work|live|study|call|stay|have|know|see|understand|want|like|speak)(?: |$))",
    ),
    "negativeQuestion",
    "Put the contracted auxiliary before the subject.",
    swap,
    "در این پرسش مستقیم فعل کمکی منفی را پیش از فاعل قرار بده.",
  ],
  [
    /^What ((?:he|she) does|(?:I|you|we|they) do)(?= (?:for work|for a living|at work|on weekends)$)/du,
    "questionDo",
    "Keep do as the main verb and add the question auxiliary.",
    (s) => swap(s) + " do",
    "در این پرسش علاوه بر do یا does کمکی، به فعل اصلی do هم نیاز داری.",
  ],
  [
    order("^(?:" + initials(en.question) + ") " + pivot),
    "directQuestion",
    "In a direct question, put the auxiliary or be before this subject.",
    invert,
    "در این پرسش مستقیم، فعل کمکی یا be پیش از فاعل می‌آید. اگر خود واژهٔ پرسشی فاعل باشد، ترتیب متفاوت است.",
  ],
];
