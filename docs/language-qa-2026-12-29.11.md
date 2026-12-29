# QA 2026.12.29.11 - Kasus, Kongruenz und konkrete Alternativen

## Befunde
- DE-M15: Die neutrale V2-Stellung wird als konkrete Stilvariante des korrigierten Satzes angezeigt. Die literarische bzw. gesprochene Lesart wird nicht als Grammatikfehler bewertet.
- DE-M19: Die sichere Partizipkorrektur bleibt; beide Subjekt-/Objektlesarten werden mit vollstaendiger Relativklausel gezeigt. Die grammatische Mehrdeutigkeit bleibt offen, statt eine Bedeutung zu erzwingen.
- Neue Fehler: Dativ und schwaches Maskulinum nach helfen im Perfekt, Akkusativpronomen nach anrufen, Kongruenz in kurzen englischen Relativsatzrahmen und bei einer eindeutigen with-Begleitangabe. Gegenbeispiele enthalten bereits korrekte Formen, frontierte Objekte und koordinierte Subjekte.

## Pruefergebnisse
- 13.346/13.346 bisherige Kerntests; zusaetzlich 105/105 neue Tests in den drei Hilfssprachen und 81/81 Grammatik-Challenge-Tests.
- 210/210 neue Browserpruefungen inklusive Ausgabe der konkreten Hinweise im HTML; 360/360 bisherige Kontextpruefungen, Chromium und WebKit, lokale Produktionsbuilds beider Apps.
- 85 Audits: 46/48 exakte Mehrfehlerkorrekturen, zwei bewusst konservative Teilkorrekturen mit konkreten Hinweisen, 30/30 richtige Saetze unveraendert, 7/7 Spracherkennung. Kein Nachweis einer allgemeinen 99%-Genauigkeit.
- Core-Typecheck, Browser-Bundles, Mirror-Pruefung (614 Paketdateien, 78 Bundles), Typecheck und Produktionsbuild beider Apps erfolgreich. Die .11 ist lokal; .10 bleibt bis zur Freigabe online. Keine realen Lernerdaten oder validierte CEFR-Messung.

## Webveroeffentlichung und Online-Verifikation
- Beide Produktionsseiten nach Freigabe auf 2026.12.29.11 gebracht. Erstdeployments EN dpl_AV8wA9vQwxFKEwgrzqPSUqvGNWgT, DE dpl_FhK7eWejX1M2pNzW7zVJfwaHzkvw.
- Online: 210/210 neue und 360/360 bisherige Kontextpruefungen Chromium/WebKit, 85 Auditfaelle (46/48 exakte Mehrfehlerkorrekturen, 2 konservative Teilkorrekturen mit konkreten Hinweisen, 30 richtige Saetze unveraendert, 7/7 Spracherkennung); 16/16 Startup-Pruefungen, maximale beobachtete Layout-Shift-Summe 0.025320247014363605.
- Abschliessende Berichtsdeployments EN dpl_CQqMLbVsRNoUG2H3m5tiX9hM4sto, DE dpl_J7H52ZyXTKQWF64DuwjaA1oLjJmX; beide READY. Je sieben Dateien per SHA-256 abgeglichen, 14/14 identisch; 6/6 Berichtspruefungen, 134 bestaetigte Verbesserungen, interner Roadmap-Zugriff geschuetzt.
- Keine repraesentative Lernerhebung, keine physische Aufnahme oder CEFR-Validierung.
