import { modalBases } from "./writing-patterns";
// Advisory patterns for ungraded writing only. The noun, verb and complement
// must agree on one reading. Movement inside a place can still be dative.
import type { WritingIssue } from "./writing-rules";
type Support = "fa" | "en" | "de";
type Labels = readonly [fa: string, en: string, de: string];
const notes = {
  clock: [
    "برای گفتن ساعت، جملهٔ تازه را با Es ist شروع کن. ساعت نوشته‌شده را نگه دار.",
    "Start a new time statement with Es ist. Keep the hour you wrote.",
    "Beginne die Uhrzeit als neuen Satz mit Es ist. Die Uhrzeit bleibt gleich.",
  ],
  titles: [
    "بعد از Herr و Frau نقطه نمی‌آید. بین عنوان‌ها و قبل از نام فاصله بگذار.",
    "Leave Herr and Frau without a period and separate the titles from each other and the name.",
    "Nach Herr oder Frau steht kein Punkt. Trenne Titel und Namen mit Leerzeichen.",
  ],
  thanks: [
    "برای تشکر یکی از دو شکل vielen Dank یا herzlichen Dank را انتخاب کن.",
    "Use either vielen Dank or herzlichen Dank.",
    "Wähle entweder vielen Dank oder herzlichen Dank.",
  ],
  online: [
    "اینجا وقتِ آنلاین فاعل است و ein می‌گیرد. برای گفتن «برای من بهتر» از für mich besser استفاده کن.",
    "The appointment is the subject, so use ein. Put für mich before besser.",
    "Der Termin ist das Subjekt. Verwende ein und stelle für mich vor besser.",
  ],
  transport: [
    "در این عبارت mit حرف اضافه است و اسم وسیله با حرف بزرگ شروع می‌شود.",
    "Here mit is a preposition. Capitalize the noun that names the vehicle.",
    "Mit ist eine Präposition. Schreibe das Verkehrsmittel groß.",
  ],
  doctor: [
    "شکل مؤنث Arzt با Ä شروع می‌شود و بعد از z فقط یک t دارد.",
    "The feminine of Arzt starts with Ä and has one t after z.",
    "Die weibliche Form von Arzt schreibt man mit Ä und einem t nach z.",
  ],
  initial: [
    "اولین واژهٔ جمله را با حرف بزرگ شروع کن.",
    "Capitalize the first word of the sentence.",
    "Schreibe den Satzanfang groß.",
  ],
  office: [
    "برای مطب یک پزشک زن، ترکیب die Praxis der Ärztin را به کار ببر.",
    "Use die Praxis der Ärztin for the doctor's office.",
    "Bei einer bestimmten Ärztin heißt es die Praxis der Ärztin.",
  ],
  mail: [
    "برای پیام الکترونیکی از E-Mail با خط تیره و حرف تعریف مؤنث استفاده کن.",
    "The German word E-Mail is feminine and takes a hyphen.",
    "Das Wort E-Mail schreibt man mit Bindestrich, hier mit femininem Artikel.",
  ],
  salutation: [
    "در سلام نامه، ویرگول را بدون فاصله بنویس. noch mal درون عبارت با حرف کوچک است.",
    "Leave no space before the comma and keep noch mal lowercase.",
    "Setze das Komma direkt hinter die Anrede. Schreibe noch mal klein.",
  ],
  location: [
    "اینجا می‌پرسی «کجا؟». برای مکان ثابت، بعد از in، auf یا an داتیو می‌آید. im همان in dem است.",
    "This is a location. Use the dative after in, auf or an here. Im means in dem.",
    "Hier geht es um den Ort. Auf die Frage „Wo?“ folgt hier der Dativ. Im steht für in dem.",
  ],
  destination: [
    "اینجا مقصد را می‌گویی. بعد از in، auf یا an برای مقصد از آکوزاتیو استفاده کن. حرکت در یک مکان فرق دارد.",
    "This is the destination. Use the accusative after in, auf or an here. Moving within a place is different.",
    "Die Ergänzung nennt das Ziel. Auf die Frage „Wohin?“ folgt hier der Akkusativ.",
  ],
  zu: [
    "بعد از zu داتیو می‌آید. برای اسم مؤنث، zu der به شکل zur کوتاه می‌شود.",
    "Zu takes the dative. Zur is short for zu der.",
    "Zu verlangt den Dativ. Bei einem femininen Nomen wird zu der zu zur.",
  ],
  sit: [
    "برای نشستن از sich setzen و برای نشسته بودن از sitzen استفاده کن.",
    "Use sich setzen for sitting down and sitzen for being seated.",
    "Sich setzen bezeichnet die Handlung, sitzen den Zustand.",
  ],
  lay: [
    "وقتی چیزی را جایی می‌گذاری، فعل legen مفعول می‌گیرد. liegen می‌گوید چیزی کجا قرار دارد.",
    "Use legen to put something down and liegen for where it lies.",
    "Etwas legen beschreibt die Handlung. Liegen bezeichnet die Lage.",
  ],
  adjective: [
    "برای اسم خنثی مفرد در این نقش، پایان صفت بعد از das برابر −e و بعد از ein یا kein برابر −es است.",
    "Here a singular neuter adjective ends in -e after das and -es after ein or kein.",
    "Beim Neutrum steht hier nach das die Endung -e, nach ein oder kein die Endung -es.",
  ],
  dative: [
    "در این عبارت داتیو، صفت بعد از حرف تعریف پایان −en می‌گیرد.",
    "The adjective after this dative article ends in -en.",
    "Nach dem Artikel im Dativ steht hier die Adjektivendung -en.",
  ],
  genitive: [
    "این عبارت جواب «مال چه چیزی؟» است. بعد از des یا eines، صفت −en می‌گیرد و این اسم به −s یا −es ختم می‌شود.",
    "With des or eines, use -en on the adjective and a genitive ending on this noun.",
    "Nach des oder eines erhält das Adjektiv -en und das Nomen hier die Genitivendung.",
  ],
  quantity: [
    "برای مقدار، حرف تعریف را فقط یک بار بیاور. Viertel به معنی یک‌چهارم، اسم است.",
    "Use one article for the quantity. Viertel is a noun.",
    "Für die Menge genügt ein Artikel. Viertel ist ein Nomen.",
  ],
  hunger: [
    "برای گرسنگی از Hunger haben استفاده کن. Hunger مذکر است و بعد از haben در نقش مفعول می‌آید.",
    "Use Hunger haben. The masculine noun Hunger is the direct object.",
    "Es heißt Hunger haben. Hunger ist maskulin und steht hier im Akkusativ.",
  ],
  person: [
    "بعد از deswegen فعل صرف‌شده را بیاور و آن را با فاعل هماهنگ کن.",
    "Put the finite verb after deswegen and match it to the subject.",
    "Nach deswegen steht das gebeugte Verb vor dem Subjekt.",
  ],
  uppercase: [
    "اسم را با حرف بزرگ شروع کن. فعل یا صفتِ درون جمله معمولاً با حرف کوچک می‌آید.",
    "Capitalize nouns. A verb or adjective inside a sentence is normally lowercase.",
    "Nomen schreibt man groß, Verben und Adjektive hier im Satz klein.",
  ],
  appointment: [
    "Termin مذکر است. بعد از einen صفت را با حرف کوچک و پایان −en بنویس.",
    "Termin is masculine. After einen, use a lowercase adjective ending in -en.",
    "Termin ist maskulin. Nach einen steht hier das kleingeschriebene Adjektiv mit -en.",
  ],
  call: [
    "شخصی که به او تلفن می‌زنی مفعول مستقیم anrufen است. برای رفتن پیش کسی از zu استفاده می‌شود.",
    "The person called is the direct object of anrufen. Zu can express going to see someone.",
    "Die angerufene Person ist das Akkusativobjekt von anrufen.",
  ],
  purpose: [
    "برای گفتن هدف، در اینجا zu را قبل از مصدر بیاور. بعد از ob، فعل صرف‌شده در پایان می‌آید.",
    "In this purpose clause, zu comes before the infinitive. The finite verb follows the other words in the ob clause.",
    "Im Zwecksatz steht zu vor dem Infinitiv. Im ob-Satz steht das gebeugte Verb am Ende.",
  ],
  result: [
    "Ergebnis خنثی است. در این جمله مفعول مستقیم است و با kein می‌آید.",
    "Ergebnis is neuter. As a direct object here it takes kein.",
    "Ergebnis ist sächlich. Als Akkusativobjekt steht es hier mit kein.",
  ],
  letter: [
    "برای درخواست رسمی، فعل را با Sie بیاور. Entschuldigung اسم است.",
    "Use the verb with Sie in a formal request. Entschuldigung is a noun.",
    "Für die höfliche Bitte steht vor Sie ein Verb. Entschuldigung ist ein Nomen.",
  ],
  document: [
    "Nachweis مذکر است. وقتی فاعل باشد mein می‌گیرد و به صورت مفعول معین den می‌آید.",
    "Nachweis is masculine. Here use mein for the subject or den for the definite object.",
    "Nachweis ist maskulin. Hier steht mein als Teil des Subjekts oder den beim bestimmten Akkusativobjekt.",
  ],
  plural: [
    "بعد از für آکوزاتیو می‌آید. این اسم جمع در آکوزاتیو، n داتیو را نمی‌گیرد.",
    "Für takes the accusative, so omit the dative plural n.",
    "Für verlangt den Akkusativ. Das Dativ-n im Plural entfällt.",
  ],
  date: [
    "در تاریخ آلمانی بعد از شمارهٔ روز نقطه بگذار و نام ماه را با حرف بزرگ بنویس.",
    "Put a period after the day number and capitalize the German month name.",
    "Im Datum steht nach der Tageszahl ein Punkt. Den Monatsnamen schreibt man groß.",
  ],
  thought: [
    "در عبارت sich etwas denken ضمیر انعکاسی داتیو است. برای ich از mir استفاده کن.",
    "Use the dative reflexive mir in ich habe mir gedacht.",
    "Bei sich etwas denken steht das Reflexivpronomen im Dativ.",
  ],
  infinitive: [
    "برای ادامه دادن، مصدر weitermachen را یک‌کلمه‌ای بنویس.",
    "Write the infinitive weitermachen as one word when you mean to continue.",
    "Im Sinn von fortfahren wird der Infinitiv weitermachen zusammengeschrieben.",
  ],
} as const satisfies Record<string, Labels>;

const practice: Partial<
  Record<keyof typeof notes, readonly [string, ...Labels]>
> = {
  location: [
    "Ich bin in der Küche. Ich gehe in die Küche.",
    "فقط مکان را بگو. چطور می‌گویی «در آشپزخانه هستم»؟",
    "Say that you are in the kitchen.",
    "Sag, wo du bist. Benutze Küche.",
  ],
  destination: [
    "Das Heft liegt auf dem Tisch. Ich lege es auf den Tisch.",
    "حالا مقصد را بگو. چطور می‌گویی «کتاب را روی میز می‌گذارم»؟",
    "Say that you put the book on the table.",
    "Lege ein Buch auf den Tisch. Beschreibe das Ziel.",
  ],
  sit: [
    "Ich sitze am Fenster. Ich setze mich ans Fenster.",
    "یک بار بگو «کنار پنجره نشسته‌ام». بعد بگو «کنار پنجره می‌نشینم».",
    "Say that you are seated, then that you sit down.",
    "Beschreibe zuerst den Zustand, dann die Handlung.",
  ],
  lay: [
    "Die Karte liegt in der Tasche. Ich lege sie in die Tasche.",
    "با یک فعل بگو کارت کجاست. بعد با فعل دیگر بگو آن را کجا می‌گذاری.",
    "Say where the card is, then where you put it.",
    "Sag, wo die Karte liegt und wohin du sie legst.",
  ],
  adjective: [
    "Das neue Heft. Ein neues Heft. Kein neues Heft.",
    "فقط حرف تعریف را از das به ein عوض کن. پایان صفت چه می‌شود؟",
    "Change das to ein and adjust the adjective.",
    "Ersetze das durch ein und passe das Adjektiv an.",
  ],
  dative: [
    "Ich schreibe mit einem blauen Stift.",
    "حالا بگو «با یک خودکار قرمز می‌نویسم».",
    "Now say that you write with a red pen.",
    "Sag das mit einem roten Stift.",
  ],
  genitive: [
    "Die Farbe eines neuen Autos gefällt mir.",
    "فقط عبارت «رنگ یک ماشین قرمز» را بساز.",
    "Say just the colour of a red car.",
    "Bilde eine Wortgruppe mit Farbe und einem roten Auto im Genitiv.",
  ],
  hunger: [
    "Sie hat Hunger. Sie hat keinen Hunger.",
    "با ich بگو «دیگر گرسنه نیستم».",
    "Say that you are no longer hungry.",
    "Sag mit ich, dass du keinen Hunger mehr hast.",
  ],
  person: [
    "Ich bleibe hier. Deswegen bleibe ich hier.",
    "یک جملهٔ کوتاه با deswegen شروع کن و بعدش فعل را بیاور.",
    "Start with deswegen, then put the finite verb next.",
    "Beginne mit deswegen und setze das gebeugte Verb dahinter.",
  ],
  appointment: [
    "Wir suchen einen passenden Termin.",
    "یک وقت آزاد بخواه. از frei و Termin استفاده کن.",
    "Ask for an available appointment using frei and Termin.",
    "Frage nach einem Termin mit dem Adjektiv frei.",
  ],
  call: [
    "Ich rufe den Lehrer an.",
    "حالا بگو «به معلم زن تلفن می‌زنم».",
    "Say that you phone the female teacher.",
    "Ersetze den Lehrer durch die Lehrerin.",
  ],
  purpose: [
    "Wir rufen an, um zu fragen, ob noch Platz ist.",
    "بگو برای پرسیدن ساعت شروع زنگ می‌زنی.",
    "Say that you are calling to ask when it starts.",
    "Sag, dass du anrufst, um nach dem Beginn zu fragen.",
  ],
};
function languageIndex(s: Support) {
  return s === "fa" ? 0 : s === "en" ? 1 : 2;
}
export function phrasePractice(
  issues: readonly WritingIssue[],
  support: Support,
) {
  for (const issue of issues) {
    if (!issue.ruleId.startsWith("phrase.")) continue;
    const row = practice[issue.ruleId.slice(7) as keyof typeof notes];
    if (row)
      return { example: row[0], followup: row[1 + languageIndex(support)]! };
  }
}

const genders = new Map<string, "m" | "f" | "n">();
for (const [g, names] of [
  [
    "m",
    "Tisch Schreibtisch Stuhl Sessel Schrank Koffer Garten Balkon Park Bahnhof Zug Bus",
  ],
  [
    "f",
    "Tasche Tüte Schublade Schachtel Küche Schule Bibliothek Apotheke Toilette Wohnung Praxis Kiste Flasche Stadt Universität",
  ],
  ["n", "Sofa Bett Regal Zimmer Bad Büro Heft Auto Haus Kino Museum Glas"],
] as const)
  for (const noun of names.split(" ")) genders.set(noun, g);
const articles = {
  m: ["dem", "den"],
  f: ["der", "die"],
  n: ["dem", "das"],
} as const;

// Each regex captures only the editable span in group 1. The free-writing
// combiner rejects overlapping changes and rechecks the proposed draft.
export function phraseIssues(text: string, support: Support): WritingIssue[] {
  if (text.length > 1600 || !text.includes(" ")) return [];
  const issues: WritingIssue[] = [];
  function add(
    m: RegExpExecArray,
    rule: keyof typeof notes,
    replacement: string,
  ) {
    const original = m[1]!,
      start = m.indices![1]![0];
    if (original === replacement || issues.length >= 7) return;
    issues.push({
      start,
      end: start + original.length,
      original,
      replacement,
      ruleId: "phrase." + rule,
      message: notes[rule][languageIndex(support)],
    });
  }
  function edit(
    pattern: RegExp,
    rule: keyof typeof notes,
    replacement: string | ((s: string, m: RegExpExecArray) => string),
  ) {
    for (const m of text.matchAll(pattern))
      add(
        m,
        rule,
        typeof replacement === "string" ? replacement : replacement(m[1]!, m),
      );
  }

  edit(
    /^(MIT dem (?:bus|zug))(?=,? nach (?:…|\.\.\.)$)/dgu,
    "transport",
    (s) => (s.endsWith("bus") ? "mit dem Bus" : "mit dem Zug"),
  );
  edit(
    /^(?:Das|Ein|Mein) (?:\p{Ll}+es? )?(?:Heft|Brot|Buch|Brötchen|Messer|Handy) (liege)(?= ich (?:in die (?:Tasche|Tüte|Kiste|Schublade)|auf den (?:Tisch|Stuhl))\.?$)/dgu,
    "lay",
    "lege",
  );
  const clock =
    /^([Hh]eute|[Gg]estern) (?:habe ich|haben wir) (?:lange |sehr viel |viel |wenig )?(?:gearbeitet|geschlafen|gelernt|gelesen)(, jist jetzt (?:[01]?\d|2[0-3])(?::[0-5]\d)? Uhr\.?)$/du.exec(
      text,
    );
  if (clock) {
    add(clock, "initial", clock[1]![0]!.toUpperCase() + clock[1]!.slice(1));
    edit(/(, jist jetzt [\d:]+ Uhr\.?)$/dgu, "clock", (s) =>
      s.replace(", jist", ". Es ist").replace(/\.?$/u, "."),
    );
  }
  edit(
    /^Sehr geehrte[r]? ((?:Herr|Frau)\. *Prof\. *[Dd]r\. *)(?=\p{Lu}[\p{L}-]+,)/dgu,
    "titles",
    (s) => s.split(".")[0] + " Prof. Dr. ",
  );
  edit(
    /^Sehr geehrte[r]? (?:Herr|Frau)\.? *Prof\. *[Dd]r\. *\p{Lu}[\p{L}-]+,\s*\/?\s*(herzlich vielen)(?= Dank\b)/dgu,
    "thanks",
    "vielen",
  );
  edit(
    /\b(?:[Dd]eshalb|[Dd]eswegen|[Dd]aher) ist (einen [Oo]nline[ -]Termin (?:mir|uns))(?= besser\.?$)/dgu,
    "online",
    (s) => "ein Online-Termin für " + (s.endsWith("uns") ? "uns" : "mich"),
  );
  // Limit the verb pair to reflexives with the matching subject and a seat.
  edit(
    /\b((?:[Ii]ch sitze mich|[Dd]u sitzt dich|(?:[Ee]r|[Ss]ie) sitzt sich|[Ww]ir sitzen uns|[Ii]hr sitzt euch|[Ss]ie sitzen sich))(?= (?:auf|an|au) (?:dem|den|das) (?:Stuhl|Tisch|Schreibtisch|Sofa|Bett|Sessel)(?:[.!?,]|$))/dgu,
    "sit",
    (s) => s.replace(" sitz", " setz"),
  );
  edit(
    /\b([Ll]iege|liegt|liegen)(?= (?:das|ein|mein|die|eine|den|einen) (?:\p{Ll}+ )?(?:Heft|Buch|Brot|Brötchen|Messer|Handy|Glas|Karte|Zeitung|Stift|Schlüssel) (?:in|auf) (?:die|das|der|den|dem) [A-ZÄÖÜ])/dgu,
    "lay",
    (s) => s.replace("ie", "e"),
  );
  for (const m of text.matchAll(
    /\b((?:in|auf|an|au) (?:die|das|den|der|dem)|im|am|ins|ans|zum|zur) ([A-ZÄÖÜ][a-zäöüß]+)(?=$|[\s.,!?])/dgu,
  )) {
    const g = genders.get(m[2]!);
    if (!g) continue;
    const prep = m[1]!;
    if (prep === "zum" || prep === "zur") {
      add(m, "zu", g === "f" ? "zur" : "zum");
      continue;
    }
    const before = text
      .slice(0, m.index)
      .split(/[.!?,;:\n]/u)
      .at(-1)!
      .trim()
      .toLowerCase();
    const after = text
      .slice(m.index! + m[0].length)
      .split(/[.!?,;:\n]/u)[0]!
      .trim();
    const seat =
      /^(?:Stuhl|Tisch|Schreibtisch|Bett|Sofa|Sessel)$/u.test(m[2]!) &&
      /\b(?:setz|sitz)\p{L}* (?:mich|dich|sich|uns|euch)$/u.test(before);
    const placing =
      /\b(?:leg|lieg|stell)\p{L}* (?:das|ein|eine|die|den|einen|mein|meine|sein|ihr) (?:\p{L}+ )?(?:buch|heft|brot|brötchen|messer|handy|glas|karte|zeitung|stift|schlüssel|tasse|flasche|teller)$|\b(?:lege|legt|legen|stelle|stellt|stellen) (?:es|ihn|sie)$/u.test(
        before,
      );
    const past =
      /\b(?:habe|hat|haben|hast|habt|hatte|hatten)\b/u.test(before) &&
      /^(?:gelegt|gestellt|gesetzt)$/u.test(after);
    const walking =
      /\b(?:geh(?:e|st|t|en)|ging|gingen|fahr(?:e|en|t)|fährt|fuhr|fuhren)$/u.test(
        before,
      );
    const stationary =
      /\b(?:bin|bist|ist|sind|war|waren|bleibe|bleibt|bleiben|sitz(?:e|t|en)|lieg(?:e|t|en)|steh(?:e|t|en)|wart(?:e|et|en)|lern(?:e|t|en)|arbeit(?:e|et|en)|lese|liest|lesen|spiel(?:e|t|en))$/u.test(
        before,
      );
    const direction =
      seat ||
      placing ||
      past ||
      (walking &&
        after === "" &&
        // A valid dative can describe the setting of a walk or ride.
        ((prep === "auf der" && m[2] === "Toilette") ||
          (g === "f" && /^(?:in dem|im|in den|in das|ins)$/u.test(prep))));
    if ((seat || placing) && after !== "") continue;
    const location =
      (stationary &&
        (!/\b(?:bin|bist|ist|sind|war|waren)$/u.test(before) ||
          !after ||
          /^(?:heute|gestern|jetzt|allein|zu hause|zu besuch|mit \p{L}+|und .+)$/iu.test(
            after,
          ))) ||
      (walking &&
        /^(?:spazieren|auf und ab|umher|herum|hin und her)$/u.test(after));
    if (!direction && !location) continue;
    if (prep === "au dem" && !seat) continue;
    const base = /^(?:au|auf) /u.test(prep)
      ? "auf"
      : /^(?:am|ans|an )/u.test(prep)
        ? "an"
        : "in";
    // "Warten auf" introduces the thing awaited, even if the same noun
    // could be used as a place. A dative can denote the waiting location.
    if (base === "auf" && /\bwart(?:e|est|et|en)$/u.test(before)) continue;
    const article = articles[g][direction ? 1 : 0];
    if (
      ((prep === "im" || prep === "am") && article === "dem") ||
      ((prep === "ins" || prep === "ans") && article === "das")
    )
      continue;
    add(m, direction ? "destination" : "location", base + " " + article);
  }
  edit(
    /\b((?:ein|kein) (kleinen|großen|neuen|scharfen) \2)(?= (?:Messer|Brot|Brötchen|Heft|Buch)\b)/dgu,
    "adjective",
    (s, m) => s.split(" ")[0] + " " + m[2]!.slice(0, -1) + "s",
  );
  // Preserve definite, indefinite and negative articles and their contrast.
  edit(
    /\b((?:das|ein|kein|die) (?:[Kk]lein|[Gg]roß|[Nn]eu|[Aa]lt|[Ss]charf|[Hh]alb|[Rr]ot|[Gg]ut)(?:es|en|e|em|er)?)(?= (?:Messer|Brot|Brötchen|Buch|Heft|Auto|Glas|Gerät|Handy|Bild|Zimmer)(?:[,.!? ]|$))/dgu,
    "adjective",
    (s, m) => {
      const [article, adj] = s.split(" ") as [string, string];
      const before = text.slice(0, m.index).toLowerCase();
      if (
        /\b(?:mit|nach|von|bei|aus|zu|seit|in|auf|an|unter|neben|über|hinter|vor|durch|wegen|statt|trotz|für) $/u.test(
          before,
        )
      )
        return s;
      if (
        article === "die" &&
        (!/es$/u.test(adj) ||
          !/\b(?:sehe|suche|finde|brauche|nehme|esse|kann nicht) $/u.test(
            before,
          ))
      )
        return s;
      const definite = article === "das" || article === "die";
      return (
        (definite ? "das" : article) +
        " " +
        adj.toLowerCase().replace(/(?:e[snmr]?)$/u, "") +
        (definite ? "e" : "es")
      );
    },
  );
  edit(
    /\b(?:mit|bei|in|an|auf|aus|von|zu) (?:dem|einem|meinem|der|einer|meiner) ((?:[Kk]lein|[Gg]roß|[Nn]eu|[Aa]lt|[Ss]charf|[Rr]ot|[Gg]ut)(?:es|en|e|em|er)?)(?= (?:Messer|Buch|Gerät|Heft|Tisch|Stuhl|Stift|Praxis|Tasche|Schule|Bibliothek|Wohnung|Küche|Zimmer)(?:[,.!? ]|$))/dgu,
    "dative",
    (s) => s.toLowerCase().replace(/e[smnr]?$/u, "") + "en",
  );
  edit(
    /\b((?:des|eines) (?:[Kk]lein|[Gg]roß|[Nn]eu|[Aa]lt|[Ss]charf|[Hh]alb|[Rr]ot|[Gg]ut)(?:es|en|e|em|er)? (?:Buch|Messer|Brötchen|Auto|Heft|Brot|Zimmer|Kind)(?:es|s)?)(?=$|[,.!? ])/dgu,
    "genitive",
    (s) => {
      const [art, adj, noun] = s.split(" ") as [string, string, string];
      const form = noun.endsWith("s")
        ? noun
        : noun + (/^(?:Kind|Brot|Heft)$/u.test(noun) ? "es" : "s");
      return (
        art + " " + adj.toLowerCase().replace(/e[smnr]?$/u, "") + "en " + form
      );
    },
  );
  edit(
    /\b(ein halbes ein)(?= (?:Brot|Brötchen|Glas|Stück|Jahr)\b)/dgu,
    "quantity",
    "ein halbes",
  );
  edit(
    /\b(ein vierteles)(?= (?:Brot|Brötchen|Glas|Stück|Jahr)\b)/dgu,
    "quantity",
    "ein Viertel",
  );
  edit(
    /\b(?:habe|hat|hast|haben|hatte|hatten) (?:heute |jetzt |noch )?(kein)(?= Hunger(?:[,.!? ]|$))/dgu,
    "hunger",
    "keinen",
  );
  edit(
    /\b(?:weil|dass|wenn) (?:ich|er|sie) (?:großen |viel |keinen )?Hunger (war|bin|ist)(?=$|[,.!?])/dgu,
    "hunger",
    (s, m) => (s === "war" ? "hatte" : s === "bin" ? "habe" : "hat"),
  );
  edit(
    /\b(?:habe|hat|haben|hatte|hatten) (?:ich |wir |sie |er )?(?:leider |bisher |bis jetzt |noch ){0,3}(keinem|keinen|keine)(?= Ergebnis (?:erhalten|bekommen|gesehen|gefunden)\b)/dgu,
    "result",
    "kein",
  );
  edit(
    /\b(?:[Ee]inen|keinen) ((?:[Ff]rei|[Nn]eu|[Pp]assend|[Ff]rüh|[Ss]pät)(?:es|en|e|er)?)(?= Termin(?:[,.!? ]|$))/dgu,
    "appointment",
    (s) => s.toLowerCase().replace(/e[snr]?$/u, "") + "en",
  );
  edit(
    /\b(?:[Dd]eswegen|[Dd]eshalb|[Dd]arum) (ich (?:bleibe|gehe|komme|lerne|warte|schneide|mache|möchte|kann|werde|habe|bin|rufe))(?= )/dgu,
    "person",
    (s) => s.slice(4) + " ich",
  );
  edit(
    /\b(?:[Dd]eswegen|[Dd]eshalb|[Dd]arum) (schneiden|gehen|lernen|bleiben|machen|warten|kommen)(?= ich )/dgu,
    "person",
    (s) => s.slice(0, -1),
  );
  edit(
    /\b(?:[Ii]ch |[Ww]ir )(Lerne|Lernen|Gehe|Gehen|Sitze|Sitzen|Warte|Warten|Spiele|Spielen|Schneide|Schneiden)(?= |[.,!?]|$)/dgu,
    "uppercase",
    (s) => s.toLowerCase(),
  );
  edit(
    /\b[Bb]itte (Planen|Schreiben|Senden|Rufen|Antworten|Geben|Prüfen)(?= Sie )/dgu,
    "uppercase",
    (s) => s.toLowerCase(),
  );
  edit(
    /\b(?:mit dem|im|zum|den) (bus|zug|stuhl|tisch|termin)(?= |[.,!?]|$)/dgu,
    "uppercase",
    (s) => s[0]!.toUpperCase() + s.slice(1),
  );
  edit(
    /\b(Entschuldigung)(?= Sie (?:bitte|die|das|den|meine|unsere)\b)/dgu,
    "letter",
    "Entschuldigen",
  );
  edit(
    /\b(?:werde|wird|werden|möchte|möchten|muss|müssen|kann|können) (?:ich |er |sie |wir )?(?:heute |morgen |später )?(zum|zur)(?= (?:Arzt|Ärztin|Zahnarzt|Zahnärztin|Lehrer|Lehrerin) anrufen(?:$|[.,!?]))/dgu,
    "call",
    (s, m) =>
      /^(?:Ärztin|Zahnärztin|Lehrerin) /u.test(
        text.slice(m.index! + m[0].length + 1),
      )
        ? "die"
        : "den",
  );
  edit(
    /\bum (fragen zu|klären zu|prüfen zu|erfahren zu)(?=, (?:ob|wie|wann|wo) )/dgu,
    "purpose",
    (s) => "zu " + s.slice(0, -3),
  );
  edit(
    /\b(Meine|Deine|Ihre|Seine|Unsere)(?= Nachweis (?:ist|liegt|fehlt|war|wurde)\b)/dgu,
    "document",
    (s) => s.slice(0, -1),
  );
  edit(
    /\b(?:finden|erhalten|sehen) Sie (der)(?= Nachweis(?:$|[.,!?]))/dgu,
    "document",
    "den",
  );
  edit(
    /\b(?:Nachweis|Datei|Dokument|Rechnung|Beleg) ist (Angehängt|Beigefügt)(?=$|[.,!?])/dgu,
    "uppercase",
    (s) => s.toLowerCase(),
  );
  edit(
    /\bfür (?:die|Ihre|deine|unsere) (?:sehr )?(?:(?:netten|guten|schönen|hilfreichen|freundlichen) )?(Gesprächen|Terminen|Tagen|Abenden)(?=$|[,.!? ])/dgu,
    "plural",
    (s) => s.slice(0, -1),
  );
  edit(
    /\b(?:Am|am|zum|vom|bis zum) ((?:[12]?\d|3[01]) (?:December|Dezember|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November))(?=$|[,.!? ])/dgu,
    "date",
    (s) => s.replace(" ", ". ").replace("December", "Dezember"),
  );
  edit(
    /\b(?:können|werden|müssen|wollen|möchten|kann|muss|werde) [^.!?,\n]{1,82} (Abbauen|Aufbauen|Abholen|Liefern|Anrufen)(?=[.!?,]|$)/dgu,
    "uppercase",
    (s) => s.toLowerCase(),
  );
  edit(
    /\b(?:[Ii]ch habe|[Ii]ch hatte|habe ich|hatte ich) (mich)(?= gedacht, dass )/dgu,
    "thought",
    "mir",
  );
  edit(
    /\b(?:möchte|will|kann|soll|werde|möchten|wollen|können|sollen|werden) mit (?:der|dem|meiner|dieser|unserer) (?:\p{Ll}+ )?(?:Übung|Aufgabe|Arbeit|Projekt|Kurs) (weiter machen)(?=$|[.!?,])/dgu,
    "infinitive",
    "weitermachen",
  );
  edit(
    /\b(?:die|der|eine|einer|meine|meiner) (Artztin)(?=[.,!? ]|$)/dgu,
    "doctor",
    "Ärztin",
  );
  edit(/\b[Ii]ch (sitters)(?= (?:am|an dem|auf dem|im) )/dgu, "sit", "sitze");
  edit(
    /^(ich)(?= (?:lege|gehe|lerne|esse|sitze|arbeite|brauche|bin|warte|setze|schneide) )/dgu,
    "initial",
    "Ich",
  );
  edit(
    /\b(?:[Dd]ie) (Ärztin Praxis)(?= (?:anrufen|an|besuchen|finden)\b)/dgu,
    "office",
    "Praxis der Ärztin",
  );
  edit(
    /\b(?:Ihnen|dir|mir|ihm|ihr|uns) (Email)(?= (?:geschickt|geschrieben|gesendet|zugesandt)\b)/dgu,
    "mail",
    "eine E-Mail",
  );
  edit(
    /\b(?:eine|die|Ihre|eine kurze|eine neue|meine) (Email)(?= (?:geschickt|geschrieben|gesendet|gelesen|bekommen|erhalten)\b)/dgu,
    "mail",
    "E-Mail",
  );
  edit(
    /^((?:Hallo|Guten Morgen|Guten Tag|Guten Abend) +,)/dgu,
    "salutation",
    (s) => s.replace(/ +,/u, ","),
  );
  edit(/^(Hallo Nochmal)(?=,)/dgu, "salutation", "Hallo noch mal");
  edit(
    /\b(?:[Ss]tuhl|[Tt]isch), (stuhl|tisch)(?=[.!?]|$)/dgu,
    "uppercase",
    (s) => s[0]!.toUpperCase() + s.slice(1),
  );
  return issues;
}
// Leave incomplete restarts and ambiguous contractions in the draft. A
// learner can choose a tense or a preposition before asking for another pass.
export function draftPrompt(text: string, support: Support) {
  const i = languageIndex(support);
  // The day itself can be the subject, with ihr as dative ("for her").
  // Without context we cannot infer that the writer is addressing a group.
  if (
    /^Ihr ist (?:heute|morgen|übermorgen) zu (?:früh|spät)[.!?]?$/u.test(
      text.trim(),
    )
  )
    return [
      "اگر چند نفر را خطاب می‌کنی، بنویس «ihr seid». اگر زمان پیشنهادی برای او خیلی زود یا دیر است، «ihr ist» می‌تواند درست باشد.",
      "Use “ihr seid” when addressing several people. If the proposed day is too early or too late for her, “ihr ist” can be right.",
      "Sprichst du mehrere Personen an? Dann passt „ihr seid“. Ist der vorgeschlagene Tag für sie zu früh oder zu spät, kann „ihr ist“ stimmen.",
    ][i];
  // A missing actor or an ambiguous intention cannot be reconstructed from a fragment.
  // Explain the verb form while leaving the missing subject to the learner.
  const fragment = /^Dann kann ([a-zäöüß]+)[.!?]?$/iu.exec(text.trim());
  const base = fragment && modalBases.de.get(fragment[1]!.toLowerCase());
  if (base)
    return [
      "چه کسی این کار را می‌کند؟ بعد از kann فاعل را بیاور و در پایان مصدر «" +
        base +
        "» را بنویس.",
      "Who performs the action? Add the subject after kann and use " +
        base +
        " at the end.",
      "Wer handelt? Nenne nach kann das Subjekt und verwende am Ende den Infinitiv " +
        base +
        ".",
    ][i];
  if (/^Ich (?:muss|will|m\u00F6chte) dar\u00FCber denken[.!?]?$/iu.test(text))
    return [
      "\u0645\u0646\u0638\u0648\u0631\u062A \u0641\u06A9\u0631 \u06A9\u0631\u062F\u0646 \u0628\u06CC\u0634\u062A\u0631 \u0627\u0633\u062A \u06CC\u0627 \u0628\u06CC\u0627\u0646 \u0646\u0638\u0631\u061F \u0628\u0631\u0627\u06CC \u0628\u0631\u0631\u0633\u06CC \u06CC\u06A9 \u0645\u0648\u0636\u0648\u0639 \u0627\u0632 dar\u00FCber nachdenken \u0648 \u0628\u0631\u0627\u06CC \u067E\u0631\u0633\u06CC\u062F\u0646 \u0646\u0638\u0631 \u0627\u0632 Was denkst du dar\u00FCber? \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u0645\u06CC\u200C\u0634\u0648\u062F.",
      "Do you mean reflecting further or expressing an opinion? Compare dar\u00FCber nachdenken with Was denkst du dar\u00FCber?",
      "Meinst du weiteres \u00DCberlegen oder eine Meinung? Vergleiche dar\u00FCber nachdenken mit Was denkst du dar\u00FCber?",
    ][i];
  if (
    // "was wir gemacht haben und was er gelesen hat" are two clauses.
    /\b(?:habe|hat|haben|hast) (?:(?!(?:und|oder|aber|sondern|sowie|als|wie|dass|weil|ob|wenn|was|wer|wo|wann|warum|woher|wohin|welche[mnrs]?) )\p{L}+ ){1,9}(?:gegessen|geschrieben|gelernt|gelesen|bekommen|gemacht) (?:habe|hat|haben|hast)(?:,|\.|$)/u.test(
      text,
    )
  )
    return [
      "در یک جملهٔ اصلی فعل کمکی را فقط یک بار بیاور. اول بخش کوتاه را با habe و شکل سوم فعل بساز، بعد دلیل را با weil اضافه کن.",
      "Use the auxiliary just once in the main clause. Finish the perfect tense before adding a reason with weil.",
      "Benutze das Hilfsverb im Hauptsatz nur einmal. Bilde zuerst das Perfekt, dann den Grund mit weil.",
    ][i];
  if (
    /\bmit (?:dem|einem) \p{L}+ ([A-ZÄÖÜ]\p{L}+) mit (?:dem|einem) \p{L}+ \1\b/u.test(
      text,
    )
  )
    return [
      "دو بار عبارت ابزار را گفته‌ای. یکی را نگه دار. mit dem برای وسیلهٔ مشخص و mit einem برای یک وسیله است. صفت در هر دو حالت به −en ختم می‌شود.",
      "Keep one phrase. Mit dem is definite and mit einem is indefinite. The adjective takes -en in both.",
      "Nenne das Werkzeug einmal. Vergleiche mit dem und mit einem. Das Adjektiv endet in beiden Fällen auf -en.",
    ][i];
  if (/^Wie viel dauer(?:t)? /iu.test(text))
    return [
      "برای پرسیدن مدت، جمله را با Wie lange dauert …? شروع کن. Wie viel دربارهٔ مقدار است.",
      "For duration ask Wie lange dauert …? Wie viel asks about quantity.",
      "Bei einer Zeitdauer fragst du mit Wie lange dauert …? Wie viel fragt nach der Menge.",
    ][i];
  if (
    /^(?:Ich habe|Wir haben|Er hat|Sie hat) (?:in|an|vor) (?:der|dem) [^,.!?]{2,52} warten[.!]?$/u.test(
      text,
    )
  )
    return [
      "هنوز منتظری یا قبلاً منتظر بودی؟ برای حال از ich warte و برای گذشته از ich habe gewartet استفاده کن.",
      "Are you waiting now or did you wait earlier? Compare ich warte and ich habe gewartet.",
      "Wartest du jetzt oder hast du schon gewartet? Vergleiche ich warte und ich habe gewartet.",
    ][i];
  if (
    /\b(?:habe|haben|hat) (?:ich |wir )?[^.,]{0,40}\b(?:ein|eine|das|die) (?:vierteles|kleines|halbes) [A-ZÄÖÜ]\p{L}+, (?:eines|einer) /u.test(
      text,
    ) ||
    /\b(?:Viertel|Hälfte) [A-ZÄÖÜ]\p{L}+, (?:eines|einer) /u.test(text)
  )
    return [
      "اول مقدار را بگو و بعد بگو از چه چیزی. مثلاً ein Viertel eines kleinen Kuchens. لازم نیست اسم را دو بار بگویی.",
      "Give the quantity, then the genitive. For example, ein Viertel eines kleinen Kuchens.",
      "Nenne erst den Anteil, dann den Genitiv. Zum Beispiel ein Viertel eines kleinen Kuchens.",
    ][i];
  if (
    /\b(?:habe|hat|haben) (?:mir|mich) gedacht, dass (?:Ihre|meine|seine) Sekretariat (?:beantwortet|antworten)/u.test(
      text,
    )
  )
    return [
      "اول مشخص کن چه کسی پاسخ می‌دهد. اگر دفتر پاسخ می‌دهد، das Sekretariat فاعل است. برای «فکر کرده بودم» از ich hatte angenommen استفاده کن.",
      "Identify who replies first. Das Sekretariat can be the subject. Ich hatte angenommen introduces an assumption.",
      "Wer antwortet? Das Sekretariat kann das Subjekt sein. Beginne die Annahme mit ich hatte angenommen.",
    ][i];
  if (
    /^(?:Bitte )?(?:[Pp]lanen|[Oo]rganisieren) Sie für (?:Abholung|Lieferung)\b/u.test(
      text,
    )
  )
    return [
      "اگر هدفت تعیین وقت است، از einen Termin für die Abholung یا einen Termin für die Lieferung استفاده کن. درخواست را با Bitte vereinbaren Sie شروع کن.",
      "For an appointment, start with Bitte vereinbaren Sie einen Termin and add für die Abholung or für die Lieferung.",
      "Beginne eine Terminanfrage mit Bitte vereinbaren Sie einen Termin und ergänze für die Abholung oder für die Lieferung.",
    ][i];
  if (
    /\b(?:gern|gerne) rufe ich auf (?:diese|die) (?:Nummer|Telefonnummer) und einen Termin vereinbaren/iu.test(
      text,
    )
  )
    return [
      "اول تماس را با Ich rufe unter dieser Nummer an کامل کن. بعد هدف را با um einen Termin zu vereinbaren اضافه کن.",
      "Complete the call with Ich rufe unter dieser Nummer an, then add um einen Termin zu vereinbaren.",
      "Bilde erst den Hauptsatz Ich rufe unter dieser Nummer an. Ergänze danach um einen Termin zu vereinbaren.",
    ][i];

  if (
    /(?:\b(deswegen|deshalb|mit dem|einen termin|der titel|ein kleinen)[, ]+?\1\b|\b(?:deswegen|deshalb) ich \p{L}+ ich\b|\bmit dem einen einem\b|\bmit kleine[srn]? mit\b)/iu.test(
      text,
    )
  )
    return [
      "به نظر می‌رسد بخشی از جمله را دوباره شروع کرده‌ای. اول فقط فاعل و فعل را یک بار بگو. بعد بقیهٔ جمله را اضافه کن.",
      "This sounds like a restart. Say the subject and verb once before adding the rest.",
      "Das klingt nach einem neuen Anlauf. Sag zuerst Subjekt und Verb nur einmal. Ergänze dann den Rest.",
    ][i];
  if (
    /\b(?:auf|au|an) dem \((?:am|auf dem)\) (?:Stuhl|Tisch|Sofa|Schreibtisch)\b/u.test(
      text,
    )
  )
    return [
      "اول معنی را انتخاب کن. am یعنی an dem، کنارِ چیزی. برای روی چیزی از auf استفاده کن. یک شکل را بدون پرانتز بنویس.",
      "Choose between am (an dem, at) and auf (on). Try one form without parentheses.",
      "Wähle zwischen am (an dem) und auf. Versuche nur eine Variante ohne Klammern.",
    ][i];
  if (
    /^(?:Ich habe|Er hat|Sie hat|Wir haben) (?:ein|eine|das|die|den|einen) (?:\p{Ll}+ )?(?:Heft|Buch|Brötchen|Messer|Handy|Brot|Karte|Stift) (?:in die (?:Tasche|Tüte|Schublade|Kiste)|auf den (?:Tisch|Stuhl))\.?$/u.test(
      text,
    )
  )
    return [
      "منظورت زمان حال است یا گذشته؟ برای حال از lege و برای گذشته از habe … gelegt استفاده کن. زمان را خودت انتخاب کن.",
      "Do you mean now or in the past? Compare ich lege with ich habe … gelegt.",
      "Meinst du jetzt oder früher? Vergleiche ich lege mit ich habe … gelegt.",
    ][i];
  if (
    /\b(?:werde|wird|werden)\b.*\b(?:Praxis|Arztpraxis|Ärztin)\b[^,.]*, um (?:fragen zu|zu fragen), ob (?:einen|einem|eine|am)\b/u.test(
      text,
    )
  )
    return [
      "اول جملهٔ اصلی را با anrufen کامل کن. بعد با um zu fragen ادامه بده و پس از ob فاعل را مشخص کن.",
      "Complete the main clause with anrufen. Continue with um zu fragen and name the subject after ob.",
      "Vervollständige zuerst den Hauptsatz mit anrufen. Nutze dann um zu fragen und nenne das Subjekt nach ob.",
    ][i];
}
