# QA 2026.12.29.9 – Sichtbarkeit und Fokus der Sprechübungen

## Reproduktion
Öffentliche Version .8, 390 px: 6 von 8 Messungen (erster Versuch/Wiederholung in Chromium/WebKit, EN/DE) lagen teilweise oder vollständig hinter der Kopfzeile bzw. außerhalb des sichtbaren Bereichs. Der initiale CSS-Fix bestand die Sichtbarkeitsprüfung, aber in einem Desktop-Test blieb der Tastaturfokus auf einem anderen Element.

## Korrektur
Scroll-Abstand 100 px für fokussierte Überschriften; Fokus und Scrollposition erst nach dem React-Commit wechseln, nicht in einem möglicherweise zu frühen Animationsframe. Gemeinsame Komponente und CSS in beiden Apps gespiegelt, deutsche Kommentare. Keine Daten- oder Ablaufänderung.

## Verifikation
- 84/84 Fokus- und Sichtbarkeitsprüfungen: sieben Übergänge, drei Viewports (320/390/1280 px), Chromium und WebKit, Englisch und Deutsch. Geprüft wurde die tatsächliche Überdeckung mittels elementFromPoint sowie der aktive Tastaturfokus und die Position im Viewport.
- 8/8 Mitternachtsfälle, 4/4 Sprechabläufe, 8/8 synthetische Aufnahme-/Fallback-Fälle, 15/15 Modell- und Recorder-Tests (225 Assertions), zwei Typechecks/Produktionsbuilds; Spiegelprüfung und gezielter Lint erfolgreich.
- Lokal geprüft. Die öffentliche Version bleibt .8 bis zur Freigabe. Reale iPhone-Aufnahme und sprachwissenschaftliche Validierung bleiben offen.
