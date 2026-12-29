# QA 2026.12.29.13 - Wiederherstellung eines bereits archivierten Einstufungsergebnisses

## Befund
- In .12 reproduzierbar auf beiden oeffentlichen Seiten in Chromium und WebKit: Der Archivschreibvorgang gelingt, anschliessend scheitert der Schreibvorgang fuer den aktiven Ergebniszustand. Beim erneuten Speichern entstehen zwei unveraenderliche Historieneintraege fuer denselben Abschluss. 4/4 Konstellationen (1 Eintrag vor, 2 nach Wiederholung).
- Ein lokaler Abschlussbeleg wird vor dem Archivschreibvorgang mit stabiler Versuch-ID und vorherigem Zustand gespeichert. Beim Wiederholen oder erneuten Oeffnen wird ausschliesslich ein zum gespeicherten Stand passender, bereits validierter Archiveintrag wiederhergestellt. Kein zweiter Eintrag oder erneutes Bewerten; ein neuer tatsaechlicher Versuch mit identischen Antworten bleibt eigenstaendig. Bestehende Historie wird nicht umgeschrieben. Beleg wird nach erfolgreichem Abschluss entfernt; das bestehende Sync-Schema sendet ihn nicht als Fortschrittsdaten. Keine Garantie atomarer Parallelitaet ohne Web Locks.

## Pruefergebnisse
- 13.459/13.459 Kerntests, darin acht neue Historien-Randfaelle; 38/38 Einstufungs- und Historientests als Einzelgruppe.
- 16/16 neue Browserkombinationen (Chromium/WebKit, EN/DE, mit und ohne Web Locks, Wiederholung und Reload), 4/4 Konflikt- und Speicherfehler, 4/4 vollstaendige Einstufungs-/Historienpruefungen. Archiv bleibt bytegleich und genau einmal sichtbar.
- 52/52 Backup-Randfaelle; 2/2 Sync-Ablaufpruefungen mit simuliertem Server. 12/12 aktuelle Checked-Practice-Kontrollen und 14/14 Lernpfad-Eintrittskontrollen. Altes Daily-Plan-Skript scheitert an nicht mehr passenden Beschriftungs-/Feedback-Selektoren (Praxis-Bestaetigung aktuell strukturiert); kein bestandener Testlauf dieses Skripts behauptet.
- Core-Typecheck, Browser-Bundles, Mirror-Pruefung (614 Paketdateien, 78 Bundles), Typecheck und Produktionsbuild beider Apps erfolgreich. Die .13 ist lokal; .12 bleibt bis zur Freigabe online. Keine realen Lernerdaten oder validierte CEFR-Messung.

## Webveroeffentlichung und Online-Verifikation
- Beide Produktionsseiten nach Freigabe auf 2026.12.29.13 gebracht. Erstdeployments EN dpl_7tUA1ePr9msn3dkz7W2mkttCokqt, DE dpl_2wBt26qYCuEUsGHKk2NpPjHfJRDd.
- Online: 16/16 neue Abschluss-/Retry-/Reload-Pruefungen (Chromium/WebKit, mit/ohne Web Locks), 4/4 Konflikt- und Speicherfehler, 4/4 vollstaendige Einstufungs-/Historienpruefungen, 2/2 Sync-Ablaufpruefungen mit simuliertem Server, 16/16 Startup-Pruefungen, maximale beobachtete Layout-Shift-Summe 0.025320247014363605.
- Abschliessende Berichtsdeployments EN dpl_7GimadjWTsiej7hsvsmZspTi1YNk, DE dpl_441B2AFcDMTAW6ZJHwE9zX5RDvgK; beide READY. Je zehn Dateien per SHA-256 abgeglichen, 20/20 identisch; 6/6 Berichtspruefungen, 136 bestaetigte Verbesserungen, interner Roadmap-Zugriff geschuetzt.
- Keine repraesentative Lernerhebung, keine physische Aufnahme oder CEFR-Validierung.
