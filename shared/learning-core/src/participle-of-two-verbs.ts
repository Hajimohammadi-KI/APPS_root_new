// "gefuhrt" is geführt without its dots, or a wrong form of fahren. "geholen"
// can mean geholt or geholfen. The rest of the sentence often says which verb
// is meant. Where it does not, the writer is asked.
const sein =
  /(?<!\p{L})(?:bin|bist|ist|sind|seid|war|warst|waren|wart|wäre|wären|sei)(?!\p{L})/iu;
const haben =
  /(?<!\p{L})(?:hab(?:e|en|t|est|et)?|hast|hat|hatten?|hattest|hattet|hätten?|hättest|hättet)(?!\p{L})/iu;
const werden = /(?<!\p{L})(?:wird|werden|wurden?|worden)(?!\p{L})/iu;
// "Als Kind war ich dort und habe viele Spiele …": the nearest helper counts.
const moved = (s: string) =>
  sein.test(s) &&
  !werden.test(s) &&
  !new RegExp(sein.source + "[^]*" + haben.source, "iu").test(s);
const words = (list: string) =>
  new RegExp(`(?<!\\p{L})(?:${list.replaceAll(" ", "|")})(?!\\p{L})`, "iu");
const helper =
  /(?<!\p{L})(?:hab(?:e|en|t|est|et)?|hast?|hat|hatten?|hattest|hattet|hätten?|hättest|hättet|bin|bist|ist|sind|seid|sei|seien|wart?|warst|waren|wären?|wärst|wird|werden|wurden?|worden|würden?)(?!\p{L})/iu;
const vehicle = words(
  "Auto Wagen Bus Motorrad Fahrrad Rad Ski Schi Taxi Traktor Lastwagen LKW Zug Kilometer Roller Boot Rennen",
);
const goal =
  /(?<!\p{L})(?:(?:auf|in|unter|neben|hinter|vor|zwischen|an|über) (?:den|die|das|einen|eine|ein|(?:mein|dein|sein|ihr|unser)(?:en|e)?)|ins|aufs|ans)(?!\p{L})/iu;
const place =
  /(?<!\p{L})(?:im|am|(?:auf|in|unter|neben|hinter|vor|an|bei) (?:dem|der|einem|einer|(?:mein|dein|sein|ihr|unser)e[mr])) \p{Lu}\p{L}+ $/iu;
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
const pairs: Record<string, readonly [string, string, Pick]> = {
  gefuhrt: [
    "geführt",
    "gefahren",
    (s, _, p) =>
      p === "durch" ||
      // Something is eingeführt, a train is eingefahren.
      (/^(?:an|auf|aus|ein|vor)$/u.test(p) && !vehicle.test(s))
        ? 0
        : moved(s) || (vehicle.test(s) && !werden.test(s))
          ? 1
          : 0,
  ],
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
            : place.test(s) && !thing.test(s.replace(place, ""))
              ? 1
              : null,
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
  geholen: [
    "geholt",
    "geholfen",
    (s, _, p) =>
      /^(?:ab|auf|ein|her|nach|zurück)$/u.test(p)
        ? 0
        : p === "mit" || p === "weiter"
          ? 1
          : p
            ? null
            : thing.test(s) || fetched.test(s)
              ? 0
              : dative.test(s)
                ? 1
                : null,
  ],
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
