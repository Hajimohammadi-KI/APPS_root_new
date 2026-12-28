// Everyday nouns with their gender and plural, as in any beginner's word list.
// They let the article rules read "mit der Hund" or "Meine Vater kocht".
// Nouns with two genders (der and das Teil) or with an extra ending in the
// singular (den Namen, dem Herzen) are left out here. So are Uhr ("von ein
// Uhr dreißig") and Herd, whose plural looks like die Herde.
export const everydayNouns = {
  m: `
Hund/Hunde Film/Filme Tee/Tees Kaffee/Kaffees Kuchen/Kuchen Ball/Bälle Baum/Bäume Apfel/Äpfel Fisch/Fische
Fuß/Füße Kopf/Köpfe Finger/Finger Hals/Hälse Bauch/Bäuche Rücken/Rücken Mund/Münder Zahn/Zähne
Sommer/Sommer Winter/Winter Herbst Frühling Schnee Regen Wind/Winde Himmel Mond/Monde Stern/Sterne
Berg/Berge Fluss/Flüsse Wald/Wälder Strand/Strände Park/Parks Flughafen/Flughäfen Koffer/Koffer Pass/Pässe
Führerschein/Führerscheine Unfall/Unfälle Rock/Röcke Mantel/Mäntel Pullover/Pullover Schuh/Schuhe
Anzug/Anzüge Gürtel/Gürtel Schal/Schals Stuhl/Stühle Schrank/Schränke Teppich/Teppiche Spiegel/Spiegel
Kühlschrank/Kühlschränke Fernseher/Fernseher Drucker/Drucker Stift/Stifte
Kugelschreiber/Kugelschreiber Bleistift/Bleistifte Rucksack/Rucksäcke Wecker/Wecker Löffel/Löffel
Teller/Teller Topf/Töpfe Käse Zucker Saft/Säfte Wein/Weine Salat/Salate Durst Hunger Fußball/Fußbälle
Traum/Träume Wunsch/Wünsche Satz/Sätze Titel/Titel Roman/Romane Vogel/Vögel Onkel/Onkel Opa/Opas
Cousin/Cousins Ehemann/Ehemänner Gast/Gäste Bäcker/Bäcker Koch/Köche Verkäufer/Verkäufer Sänger/Sänger
Spieler/Spieler Schauspieler/Schauspieler Ausländer/Ausländer Krieg/Kriege Raum/Räume Keller/Keller
Aufzug/Aufzüge Eingang/Eingänge Ausgang/Ausgänge Laden/Läden Kindergarten/Kindergärten
Spaziergang/Spaziergänge Versuch/Versuche Vergleich/Vergleiche Beweis/Beweise Zufall/Zufälle
Körper/Körper Kontakt/Kontakte Blick/Blicke Boden/Böden Stein/Steine Ring/Ringe Vater/Väter Bruder/Brüder
Sohn/Söhne Großvater/Großväter Freund/Freunde Garten/Gärten Tisch/Tische Computer/Computer
`,
  f: `
Katze/Katzen Blume/Blumen Brille/Brillen Jacke/Jacken Hose/Hosen Bluse/Blusen Tasse/Tassen Suppe/Suppen
Pizza/Pizzen Banane/Bananen Orange/Orangen Tomate/Tomaten Kartoffel/Kartoffeln Zwiebel/Zwiebeln Milch Butter
Sahne Schokolade/Schokoladen Nacht/Nächte Hand/Hände Nase/Nasen Toilette/Toiletten Dusche/Duschen
Badewanne/Badewannen Garage/Garagen Treppe/Treppen Kirche/Kirchen Brücke/Brücken Bibliothek/Bibliotheken
Bäckerei/Bäckereien Apotheke/Apotheken Insel/Inseln Sonne/Sonnen Luft Farbe/Farben Zahl/Zahlen
Telefonnummer/Telefonnummern Musik Gefahr/Gefahren Angst/Ängste Freude/Freuden Krankheit/Krankheiten
Erkältung/Erkältungen Tablette/Tabletten Medizin Lehrerin/Lehrerinnen Studentin/Studentinnen
Schülerin/Schülerinnen Nachbarin/Nachbarinnen Verkäuferin/Verkäuferinnen Chefin/Chefinnen Tante/Tanten
Oma/Omas Cousine/Cousinen Großmutter/Großmütter Ehefrau/Ehefrauen Hochzeit/Hochzeiten
Mannschaft/Mannschaften Gitarre/Gitarren Regierung/Regierungen Stimme/Stimmen Zeitschrift/Zeitschriften
Kleidung Fähigkeit/Fähigkeiten Bewegung/Bewegungen Änderung/Änderungen Erklärung/Erklärungen
Hoffnung/Hoffnungen Überraschung/Überraschungen Übersetzung/Übersetzungen Note/Noten Ecke/Ecken
Hauptstadt/Hauptstädte Heimat Fremdsprache/Fremdsprachen Muttersprache/Muttersprachen Mauer/Mauern
Decke/Decken Gabel/Gabeln Schere/Scheren Dose/Dosen Kamera/Kameras Waschmaschine/Waschmaschinen
Zigarette/Zigaretten Wurst/Würste Schüssel/Schüsseln Pfanne/Pfannen Kasse/Kassen Quittung/Quittungen
Bestellung/Bestellungen Verspätung/Verspätungen Ampel/Ampeln Kreuzung/Kreuzungen Autobahn/Autobahnen
Lampe/Lampen Tasche/Taschen Mutter/Mütter Schwester/Schwestern Tochter/Töchter
`,
  n: `
Baby/Babys Heft/Hefte Wort/Wörter Spiel/Spiele Hobby/Hobbys Tier/Tiere Pferd/Pferde Schwein/Schweine
Huhn/Hühner Ei/Eier Brot/Brote Brötchen/Brötchen Wasser Bier/Biere Glas/Gläser Fleisch Obst Gemüse
Mittagessen/Mittagessen Abendessen/Abendessen Restaurant/Restaurants Café/Cafés Kino/Kinos
Theater/Theater Museum/Museen Schwimmbad/Schwimmbäder Dorf/Dörfer Meer/Meere Wetter Licht/Lichter
Feuer/Feuer Holz/Hölzer Papier/Papiere Radio/Radios Bett/Betten Sofa/Sofas Regal/Regale Bad/Bäder
Badezimmer/Badezimmer Schlafzimmer/Schlafzimmer Wohnzimmer/Wohnzimmer Kinderzimmer/Kinderzimmer
Dach/Dächer Hemd/Hemden Kleid/Kleider Gesicht/Gesichter Auge/Augen Ohr/Ohren Bein/Beine Haar/Haare
Glück Gymnasium/Gymnasien Zeugnis/Zeugnisse Konzert/Konzerte Lied/Lieder Instrument/Instrumente
Fest/Feste Fieber Medikament/Medikamente Rezept/Rezepte Gefängnis/Gefängnisse Verbrechen/Verbrechen
Schiff/Schiffe Flugzeug/Flugzeuge Boot/Boote Zentrum/Zentren Mädchen/Mädchen Kind/Kinder Haus/Häuser
Auto/Autos Buch/Bücher Fahrrad/Fahrräder Foto/Fotos Handy/Handys Büro/Büros
`,
} as const;
// Weak nouns take -n or -en in every other case, so only their gender as the
// subject of a sentence is of use.
export const weakMasculine =
  /^(?:Name|Mensch|Student|Kollege|Nachbar|Herr|Polizist|Tourist|Patient|Kandidat|Präsident|Journalist|Architekt|Elefant|Bär|Löwe|Affe|Hase|Praktikant|Assistent|Neffe|Bote|Zeuge)$/u;

/** Words for people, with their plural and feminine endings. */
export const germanPerson =
  /^(?:Mutter|Vater|Schwester|Bruder|Tochter|Sohn|Frau|Mann|Kind|Freund|Oma|Opa|Tante|Onkel|Lehrer|Nachbar|Chef|Kolleg|Arzt|Ärzt|Student|Schüler|Cousin|Eltern|Mädchen|Junge|Gast|Kunde|Herr|Großmutter|Großvater|Ehefrau|Ehemann|Verkäufer|Baby|Familie)(?:e|in|innen|en|er)?$/u;
