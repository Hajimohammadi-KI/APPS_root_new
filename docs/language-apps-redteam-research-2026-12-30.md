# Wissenschaftliche Evidenz und RQ-Vergleich (30.12.2026)

جست‌وجوی هدفمند منابع ۲۰۲۴–۲۰۲۶ در ACL Anthology، Cambridge Core، System، Language Teaching Research و منابع رسمی CEFR. این مرور نظام‌مند کامل نیست. پرسش‌های پژوهشی به صورت بازگویی هدف مقاله‌اند، نه نقل قول مستقیم. هیچ‌کدام اثربخشی دو برنامهٔ ما را مستقیماً اثبات نمی‌کنند.

## Vergleich der Forschungsfragen (Literatur)
| ID | Studie und Frage (sinngemäß) | Methode, Ergebnis, Grenze | Bezug zur Fehlerprüfung |
|---|---|---|---|
| S1 | Koyama et al. (2025): Welche grammatischen Strukturen korrigieren GEC-Modelle zuverlässig? | 1.578 Testinstanzen, 263 Phänomene A1–B2, 1–3 Referenzen; Minimalpaare, Lehrkräfte und Qualitätskontrolle. Schwächen bei B2, Fragen und Imperativen. Englisch/CEFR-J; nicht Deutsch/C1–C2. | E02–E16: Minimalpaare, korrekte Kontrollen, alternative gültige Versionen. |
| S2 | Wang et al. (2026): Wie robust bleibt GEC bei Kontextänderung und gleichem Fehlermuster? | Kontrafaktische Wort-/Satzvarianten; F0.5-Gewinne 9,9/11,3/20,8 Punkte in drei perturbierten englischen Benchmarks. Modell-/Datensatzresultate, kein App-Nachweis. | E02–E16: selbst erstellte Gegenbeispiele; Subjekt, Kasus, Präposition, Pronomen, Zeitmarker, Nebensatz variieren. |
| S3 | Ryu et al. (2026): Bewerten quellenbezogene Kriterien gültige alternative Korrekturen besser als reine Edit-Überlappung? | SURE, Bewertung von Grammatikalität, Bedeutungstreue, Flüssigkeit und lokaler Fehlerauflösung; SEEDA. Konkurrenzfähige Ergebnisse, insbesondere bei stärkeren Umformulierungen; keine Unterrichtsstudie. | E05/E09/E10: Bedeutungsänderung separat messen, bei Mehrdeutigkeit Rückfrage, Original erhalten. |
| S4 | Rozovskaya & Roth (2026): Unterschätzen feste Referenzen gültige Korrekturen? | 14 Benchmarks, 12 Sprachen; closest-gold-Referenzen mit menschlicher Bewertung verglichen. Bessere Übereinstimmung; keine Garantie für einzelne Aufgaben. | E02–E16: valide Alternativen; E17/E19 plausible Distraktoren überarbeiten. |
| S5 | Michael & Horbach (2025): Verbessert syntaktisch informierte Erzeugung von Verbstellungsfehlern die Erkennung? | Universal Dependencies, neun Sprachvarietäten, mBERT; bessere Erkennung als naive Erzeugung. Fokus Verbstellung, synthetische Fehler. | E04/E09/E15/E16: Kasus-/Verbfamilien durch korrekte und falsche Kontexte absichern; Übertragung auf Kasus ist eigene Hypothese. |
| S6 | Katinskaia & Yangarber (2024): Wie funktionieren GPT-3.5-Korrekturen in verschiedenen Sprachen und Setups? | Automatische Grammatik-/Semantikbewertung, menschliche Bewertung EN/RU; semantisch verändernde Überkorrektur u.a. in DE. Modellabhängig. | E05/E09/E10: Bedeutungstreue vor pauschaler Umformulierung. |
| S7 | Sun et al. (2026): Verbessert mündliches korrektives Feedback Grammatikgenauigkeit im Sprechen, und welche Moderatoren beeinflussen dies? | 55 Studien, 292 Effekte, N=3.352; g=0,92, 95%-KI [0,69;1,15]. Self-repair und mehrere Feedbackstrategien günstig; Effekte nahmen über Zeit ab. Kein direkter App-Nachweis. | E02–E16: gezielter Hinweis, eigene Reparatur, erneute mündliche Produktion; erst experimentell prüfen. |
| S8 | Fujisawa & Shintani (2025): Unterscheiden sich direkte Korrektur und KI-Umschreibung in Verarbeitungstiefe und Transfer? | N=32, Erstfassung, Revision und neuer Text. Beide verbesserten Revisionen; nur direkte Korrektur signifikant im neuen Text. Eine Zielstruktur, Schreiben. | E12: spezifisches Feedback und neue Aufgabe statt bloßer Komplettumschreibung. |
| S9 | Kakitani & Kormos (2024): Wie unterscheiden sich Übungsintervalle von einem und sieben Tagen? | 116 japanische Englischlernende, vier Einheiten, verzögerte Tests nach 7/28 Tagen; ähnlich dauerhafte Fluency-Gewinne beider Intervalle. Keine optimale Scheduler-Regel für Apps bewiesen. | Wiederholung und verzögerte Retention strikt trennen. |
| S10 | Selçuk (2025): Entspricht Einstufung dem Curriculum und der Einschätzung der Lehrkräfte? | 789 Lernende, 43 Lehrkräfte, 120 geschlossene Fragen A1–B2, acht Wochen; gute Übereinstimmung, schwach diskriminierende Items identifiziert. Eine Universität, keine mündliche Prüfung. | E17–E19: Zielkompetenz, Schwierigkeit, Eindeutigkeit, unabhängige Lehrkräfte, empirische Klassifikationsgüte. |

## Eigene Forschungsfragen (vorgeschlagen, noch keine Ergebnisse)
| RQ | Vergleich | Messgrößen | Quelle/Fehler |
|---|---|---|---|
| RQ1 Grammatikgenauigkeit | Baseline vs. Patch pro Fehlerfamilie/Sprache | Precision, Recall, F0.5, vollständig korrigierte Sätze; getrennt nach CEFR/Struktur | S1, S5; E02–E16 |
| RQ2 Robustheit | Minimalpaare, Kontextänderung, korrekte/mehrdeutige Eingaben, Mehrfachfehler | False-positive-Rate, Bedeutungsumkehr, geeignete Rückfrage, Vollständigkeit | S2–S4, S6; E02–E16 |
| RQ3 Transfer | Spezifisches Feedback + Selbstkorrektur vs. Umschreibung, gleiche Trainingszeit | Neue freie schriftliche und mündliche Aufgabe ohne Hilfe, Genauigkeit, separate Fluency, 7/28 Tage, zwei verblindete Ratende | S7–S9 |
| RQ4 Placement | Adaptiver Test vs. unabhängige Lehrkräfte/geeignete externe Referenz | Exact/±1 Level, Teilkompetenz-Fehlklassifikation, Schwierigkeit, Diskrimination, Fairness, Versionseffekt, Unsicherheit | S10, CEFR; E17–E19 |
| RQ5 Scheduler | Gleicher Übungsumfang; 1 vs. 7 Tage, optional interleaved vs. blocked | Neue Produktion ohne Hinweis, Reaktionszeit, Retention 7/28 Tage, Abbruch | S9 |

RQ1–2: Engineering-Regression mit vorab eingefrorenem, selbst erstelltem und unabhängig überprüftem Testset, nicht nur den zur Entwicklung verwendeten Fällen. Null Bedeutungsumkehr im kontrollierten Set: Freigabekriterium, kein Beweis von 99 % Fehlerfreiheit in realen Eingaben. RQ3–5: Forschungsvalidierung, freiwillige Einwilligung, geeignete Stichprobe, festgelegte Endpunkte, unabhängige/blinde Bewertung; keine bestätigten Softwarefehler. Keine Lizenz-beschränkten Corpus-Texte in Git übernehmen. Bei E01/E06/E07/E08/E14/E20 sind Softwaretests, keine pädagogischen Publikationen, der Nachweis.

## Literaturverzeichnis / منابع
- **S1** Koyama, A., Mita, M., Yoon, S.-Y., Takama, Y., & Komachi, M. (2025). Targeted Syntactic Evaluation for Grammatical Error Correction. ACL. https://doi.org/10.18653/v1/2025.acl-long.1026
- **S2** Wang, Q., Wang, X., Liang, Y., Li, X., & Lan, Y. (2026). COCOGEC: Counterfactual Generation for Robust Grammatical Error Correction. Findings of ACL. https://doi.org/10.18653/v1/2026.findings-acl.195
- **S3** Ryu, H., Jo, S., Yu, S., & Kim, Y. (2026). Don’t Count the Edits, Judge by the Outcome Alone: Reward-Based Evaluation for Grammatical Error Correction. Findings of EMNLP. https://doi.org/10.18653/2026.findings-emnlp.311
- **S4** Rozovskaya, A., & Roth, D. (2026). Toward Robust Evaluation for Multilingual Grammatical Error Correction: Can Large Language Models Replace Human References? ACL. https://doi.org/10.18653/v1/2026.acl-long.2193
- **S5** Michael, N.-M., & Horbach, A. (2025). GermDetect: Verb Placement Error Detection Datasets for Learners of Germanic Languages. BEA. https://doi.org/10.18653/v1/2025.bea-1.59
- **S6** Katinskaia, A., & Yangarber, R. (2024). GPT-3.5 for Grammatical Error Correction. LREC-COLING. https://aclanthology.org/2024.lrec-main.692/
- **S7** Sun, P. P., Liang, J., Liu, Y., & Tao, R. (2026). Effects of Oral Corrective Feedback on Grammatical Accuracy in L2 Speaking: A Three-Level Meta-Analysis. Language Teaching Research. https://doi.org/10.1177/13621688261499464
- **S8** Fujisawa, Y., & Shintani, N. (2025). Comparative effects of direct written corrective feedback and AI-generated reformulation on second language learners’ depth of processing and grammatical accuracy. System, 133, 103765. https://doi.org/10.1016/j.system.2025.103765
- **S9** Kakitani, J., & Kormos, J. (2024). The effects of distributed practice on second language fluency development. Studies in Second Language Acquisition, 46(3), 770–794. https://doi.org/10.1017/S0272263124000251
- **S10** Selçuk, M. (2025). Exploring the Validity of a CEFR-Aligned Placement Test through Norm-Referenced and Criterion-Referenced Approaches. Edu 7. https://dergipark.org.tr/tr/pub/edu7/article/1709439
- Council of Europe. CEFR Companion Volume (2020) und Handbuch zur Verknüpfung von Prüfungen. https://www.coe.int/en/web/common-european-framework-reference-languages/introduction-and-context ; https://rm.coe.int/1680667a2a

**ارجاع مستمر:** برای هر تصمیم مبتنی بر مقاله، شناسهٔ S و DOI یا پیوند رسمی ثبت شود؛ استنباط خودمان جدا از یافتهٔ پژوهش. برای باگ‌های نرم‌افزاری، شاهد بازتولید و تست رگرسیون لازم است.

## RQ1/RQ2: erster reproduzierbarer Entwicklungsvergleich

Ausführung: node scripts/compare-redteam-grammar-bundles.mjs 2a7a365b. Gleiche 46 bewusst aus dem Red-Team-Entwicklungsset ausgewählte Sätze pro Version; je drei Hilfesprachen (138 Aufrufe/Version, keine unabhängigen Wiederholungen). Englisch: vollständig korrigierte positive Fälle 0/11 → 11/11; falsche Änderungen auf korrekten Kontrollen 2/16 → 0/16. Deutsch: 0/6 → 6/6; falsche Änderungen 2/11 → 0/11; angemessene Klärung mehrdeutiger Fälle 0/2 → 2/2. Dieses gezielt problematische Set ist nicht repräsentativ. Sentence-level exact-match precision/recall/F0.5 nur für diese Auswahl; keine Aussage über reale Lernertexte oder alle Grammatikfehler. Methodenbezug S1, S2, S3; kein Einsatz externer Modelle.
