// Ausschließlich synthetische Fehlerbeispiele; keine Nutzerdaten oder Zugangsdaten.
export type WorkflowStatus =
  "open" | "in_progress" | "fix_pending_verification" | "resolved";
export type EvidenceKind =
  | "code_inspected"
  | "synthetic_reproduced"
  | "live_reproduced"
  | "candidate_fixed"
  | "live_verified";
export type RedTeamIssue = {
  id: string;
  priority: "P0" | "P1" | "P2" | "P3";
  app: "en" | "de" | "both";
  title: string;
  titleEn?: string;
  titleFa?: string;
  likelihood?: string;
  suggestion?: string;
  likelihoodFa?: string;
  suggestionFa?: string;
  evidenceFa?: string;
  expectedFa?: string;
  acceptanceFa?: string;
  evidenceKind: EvidenceKind;
  evidence: string;
  expected: string;
  acceptance: string;
};
export const workflowStatuses: readonly WorkflowStatus[] = [
  "open",
  "in_progress",
  "fix_pending_verification",
  "resolved",
];
export const redTeamIssues: readonly RedTeamIssue[] = [
  {
    id: "E01",
    titleEn: "Recording lifecycle",
    titleFa: "چرخهٔ ضبط",
    priority: "P0",
    app: "both",
    title: "Audioaufnahme: Gerätefreigabe und Lebenszyklus",
    evidenceKind: "candidate_fixed",
    evidence:
      "Teacher recorder: tracks may survive unmount or constructor failure; pending start can be triggered twice.",
    expected:
      "Only one active recording; all tracks stop on abandonment, failure and unmount.",
    acceptance:
      "Fake pending getUserMedia, navigate away before permission resolves, then resolve: all tracks stopped, no recording/upload. Fresh visit records normally. Assert constructor-failure cleanup and duplicate-start guard.",
    likelihood:
      "Conditional on recording/permission/abandonment; frequency unknown.",
    suggestion:
      "Ensure single active recorder, cancel pending start, stop all tracks on abandonment.",
    likelihoodFa:
      "مشروط به ضبط، خروج یا پایان دیرهنگام درخواست مجوز؛ فراوانی نامعلوم.",
    suggestionFa:
      "شروع بیش از یک ضبط را ممنوع و همهٔ trackها را هنگام خروج، شکست یا لغو متوقف کن.",
    evidenceFa:
      "در کد پنل معلم، track فقط در onstop بسته می‌شود؛ خروج پیش از پایان دریافت مجوز نیز باید پاک‌سازی شود.",
    expectedFa: "شروع هم‌زمان مجاز نیست؛ بعد از ترک صفحه هیچ ضبطی آغاز نشود.",
    acceptanceFa:
      "با stream مصنوعی، خروج قبل/بعد از مجوز، خطای constructor و کلیک دوباره آزمایش شود.",
  },
  {
    id: "E02",
    titleEn: "Incomplete agreement",
    titleFa: "تطابق ناقص",
    priority: "P1",
    app: "en",
    title: "Unvollständige Kongruenzkorrektur",
    evidenceKind: "candidate_fixed",
    evidence:
      "Synthetic: My neighbours enjoys gardening and I has a balcony. / Most of my colleagues has lunch at noon.",
    expected:
      "My neighbours enjoy gardening and I have a balcony. / Most of my colleagues have lunch at noon.",
    acceptance:
      "Both browser checks: fix all applicable agreement errors; preserve matching correct controls and meaning.",
    likelihood: "4/4 observed case executions; real-writing rate unknown.",
    suggestion:
      "Read subject of each coordinated or quantifier-led clause; combine independent edits.",
    likelihoodFa: "۴/۴ اجرای نمونه در دو مرورگر؛ فراوانی واقعی نامعلوم.",
    suggestionFa:
      "فاعل هر بند و گروه partitive را درست شناسایی کن و همهٔ ویرایش‌های لازم را ترکیب کن.",
    evidenceFa:
      "جملهٔ اول فقط has→have را اصلاح کرد، دومی بدون راهنما ماند. My neighbours enjoys gardening and I has a balcony. / Most of my colleagues has lunch at noon.",
    expectedFa:
      "My neighbours enjoy gardening and I have a balcony. / Most of my colleagues have lunch at noon.",
    acceptanceFa:
      "نمونه‌های صحیح و غلطِ مفرد/جمع و بند مستقل در هر دو مرورگر؛ هیچ تغییر معنی یا اصلاح ناقص.",
  },
  {
    id: "E03",
    titleEn: "Count and mass nouns",
    titleFa: "اسم‌های شمارشی و غیرشمارشی",
    priority: "P1",
    app: "en",
    title: "Zählbare und nicht zählbare Nomen",
    evidenceKind: "candidate_fixed",
    evidence:
      "Synthetic: There were much people in the hall. / I bought two furniture from the shop.",
    expected:
      "There were many people in the hall. / I bought two pieces of furniture from the shop.",
    acceptance:
      "Correct or give explicit accurate guidance in both browsers; preserve grammatical controls.",
    likelihood: "4/4 case executions; occurrence frequency unknown.",
    suggestion:
      "Recognize count/mass noun context and quantifier/number agreement.",
    likelihoodFa: "۴/۴ اجرای نمونه در دو مرورگر؛ فراوانی واقعی نامعلوم.",
    suggestionFa:
      "قاعدهٔ much/many و عدد همراه اسم ناشمارش‌پذیر را با بافت بررسی کن.",
    evidenceFa:
      "There were much people in the hall. / I bought two furniture from the shop. بدون راهنما.",
    expectedFa:
      "There were many people in the hall. / I bought two pieces of furniture from the shop.",
    acceptanceFa:
      "کنترل اسم‌های شمارش‌پذیر، ناشمارش‌پذیر و دوکاربردی، بدون تغییر متن درست.",
  },
  {
    id: "E04",
    titleEn: "Dative adjective endings",
    titleFa: "پسوند صفت داتیو",
    priority: "P1",
    app: "de",
    title: "Adjektivendungen im Dativ",
    evidenceKind: "candidate_fixed",
    evidence:
      "Synthetisch: Ich helfe einem alte Mann. / Ich danke dem nette Verkäufer.",
    expected: "Ich helfe einem alten Mann. / Ich danke dem netten Verkäufer.",
    acceptance:
      "Korrekte Dativendungen in beiden Browsern; richtige Kontrollsätze unverändert.",
    likelihood: "4/4 case executions; occurrence frequency unknown.",
    suggestion:
      "Check declension of article and adjective jointly with dative gender and number.",
    likelihoodFa: "۴/۴ اجرای نمونه؛ نرخ واقعی نامعلوم.",
    suggestionFa: "حالت، جنس، حرف تعریف و پایان صفت را همزمان بررسی کن.",
    evidenceFa:
      "Ich helfe einem alte Mann. / Ich danke dem nette Verkäufer. بدون راهنما.",
    expectedFa: "Ich helfe einem alten Mann. / Ich danke dem netten Verkäufer.",
    acceptanceFa:
      "ماتریس حالت و جنس و جمع همراه با موارد صحیح؛ بدون تغییر معنی.",
  },
  {
    id: "E05",
    titleEn: "Ambiguous recipient",
    titleFa: "گیرندهٔ مبهم",
    priority: "P1",
    app: "de",
    title: "Mehrdeutiger Empfänger im Dativ",
    evidenceKind: "candidate_fixed",
    evidence: "Synthetisch: Der Chef erklärt den Mitarbeiter die neue Regel.",
    expected:
      "Nicht raten: Singular dem Mitarbeiter oder Plural den Mitarbeitern klären.",
    acceptance:
      "Mehrdeutigkeit erkennen, beide Lesarten erklären und keine ungesicherte Bedeutungsänderung vorschlagen.",
    likelihood: "2/2 case executions; occurrence frequency unknown.",
    suggestion:
      "Ask about recipient number when ambiguous and explain both dative possibilities.",
    likelihoodFa: "۲/۲ اجرا؛ احتمال در نوشتهٔ واقعی نامعلوم.",
    suggestionFa:
      "اگر تعداد گیرنده مبهم است سؤال بپرس؛ فعل داتیودار را توضیح بده.",
    evidenceFa:
      "Der Chef erklärt den Mitarbeiter die neue Regel. بدون پیشنهاد یا سؤال.",
    expectedFa: "Singular: dem Mitarbeiter / Plural: den Mitarbeitern.",
    acceptanceFa: "کنترل گیرندهٔ روشن و مبهم؛ بدون جابه‌جایی معنا یا تعداد.",
  },
  {
    id: "E06",
    titleEn: "Microphone error feedback",
    titleFa: "خطای میکروفون",
    priority: "P1",
    app: "both",
    title: "Fehlermeldung bei Mikrofonzugriff",
    evidenceKind: "candidate_fixed",
    evidence:
      "Teacher microphone rejection, missing media API or start failure did not have reliable visible feedback.",
    expected:
      "Localized error feedback; no false recording state; retry possible.",
    acceptance:
      "Test mocked denied permission, absent API and failed start for both applications; no real microphone required.",
    likelihood:
      "Conditional on denied permission or media API failure; actual rate unknown.",
    suggestion:
      "Catch permission/start errors and preserve draft; show retry with correct status.",
    likelihoodFa: "مشروط به رد مجوز/نبود API/خطای شروع؛ نرخ واقعی نامعلوم.",
    suggestionFa:
      "خطاها را گرفته، پیش‌نویس را حفظ و پیام و گزینهٔ تلاش دوباره نمایش بده.",
    evidenceFa: "منبع کد: getUserMedia و MediaRecorder بدون catch مناسب.",
    expectedFa: "وضعیت ضبط غلط نمایش داده نشود و خطا واضح باشد.",
    acceptanceFa: "سه سناریوی مصنوعی مجوز ردشده، نبود API و خطای آغاز.",
  },
  {
    id: "E07",
    titleEn: "Audio loading stuck",
    titleFa: "گیرکردن بارگذاری صوت",
    priority: "P1",
    app: "both",
    title: "Audio-Wiedergabe bleibt im Ladezustand",
    evidenceKind: "candidate_fixed",
    evidence:
      "HumanAudioPlayer: rejected getTeacherAudio can leave loading active.",
    expected: "Clear loading on rejection, show error, permit recovery.",
    acceptance:
      "Reject mocked audio retrieval; assert loading cleared and retry succeeds in both apps.",
    likelihood: "Conditional on IndexedDB rejection; actual rate unknown.",
    suggestion:
      "Catch getTeacherAudio rejection and clear loading, preserve source data.",
    likelihoodFa: "مشروط به رد شدن خواندن حافظه؛ نرخ واقعی نامعلوم.",
    suggestionFa: "catch/finally ایمن، پیام خواندن ناموفق و امکان تلاش دوباره.",
    evidenceFa:
      "getTeacherAudio می‌تواند رد شود ولی HumanAudioPlayer فقط then دارد.",
    expectedFa: "بارگذاری معلق نباشد و فایل اصلی حذف نشود.",
    acceptanceFa: "آزمون خطای خواندن، فایل غایب و خروج هنگام loading.",
  },
  {
    id: "E08",
    titleEn: "Outdated QA report",
    titleFa: "گزارش قدیمی",
    priority: "P2",
    app: "both",
    title: "Veröffentlichte QA-Nachweisdatei ist veraltet",
    evidenceKind: "live_verified",
    evidence:
      "Public improvements.html hash differs from proof commit: 145 versus 151 verified, 35 versus 29 open.",
    expected:
      "Published report and exact release proof match; public table states actual verified status.",
    acceptance:
      "After authorized coordinated deployment, check both served hashes and displayed counts against committed proof.",
    likelihood:
      "2/2 domains confirmed; persists until coordinated publication.",
    suggestion:
      "Publish a matching evidence snapshot after approval; verify both hashes.",
    likelihoodFa: "۲/۲ دامنه تأیید شد؛ تا انتشار هماهنگ رودمپ پابرجاست.",
    suggestionFa: "فایل رودمپ نهایی را در انتشار هماهنگ تأییدشده همگام کن.",
    evidenceFa:
      "improvements.html عمومی: ۱۴۵ اصلاح و ۳۵ باز؛ Git نهایی ۱۵۱ اصلاح و ۲۹ باز.",
    expectedFa: "هش هر دو صفحه و شمار شواهد با نسخهٔ نهایی یکسان.",
    acceptanceFa: "پس از انتشار مجاز، کنترل هش و وضعیت؛ محتوای خصوصی محفوظ.",
  },
  {
    id: "E09",
    priority: "P0",
    app: "de",
    title: "Lokale Präpositionalgruppe wird falsch umgedeutet",
    titleEn: "Locative phrase incorrectly rewritten",
    titleFa: "تغییر معنای جملهٔ صحیح با sich freuen",
    evidenceKind: "candidate_fixed",
    evidence:
      "Valid locative auf dem Fest / auf der Reise was changed to accusative, even though the actual complement is über den Kuchen / die Musik / jeden Sonnentag. Three examples reproduced in both browsers.",
    expected:
      "Keep the locative dative adjunct; correct only a clear freuen auf complement and ask in genuine ambiguity.",
    acceptance:
      "Three valid examples unchanged in both engines; genuine future complement and clear error controls remain correct.",
    likelihood: "6/6 test executions; exposure in free writing unknown.",
    suggestion:
      "Require syntactic/semantic evidence: distinguish locative adjunct from governed auf-object.",
    likelihoodFa: "وقوع در ۶/۶ اجرای نمونه؛ نرخ وقوع در نوشتهٔ واقعی نامعلوم.",
    suggestionFa:
      "قید مکان را از متمم فعل freuen auf جدا کن؛ در ابهام سؤال بپرس.",
    evidenceFa:
      "سه جملهٔ درستِ دارای قید مکان، به‌اشتباه از داتیو به آکوزاتیو تغییر کردند. نتیجه در هر دو مرورگر یکسان بود. | Ich freue mich auf dem Fest über den Kuchen. → Ich freue mich auf das Fest über den Kuchen. / Wir freuen uns auf dem Fest über die Musik. → Wir freuen uns auf das Fest über die Musik. / Ich freue mich auf der Reise über jeden Sonnentag. → Ich freue mich auf die Reise über jeden Sonnentag.",
    expectedFa: "Keep the original. / Keep the original. / Keep the original.",
    acceptanceFa: "سه جملهٔ معتبر بدون تغییر؛ کنترل موارد قطعی و موارد مبهم.",
  },
  {
    id: "E10",
    priority: "P0",
    app: "en",
    title: "Vergleichendes like wird zum finiten Verb",
    titleEn: "Comparative like changed to a finite verb",
    titleFa: "تبدیل like مقایسه‌ای به فعل و ساخت جملهٔ غلط",
    evidenceKind: "candidate_fixed",
    evidence:
      "The student like me struggles with math. was rewritten to The student likes me struggles with math. Similar patterns reproduce in both engines.",
    expected:
      "Preserve comparative phrase and the actual finite predicate; do not generate two finite verbs without a connector.",
    acceptance:
      "Valid restrictive and parenthetical comparisons unchanged (or punctuation-only when needed), ordinary likes controls retained.",
    likelihood:
      "Strong minimal example verified Chromium; analogous examples both browsers; population rate unknown.",
    suggestion:
      "Fence subject-agreement correction when like is a preposition before a following finite/modal predicate.",
    likelihoodFa:
      "نمونهٔ حداقلی در Chromium، نمونه‌های مشابه در هر دو مرورگر؛ فراوانی واقعی نامعلوم.",
    suggestionFa:
      "نقش like: حرف اضافه یا فعل صرف‌شده را با ساختار بند تشخیص بده.",
    evidenceFa:
      "تصحیح like به likes یک جملهٔ دارای فعل اصلی را با دو فعل صرف‌شده غلط می‌کند. | The student like me struggles with math. → The student likes me struggles with math. / My sister like yours can handle it. → My sister likes yours can handle it.",
    expectedFa:
      "Keep original. / My sister, like yours, can handle it. (punctuation, if appropriate)",
    acceptanceFa:
      "نمونه‌های مقایسه‌ای حفظ شوند؛ My sister likes yours. همچنان معتبر.",
  },
  {
    id: "E11",
    priority: "P1",
    app: "en",
    title: "Zeitfehler bleibt nach Kommakorrektur bestehen",
    titleEn: "Tense error remains after punctuation repair",
    titleFa: "اصلاح ناقص زمان فعل در جملهٔ when",
    evidenceKind: "candidate_fixed",
    evidence: "When I arrived she has left. receives only a comma.",
    expected:
      "If departure precedes arrival use past perfect, or ask for timeline; do not present incomplete revision as fully corrected.",
    acceptance:
      "Explicit temporal context yields correct tense/hint and correct controls stay unchanged.",
    likelihood: "2/2 browser reproductions; occurrence in user texts unknown.",
    suggestion:
      "Re-evaluate after punctuation edits, and identify temporal relation before offering tense correction.",
    likelihoodFa: "۲/۲ نمونهٔ مرورگری؛ فراوانی واقعی نامعلوم.",
    suggestionFa:
      "بعد از اصلاح نشانه‌گذاری، زمان و رابطهٔ وقایع را نیز بررسی کن.",
    evidenceFa:
      "تنها ویرگول اضافه شد و has left ناسازگار با زمان گذشته باقی ماند. | When I arrived she has left. → When I arrived, she has left.",
    expectedFa: "When I arrived, she had left. (if already gone)",
    acceptanceFa:
      "در بافت زمانی روشن اصلاح یا راهنمای مناسب و حفظ جمله‌های درست.",
  },
  {
    id: "E12",
    priority: "P1",
    app: "en",
    title: "Drei Satzstrukturen bleiben ohne Hinweis",
    titleEn: "Three clause structures receive no guidance",
    titleFa: "سکوت در سؤال غیرمستقیم، موصولی و شرطی",
    evidenceKind: "candidate_fixed",
    evidence:
      "Three clear synthetic errors: embedded inversion, relative-clause agreement and ordinary first conditional, zero feedback in both browsers.",
    expected:
      "Offer structure-specific feedback in clear context; retain ungraded open verdict and valid alternative controls.",
    acceptance:
      "For each structure at least 12 independently written errors and correct counterparts; no wrong feedback on valid readings.",
    likelihood: "6/6 case executions across two browsers; exposure unknown.",
    suggestion:
      "Add bounded context rules using finite predicate and clause boundaries; ask when interpretation is ambiguous.",
    likelihoodFa: "۶/۶ اجرای نمونه؛ فراوانی واقعی نامعلوم.",
    suggestionFa: "قواعد محدود و قابل آزمون برای مرز و فعل هر بند اضافه کن.",
    evidenceFa:
      "خطای ترتیب سؤال غیرمستقیم، مطابقت موصولی و شرطی اول شناسایی نشد. | I don't know how long has he been living here. → No guidance / The person who live next door is friendly. → No guidance / If I will see him, I will tell him. → No guidance",
    expectedFa:
      "I don't know how long he has been living here. / The person who lives next door is friendly. / If I see him, I will tell him. (ordinary first conditional)",
    acceptanceFa:
      "برای هر ساختار نمونه‌های مستقل غلط و درست آزموده و معنای معتبر محفوظ.",
  },
  {
    id: "E13",
    priority: "P1",
    app: "en",
    title: "Fehlerhafte Vergleichsformen ohne Hinweis",
    titleEn: "Comparative and superlative defects missed",
    titleFa: "سکوت در تساوی و صفت عالی دوگانه",
    evidenceKind: "candidate_fixed",
    evidence:
      "As tall like and most easiest received zero feedback in both browsers.",
    expected:
      "Correct equality connector and double superlative, preserving legitimate emphasis/variant contexts.",
    acceptance:
      "At least 20 mixed comparative controls; no rewrite of valid as ... as or easiest.",
    likelihood: "4/4 case executions; user frequency unknown.",
    suggestion: "Explicit grammatical pattern and context guards.",
    likelihoodFa: "۴/۴ اجرای نمونه در دو مرورگر؛ نرخ واقعی نامعلوم.",
    suggestionFa: "قاعدهٔ as … as و منع صفت عالی دوگانه با کنترل بافت.",
    evidenceFa:
      "دو ساختار مقایسه‌ای و عالی غلط بدون پیشنهاد ماندند. | She is as tall like her brother. → No guidance / This is the most easiest question. → No guidance",
    expectedFa:
      "She is as tall as her brother. / This is the easiest question.",
    acceptanceFa: "حداقل ۲۰ مثال ترکیبی همراه کنترل‌های صحیح.",
  },
  {
    id: "E14",
    priority: "P1",
    app: "both",
    title: "PWA-Erstinstallation während Freigabe vermischt Versionen",
    titleEn: "PWA fresh install can mix release versions",
    titleFa: "اختلاط کش نسخه‌ها هنگام نصب هم‌زمان با انتشار",
    evidenceKind: "candidate_fixed",
    evidence:
      "Exact .21 service workers simulated release marker .22 and new HTML/assets during installApp(false): ready true, markerFetches 0, new assets cached under .21; both languages.",
    expected:
      "Verify release identity before and after fresh install, stage atomically, never report ready for a mismatched release.",
    acceptance:
      "Mock deployment race before/during/after fetch; prior valid cache untouched, mismatched install fails closed, stable install passes in both apps.",
    likelihood:
      "2/2 synthetic workers; conditional on deployment/install overlap, real probability unknown.",
    suggestion:
      "Use verified staging cache and final marker comparison, then promote, including restore path.",
    likelihoodFa:
      "۲/۲ شبیه‌سازی؛ فقط هنگام هم‌زمانی نصب و انتشار محتمل است، نرخ واقعی نامعلوم.",
    suggestionFa:
      "پیش و پس از دریافت فایل‌ها marker را چک کن؛ کش مرحله‌ای جدا و ارتقای اتمی.",
    evidenceFa:
      "در شبیه‌سازی، worker نسخهٔ .21 فایل‌های .22 را گرفت و اشتباهاً آماده اعلام کرد.",
    expectedFa:
      "پیش و پس از دریافت فایل‌ها marker را چک کن؛ کش مرحله‌ای جدا و ارتقای اتمی.",
    acceptanceFa:
      "شبیه‌سازی انتشار در سه نقطه؛ کش معتبر قبلی دست‌نخورده، نصب ناسازگار رد شود.",
  },
  {
    id: "E15",
    priority: "P1",
    app: "de",
    title: "Perfekt-Partizip wird nicht erkannt",
    titleEn: "Missing Perfekt participle correction",
    titleFa: "تشخیص‌ندادن Partizip II در Perfekt",
    evidenceKind: "candidate_fixed",
    evidence:
      "Ich habe den Mann gestern sehen. gives null correction/hint, points 0 in Chromium and WebKit.",
    expected:
      "Ich habe den Mann gestern gesehen. or meaningful hint when context uncertain.",
    acceptance:
      "Wrong form guided correctly, corrected and positive controls unchanged, free writing remains not_assessed.",
    likelihood: "2/2 browsers; frequency in real writing unknown.",
    suggestion:
      "Recognize unambiguous auxiliary habe + infinitive instead of participle; protect genuine double-infinitive constructions.",
    likelihoodFa: "۲/۲ مرورگر؛ نرخ واقعی نامعلوم.",
    suggestionFa:
      "habe و فعل مصدر را در ساختار روشن Perfekt تشخیص بده؛ کاربرد معتبر مصدر دوگانه را حفظ کن.",
    evidenceFa:
      "فعل اصلی به شکل مصدر باقی مانده، اما هیچ اصلاح یا راهنمایی داده نشد. | Ich habe den Mann gestern sehen. → No guidance",
    expectedFa: "Ich habe den Mann gestern gesehen.",
    acceptanceFa: "اصلاح یا راهنمای صحیح و حفظ کنترل‌های واقعی.",
  },
  {
    id: "E16",
    priority: "P1",
    app: "de",
    title: "Dativartikel nach geben bleibt falsch",
    titleEn: "Missing dative article after geben",
    titleFa: "تشخیص‌ندادن داتیو روشن بعد از geben",
    evidenceKind: "candidate_fixed",
    evidence:
      "Er gibt der Kind ein Buch. yields no correction or hint, both browsers.",
    expected: "Er gibt dem Kind ein Buch.",
    acceptance:
      "Fix clear neuter dative recipient; valid dem Kind and alternative word order untouched, retain not_assessed.",
    likelihood: "2/2 browsers; frequency unknown.",
    suggestion:
      "Model recipient role and article gender/case jointly; do not swap subject/object.",
    likelihoodFa: "۲/۲ مرورگر؛ فراوانی واقعی نامعلوم.",
    suggestionFa: "گیرنده، جنس اسم و حالت داتیو همزمان بررسی شوند.",
    evidenceFa:
      "der Kind با وجود گیرندهٔ روشن جمله نامعتبر است؛ برنامه سکوت کرد. | Er gibt der Kind ein Buch. → No guidance",
    expectedFa: "Er gibt dem Kind ein Buch.",
    acceptanceFa: "dem Kind و ترتیب معتبر جمله بی‌تغییر.",
  },
  {
    id: "E17",
    priority: "P1",
    app: "de",
    title: "A2-Einstufungsfrage hat nicht genug Kontext",
    titleEn: "A2 placement item lacks visitor category",
    titleFa: "سؤال A2 تعیین سطح با اطلاعات ناکافی",
    evidenceKind: "candidate_fixed",
    evidence:
      "Museum question: admission free Tuesdays; students pay 4 euros other days; asks Wednesday price for unspecified visitor, key only 4 euros.",
    expected:
      "Specify that visitor is a student, or give all visitor prices; unique answer must follow context.",
    acceptance:
      "Reword and validate item with independent reviewers; synthetic test selects the only supported answer. Preserve prior history/assessment version.",
    likelihood:
      "Conditional on adaptive selection; question-bank reviewed, no real learner frequency.",
    suggestion:
      "Clarify visitor category and publish a new assessment version for comparable histories.",
    likelihoodFa:
      "در صورت انتخاب همین سؤال؛ احتمال انتخاب و اثر واقعی روی کاربران نامعلوم.",
    suggestionFa:
      "مشخص کن بازدیدکننده دانشجو است یا قیمت گروه‌های دیگر را بده.",
    evidenceFa:
      "سؤال هزینهٔ چهارشنبه را برای بازدیدکنندهٔ نامشخص می‌پرسد، درحالی‌که فقط قیمت دانشجو معلوم است. | Was kostet der Besuch am Mittwoch? → Key: 4 Euro, student not specified",
    expectedFa: "Was bezahlt eine Studentin am Mittwoch?",
    acceptanceFa:
      "تنها پاسخ درست با اطلاعات متن قابل استنتاج باشد؛ تاریخچه و نسخهٔ آزمون محفوظ.",
  },
  {
    id: "E18",
    priority: "P2",
    app: "de",
    title: "Wortverbindung falsch als Grammatik eingeordnet",
    titleEn: "Lexical collocation misclassified as grammar",
    titleFa: "رده‌بندی نادرست سؤال C2 واژگان به‌عنوان گرامر",
    evidenceKind: "candidate_fixed",
    evidence:
      "Der Vorschlag ___ auf einhellige Ablehnung. tests a lexical collocation; options erhob/stieß/räumte are conjugated forms, but item skill grammar.",
    expected:
      "Label as vocabulary or substitute a real syntax item; keep balanced domain representation.",
    acceptance:
      "Independent item review and skill allocation test, new assessment version, no retroactive re-scoring.",
    likelihood:
      "Conditional on C2 item selection; impact on aggregate level not measured.",
    suggestion: "Reclassify based on actual construct; check domain balance.",
    likelihoodFa:
      "در صورت انتخاب سؤال C2؛ میزان اثر روی نمرهٔ نهایی بررسی نشده.",
    suggestionFa: "رده‌بندی واژگان یا جایگزینی با سؤال واقعی ساختار نحوی.",
    evidenceFa:
      "سؤال عبارت ثابت، توانایی واژگانی را می‌سنجد ولی در ستون گرامر شمارش می‌شود.",
    expectedFa: "رده‌بندی واژگان یا جایگزینی با سؤال واقعی ساختار نحوی.",
    acceptanceFa: "تعادل مهارت‌ها و حفظ تاریخچهٔ قبلی.",
  },
  {
    id: "E19",
    priority: "P1",
    app: "en",
    title: "Mehrdeutige B2-Einstufungsfrage verändert Ergebnis",
    titleEn: "Ambiguous B2 placement item changes estimated result",
    titleFa: "سؤال مبهم تعیین سطح انگلیسی نتیجه را عوض می‌کند",
    evidenceKind: "candidate_fixed",
    evidence:
      "B2 proposal ___ need for repeated manual checks: eliminate/give rise to/exaggerate plausible without context, only eliminate accepted. Deterministic paired 28-item replay: same other answers, valid alternative shifts B2 5/6→4/6, C2→mixed/null. Other ambiguous vocabulary prompts noted.",
    expected:
      "Make context require exactly one answer; if multiple valid answers remain, accept them or remove item.",
    acceptance:
      "Paired replay no arbitrary result change; independent item review of full bank, maintain assessment versions.",
    likelihood:
      "1/1 paired synthetic replay; conditional on selected item, population probability unknown.",
    suggestion:
      "Add explicit context to B2 prompt; review all distractors for unique meaning.",
    likelihoodFa:
      "۱/۱ مقایسهٔ جفتی مصنوعی؛ در صورت انتخاب سؤال مرتبط، اثر ممکن است؛ نرخ واقعی نامعلوم.",
    suggestionFa:
      "معنی مورد نظر را با بافت صریح محدود کن و همهٔ گزینه‌های بانک را داوری کن.",
    evidenceFa:
      "در تکرار آزمون ۲۸سؤالی، فقط انتخاب یک گزینهٔ معتبر باعث تغییر سطح C2 به نامشخص شد. | The proposal would ___ the need for repeated manual checks. → Only eliminate is keyed; give rise to can also fit / She was nervous about the talk, but her colleague ___ her. → encouraged/replaced both coherent / The report did not explicitly accuse anyone, but its wording was ___. → Multiple plausible descriptions",
    expectedFa:
      "The proposed automation would make repeated manual checks unnecessary. It would ___ the need for them. / Context must uniquely support the keyed verb. / Add context uniquely supporting intended wording.",
    acceptanceFa:
      "در آزمون جفتی، نتیجه فقط از خطای واقعی تغییر کند؛ نسخه‌های آزمون قابل تفکیک باشند.",
  },
  {
    id: "E20",
    priority: "P0",
    app: "both",
    title: "Lokale Gesamtlöschung lässt Support-Belege zurück",
    titleEn: "Delete all data leaves support receipt and salt",
    titleFa: "باقی ماندن دادهٔ خصوصی بعد از حذف همه اطلاعات",
    evidenceKind: "candidate_fixed",
    evidence:
      "Settings promises sent-comment receipt deletion, but deleteCompleteLearnerData excludes automaticity:support-inbox:v1:{lang} and :salt. Both exact app VM copies: progress removed, synthetic receipt with token/reply and salt retained.",
    expected:
      "Remove the specified local receipt and salt when explicit local deletion is confirmed; warn about withdrawal first. Do not silently delete remote report.",
    acceptance:
      "Synthetic receipt/token/reply and salt erased on both apps while cross-language data retained as designed; remote report unchanged; no active receipt exported.",
    likelihood:
      "2/2 exact package simulations; requires local receipt, current production intake disabled; actual occurrence unknown.",
    suggestion:
      "Extend scoped local erasure and explain separation of local receipt vs remote report.",
    likelihoodFa:
      "۲/۲ شبیه‌سازی؛ مشروط به وجود رسید؛ صندوق واقعی هنوز غیرفعال است، نرخ واقعی نامعلوم.",
    suggestionFa:
      "حذف محلی کامل و هشدار: قبل از پاک کردن رسید، در صورت تمایل گزارش آنلاین را پس بگیر؛ گزارش سرور خودکار حذف نشود.",
    evidenceFa:
      "با حذف همه اطلاعات، رسید خصوصی و salt گزارش باقی ماندند؛ خلاف توضیح صفحهٔ تنظیمات.",
    expectedFa:
      "حذف محلی کامل و هشدار: قبل از پاک کردن رسید، در صورت تمایل گزارش آنلاین را پس بگیر؛ گزارش سرور خودکار حذف نشود.",
    acceptanceFa:
      "با رسید و توکن ساختگی هر دو اپ حذف محلی کامل، دادهٔ زبان دیگر و گزارش سرور محفوظ.",
  },
  {
    id: "N01",
    priority: "P0",
    app: "en",
    title: "Falscher Vorschlag bei insist",
    titleEn: "Incorrect correction: insist",
    titleFa: "پیشنهاد غلط insist",
    evidenceKind: "candidate_fixed",
    evidence: "He insisted to pay for dinner. → He insisted on pay for dinner.",
    expected: "He insisted on paying for dinner.",
    acceptance:
      "Exact synthetic case(s), correct minimal pairs, ambiguity controls and three help languages; original preserved, no grade.",
    likelihood:
      "Reproduced in all three help languages; real occurrence frequency unknown.",
    suggestion: "Inspect gerund after insist on; preserve valid that-clause.",
    likelihoodFa:
      "در هر سه زبان راهنما بازتولید شد؛ فراوانی واقعی نامعلوم است.",
    suggestionFa: "الگوی insist on + gerund؛ حفظ that-clause.",
    evidenceFa: "پیشنهاد on pay غلط است.",
    expectedFa: "He insisted on paying for dinner.",
    acceptanceFa:
      "نمونهٔ دقیق، جمله‌های سالم هم‌ساخت، کنترل ابهام و هر سه زبان راهنما؛ حفظ متن و بدون نمره.",
  },
  {
    id: "N02",
    priority: "P1",
    app: "en",
    title: "Verbkomplement prevent",
    titleEn: "Prevent complement",
    titleFa: "متمم فعل prevent",
    evidenceKind: "candidate_fixed",
    evidence: "He prevented me to leave. – no feedback.",
    expected: "He prevented me from leaving.",
    acceptance:
      "Exact synthetic case(s), correct minimal pairs, ambiguity controls and three help languages; original preserved, no grade.",
    likelihood:
      "Reproduced in all three help languages; real occurrence frequency unknown.",
    suggestion: "Match the complete complement and keep valid alternatives.",
    likelihoodFa:
      "در هر سه زبان راهنما بازتولید شد؛ فراوانی واقعی نامعلوم است.",
    suggestionFa: "متمم کامل prevent from + gerund؛ حفظ جایگزین‌های معتبر.",
    evidenceFa: "نمونه بدون بازخورد ماند.",
    expectedFa: "He prevented me from leaving.",
    acceptanceFa:
      "نمونهٔ دقیق، جمله‌های سالم هم‌ساخت، کنترل ابهام و هر سه زبان راهنما؛ حفظ متن و بدون نمره.",
  },
  {
    id: "N03",
    priority: "P1",
    app: "en",
    title: "Kongruenz bei Quantoren und Zahlen",
    titleEn: "Quantifier and numeral agreement",
    titleFa: "تطابق فعل با کمیت و عدد",
    evidenceKind: "candidate_fixed",
    evidence:
      "All the students has finished. / The two boxes is heavy. – no feedback.",
    expected: "All the students have finished. / The two boxes are heavy.",
    acceptance:
      "Exact synthetic case(s), correct minimal pairs, ambiguity controls and three help languages; original preserved, no grade.",
    likelihood:
      "Reproduced in all three help languages; real occurrence frequency unknown.",
    suggestion:
      "Identify subject number; preserve singular and plural controls.",
    likelihoodFa:
      "در هر سه زبان راهنما بازتولید شد؛ فراوانی واقعی نامعلوم است.",
    suggestionFa: "تشخیص تعداد فاعل و کنترل جمله‌های سالم.",
    evidenceFa: "هر دو جمله بدون بازخورد ماندند.",
    expectedFa: "All the students have finished. / The two boxes are heavy.",
    acceptanceFa:
      "نمونهٔ دقیق، جمله‌های سالم هم‌ساخت، کنترل ابهام و هر سه زبان راهنما؛ حفظ متن و بدون نمره.",
  },
  {
    id: "N04",
    priority: "P1",
    app: "de",
    title: "Relativpronomen",
    titleEn: "Relative pronoun",
    titleFa: "ضمیر موصولی",
    evidenceKind: "candidate_fixed",
    evidence:
      "Das ist der Mann, den mir geholfen hat. / Das ist die Frau, der gestern angekommen ist. – no feedback.",
    expected: "… der mir geholfen hat. / … die gestern angekommen ist.",
    acceptance:
      "Exact synthetic case(s), correct minimal pairs, ambiguity controls and three help languages; original preserved, no grade.",
    likelihood:
      "Reproduced in all three help languages; real occurrence frequency unknown.",
    suggestion:
      "Check relativizer gender, number and syntactic role; preserve dative/accusative.",
    likelihoodFa:
      "در هر سه زبان راهنما بازتولید شد؛ فراوانی واقعی نامعلوم است.",
    suggestionFa: "تشخیص جنس، تعداد و نقش نحوی؛ حفاظت از حالت درست.",
    evidenceFa: "ضمیر موصولی در دو جمله اصلاح نشد.",
    expectedFa: "… der mir geholfen hat. / … die gestern angekommen ist.",
    acceptanceFa:
      "نمونهٔ دقیق، جمله‌های سالم هم‌ساخت، کنترل ابهام و هر سه زبان راهنما؛ حفظ متن و بدون نمره.",
  },
  {
    id: "N05",
    priority: "P1",
    app: "de",
    title: "Dativ-Nominalphrasen",
    titleEn: "Dative noun phrase",
    titleFa: "گروه اسمی داتیو",
    evidenceKind: "candidate_fixed",
    evidence:
      "Sie hilft den alte Frau. / Sie gab der kleinen Kind einen Stift. – no feedback.",
    expected:
      "Sie hilft der alten Frau. / Sie gab dem kleinen Kind einen Stift.",
    acceptance:
      "Exact synthetic case(s), correct minimal pairs, ambiguity controls and three help languages; original preserved, no grade.",
    likelihood:
      "Reproduced in all three help languages; real occurrence frequency unknown.",
    suggestion:
      "Repair all agreement features together; do not make a partial repair.",
    likelihoodFa:
      "در هر سه زبان راهنما بازتولید شد؛ فراوانی واقعی نامعلوم است.",
    suggestionFa: "اصلاح هم‌زمان ویژگی‌های صرف و جلوگیری از اصلاح ناقص.",
    evidenceFa: "حرف تعریف و صرف صفت داتیو اصلاح نشد.",
    expectedFa:
      "Sie hilft der alten Frau. / Sie gab dem kleinen Kind einen Stift.",
    acceptanceFa:
      "نمونهٔ دقیق، جمله‌های سالم هم‌ساخت، کنترل ابهام و هر سه زبان راهنما؛ حفظ متن و بدون نمره.",
  },
  {
    id: "N06",
    priority: "P1",
    app: "de",
    title: "Partizip II",
    titleEn: "Past participle",
    titleFa: "Partizip II",
    evidenceKind: "candidate_fixed",
    evidence:
      "Weil ich gestern den Bus verpassen habe, kam ich zu spät. / Er hat es mir versprocht. – no feedback.",
    expected: "… verpasst habe … / Er hat es mir versprochen.",
    acceptance:
      "Exact synthetic case(s), correct minimal pairs, ambiguity controls and three help languages; original preserved, no grade.",
    likelihood:
      "Reproduced in all three help languages; real occurrence frequency unknown.",
    suggestion:
      "Correct participles in main/subordinate clauses, preserve valid infinitive constructions.",
    likelihoodFa:
      "در هر سه زبان راهنما بازتولید شد؛ فراوانی واقعی نامعلوم است.",
    suggestionFa: "اصلاح Partizip II در جملهٔ اصلی و فرعی؛ حفظ مصدرهای درست.",
    evidenceFa: "شکل Partizip II اصلاح نشد.",
    expectedFa: "… verpasst habe … / Er hat es mir versprochen.",
    acceptanceFa:
      "نمونهٔ دقیق، جمله‌های سالم هم‌ساخت، کنترل ابهام و هر سه زبان راهنما؛ حفظ متن و بدون نمره.",
  },
  {
    id: "N07",
    priority: "P1",
    app: "de",
    title: "Adjektiv nach Possessivartikel",
    titleEn: "Adjective after possessive",
    titleFa: "صفت پس از ضمیر ملکی",
    evidenceKind: "candidate_fixed",
    evidence: "Ich freue mich auf deinen nett Besuch. – no feedback.",
    expected: "Ich freue mich auf deinen netten Besuch.",
    acceptance:
      "Exact synthetic case(s), correct minimal pairs, ambiguity controls and three help languages; original preserved, no grade.",
    likelihood:
      "Reproduced in all three help languages; real occurrence frequency unknown.",
    suggestion:
      "Apply appropriate inflection without changing valid temporal/location readings.",
    likelihoodFa:
      "در هر سه زبان راهنما بازتولید شد؛ فراوانی واقعی نامعلوم است.",
    suggestionFa: "اصلاح صرف صفت با حفظ نقش معنایی و حالت معتبر.",
    evidenceFa: "صرف صفت پس از ضمیر ملکی اصلاح نشد.",
    expectedFa: "Ich freue mich auf deinen netten Besuch.",
    acceptanceFa:
      "نمونهٔ دقیق، جمله‌های سالم هم‌ساخت، کنترل ابهام و هر سه زبان راهنما؛ حفظ متن و بدون نمره.",
  },
  {
    id: "N08",
    priority: "P1",
    app: "de",
    title: "Zeitbezug im Relativsatz",
    titleEn: "Relative clause tense context",
    titleFa: "زمان فعل در جملهٔ موصولی",
    evidenceKind: "candidate_fixed",
    evidence:
      "Die Leute, die gestern kommt, sind müde. → Die Leute, die gestern kommen, sind müde.",
    expected:
      "Usual retrospective reading: Die Leute, die gestern kamen, sind müde.",
    acceptance:
      "Exact synthetic case(s), correct minimal pairs, ambiguity controls and three help languages; original preserved, no grade.",
    likelihood:
      "Reproduced in all three help languages; real occurrence frequency unknown.",
    suggestion:
      "Use temporal context; ask if historical present is plausible; never force intent.",
    likelihoodFa:
      "در هر سه زبان راهنما بازتولید شد؛ فراوانی واقعی نامعلوم است.",
    suggestionFa: "در ابهام زمان تاریخی سؤال شود؛ معنی به‌زور تغییر نکند.",
    evidenceFa: "فقط جمع فعل اصلاح شد و زمان باقی ماند.",
    expectedFa: "Die Leute, die gestern kamen, sind müde. (خوانش گذشتهٔ عادی)",
    acceptanceFa:
      "نمونهٔ دقیق، جمله‌های سالم هم‌ساخت، کنترل ابهام و هر سه زبان راهنما؛ حفظ متن و بدون نمره.",
  },
  {
    id: "N09",
    priority: "P2",
    app: "de",
    title: "V2 als Grammatikhinweis",
    titleEn: "V2 feedback classification",
    titleFa: "طبقه‌بندی جایگاه فعل",
    evidenceKind: "candidate_fixed",
    evidence:
      "Wenn ich mehr Zeit hätte, ich würde reisen. – style label; correct example present.",
    expected:
      "Wenn ich mehr Zeit hätte, würde ich reisen. Grammar guidance, not mere style.",
    acceptance:
      "Exact synthetic case(s), correct minimal pairs, ambiguity controls and three help languages; original preserved, no grade.",
    likelihood:
      "Reproduced in all three help languages; real occurrence frequency unknown.",
    suggestion:
      "Keep correct example; label clear V2 violation as grammar, preserve ambiguous spoken structures.",
    likelihoodFa:
      "در هر سه زبان راهنما بازتولید شد؛ فراوانی واقعی نامعلوم است.",
    suggestionFa: "مثال درست حفظ و خطای واضح V2 با برچسب گرامر مشخص شود.",
    evidenceFa: "مثال اصلاحی درست است ولی خطای جایگاه فعل به سبک نسبت داده شد.",
    expectedFa: "Wenn ich mehr Zeit hätte, würde ich reisen. (گرامر)",
    acceptanceFa:
      "نمونهٔ دقیق، جمله‌های سالم هم‌ساخت، کنترل ابهام و هر سه زبان راهنما؛ حفظ متن و بدون نمره.",
  },
];
export type RedTeamItem = RedTeamIssue & { workflowStatus: WorkflowStatus };
export type RedTeamSnapshot = { items: RedTeamItem[]; etag: string | null };
