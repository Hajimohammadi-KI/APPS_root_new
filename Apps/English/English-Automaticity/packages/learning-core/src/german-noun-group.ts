import { germanPlural, nounGender } from "./german-noun-review";
import { germanVerbForms } from "./german-verb-table";
import { isGermanNoun } from "./local-writing";

// Which cases fit "den Kinder"? A determiner, its adjectives and the noun
// each allow some readings. Without a common one, the group is wrong, and the
// required case tells how it is written.
export type NounCase = "nom" | "acc" | "dat" | "gen";
export type NounGroupGender = "m" | "f" | "n" | "p";
interface Form {
  readonly gender: NounGroupGender;
  readonly cases: ReadonlySet<NounCase>;
  /** Protects a form that exists, but never names a repair. */
  readonly rare?: true;
}
const weakPlural = new Map(
  "Zeuge:Zeugen Elefant:Elefanten Affe:Affen Löwe:Löwen Hase:Hasen Planet:Planeten Praktikant:Praktikanten Assistent:Assistenten Musikant:Musikanten Pilot:Piloten Athlet:Athleten Spezialist:Spezialisten Optimist:Optimisten Pessimist:Pessimisten Extremist:Extremisten Feminist:Feministen Fotograf:Fotografen Philosoph:Philosophen Psychologe:Psychologen Biologe:Biologen Pädagoge:Pädagogen Konkurrent:Konkurrenten Lieferant:Lieferanten Produzent:Produzenten Mensch:Menschen Student:Studenten Kollege:Kollegen Kunde:Kunden Nachbar:Nachbarn Junge:Jungen Herr:Herren Tourist:Touristen Patient:Patienten Polizist:Polizisten Journalist:Journalisten Name:Namen Präsident:Präsidenten Architekt:Architekten Experte:Experten Gedanke:Gedanken Planet:Planeten Prinz:Prinzen Held:Helden Typ:Typen Soldat:Soldaten Buchstabe:Buchstaben Bauer:Bauern Franzose:Franzosen Vorfahr:Vorfahren Kandidat:Kandidaten Assistent:Assistenten Praktikant:Praktikanten Dozent:Dozenten Elefant:Elefanten Affe:Affen Hase:Hasen Löwe:Löwen Bär:Bären Neffe:Neffen Zeuge:Zeugen Bote:Boten Pilot:Piloten Musikant:Musikanten Demonstrant:Demonstranten Lieferant:Lieferanten Konsument:Konsumenten Produzent:Produzenten Absolvent:Absolventen Philosoph:Philosophen Fotograf:Fotografen Psychologe:Psychologen Biologe:Biologen Kommilitone:Kommilitonen Russe:Russen Türke:Türken Pole:Polen Grieche:Griechen Chinese:Chinesen Migrant:Migranten Automat:Automaten Komponist:Komponisten Spezialist:Spezialisten Jurist:Juristen Christ:Christen Idiot:Idioten Sklave:Sklaven Erbe:Erben Rabe:Raben Kamerad:Kameraden Klassenkamerad:Klassenkameraden Terrorist:Terroristen Feminist:Feministen Optimist:Optimisten Pessimist:Pessimisten Egoist:Egoisten Zivilist:Zivilisten Kapitalist:Kapitalisten Tyrann:Tyrannen Satellit:Satelliten Diamant:Diamanten Graf:Grafen Ochse:Ochsen Junggeselle:Junggesellen Geselle:Gesellen Insasse:Insassen Wille:Willen Glaube:Glauben Funke:Funken"
    .split(" ")
    .map((p) => p.split(":") as [string, string]),
);
const extra: Readonly<Record<"m" | "f" | "n", string>> = {
  m: "Pol/Pole Artikel/Artikel Staat/Staaten Verkauf/Verkäufe Verkehr Kunstmarkt/Kunstmärkte Ort/Orte Sport Spaß Stress Lärm Müll Strom Sinn/Sinne Zweck/Zwecke Rat Streit Alltag Bürger/Bürger Politiker/Politiker Professor/Professoren Dozent/Dozenten Kaufmann/Kaufleute Arbeiter/Arbeiter Arbeitsplatz/Arbeitsplätze Haushalt/Haushalte Absatz/Absätze Laptop/Laptops Schaden/Schäden Stand/Stände Zustand/Zustände Umstand/Umstände Anteil/Anteile Beginn Anfang/Anfänge Sturm/Stürme Stil/Stile Ast/Äste Kilometer/Kilometer Euro/Euro Meter/Meter Liter/Liter",
  f: "Meinungsfreiheit Bachelorarbeit/Bachelorarbeiten Masterarbeit/Masterarbeiten Ehe/Ehen Mode/Moden Kunst/Künste Macht/Mächte Kraft/Kräfte Partei/Parteien Fahrt/Fahrten Bank/Banken Zeile/Zeilen Tabelle/Tabellen Grafik/Grafiken Quelle/Quellen Technik/Techniken Liebe Ruhe Gewalt Armut Kleidung Werbung Ernährung Auswahl Nachfrage/Nachfragen Insel/Inseln Schweiz Türkei Ukraine Slowakei Mongolei",
  n: "Cholesterin Glyzerin Glycerin Ungleichgewicht/Ungleichgewichte Gleichgewicht Verhältnis/Verhältnisse Bedürfnis/Bedürfnisse Ereignis/Ereignisse Erlebnis/Erlebnisse Verständnis Einkommen/Einkommen Vermögen/Vermögen Verhalten Internet Interesse/Interessen Ende/Enden Volk/Völker Parlament/Parlamente Institut/Institute Phänomen/Phänomene Risiko/Risiken Konto/Konten Kapitel/Kapitel Diagramm/Diagramme Element/Elemente Merkmal/Merkmale Material/Materialien Gericht/Gerichte Alter Klima Werk/Werke Paar/Paare Opfer/Opfer Frauenrecht/Frauenrechte Menschenrecht/Menschenrechte Lebensmittel/Lebensmittel Mitglied/Mitglieder Gehalt/Gehälter Geräusch/Geräusche Gerät/Geräte Geheimnis/Geheimnisse",
};
// Frequent nouns of everyday texts, gender and plural.
const frequent: Readonly<Record<"m" | "f" | "n", string>> = {
  m: "Wagen/Wagen Tod Gedanke/Gedanken Arm/Arme Montag/Montage Dienstag/Dienstage Mittwoch/Mittwoche Donnerstag/Donnerstage Freitag/Freitage Samstag/Samstage Sonntag/Sonntage Moment/Momente Dank Nachmittag/Nachmittage Vormittag/Vormittage Mittag/Mittage König/Könige Hut/Hüte Verstand Geist/Geister See/Seen Frieden Schlaf Mut Teufel/Teufel Augenblick/Augenblicke Feind/Feinde Zweifel/Zweifel Amerikaner/Amerikaner Punkt/Punkte Witz/Witze Schatten/Schatten Reis Anwalt/Anwälte Schmerz/Schmerzen Alkohol Typ/Typen Schluss/Schlüsse Wille Schirm/Schirme Wolf/Wölfe Rest/Reste Grad/Grade Soldat/Soldaten Wissenschaftler/Wissenschaftler Rechner/Rechner Stock/Stöcke Künstler/Künstler Kanadier/Kanadier Dichter/Dichter Supermarkt/Supermärkte Charakter/Charaktere Sand Schatz/Schätze Japaner/Japaner Ausdruck/Ausdrücke Dieb/Diebe Fahrer/Fahrer Autor/Autoren Honig Bart/Bärte Geschmack/Geschmäcker Kerl/Kerle Sieg/Siege Doktor/Doktoren Humor Begriff/Begriffe Test/Tests Magen/Mägen Ärger Reichtum/Reichtümer Kuss/Küsse Engel/Engel Schriftsteller/Schriftsteller Esel/Esel Kauf/Käufe Fuchs/Füchse Respekt Lügner/Lügner Akzent/Akzente Hügel/Hügel Nebel Ofen/Öfen Knopf/Knöpfe Geruch/Gerüche Hof/Höfe Meister/Meister Klang/Klänge Zaun/Zäune Muttersprachler/Muttersprachler Fortschritt/Fortschritte Frosch/Frösche Motor/Motoren Brunnen/Brunnen Flügel/Flügel Ratschlag/Ratschläge Atem Zeitpunkt/Zeitpunkte Mangel/Mängel Hass Rasen/Rasen Bauer/Bauern Anblick/Anblicke Appetit Verlust/Verluste Blitz/Blitze Irrtum/Irrtümer Mist Teich/Teiche Süden Norden Westen Osten Gipfel/Gipfel Sack/Säcke Kommentar/Kommentare Dienst/Dienste Rauch Schwanz/Schwänze Ozean/Ozeane Richter/Richter Staub Bezug/Bezüge Handschuh/Handschuhe Schlag/Schläge Dummkopf/Dummköpfe Tempel/Tempel Gebrauch/Gebräuche Unsinn Gegner/Gegner Planet/Planeten Duft/Düfte Bau/Bauten Inhalt/Inhalte Kapitän/Kapitäne Turm/Türme Musiker/Musiker Stoff/Stoffe Abschied/Abschiede Ton/Töne Franzose/Franzosen Besitz Horizont/Horizonte Jäger/Jäger Übersetzer/Übersetzer Hahn/Hähne Bürgermeister/Bürgermeister Druck Verdacht Prinz/Prinzen Scherz/Scherze Kaiser/Kaiser Engländer/Engländer Schmetterling/Schmetterlinge Nachtisch Weltkrieg/Weltkriege Krieg/Kriege Fußboden/Fußböden Boden/Böden Roboter/Roboter Rotwein/Rotweine Wein/Weine Anspruch/Ansprüche Hafen/Häfen Abstand/Abstände Kellner/Kellner Mörder/Mörder Besitzer/Besitzer Hammer/Hämmer Geldbeutel/Geldbeutel Italiener/Italiener Held/Helden Rechtsanwalt/Rechtsanwälte Anfänger/Anfänger Lastwagen/Lastwagen Korb/Körbe Sessel/Sessel Felsen/Felsen Entschluss/Entschlüsse Partner/Partner Pilz/Pilze Zusammenhang/Zusammenhänge Kreis/Kreise Schrei/Schreie Vegetarier/Vegetarier Mord/Morde Eimer/Eimer Befehl/Befehle Brand/Brände Umgang Gegensatz/Gegensätze Leser/Leser Sonnenuntergang/Sonnenuntergänge Neid Ruhm Vorfall/Vorfälle Enkel/Enkel Nagel/Nägel Bach/Bäche Sonnenschein Gewinn/Gewinne Vorfahr/Vorfahren Besucher/Besucher Minister/Minister Heimweg/Heimwege Tanz/Tänze Füller/Füller Betrieb/Betriebe Aufenthalt/Aufenthalte Zorn Husten Verbrecher/Verbrecher Maler/Maler Einwohner/Einwohner Diener/Diener Stiefel/Stiefel Vorhang/Vorhänge Verkehrsunfall/Verkehrsunfälle Unfall/Unfälle Helm/Helme Schweizer/Schweizer Adler/Adler Gegenstand/Gegenstände Widerstand/Widerstände Einsatz/Einsätze Angriff/Angriffe Liebhaber/Liebhaber Ingenieur/Ingenieure Eintritt/Eintritte Anlass/Anlässe Kummer Bauernhof/Bauernhöfe Brauch/Bräuche Haufen/Haufen Glückwunsch/Glückwünsche Wunsch/Wünsche Orangensaft/Orangensäfte Saft/Säfte Schock/Schocks Europäer/Europäer Palast/Paläste Fleck/Flecken Flur/Flure Saal/Säle Klimawandel Wandel Rand/Ränder Friseur/Friseure Umschlag/Umschläge Fahrstuhl/Fahrstühle Hamburger/Hamburger Pfeffer Fleiß Prozess/Prozesse Mittelpunkt/Mittelpunkte Schuss/Schüsse Bezirk/Bezirke Spieler/Spieler Fußballspieler/Fußballspieler Täter/Täter Rahmen/Rahmen Ruf/Rufe Hintergrund/Hintergründe Akademiker/Akademiker Bewerber/Bewerber Verein/Vereine Kontext/Kontexte Forscher/Forscher Status Stadtteil/Stadtteile Nutzen Trend/Trends Manager/Manager Durchschnitt Zeitraum/Zeiträume Standard/Standards Ausweg/Auswege Bedarf Mieter/Mieter Überblick/Überblicke Wohlstand Kompromiss/Kompromisse Unternehmer/Unternehmer Bestandteil/Bestandteile Aufbau Tee/Tees Kuchen/Kuchen Käse Apfel/Äpfel Hunger Durst Regen Schnee Wind/Winde Himmel Stern/Sterne Mond/Monde Wald/Wälder Fluss/Flüsse Strand/Strände Berg/Berge Baum/Bäume Kopf/Köpfe Fuß/Füße Finger/Finger Zahn/Zähne Mund/Münder Rücken/Rücken Film/Filme Hund/Hunde Vogel/Vögel Fisch/Fische Ball/Bälle Schuh/Schuhe Rock/Röcke Mantel/Mäntel Pullover/Pullover Anzug/Anzüge Teller/Teller Löffel/Löffel Topf/Töpfe Schmuck Ring/Ringe Laden/Läden Park/Parks Roman/Romane Artikel/Artikel Satz/Sätze Buchstabe/Buchstaben Onkel/Onkel Opa/Opas Mitbewohner/Mitbewohner Verkäufer/Verkäufer Bäcker/Bäcker Koch/Köche Fernseher/Fernseher Kühlschrank/Kühlschränke Stress Sommer/Sommer Winter/Winter Frühling/Frühlinge Herbst/Herbste Spaziergang/Spaziergänge Test/Tests Hals/Hälse Bauch/Bäuche Körper/Körper Arzttermin/Arzttermine Ausländer/Ausländer Deutsche/Deutschen",
  f: "Erde Sache/Sachen Art/Arten Menge/Mengen Lust Weise/Weisen Schuld Lage/Lagen Rede/Reden Nähe Ahnung Mama/Mamas Seele/Seelen Mühe/Mühen Feier/Feiern Träne/Tränen Liste/Listen Dame/Damen Lüge/Lügen Form/Formen Hälfte/Hälften Flasche/Flaschen Geduld Million/Millionen Sorge/Sorgen Jugend Pause/Pausen Pflicht/Pflichten Pflanze/Pflanzen Reihe/Reihen Nummer/Nummern Kiste/Kisten Haut Religion/Religionen Wolke/Wolken Mathematik Gegend/Gegenden Maus/Mäuse Laune/Launen Intelligenz Ärztin/Ärztinnen Rose/Rosen Zunge/Zungen Post Weile Hölle Demokratie/Demokratien Maschine/Maschinen Grenze/Grenzen Schlange/Schlangen Prinzessin/Prinzessinnen Größe/Größen Tatsache/Tatsachen Königin/Königinnen Not/Nöte Mitte Schachtel/Schachteln Ferne Krawatte/Krawatten Ansicht/Ansichten Kälte Erlaubnis Waffe/Waffen Ehre/Ehren Stille Hitze Schulter/Schultern Vernunft Socke/Socken Kuh/Kühe Lippe/Lippen Union/Unionen Kritik/Kritiken Wäsche Mitternacht Nacht/Nächte Fliege/Fliegen Wut Stärke/Stärken Tugend/Tugenden Falle/Fallen Furcht Temperatur/Temperaturen Höhe/Höhen Null/Nullen Eile Strafe/Strafen Steuer/Steuern Aussicht/Aussichten Phantasie/Phantasien Fantasie/Fantasien Literatur/Literaturen Wüste/Wüsten Armee/Armeen Biene/Bienen Frucht/Früchte Spitze/Spitzen Nation/Nationen Spinne/Spinnen Höhle/Höhlen Kontrolle/Kontrollen Schauspielerin/Schauspielerinnen Grammatik/Grammatiken Erdbeere/Erdbeeren Armbanduhr/Armbanduhren Philosophie/Philosophien Kneipe/Kneipen Wunde/Wunden Bibel/Bibeln Krise/Krisen Anzahl Küste/Küsten Welle/Wellen Summe/Summen Puppe/Puppen Atmosphäre/Atmosphären Brust/Brüste Kerze/Kerzen Sekunde/Sekunden Krankenschwester/Krankenschwestern Flucht Flagge/Flaggen Stirn Ausnahme/Ausnahmen Aussprache/Aussprachen Pistole/Pistolen Panik Existenz/Existenzen Bushaltestelle/Bushaltestellen Last/Lasten Sängerin/Sängerinnen Schublade/Schubladen Vase/Vasen Niederlage/Niederlagen Ankunft Wärme Handtasche/Handtaschen Mütze/Mützen Linie/Linien Bühne/Bühnen Karriere/Karrieren Katastrophe/Katastrophen Aussage/Aussagen Tafel/Tafeln Hütte/Hütten Geige/Geigen Diät/Diäten Droge/Drogen Logik Leiche/Leichen Unschuld Briefmarke/Briefmarken Schande Maske/Masken Meile/Meilen Wiese/Wiesen Moschee/Moscheen Übung/Übungen Sünde/Sünden Mahlzeit/Mahlzeiten Klappe/Klappen Klimaanlage/Klimaanlagen Sendung/Sendungen Kugel/Kugeln Rache Speise/Speisen Hexe/Hexen Schlacht/Schlachten Erfindung/Erfindungen Braut/Bräute Lehre/Lehren Spur/Spuren Scheidung/Scheidungen Sekretärin/Sekretärinnen Grundlage/Grundlagen Sonnenbrille/Sonnenbrillen Schwäche/Schwächen Handschrift/Handschriften Sehnsucht/Sehnsüchte Münze/Münzen Figur/Figuren Mücke/Mücken Innenstadt/Innenstädte Ernte/Ernten Kanadierin/Kanadierinnen Ente/Enten Neugier Moral Wange/Wangen Straßenseite/Straßenseiten Tüte/Tüten Melodie/Melodien Physik Dauer Datei/Dateien Ausrede/Ausreden Flamme/Flammen Bücherei/Büchereien Rente/Renten Gestalt/Gestalten Seife/Seifen Runde/Runden Ware/Waren Oberfläche/Oberflächen Asche Jahreszeit/Jahreszeiten Nuss/Nüsse Faust/Fäuste Länge/Längen Treue Statue/Statuen Scheibe/Scheiben Masse/Massen Wurzel/Wurzeln Poesie Republik/Republiken Schrift/Schriften Brieftasche/Brieftaschen Taschenlampe/Taschenlampen Lampe/Lampen Rückkehr Anzeige/Anzeigen Kenntnis/Kenntnisse Tat/Taten Kultur/Kulturen These/Thesen Agentur/Agenturen Konsequenz/Konsequenzen Perspektive/Perspektiven Kompetenz/Kompetenzen Ebene/Ebenen Basis Anlage/Anlagen Hausarbeit/Hausarbeiten Erkenntnis/Erkenntnisse Tendenz/Tendenzen Aktion/Aktionen Fakultät/Fakultäten Struktur/Strukturen Hochschule/Hochschulen Postkarte/Postkarten Presse Technologie/Technologien Todesstrafe Rücksicht Toleranz Moralität Gelegenheit/Gelegenheiten Milch Butter Suppe/Suppen Tomate/Tomaten Kartoffel/Kartoffeln Banane/Bananen Orange/Orangen Zwiebel/Zwiebeln Schokolade/Schokoladen Pizza/Pizzen Wurst/Würste Sonne/Sonnen Luft Blume/Blumen Katze/Katzen Hand/Hände Nase/Nasen Jacke/Jacken Hose/Hosen Bluse/Blusen Brille/Brillen Uhr/Uhren Gabel/Gabeln Tasse/Tassen Brücke/Brücken Kirche/Kirchen Bibliothek/Bibliotheken Angst/Ängste Hoffnung/Hoffnungen Freude/Freuden Erinnerung/Erinnerungen Oma/Omas Verkäuferin/Verkäuferinnen Studentin/Studentinnen Lehrerin/Lehrerinnen Chefin/Chefinnen Schülerin/Schülerinnen Nachbarin/Nachbarinnen Cousine/Cousinen Musik E-Mail/E-Mails Dusche/Duschen Toilette/Toiletten Garage/Garagen Farbe/Farben Zahl/Zahlen Geburtstagsfeier/Geburtstagsfeiern Hochzeitsfeier/Hochzeitsfeiern Reaktion/Reaktionen Verschmutzung Digitalisierung Globalisierung Krankheit/Krankheiten Wahrheit/Wahrheiten",
  n: "Herz/Herzen Wort/Wörter Stück/Stücke Frühstück/Frühstücke Wörterbuch/Wörterbücher Lächeln Weihnachten Versprechen/Versprechen Messer/Messer Tennis Blut Klavier/Klaviere Schicksal/Schicksale Vergnügen/Vergnügen Wunder/Wunder Gold Schach Salz Loch/Löcher Wesen/Wesen Tor/Tore Unglück/Unglücke Jahrhundert/Jahrhunderte Gedächtnis/Gedächtnisse Gegenteil/Gegenteile Gehirn/Gehirne Gras/Gräser Gedicht/Gedichte Blatt/Blätter Erdbeben/Erdbeben Publikum Universum Talent/Talente Rad/Räder Gepäck Benehmen Netz/Netze Gewicht/Gewichte Grab/Gräber Zeug Insekt/Insekten Video/Videos Schwert/Schwerter Gemälde/Gemälde Gerücht/Gerüchte Motorrad/Motorräder Rätsel/Rätsel Bewusstsein Knie/Knie Tagebuch/Tagebücher Mobiltelefon/Mobiltelefone Geschirr Spielzeug/Spielzeuge Paradies/Paradiese Ufer/Ufer Maß/Maße Handtuch/Handtücher Klassenzimmer/Klassenzimmer Getränk/Getränke Vorhaben/Vorhaben Eisen Urteil/Urteile Vorurteil/Vorurteile Komma/Kommas Werkzeug/Werkzeuge Seil/Seile Zelt/Zelte Alphabet/Alphabete Schaf/Schafe Mehl Detail/Details Pech Benzin Gas/Gase Amt/Ämter Gift/Gifte Abenteuer/Abenteuer Passwort/Passwörter Elend Kissen/Kissen Mitleid Tal/Täler Lebewesen/Lebewesen Virus/Viren Lob Nest/Nester Schwimmbecken/Schwimmbecken Symbol/Symbole Sonnenlicht Licht/Lichter Chaos Monster/Monster Brett/Bretter Maul/Mäuler Taschentuch/Taschentücher Heimweh Datum/Daten Silber Picknick/Picknicks Stadtzentrum/Stadtzentren Zentrum/Zentren Kreuz/Kreuze Objekt/Objekte Niveau/Niveaus Bargeld Gastland/Gastländer Heimatland/Heimatländer Semester/Semester Vorbild/Vorbilder Fernsehen Abitur Haustier/Haustiere Tier/Tiere Prinzip/Prinzipien Unrecht Selbstbewusstsein Resultat/Resultate Vertrauen Motiv/Motive Gefängnis/Gefängnisse Wachstum Eigentum Wasser Brot/Brote Bier/Biere Fleisch Obst Gemüse/Gemüse Ei/Eier Eis Öl/Öle Essen Wetter Meer/Meere Feuer/Feuer Dorf/Dörfer Schloss/Schlösser Museum/Museen Theater/Theater Kino/Kinos Restaurant/Restaurants Café/Cafés Hemd/Hemden Kleid/Kleider Glas/Gläser Bett/Betten Sofa/Sofas Regal/Regale Schiff/Schiffe Flugzeug/Flugzeuge Ohr/Ohren Auge/Augen Gesicht/Gesichter Bein/Beine Haar/Haare Baby/Babys Mädchen/Mädchen Heft/Hefte Papier/Papiere Lied/Lieder Spiel/Spiele Fest/Feste Glück Schwimmbad/Schwimmbäder Dach/Dächer Stockwerk/Stockwerke Einkaufszentrum/Einkaufszentren Medikament/Medikamente Fieber Training/Trainings Fußballspiel/Fußballspiele Krankenhaus/Krankenhäuser Badezimmer/Badezimmer Wohnzimmer/Wohnzimmer Schlafzimmer/Schlafzimmer",
};
// Work, study, home, food, body, nature and leisure.
const everyday: Readonly<Record<"m" | "f" | "n", string>> = {
  m: "Gott/Götter Trainer/Trainer Sportler/Sportler Fußballer/Fußballer Spieler/Spieler Fahrer/Fahrer Verkäufer/Verkäufer Besucher/Besucher Bewerber/Bewerber Vermieter/Vermieter Mieter/Mieter Makler/Makler Handwerker/Handwerker Mechaniker/Mechaniker Elektriker/Elektriker Bäcker/Bäcker Metzger/Metzger Friseur/Friseure Kellner/Kellner Schauspieler/Schauspieler Sänger/Sänger Musiker/Musiker Künstler/Künstler Maler/Maler Schriftsteller/Schriftsteller Autor/Autoren Direktor/Direktoren Motor/Motoren Faktor/Faktoren Wissenschaftler/Wissenschaftler Forscher/Forscher Erfinder/Erfinder Gründer/Gründer Räuber/Räuber Dieb/Diebe Täter/Täter Richter/Richter Anwalt/Anwälte Zahnarzt/Zahnärzte Diebstahl/Diebstähle Konflikt/Konflikte Käfig/Käfige Schwerpunkt/Schwerpunkte Studiengang/Studiengänge Lehrling/Lehrlinge Sprachkurs/Sprachkurse Einkauf/Einkäufe Ausweis/Ausweise Führerschein/Führerscheine Fernseher/Fernseher Kühlschrank/Kühlschränke Löffel/Löffel Teller/Teller Topf/Töpfe Becher/Becher Rucksack/Rucksäcke Koffer/Koffer Regenschirm/Regenschirme Mantel/Mäntel Pullover/Pullover Rock/Röcke Anzug/Anzüge Schuh/Schuhe Bart/Bärte Zahn/Zähne Finger/Finger Bauch/Bäuche Hals/Hälse Berg/Berge Strand/Strände Vogel/Vögel Fisch/Fische Tiger/Tiger Frosch/Frösche Stern/Sterne Mond/Monde Sturm/Stürme Salat/Salate Pfeffer Schinken/Schinken Verein/Vereine Club/Clubs Wettkampf/Wettkämpfe Sieg/Siege Lohn/Löhne Betrieb/Betriebe Auftrag/Aufträge Umzug/Umzüge Flur/Flure Aufzug/Aufzüge Flughafen/Flughäfen Hafen/Häfen Bahnsteig/Bahnsteige Stau/Staus Unfall/Unfälle Notfall/Notfälle Brand/Brände Husten Schnupfen Aufsatz/Aufsätze Roman/Romane Comic/Comics Witz/Witze Traum/Träume Kuss/Küsse Ärger Hass Neid Wohnungsmarkt/Wohnungsmärkte Arbeitsmarkt/Arbeitsmärkte Vortrag/Vorträge Beitrag/Beiträge Kindergarten/Kindergärten Spielplatz/Spielplätze Bleistift/Bleistifte Stift/Stifte Kugelschreiber/Kugelschreiber Ordner/Ordner Drucker/Drucker Bildschirm/Bildschirme Laptop/Laptops Akku/Akkus Kalender/Kalender Empfang/Empfänge Kunde Chef/Chefs Kredit/Kredite Gewinn/Gewinne Verlust/Verluste Schaden/Schäden Schutz Druck Alkohol Honig Knochen/Knochen Rasen Teich/Teiche Bach/Bäche Hügel/Hügel Gipfel/Gipfel Urlaub/Urlaube Ausgang/Ausgänge Eingang/Eingänge Abflug/Abflüge",
  f: "Suche/Suchen Heirat/Heiraten Distanz/Distanzen Harmonie/Harmonien Feuerwehr/Feuerwehren Ideologie/Ideologien Ökonomie Psychologie Soziologie Biologie Chemie Physik Mathematik Informatik Germanistik Grammatik/Grammatiken Akademie/Akademien Epoche/Epochen Norm/Normen Sitte/Sitten Stufe/Stufen Kategorie/Kategorien Alternative/Alternativen Vielfalt Praxis Straftat/Straftaten Klausur/Klausuren Note/Noten Schulzeit Freizeit Arbeitszeit/Arbeitszeiten Studienzeit/Studienzeiten Arbeitswelt/Arbeitswelten Umwelt Gebühr/Gebühren Miete/Mieten Kaution/Kautionen Heizung/Heizungen Dusche/Duschen Badewanne/Badewannen Lampe/Lampen Decke/Decken Treppe/Treppen Garage/Garagen Terrasse/Terrassen Waschmaschine/Waschmaschinen Spülmaschine/Spülmaschinen Gabel/Gabeln Schüssel/Schüsseln Pfanne/Pfannen Brille/Brillen Hose/Hosen Jacke/Jacken Bluse/Blusen Mütze/Mützen Socke/Socken Nase/Nasen Zunge/Zungen Schulter/Schultern Haut Grippe Erkältung/Erkältungen Tablette/Tabletten Apotheke/Apotheken Klinik/Kliniken Praline/Pralinen Banane/Bananen Orange/Orangen Kirsche/Kirschen Erdbeere/Erdbeeren Traube/Trauben Tomate/Tomaten Kartoffel/Kartoffeln Zwiebel/Zwiebeln Gurke/Gurken Karotte/Karotten Nudel/Nudeln Suppe/Suppen Soße/Soßen Wurst/Würste Sahne Marmelade/Marmeladen Torte/Torten Biene/Bienen Fliege/Fliegen Spinne/Spinnen Maus/Mäuse Kuh/Kühe Ziege/Ziegen Ente/Enten Schlange/Schlangen Insel/Inseln Küste/Küsten Wüste/Wüsten Höhle/Höhlen Wolke/Wolken Sonne/Sonnen Pflanze/Pflanzen Rose/Rosen Tulpe/Tulpen Gitarre/Gitarren Geige/Geigen Flöte/Flöten Mannschaft/Mannschaften Medaille/Medaillen Fähre/Fähren Ampel/Ampeln Kreuzung/Kreuzungen Autobahn/Autobahnen Haltestelle/Haltestellen Batterie/Batterien Kamera/Kameras Tastatur/Tastaturen Datei/Dateien Webseite/Webseiten Internetseite/Internetseiten Firma/Firmen Fabrik/Fabriken Karriere/Karrieren Pause/Pausen Bewerbung/Bewerbungen Sozialhilfe Zeitverschwendung Denkweise/Denkweisen Arbeitsweise/Arbeitsweisen",
  n: "Diplom/Diplome Examen/Examen Praktikum/Praktika Studium/Studien Thema/Themen Medium/Medien Zentrum/Zentren Museum/Museen Visum/Visa Gymnasium/Gymnasien Stipendium/Stipendien Formular/Formulare Zeugnis/Zeugnisse Zertifikat/Zertifikate Dokument/Dokumente Zitat/Zitate Sprichwort/Sprichwörter Inserat/Inserate Rathaus/Rathäuser Schwimmbad/Schwimmbäder Stadion/Stadien Theater/Theater Kino/Kinos Café/Cafés Restaurant/Restaurants Büro/Büros Labor/Labore Werkzeug/Werkzeuge Gerät/Geräte Passwort/Passwörter Netz/Netze Netzwerk/Netzwerke Konto/Konten Produkt/Produkte Unternehmen/Unternehmen Team/Teams Projekt/Projekte Gespräch/Gespräche Interview/Interviews Argument/Argumente Gegenargument/Gegenargumente Kriterium/Kriterien Geheimnis/Geheimnisse Gefühl/Gefühle Gewissen Gesetz/Gesetze Verbrechen/Verbrechen Gefängnis/Gefängnisse Opfer/Opfer Gericht/Gerichte Urteil/Urteile Getränk/Getränke Rezept/Rezepte Meer/Meere Ufer/Ufer Gebirge/Gebirge Klima Gewitter/Gewitter Feuer/Feuer Metall/Metalle Papier/Papiere Pferd/Pferde Schwein/Schweine Schaf/Schafe Huhn/Hühner Insekt/Insekten Krokodil/Krokodile Haustier/Haustiere Bein/Beine Knie/Knie Ohr/Ohren Gesicht/Gesichter Fieber Medikament/Medikamente Hemd/Hemden Hobby/Hobbys Instrument/Instrumente Lied/Lieder Konzert/Konzerte Spielzeug/Spielzeuge Ziel/Ziele Picknick/Picknicks Feuerwerk/Feuerwerke Berufsleben Familienleben Privatleben Arbeitsleben Alltagsleben Nachtleben Hauptfach/Hauptfächer Nebenfach/Nebenfächer Schulfach/Schulfächer Vorurteil/Vorurteile Missverständnis/Missverständnisse Jahrzehnt/Jahrzehnte Jahrhundert/Jahrhunderte Mitglied/Mitglieder Modell/Modelle Symbol/Symbole System/Systeme Prinzip/Prinzipien Risiko/Risiken Talent/Talente Vorbild/Vorbilder",
};
// "die Deutsche", "der Alte": these forms belong to adjectives.
const own = new Map<string, { gender: "m" | "f" | "n"; plural?: string }>();
for (const gender of ["m", "f", "n"] as const)
  for (const pair of [everyday[gender], extra[gender], frequent[gender]]
    .join(" ")
    .split(" ")) {
    const [one, many] = pair.split("/") as [string, string?];
    if (one === "Deutsche" || one === "Arm" || weakPlural.has(one)) continue;
    own.set(one, { gender, ...(many ? { plural: many } : {}) });
  }
/** Mittwoch is no Woche; Teil, Band and Leiter have two genders. */
const uncertainEnd =
  /(?:teil|mut|band|messer|leiter|kiefer|tor|see|steuer|erbe|kunde|hut|gehalt|verdienst|schild|moment|heide|mark|weise|maß|ruhe|wort|alter|rat|leben|essen|ei|arm|art|rad|heft|test|kopf|bauer|vieh|virus|gefallen|enden?|tore?n?)$/iu;
/** Autoschlüssel: Auto + Schlüssel */
function compound(noun: string): readonly [string, string] | undefined {
  if (noun.length < 8 || uncertainEnd.test(noun)) return;
  for (let cut = 4; cut <= noun.length - 4; cut++) {
    const last = noun[cut]!.toUpperCase() + noun.slice(cut + 1);
    const first = noun.slice(0, cut);
    if (
      (own.has(last) || nounGender(last)) &&
      [first, first.replace(/(?:s|n|en|er)$/u, "")].some(
        (f) => own.has(f) || nounGender(f),
      )
    )
      return [first, last];
  }
  return;
}
const plain = (w: string) =>
  w
    .replace(/[äöü]/gu, (v) => ({ ä: "a", ö: "o", ü: "u" })[v]!)
    .replace(/Ä/gu, "A")
    .replace(/Ö/gu, "O")
    .replace(/Ü/gu, "U");
/** Endings with one gender, for words the lists do not hold. */
const bySuffix = (noun: string): "m" | "f" | "n" | undefined => {
  if (noun.length < 7 || /menschen$/iu.test(noun)) return;
  // Studentin, Fahrerin; Schwerin is a town
  if (
    /(?:er|ist|ent|ant|at|og|eur|or|end|är|eut)in$/u.test(noun) &&
    !/^(?:Schwerin|[KC]atherin|Margarin|\p{Lu}\p{Ll}*(?:olesterin|ly[cz]erin))$/u.test(
      noun,
    )
  )
    return "f";
  if (/\p{L}{4}(?:(?<!sc)heit|keit|schaft|ität|tion)$/u.test(noun)) return "f";
  if (
    /\p{L}{4}(?<!spr|schw|d)ung$/iu.test(noun) &&
    !/^(?:Hartung|Nibelung)$|schwung$|sprung$/iu.test(noun)
  )
    return "f";
  if (!isGermanNoun(noun) && !(noun.length > 9 && compound(noun))) return;
  if (/(?:heit|keit|schaft|ität|tion|sion)$/u.test(noun)) return "f";
  if (/(?<!spr|schw|d)ung$/iu.test(noun)) return "f";
  if (/ismus$/u.test(noun)) return "m";
  // Arbeitsstelle: the last part of a compound decides, if both parts are nouns.
  const parts = compound(noun);
  if (parts) return own.get(parts[1])?.gender ?? nounGender(parts[1]);
  // Häuschen, Brötchen: the shorter noun exists. Griechen has none.
  const small = /^(.{3,})(?:chen|lein)$/u.exec(noun)?.[1];
  if (small) {
    const base = plain(small);
    return [small, base, small + "e", base + "e", base + "en"].some(
      isGermanNoun,
    )
      ? "n"
      : undefined;
  }
  return;
};
const genderOf = (noun: string) =>
  nounGender(noun) ?? own.get(noun)?.gender ?? bySuffix(noun);
/** Buch: Bücher, Mensch: Menschen, Meinung: Meinungen */
export function pluralOf(noun: string): string | undefined {
  const listed =
    germanPlural(noun) ?? own.get(noun)?.plural ?? weakPlural.get(noun);
  if (listed) return listed;
  const gender = genderOf(noun);
  if (!gender || nounGender(noun) || own.has(noun)) return;
  if (/(?:chen|lein)$/u.test(noun)) return noun;
  if (/in$/u.test(noun) && !compound(noun)) return noun + "nen";
  const parts = compound(noun);
  if (parts) {
    const many = pluralOf(parts[1]);
    return many && parts[0] + many.toLowerCase();
  }
  return /(?:heit|keit|schaft|ung|ität|tion|sion)$/u.test(noun)
    ? noun + "en"
    : undefined;
}
/** Entlohnungen: a plural to recognise. Nothing is repaired with it. */
const manyOf = (noun: string) =>
  pluralOf(noun) ??
  (/\p{L}{4}(?:heit|keit|schaft|ung|ität|tion)$/u.test(noun) &&
  genderOf(noun) === "f"
    ? noun + "en"
    : undefined);
/** The plural is in a list, so it may name a repair. */
export const listedPlural = (noun: string) =>
  germanPlural(noun) ?? own.get(noun)?.plural ?? weakPlural.get(noun);
export const genderOfNoun = genderOf;
const dativePlural = (plural: string) =>
  /[ans]$/u.test(plural) ? plural : plural + "n";

/** The singular a plural form belongs to: Bücher and Büchern to Buch. */
const singularByPlural = new Map<string, string>();
// Themen, Firmen, Praktika: no ending leads back to the singular.
for (const [one, { plural }] of own)
  if (plural && plural !== one && /(?:um|a|os?|on)$/u.test(one)) {
    singularByPlural.set(plural, one);
    if (/[lre]$/u.test(plural)) singularByPlural.set(plural + "n", one);
  }
export function singularOf(word: string): string | undefined {
  const known = singularByPlural.get(word);
  if (known !== undefined) return known || undefined;
  let found = "";
  for (const end of [
    "",
    "n",
    "en",
    "ern",
    "er",
    "e",
    "s",
    "nen",
    "se",
    "sen",
  ]) {
    if (end && !word.endsWith(end)) continue;
    const stem = end ? word.slice(0, -end.length) : word;
    if (stem.length < 2) continue;
    for (const one of [stem, plain(stem), stem + "e"]) {
      const many = manyOf(one);
      if (many && (many === word || dativePlural(many) === word)) {
        found = one;
        break;
      }
    }
    if (found) break;
  }
  singularByPlural.set(word, found);
  return found || undefined;
}
const alwaysMany =
  /^(?:Eltern|Großeltern|Schwiegereltern|Leuten?|Ferien|Kosten|Geschwister|Möbel|Lebensmittel)$/u;
const all: ReadonlySet<NounCase> = new Set(["nom", "acc", "dat", "gen"]);
/** Every reading of a noun form. An empty list means the noun is unknown. */
export function nounForms(noun: string): readonly Form[] {
  // "die Armen", "zwölf Weise": an adjective without its noun.
  if (
    /^(?:Arme?[nmrs]?|Weise[nrms]?|Junge[rms]|Gute[nmrs]?|Alte[nmrs]?)$/u.test(
      noun,
    )
  )
    return [];
  // die Steuer and das Steuer, der Virus and das Virus, frohe Weihnachten
  if (
    /^(?:Steuern?|Erben?|Leitern?|Seen?|Band|Bänder|Bände|Kiefern?|Schild|Schilder|Tor|Tore|Toren|Gehalt|Verdienst|Virus|Ostern|Pfingsten|Weihnachten|Maßen?|Heide|Blog|Joghurt|Keks|Event|Service|Pony|Taube|Otter|Mast|Ekel|Montage|Montagen|Herden?|Linken?)$/u.test(
      noun,
    )
  )
    return [];
  const result: Form[] = [];
  const weak = weakPlural.get(noun);
  const gender = genderOf(noun);
  if (weak && noun !== "Jugendliche")
    result.push({
      gender: "m",
      // Nachbar and Typ keep their short form in spoken use.
      cases: /^(?:Nachbar|Typ|Bauer|Bär)$/u.test(noun)
        ? new Set<NounCase>(["nom", "acc", "dat"])
        : new Set<NounCase>(["nom"]),
    });
  else if (gender)
    result.push({
      gender,
      cases: gender === "f" ? all : new Set<NounCase>(["nom", "acc", "dat"]),
    });
  // die Worte des Lehrers, neben den Wörtern
  if (noun === "Worte" || noun === "Eisen")
    result.push({
      gender: "p",
      cases: new Set<NounCase>(["nom", "acc", "gen"]),
    });
  if (noun === "Worten" || noun === "Eisen")
    result.push({ gender: "p", cases: new Set<NounCase>(["dat"]) });
  if (noun === "Herzen")
    result.push({ gender: "n", cases: new Set<NounCase>(["dat"]) });
  for (const end of ["s", "es"]) {
    const g = noun.endsWith(end) && genderOf(noun.slice(0, -end.length));
    if (g && g !== "f")
      result.push({ gender: g, cases: new Set<NounCase>(["gen"]) });
  }
  if (alwaysMany.test(noun))
    result.push({
      gender: "p",
      cases:
        noun === "Leute"
          ? new Set<NounCase>(["nom", "acc", "gen"])
          : noun === "Leuten"
            ? new Set<NounCase>(["dat"])
            : all,
    });
  const one = singularOf(noun);
  if (one) {
    const many = manyOf(one)!;
    const cases = new Set<NounCase>();
    if (many === noun)
      for (const c of ["nom", "acc", "gen"] as const) cases.add(c);
    if (dativePlural(many) === noun) cases.add("dat");
    result.push({ gender: "p", cases });
    // Menschen, Studenten: also one person in another case
    if (weakPlural.get(one) === noun)
      result.push({
        gender: "m",
        cases: new Set<NounCase>(["acc", "dat", "gen"]),
      });
  }
  if (!result.length) return result;
  // im Jahre, auf dem Wege; zum Arbeiten: these readings only protect a form.
  const short = noun.endsWith("e") ? genderOf(noun.slice(0, -1)) : undefined;
  if (short === "m" || short === "n")
    result.push({
      gender: short,
      cases: new Set<NounCase>(["dat"]),
      rare: true,
    });
  // Computerspielen can be the plural or what somebody does.
  const act = one ? (compound(noun)?.[1] ?? noun) : noun;
  if (
    !gender &&
    /e?n$/u.test(act) &&
    germanVerbForms(act.toLowerCase()).some((r) => r[1] === "infinitive")
  )
    result.push({
      gender: "n",
      cases: new Set<NounCase>(["nom", "acc", "dat"]),
      rare: true,
    });
  return result;
}

const strong: Readonly<
  Record<NounCase, Readonly<Record<NounGroupGender, string>>>
> = {
  nom: { m: "er", f: "e", n: "es", p: "e" },
  acc: { m: "en", f: "e", n: "es", p: "e" },
  dat: { m: "em", f: "er", n: "em", p: "en" },
  gen: { m: "es", f: "er", n: "es", p: "er" },
};
const definite: Readonly<Record<string, string>> = {
  er: "der",
  e: "die",
  es: "das",
  en: "den",
  em: "dem",
};
const possessive = /^((?:k|m|d|s)?ein|ihr|unser|eur|euer)(e[rnms]?|es)?$/u;
const strongStem = /^(dies|jed|jen|welch|manch|solch)(e[rnms]?|es)$/u;
/** The determiner of the same kind in another case, gender or number. */
export function determinerIn(
  word: string,
  gender: NounGroupGender,
  kase: NounCase,
): string | undefined {
  const w = word.toLowerCase();
  if (/^(?:der|die|das|den|dem|des)$/u.test(w))
    return kase === "gen" && /^[mn]$/u.test(gender)
      ? "des"
      : definite[strong[kase][gender]];
  const firm = strongStem.exec(w);
  if (firm) return firm[1]! + strong[kase][gender];
  const soft = possessive.exec(w);
  if (soft) {
    const stem = soft[1]!;
    if (stem === "ein" && gender === "p") return;
    const end =
      (gender === "m" && kase === "nom") ||
      (gender === "n" && (kase === "nom" || kase === "acc"))
        ? ""
        : strong[kase][gender];
    return end && /^eu/u.test(stem)
      ? "eur" + end
      : /^eu/u.test(stem)
        ? "euer"
        : stem + end;
  }
  return;
}
export const isDeterminer = (word: string) => {
  const w = word.toLowerCase();
  return (
    /^(?:der|die|das|den|dem|des)$/u.test(w) ||
    strongStem.test(w) ||
    possessive.test(w)
  );
};
export interface GroupReading {
  readonly gender: NounGroupGender;
  readonly kase: NounCase;
}
/** The readings that a determiner and a noun share. */
export function groupReadings(det: string, noun: string): GroupReading[] {
  const result: GroupReading[] = [];
  for (const form of nounForms(noun))
    for (const kase of form.cases)
      if (determinerIn(det, form.gender, kase) === det.toLowerCase())
        result.push({ gender: form.gender, kase });
  return result;
}
/** The noun form for a case: Kinder in the dative is Kindern. */
export function nounIn(
  noun: string,
  gender: NounGroupGender,
  kase: NounCase,
): string {
  if (gender !== "p") {
    const weak = weakPlural.get(noun);
    return weak && kase !== "nom" ? weak : noun;
  }
  const one = singularOf(noun);
  if (!one) return noun === "Leute" && kase === "dat" ? "Leuten" : noun;
  const many = manyOf(one)!;
  return kase === "dat" ? dativePlural(many) : many;
}
/** The adjective ending behind a determiner, or without one. */
export function adjectiveEnding(
  det: string | undefined,
  gender: NounGroupGender,
  kase: NounCase,
): string {
  if (!det)
    return kase === "gen" && /^[mn]$/u.test(gender)
      ? "en"
      : strong[kase][gender];
  if (kase === "dat" || kase === "gen" || gender === "p") return "en";
  if (gender === "m" && kase === "acc") return "en";
  const bare = possessive.exec(det.toLowerCase());
  return bare && !bare[2] ? strong[kase][gender] : "e";
}
/** Only one number fits this form: Kinder is plural, Buch is singular. */
export function onlyNumber(noun: string): "one" | "many" | undefined {
  const kinds = new Set(
    nounForms(noun)
      .filter((f) => !f.rare && !(f.cases.size === 1 && f.cases.has("gen")))
      .map((f) => (f.gender === "p" ? "many" : "one")),
  );
  return kinds.size === 1 ? [...kinds][0] : undefined;
}
