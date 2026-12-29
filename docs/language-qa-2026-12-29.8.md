# QA 2026.12.29.8 – Tageswechsel in der Sprechübung

## Reproduktion
Auf beiden öffentlichen Versionen .7: Die letzte Antwort unmittelbar nach lokalem Mitternachtswechsel speichern, bevor der UI-Minuten-Timer aktualisiert. Chromium und WebKit, Englisch und Deutsch: 4/4 speicherten 2026-12-29 statt 2026-12-30; nächster Termin 2026-12-30 statt 2026-12-31. Synthetische Daten, getrennte Browserprofile, keine Server-Schreibzugriffe.

## Korrektur
Das lokale Datum beim Beginn und Abschluss innerhalb der gespeicherten Aktion auslesen, nicht aus dem möglicherweise veralteten UI-Prop. Unveränderte Ablaufregeln und Speicherschlüssel. Deutsche Kommentare; gemeinsame Komponente und beide Spiegel identisch.

## Verifikation
- 8/8 neue Mitternachtstests: Beginn nach Mitternacht und Abschluss nach Mitternacht, beide Browser und Sprachen, richtiges Abschlussdatum und richtiger Folgetermin.
- 4/4 bestehende spontane Sprechabläufe, 8/8 synthetische Aufnahme-/Fallback-Tests; in WebKit/Windows bleibt die sichere Ausweichmöglichkeit bei synthetischem WAV-Codec-Fehler erhalten.
- 15/15 Modell- und Recorder-Tests, 225 Assertions; beide Typechecks/Produktionsbuilds; Spiegelprüfung und gezielter Lint erfolgreich.
- Lokal geprüft. Die öffentliche Version bleibt .7 bis zur Freigabe. Reale iPhone-Aufnahme und sprachwissenschaftliche Validierung bleiben offen.
