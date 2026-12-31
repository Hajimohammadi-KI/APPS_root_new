// The statistical and noun checks must agree on phrase boundaries.
import { startsGermanGroup } from "./advanced-german-clauses";
import { everydayNouns } from "./everyday-nouns";
import { inShortOrder } from "./german-short-orders";
import { keepsForm, personWord } from "./german-subjects";
import { germanVerbForms } from "./german-verb-table";
import { germanArticle } from "./grammar-lexicon";
import { splitCompound } from "./local-writing";
import { memoryAfterMit } from "./preposition-roles";
import type { WritingIssue } from "./writing-rules";

type Gender = "m" | "f" | "n";
type Case = "acc" | "dat" | "nom";
type Support = "fa" | "de" | "en";
type Noun = { singular: string; plural: string; gender: Gender };

// Keep gender and number together. A form such as Zimmer can name one
// room or several. Neither the spelling nor a plural article settles case.
const singulars = new Map<string, Noun>();
const plurals = new Map<string, Noun>();
const dativePlurals = new Map<string, string>([["eltern", "Eltern"]]);
function dativePluralOf(plural: string) {
  return /[ans]$/u.test(plural) ? plural : plural + "n";
}
function register(gender: Gender, entries: string) {
  for (const pair of entries.trim().split(/\s+/u)) {
    const [singular, plural = ""] = pair.split("/");
    const noun = { gender, singular: singular!, plural };
    singulars.set(singular!.toLowerCase(), noun);
    if (plural) {
      plurals.set(plural.toLowerCase(), noun);
      const dative = dativePluralOf(plural);
      dativePlurals.set(dative.toLowerCase(), dative);
    }
  }
}
register(
  "f",
  `
  Wohnung/Wohnungen Zeit/Zeiten Freizeit Arbeit/Arbeiten Stadt/Städte Woche/Wochen
  Stunde/Stunden Minute/Minuten Schule/Schulen Küche/Küchen Wand/Wände Tür/Türen
  Heizung/Heizungen Straße/Straßen Miete/Mieten Familie/Familien Mutter/Mütter
  Schwester/Schwestern Freundin/Freundinnen Frau/Frauen Tochter/Töchter
  Reise/Reisen Bahn/Bahnen Fahrkarte/Fahrkarten Haltestelle/Haltestellen
  Nachricht/Nachrichten Frage/Fragen Antwort/Antworten Information/Informationen
  Einladung/Einladungen Prüfung/Prüfungen Aufgabe/Aufgaben Stelle/Stellen
  Firma/Firmen Versicherung/Versicherungen Rechnung/Rechnungen Bewerbung/Bewerbungen
  Beratung/Beratungen Anmeldung/Anmeldungen Hilfe Möglichkeit/Möglichkeiten
  Sprache/Sprachen Universität/Universitäten Ausbildung/Ausbildungen Hausaufgabe/Hausaufgaben
  Idee/Ideen Lösung/Lösungen Veranstaltung/Veranstaltungen Party/Partys
  Adresse/Adressen Telefonnummer/Telefonnummern Polizei Gesundheit Apotheke/Apotheken
  Straßenbahn/Straßenbahnen U-Bahn/U-Bahnen S-Bahn/S-Bahnen Haltestation/Haltestationen
  Nachbarin/Nachbarinnen Tante/Tanten Tasche/Taschen Hochzeit/Hochzeiten Lieferung/Lieferungen
  Kindheit Reisezeit/Reisezeiten Verspätung/Verspätungen
  Stadtbibliothek/Stadtbibliotheken Zeitung/Zeitungen Halbpension Karte/Karten
`,
);
register(
  "m",
  `
  Tag/Tage Monat/Monate Abend/Abende Morgen/Morgen Freund/Freunde Bruder/Brüder
  Vater/Väter Sohn/Söhne Mann/Männer Arzt/Ärzte Lehrer/Lehrer Chef/Chefs
  Termin/Termine Tisch/Tische Stuhl/Stühle Balkon/Balkone Garten/Gärten
  Zug/Züge Bus/Busse Bahnhof/Bahnhöfe Flug/Flüge Koffer/Koffer Schlüssel/Schlüssel
  Brief/Briefe Bericht/Berichte Antrag/Anträge Job/Jobs Beruf/Berufe Kurs/Kurse
  Deutschkurs/Deutschkurse Sprachkurs/Sprachkurse Vertrag/Verträge Pass/Pässe
  Ausweis/Ausweise Urlaub/Urlaube Preis/Preise Plan/Pläne Fehler/Fehler
  Computer/Computer Geburtstag/Geburtstage Besuch/Besuche Unterricht Umzug/Umzüge
  Blumenstrauß/Blumensträuße Strauß/Sträuße Kaffee/Kaffees Regenschirm/Regenschirme
  Stadtplan/Stadtpläne Ausflug/Ausflüge Parkplatz/Parkplätze Schreibtisch/Schreibtische
  Reisepass/Reisepässe Fahrplan/Fahrpläne Führerschein/Führerscheine Busfahrer/Busfahrer
  Schrank/Schränke Sitzplatz/Sitzplätze Flugplatz/Flugplätze Flughafen/Flughäfen
  Anruf/Anrufe Terminplan/Terminpläne Vorschlag/Vorschläge Drucker/Drucker
  Platz/Plätze Kindergarten/Kindergärten Rucksack/Rucksäcke Zahnarzt/Zahnärzte
`,
);
register(
  "n",
  `
  Problem/Probleme Zimmer/Zimmer Bild/Bilder Jahr/Jahre Wochenende/Wochenenden
  Kind/Kinder Haus/Häuser Fenster/Fenster Büro/Büros Bad/Bäder Geld Auto/Autos
  Fahrrad/Fahrräder Hotel/Hotels Ticket/Tickets Formular/Formulare Foto/Fotos
  Handy/Handys Telefon/Telefone Paket/Pakete Angebot/Angebote Geschäft/Geschäfte
  Projekt/Projekte Dokument/Dokumente Ergebnis/Ergebnisse Gespräch/Gespräche
  Beispiel/Beispiele Thema/Themen Praktikum/Praktika Krankenhaus/Krankenhäuser
  Geschenk/Geschenke Taxi/Taxis Geschäftsjahr/Geschäftsjahre Bürogebäude/Bürogebäude
  Vorstellungsgespräch/Vorstellungsgespräche Visum/Visa Ausland
`,
);

// Abstract nouns are common in academic arguments. Record gender and
// number explicitly. Do not infer either from a suffix or a final -e.
register(
  "f",
  `
  Gesellschaft/Gesellschaften Theorie/Theorien Diskussion/Diskussionen
  Welt/Welten Seite/Seiten Generation/Generationen Statistik/Statistiken
  Entscheidung/Entscheidungen Entwicklung/Entwicklungen Situation/Situationen
  Maßnahme/Maßnahmen Meinung/Meinungen Erfahrung/Erfahrungen Chance/Chancen
  Regel/Regeln Strategie/Strategien Rolle/Rollen Geschichte/Geschichten
  Behörde/Behörden Ausgabe/Ausgaben Wahl/Wahlen Sicht/Sichten Mehrheit/Mehrheiten
  Bedingung/Bedingungen Leistung/Leistungen Qualifikation/Qualifikationen
  Forschung Bildung Praxis Politik Zukunft Öffentlichkeit Kriminalität
  Entlohnung Absicht/Absichten Universitätsausbildung
  Geburt/Geburten Freiheit/Freiheiten Verantwortung Bevölkerung Wirtschaft
  Ursache/Ursachen Gelegenheit/Gelegenheiten Reform/Reformen Initiative/Initiativen
`,
);
register(
  "m",
  `
  Grund/Gründe Beitrag/Beiträge Vorteil/Vorteile Nachteil/Nachteile
  Einfluss/Einflüsse Effekt/Effekte Unterschied/Unterschiede Schritt/Schritte
  Wert/Werte Bereich/Bereiche Fall/Fälle Markt/Märkte Arbeitsmarkt/Arbeitsmärkte
  Abschluss/Abschlüsse Hochschulabschluss/Hochschulabschlüsse Universitätsabschluss/Universitätsabschlüsse
  Lebenslauf/Lebensläufe Aspekt/Aspekte Eindruck/Eindrücke Faktor/Faktoren
  Zugang/Zugänge Vortrag/Vorträge Text/Texte Aufsatz/Aufsätze Standpunkt/Standpunkte
  Kampf/Kämpfe Grundsatz/Grundsätze Lohn/Löhne Erfolg/Erfolge Weg/Wege
  Schutz Feminismus Lebensstil/Lebensstile
`,
);
register(
  "n",
  `
  System/Systeme Land/Länder Seminar/Seminare Ziel/Ziele Argument/Argumente
  Gefühl/Gefühle Recht/Rechte Leben/Leben Studium/Studien Geschlecht/Geschlechter
  Gesetz/Gesetze Ding/Dinge Team/Teams Mittel/Mittel Studienziel/Studienziele
  Gewissen Unternehmen/Unternehmen Fach/Fächer Feld/Felder Gebiet/Gebiete
`,
);
// Keep the inflection of common workplace, everyday and academic groups
// together. Store both forms explicitly, including non-regular plurals.
register(
  "f",
  `
 Person/Personen Gruppe/Gruppen Klasse/Klassen Besprechung/Besprechungen
 Fortbildung/Fortbildungen Konferenz/Konferenzen Debatte/Debatten Lesung/Lesungen
 Sitzung/Sitzungen Untersuchung/Untersuchungen Methode/Methoden Studie/Studien
 Regelung/Regelungen Vorschrift/Vorschriften Annahme/Annahmen Folge/Folgen
 Auswirkung/Auswirkungen Voraussetzung/Voraussetzungen Veränderung/Veränderungen
 Herausforderung/Herausforderungen Organisation/Organisationen Einrichtung/Einrichtungen
 Erfahrung/Erfahrungen Bedingung/Bedingungen Kundin/Kundinnen
 Kollegin/Kolleginnen Mitarbeiterin/Mitarbeiterinnen Prüfung/Prüfungen Vermieterin/Vermieterinnen
 Unterstützung Zukunft Zusammenarbeit Kultur Region/Regionen Freizeit
 Leistung/Leistungen Bildung Forschung Wohnung/Wohnungen Unterkunft/Unterkünfte
 Gesellschaft/Gesellschaften Tätigkeit/Tätigkeiten Veranstaltung/Veranstaltungen
 Abteilung/Abteilungen Gemeinde/Gemeinden Branche/Branchen Stadtverwaltung/Stadtverwaltungen
`,
);
// The same head can follow several different prepositions in one letter.
// Keep the masculine and feminine rental roles distinct.
register(
  "m",
  `
 Vermieter/Vermieter Workshop/Workshops Kongress/Kongresse Wettbewerb/Wettbewerbe
 Austausch Sprachunterricht Integrationskurs/Integrationskurse
 Beleg/Belege Teil/Teile Mitarbeiter/Mitarbeiter
 Teilnehmer/Teilnehmer Schüler/Schüler Arbeitgeber/Arbeitgeber
 Arbeitnehmer/Arbeitnehmer Ansprechpartner/Ansprechpartner Betreuer/Betreuer
 Kursleiter/Kursleiter Schulabschluss/Schulabschlüsse Wohnraum
`,
);
register(
  "n",
  `
 Buch/Bücher Referat/Referate Treffen/Treffen
 Verfahren/Verfahren Programm/Programme Modell/Modelle
 Experiment/Experimente Konzept/Konzepte Training/Trainings
 Interview/Interviews Produkt/Produkte Gebäude/Gebäude
`,
);
// Ordinary concrete and abstract heads share the existing article,
// inflection and capitalization checks. Only list attested plural forms;
// never synthesize a plural in a mass-noun context.
register(
  "f",
  `
 Verbindung/Verbindungen Fabrik/Fabriken Industrie/Industrien Umwelt Natur
 Versorgung Verbesserung/Verbesserungen Beziehung/Beziehungen
 Vorbereitung/Vorbereitungen Erziehung Sicherheit Notwendigkeit/Notwendigkeiten
 Konkurrenz Gegenwart Vergangenheit Bevölkerung/Bevölkerungen Umgebung/Umgebungen
 Schwierigkeit/Schwierigkeiten Energie Gleichberechtigung Gleichheit Wissenschaft/Wissenschaften
`,
);
// Everyday nouns only count with their capital: "die suche", "ihr regen" and
// "das laden" hold verbs.
const capitalOnly = new Set<string>();
for (const gender of ["m", "f", "n"] as const)
  for (const pair of everydayNouns[gender].trim().split(/\s+/u)) {
    const [singular, plural = ""] = pair.split("/") as [string, string?];
    if (singulars.has(singular.toLowerCase())) continue;
    register(gender, pair);
    capitalOnly.add(singular.toLowerCase());
    if (plural) {
      capitalOnly.add(plural.toLowerCase());
      capitalOnly.add(dativePluralOf(plural).toLowerCase());
    }
  }
// These forms can also be oblique singular nouns, substantivized adjectives
// or plural-only nouns. Use them only when the article already fixes the
// adjective ending. Never change their number or invent a singular.
const adjectiveOnly =
  /^(?:Menschen|Studenten|Kollegen|Kosten|Leute|Leuten|Geschäftsleute|Ferien|Mitarbeiter|Arbeitgeber|Schüler|Arbeiter|Feministen|Beschäftigten|Studierenden)$/u;

const explanations = {
  capital: {
    fa: "این واژه در این عبارت اسم است و در آلمانی با حرف بزرگ شروع می‌شود.",
    de: "Hier steht ein Nomen. Schreibe seinen Anfangsbuchstaben groß.",
    en: "This word is a noun here. Start German nouns with a capital letter.",
  },
  article: {
    fa: "حرف تعریف را با جنس و حالت دستوری اسم هماهنگ کن.",
    de: "Passe den Artikel an das Geschlecht und den Fall des Nomens an.",
    en: "Match the determiner to the gender and case of the noun.",
  },
  adjective: {
    fa: "پایانهٔ صفت به حرف تعریف، جنس و حالت اسم بستگی دارد.",
    de: "Die Adjektivendung richtet sich nach Artikel, Geschlecht und Fall.",
    en: "The adjective ending depends on the determiner, gender and case.",
  },
  comparative: {
    fa: "صفت تفضیلی ‑er را نگه می‌دارد و پیش از اسم پایانهٔ صفت هم می‌گیرد.",
    de: "Der Komparativ behält -er und bekommt vor dem Nomen noch die Adjektivendung.",
    en: "A comparative keeps -er and takes the adjective ending as well in front of a noun.",
  },
  plural: {
    fa: "این اسم جمع در حالت داتیو به پسوند n نیاز دارد.",
    de: "Im Dativ Plural bekommt dieses Nomen ein zusätzliches n.",
    en: "Add n to this plural noun in the dative.",
  },
};

// Alle and dieser-type articles also govern a weak adjective ending.
const determiner =
  /^(?:der|die|das|dem|den|des|alle|allen|aller|(?:ein|kein|mein|dein|sein|ihr|unser|dies|jed)(?:e|er|em|en|es)?|euer|eure[nmrs]?|im|am|beim|vom|zum|zur|ins)$/u;
const number =
  /^(?:[2-9]|[1-9]\d+|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|mehreren|vielen|einigen|wenigen|beiden)$/u;
// Only reviewed stems may lose an ending. A generic suffix rule could
// strip the end of an unrelated word, or the umlaut in a comparative.
const adjective =
  // Attributive adjectives are recognized by a checked stem and ending.
  /^(rot|blau|gelb|schwarz|weiß|grün|modern|verfügbar|betroffen|bisherig|langfristig|international|fremd|deutsch|englisch|interessant|bezahlbar|persönlich|allgemein|beruflich|unabhängig|erforderlich|verantwortlich|gemeinsam|kommend|anstehend|einzig|aktuell|neu|alt|älter|jünger|schön|klein|groß|gut|wichtig|richtig|falsch|frei|teuer|teur|günstig|billig|lang|kurz|warm|hell|schnell|freundlich|nett|passend|gemütlich|ruhig|dringend|eigen|nächst|letzt|erst|zweit|privat|ander|offen|einfach|ganz|weiter|zusätzlich|klar|kalt|jung|sozial|politisch|wirtschaftlich|finanziell|wissenschaftlich|unterschiedlich|verschieden|zuständig|schlecht|positiv|negativ|spezifisch|zentral|einzeln|besonder|gering|gleich|hoh|entscheidend|notwendig|öffentlich|tatsächlich|wirklich|größer|größt|kleiner|ähnlich|traditionell|echt|beid|möglich|besser|heutig|relevant|gesamt|fachlich|täglich|europäisch|erfolgreich|wesentlich|bewährt)(?:e|en|es|em|er)$/u;
// These have no comparative of their own: "eine anderer Stadt als Rom".
const fixedDegree =
  /^(?:ander|beid|beruflich|besonder|deutsch|einzeln|einzig|englisch|erst|europäisch|fachlich|ganz|gemeinsam|gesamt|größt|heutig|international|kommend|letzt|nächst|anstehend|bisherig|täglich|unterschiedlich|verschieden|weiter|zweit|eigen|älter|jünger|größer|kleiner|besser)er$/u;
// "ein besser Buch": the umlaut or the stem shows the comparative.
const bareComparative =
  /^(älter|ärmer|besser|dümmer|gesünder|größer|härter|höher|jünger|kälter|klüger|kürzer|länger|näher|schärfer|schwächer|stärker|wärmer)$/u;
/** "als Rom", "als ich", "als du denkst", but not "als Ferienhaus". */
function compares(after: string) {
  const than =
    /^(?: \p{Ll}[\p{Ll}-]*){0,4}(,)? als (?!(?:ob|wenn|Kind)\b)([\p{L}-]+)([^.!?;:]*)/u.exec(
      after,
    );
  if (!than) return false;
  const [, comma, next, rest] = than;
  // "kein schöner Glück, als einem Freund zu helfen"
  if (comma)
    return (
      next === "zu" ||
      (/ zu \p{Ll}+n$/u.test(rest!) &&
        !/^(?:ich|du|er|sie|es|wir|ihr|man|der|die|das)$/iu.test(next!)) ||
      /(?:^| )(?:annahm|dach|denk|erwarte|gedacht|geglaubt|glaub|hoff|mein|sag|vermute)\p{Ll}*(?: |$)/u.test(
        rest!,
      )
    );
  return !(/^\p{Lu}/u.test(next!) && nounGender(next!));
}
const pluralArticle =
  /^(?:den|meinen|deinen|seinen|ihren|unseren|euren|keinen|diesen)$/u;
const directObject =
  /(?:^| )(?:ich|du|er|sie|es|wir|ihr|man) (?:hab(?:e|en|t)|hat|hast|möchte(?:st|n|t)?|(?:brauch|such|kauf|bestell|buch|miet|schreib|bekomm|wünsch|plan|mach|besuch|reservier|find|seh|les|bezahl)(?:e|st|t|en|est|et)|will|wollen|willst|wollt|hätte(?:st|n|t)?) (?:heute |morgen |gestern |jetzt |noch |schon |lange |gern |gerne |auch |nur |unbedingt |dringend |endlich |wieder |leider |nicht |mir |uns ){0,4}$/u;
const invertedObject =
  /(?:^| )(?:habe|hast|hat|haben|habt|brauche|braucht|brauchen|suche|sucht|suchen|möchte|möchten|möchtest|will|wollen) (?:ich|du|wir|er|sie|ihr|man) (?:noch |heute |morgen |auch |gern |gerne ){0,2}$/u;

// A separated auxiliary and lexical verb can enclose the recipient, a
// time and the object. Require an overt subject as well as an action so
// "Gestern hat mir ein Freund geschrieben" keeps its nominative.
const objectFrame =
  /(?:^| )(?:(?:ich|du|er|sie|wir|ihr) (?:habe|hast|hat|haben|habt|hatte|hatten|möchte|möchten|will|wollen|muss|müssen|kann|können)|(?:habe|haben|hat|habt|möchte|möchten|können|könnten|kannst|könntest|würden) (?:ich|du|er|sie|wir|ihr)) (?:[\p{L}-]+ ){1,7}$/u;
const objectAction =
  /^(?:für (?:den |die |das )?[\p{L}-]+ )?(?:kaufen|gekauft|bestellen|bestellt|reservieren|reserviert|buchen|gebucht|finden|gefunden|schenken|geschenkt|geben|gegeben|bekommen|schicken|geschickt|schreiben|geschrieben|bringen|gebracht|machen|gemacht|mieten|gemietet|vereinbaren|vereinbart|brauchen|gebraucht|suchen|gesucht|abholen|abgeholt|beantragen|beantragt|erhalten|nehmen|genommen|besuchen|besucht|anrufen|angerufen)(?: |$)/u;

// Keep only bounded time and purpose adjuncts after a transitive verb.
const transitiveWithAdjunct =
  /\b(?:(?:ich|wir|er|sie|du|ihr) (?:such|buch|brauch|bestell|kauf|schreib|reservier)(?:e|st|t|en)|(?:suche|suchen|brauche|brauchen|braucht|kaufen|kaufe|buchen|buche) (?:ich|du|er|sie|wir|ihr)) (?:schon |noch )?(?:für (?:heute|morgen|übermorgen|später|(?:die|das|den) \p{L}+)|(?:nächste|letzte|diese|jede) woche|(?:jeden|diesen|nächsten|letzten) (?:tag|monat|abend)|seit (?:\d+|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn) (?:tagen|wochen|monaten|jahren)) $/u;

function governedCase(
  before: string,
  prep: string,
  noun: string,
  /** The same words with their capitals: "ihr eigenes Leben in" has no verb. */
  written: string,
): Case | undefined {
  if (prep === "für" && /\bwas\b/u.test(before)) return;
  if (prep === "aus" && /\b(?:von|vom)\b/u.test(before)) return;
  if (prep === "um" && !/\b(?:gehen|geht|ging|bitte|bitten) um $/u.test(before))
    return;
  // A basis takes the dative after auf. A different verb can select
  // accusative, so match the governor immediately before the preposition.
  if (
    prep === "auf" &&
    /\b(?:basiert|basieren|basierte|basierten|beruht|beruhen|beruhte|beruhten) auf $/u.test(
      before,
    )
  )
    return "dat";
  // An article after a preposition can instead be a relative pronoun.
  if (/^(?:mit|bei|von|aus|seit|zu|für|ohne|gegen|um|durch)$/u.test(prep)) {
    if (
      /(?:,|\bund|\boder) \p{L}+ $/u.test(before) &&
      !(
        prep === "mit" &&
        /^(?:Zug|Bus|Straßenbahn|U-Bahn|S-Bahn|Bahn|Auto|Taxi|Fahrrad)$/u.test(
          noun,
        )
      )
    )
      return;
    return /^(?:mit|bei|von|aus|seit|zu)$/u.test(prep) ? "dat" : "acc";
  }
  // "Wir wohnen in …" names a place. In "in die falsche Richtung arbeiten"
  // and "in den Tag hinein leben" the noun is no place.
  if (staysIn.test(written) && !/^(?:Richtung|Tag|Nacht|Zukunft)$/u.test(noun))
    return "dat";
  if (
    !/\bes hat\b/u.test(before) &&
    (directObject.test(before) || invertedObject.test(before))
  )
    return "acc";
  return;
}
const staysIn =
  /(?:^| )(?:(?:wohn|leb)(?:e|st|t|en|te|test|ten|tet)|arbeit(?:e|est|et|en|ete|etest|eten|etet)|studier(?:e|st|t|en|te|ten)|schl(?:afe|äfst|äft|afen|aft|ief|iefen)|sitz(?:e|t|en)|saß(?:en)?|bleib(?:e|st|t|en)|blieb(?:en)?) (?:(?:ich|du|er|sie|es|wir|ihr|man|jetzt|heute|noch|schon|gern|gerne|oft|immer|zurzeit|momentan|zusammen|allein|auch|nur|seit \p{L}+ (?:jahren|monaten|wochen)) ){0,3}in $/u;

function inflect(article: string, gender: Gender | "p", kind: Case) {
  // Dieser and jeder carry the strong determiner ending, including
  // nominative masculine and the neuter nominative/accusative pair.
  const strong = /^(dies|jed)(?:e|er|en|em|es)$/u.exec(article);
  if (strong) {
    if (strong[1] === "jed" && gender === "p") return;
    const form = germanArticle("der", gender, kind);
    if (form)
      return (
        strong[1]! +
        (
          { der: "er", die: "e", das: "es", den: "en", dem: "em" } as Record<
            string,
            string
          >
        )[form]!
      );
  }
  if (/^(?:euer|eure[nmrs]?)$/u.test(article)) {
    const form = germanArticle("dein", gender, kind);
    return form === "dein" ? "euer" : form?.replace(/^dein/u, "eur");
  }
  if (article.startsWith("kein")) {
    const result = germanArticle(article.slice(1), gender, kind);
    return result && "k" + result;
  }
  return germanArticle(article, gender, kind);
}

// On its own, a non-directional preposition or verb may not identify
// the case. Use the ending only if all readings of this determiner and
// head agree, leaving ambiguous masculine ein + noun phrases alone.
function sharedEnding(
  article: string,
  gender: Gender | undefined,
  plural: boolean,
  noun: string,
) {
  if (
    plural &&
    /^(?:die|der|den|alle|allen|aller|diese|diesen|dieser|(?:kein|mein|dein|sein|ihr|unser|eur)e(?:n|r)?)$/u.test(
      article,
    )
  )
    return "en";
  // An article with incompatible gender can itself be the error. Leave
  // that group to a rule that can identify the object or recipient:
  // "einer gute Fall", "nach eines neues Land", "mit einem gute Idee".
  if ((article === "einen" || article === "den") && gender !== "m") return;
  if (!plural && gender) {
    const feminine = /^(?:einer|zur)$/u.test(article);
    const other = /^(?:dem|des|einem|eines|beim|vom|im|am|zum)$/u.test(article);
    if (feminine ? gender !== "f" : other && gender === "f") return;
    if (/^(?:des|eines)$/u.test(article) && !/(?:s|n)$/u.test(noun)) return;
  }
  if (
    /^(?:den|dem|des|einen|einem|einer|eines|beim|vom|im|am|zum|zur)$/u.test(
      article,
    )
  )
    return "en";
  if (gender === "f") {
    // Der may itself be the error. A true dative is handled separately
    // once the governing preposition establishes the case.
    if (/^(?:die|eine|keine|jede|diese)$/u.test(article)) return "e";
  }
  if (gender === "n") {
    if (article === "das" || article === "dieses") return "e";
    if (article === "ein" || article === "kein") return "es";
  }
  if (gender === "m" && article === "der") return "e";
  return;
}

/** The gender of a listed noun, for a noun in its singular form only. */
export const nounGender = (noun: string) =>
  singulars.get(noun.toLowerCase())?.gender;
/** Buch: Bücher. Undefined where the plural is not listed. */
export const germanPlural = (noun: string) =>
  singulars.get(noun.toLowerCase())?.plural || undefined;
export const germanPluralDative = (plural: string) => dativePluralOf(plural);
/** der Lehrer, die Lehrer: the form does not tell the number. */
export const samePlural = (noun: string) => {
  const entry = singulars.get(noun.toLowerCase());
  return !!entry && entry.plural === entry.singular;
};
/** Listed plural that is not also a singular: Regeln, Preise, not Zimmer. */
export const onlyPlural = (noun: string) =>
  (plurals.has(noun.toLowerCase()) || dativePlurals.has(noun.toLowerCase())) &&
  !singulars.has(noun.toLowerCase());
export function germanNounReview(
  text: string,
  support: Support,
): WritingIssue[] {
  if (text.length > 2400 || !/\s/u.test(text)) return [];
  const tokens = [...text.matchAll(/\p{L}+(?:-\p{L}+)*|\d+|[^\s]/gu)];
  const words = tokens.map((t) => t[0].toLowerCase());
  const result: WritingIssue[] = [];
  function add(
    i: number,
    replacement: string,
    kind: keyof typeof explanations,
  ) {
    const start = tokens[i]!.index!;
    const original = tokens[i]![0];
    if (original === replacement) return;
    if (
      kind === "article" &&
      words[i - 1] === "mit" &&
      memoryAfterMit(text.slice(0, start), text.slice(start))
    )
      return;
    // "eine schöner Stadt als Rom": the comparative keeps its -er.
    if (
      kind === "adjective" &&
      (bareComparative.test(original) ||
        (/\p{Ll}{2}er$/u.test(original) &&
          !fixedDegree.test(original) &&
          compares(
            text.slice(tokens[i + 1]!.index! + tokens[i + 1]![0].length),
          )))
    ) {
      if (!bareComparative.test(original))
        replacement = original + replacement.slice(original.length - 2);
      kind = "comparative";
    }
    result.push({
      start,
      end: start + original.length,
      original,
      replacement,
      ruleId: "draftNoun." + kind,
      // Name the form, so that two repairs in one sentence read differently.
      message:
        kind === "article" || kind === "adjective"
          ? explanations[kind][support].replace(
              /\.$/u,
              () => ": " + replacement + ".",
            )
          : explanations[kind][support],
    });
  }
  for (let i = 0; i + 1 < tokens.length && result.length < 7; i++) {
    const article = words[i]!;
    // A comma before die can open a relative clause, leaving the
    // adjective article-free: Menschen, die neue Kurse besuchen.
    if (words[i - 1] === "," && /^(?:die|der|das|den|dem)$/u.test(article))
      continue;
    const from = tokens[i]!.index!;
    if (inShortOrder(text, from, from + article.length)) continue;
    // "eine ein Party" has one article too many. Changing the second one
    // would leave "eine eine Party".
    if (
      /^ein(?:e[mnrs]?)?$/u.test(article) &&
      /^ein(?:e[mnrs]?)?$/u.test(words[i - 1] ?? "")
    )
      continue;
    // "das eine Kind und das andere": behind das, eine is an adjective. In
    // "Ist das eine Auto?" das stands alone and eine is the article.
    if (
      /^eine[mnrs]?$/u.test(article) &&
      // "ins eine Ohr hinein und zum anderen heraus"
      (/^(?:am|ans|aufs|beim|durchs|fürs|im|ins|ums|vom|zum|zur)$/u.test(
        words[i - 1] ?? "",
      ) ||
        (article === "eine" &&
          /^(?:das|dieses|jenes|jedes)$/u.test(words[i - 1] ?? ""))) &&
      !(
        /^(?:ist|war|wäre)$/u.test(words[i - 2] ?? "") &&
        /^[?!.,;:]?$/u.test(words[i - 3] ?? "") &&
        /^[?!.,;]?$/u.test(words[i + 2] ?? "")
      )
    )
      continue;
    const counted = number.test(article);
    if (!counted && !determiner.test(article)) continue;
    // An intensifier changes the adjective offset but never its case.
    const adj =
      i +
      (/^(?:sehr|besonders|wirklich|relativ|äußerst)$/u.test(words[i + 1]!)
        ? 2
        : 1);
    const stem =
      adjective.exec(tokens[adj]?.[0] ?? "")?.[1] ??
      (/^(?:ein|kein|mein|dein|sein|ihr|unser|eur)/u.test(article)
        ? bareComparative.exec(tokens[adj]?.[0] ?? "")?.[1]
        : undefined);
    const head = stem ? adj + 1 : i + 1;
    const word = words[head];
    if (!word) continue;
    if (
      capitalOnly.has(word) &&
      tokens[head]![0] === word &&
      (!/^(?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|vielen|einigen|mehreren)$/u.test(
        article,
      ) ||
        germanVerbForms(word).length)
    )
      continue;
    const singular = singulars.get(word);
    // A fronted pronoun can precede the imperative buch. Read Das buch
    // as a noun only with support such as a determiner and predicate.
    if (
      word === "buch" &&
      tokens[head]![0] === "buch" &&
      !stem &&
      (/^(?:den|die)$/u.test(article) ||
        (article === "das" &&
          (i === 0 || /^[?!.,;:]$/u.test(words[i - 1]!)) &&
          !/^(?:ist|war|wäre|wird|hat|hatte|soll|sollte|kann|gefällt|fehlt|liegt|steht|kostet|gehört|heißt|erscheint|handelt|beschreibt|erzählt|finde|lese|habe|brauche)$/u.test(
            words[head + 1] ?? "",
          )))
    )
      continue;
    // Film can also be an imperative. Count its explicit plural separately.
    const plural =
      plurals.get(word) ??
      (counted && (word === "bücher" || word === "filme")
        ? { plural: word === "bücher" ? "Bücher" : "Filme" }
        : undefined);
    const dativePlural = dativePlurals.get(word);
    const token = tokens[head]![0];
    // "aus dem Wege", "mit dem Schiffe": the older dative of one thing. It
    // only looks like the plural.
    const one = plurals.get(word)?.singular;
    if (
      !singular &&
      one &&
      /m$/u.test(article) &&
      token === one[0]!.toUpperCase() + one.slice(1) + "e"
    )
      continue;
    // Neither a modifier nor a preposition should be promoted to a
    // homographic noun (Gewissen or the dative plural Wegen).
    if (token === "gewissen" || token === "wegen") continue;
    // "wie der weg war" says that someone was gone. "die rechten Worte" has an
    // adjective before a capitalized noun. "nahm an den ... 2009 teil" ends
    // with a separated prefix. None of them is a noun.
    if (
      // "Der eine mag Obst, ein anderer Gemüse": two people, two objects.
      (/^andere[rs]?$/u.test(words[adj] ?? "") &&
        /(?:^|[^\p{L}])(?:der|die|das) eine |(?:^|[^\p{L}])(?:einer|eine|mancher|manche) \p{Ll}+/iu.test(
          text.slice(0, tokens[i]!.index!).split(/[.!?]/u).at(-1)!,
        )) ||
      // "Wenn ein anderer recht hat"
      (token === "recht" &&
        /^(?:hab|hat|geb|gab|gib|behalt|behielt|behält|bekomm|bekam)\p{Ll}*$/u.test(
          words[head + 1] ?? "",
        )) ||
      (token === "weg" &&
        /^(?:ist|sind|war|waren|wäre)$/u.test(words[head + 1] ?? "") &&
        /^(?:[.!?,;]|$)/u.test(words[head + 2] ?? "")) ||
      (token === "rechten" && /^\p{Lu}/u.test(tokens[head + 1]?.[0] ?? "")) ||
      (token === "teil" && counted && /^[.!?,;]?$/u.test(words[head + 1] ?? ""))
    )
      continue;
    // The older dative -e belongs to a single year: aus dem Jahre 1969.
    if (
      token === "Jahre" &&
      article === "dem" &&
      /^\d{3,4}$/u.test(words[head + 1] ?? "")
    )
      continue;
    // A neuter article can introduce an activity. The same spelling
    // in the plural lexicon is insufficient evidence to change number.
    if (
      /^(?:das|dem|des|ein|einem|eines|beim|vom|zum|im|ins|am)$/u.test(
        article,
      ) &&
      /^(?:arbeiten|reisen|fragen|antworten|mieten|leben|schreiben|unternehmen|kosten|lieben|zielen|fällen)$/u.test(
        word,
      )
    )
      continue;
    const endingOnly = !!stem && adjectiveOnly.test(token);
    if (!singular && !plural && !dativePlural && !endingOnly) continue;
    const capital =
      singular?.singular ?? plural?.plural ?? dativePlural ?? token;
    const following = tokens[head + 1]?.[0] ?? "";
    if (token !== capital && token !== word) continue;
    if (
      /^[-‐‑'’]$/u.test(following) ||
      /\r|\n/u.test(text.slice(tokens[i]!.index!, tokens[head]!.index!))
    )
      continue;
    const modifier =
      counted &&
      /^(?:fast|etwa|ungefähr|rund|knapp|über|mehreren|meinen|seinen|ihren|deinen|unseren|euren|den)$/u.test(
        words[i - 1] ?? "",
      );
    const prep = words[i - (modifier ? 2 : 1)] ?? "";
    // In "für bis zu fünf Kinder", bis zu expresses an upper limit
    // and does not impose the dative. Keep it only when the outer
    // preposition independently requires it, as in "mit bis zu ...".
    const prepIndex = i - (modifier ? 2 : 1);
    if (
      counted &&
      prep === "zu" &&
      words[prepIndex - 1] === "bis" &&
      !/^(?:mit|von|bei|aus|seit|zu|nach)$/u.test(words[prepIndex - 2] ?? "")
    )
      continue;
    // Das can be a pronoun followed by a time adjunct, e.g. "Wir tun
    // das nächstes Jahr". A clear article after a preposition or as the
    // determiner of an initial subject still requires the short ending.
    if (
      article === "das" &&
      /^(?:nächstes|letztes)$/u.test(words[adj] ?? "") &&
      /^(?:jahr|wochenende|quartal|mal|semester|halbjahr)$/u.test(word) &&
      !/^(?:auf|für|über|durch|in|an|gegen|um|ohne|bis)$/u.test(prep) &&
      !(
        i === 0 &&
        /^(?:ist|war|wäre|wird|bleibt|beginnt|endet|dauert|kommt|verging)$/u.test(
          following,
        )
      )
    )
      continue;
    if (tokens[i - 1]?.[0] === "MIT") continue;
    // A noun can be inside an attribute ("bei das Kind betreffenden
    // Fragen"). The article belongs to that attribute, not to bei. A
    // following determiner or inverted question with Sie starts a new group.
    if (
      /\p{Ll}+(?:e|en|em|er|es)$/u.test(following) &&
      !determiner.test(following) &&
      tokens[head + 2]?.[0] !== "Sie" &&
      /^\p{Lu}/u.test(tokens[head + 2]?.[0] ?? "")
    )
      continue;
    const before =
      words.slice(Math.max(0, i - 10), i).join(" ") + (i ? " " : "");
    // Leave the object of a following infinitive and the subject of
    // a seit-clause to the verb within their own group.
    if (
      startsGermanGroup(
        prep,
        before,
        text.slice(tokens[i]!.index!, tokens[i]!.index! + 180),
      )
    )
      continue;
    if (splitCompound(capital, following)) continue;
    // "im Verhältnis zu der anderer Länder": der stands for a noun that was
    // named before, and the plural is a genitive.
    if (
      /^(?:der|die|das|den|dem)$/u.test(article) &&
      /er$/u.test(words[adj] ?? "") &&
      stem &&
      (endingOnly || plural) &&
      token === capital &&
      (/^(?:als|auch|nicht|nur|oder|sondern|sowie|und|wie)$/u.test(prep) ||
        (/^(?:der|dem)$/u.test(article)
          ? /^(?:aus|bei|mit|nach|seit|von|zu)$/u.test(prep)
          : /^(?:durch|für|gegen|ohne|um)$/u.test(prep)))
    )
      continue;
    // "mit der Rechten": the right hand. "von der Wälder grünen Apotheken":
    // a genitive in front of the noun it belongs to.
    if (
      /^de[mr]$/u.test(article) &&
      !singular &&
      (token === "Rechten" ||
        (article === "der" &&
          !stem &&
          token === plural?.plural &&
          /^(?: \p{Ll}{3,}e[nmr])+ \p{Lu}/u.test(
            text.slice(tokens[head]!.index! + token.length),
          )))
    )
      continue;
    const first = Math.max(0, i - 10);
    let kind = governedCase(
      before,
      prep,
      capital,
      tokens
        .slice(first, i)
        .map((t, k) =>
          first + k === 0 ||
          /^(?:Sie|Ihr)$/u.test(t[0]) ||
          !/^\p{L}/u.test(tokens[first + k - 1]?.[0] ?? "")
            ? t[0].toLowerCase()
            : t[0],
        )
        .join(" ") + (i ? " " : ""),
    );
    // "Sie besucht mein Vater oft": the form says that he visits her. Only
    // the writer knows who was meant, so neither reading is changed.
    if (
      kind === "acc" &&
      (/^(?:der|mein|dein|sein|unser|euer)$/u.test(article) ||
        // "Morgen sucht Sie ein Arzt": the capital Sie does not go with sucht.
        // and after "Heute sucht sie ein Arzt" a question names both readings.
        (article === "ein" &&
          prep === "sie" &&
          (tokens[i - 1]?.[0] === "Sie" ||
            /(?:^| )(?:brauch|such)t sie $/u.test(before)))) &&
      singular?.gender === "m" &&
      personWord(capital) &&
      // The same holds for "Hat sie mein Vater angerufen?".
      /(?:^|[.!?,;:] )sie (?:besuch|brauch|find|seh|such)\p{Ll}* (?:\p{Ll}+ ){0,2}$|(?:^| )(?:hat|hatte|hätte|darf|kann|konnte|möchte|muss|musste|soll|sollte|will|wird|wollte|würde|\p{Ll}{2,}[^t]t) (?:sie|es) (?:\p{Ll}+ ){0,2}$/u.test(
        before,
      )
    )
      continue;
    // In a participation frame the preposition belongs to teilnehmen,
    // not to a directional or spatial phrase. Do not reach through a
    // conjunction, location or another verb to borrow its case.
    const action = words.slice(head + 1, head + 5).join(" ");
    const participates =
      prep === "an" &&
      /^(?:Kurs|Deutschkurs|Sprachkurs|Integrationskurs|Veranstaltung|Prüfung|Reise|Projekt|Treffen|Konferenz|Fortbildung|Kongress|Seminar|Workshop|Besprechung|Diskussion|Debatte|Wettbewerb|Programm|Training|Sitzung|Untersuchung|Studie|Ausflug|Feier|Spiel|Interview|Umfrage|Lesung|Gespräch)$/u.test(
        capital,
      ) &&
      /^(?:(?:aktiv|regelmäßig|gern|gerne|oft|persönlich|selbst|online) )?(?:teilnehm(?:e|en|t)|teilnimmst|teilnimmt|teilzunehmen|teilgenommen|teilnahm(?:en|st|t)?|teil)\b/u.test(
        action,
      );
    if (participates) kind = "dat";
    // "In den Häuser": in front of a plural, den is always dative.
    if (
      !kind &&
      article === "den" &&
      plural &&
      !singular &&
      token === capital &&
      /^(?:an|auf|hinter|in|neben|über|unter|vor|zwischen)$/iu.test(
        words[i - 1] ?? "",
      ) &&
      // "auf den Kinder Scout": the first half of a name is no plural.
      (/^(?:Städte|Länder|Orte|Dörfer|Monate|Jahre)$/u.test(token) ||
        !/^\s+\p{Lu}/u.test(text.slice(tokens[head]!.index! + token.length)))
    )
      kind = "dat";
    // "in einer Stunde" and "vor einem Jahr" locate a point in time.
    if (
      /^(?:in|vor)$/u.test(prep) &&
      /^eine?$/u.test(article) &&
      /^(?:Sekunde|Minute|Stunde|Tag|Woche|Monat|Jahr|Weile)$/u.test(capital)
    )
      kind = "dat";
    // "nach eine lange Reise": time takes nach with the dative. For a place
    // it depends on the noun (in ein anderes Land), so leave that open.
    if (!kind && prep === "nach" && /^(?:eine?|kein|keine)$/u.test(article)) {
      if (
        !/^(?:Reise|Arbeit|Schule|Essen|Frühstück|Mittagessen|Abendessen|Film|Kurs|Stunde|Minute|Tag|Woche|Monat|Jahr|Weile|Pause|Prüfung|Unterricht|Spaziergang|Krankheit|Operation|Gespräch|Sitzung|Besprechung|Party|Feier|Urlaub|Streit|Unfall|Nacht|Wanderung|Fahrt|Flug|Ausbildung|Studium|Konzert|Spiel|Training|Dusche|Mahlzeit|Zeit|Diskussion|Trennung|Hochzeit)$/u.test(
          capital,
        ) ||
        /^(?:meinung|ansicht|erfahrung|auffassung|reihe|schätzung)$/u.test(
          words[i - 2] ?? "",
        )
      )
        continue;
      kind = "dat";
    }
    // In "In eine Gespräch sagt er" and "innerhalb ein Woche" gender and case
    // are both open. Repairing only the gender would teach the wrong case.
    if (
      !kind &&
      /^eine?$/u.test(article) &&
      ((i === 1 &&
        /^(?:in|an|auf|vor|unter|über|hinter|neben|zwischen)$/u.test(prep)) ||
        /^(?:innerhalb|außerhalb|während|wegen|trotz|statt|anstatt|aufgrund)$/iu.test(
          words[i - 1] ?? "",
        ))
    )
      continue;
    // These verbs take a dative object. Never teach ein → eine Frau here.
    if (
      !kind &&
      /\b(?:begegn|helf|hilf|half|halfen|dank|folg|gehör|gefall|gefäll|gefiel|antwort|gratulier|vertrau|schad|droh|ähnel)\p{Ll}* (?:\p{L}+ )?$/u.test(
        before,
      )
    )
      continue;
    // Invariant nouns are not necessarily plural. In a nominative
    // group like der neue Mitarbeiter only the singular takes der here.
    if (
      !kind &&
      singular &&
      plural &&
      article === "der" &&
      singular.gender === "m" &&
      stem &&
      words[adj] === stem + "e"
    )
      continue;
    // The form of Lehrer or Vermieter alone does not determine number.
    // With der immediately before a bare masculine role and a speech
    // verb immediately after it, mit requires the singular dative dem.
    if (
      kind === "dat" &&
      prep === "mit" &&
      article === "der" &&
      !stem &&
      singular?.gender === "m" &&
      singular.singular === singular.plural &&
      /^(?:sprechen|gesprochen|reden|geredet|telefonieren|telefoniert|verhandeln|verhandelt|diskutieren|diskutiert|arbeiten|gearbeitet)$/u.test(
        following,
      )
    ) {
      add(i, "dem", "article");
      continue;
    }
    // An overtly plural article and weak adjective after a dative
    // preposition identify plural teachers even though Lehrer is invariant.
    if (
      kind === "dat" &&
      singular &&
      plural &&
      article === "die" &&
      stem &&
      singular.gender === "m" &&
      words[adj] === stem + "en" &&
      /er$/u.test(token)
    ) {
      add(i, "den", "article");
      add(head, dativePluralOf(token), "plural");
      continue;
    }
    // A separated auxiliary can follow und or an explicit place adverb.
    // Require a direct transitive participle before changing feminine
    // articles or choosing masculine accusative over a nominative.
    if (
      !kind &&
      singular &&
      !plural &&
      stem &&
      /\b(?:und |aber |dann )?(?:habe|habt|haben|hat|hast|hatte|hatten) (?:dort |hier |gestern |heute |schon |auch |gerade |noch |dann ){0,3}$/u.test(
        before,
      ) &&
      /^(?:gekauft|bestellt|besucht|gefunden|gemietet|gelesen|gesehen|erhalten|bekommen|geschrieben|gebucht|beantragt|ausgewählt|gewählt|reserviert|gemacht)\b/u.test(
        action,
      ) &&
      !/\b(?:worden|werden|wird|wurde|sein|ist|werden|kann|hat)\b/u.test(
        words.slice(head + 2, head + 4).join(" "),
      )
    )
      kind = "acc";
    // In an ohne ... zu clause the infinitive governs the object. Only
    // unambiguous transitive verbs license overriding a possible dative.
    // Both öffnen and zahlen can leave an object implicit and name
    // only the recipient. Require a concrete door or financial object.
    const infinitive = words[head + 2] ?? "";
    const infinitiveObject =
      prep === "ohne" &&
      words[head + 1] === "zu" &&
      (/^(?:lesen|kennen|prüfen|beachten|verstehen|kaufen|unterschreiben|verlassen|besuchen)$/u.test(
        infinitive,
      ) ||
        (infinitive === "öffnen" &&
          /^(?:tür|fenster|brief|paket|tor)$/u.test(word)) ||
        (/^(?:bezahlen|zahlen)$/u.test(infinitive) &&
          /^(?:preis|betrag|rechnung|gebühr|miete|kosten|geld)$/u.test(word)));
    if (infinitiveObject) kind = "acc";
    // For feminine heads the passive subject and the direct object
    // share die. Require both the weak -e and a local verb frame so
    // recipients and genitive modifiers keep der.
    if (
      !kind &&
      article === "der" &&
      singular?.gender === "f" &&
      stem &&
      words[adj] === stem + "e" &&
      token === capital &&
      ((/^(?:wird|wurde)$/u.test(prep) &&
        /^(?:besprochen|dargestellt|präsentiert|gezeigt|beschrieben|untersucht|diskutiert|vorgestellt|bewertet|erklärt)$/u.test(
          following,
        )) ||
        (/\b(?:weil|wenn|dass|obwohl) (?:ich|du|er|sie|wir|ihr) $/u.test(
          before,
        ) &&
          /^(?:(?:wie|als) (?:ein|eine|der|die|das) \p{L}+ )?(?:mach|leist|erledig|übernehm|prüf)(?:e|st|t|en|et)(?: |$)/u.test(
            words.slice(head + 1, head + 5).join(" "),
          )))
    ) {
      add(i, "die", "article");
      continue;
    }
    if (
      !kind &&
      (article === "ein" || article === "kein") &&
      singular?.gender === "m" &&
      !/\b(?:als|wie|dass|ob|wenn|weil|oder|aber)\b/u.test(before) &&
      ((objectFrame.test(before) &&
        objectAction.test(words.slice(head + 1, head + 5).join(" "))) ||
        transitiveWithAdjunct.test(before))
    ) {
      kind = "acc";
    }
    // Lower-case verbs can also be the plural spelling of a noun. Avoid
    // reading "sie fragen" or a nominalized activity into the learner's text.
    const ambiguous =
      /^(?:fragen|antworten|reisen|arbeiten|mieten|berichte|morgen|reise|hilfe|besuche|stelle|leben|recht|wert|mittel|unternehmen|ziele|leiste|lohne|wege|fühle|fälle|schutz|studien|wahl|rechten?|kosten|grund|seiten|fällen|werte|zielen|lieben)$/u.test(
        word,
      );
    // A definite plural after für/durch/gegen has an accusative article.
    // Do not guess on invariant forms (Zimmer) or weak nouns (Studenten).
    if (
      !singular &&
      plural &&
      kind === "acc" &&
      /^(?:für|durch|gegen)$/u.test(prep) &&
      /^(?:den|die|dem|der|das|des)$/u.test(article) &&
      token === capital
    ) {
      add(i, "die", "article");
      if (stem) add(adj, stem + "en", "adjective");
      continue;
    }
    // "mit dem Spielen von Karten": the activity, not several games.
    if (
      !singular &&
      token === capital &&
      /^(?:das|dem|dieses|diesem)$/u.test(article) &&
      // "in dem Bergen", "an dem Tagen": a place or a time, no activity.
      !/^(?:an|auf|aus|hinter|in|neben|über|unter|zwischen)$/u.test(prep) &&
      !/^(?:Berg|Tag)en$/u.test(token) &&
      germanVerbForms(word).some(([, form]) => form === "infinitive")
    )
      continue;
    if (
      (plural || dativePlural) &&
      (counted ||
        pluralArticle.test(article) ||
        (!singular &&
          /^(?:die|der|dem|das|diese|dieser|meine|deine|ihre|seine|unsere|eure|keine)$/u.test(
            article,
          ))) &&
      (kind === "dat" ||
        (prep === "vor" &&
          counted &&
          /^(?:Tage|Monate|Jahre)$/u.test(capital))) &&
      (token === capital || !ambiguous) &&
      !/^(?:alten?|lange[nmr]?|dauernde[nmr]?)$/u.test(following)
    ) {
      if (!counted) {
        const next = inflect(article, "p", "dat");
        if (next)
          add(
            i,
            /^[A-Z]/u.test(tokens[i]![0])
              ? next[0]!.toUpperCase() + next.slice(1)
              : next,
            "article",
          );
      }
      if (stem) add(adj, stem + "en", "adjective");
      const target = dativePlural ?? dativePluralOf(capital);
      add(head, target, target === capital ? "capital" : "plural");
      continue;
    }
    // "3 besuchen" only has the letters of a dative plural. A capital alone
    // would leave the wrong form of the noun.
    if (counted && !singular && !plural && token === word) continue;
    if (token === word && !ambiguous) add(head, capital, "capital");
    // Plurals and embedded genitives often have no governing preposition.
    // Their visible article is enough to check a weak adjective directly.
    const sharedNomAcc =
      singular &&
      singular.gender !== "m" &&
      /^(?:ein|eine|kein|keine)$/u.test(article);
    // "in eine guter Umgebung": eine points to a direction, guter to a place.
    // Without a verb that decides, only the writer knows which one is meant.
    // "der neue Arbeiter", "der gute Freunde": a plural after der is a genitive
    // and needs the word it belongs to, as in "die Rechte der neuen Kollegen".
    const owner = tokens[i - 1]?.[0] ?? "";
    const looseGenitive =
      !singular &&
      (endingOnly || !!plural) &&
      /^(?:der|dieser)$/u.test(article) &&
      !/^(?:eine?[rs]?|keine?[rs]?|jede[rs]?|welche[rs]?|viele|einige|manche|mehrere|wenige|alle|zwei|drei|vier|fünf|sechs|meisten|wegen|während|trotz|statt|anstatt|aufgrund|innerhalb|außerhalb|mithilfe|infolge|angesichts|bezüglich|hinsichtlich|einschließlich)$/iu.test(
        owner,
      ) &&
      (!/^\p{Lu}/u.test(owner) || i < 2 || keepsForm(token));
    const openPlace =
      !kind &&
      /^(?:in|an|auf|hinter|neben|über|unter|vor|zwischen)$/u.test(prep) &&
      /^(?:die|eine|keine|meine|deine|seine|ihre|unsere|eure|diese)$/u.test(
        article,
      ) &&
      words[adj] === stem + "er";
    if (openPlace) continue;
    if (
      stem &&
      !counted &&
      !looseGenitive &&
      // "Heute haben wir alle verschiedene Aufgaben": alle goes with wir.
      !(
        /^(?:alle|beide)$/u.test(article) &&
        /^(?:wir|ihr|sie|uns|euch|die|diese)$/u.test(prep)
      ) &&
      // Leben and Zimmer do not reveal whether the intended head was
      // singular or plural. A mismatched determiner cannot settle it.
      !(singular && plural) &&
      (!singular || (!kind && !sharedNomAcc)) &&
      // "am berufliche Fähigkeiten": am has no plural, so it is the word in
      // front that is wrong, and the ending cannot follow from it.
      !(
        !singular &&
        (plural || dativePlural) &&
        /^(?:dem|des|einen|einem|einer|eines|beim|vom|im|am|zum|zur)$/u.test(
          article,
        )
      ) &&
      token === capital
    ) {
      const ending = sharedEnding(
        article,
        singular?.gender,
        Boolean(plural || dativePlural || endingOnly),
        word,
      );
      if (ending) add(adj, stem + ending, "adjective");
    }
    if (
      !singular ||
      counted ||
      // Bare ihr can be the recipient of a separate object: ihr Zeit geben.
      article === "ihr" ||
      (plural && !/^(?:ein|eine|einen|einem|einer)$/u.test(article))
    )
      continue;
    const gender = singular.gender;
    // A finite verb alone cannot rule out a recipient, a dative
    // experiencer ("der Frau ist kalt") or a predicative nominative.
    // A recipient after a verb is possible. Only a clear accusative
    // preposition can overrule this dative form in a simple noun group.
    const clearAcc =
      kind === "acc" &&
      (infinitiveObject || /^(?:für|durch|gegen)$/u.test(prep)) &&
      !/^\p{Lu}/u.test(following);
    if (
      kind !== "dat" &&
      !clearAcc &&
      /^(?:der|dem|\p{L}+(?:er|em))$/u.test(article)
    )
      continue;
    if (
      kind === "acc" &&
      /\b(?:sein|werden|bleiben|heißen)\b/u.test(
        words.slice(head + 1, head + 8).join(" "),
      )
    )
      continue;
    // Possessive + adjective is reviewed as one phrase by transfer-patterns.
    if (
      stem &&
      kind !== "dat" &&
      /^(?:mein|dein|sein|ihr|unser|euer|eur)/u.test(article)
    )
      continue;
    // Sentence-initial phrases can be fronted objects. In the absence of
    // a governor only use endings shared by nominative and accusative.
    const nounCase = kind ?? (sharedNomAcc ? "nom" : undefined);
    if (!nounCase || /^(?:des|eines|keines)$/u.test(article)) continue;
    const next = inflect(article, gender, nounCase);
    if (!next) continue;
    const original = tokens[i]![0];
    if (original !== article && !/^\p{Lu}\p{Ll}+$/u.test(original)) continue;
    add(
      i,
      original === article ? next : next[0]!.toUpperCase() + next.slice(1),
      "article",
    );
    if (stem) {
      const ending =
        nounCase === "dat" || (nounCase === "acc" && gender === "m")
          ? "en"
          : /^(?:der|die|das|dies(?:er|e|es)|jed(?:er|e|es))$/u.test(next) ||
              gender === "f"
            ? "e"
            : gender === "m"
              ? "er"
              : "es";
      add(adj, stem + ending, "adjective");
    }
  }
  return result;
}
