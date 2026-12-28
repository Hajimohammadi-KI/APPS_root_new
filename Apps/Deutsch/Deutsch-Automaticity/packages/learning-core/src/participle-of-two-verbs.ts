// "gefuhrt" is geführt without its dots, or a wrong form of fahren. "geholen"
// can mean geholt or geholfen. The rest of the sentence often says which verb
// is meant. Where it does not, the writer is asked.
const sein =
  /(?<!\p{L})(?:bin|bist|ist|sind|seid|war|warst|waren|wart|wäre|wären|sei)(?!\p{L})/iu;
const werden = /(?<!\p{L})(?:wird|werden|wurden?|worden)(?!\p{L})/iu;
const moved = (s: string) => sein.test(s) && !werden.test(s);
const words = (list: string) =>
  new RegExp(`(?<!\\p{L})(?:${list.replaceAll(" ", "|")})(?!\\p{L})`, "iu");
const helper =
  /(?<!\p{L})(?:hab(?:e|en|t|est|et)?|hast?|hat|hatten?|hattest|hattet|hätten?|hättest|hättet|bin|bist|ist|sind|seid|sei|seien|wart?|warst|waren|wären?|wärst|wird|werden|wurden?|worden|würden?)(?!\p{L})/iu;
const vehicle = words(
  "Auto Wagen Bus Motorrad Fahrrad Rad Ski Schi Taxi Traktor Lastwagen LKW Zug Kilometer Roller Boot Rennen",
);
const goal =
  /(?<!\p{L})(?:(?:auf|in|unter|neben|hinter|vor|zwischen|an|über) (?:den|die|das|einen|eine|ein|(?:mein|dein|sein|ihr|unser)(?:en|e)?)|ins|aufs|ans)(?!\p{L})/iu;
// The spelling search reads the sentence in small letters.
const thing =
  /(?<!\p{L})(?:den|das|die|einen|eine|ein|keine?n?|(?:mein|dein|sein|ihr|unser)(?:en|e)|zwei|drei|viele?) \p{L}+/iu;
const reading = words(
  "Buch Bücher Zeitung Zeitungen Artikel Text Texte Roman Romane Brief Briefe Nachricht Nachrichten Mail Mails E-Mail Geschichte Geschichten Gedicht Gedichte Seite Seiten Kapitel Zeitschrift Krimi Krimis Märchen Bericht Rezept Schild",
);
const leaving =
  /(?<!\p{L})(?:zu Hause|daheim|im \p{Lu}\p{L}+|in (?:der|dem|meine[mr]) \p{Lu}\p{L}+)(?!\p{L})/iu;
const broken = words(
  "Arm Bein Fuß Finger Nase Hand Zahn Rippe Rippen Knochen Regel Regeln Versprechen Wort Gesetz Gesetze Rekord Vertrag Herz Schweigen",
);
const won = words(
  "Spiel Spiele Preis Preise Wettbewerb Geld Lotto Medaille Goldmedaille Turnier Rennen Krieg Wahl Wahlen Kampf Pokal Match Million Millionen Euro Meisterschaft Wette gegen",
);
const lived =
  /(?<!\p{L})(?:in \p{L}|im|bei|dort|hier|allein|zusammen|auf dem Land)/iu;
const dative =
  /(?<!\p{L})(?:mir|dir|ihm|ihnen|Ihnen|dem|(?:mein|dein|sein|ihr|unser)em)(?!\p{L})/iu;
const whom = /(?<!\p{L})(?:mich|dich|ihn|den|einen)(?!\p{L})/u;
const fetched = words("Brot Brötchen Milch Wasser Kaffee Tee Hilfe Geld Bier");
const baked = words(
  "Kuchen Brot Brote Brötchen Kekse Plätzchen Pizza Torte Waffeln",
);
const luggage = words(
  "Koffer Tasche Taschen Rucksack Sachen Kleidung Paket Karton Kartons Geschenk Geschenke",
);

/** The word before, the words behind, and the prefix of a separable verb. */
type Pick = (before: string, after: string, prefix: string) => 0 | 1 | null;

// An activity in a vehicle can still be a conversation. A vehicle alone
// with haben can be driven or led, and "worden" signals a passive reading.
const leadership = words(
  "Gespräch Gespräche Verhandlung Verhandlungen Diskussion Diskussionen Interview Interviews Protokoll Buch Tagebuch Liste Betrieb Firma Unternehmen Team Abteilung Regierung Krieg Leben Regie Beweis Prozess",
);
const leadOrDrive: Pick = (before, after, prefix) => {
  if (prefix === "durch") return 0;
  const clause = before.split(",").at(-1)!;
  // A rule is introduced, while a train arrives at a station. With no
  // corresponding subject or destination the prefix alone settles neither.
  if (prefix === "ein") {
    // A new study programme, rule or regulation can be introduced.
    const policy =
      /\b(?:regeln?|reform(?:en)?|gesetze?|systeme?|verfahren|(?:\p{L}*studium|studiengänge?)|modelle?|maßnahmen?|vorschriften?|gebühren?|steuern?|programme?|methoden?)\b/iu.test(
        clause,
      );
    const station = /\b(?:bahnhof|gleis|haltestelle|depot|hafen)\b/iu.test(
      clause,
    );
    if (station && vehicle.test(clause) && moved(clause) && !policy) return 1;
    return policy && !station ? 0 : null;
  }
  if (prefix || /^\s*(?:worden|werden|wurden?)(?!\p{L})/iu.test(after))
    return null;
  if (
    /(?:an der Hand|durch (?:das|den|die) (?:Museum|Ausstellung|Galerie|Schloss)) /iu.test(
      clause,
    )
  )
    return 0;
  if (
    moved(clause) ||
    /^\s*(?:bin|bist|ist|sind|seid|war|waren)(?!\p{L})/iu.test(after)
  )
    return 1;
  if (leadership.test(clause)) return 0;
  if (
    vehicle.test(clause) &&
    /\b(?:Kilometer|km|Stunden?)\b/iu.test(clause) &&
    !werden.test(clause)
  )
    return 1;
  return null;
};

// Read the available arguments, not every article in a sentence. The
// spelling pass supplies lowercase context, the grammar pass original case.
// Normalize once so the two passes cannot pick different verbs.
// Keep this lexical evidence independent of the verb table, which is built
// from this module. Weak nouns like Kunden can have either case.
const pluralRecipient = words(
  "Kindern Freunden Freundinnen Gästen Eltern Großeltern Leuten Frauen Schwestern Brüdern Männern Töchtern Söhnen Schülern Lehrern Nachbarinnen Helfern Mädchen",
);
const singularObject = words(
  "Koffer Mantel Hund Ball Brief Schlüssel Arzt Lehrer Bruder Vater Mann Sohn Rucksack Kaffee Tee Kuchen Bus Zug Tisch Stuhl Pass Ausweis Regenschirm",
);
const fetchOrHelp: Pick = (before, _, prefix) => {
  if (/^(?:ab|auf|ein|her|nach|zurück)$/u.test(prefix)) return 0;
  if (prefix === "mit" || prefix === "weiter") return 1;
  if (prefix) return null;
  const clause = before.toLowerCase().split(",").at(-1)!;
  const tail = clause.split(helper).at(-1)!;
  const helpFrame =
    /\b(?:beim|bei (?:der|dem|den|seiner|ihrer|meiner|meinen|seinen|ihren)) /u.test(
      tail,
    );
  // Neither "eine Stunde lang" nor "bei den Aufgaben" is a fetched object.
  const args = tail
    .replace(
      /\b(?:(?:eine?|zwei|drei|vier|fünf|sechs|viele?|\d+) (?:stunden?|minuten?|tage?|wochen?|monate?|jahre?)|den ganzen tag)(?: lang)?\b/gu,
      " ",
    )
    .replace(
      /\b(?:bei|beim|mit|aus|in|im|am|von|vom|zu|zum|zur|nach|für|vor|an|auf) (?:(?:de[mnr]|die|das|eine[mnr]?|(?:mein|dein|sein|ihr|unser)e[mnr]?) )?(?:\p{L}+en )?\p{L}+(?!\p{L})/gu,
      " ",
    );
  let recipient =
    dative.test(args) ||
    /\bihr\s*(?:(?:oft|sehr|auch|wirklich|nicht|noch)\s+)*$/u.test(args);
  let object =
    fetched.test(args) || /\b(?:ihn|mich|dich|es)(?!\p{L})/u.test(args);
  for (const match of args.matchAll(
    /(?<!\p{L})(den|dem|der|die|das|ein(?:en|e|em|er)?|(?:mein|dein|sein|ihr|unser|eur|kein)(?:en|e|em|er)?) (?:\p{L}+en )?(\p{L}+)(?!\p{L})/gu,
  )) {
    const article = match[1]!,
      word = match[2]!;
    if (/^(?:den|(?:mein|dein|sein|ihr|unser|eur|kein)en)$/u.test(article)) {
      // "den Kindern" only allows plural dative, "den Koffer" accusative.
      // "den Kunden" allows both; the learner has to choose the verb.
      const many = pluralRecipient.test(word);
      const one = singularObject.test(word);
      if (many === one) return null;
      if (many) recipient = true;
      else object = true;
    } else if (/[mr]$/u.test(article) && article !== "ihr") {
      recipient = true;
    } else object = true;
  }
  // A separate direct object is decisive even if someone benefits from it.
  return object ? 0 : recipient || helpFrame ? 1 : null;
};
const pairs: Record<string, readonly [string, string, Pick]> = {
  gefuhrt: ["geführt", "gefahren", leadOrDrive],
  gelagt: [
    "gelegt",
    "gelegen",
    (s, _, p) =>
      /^(?:an|ab|auf|aus|ein|fest|her|hin|los|um|weg|zurück|zusammen)$/u.test(p)
        ? 0
        : p
          ? null
          : goal.test(s)
            ? 0
            : // A location can modify both actions. It is not a direction.
              null,
  ],
  geleget: ["gelegt", "gelegen", () => 0],
  gelasen: [
    "gelesen",
    "gelassen",
    (s, _, p) =>
      p === "vor" || p === "durch"
        ? 0
        : /^(?:ein|los|nach|weg|zu)$/u.test(p) ||
            /(?:in Ruhe|allein|offen|liegen|stehen) $/iu.test(s)
          ? 1
          : !p && reading.test(s) && !leaving.test(s)
            ? 0
            : null,
  ],
  gebrocht: [
    "gebracht",
    "gebrochen",
    (s, _, p) =>
      /^(?:bei|mit|um|vorbei|zurück)$/u.test(p)
        ? 0
        : /^(?:ab|aus|ein|zusammen)$/u.test(p) || broken.test(s)
          ? 1
          : !p &&
              /(?<!\p{L})(?:mir|dir|uns|euch|nach Hause|zu[mr])(?!\p{L})/iu.test(
                s,
              )
            ? 0
            : null,
  ],
  gewohnen: [
    "gewohnt",
    "gewonnen",
    (s) => (won.test(s) ? 1 : lived.test(s) ? 0 : null),
  ],
  geholen: ["geholt", "geholfen", fetchOrHelp],
  gesaht: [
    "gesagt",
    "gesehen",
    (s, after, p) =>
      p === "ab"
        ? 0
        : /^(?:an|aus|fern|nach|um|wieder)$/u.test(p)
          ? 1
          : p
            ? null
            : dative.test(s) || /^, dass(?!\p{L})/u.test(after)
              ? 0
              : whom.test(s) || thing.test(s)
                ? 1
                : null,
  ],
  gelieben: ["geliebt", "geblieben", (s) => (moved(s) ? 1 : 0)],
  gehoffen: [
    "gehofft",
    "geholfen",
    (s, after) =>
      dative.test(s) || /(?<!\p{L})bei(?!\p{L})/iu.test(s)
        ? 1
        : /^, dass(?!\p{L})/u.test(after) || /(?<!\p{L})auf(?!\p{L})/iu.test(s)
          ? 0
          : null,
  ],
  geretten: ["gerettet", "geritten", (s) => (moved(s) ? 1 : 0)],
  gepacken: ["gepackt", "gebacken", (s) => (baked.test(s) ? 1 : 0)],
  gebackt: ["gebacken", "gepackt", (s) => (luggage.test(s) ? 1 : 0)],
};
const shape =
  /^(zurück|zusammen|vorbei|weiter|wieder|durch|fern|fest|los|weg|auf|aus|bei|ein|mit|nach|vor|her|hin|ab|an|zu|um)?(ge\p{L}+)$/u;

/** Both participles, and the one the sentence points to, if it does. */
export function participleOfTwoVerbs(
  word: string,
  before = "",
  after = "",
): { options: readonly [string, string]; right: string | null } | undefined {
  const [, prefix = "", core] = shape.exec(word) ?? [];
  if (!core || !Object.hasOwn(pairs, core)) return;
  const [one, two, pick] = pairs[core]!;
  const options = [prefix + one, prefix + two] as const;
  const clause = before.split(/[.!?;:]/u).at(-1)!;
  // "Sie gewohnen sich daran": without haben, sein or werden no participle.
  if (
    before &&
    !helper.test(clause) &&
    !helper.test(/^\s*\p{L}+/u.exec(after)?.[0] ?? "")
  )
    return;
  const found = pick(clause, after, prefix);
  return { options, right: found === null ? null : options[found] };
}
