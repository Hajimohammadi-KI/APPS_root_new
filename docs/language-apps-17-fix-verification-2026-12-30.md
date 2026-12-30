# Freigabekandidat 2026.12.30.17 – verifizierte lokale Reparaturen

Stand: 30.12.2026. Beide öffentlich erreichbaren Sites laufen noch auf 2026.12.29.16. Der Kandidat .17 ist lokal geprüft; Aufnahme echter Supportmeldungen und externe Bewertung bleiben ausgeschaltet.

| Roadmap | Reparatur und Nachweis |
|---|---|
| S01 | Gesalzener Fingerabdruck ohne Klartext/Bild, ursprüngliche Seiten-/Versionsdaten, atomare tabübergreifende Quittungskoordination. Verlorene Antwort nach Speicherung und erneute Abgabe sowie parallele identische Abgaben ergeben dieselbe ID. |
| S02 | 100 gespeicherte Quittungen führen zu einer eindeutigen Kapazitätsmeldung; bestätigte lokale Bereinigung zurückgezogener Quittungen lässt aktive unverändert. |
| S04 | Anfragen und Verfügbarkeit begrenzt, Besitzerliste explizite Metadatenprojektion, lokale Kapazitätsprüfung, Besitzeranzeige mit Warnschwelle 160/200 und Untergrenze bei unvollständiger Erfassung. Kein automatischer Datenverlust; eine strikte instanzübergreifende Quote und Aufbewahrungspolitik sind offen. |
| U01/U02 | EN-Supportformular innerhalb der 320px-Ansicht und ein Main-Landmark in Einstellungen. |
| R95 | DE-Hilfe und Datenschutz: doppelte Main-Landmarks entfernt. Practice besitzt nach vollständigem Start genau eine H1 und ein Main-Landmark. |
| R100/R101/R99 | 48 von 168 synthetisch pausierten repräsentativen Aufgaben konnten zuvor bestanden werden; nun bleiben alle pausierten Aufgaben unbewertet. Veraltete Identität und rein getippte Sprechaufgaben bleiben unbewertet. |
| R94 | DE-Studio zeigt lokale, unbewertete Text-Hinweise ohne Einwilligung bzw. bei simulierter Anbieter-Störung. EN-Route explizit konfigurations- und zustimmungsgebunden, begrenzte Eingabe, Origin-Schutz, standardmäßig deaktiviert. Keine externe Anfrage ausgelöst. |
| R96/R67 | EN: korrekte Ganzwort-, Apostroph-, Unicode- und Leerzeichen-Erkennung; Suchfilter bei Fortschrittsänderung in einem anderen Tab bleibt erhalten. |
| R93/R87 | 625 kanonische Dateien und 78 Browser-Bundles pro App stimmen überein. Regressionstest arbeitet nur mit synthetischen temporären Dateien. Versionskennzeichen von Roadmap, Manifest und Service Worker abgestimmt. |

## Nachweise
- 13.725/13.725 Core-Tests (431.873 Assertions), TypeScript erfolgreich; beide optimierten Builds erfolgreich.
- 12/12 Quittungswiederherstellung/Kapazität, 4/4 vollständiges Supportverfahren (inkl. Bild, Reply und Rückzug) je Chromium/WebKit, EN/DE. 14/14 Server- und Benachrichtigungstests (101 Assertions).
- EN: 6/6 Support-Reflow und Settings-Landmark; 24/24 Navigation, 62/62 Assessment. DE: 18/18 Landmark-Tests bei 320/390/1280px, 16 lokale Studio-Tests und ein Browser-Test zur simulierten Provider-Störung. Zwei synthetische Cache-Upgrades erfolgreich.
- 588 Sicherheitsinvarianten auf 168 repräsentativen Aufgaben, 407 fokussierte Tests; keine Messung der tatsächlichen Sprachorientierung, CEFR-Validität oder Lernwirksamkeit.
- Gastzugriff auf Besitzer-/Benachrichtigungs-API gesperrt; Supportannahme aus. Online-EN-Assessment liefert standardmäßig 503 und Gesundheitsstatus meldet disabled/not_checked.
- Die Prüfung des gefilterten Student-Web-Builds erwartet fehlende optionale lokale Phonem-Gewichte/Worker. Sie ist nicht auf den ungefilterten lokalen Standalone-Build übertragbar (dort ist der optionale Worker 200); die zuvor bereitgestellten gefilterten Staging-Pakete enthalten ihn nicht. Vor Veröffentlichung wird der neue Upload-Bereich erneut geprüft.

## Offene Tore
Private Besitzerkonten, Produktions-Blob, echte Benachrichtigung und Retention erst nach sicherer Konfiguration und synthetischer Ende-zu-Ende-Prüfung; keine realen Berichte für QA verwenden. Strikte verteilte Kapazitätsreservierung bleibt offen. Wissenschaftliche Lücken (u. a. R56/R59/R60/R61/R64/R65/R71/R98/R99/R100/R101) benötigen unabhängige Lehrkräfte, unveröffentlichte Lernendenstichproben mit freiwilliger Zustimmung, tatsächliche Geräte und Nachtests. Siehe *language-roadmap-scientific-gates-2026-12-30.md*. Nicht als „alle Fehler behoben“ oder „99% Genauigkeit“ ausgeben.

## Online-Nachweis

Beide kanonischen Domains zeigen 2026.12.30.17. 14/14 ausgelieferte Dateihashes stimmen mit dem freigegebenen Staging überein; 6 öffentliche Seiten HTTP 200; 8 Gast-Zugriffskontrollen bestanden; 8 optionale lokale Worker-/Modellpfade HTTP 404. (Damit ist der im ungefilterten lokalen Checkout nicht anwendbare Ausschluss-Test für diese Pfade auf den echten Domains bestätigt.) EN 6/6 Support-Reflow und Settings-Landmark, DE 18/18 Main-/H1-/Sprunglink-Verfahren; 2/2 S01/S02 direkt auf den veröffentlichten Browseroberflächen mit vollständig abgefangenen, synthetischen Netzwerkanfragen. Kein echter Bericht wurde gesendet. Aufnahme bleibt deaktiviert; EN-Onlinebewertung nicht konfiguriert. Besitzer-Setup in beiden Apps verfügbar, alte Rollenpasswörter noch aktiv. Bericht in Git nachgeführt; keine separate Bericht-Neuveröffentlichung ohne Freigabe.
