# Privates Support-Postfach – 2026.12.29.16

Lokaler Freigabekandidat für beide Sprach-Apps. **Noch nicht produktiv aktiviert.**

- Text, Screenshot oder beides; Einwilligung für den konkreten Bericht; Bild wird im Browser neu kodiert, Metadaten werden entfernt. Lokaler ZIP-Export bleibt möglich.
- Private Speicherung, zufällige Vorgangsnummer und separater Quittungsschlüssel; Rückmeldung, Status und Löschung durch den Lernenden; Besitzeransicht mit Antwort und Bearbeitungsstatus.
- Produktive Annahme erst mit aktiviertem Feature-Flag und aktivem Besitzerkonto. Anlage des ersten Besitzerkontos ersetzt die bisherigen gemeinsam genutzten Rollenkennwörter; die Oberfläche verlangt eine ausdrückliche Bestätigung.
- Benachrichtigung nur über authentifizierten, schreibgeschützten Metadaten-Endpunkt; weder Berichtstext noch Bild noch Quittungsschlüssel werden ausgegeben. Schlüssel und produktive Überwachung noch nicht eingerichtet.
- Lokale Browserprüfung (je Chromium und WebKit, EN/DE): vier erfolgreiche Durchläufe mit synthetischen Testdaten, Text, Bild allein, Zustimmung, Antwort, Löschung und ZIP. Ein Safari-spezifischer PNG-Metadatenfehler wurde gefunden, behoben und erneut geprüft.
- 13.703 Kerntests ohne Fehler vor dem abschließenden Screenshot-Patch; vier gezielte Attachment-Tests danach erfolgreich; beide optimierten Builds inkl. TypeScript erfolgreich. Anonyme API-Zugriffe auf Review und Notifications: jeweils 401; geschützte Besitzerseite jeweils 307. Ohne Besitzerkonto sind neue Meldungen nicht verfügbar.
- Grenzen: echte Safari-iOS-/Android-Geräte und produktive Blob-Speicherung, Besitzerkonto und Benachrichtigung noch nicht vollständig Ende-zu-Ende geprüft. Keine echten Lernendendaten für Tests verwendet.
