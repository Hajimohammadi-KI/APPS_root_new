import { tokenizeText } from "./text";

type Language = "en" | "de";
type Support = Language | "fa";
type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
type Copy = Readonly<Record<Support, string>>;

// راهنماهای حرکتی برای واژه‌های همین فهرست‌اند؛ از رونوشت خطای صوتی استنباط نمی‌شود.
const tips: Record<string, Copy> = {
  dentalStop: {
    en: "For /θ/, put the tongue tip lightly between the teeth and let air flow. For /t/, stop the air behind the upper teeth, then release it. Listen to the beginning of each word.",
    de: "Für /θ/ liegt die Zungenspitze leicht zwischen den Zähnen; Luft strömt weiter. Für /t/ wird die Luft hinter den oberen Zähnen kurz gestoppt und gelöst. Höre auf den Wortanfang.",
    fa: "برای /θ/ نوک زبان را آرام میان دندان‌ها بگذار و هوا را پیوسته عبور بده. برای /t/ هوا را پشت دندان‌های بالا متوقف و سپس رها کن. آغاز دو واژه را مقایسه کن.",
  },
  dentalFricative: {
    en: "For /θ/, let air pass the tongue tip at the teeth. For /s/, keep the tongue inside and direct a narrow stream of air forward. Compare the first sound without adding a vowel.",
    de: "Für /θ/ strömt Luft an der Zungenspitze bei den Zähnen vorbei. Für /s/ bleibt die Zunge innen; der Luftstrom ist schmal. Vergleiche den Anfangslaut ohne zusätzlichen Vokal.",
    fa: "در /θ/ هوا از کنار نوک زبان نزدیک دندان‌ها عبور می‌کند. در /s/ زبان داخل دهان می‌ماند و مسیر هوا باریک است. صدای آغاز را بدون افزودن واکه مقایسه کن.",
  },
  roundedLip: {
    en: "For /w/, round both lips without touching the teeth. For /v/, touch the upper teeth lightly to the lower lip and let voiced air pass. Watch the lip movement in a mirror.",
    de: "Für /w/ werden beide Lippen gerundet, ohne die Zähne zu berühren. Für /v/ berühren die oberen Zähne leicht die Unterlippe; die Luft ist stimmhaft. Prüfe die Lippen im Spiegel.",
    fa: "برای /w/ هر دو لب را گرد کن و دندان‌ها را به لب نچسبان. برای /v/ دندان‌های بالا آرام به لب پایین می‌رسند و هوا همراه ارتعاش عبور می‌کند. حرکت لب را در آینه ببین.",
  },
  shortLongI: {
    en: "Compare the relaxed, slightly lower /ɪ/ with the closer /iː/. Listen to vowel quality as well as duration; length alone does not identify the word.",
    de: "Vergleiche das lockere, etwas tiefere /ɪ/ mit dem geschlosseneren /iː/. Achte auf die Qualität und Länge des Vokals; Länge allein bestimmt das Wort nicht.",
    fa: "واکهٔ /ɪ/ را با زبان کمی پایین‌تر و آزادتر با /iː/ بسته‌تر مقایسه کن. هم کیفیت و هم کشش واکه را بشنو؛ فقط طول صدا برای تشخیص واژه کافی نیست.",
  },
  openVowels: {
    en: "For /æ/, open the jaw and keep the tongue toward the front. For /ʌ/, use a more central, relaxed vowel. Compare the vowel in the whole word; regional English voices can differ.",
    de: "Für /æ/ wird der Kiefer geöffnet und die Zunge liegt weiter vorn. /ʌ/ ist zentraler und lockerer. Vergleiche den Vokal im ganzen Wort; regionale englische Stimmen können abweichen.",
    fa: "در /æ/ فک بازتر و زبان جلوتر است؛ /ʌ/ مرکزی‌تر و آزادتر است. واکه را در کل واژه مقایسه کن؛ تلفظ گونه‌های انگلیسی می‌تواند تفاوت داشته باشد.",
  },
  shortLongU: {
    en: "Compare the more relaxed /ʊ/ with the closer rounded /uː/. Keep the consonants the same and listen for vowel quality, then duration.",
    de: "Vergleiche das lockerere /ʊ/ mit dem geschlosseneren, gerundeten /uː/. Behalte die Konsonanten bei und höre zuerst auf die Vokalqualität, dann auf die Länge.",
    fa: "واکهٔ آزادتر /ʊ/ را با /uː/ بسته‌تر و لب‌گرد مقایسه کن. همخوان‌ها را یکسان نگه دار و ابتدا کیفیت واکه و سپس طول آن را بشنو.",
  },
  fricativeVoice: {
    en: "Keep the upper teeth close to the lower lip for both sounds. Compare voiceless /f/ with voiced /v/; touch the throat gently to notice vibration while keeping airflow continuous.",
    de: "Bei beiden Lauten liegen die oberen Zähne nahe der Unterlippe. Vergleiche stimmloses /f/ mit stimmhaftem /v/; fühle vorsichtig am Hals die Schwingung bei durchgehendem Luftstrom.",
    fa: "در هر دو صدا دندان‌های بالا نزدیک لب پایین‌اند. /f/ بی‌واک را با /v/ واک‌دار مقایسه کن؛ دست را آرام روی گلو بگذار و ارتعاش را با جریان پیوستهٔ هوا بررسی کن.",
  },
  liquid: {
    en: "For English /l/, the tongue tip touches behind the upper teeth and air passes at the sides. For /r/, avoid that contact and a trill. Compare the first sound in the whole word.",
    de: "Für englisches /l/ berührt die Zungenspitze den Bereich hinter den oberen Zähnen; Luft strömt seitlich. Für /r/ vermeide diesen Kontakt und ein Rollen. Höre auf den Wortanfang.",
    fa: "در /l/ انگلیسی نوک زبان پشت دندان‌های بالا می‌رسد و هوا از دو طرف عبور می‌کند. برای /r/ این تماس و لرزش چندباره را انجام نده. صدای آغاز را در کل واژه مقایسه کن.",
  },
  stopVoice: {
    en: "Close and release both lips for /p/ and /b/. At the start of a stressed English word, /p/ normally has a stronger puff of air; /b/ has less. Compare whole words instead of forcing throat vibration.",
    de: "Für /p/ und /b/ werden beide Lippen geschlossen und gelöst. Am Anfang eines betonten englischen Wortes hat /p/ meist einen stärkeren Lufthauch als /b/. Vergleiche ganze Wörter.",
    fa: "برای /p/ و /b/ هر دو لب را ببند و باز کن. در آغاز واژهٔ تکیه‌دار انگلیسی معمولاً /p/ با دمش بیشتری و /b/ با دمش کمتر همراه است. کل واژه را مقایسه کن و ارتعاش گلو را به زور ایجاد نکن.",
  },
  roundedFrontBack: {
    en: "Both vowels have rounded lips. For /øː/, keep the tongue farther forward; for /oː/, move it farther back. Keep lip rounding while comparing the tongue position.",
    de: "Beide Vokale haben gerundete Lippen. Bei /øː/ liegt die Zunge weiter vorn, bei /oː/ weiter hinten. Behalte die Lippenrundung und vergleiche die Zungenlage.",
    fa: "هر دو واکه لب‌گردند. برای /øː/ زبان جلوتر و برای /oː/ عقب‌تر است. لب‌ها را گرد نگه دار و جای زبان را مقایسه کن.",
  },
  roundedFrontI: {
    en: "Keep the tongue forward for both vowels. For /yː/, round the lips while keeping the tongue near the position for /iː/; for /iː/, unround them. Do not replace lip rounding by moving the tongue back.",
    de: "Die Zunge liegt bei beiden Vokalen vorn. Für /yː/ runde die Lippen bei einer Zungenlage nahe /iː/; für /iː/ löse die Rundung. Schiebe die Zunge dabei nicht nach hinten.",
    fa: "در هر دو واکه زبان جلو می‌ماند. برای /yː/ با جای زبانی نزدیک /iː/ لب‌ها را گرد کن؛ برای /iː/ گردی لب را بردار. گرد کردن لب را با عقب بردن زبان جایگزین نکن.",
  },
  roundedShortBack: {
    en: "For /ʏ/, keep a short vowel with the tongue forward and lips rounded. Compare it with the farther-back /ʊ/. Listen to the whole word without turning either vowel into a long one.",
    de: "Für /ʏ/ bleibt der kurze Vokal vorn und die Lippen sind gerundet. Vergleiche ihn mit dem weiter hinten gebildeten /ʊ/. Verlängere keinen der beiden Vokale künstlich.",
    fa: "برای /ʏ/ واکه را کوتاه، با زبان جلو و لب گرد بساز؛ آن را با /ʊ/ عقب‌تر مقایسه کن. کل واژه را بشنو و هیچ‌کدام را به واکهٔ بلند تبدیل نکن.",
  },
  palatalVelar: {
    en: "For /ç/, let air pass near the raised middle of the tongue toward the hard palate. For /x/, the constriction is farther back. Avoid replacing /ç/ with /ʃ/; listen to the complete word.",
    de: "Für /ç/ strömt Luft am angehobenen mittleren Zungenbereich zum harten Gaumen. Für /x/ liegt die Enge weiter hinten. Ersetze /ç/ nicht durch /ʃ/ und höre das ganze Wort.",
    fa: "در /ç/ هوا نزدیک بخش میانیِ بالاآمدهٔ زبان و کام سخت عبور می‌کند؛ در /x/ محل تنگی عقب‌تر است. /ç/ را به /ʃ/ تبدیل نکن و کل واژه را بشنو.",
  },
  longELongI: {
    en: "Both vowels are long. Compare the tongue height: /eː/ is slightly more open than /iː/. Keep the vowel steady rather than adding an English-style glide.",
    de: "Beide Vokale sind lang. Vergleiche die Zungenhöhe: /eː/ ist etwas offener als /iː/. Halte den Vokal gleichmäßig und füge keinen Gleitlaut hinzu.",
    fa: "هر دو واکه بلندند. ارتفاع زبان را مقایسه کن: /eː/ کمی بازتر از /iː/ است. واکه را یکنواخت نگه دار و صدای لغزشیِ اضافی به آن نیفزا.",
  },
  roundedFrontOpen: {
    en: "Compare short rounded /ʏ/, with the tongue forward, against open unrounded /a/. Notice both lip shape and jaw opening while keeping the final syllable unchanged.",
    de: "Vergleiche kurzes, gerundetes /ʏ/ mit vorderer Zungenlage und offenes, ungerundetes /a/. Achte auf Lippenform und Kieferöffnung und behalte die Endsilbe bei.",
    fa: "واکهٔ کوتاه /ʏ/ با زبان جلو و لب گرد را با /a/ باز و بدون گردی لب مقایسه کن. به شکل لب و باز شدن فک توجه کن و هجای پایانی را یکسان نگه دار.",
  },
  roundedShortI: {
    en: "Both vowels are short and forward. Compare rounded /ʏ/ with unrounded /ɪ/: change lip shape without pushing the tongue back or lengthening the vowel.",
    de: "Beide Vokale sind kurz und vorn. Vergleiche gerundetes /ʏ/ mit ungerundetem /ɪ/: ändere die Lippenform, ohne die Zunge nach hinten zu schieben oder den Vokal zu verlängern.",
    fa: "هر دو واکه کوتاه و جلویی‌اند. /ʏ/ لب‌گرد را با /ɪ/ بدون گردی لب مقایسه کن؛ شکل لب را تغییر بده و زبان را عقب نبر یا واکه را بلند نکن.",
  },
};

const soundTips = {
  en: [
    { words: ["thin", "tin"], phonemes: ["θɪn", "tɪn"], tip: "dentalStop" },
    {
      words: ["think", "sink"],
      phonemes: ["θɪŋk", "sɪŋk"],
      tip: "dentalFricative",
    },
    { words: ["wet", "vet"], phonemes: ["wɛt", "vɛt"], tip: "roundedLip" },
    { words: ["west", "vest"], phonemes: ["wɛst", "vɛst"], tip: "roundedLip" },
    { words: ["ship", "sheep"], phonemes: ["ʃɪp", "ʃiːp"], tip: "shortLongI" },
    { words: ["cat", "cut"], phonemes: ["kæt", "kʌt"], tip: "openVowels" },
    { words: ["full", "fool"], phonemes: ["fʊl", "fuːl"], tip: "shortLongU" },
    { words: ["fan", "van"], phonemes: ["fæn", "væn"], tip: "fricativeVoice" },
    { words: ["light", "right"], phonemes: ["laɪt", "raɪt"], tip: "liquid" },
    { words: ["pat", "bat"], phonemes: ["pæt", "bæt"], tip: "stopVoice" },
  ],
  de: [
    {
      words: ["schön", "schon"],
      phonemes: ["ʃøːn", "ʃoːn"],
      tip: "roundedFrontBack",
    },
    {
      words: ["fühlen", "fielen"],
      phonemes: ["ˈfyːlən", "ˈfiːlən"],
      tip: "roundedFrontI",
    },
    {
      words: ["drücken", "drucken"],
      phonemes: ["ˈdʁʏkən", "ˈdʁʊkən"],
      tip: "roundedShortBack",
    },
    { words: ["ich", "ach"], phonemes: ["ɪç", "ax"], tip: "palatalVelar" },
    {
      words: ["bieten", "bitten"],
      phonemes: ["ˈbiːtən", "ˈbɪtən"],
      tip: "shortLongI",
    },
    {
      words: ["leben", "lieben"],
      phonemes: ["ˈleːbən", "ˈliːbən"],
      tip: "longELongI",
    },
    {
      words: ["füllen", "fallen"],
      phonemes: ["ˈfʏlən", "ˈfalən"],
      tip: "roundedFrontOpen",
    },
    {
      words: ["müssen", "missen"],
      phonemes: ["ˈmʏsən", "ˈmɪsən"],
      tip: "roundedShortI",
    },
  ],
} as const;

// واژه‌ها و IPA همین فهرست از پیش موجود حفظ می‌شوند؛ راهنما جدا از تشخیص است.
export const pronunciationContrasts = {
  en: soundTips.en.map(({ words, phonemes }) => ({ words, phonemes })),
  de: soundTips.de.map(({ words, phonemes }) => ({ words, phonemes })),
};

const goals: Record<Level, Copy> = {
  A1: {
    en: "Make one word contrast clear",
    de: "Einen Wortkontrast deutlich machen",
    fa: "تفاوت دو واژه را روشن بیان کن",
  },
  A2: {
    en: "Keep word stress clear in a short phrase",
    de: "Wortbetonung in einer kurzen Phrase erhalten",
    fa: "تکیهٔ واژه را در عبارت کوتاه روشن نگه دار",
  },
  B1: {
    en: "Speak in meaningful groups",
    de: "In sinnvollen Wortgruppen sprechen",
    fa: "عبارت را در گروه‌های معنایی بیان کن",
  },
  B2: {
    en: "Use sentence stress to show a contrast",
    de: "Einen Gegensatz mit Satzbetonung zeigen",
    fa: "با تکیهٔ جمله تفاوت منظور را نشان بده",
  },
  C1: {
    en: "Make certainty and qualification audible",
    de: "Gewissheit und Einschränkung hörbar machen",
    fa: "قطعیت و احتیاط را در لحن شنیدنی کن",
  },
  C2: {
    en: "Change emphasis while preserving the facts",
    de: "Den Fokus bei unveränderten Fakten verschieben",
    fa: "تأکید را با حفظ واقعیت‌ها تغییر بده",
  },
};

const tasks: Record<
  Level,
  Readonly<Record<Support, readonly [string, string, string]>>
> = {
  A1: {
    en: [
      "Hear the focus slowly, then at normal speed. If a contrast is listed, hear both words.",
      "Say each word separately, then place your chosen word in a short phrase and record it.",
      "Replay your own recording. Listen to the beginning, vowel and ending; choose one sound to repeat.",
    ],
    de: [
      "Höre den Fokus langsam und dann normal. Falls ein Kontrast angezeigt wird, höre beide Wörter.",
      "Sprich die Wörter einzeln und dann das gewählte Wort in einer kurzen Phrase; nimm sie auf.",
      "Höre deine Aufnahme. Achte auf Anfang, Vokal und Ende und wiederhole einen ausgewählten Laut.",
    ],
    fa: [
      "بخش انتخابی را آهسته و سپس عادی بشنو؛ اگر جفت آوایی آمده، هر دو واژه را گوش کن.",
      "واژه‌ها را جدا بگو؛ سپس واژهٔ انتخابی را در عبارتی کوتاه بگذار و ضبط کن.",
      "ضبط خودت را بشنو؛ آغاز، واکه و پایان را مقایسه کن و یک صدا را دوباره تمرین کن.",
    ],
  },
  A2: {
    en: [
      "Choose the stressed syllable by listening to the whole word; do not infer it from spelling alone.",
      "Say the focus in a short phrase without losing that word stress and record it.",
      "Compare the stressed syllable in the reference and your recording, then repeat the phrase normally.",
    ],
    de: [
      "Finde die betonte Silbe durch Hören des ganzen Wortes; leite sie nicht nur aus der Schrift ab.",
      "Sprich den Fokus in einer kurzen Phrase mit dieser Wortbetonung und nimm ihn auf.",
      "Vergleiche die betonte Silbe im Hörbeispiel und in deiner Aufnahme und wiederhole die Phrase normal.",
    ],
    fa: [
      "با شنیدن کل واژه هجای تکیه‌دار را پیدا کن؛ تکیه را فقط از املای واژه حدس نزن.",
      "بخش انتخابی را در عبارتی کوتاه با حفظ تکیهٔ واژه بگو و ضبط کن.",
      "هجای تکیه‌دار نمونه و ضبط خودت را مقایسه و سپس عبارت را با سرعت عادی تکرار کن.",
    ],
  },
  B1: {
    en: [
      "Choose a short sentence and mark one meaningful boundary where a pause would help the listener.",
      "Record the sentence in two meaning groups; keep words within each group connected.",
      "Replay it and check whether the pause separates ideas rather than splitting a word or a close phrase.",
    ],
    de: [
      "Wähle einen kurzen Satz und markiere eine Sinngrenze, an der eine Pause beim Verstehen hilft.",
      "Nimm den Satz in zwei Sinngruppen auf und verbinde die Wörter innerhalb jeder Gruppe.",
      "Höre nach, ob die Pause Gedanken trennt, statt ein Wort oder eine enge Wortgruppe zu unterbrechen.",
    ],
    fa: [
      "یک جملهٔ کوتاه انتخاب کن و یک مرز معنایی برای مکثِ کمک‌کننده به شنونده مشخص کن.",
      "جمله را در دو گروه معنایی ضبط کن؛ واژه‌های داخل هر گروه را پیوسته بگو.",
      "ضبط را بشنو و بررسی کن که مکث، فکرها را جدا می‌کند و وسط واژه یا عبارت نزدیک نمی‌افتد.",
    ],
  },
  B2: {
    en: [
      "Choose one word that corrects a possible misunderstanding. Keep the sentence wording unchanged.",
      "Record two versions, stressing a different word in each. Decide what question each version answers.",
      "Replay both recordings and ask whether a listener could hear the intended contrast; repeat only the unclear phrase.",
    ],
    de: [
      "Wähle ein Wort, das ein mögliches Missverständnis korrigiert; behalte den Satztext bei.",
      "Nimm zwei Versionen mit unterschiedlichem betontem Wort auf und bestimme die beantwortete Frage.",
      "Höre beide Aufnahmen und prüfe, ob der Gegensatz hörbar ist; wiederhole nur die unklare Phrase.",
    ],
    fa: [
      "یک واژه را برای رفع سوءبرداشت احتمالی انتخاب کن؛ واژه‌های جمله را تغییر نده.",
      "دو نسخه با تکیه بر دو واژهٔ متفاوت ضبط کن و مشخص کن هر نسخه پاسخ کدام پرسش است.",
      "هر دو ضبط را بشنو و بررسی کن آیا شنونده تفاوت منظور را می‌شنود؛ فقط عبارت نامشخص را تکرار کن.",
    ],
  },
  C1: {
    en: [
      "Choose a claim and identify which part is certain and which part is qualified by the wording.",
      "Record it with a meaningful boundary before the qualification; avoid making every word equally prominent.",
      "Replay the recording and check whether a listener can hear the qualification. Intonation alone does not prove certainty.",
    ],
    de: [
      "Wähle eine Aussage und bestimme den sicheren Teil und die sprachlich eingeschränkte Aussage.",
      "Nimm sie mit einer sinnvollen Grenze vor der Einschränkung auf und betone nicht jedes Wort gleich stark.",
      "Höre nach, ob die Einschränkung erkennbar ist; Intonation allein beweist keine Gewissheit.",
    ],
    fa: [
      "یک ادعا انتخاب کن و بخش قطعی و بخشی را که با واژه‌ها محدود شده مشخص کن.",
      "با مرز معناییِ مناسب پیش از محدودیت ضبط کن و همهٔ واژه‌ها را یکسان برجسته نکن.",
      "ضبط را بشنو و بررسی کن آیا شنونده محدودیت ادعا را می‌شنود؛ لحن به‌تنهایی قطعیت را ثابت نمی‌کند.",
    ],
  },
  C2: {
    en: [
      "Choose a sentence containing your focus and keep its exact words and facts. Choose two different implied questions that this sentence could answer.",
      "Record two versions with different focus, boundaries or intonation; note the meaning you intend in each.",
      "Compare both original recordings. Can a listener explain the focus change without hearing a change in the facts? Ask a teacher if unsure.",
    ],
    de: [
      "Wähle einen Satz mit deinem Fokus, behalte seine Wörter und Fakten und wähle zwei verschiedene implizite Fragen dazu.",
      "Nimm zwei Versionen mit anderem Fokus, Grenzen oder Intonation auf und notiere die beabsichtigte Bedeutung.",
      "Vergleiche beide Originalaufnahmen: Ist die Fokusverschiebung bei gleichen Fakten verständlich? Frage bei Unsicherheit eine Lehrkraft.",
    ],
    fa: [
      "یک جمله شامل بخش انتخابی بساز، همان واژه‌ها و واقعیت‌ها را نگه دار و دو پرسش ضمنی متفاوت برای جمله انتخاب کن.",
      "دو نسخه با تأکید، مرزبندی یا آهنگ متفاوت ضبط کن و معنی مورد نظر هر کدام را یادداشت کن.",
      "دو ضبط اصلی را مقایسه کن: آیا شنونده تغییر تأکید را با حفظ واقعیت‌ها می‌فهمد؟ در تردید از معلم کمک بگیر.",
    ],
  },
};

const checks: Record<Level, Copy> = {
  A1: {
    en: "When I replay it, can I hear the chosen word contrast?",
    de: "Höre ich beim Wiedergeben den gewählten Wortkontrast?",
    fa: "هنگام بازپخش، تفاوت واژه‌های انتخابی را می‌شنوم؟",
  },
  A2: {
    en: "Can I hear the intended word stress inside the phrase?",
    de: "Höre ich die beabsichtigte Wortbetonung in der Phrase?",
    fa: "تکیهٔ مورد نظرِ واژه در عبارت شنیده می‌شود؟",
  },
  B1: {
    en: "Do my pauses separate meaningful groups without breaking close phrases?",
    de: "Trennen meine Pausen Sinngruppen, ohne enge Phrasen zu zerreißen?",
    fa: "مکث‌ها گروه‌های معنایی را جدا می‌کنند و عبارت نزدیک را نمی‌شکنند؟",
  },
  B2: {
    en: "Is the contrast I intended audible in the stressed word?",
    de: "Ist mein beabsichtigter Gegensatz im betonten Wort hörbar?",
    fa: "تفاوت منظور من در واژهٔ تکیه‌دار شنیدنی است؟",
  },
  C1: {
    en: "Can a listener hear which claim is qualified, with the words and facts intact?",
    de: "Hört man die Einschränkung bei unveränderten Wörtern und Fakten?",
    fa: "شنونده بخش محدودشدهٔ ادعا را با حفظ واژه‌ها و واقعیت‌ها می‌شنود؟",
  },
  C2: {
    en: "Can a listener explain the intended meaning and focus difference between my two recordings?",
    de: "Kann man den beabsichtigten Bedeutungs- und Fokusunterschied beider Aufnahmen erklären?",
    fa: "شنونده می‌تواند تفاوت معنیِ مورد نظر و تأکید دو ضبط را توضیح بدهد؟",
  },
};

/** ورودیِ واژه/سطح فقط یک تمرین می‌سازد؛ تشخیص صوتی، IPA حدسی یا نمره نمی‌سازد. */
export function pronunciationPracticePlan(
  language: Language,
  level: string,
  text: string,
  support: Support,
) {
  const selected: Level = Object.hasOwn(goals, level) ? (level as Level) : "A1";
  const focus = text.slice(0, 500).trim();
  const words = new Set(
    tokenizeText(focus)
      .filter((token) => token.kind === "word")
      .map((token) => token.normalized.toLocaleLowerCase(language)),
  );
  return {
    level: selected,
    focus,
    goal: goals[selected][support],
    steps: tasks[selected][support],
    selfCheck: checks[selected][support],
    soundAdvice: soundTips[language]
      .filter((pair) => pair.words.some((word) => words.has(word)))
      .map((pair) => ({
        words: pair.words,
        phonemes: pair.phonemes,
        advice: tips[pair.tip]![support],
      })),
    source: "practice-guide" as const,
    pronunciationScore: null,
  };
}

export interface SpeechPracticeTake {
  readonly blob: Blob;
  readonly context: string;
}

/** نگهداری مقایسه فقط با انتخاب کاربر، در حافظهٔ همین صفحه و برای صوت محدود است. */
export function canKeepSpeechTake(blob: Blob | null): blob is Blob {
  return (
    blob instanceof Blob &&
    blob.size > 0 &&
    blob.size <= 12_000_000 &&
    /^audio\/(?:webm|ogg|wav|x-wav|mpeg|mp4)(?:;|$)/iu.test(blob.type)
  );
}

/** همان Blob یا واژه/سطح تازه، ضبط دومِ قابل‌مقایسه به حساب نمی‌آید. */
export function canCompareSpeechTakes(
  first: SpeechPracticeTake | null,
  current: SpeechPracticeTake | null,
  busy: boolean,
): boolean {
  return (
    !busy &&
    first !== null &&
    current !== null &&
    first.context === current.context &&
    first.blob !== current.blob &&
    canKeepSpeechTake(first.blob) &&
    canKeepSpeechTake(current.blob)
  );
}
