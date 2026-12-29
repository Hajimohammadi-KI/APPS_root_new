# QA 2026.12.29.10 – Kontextschutz und selektive Grammatikkorrektur

## Befund und Integration
Die aktuelle .9 und der separate Grammatik-Commit 3c53bfd9 wurden anhand von 40 Vergleichsfaellen geprueft: 16/40 bzw. 40/40 gegen die Sollwerte dieses Zweigs. Die beiden gemeldeten gefaehrlichen Aenderungen (liest → lesen im koordinierten Nebensatz; hat mein Mann → habe meinen Mann) traten in .9 auf. Eine vollstaendige Zusammenfuehrung war konfliktbehaftet und wuerde bei der getesteten Satzstruktur „Die Ergebnisse der Studie zeigt, dass die Massnahme nicht gewirkt haben.“ die bestehende zweite Korrektur verlieren. Daher nur gezielte Regeln und Schutzpruefungen uebernommen; beide Zweige unveraendert hinsichtlich ihrer Historie, kein Merge des fremden Arbeitszweigs.

## Aenderungen und bewusste Abweichungen
- Schutz bei mehrdeutigem Subjekt, koordiniertem Nebensatz, Zahlen, Bezeichnungen und Wortwahl; schwache Maskulina (Nachbar/Kollege) und weitere Subjektformen erfasst. Finale Konjunktion, rechte Verbklammer, Konjunktiv, Praedikatnomen, Zielort, Alterskompositum und kontextgebundene Orthografie. Freies Schreiben bleibt unbenotet.
- 36/40 gegen die unveraenderten Sollwerte des Vergleichszweigs. Vier abweichende Sollwerte sind begruendet: „Themes“ kann ein Fach-/Fremdwort sein; „scaping the paint“ und „Envide your friends to the party“ haben konkrete Lesart-Hinweise und bleiben korrigierbar; „factores“ kann factors oder factories meinen und fordert eine Entscheidung. Keine dieser vier Stellen als Fehlerfreiheit oder neue externe Evaluation ausgeben.
- Ein weiterer vorher nicht erfasster Subjektwechsel mit Nachbar und ein englisches Altersattribut mit bereits vorhandenem Artikel wurden reproduziert und behoben. Die beiden urspruenglichen gefaehrlichen Vorschlaege werden nicht mehr angezeigt.

## Verifikation
- 60/60 kontextuelle Regressionstests (40 Vergleichsfaelle mit vier begruendet angepassten Sollwerten plus 20 neue Kontroll-/Fehlerfaelle; drei Hilfssprachen), 360/360 Pruefungen im Browser-Bundle Chromium/WebKit. 13.346/13.346 Kerntests (429.803 Assertions), 81/81 Grammatik-Challenge-Tests; in der Zusatzgruppe DE nun 12/12 statt 11/12 exakte Korrekturen und kein zusaetzlich unbeantworteter Fall.
- 85 Audits: 46/48 exakte Mehrfehlerkorrekturen, zwei konservative Teilkorrekturen, 30/30 richtige Saetze unveraendert, 7/7 Spracherkennung. 4/4 Browser-Feedback-Ablauf mit synthetischen Daten und isolierten Fixtures; keine Aussage ueber Live-KI-Anbieter.
- Core-Typecheck, Browser-Bundles, Mirror-Pruefung (613 Dateien, 78 Bundles) und beide Produktionsbuilds/Typechecks erfolgreich. Die .10 ist lokal; .9 bleibt oeffentlich bis zur Freigabe. Die Stichproben sind keine repräsentative Lernerhebung; keine 99%-Garantie, keine CEFR-Validierung.

## Webveroeffentlichung und Online-Verifikation
- Beide Produktionsseiten nach Freigabe auf 2026.12.29.10 gebracht. Erstdeployments EN dpl_Gt3w7Zc3eDSKx4fTgor4ccpSEsaF, DE dpl_FSD8zmx3hDxBVhjq4kc9dBhmNgcv.
- Online: 360/360 Kontextpruefungen Chromium/WebKit, 85 Auditfaelle (46/48 exakte Mehrfehlerkorrekturen, 2 konservative Teilkorrekturen, 30 richtige Saetze unveraendert, 7/7 Spracherkennung); 16/16 Startup-Pruefungen, maximale beobachtete Layout-Shift-Summe 0.025320247014363605.
- Abschliessende Berichtsdeployments EN dpl_apyJxLNvQWwArP2TVt6rfauHUt2j, DE dpl_BxKsEu19bjgmZxioTRYkE1YARXEH; beide READY. Je sieben Dateien per SHA-256 abgeglichen, 14/14 identisch; 6/6 Berichtspruefungen, 132 bestaetigte Verbesserungen, interner Roadmap-Zugriff geschuetzt.
- Keine repraesentative Lernerhebung, keine physische Aufnahme oder CEFR-Validierung.
