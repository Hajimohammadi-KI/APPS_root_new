// The source once shuffled the instructor's note, sometimes including
// both the incorrect and corrected form. Delimit real, recombinable groups.
export const germanWordBanks: Readonly<Record<string, string>> = {
  // A2: keep separable particles, noun endings and fixed prepositions audible.
  "095": "Im Winter|trage|ich|einen dicken Schal.",
  "096": "Das ist|die Kollegin,|die|neben mir|sitzt.",
  "097": "Weißt du,|ob|der Zug|heute|fährt?",
  "098": "Deshalb|nehme|ich|heute|den Bus.",
  "100": "Sie|zeigt|ihrem Vater|das Foto.",
  "101": "Am Bahnhof|warte|ich|auf den Zug.",
  "102": "Nächstes Jahr|werde|ich|in Wien|arbeiten.",
  "103": "Worauf|freut|ihr euch|am meisten?",
  "104": "Heute|versuche|ich,|früh|aufzustehen.",
  // B1: use an intact main clause, even for an infinitive or subclause.
  "105": "Trotz|des starken Regens|bleiben|wir|hier.",
  "106": "An meine Prüfung|denke|ich|jeden Tag.",
  "107": "Unser Gast|wird|wohl|schon unterwegs|sein.",
  "109": "Nachdem|der Film|geendet hatte,|gingen|wir|nach Hause.",
  "110": "Er|ging,|ohne|die Tür|zu schließen.",
  "111": "Meine Schwester|lässt|ihr Handy|reparieren.",
  "112": "Am Samstag|brauchst|du|nicht|zu arbeiten.",
  "113":
    "Einerseits|ist die Wohnung günstig,|andererseits|liegt sie weit draußen.",
  "114": "Während|des Unterrichts|bleibt|das Fenster|offen.",
  // B2: choose short meaningful groups rather than splitting a complex noun at random.
  "115": "Die Lehrerin|sagt,|sie|habe|heute Zeit.",
  "116": "Komm|doch|morgen|bei uns|vorbei.",
  "117": "Sobald|der Kurs|endet,|rufen|wir dich|an.",
  "118": "Dennoch|bleibt|das Ergebnis|für uns|wichtig.",
  "119": "Der Bus|verspätete sich,|sodass|wir den Zug|verpassten.",
  "121": "Alle Lernenden|erhalten|am Ende|eine Rückmeldung.",
  "122": "Angesichts|der hohen Nachfrage|erweitern|wir|das Angebot.",
  "123": "Im Juni|trifft|der Vorstand|eine Entscheidung.",
  "124": "Besonders wichtig|ist|bei diesem Versuch|die richtige Temperatur.",
  // C1 and C2: retain the question of reference, register or scope.
  "127": "Die Studie|beruht|auf Daten|aus drei Ländern.",
  "128": "Im Frühjahr erhoben,|wurden|die Daten|erst im Herbst|ausgewertet.",
  "129": "Die Autorin|berichtete,|das Team|habe|die Ursache|gefunden.",
  "130": "Sollte|die Finanzierung|ausfallen,|müssten|wir|neu planen.",
  "135": "Damals|lag|die Haltestelle|noch|am Stadtrand.",
  "136": "Die Frist|wurde verlängert,|was|alle Beteiligten|erleichterte.",
  "144": "Nach der Prüfung|präzisierte|das Team|die strittige Aussage.",
};

// Every open editing task supplies an actual draft and one possible model.
// State the desired interpretation explicitly where another usage could be valid.
export const germanEditing: Readonly<
  Record<string, readonly [string, string]>
> = {
  // A2: a concrete change in an everyday situation.
  "095": [
    "Korrigiere die Endung im Akkusativ: Ich suche einen blau Pullover.",
    "Ich suche einen blauen Pullover.",
  ],
  "096": [
    "Bilde einen Relativsatz mit dem Verb am Ende: Das ist die Frau, die arbeitet hier.",
    "Das ist die Frau, die hier arbeitet.",
  ],
  "097": [
    "Formuliere die indirekte Frage: Ich weiß nicht, ob kommt sie heute.",
    "Ich weiß nicht, ob sie heute kommt.",
  ],
  "098": [
    "Stelle das Verb nach deshalb an die richtige Stelle: Es regnet, deshalb ich bleibe hier.",
    "Es regnet, deshalb bleibe ich hier.",
  ],
  "099": [
    "Verbinde die beiden Alternativen mit sondern: Wir fahren nicht mit dem Bus, aber mit dem Zug.",
    "Wir fahren nicht mit dem Bus, sondern mit dem Zug.",
  ],
  "100": [
    "Verbessere den Kasus der Person, die das Buch bekommt: Ich gebe mein Vater das Buch.",
    "Ich gebe meinem Vater das Buch.",
  ],
  "101": [
    "Korrigiere die Präposition nach warten: Wir warten für den Zug.",
    "Wir warten auf den Zug.",
  ],
  "102": [
    "Korrigiere die Verbform am Ende: Morgen werde ich zu Hause bleibe.",
    "Morgen werde ich zu Hause bleiben.",
  ],
  "103": [
    "Frage gezielt nach einer Person: Worauf wartest du? Ich warte auf meinen Bruder.",
    "Auf wen wartest du? Ich warte auf meinen Bruder.",
  ],
  "104": [
    "Korrigiere den Infinitiv des trennbaren Verbs: Sie versucht, pünktlich zu ankommen.",
    "Sie versucht, pünktlich anzukommen.",
  ],
  // B1: specify the contrast or person whose form the learner should change.
  "105": [
    "Verbessere die Adjektivendung: Trotz des starkes Regens spielen wir draußen.",
    "Trotz des starken Regens spielen wir draußen.",
  ],
  "106": [
    "Beziehe dich im zweiten Satz auf die genannte Person: Ich vermisse meine Schwester. Ich denke oft daran.",
    "Ich vermisse meine Schwester. Ich denke oft an sie.",
  ],
  "107": [
    "Vervollständige die Vermutung über den Ort: Er wird wohl noch im Zug.",
    "Er wird wohl noch im Zug sein.",
  ],
  "108": [
    "Beschreibe im zweiten Satz den Zustand nach dem Öffnen: Das Tor wird geöffnet. Danach wird es geöffnet.",
    "Das Tor wird geöffnet. Danach ist es geöffnet.",
  ],
  "109": [
    "Stelle das Verb im Nebensatz ans Ende: Nachdem war ich angekommen, rief ich an.",
    "Nachdem ich angekommen war, rief ich an.",
  ],
  "110": [
    "Die Person geht selbst, ohne etwas zu sagen. Ordne den Infinitiv: Sie ging, ohne zu etwas sagen.",
    "Sie ging, ohne etwas zu sagen.",
  ],
  "111": [
    "Korrigiere den Infinitiv nach lassen: Er lässt die Tür zu reparieren.",
    "Er lässt die Tür reparieren.",
  ],
  "112": [
    "Verwende brauchen mit zu in einer formellen Nachricht: Sie brauchen nicht warten.",
    "Sie brauchen nicht zu warten.",
  ],
  "113": [
    "Stelle das Verb im zweiten Teil richtig: Einerseits ist der Weg kurz, andererseits er ist steil.",
    "Einerseits ist der Weg kurz, andererseits ist er steil.",
  ],
  "114": [
    "Verwende in einem formellen Bericht den Genitiv: Wegen dem Sturm blieb die Schule geschlossen.",
    "Wegen des Sturms blieb die Schule geschlossen.",
  ],
  // B2: give the intended speech act or relationship between parts of the sentence.
  "115": [
    "Gib die Aussage mit Konjunktiv I wieder: Mara sagt, sie hat keine Zeit.",
    "Mara sagt, sie habe keine Zeit.",
  ],
  "116": [
    "Mache die Einladung mit einer Modalpartikel freundlicher: Komm am Samstag vorbei.",
    "Komm doch am Samstag vorbei.",
  ],
  "117": [
    "Das Licht geht unmittelbar nach dem Öffnen an. Wähle einen passenden Konnektor: Bevor ich die Tür öffne, geht das Licht an.",
    "Sobald ich die Tür öffne, geht das Licht an.",
  ],
  "118": [
    "Korrigiere die Stellung nach dennoch: Die Zeit war knapp. Dennoch wir fanden eine Lösung.",
    "Die Zeit war knapp. Dennoch fanden wir eine Lösung.",
  ],
  "119": [
    "Die Verspätung ist die Folge. Formuliere den zweiten Teil entsprechend: Die Straße war gesperrt, weil wir zu spät kamen.",
    "Die Straße war gesperrt, sodass wir zu spät kamen.",
  ],
  "120": [
    "Verwende ein Partizipialattribut statt des Relativsatzes: Die Fragen, die im Kurs besprochen wurden, sind wichtig.",
    "Die im Kurs besprochenen Fragen sind wichtig.",
  ],
  "121": [
    "Korrigiere die Großschreibung des nominalisierten Adjektivs: Alle beteiligten erhalten eine Einladung.",
    "Alle Beteiligten erhalten eine Einladung.",
  ],
  "122": [
    "Setze nach angesichts den Genitiv ein: Angesichts den Kosten prüfen wir Alternativen.",
    "Angesichts der Kosten prüfen wir Alternativen.",
  ],
  "123": [
    "Verbessere die Verbindung mit Entscheidung: Der Vorstand macht eine Entscheidung.",
    "Der Vorstand trifft eine Entscheidung.",
  ],
  "124": [
    "Hebe die Frist hervor und korrigiere die Verbposition: Besonders wichtig heute ist die Frist.",
    "Besonders wichtig ist heute die Frist.",
  ],
  // C1: control attribution, emphasis and uncertainty instead of implying a unique paraphrase.
  "125": [
    "Verwende für den Forschungsbericht einen formellen Gegensatzmarker: Die Daten sind neu, aber halt unvollständig.",
    "Die Daten sind neu, allerdings unvollständig.",
  ],
  "126": [
    "Berichte durchgehend aus der Vergangenheit: Gestern sichtete das Team die Akten und verfasst anschließend den Bericht.",
    "Gestern sichtete das Team die Akten und verfasste anschließend den Bericht.",
  ],
  "127": [
    "Korrigiere die Rektion von beruhen: Die Schätzung beruht von aktuellen Zahlen.",
    "Die Schätzung beruht auf aktuellen Zahlen.",
  ],
  "128": [
    "Die Gutachterin hat den Antrag gelesen. Stelle den Bezug klar: Nachdem der Antrag gelesen worden war, bat der Antrag um Ergänzungen.",
    "Nachdem sie den Antrag gelesen hatte, bat die Gutachterin um Ergänzungen.",
  ],
  "129": [
    "Ordne die Aussage ausdrücklich der Projektleitung zu und verwende indirekte Rede: Die Frist sei verlängert worden.",
    "Die Projektleitung erklärte, die Frist sei verlängert worden.",
  ],
  "130": [
    "Stelle Voraussetzung und Folge als hypothetisch dar: Wenn wir mehr Zeit hätten, prüfen wir beide Entwürfe.",
    "Wenn wir mehr Zeit hätten, würden wir beide Entwürfe prüfen.",
  ],
  "131": [
    "Es gibt nur eine Korrelation. Schwäche die kausale Aussage ab: Die Umstellung verursacht den Rückgang.",
    "Die Umstellung könnte mit dem Rückgang zusammenhängen.",
  ],
  "132": [
    "Greife die neue Information im zweiten Satz als Thema auf: Die Studie misst die Lesedauer. Wir vergleichen die Lesedauer mit früheren Werten.",
    "Die Studie misst die Lesedauer. Diese Dauer vergleichen wir mit früheren Werten.",
  ],
  "133": [
    "Markiere die Erläuterung durch Interpunktion: Eine Frage blieb offen die Finanzierung.",
    "Eine Frage blieb offen: die Finanzierung.",
  ],
  "134": [
    "Korrigiere die Verbposition nach dem vorangestellten Quellenhinweis: Wie die Autorin erläutert, die Zahl ist vorläufig.",
    "Wie die Autorin erläutert, ist die Zahl vorläufig.",
  ],
  // C2: make the intended reading explicit so a defensible alternative stays ungraded.
  "135": [
    "Der Bericht stammt aus dem Jahr 2015. Verankere die Zeitangabe für heutige Leser: Letztes Jahr sank der Umsatz.",
    "Im Jahr 2014 sank der Umsatz.",
  ],
  "136": [
    "Die Leiterin hat den Antrag bewilligt. Löse den mehrdeutigen Bezug auf: Die Leiterin sprach mit der Mitarbeiterin, nachdem sie den Antrag bewilligt hatte.",
    "Nachdem die Leiterin den Antrag bewilligt hatte, sprach sie mit der Mitarbeiterin.",
  ],
  "137": [
    "Einige Ergebnisse sind belastbar, andere nicht. Formuliere die Negation eindeutig: Alle Ergebnisse sind nicht belastbar.",
    "Nicht alle Ergebnisse sind belastbar.",
  ],
  "138": [
    "Es ist kein früheres Scheitern belegt. Entferne die entsprechende Vorannahme: Der Versuch scheiterte erneut.",
    "Der Versuch scheiterte.",
  ],
  "139": [
    "Entlaste die Nominalgruppe durch einen Relativsatz: Die nach wiederholter Prüfung bestätigte Abweichung bleibt ungeklärt.",
    "Die Abweichung, die nach wiederholter Prüfung bestätigt wurde, bleibt ungeklärt.",
  ],
  "140": [
    "Übertrage die mündliche Kurzform in einen formellen Bericht: Wir haben das schon mal geprüft.",
    "Wir haben dies bereits einmal geprüft.",
  ],
  "141": [
    "Kennzeichne die Aussage als unbestätigte Mitteilung der Leitung: Der Engpass ist behoben.",
    "Nach Angaben der Leitung soll der Engpass behoben sein.",
  ],
  "142": [
    "Formuliere die Ankündigung als direkte Anrede für einen Vortrag: Es folgt die Darstellung der Ergebnisse.",
    "Ich zeige Ihnen nun, was wir herausgefunden haben.",
  ],
  "143": [
    "Unterbrich die Folge gleich langer Hauptsätze durch eine konzessive Verbindung: Die Frist war kurz. Die Prüfung war gründlich.",
    "Obwohl die Frist kurz war, fiel die Prüfung gründlich aus.",
  ],
  "144": [
    "Korrigiere nur die Kongruenz im Hauptsatz: Die Daten, die wir geprüft haben, bestätigt den Verdacht.",
    "Die Daten, die wir geprüft haben, bestätigen den Verdacht.",
  ],
};
