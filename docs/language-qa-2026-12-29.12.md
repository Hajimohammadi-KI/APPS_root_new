# QA 2026.12.29.12 - Einstufungstest und konkurrierende Tabs

## Befund
- In .11 reproduzierbar auf beiden oeffentlichen Seiten in Chromium und WebKit: Tab A speichert eine Antwort, Tab B antwortet auf dieselbe Frage und erhaelt einen Speicherfehler. Tab B schaltet trotzdem weiter, spaetere Antworten verbleiben nur im lokalen Komponentenstatus; nach erneutem Laden ist nur die gespeicherte Antwort aus A vorhanden. 4/4 Konstellationen.
- Die UI stellt nun erst nach erfolgreichem Speichern weiter. Web Locks serialisieren die UI-Schreibvorgaenge, soweit verfuegbar. Bei veraendertem Zustand aktuelle Frage laden, alte Auswahl verwerfen und Konflikt in der Hilfssprache erklaeren. Bei Speicherfehler Frage und Auswahl erhalten; erneutes Speichern ist moeglich. Ohne Locks gibt es weiterhin die vorhandene Zustandspruefung, keine Garantie vollstaendiger atomarer Parallelitaet.

## Verifikation
- .12 lokal 8/8 neue Browserkombinationen (Chromium/WebKit, EN/DE, mit und ohne Web Locks); Konflikt, simulierter Quota-Fehler, erneutes Speichern und Reload.
- 4/4 vollstaendige Einstufungs-Ablaufpruefungen inklusive Pause, Wiederaufnahme, Ergebnis, Wiederholung, datierter Historie und Altformat; 4/4 Survey-Concurrency. Test wartet auf den tatsaechlich gespeicherten Zustand des asynchronen Locks.
- 14/14 Lernpfad-Eintrittspruefungen auf beiden Bildschirmbreiten; .11 zusaetzlich 52/52 Backup-Randfaelle, 30 Offline-Seitenbesuche mit Korrektur/Navigation, 4/4 Survey-Konstellationen. Beide Typechecks und Produktionsbuilds erfolgreich.
- .12 lokal, .11 bleibt bis zur Freigabe online. Keine realen Lernerdaten oder validierte CEFR-Messung.
