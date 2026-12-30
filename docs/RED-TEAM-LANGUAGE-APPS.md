# Red Team – English Grammar Automaticity und DeutschFlow

## هدف و نقش‌ها

تیم Red Team از تیم سازنده جداست. مأموریتش پیدا کردن خطاهای واقعی و قابل تکرار است، نه بالا بردن مصنوعی امتیاز یا اعلام ۹۹٪ کیفیت بدون شاهد.

| نقش | حوزهٔ آزمون | خروجی |
|---|---|---|
| Red Team EN | گرامر انگلیسی، پاسخ صحیح جایگزین، عبارت‌های چندخطایی، تعیین سطح و ثبت شواهد | خطای تکرارپذیر با نمونهٔ غلط و کنترل صحیح |
| Red Team DE | گرامر آلمانی، صرف، حالت، ترتیب فعل، تعیین سطح و حفظ معنی | خطای تکرارپذیر با نمونهٔ غلط و کنترل صحیح |
| Red Team Safety | حفظ داده، همزمانی، آفلاین، دسترس‌پذیری، جداسازی نقش‌ها و خطای رابط | شاهد مصنوعی یا اثبات از کد، بدون دادهٔ واقعی |
| Release Gate | بررسی مستقل نتیجه، آزمون رگرسیون، CI، هش فایل‌ها و دامنهٔ اصلی | تصمیم انتشار مبتنی بر شاهد، نه تعداد تست |

## Ablauf / چرخهٔ کار

1. Baseline: شماره نسخه و commit دقیق هر دو اپ ثبت شود. روی سایت عمومی فقط خواندن GET/HEAD و پروفایل مرورگر جدا با پاسخ ساختگی؛ هیچ API نوشتنی یا اطلاعات واقعی دانش‌آموز استفاده نشود.
2. Red Team: هر نقش به‌طور مستقل نمونه‌های خودش را می‌سازد. نمونهٔ صحیح کنار نمونهٔ غلط است. یک خطای واقعی فقط با خروجی مشاهده‌شده و انتظار روشن وارد لیست شود. موضوع نامطمئن «نیازمند بازتولید» است، نه خطای قطعی.
3. Triage: P0 خطر حریم خصوصی، از دست رفتن داده یا پذیرش/اصلاح خطرناک؛ P1 خطای مهم آموزشی یا عملکرد؛ P2 خطای محدود رابط/مستندسازی. موارد تکراری در یک علت مشترک ادغام شوند.
4. Panel: وضعیت مالک جدا از مدرک آزمون است: باز → در حال رفع → آمادهٔ بازآزمایی → بسته‌شدهٔ دستی. مدرک «آزمون موفق» فقط با ثبت شاهد رگرسیون مستقل به‌روزرسانی می‌شود. هیچ وضعیت دستی جایگزین CI یا اعتبارسنجی آموزشی نیست.
5. Regression: نخست آزمون شکست‌خورده، بعد اصلاح حداقلی، سپس کنترل پاسخ‌های صحیح، آزمون روی هر دو موتور مرورگر، و CI. نتیجه و محدودیت‌ها ثبت شوند.
6. Veröffentlichung: تنها پس از تأیید مالک برای همان نسخه، دامنه‌های ثابت حفظ و نشانگر/هش/محافظت‌ها پس از انتشار بررسی شود. انتشار خودکار یا فعال‌سازی صندوق خصوصی از یک یافتهٔ Red Team انجام نمی‌شود.

## Bug-Eintrag / حداقل مشخصات هر خطا

- شناسه ثابت و یکتا، نسخه، برنامه، شدت و محدودهٔ اثر؛ تاریخ بررسی.
- مراحل بازتولید کوتاه، نتیجهٔ مشاهده‌شده، نتیجهٔ مورد انتظار، شاهد مستقل مصنوعی یا بررسی دقیق کد.
- کنترل منفی/مثبت برای جلوگیری از اصلاح بی‌مورد و معیار دقیق بستن خطا.
- وضعیت گردش کار و آزمون مستقل به‌طور جداگانه. اطلاعات حساب، رمز، نام یا متن واقعی زبان‌آموز، تصویر گزارش واقعی و فایل صوتی در فهرست QA ثبت نشوند. گزارش واقعی فقط از صندوق خصوصی موجود و پس از فعال‌سازی مالک مدیریت می‌شود.

## Betrieb / بهره‌برداری

پایش روزانهٔ از قبل موجود هر نوبت به سه نقش مستقل تقسیم می‌شود؛ فقط یافتهٔ تازه و مهم یا مانع مشخص گزارش شود. نتیجهٔ بدون تغییر، مزاحم کاربر نشود. بررسی علمی CEFR، اثربخشی آموزش و آزمون انسانی جدا از نقص‌های نرم‌افزاری هستند. Red Team مجاز به اجرای بار سنگین، حدس رمز، تغییر دادهٔ تولیدی، دسترسی به گزارش واقعی یا فعال‌سازی ارزیاب ابری نیست. ابزار مدیریتی باید مالک‌محور، مستقل از حساب‌های معلم و توسعه‌دهنده‌های عادی باشد.

## Wissenschaftliche Referenzen

[Vergleich der Forschungsfragen und Literatur](language-apps-redteam-research-2026-12-30.md). Die IDs S1–S10 sind methodische Bezüge, keine Belege für eine erfolgreich reparierte Software.

## Nachweis des Release-Kandidaten 2026.12.30.22 (30.12.2026)

Status aller E01–E20: **Kandidat korrigiert, Produktionsprüfung ausstehend**. Ein manueller Owner-Workflowstatus bleibt getrennt vom nachgewiesenen technischen Zustand. E08 darf erst nach finalem Live-Hashvergleich beider Domains geschlossen werden. Owner-Setup und private Inbox sind weiterhin nicht aktiviert.

| Fehlerpaket | Nachweis (synthetische Daten) |
|---|---|
| E01, E06, E07 | 19/19 Lifecycle-Tests, 80 Assertions; 2 isolierte Sprachvarianten im Edge-Browser unter StrictMode, inklusive Abbruch vor Mikrofonfreigabe. |
| E02, E03, E10–E13 | 165/165 gezielte englische Tests; ursprünglicher Lernertext und unbenoteter Zustand erhalten. |
| E04, E05, E09, E15, E16 | 111/111 gezielte deutsche Tests in drei Hilfesprachen; Mehrdeutigkeit bleibt Rückfrage, keine erzwungene Umdeutung. |
| E08 | 4/4 Hash- und Markertests; alte Proof-Datei bei gleicher Release-ID wird abgelehnt. Live-Prüfung nach der abschließenden Proof-Veröffentlichung noch offen. |
| E14 | 41/41 alter und neuer Cache-Tests; 2/2 lokale Browser-Upgrades mit erhaltenem synthetischen IndexedDB-/LocalStorage-Stand und Offline-Lektion. |
| E17–E19 | Versionierte Fragenbank, v1 bleibt unverändert; 16/16 Browser-Finalisierungen (v1/v2, Retry/Reload), 4/4 Tab-Konfliktprüfungen. |
| E20 | 4/4 Chromium/WebKit mit tatsächlicher lokaler UI-Löschung; eigene Quittung und Salt gelöscht, andere Sprache erhalten, keine ausgehenden Schreibzugriffe. |
| Owner-Panel | 4/4 isolierte Chromium/WebKit-Prüfungen; 4 tatsächliche anonyme Routenprüfungen (2 Redirects, 2 API-401). |

Integration: 853 Root-Tests, beide lokalen Builds, 234 gezielte Grammatik-Browserprüfungen und 240 weitere Grammatik-Kontrollen, 12 Überschriften, 4 PDF-/Notebook-Links, ohne Fehler. Linux-CI, [Lauf 52771613314](https://github.com/Hajimohammadi-KI/APPS_root_new/actions/runs/52771613314): alle drei Jobs erfolgreich, einschließlich 14.730 gemeinsamer Kerntests, TypeScript, Lint, beider Builds. Testumfang enthält Wiederholungen und ist keine Schätzung realer Fehlerquote.

RQ1/RQ2: [reproduzierbarer Vergleich](language-apps-redteam-research-2026-12-30.md) und Skript `scripts/compare-redteam-grammar-bundles.mjs`: 17/17 ausgewählte vorher nicht vollständig korrigierte Sätze repariert, 4/27 falsche Änderungen gesunder Kontrollen auf 0/27 reduziert, 2/2 deutsche Mehrdeutigkeiten geklärt. Gezielt ausgewählte Entwicklungsregressionen, keine unabhängige Validierung.

## Produktionsfreigabe .22 und Abschluss des Live-Nachweises (30.12.2026)

- Freigabe beider Apps durch die Eigentümerin, 15:49 Uhr MEZ. Beide ursprünglichen Produktionsdeployments READY (EN `dpl_EW5PgZv3f4kfm1fqQEYJm6PnUKFx`, DE `dpl_Amm3m5g93nPbMhDhjeAwU44TgDVZ`).
- 474 Grammatikprüfungen in isolierten Chromium/WebKit-Profilen, 12 Überschriften, 4 PDF-/Notebook-Links, 20 Dateihashes, 8 öffentliche Seiten und 6 anonyme Zugriffssperren erfolgreich; ausschließlich GET/HEAD und synthetische Sätze. Keine echten Lernerdaten angefasst.
- Aktualisierte Roadmap und Freigabenachweis: Git-Commit `cc0056ed17e7da466daf225b8aad88d2b6b1abf1`, 43/43 Tests. Abschließende Neuveröffentlichung derselben Release-ID: EN `dpl_CXqAdedAsEmtX5VMaBLUPTTZRubF`, DE `dpl_2M8zd1kexCQnEzZMEJWYEiUY24ZH`, beide READY und kanonischen Domains zugeordnet.
- **E08 live verifiziert**: `node scripts/verify-live-release-proof.mjs` meldete PASS für beide kanonischen Domains; Release-Marker und öffentliches Verbesserungsdokument bytegenau passend:
  - EN SHA-256 `80e8a32d4e424770d4479c99e415694413b4ca263dd5d1d487a4aa673271fdae`
  - DE SHA-256 `5db1d63c2dcae3581542c931560fed0e8d29c8622b1612b340e4f647ca31614a`
- Nach dem abschließenden Deployment erneut 20/20 Dateihashes, 8/8 öffentliche Routen, 6/6 Zugriffssperren und beide Release-Marker erfolgreich. Owner-Setup weiter verfügbar, Support-Postfach weiterhin inaktiv.
- E01–E20 sind im veröffentlichten Build technisch korrigiert; E08 ist zusätzlich exakt live nachgewiesen. Individuelle manuelle Review-Status im Owner-Panel bleiben getrennt. Keine Aussage über 99 % unbekannter Fehler, CEFR-Validität oder Lernwirksamkeit.

## Neue offene Befunde nach .22

[Nachprüfung .22: N01–N09](language-apps-redteam-followup-2026-12-30.22.md): 9 neue Fehlerpakete, 13 gezielte Auffälligkeiten, 56/56 korrekte Kontrollen unverändert. Noch nicht korrigiert oder veröffentlicht; keine Regression der abgeschlossenen E01–E20 behauptet.
## Nachweis Kandidat .23 – N01–N09

- Runtime-Commit `e85630be119d38a71725df72694b35c40dca408f` in GitHub bestätigt, noch nicht veröffentlicht. [Linux CI 52778496069](https://github.com/Hajimohammadi-KI/APPS_root_new/actions/runs/52778496069): drei Jobs erfolgreich, 15.016 gemeinsame Kerntests je Lauf, TypeScript, Lint, beide Builds.
- 153 neue EN- und 132 neue DE-Fokustests, 128 ergänzende Tests mit aktualisierter V2-Klassifikation, sechs Owner-API-Tests. Der erste vollständige lokale Kernlauf 15.016/15.016; zweiter lokaler Kernlauf und zusätzliche Root-Suite separat.
- Reproduzierbarer Entwicklungsvergleich 37/50 → 50/50 (26 EN und 24 DE, zwei DE-Ergebnisse als sprachlich richtige, kontextgerechte Hinweise); 56/56 Kontrollen unverändert, drei Hilfesprachen; Referenzmethoden Koyama et al. (2025) und Wang et al. (2026) in RQ-Dokumentation. Keine allgemeine Genauigkeit oder Lernwirksamkeit.
- Zwei lokale Builds; 390 gezielte Grammatikprüfungen, 210 Kontextprüfungen, 240 umfassende Grammatikprüfungen, 12 Überschriften, 4 Notebook-/PDF-Links, 2 synthetische Offline-Cache-Upgrades. Vier Panel-Prüfungen mit 29 Befunden, vier anonyme GET-Routenprüfungen (2 Redirects, 2 API-401).
- Alle N01–N09 im Kandidaten korrigiert, E08 früher live verifiziert. Workflowstatus bleibt manuell unabhängig; keine Daten aus echten Lernerkonten. Erst nach Freigabe und finalem Live-Hashvergleich beider Domains als veröffentlicht markieren.

- Abschliessende getrennte lokale Kernlaeufe: EN 15.016/15.016 und DE 15.016/15.016; Webtests 278/278 und 189/189. Root-Suite 853/853 (384.785 Assertions). Keine fehlgeschlagenen Tests in diesen Laeufen. Die zwei Builds und alle drei CI-Jobs waren bereits erfolgreich. Freigabe steht noch aus.

## Produktionsfreigabe .23 und Abschluss des Live-Nachweises (30.12.2026)

- Freigabe beider Apps durch die Eigentümerin, 16:54 Uhr MEZ. Beide ursprünglichen Produktionsdeployments READY (EN `dpl_9PHVvoPoFvhHQ8gYSFRTFvueKtzj`, DE `dpl_UvMVpHknfytpU38akeCSuGaTwQrk`).
- 840 Grammatikprüfungen in isolierten Chromium/WebKit-Profilen (390 + 210 + 240), 12 Überschriften, 4 PDF-/Notebook-Links, 20 Dateihashes, 8 öffentliche Seiten und 6 anonyme Zugriffssperren erfolgreich; ausschließlich GET/HEAD und synthetische Sätze. Keine echten Lernerdaten angefasst.
- Aktualisierte Roadmap und Freigabenachweis: Git-Commit `8d623e45f40032df573a5cd7bc4d29eee05300af`, 43/43 Tests. Abschließende Neuveröffentlichung derselben Release-ID: EN `dpl_7bphTd7sjoZpgUPpXUxAmKnqFDfj`, DE `dpl_8ocrVmBjrJv6x53rAw7ey3KWXNCW`, beide READY und kanonischen Domains zugeordnet.
- **Live-Nachweis bestätigt**: `node scripts/verify-live-release-proof.mjs` meldete PASS für beide kanonischen Domains; Release-Marker und öffentliches Verbesserungsdokument bytegenau passend:
  - EN SHA-256 `32155c9fa2843c679ad29e7439eea694c9421dd1ea478b2da704a6cb5f455a4c`
  - DE SHA-256 `2650b153ad2a3d796fb0d9f37748281fbc55e85bdf8675007eb87a41acb6f97e`
- Nach dem abschließenden Deployment erneut 20/20 Dateihashes, 8/8 öffentliche Routen, 6/6 Zugriffssperren und beide Release-Marker erfolgreich. Owner-Setup weiter verfügbar, Support-Postfach weiterhin inaktiv.
- N01–N09 im veröffentlichten Build technisch korrigiert (11 direkte Reparaturen, 2 kontextgerechte Hinweise); das Panel umfasst 29 Befunde. Individuelle manuelle Review-Status bleiben getrennt. Keine Aussage über 99 % unbekannter Fehler, CEFR-Validität oder Lernwirksamkeit.
