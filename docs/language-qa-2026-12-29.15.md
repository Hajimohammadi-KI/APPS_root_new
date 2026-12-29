# Lokaler Freigabenachweis 2026.12.29.15

Keine Produktionsveröffentlichung – beide Domains bleiben auf .14.

- Beide optimierten lokalen Builds und Typechecks erfolgreich. Kern 13.690/13.690 (431.049 Assertions, 195 Dateien). 48 gezielte Web-Tests.
- Grammatik: 996 Browserkontrollen (240 + 570 + 186), 85 bisherige Auditsätze (46/48 vollständig, zwei vorsichtige Hinweise, 30 unveränderte Kontrollen, sieben Sprachkontrollen). A07 Entwicklungsbenchmark 192 selbst verfasste Sätze: 60/96 exakt (+3), zwei teilweise, 34 ohne direkte Korrektur; 96 Kontrollen unverändert, null mechanische Ankeränderungen. Nicht unabhängig/repräsentativ.
- A12: 20/20 Browserfälle bei deaktivierten Web Locks (Quarantäne, Kopierfehler, Mehrdeutigkeit, gleichzeitiger Abschluss, gehaltene IndexedDB-Transaktion), 16/16 Abschlusswiederherstellungen mit/ohne Web Locks, vier Konflikt- und vier Survey-Tests ohne Web Locks. Optionen während Speicherung deaktiviert; synthetische Fehler erst nach abgeschlossener Öffnungswiederherstellung injiziert.
- A09: 1/3/7/14/30-Tage-Plan für überprüfte Inhalte; der alte Test für abgeschlossene Konstruktionen prüft jetzt die tatsächliche frühere Fälligkeit, nicht die fehlerhafte Verschiebung.
- A11: Satzgrenzen geschlossener Zitate. A18 Begrenzung lokaler Rate-Limiter bei Kapazität. A19 drei Browserfälle zur verspäteten Auswertung (Bearbeiten, Reset, unverändert). A20 vier Redirect-Prüfungen mit synthetischen Zugangsdaten, No-Store/No-Referrer nach Korrektur der Next-Header. Keine reale Dokument-/Anbieterprüfung.
- A13 zwei simulierte, verschlüsselte Sync-Profile. A14 30 Offline-Seiten der Vorstufe, zwei synthetische Altcache-Aktivierungen mit IDB/LocalStorage-Erhalt und Offline-Praxis. A15 4 Axe-/Tastaturprüfungen, 39 stabile Vollseitenprüfungen .14. A16 12 WebKit-Wiederholungen, 24 HTTP 200. A17 vier zweisprachige Hilfetests auf .15. A22 14 Daily-Regressionskontrollen. A23 618 Paketdateien, 78 Bundles, React-Mirror-Prüfung. A21 beide Vercel-Projektpfade nur lesend bestätigt; EN 34/DE 37 Laufzeitdateien im gefilterten Staging mit Hashvergleich.
- A06 800 deterministische Einstufungswege, 600 Zufallsraten-Simulationen. A08/A10: 3906 Strukturzellen und 168 Aufgaben-Stichprobe, aber keine unabhängige menschliche Qualifikation. A24 realer 10-Minuten-Kurzmodus vorhanden, 5/15-Minuten-Modi und Humanstudie offen. A25: Protokoll bereit, keine Teilnehmenden kontaktiert.

Wissenschaftliche Gates und physische Gerätevalidierung bleiben ausdrücklich offen. Alle 25 Bereiche sind im separaten QA-Fortschrittsbericht einzeln dokumentiert. Kein unbekannter Fehlerprozentsatz wird behauptet.

## Produktionsprüfung

- Veröffentlichung auf beiden kanonischen Domains freigegeben und Version 2026.12.29.15 bestätigt. Erste Deployments EN dpl_8gdezchdrbChzhzya7Vtv8AYtfZP; DE dpl_8cY4Cvnx1NfdMksZayUACm84y11V.
- Online: 996/996 Grammatikprüfungen, 85 Auditsätze (46/48 vollständig, zwei Teilhinweise, 30 unveränderte Kontrollen, sieben Sprachkontrollen), 20/20 Recovery/Mutex-Fälle, 8/8 Abschlusswiederherstellung ohne Web Locks, 3/3 DE-Studio mit abgefangenem Mock, 12/12 Überschriften, 4/4 PDF-Redirects samt Parameterfilter und No-Referrer/No-Store, 30/30 Asset-Hashes.
- Hilfe: Chromium EN/DE funktional bestanden; WebKit DE im Wiederholungslauf bestanden, EN Navigationsmeldung zu Access-Control trat erneut auf. Die Funktionsassertionen waren erfolgreich; der strenge Fehlerfreiheitstest blieb bei WebKit EN offen. Reales Safari und wissenschaftliche Validierung bleiben offen.

Separater WebKit-Diagnoselauf: sechs unabhängige Hilfe-/Home-Navigationen und zwölf explizite uncached API-freie Marker-/Curriculum-GETs erfolgreich (HTTP 200, 124/156 Units), keine Pageerrors oder Abruffehler. Die ursprüngliche Meldung war in diesem Szenario nicht reproduzierbar; sie bleibt als Browserdiagnostik offen.
