import type { PersonalItem } from "./personal-items";

// Keep the training answers out of the follow-ups. A cue gives only the
// uninflected ingredients or the intended sense, never a choice of answers.
function gap(
  frame: string,
  answer: string,
  cue?: string,
  ...variants: string[]
): PersonalItem {
  // Only an explicitly verified spelling or expression can count as an alternative.
  return { frame, answers: [answer, ...variants], ...(cue ? { cue } : {}) };
}

// Adjacent pairs belong to pre, post, day 7 and day 30 in that order. Keep
// the sequence stable so a resumed check gives the learner the same prompt.
export const personalDE: Record<string, readonly PersonalItem[]> = {
  // Start with an occupied first position to elicit the finite verb before the subject.
  order: [
    gap("Heute ___ die Vorlesung.", "besuche ich", "ich · besuchen"),
    gap("Nach dem Essen ___ das Geschirr.", "spülen wir", "wir · spülen"),
    gap("Morgen ___ den Entwurf.", "prüfe ich", "ich · prüfen"),
    gap("Am Montag ___ nach Berlin.", "reisen wir", "wir · reisen"),
    gap("Danach ___ die Tabelle.", "ergänze ich", "ich · ergänzen"),
    gap(
      "Vor der Sitzung ___ die Unterlagen.",
      "sortieren wir",
      "wir · sortieren",
    ),
    gap("Am Abend ___ meine Eltern.", "treffe ich", "ich · treffen"),
    gap("In der Pause ___ einen Kaffee.", "trinken wir", "wir · trinken"),
  ],
  // A finite verb in a subordinate clause must move to the end of the given phrase.
  subordinate: [
    gap("Ich bleibe zu Hause, weil ich ___.", "krank bin", "sein · krank"),
    gap("Wenn du ___, ruf mich an.", "Zeit hast", "haben · Zeit"),
    gap("Wir warten, weil der Saal ___.", "besetzt ist", "sein · besetzt"),
    gap("Wenn du ___, schreib mir.", "Fragen hast", "haben · Fragen"),
    gap("Ich gehe früher, weil ich ___.", "müde bin", "sein · müde"),
    gap(
      "Wenn du ___, zeige ich dir den Weg.",
      "Hilfe brauchst",
      "brauchen · Hilfe",
    ),
    gap("Ich lerne hier, weil es ___.", "ruhig ist", "sein · ruhig"),
    gap("Wenn du ___, kochen wir etwas.", "Hunger hast", "haben · Hunger"),
  ],
  // Ask for the full bracket, so a correct participle alone cannot earn credit.
  bracket: [
    gap(
      "Ich ___ und keine Fehler gefunden.",
      "habe den Code geprüft",
      "prüfen · den Code · Perfekt",
    ),
    gap(
      "Wir ___ und sind gleich da.",
      "haben den Bus genommen",
      "nehmen · den Bus · Perfekt",
    ),
    gap(
      "Ich ___ und warte auf eine Antwort.",
      "habe den Antrag gestellt",
      "stellen · den Antrag · Perfekt",
    ),
    gap(
      "Wir ___ und können jetzt einziehen.",
      "haben den Vertrag unterschrieben",
      "unterschreiben · den Vertrag · Perfekt",
    ),
    gap(
      "Ich ___ und zeige sie dir gleich.",
      "habe die Grafik erstellt",
      "erstellen · die Grafik · Perfekt",
    ),
    gap(
      "Wir ___ und essen jetzt.",
      "haben das Brot geschnitten",
      "schneiden · das Brot · Perfekt",
    ),
    gap(
      "Ich ___ und kann ihn jetzt abgeben.",
      "habe den Bericht ergänzt",
      "ergänzen · den Bericht · Perfekt",
    ),
    gap(
      "Wir ___ und kennen die Strecke.",
      "haben den Stadtplan gelesen",
      "lesen · den Stadtplan · Perfekt",
    ),
  ],
  // Test governed noun phrases in both dative and accusative contexts.
  case: [
    gap("Der Vorschlag gefällt ___.", "dem Team", "das Team"),
    gap("Ich besuche ___ am Freitag.", "den Kurs", "der Kurs"),
    gap("Die Mappe gehört ___.", "der Ärztin", "die Ärztin"),
    gap("Wir brauchen ___ für die Präsentation.", "den Beamer", "der Beamer"),
    gap("Die Daten fehlen ___.", "dem Institut", "das Institut"),
    gap("Sie öffnet ___ auf dem Laptop.", "den Ordner", "der Ordner"),
    gap("Ich antworte ___ am Abend.", "der Vermieterin", "die Vermieterin"),
    gap("Wir nehmen ___ um acht.", "den Zug", "der Zug"),
  ],
  // Alternate indefinite articles and possessives, always with an explicit noun.
  article: [
    gap("Ich reserviere ___ Platz.", "einen", "unbestimmter Artikel"),
    gap("Ich helfe ___ Schwester beim Umzug.", "meiner", "mein"),
    gap("Sie sucht ___ Wohnung.", "eine", "unbestimmter Artikel"),
    gap("Er gratuliert ___ Bruder.", "seinem", "sein"),
    gap("Wir bestellen ___ Getränk.", "ein", "unbestimmter Artikel"),
    gap("Wir vertrauen ___ Ärztin.", "unserer", "unser"),
    gap("Er benötigt ___ Ausweis.", "einen", "unbestimmter Artikel"),
    gap("Du erklärst ___ Vater die App.", "deinem", "dein"),
  ],
  // Contrast an indefinite determiner with weak endings after a definite article.
  adjective: [
    gap("Ich lese einen ___ Aufsatz.", "kurzen", "kurz"),
    gap("Wir lernen in der ___ Bibliothek.", "neuen", "neu"),
    gap("Der Verlag sucht eine ___ Lösung.", "praktische", "praktisch"),
    gap("Wir fahren mit dem ___ Bus.", "letzten", "letzt"),
    gap("Wir kaufen ein ___ Sofa.", "bequemes", "bequem"),
    gap("Die Datei liegt im ___ Ordner.", "blauen", "blau"),
    gap("Sie plant einen ___ Urlaub.", "kurzen", "kurz"),
    gap("Ich wohne in der ___ Wohnung.", "kleinen", "klein"),
  ],
  // The singular determiner distinguishes a weak noun ending from a plural interpretation.
  declension: [
    gap("Ich begrüße den ___.", "Kollegen", "Kollege"),
    gap("Wir sprechen mit dem ___.", "Dozenten", "Dozent"),
    gap("Die Ärztin untersucht den ___.", "Patienten", "Patient"),
    gap("Sie antwortet dem ___.", "Journalisten", "Journalist"),
    gap("Wir befragen den ___.", "Zeugen", "Zeuge"),
    gap("Ich gratuliere dem ___.", "Präsidenten", "Präsident"),
    gap("Das Kind beobachtet den ___.", "Löwen", "Löwe"),
    gap("Ich bringe dem ___ das Paket.", "Kunden", "Kunde"),
  ],
  // The complement after the gap fixes the intended relation and case.
  preposition: [
    gap("Ich nehme ___ der Fortbildung teil.", "an"),
    gap("Wir warten ___ den nächsten Zug.", "auf"),
    gap("Er interessiert sich ___ moderne Kunst.", "für"),
    gap("Der Erfolg hängt ___ der Vorbereitung ab.", "von"),
    gap("Wir bitten ___ eine kurze Rückmeldung.", "um"),
    gap("Sie besteht ___ einer schriftlichen Zusage.", "auf"),
    gap("Du kannst dich ___ mein Wort verlassen.", "auf"),
    gap("Ich erinnere mich ___ den ersten Kurstag.", "an"),
  ],
  // Include the object so the separated prefix must close the clause.
  separable: [
    gap(
      "Mia ___, bevor sie geht.",
      "schließt die Tür ab",
      "abschließen · die Tür",
    ),
    gap(
      "Paul ___, bevor der Kurs beginnt.",
      "klappt den Laptop auf",
      "aufklappen · den Laptop",
    ),
    gap(
      "Anna ___, bevor das Essen kalt wird.",
      "ruft die Kinder herein",
      "hereinrufen · die Kinder",
    ),
    gap(
      "Lukas ___, bevor er sich anmeldet.",
      "füllt das Formular aus",
      "ausfüllen · das Formular",
    ),
    gap(
      "Sara ___, bevor es losgeht.",
      "schaltet den Beamer ein",
      "einschalten · den Beamer",
    ),
    gap(
      "Erik ___, bevor der Bus kommt.",
      "zieht die Jacke an",
      "anziehen · die Jacke",
    ),
    gap(
      "Nora ___, bevor die Gäste kommen.",
      "räumt die Küche auf",
      "aufräumen · die Küche",
    ),
    gap(
      "Leon ___, bevor die Sitzung beginnt.",
      "bereitet die Folien vor",
      "vorbereiten · die Folien",
    ),
  ],
  // Require both the finite modal and the final infinitive in every response.
  modal: [
    gap(
      "Die Forscherin ___, bevor sie beginnt.",
      "muss die Geräte prüfen",
      "prüfen · die Geräte · müssen",
    ),
    gap(
      "Das Kind ___, wenn es möchte.",
      "darf den Hund streicheln",
      "streicheln · den Hund · dürfen",
    ),
    gap(
      "Der Kurier ___, bevor er losfährt.",
      "muss die Pakete zählen",
      "zählen · die Pakete · müssen",
    ),
    gap(
      "Die Ärztin ___, wenn es nötig ist.",
      "kann die Dosis ändern",
      "ändern · die Dosis · können",
    ),
    gap(
      "Die Firma ___, bevor der Bau beginnt.",
      "muss die Kosten berechnen",
      "berechnen · die Kosten · müssen",
    ),
    gap(
      "Mein Bruder ___, wenn er Zeit hat.",
      "kann das Fahrrad reparieren",
      "reparieren · das Fahrrad · können",
    ),
    gap(
      "Die Studentin ___, bevor der Kurs endet.",
      "muss den Text übersetzen",
      "übersetzen · den Text · müssen",
    ),
    gap(
      "Der Gast ___, wenn er möchte.",
      "darf die Küche benutzen",
      "benutzen · die Küche · dürfen",
    ),
  ],
  // Restrictive adverbials and fronted conditions fill one position, even when long.
  connector: [
    gap("Erst danach ___ die Begründung.", "lese ich", "ich · lesen"),
    gap("Nur wenn es schneit, ___ den Bus.", "nehmen wir", "wir · nehmen"),
    gap("Erst jetzt ___ den Unterschied.", "sehe ich", "ich · sehen"),
    gap("Nur wenn es eilt, ___ eine SMS.", "schicken wir", "wir · schicken"),
    gap("Nur so ___ mein Ziel.", "erreiche ich", "ich · erreichen"),
    gap(
      "Erst wenn alle da sind, ___ die Sitzung.",
      "beginnen wir",
      "wir · beginnen",
    ),
    gap("Erst dann ___ die Konsequenzen.", "verstehe ich", "ich · verstehen"),
    gap(
      "Nur wenn der Preis sinkt, ___ das Auto.",
      "kaufen wir",
      "wir · kaufen",
    ),
  ],
  // Make both the antecedent and the role of the relative pronoun visible.
  relative: [
    gap(
      "Der Bus, ___ wir nehmen, hält am Markt.",
      "den",
      "Relativpronomen",
      "welchen",
    ),
    gap(
      "Die Frau, ___ ich danke, ist meine Ärztin.",
      "der",
      "Relativpronomen",
      "welcher",
    ),
    gap(
      "Der Text, ___ ich lese, ist neu.",
      "den",
      "Relativpronomen",
      "welchen",
    ),
    gap(
      "Das Kind, ___ du hilfst, wohnt nebenan.",
      "dem",
      "Relativpronomen",
      "welchem",
    ),
    gap(
      "Die Bücher, ___ ich bestelle, sind teuer.",
      "die",
      "Relativpronomen",
      "welche",
    ),
    gap(
      "Die Leute, ___ wir vertrauen, sind hier.",
      "denen",
      "Relativpronomen",
      "welchen",
    ),
    gap(
      "Das Gerät, ___ wir testen, ist leise.",
      "das",
      "Relativpronomen",
      "welches",
    ),
    gap(
      "Der Mann, ___ ich antworte, ist mein Chef.",
      "dem",
      "Relativpronomen",
      "welchem",
    ),
  ],
  // Require the embedded finite verb rather than direct-question inversion.
  indirect: [
    gap("Ich frage mich, wann ___.", "der Kurs endet", "enden · der Kurs"),
    gap("Weißt du, ob ___?", "der Laden offen ist", "sein · offen · der Laden"),
    gap(
      "Kannst du mir sagen, wo ___?",
      "die Messe stattfindet",
      "stattfinden · die Messe",
    ),
    gap(
      "Ich weiß nicht, ob ___.",
      "der Termin frei ist",
      "sein · frei · der Termin",
    ),
    gap("Sag mir bitte, wann ___.", "die Bahn kommt", "kommen · die Bahn"),
    gap(
      "Mich interessiert, ob ___.",
      "das Gerät verfügbar ist",
      "sein · verfügbar · das Gerät",
    ),
    gap(
      "Weißt du, wo ___?",
      "die Wanderung beginnt",
      "beginnen · die Wanderung",
    ),
    gap(
      "Sie fragt, ob ___.",
      "die Datei vollständig ist",
      "sein · vollständig · die Datei",
    ),
  ],
  // A semantic cue narrows each common collocation without presenting the verb.
  wording: [
    gap(
      "Die Gruppe ___ eine Entscheidung.",
      "trifft",
      "sich entscheiden · Präsens",
      "fällt",
    ),
    gap("Ich ___ eine Frage zur Aufgabe.", "stelle", "fragen · Präsens"),
    gap(
      "Sie ___ einen Antrag auf Förderung.",
      "stellt",
      "eine Person · beantragen · Präsens",
    ),
    gap(
      "Das Team ___ Verantwortung für den Fehler.",
      "übernimmt",
      "sich verantwortlich erklären · Präsens",
    ),
    gap("Er ___ einen Vortrag über Statistik.", "hält", "vortragen · Präsens"),
    gap(
      "Die Firma ___ Maßnahmen gegen Lärm.",
      "ergreift",
      "aktiv werden · Präsens",
      "trifft",
    ),
    gap(
      "Wir ___ Rücksicht auf die Nachbarn.",
      "nehmen",
      "rücksichtsvoll sein · Präsens",
    ),
    gap(
      "Die Polizei ___ den Vorfall zur Anzeige.",
      "bringt",
      "anzeigen · Präsens",
    ),
  ],
  // A1 learners retrieve the complete modal phrase using familiar vocabulary.
  ability: [
    gap(
      "Ich ___, aber nicht weit.",
      "kann schnell laufen",
      "laufen · schnell · können",
    ),
    gap(
      "Du ___, wenn du willst.",
      "kannst hier sitzen",
      "sitzen · hier · können",
    ),
    gap(
      "Ich ___, aber nicht lange.",
      "kann gut schwimmen",
      "schwimmen · gut · können",
    ),
    gap(
      "Du ___, wenn du magst.",
      "kannst heute kommen",
      "kommen · heute · können",
    ),
    gap(
      "Ich ___, aber nicht perfekt.",
      "kann Deutsch sprechen",
      "sprechen · Deutsch · können",
    ),
    gap(
      "Du ___, wenn du müde bist.",
      "kannst dort schlafen",
      "schlafen · dort · können",
    ),
    gap(
      "Ich ___, aber nicht sehr gut.",
      "kann Gitarre spielen",
      "spielen · Gitarre · können",
    ),
    gap(
      "Du ___, wenn du Zeit hast.",
      "kannst morgen anrufen",
      "anrufen · morgen · können",
    ),
  ],
  // Parallel strong endings keep the C1 genitive target stable across settings.
  nominal: [
    gap(
      "Trotz ___ Rückfragen blieb die Frist unklar.",
      "mehrerer schriftlicher",
      "mehrere · schriftlich · Genitiv",
    ),
    gap(
      "Trotz ___ Umwege kam der Bus pünktlich an.",
      "mehrerer langer",
      "mehrere · lang · Genitiv",
    ),
    gap(
      "Trotz ___ Einwände blieb es bei der Entscheidung.",
      "mehrerer berechtigter",
      "mehrere · berechtigt · Genitiv",
    ),
    gap(
      "Trotz ___ Reparaturen tropft der Hahn noch.",
      "mehrerer aufwendiger",
      "mehrere · aufwendig · Genitiv",
      "mehrerer aufwändiger",
    ),
    gap(
      "Trotz ___ Hinweise blieb der Fehler unentdeckt.",
      "mehrerer konkreter",
      "mehrere · konkret · Genitiv",
    ),
    gap(
      "Trotz ___ Gespräche blieb der Konflikt ungelöst.",
      "mehrerer intensiver",
      "mehrere · intensiv · Genitiv",
    ),
    gap(
      "Trotz ___ Nachfragen erhielten wir keine Auskunft.",
      "mehrerer telefonischer",
      "mehrere · telefonisch · Genitiv",
    ),
    gap(
      "Trotz ___ Änderungen erschien das Buch rechtzeitig.",
      "mehrerer kurzfristiger",
      "mehrere · kurzfristig · Genitiv",
    ),
  ],
  // Keep the entire fronted phrase and supply the subject only as a cue.
  fronting: [
    gap(
      "Erst nach der Auswertung aller Interviews ___ ein Muster.",
      "erkannte das Team",
      "das Team · erkennen · Präteritum",
    ),
    gap(
      "Erst nach dem Ende der Bauarbeiten ___ das Hallenbad.",
      "öffnete die Stadt",
      "die Stadt · öffnen · Präteritum",
    ),
    gap(
      "Erst nach einer Prüfung der Belege ___ den Fehler.",
      "bemerkte die Firma",
      "die Firma · bemerken · Präteritum",
    ),
    gap(
      "Erst nach dem Vergleich beider Angebote ___ den Auftrag.",
      "vergab der Verein",
      "der Verein · vergeben · Präteritum",
    ),
    gap(
      "Erst nach der Durchsicht sämtlicher Notizen ___ den Widerspruch.",
      "entdeckte die Autorin",
      "die Autorin · entdecken · Präteritum",
    ),
    gap(
      "Erst nach einer Änderung des Entwurfs ___ den Plan.",
      "genehmigte der Rat",
      "der Rat · genehmigen · Präteritum",
    ),
    gap(
      "Erst nach der Analyse weiterer Daten ___ die Hypothese.",
      "verwarf die Gruppe",
      "die Gruppe · verwerfen · Präteritum",
    ),
    gap(
      "Erst nach dem Abschluss der Verhandlungen ___ den Vertrag.",
      "unterzeichnete die Leitung",
      "die Leitung · unterzeichnen · Präteritum",
    ),
  ],
  // Elicit a verb and its preposition together. Mix reactions and roles for transfer.
  idiom: [
    gap(
      "Die These ___ heftigen Widerspruch.",
      "stieß auf",
      "stoßen · Präteritum und Präposition",
    ),
    gap(
      "Die Kritikpunkte ___ Sprache.",
      "kamen zur",
      "kommen · Präteritum und Präposition mit Artikel",
    ),
    gap(
      "Die Vorschläge ___ breite Zustimmung.",
      "stießen auf",
      "stoßen · Präteritum und Präposition",
    ),
    gap(
      "Die Finanzierung der Reise ___ Sprache.",
      "kam zur",
      "kommen · Präteritum und Präposition mit Artikel",
    ),
    gap(
      "Der Vorschlag ___ massiven Widerstand.",
      "stieß auf",
      "stoßen · Präteritum und Präposition",
    ),
    gap(
      "Die offenen Sicherheitsfragen ___ Sprache.",
      "kamen zur",
      "kommen · Präteritum und Präposition mit Artikel",
    ),
    gap(
      "Die Ergebnisse ___ reges Interesse.",
      "stießen auf",
      "stoßen · Präteritum und Präposition",
    ),
    gap(
      "Der Personalmangel ___ Sprache.",
      "kam zur",
      "kommen · Präteritum und Präposition mit Artikel",
    ),
  ],
  // A relative clause interrupts the ob-clause before its final infinitive and modal.
  embedding: [
    gap(
      "Unklar ist, ob der Gast, den ich eingeladen habe, heute ___.",
      "bleiben kann",
      "können · bleiben",
    ),
    gap(
      "Wir prüfen, ob der Kunde, der uns geschrieben hat, erneut ___.",
      "zahlen muss",
      "müssen · zahlen",
    ),
    gap(
      "Ich frage mich, ob die Kollegin, der ich vertraue, morgen ___.",
      "einspringen kann",
      "können · einspringen",
    ),
    gap(
      "Wir klären, ob der Fahrer, den wir gebucht haben, hier ___.",
      "parken darf",
      "dürfen · parken",
    ),
    gap(
      "Es ist offen, ob das Kind, das ich betreue, heute ___.",
      "mitkommen kann",
      "können · mitkommen",
    ),
    gap(
      "Sie fragt, ob der Student, dem sie hilft, die Klausur ___.",
      "wiederholen muss",
      "müssen · wiederholen",
    ),
    gap(
      "Unklar bleibt, ob die Firma, die den Auftrag erhielt, rechtzeitig ___.",
      "liefern kann",
      "können · liefern",
    ),
    gap(
      "Ich weiß nicht, ob die Zeugin, die wir befragt haben, morgen ___.",
      "aussagen soll",
      "sollen · aussagen",
    ),
  ],
};
