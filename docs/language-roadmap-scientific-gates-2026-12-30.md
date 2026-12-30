# Wissenschaftliche Freigabegates – DeutschFlow und English Automaticity

Stand 30.12.2026. **Interner Plan; keine CEFR-Zertifizierung, kein abgeschlossener Wirksamkeitsnachweis.** Der technische Test prüft synthetische Eingaben, keine echten Lernenden. Keine Freigabe, Datenübertragung oder Rekrutierung erfolgt durch dieses Dokument.

## Neu reproduzierter technischer Fehler

`bun scripts/verify-paused-representative-safety-20261230.ts` prüft 168 Aufgaben über 12 repräsentative Regelbereiche. Ausgangszustand: 48/168 als pausiert markierte Aufgaben (je 4 schriftliche Stufen pro Bereich) wurden weiterhin mit `pass` bewertet. Ursache: Der Pfad `constructionAssessment` in `assessControlledTask` kehrt vor der Prüfung des Pausenflags zurück. Das ist eine Software-Sicherheitslücke, nicht ein Nachweis falscher grammatischer Beurteilungen. Der Test umfasst zusätzlich 168 Scope-/Freigabeprüfungen, 168 Prüfungen veralteter Aufgabenidentität und 84 Prüfungen für schriftlichen Text einer Sprechaufgabe. Diese 420 Zusatzprüfungen waren erfolgreich. Korrektur: Pausenprüfung nach der Identitätsprüfung und vor allen Bewertungszweigen. Nachprüfung erfolgreich: 588/588 Prüfungen, darunter 168/168 Pausen- und 420/420 Zusatzprüfungen. Zusätzlich 407/407 vorhandene und ergänzte Tests aus sechs gezielten Testsuiten (2.208 Assertions) erfolgreich. Kanonischer Quellcode und beide Quellspiegel korrigiert; Browser-Bundle/Produktionsfreigabe separat.

## Offene Gates je Roadmap

| ID | Vor Freigabe notwendiger Nachweis | Statusgrenze |
|---|---|---|
| R36 | Unabhängige Beurteilung curricularer Aufgaben und Originalaufnahmen; echte, einwilligende Pilotgruppe | Softwaretest allein genügt nicht. |
| R56/R64 | Eingefrorene, qualifizierte Modellkonfiguration; alle finalen Fälle nur einmal bewerten; 95%-Intervall für folgenreiche Fehlentscheidungen | Null beobachtete Fehler sind keine Nullrisikogarantie. Kein Modellwechsel anhand finaler Ergebnisse. |
| R59/R61/R65 | Zwei unabhängige qualifizierte Annotierende, notwendige/optionale/schädliche Änderungen, nachvollziehbare Begründung, Adjudikation; Überkorrektur, Abdeckung, Bedeutungsfehler getrennt | Bei strittiger Grammatik oder Semantik muss das Modell sich enthalten. |
| R60/R98 | Semantische Äquivalenz, Zielstruktur und Grammatik separat; zulässige Alternativen, korrekte aber zielvermeidende Antworten und Minimalpaare mit Negation, Modalität, Rollen-, Zeit- und Namensänderung | Referenzabweichung allein ist kein Grammatikfehler. Keine automatische Bewertung offener Antworten ohne qualifizierten Bereich. |
| R71 | Schattenmodell getrennt von sichtbarer Bewertung; blind gegen Referenzjudgments vergleichen. Pro Fall Modellversion, Unsicherheit, Laufzeit, Abstention und Begründung sichern | Zweitmodell allein ist keine unabhängige menschliche Freigabe. |
| R99 | Einwilligende Originalaufnahmen aus unterschiedlichen Geräten, Störpegeln, Akzenten und Sprechgeschwindigkeiten; phonetische Annotation, Interrater-Reliabilität, kalibrierte Forced Alignment, Fehler nach Lauttyp | ASR-Wortfehlerrate ist weder Aussprachequalität noch Sprachkompetenz. |
| R100 | Edit- und Satzbewertung auf unabhängig annotierten, autor-disjunkten Testtexten; Eigennamen, Zahlen, Negation, Rollen und Sinn separat; Regression der Pausen- und Rückmeldelogik | Keine echten Lernendenberichte synthetisch erzeugen. |
| R101 | Mehrsatzkontexte mit Ambiguität, Ko-Referenz und Diskursrelationen, unabhängige Annotation; Audio nur mit separater Einwilligung, lokaler Verarbeitung/Export und nachvollziehbarem Widerruf | Unklarer Bezug ist kein Fehler; Text-Ersatz ist keine Sprachaufnahme. |

## Vorgesehene Prüfmethodik

- Bereits vorhandenen Prüfplan `docs/language-scientific-validation-protocol-2026-12-29.md` und das bestehende Evidenzsystem `scripts/lib/model-benchmark.ts` nutzen. Getrennte Entwicklungs-, Kalibrations- und Finaldaten, Gruppierung nach Autor/Dokument und Vorlagenfamilie. Keine Wiederverwendung des finalen Datensatzes zur Optimierung. Version, Hash und Prüferurteil unveränderlich dokumentieren.
- Für Korrektur: Fehlerpräzision / Recall / F0.5, Zielstruktur, Bedeutungsverletzung und korrekte Nichtänderung mit 95%-Intervallen. Für semantisch zulässige Alternativen: Akzeptanzrate und falsch positive Akzeptanz separat, dazu Enthaltungsanteil. Kriterien vor dem Lauf festlegen. Mindestens 100 Fälle pro kritischer Kategorie/Sprache als Screening; bei 0/100 oberes Wilson-Limit rund 3,7%. Stichprobe für eine schärfere Grenze anhand gewünschter Präzision planen.
- Für Sprechen: unabhängig beurteilte Originalaufnahmen; Erstversuch ohne Hinweise, Korrekturversuch, Transfer und verzögerter neuer Test getrennt. Zeitmessung optional und nie Ersatz für korrekte Zielstruktur. Gerät, Zeitmessungsmodus und Audioqualität vor Vergleich dokumentieren. Eine beurteilbare Aufnahme ist nicht automatisch eine geprüfte Sprechleistung.
- Pilot-Wirksamkeit: randomisierte aktive Vergleichsgruppe, gleiches Zeitbudget, zielstrukturbezogene Parallelformen, Vor-/Nachtest und verzögerter Test, verblindete Rater. Plan vor Datenerhebung registrieren. Keine Rekrutierung oder Speicherung realer Daten ohne Einwilligung.

## Literatur als Designgrundlage

- DeKeyser (1997): Fertigkeitsspezifität und Automatisierung, https://doi.org/10.1017/S0272263197002040
- Kakitani & Kormos (2024): verteilte Sprechpraxis, https://doi.org/10.1017/S0272263124000251
- Kim et al. (2024): spontane L2-Sprache/ASR-Fehler, https://doi.org/10.21437/Interspeech.2024-2392
- Shi & Aryadoust (2024): unabhängige Validierung automatisierten Schreibfeedbacks, https://doi.org/10.1017/S0958344023000265
- CEFR-Anbindung: https://www.coe.int/en/web/common-european-framework-reference-languages/relating-examinations-to-the-cefr

**Nicht erledigt:** unabhängige menschliche Annotation, reale Sprachaufnahmen mit gültiger Einwilligung, physische Gerätematrix und Lernstudie. Technische Fixtures decken Invarianten ab, nicht valide menschliche Leistung oder Produktwirksamkeit.
