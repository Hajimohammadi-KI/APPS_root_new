# QA 2026.12.29.12 - Einstufungstest und konkurrierende Tabs

## Befund
- In .11 reproduzierbar auf beiden oeffentlichen Seiten in Chromium und WebKit: Tab A speichert eine Antwort, Tab B antwortet auf dieselbe Frage und erhaelt einen Speicherfehler. Tab B schaltet trotzdem weiter, spaetere Antworten verbleiben nur im lokalen Komponentenstatus; nach erneutem Laden ist nur die gespeicherte Antwort aus A vorhanden. 4/4 Konstellationen.
- Die UI stellt nun erst nach erfolgreichem Speichern weiter. Web Locks serialisieren die UI-Schreibvorgaenge, soweit verfuegbar. Bei veraendertem Zustand aktuelle Frage laden, alte Auswahl verwerfen und Konflikt in der Hilfssprache erklaeren. Bei Speicherfehler Frage und Auswahl erhalten; erneutes Speichern ist moeglich. Ohne Locks gibt es weiterhin die vorhandene Zustandspruefung, keine Garantie vollstaendiger atomarer Parallelitaet.

## Verifikation
- .12 lokal 8/8 neue Browserkombinationen (Chromium/WebKit, EN/DE, mit und ohne Web Locks); Konflikt, simulierter Quota-Fehler, erneutes Speichern und Reload.
- 4/4 vollstaendige Einstufungs-Ablaufpruefungen inklusive Pause, Wiederaufnahme, Ergebnis, Wiederholung, datierter Historie und Altformat; 4/4 Survey-Concurrency. Test wartet auf den tatsaechlich gespeicherten Zustand des asynchronen Locks.
- 14/14 Lernpfad-Eintrittspruefungen auf beiden Bildschirmbreiten; .11 zusaetzlich 52/52 Backup-Randfaelle, 30 Offline-Seitenbesuche mit Korrektur/Navigation, 4/4 Survey-Konstellationen. Beide Typechecks und Produktionsbuilds erfolgreich.
- .12 lokal, .11 bleibt bis zur Freigabe online. Keine realen Lernerdaten oder validierte CEFR-Messung.

## Webveroeffentlichung und Online-Verifikation
- Beide Produktionsseiten nach Freigabe auf 2026.12.29.12 gebracht. Erstdeployments EN dpl_3ZMcp3pepfKLQLhXCJnMcQyowKEE, DE dpl_ZruMsEkKh29kYNsYWk64sBag6wW4.
- Online: 8/8 neue Placement-Konflikt-/Quota-/Retry-/Reload-Pruefungen (Chromium/WebKit, mit/ohne Web Locks), 4/4 vollstaendige Einstufungs- und Historienpruefungen, 4/4 Survey-Concurrency, 16/16 Startup-Pruefungen, maximale beobachtete Layout-Shift-Summe 0.025320247014363605.
- Abschliessende Berichtsdeployments EN dpl_66a862gXXRq8bVBFxUjxVqgo8kBz, DE dpl_HW39AdXgefXA83S1Mq3EDQnzvnX2; beide READY. Je sieben Dateien per SHA-256 abgeglichen, 14/14 identisch; 6/6 Berichtspruefungen, 135 bestaetigte Verbesserungen, interner Roadmap-Zugriff geschuetzt.
- Keine repraesentative Lernerhebung, keine physische Aufnahme oder CEFR-Validierung.
