# Webveröffentlichung 2026.12.29.14

- Freigabe am 29.12.2026; beide kanonischen Domains zeigen .14.
- Release-Artefakt: f69d2179ba5658a958ced232e7cf846d2fad6465.
- Endgültige Vercel-Deployments (Berichtsaktualisierung): Englisch dpl_5zHbvANrz9pkPBZHyttZXCDUH6eq; Deutsch dpl_4t45VWw1mDU4oGBaNWtX6YEyC8fY.
- Online: 810 Grammatikfälle (240 neu, 570 zuvor), 85 Auditfälle (46 von 48 Mehrfachfehlern vollständig, zwei vorsichtige Hinweise, 30 korrekte Kontrollen, sieben Sprachprüfungen), 12 Überschriften, vier PDF-Weiterleitungen, 42 Layoutprüfungen, Navigation bestanden, 16 Startprüfungen, 30 identische SHA-256-Dateihashes, sechs Verbesserungsseiten mit 139 bestätigten Verbesserungen.
- A21: Erster Deploymentversuch scheiterte am veralteten Bericht im tatsächlichen Vercel-Wurzelpfad; die bestehende Produktion blieb unverändert. Paket anschließend unter dem in project.json definierten Wurzelpfad aufgebaut und vor Upload den Bericht je App geprüft.
- A12 (nur Entwicklungszweig, Commit 5f008ac86e06cc571d4dd2ad9705e649c40adfed): beschädigte Belege bei eindeutig fehlendem Archivabschluss bytegetreu isolieren; bei möglichem Archivabschluss oder unlesbarem Archiv nicht raten. Quarantäne bleibt beim Backup-Restore erhalten. 24 gezielte Tests, 13587 Kerntests, 430689 Assertions, 194 Dateien, Typecheck beider Apps bestanden. Browser-Nachweis und Freigabe für die nächste Version stehen aus; atomare Synchronisation ohne Web Locks bleibt offen.
- Keine echte Aufnahme oder CEFR-Validierung; keine Aussage über unbekannte Fehler.
