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

## Online-Verifikation (29.12.2026)

- Release 2026.12.29.8 bereit auf beiden Produktionsdomains; initial EN dpl_EgYpdTRHfQp3jgCV7Hxrfkxf2aT4, DE dpl_FS9sUgCw92LUNp2cesKp14HxT6YU; abschliessende Berichtsdeployments EN dpl_8E4UKpsdbikpJfp8Lq2Q58NVktqV, DE dpl_7Jp5uc1ZP2NWFtjGsRzNYfKtAWXk.
- 8/8 Mitternachtsfaelle, 4/4 Sprechablauf, 8/8 synthetische Aufnahme und Fallback, 16/16 Startlayout, 85/85 Audit-Faelle (46/48 exakt, 2 konservative Teilkorrekturen, 30/30 korrekte Kontrollen unveraendert, 7/7 Spracherkennung). Maximaler Layout-Shift 0.025320247014363605.
- Vier SHA-256-Dateihashes je Domain, Roadmap-Redirect 307, 6/6 Berichtsansichten und 129 dokumentierte Verbesserungen. WebKit/Windows-WAV-Fallback weiterhin erfolgreich, keine reale Geraeteaufnahme oder CEFR-Validierung.
- Neue explorative Pruefung bei 390px: 6 von 8 fokussierten Sprechaufgaben-Ueberschriften waren teilweise oder vollstaendig verdeckt; separate Korrektur in Entwicklung.
