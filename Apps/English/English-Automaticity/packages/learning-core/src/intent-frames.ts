// Small, inspectable cross-language frames for a Persian plan and a learner
// sentence. A shared noun alone is not evidence that the two actions match.
export type Language = "en" | "de";
export type Frame = {
  text: string;
  event: string | null;
  negative: boolean | null;
};
type EventRow = readonly [string, RegExp, RegExp, RegExp];
// Require a device in the same clause. "Turn off the road" and "einen Gang
// einschalten" are unrelated to the learner switching a device on or off.
function deviceEvent(on: boolean): EventRow {
  const fa = on ? "روشن" : "خاموش";
  const en = on ? "on" : "off";
  const de = on ? "ein" : "aus";
  const device = String.raw`\b(?:tv|television|computer|laptop|light(?:s)?|radio|phone|monitor|screen|lamp)\b`;
  const object = String.raw`(?:(?:the|a|my|your|our|his|her|their|this|that) )?${device}`;
  return [
    on ? "switchOn" : "switchOff",
    new RegExp(
      `(?:^| )(?:تلویزیون|چراغ|رایانه|کامپیوتر|لامپ|رادیو|گوشی|تلفن|موبایل|لپ تاپ)(?: [^ ،]{1,14}){0,4} ${fa} (?:ن?کرد|ن?کن|ن?می کن|بکن)`,
      "u",
    ),
    new RegExp(
      String.raw`\b(?:turn|switch)(?:ed|es|s|ing)? (?:${object} ${en}\b|${en} ${object})`,
      "iu",
    ),
    new RegExp(
      String.raw`^(?=[^,;]*\b(?:fernseher|computer|laptop|licht|radio|bildschirm|lampe|handy|telefon|monitor)\b)[^,;]*\b(?:${de}(?:geschaltet|schalt\w*)|schalt\w*\b[^,;]{0,80}\b${de})\b`,
      "iu",
    ),
  ];
}
const events: EventRow[] = [
  deviceEvent(true),
  deviceEvent(false),
  [
    "announce",
    /اعلام (?:ن?کرد|ن?کن|بکن|ن?می کن|ن?شد|شود)/u,
    /\bannounc(?:e|es|ing|ed)\b/iu,
    /\b(?:bekannt(?: ?(?:gab(?:en|st|t)?|gegeben|gibt|geben|gebe|gibst))|kündig\w* [^,;]{0,40}an|angekündigt|verkündet)\b/iu,
  ],
  [
    "publish",
    /منتشر (?:ن?کرد|ن?کن|بکن|ن?می کن|ن?شد|شود)/u,
    /\bpublish(?:es|ed|ing)?\b/iu,
    /\bveröffentlich(?:en|t|te|ten|st|e)\b/iu,
  ],
  [
    "sleep",
    /(?:^| )(?:ن?خوابید|ن?می خواب|بخواب|نخواب)/u,
    /\b(?:slept|sleep(?:s|ing)?)\b/iu,
    /\b(?:schlaf(?:e|en|t)|schläf(?:t|st)|schlief\w*|geschlafen)\b/iu,
  ],
  [
    "eat",
    /(?:^| )(?:چیزی|برنج|صبحانه|غذا|شام|نهار|ناهار|نان|میوه|ساندویچ|سیب|سوپ|خوراک|گوشت|پیتزا|سالاد|کیک|شکلات|ماهی)(?: [^ ،]{1,14}){0,4} (?:ن?خورد|ن?می خور|بخور|نخور)/u,
    /\b(?:eat(?:en|s|ing)?|ate)\b/iu,
    /(?<!\p{L})(?:ess(?:e|t|en)|isst|aß(?:en|t)?|gegessen)(?!\p{L})/u,
  ],
  [
    "live",
    /زندگی (?:ن?می کن|ن?کرد|کن|بکن)|ساکن (?:هست|نیست|بود|نبود)/u,
    /\b(?:live|lives|lived|living) (?:in|here|there|near|abroad|with|on|at|alone)\b/iu,
    /\b(?:wohn(?:e|en|st|t|te|ten)|gewohnt|leb(?:e|en|st|t|te|ten)|gelebt)\b/iu,
  ],
  [
    "wait",
    /(?:^| )منتظر(?: [^ ،]{1,14}){0,5} (?:ن?می مان|ن?ماند|بمان|نمان|ن?بود|هست|نیست)/u,
    /\bwait(?:s|ed|ing)?\b/iu,
    /\b(?:wart(?:e|est|et|en|ete|eten)|gewartet)\b/iu,
  ],
  [
    "sign",
    /(?:^| )امضا(?:ء)? (?:ن?کرد|ن?کن|بکن|ن?می کن|ن?شد|شود)/u,
    /\bsign(?:ed|ing|s)?\b(?! (?:of|up|in|out)\b)/iu,
    /\b(?:unterschr(?:eib|ieb)|unterzeichn)/iu,
  ],
  // Match a viewing predicate, not a television set, a wristwatch or a film
  // mentioned as the object of an unrelated action.
  [
    "watch",
    /(?:^| )(?:تلویزیون|فیلم|سریال|برنامه|مسابقه|اخبار)(?: [^ ،]{1,14}){0,4} (?:تماشا (?:ن?کرد|ن?کن|ن?می کن)|نگاه (?:ن?کرد|ن?کن|ن?می کن)|ن?دید|ن?می بین|نبین|ببین)/u,
    /\b(?:watch(?:ed|es|ing)?|saw|see|seen|seeing) (?:a |an |the |some |our |that |this )?(?:tv|television|movie|film|series|match|show|news|game|programme?)\b/iu,
    /\b(?:ferngesehen|fernseh(?:en|e|t)|fernsiehst|fernsieht)\b|\b(?:seh(?:e|en|t)|siehst|sieht|sah(?:en|st|t)?|schau(?:e|en|t|te|ten|st))\b[^,;]{0,62}\bfern\b|\b(?:film|serie|fernsehen|sendung|nachrichten|spiel)\b[^,;]{0,55}\b(?:gesehen|geschaut|angesehen|angeschaut)\b|\b(?:schau(?:e|en|t|te|ten|st)|seh(?:e|en|t)|siehst|sieht|sah(?:en|st|t)?) (?:kein\w* |nicht )?(?:einen |den |eine |die |das )?(?:film|serie|fernsehen|sendung|nachrichten|spiel)\b/iu,
  ],
  [
    "find",
    /(?<!(?:کاهش|افزایش|ادامه|پایان|تغییر|بهبود|توسعه|رشد) )پیدا (?:کرد|کن|نکرد|می|نمی|نکن)|(?:^| )را ن?یافت/u,
    /\b(?:find|found|finds|finding)\b/iu,
    /\b(?:find\w*|fand\w*|gefunden)\b/iu,
  ],
  [
    "rain",
    /باران|بارون|ببار|نبار/,
    /\brain(?:s|ed|ing|y)?\b/iu,
    /\breg(?:nen|net|nete|en|nerisch)\b|geregnet/iu,
  ],
  [
    "cancel",
    /لغو|کنسل/,
    /\bcancel\w*|\bcall(?:s|ed|ing)?\b.{0,28}\boff\b/iu,
    /\babsag|\babgesagt|\bsag\w*\b.{0,60}\bab\b|\bstornier/iu,
  ],
  ["save", /ذخیره/, /\bsav(?:e|es|ed|ing)\b/iu, /speicher/iu],
  [
    "lose",
    /از دست|گم کرد|باخت/,
    /\b(?:los(?:e|es|ing)|lost|miss(?:es|ed|ing)? (?:(?:the|his|her|my|our|your|their|a|an) )?(?:ceremony|flight|bus|train|appointment|deadline|meeting|class|opportunity|chance|event|concert|performance|show|exam|wedding|connection|party))\b/iu,
    /\b(?:verl(?:ier|or)|verpass)/iu,
  ],
  [
    "go",
    /(?:^| )(?:ن?می )?(?:روم|روی|رود|رویم|روید|روند|ن?رفت\S*|برو\S*|نرو\S*)(?:$|[ .،])/,
    // "Going to read" expresses a plan. A concrete destination is motion.
    /\b(?:(?:left|leave|leaves)(?=$|[, .]?$)|go|went|gone|goes|going(?! to \w+)|going to (?:school|hospital|university|(?:the|a|an|my|our|your|his|her|their) (?:museum|office|school|library|park|cinema|theater|theatre|supermarket|restaurant|airport|station|hospital|beach|university|gym|bank|hotel)))\b/iu,
    /\b(?:geh(?:e|t|en|st)?|ging\w*|gegangen|fahr(?:e|en|t)?\b|fähr(?:st|t)\b|fuhr\w*|gefahren)\b/iu,
  ],
  [
    "come",
    /(?:^| )(?:آمد|نیامد|ن?می آی|بیای|بیام|بیاد|نیای)/,
    /\b(?:come|comes|came|coming)\b/iu,
    /\b(?:komm(?:e|en|t|st)?|kam(?:en|st|t)?|gekommen)\b/iu,
  ],
  [
    "send",
    /فرست|ارسال/,
    /\b(?:send|sends|sending|sent|mail(?:ed)?)\b/iu,
    /\b(?:(?:ab|ver|zu|weg|ein|weiter)?(?:ge)?(?:schick(?:e|en|t|st|te|test|ten|tet)?|send(?:e|en|et|est|ete|etest|eten|etet)|sandt(?:e|en|est|et)?))\b/iu,
  ],
  ["receive", /دریافت/, /\breceiv/iu, /erhalt|erhielt|bekomm|bekam/iu],
  [
    "stay",
    /(?:^| )(?:ن?ماند|ن?می مان|بمان)/u,
    /\bstay(?:ed|s|ing)?\b|\bremain\w*\b/iu,
    /\b(?:bleib|blieb|geblieb)/iu,
  ],
  [
    "work",
    /کار (?:ن?می |ن?کرد|کن|بکن)|مشغول به کار/,
    /(?<!\b(?:my|his|her|your|our|the|their|its|at) )\bwork(?:s|ed|ing)?\b/iu,
    /\b(?:arbeit(?:e|est|et|en)|gearbeitet)\b/iu,
  ],
  [
    "read",
    // Pair a reading verb with written material. Persian خواندن can also
    // mean singing, and an English reading can just be a noun.
    /(?:^| )(?:گزارش|نامه|کتاب|پیام|مقاله|متن|مجله|روزنامه|قرارداد|توافق|توافقنامه|سند|داستان|یادداشت|ایمیل|پرونده)(?: [^ ،]{1,14}){0,6} (?:ن?خواند|ن?می خوان|بخوان|نخوان)/u,
    /\bread(?:s|ing)? (?:the |a |an |this |that |my |your |his |her |our |their )?(?:(?:preliminary|draft|final|original|confidential|revised|latest|full|first|second|new|written) )?(?:agreements?|reports?|letters?|books?|messages?|articles?|texts?|magazines?|newspapers?|contracts?|documents?|story|stories|notes?|emails?|files?)\b/iu,
    /^(?=[^,;]*\b(?:bericht(?:e|en)?|brief(?:e|en)?|buch|bücher|nachricht(?:en)?|artikel|text(?:e)?|zeitschrift|zeitung|vertrag|vertragsdetails|vertragsbedingungen|vereinbarung|abkommen|dokument(?:e)?|geschichte|notiz|e-mail|datei)\b)[^,;]*\b(?:lese|lesen|liest|lest|las|lasen|gelesen)\b/iu,
  ],
  [
    "study",
    /(?:^| )(?:درس(?: |$)|مطالعه|یاد (?:گرف|می|نمی))/u,
    /\b(?:stud(?:y|ies|ied|ying)|learn\w*)\b/iu,
    /lern|studier/iu,
  ],
  [
    "call",
    /تماس|زنگ (?:بزن|نزن|ن?زد|می|نمی)/,
    // A possessed device ("my phone") is not a second action in this clause.
    /\b(?:(?<!\b(?:a|the|my|his|her|your|our|their|this|that|mobile|cell) )phon(?:e[sd]?|ing)\b|call(?![^,]{0,40}\boff\b)|rang|ring)/iu,
    /\b(?:(?:an|ange|zurück|zurückge)?ruf|(?:an|zurück)?rief|telefonier)/iu,
  ],
  ["pay", /پرداخ|پرداز/, /\b(?:pay|pays|paid|paying)\b/iu, /zahl/iu],
  [
    "meet",
    /ملاقات|دیدار|همدیگر را/,
    /\b(?:met|meet|meets)\b/iu,
    /\b(?:triff|treff|traf|getroff)/iu,
  ],
  ["help", /کمک/, /\bhelp\w*\b/iu, /\b(?:helf|hilf|half|geholf)/iu],
  [
    "know",
    /دانست|می دان|نمی دان|خبر داش/,
    /\b(?:know|knows|knew|known)\b/iu,
    /\b(?:weiß|wiss|wusst|wüsst|gewusst)/iu,
  ],
  [
    "arrive",
    /(?:^| )(?:ن?رسید|(?:ن?می |ن|ب)رس(?:م|ی|د|یم|ند|ید)(?=$|[ ،]))/u,
    /\b(?:arriv|reach)/iu,
    /\b(?:ankomm|ankam|angekomm|erreich)|\b(?:komm|kam)\w* .{0,32}\ban\b/iu,
  ],
  ["open", /باز (?:شد|کرد|می|نمی|کن)/, /\bopen(?:s|ing|ed)?\b/iu, /öffn/iu],
  [
    "close",
    /(?:^| )(?:ن?بست(?:م|ی|یم|ید|ند)?|بسته(?= (?:شد|است|بود|می شود))|(?:ن?می |ب|ن)بند(?:م|ی|د|یم|ید|ند)?)(?= |$)/,
    /\bclos(?:e|es|ing|ed)\b/iu,
    /\b(?:schließ(?:e|en|t|st)?|schloss(?:en|t)?|geschlossen)\b/iu,
  ],
  [
    "approve",
    /پذیرف|می پذیر|قبول|تأیید|تایید|تصویب|موافق/,
    /\b(?:approv|accept(?!ance)|agree(?:s|d|ing)?\b|adopt|confirm)/iu,
    /akzeptier|genehmig|zugestimmt|stimm\w* .{0,50}\bzu\b|bestätig|angenommen/iu,
  ],
  [
    "reject",
    /(?:^| )رد (?:کرد|کن|شد|ن?می)/,
    /\b(?:reject|refus|declin(?:e|ed|es|ing) (?:to |the (?:offer|proposal|invitation)))/iu,
    /ablehn|abgelehnt|lehn\w* .{0,50}\bab\b/iu,
  ],
  [
    "increase",
    /افزایش|زیاد شد|بالا رفت/,
    /\b(?:increas|ris(?:e|ing)|rose|risen|grew|grow)/iu,
    /\b(?:steig|stieg|gestieg|erhöh|wuchs|zugenommen)/iu,
  ],
  [
    "decrease",
    /کاهش|کم شد|پایین آمد/,
    /\b(?:decreas|reduc|declin(?!\w* (?:to |the (?:offer|proposal|invitation)))|fell|fall|drop)/iu,
    /\b(?:sink|sank|gesunk|senk|gesenkt|verringert|abgenommen)/iu,
  ],
  [
    "buy",
    /خرید|می خر|بخر/,
    /\b(?:buy(?:s|ing)?\b|bought|purchas)/iu,
    /\b(?:kauf\w*|gekauft)\b/iu,
  ],
  [
    "sell",
    /فروخت|می فروش|بفروش/,
    /\b(?:sell(?:s|ing)?|sold)\b/iu,
    /\bverkauf\w*\b/iu,
  ],
  [
    "win",
    /برنده|پیروز/,
    /\b(?:win|wins|won(?![\u2019\u0027]t))\b/iu,
    /\b(?:gewinn|gewann|gewonnen)/iu,
  ],
  [
    "postpone",
    /عقب انداخت|موکول|تعویق/,
    /\b(?:postpon|reschedul|put off)/iu,
    /verschieb|verschob|verleg/iu,
  ],
  [
    "finish",
    /تمام (?:شد|کرد|کن|می|نمی)|پایان (?:یافت|می|داد|ده|بد|رسید)|تکمیل/,
    /\b(?:finish|end(?:s|ed)?\b(?! of\b)|complet)/iu,
    /beend|abgeschlossen|fertig/iu,
  ],
  [
    "drink",
    /(?:^| )(?:ن?می نوش|ن?نوشید|بنوش)/u,
    /(?<!\b(?:the|a|his|her|my|your|our|their) )\b(?:drink(?:s|ing)?|drank|drunk)\b/iu,
    /\b(?:trink|trank|getrunk)/iu,
  ],
  [
    "review",
    /بررسی|بازبینی|ارزیابی/u,
    /\b(?:review|examin|inspect|evaluat|check)\w*\b/iu,
    /(?<!\p{L})(?:geprüft|überprüf(?:t|en|te|ten|st|e)\b|prüf(?:t|e|st|en)|untersuch(?:e|t|st|en|te|ten|test|tet)\b|kontrollier)/iu,
  ],
  [
    "start",
    /شروع|آغاز/,
    /\b(?:start|beg(?:in|an|un))/iu,
    /beginn|begann|begonnen|angefangen|anfang/iu,
  ],
];
const opposites = [
  ["buy", "sell"],
  ["send", "receive"],
  ["increase", "decrease"],
  ["approve", "reject"],
  ["open", "close"],
  ["lose", "win"],
  ["postpone", "cancel"],
  ["start", "finish"],
  ["switchOn", "switchOff"],
];
export function opposite(a: Frame, b: Frame) {
  return (
    !!a.event &&
    !!b.event &&
    a.event !== b.event &&
    opposites.some((pair) => pair.includes(a.event!) && pair.includes(b.event!))
  );
}
export function normalizePlan(value: string) {
  return value
    .normalize("NFC")
    .replace(/[يى]/gu, "ی")
    .replace(/ك/gu, "ک")
    .replace(/[\u064B-\u065F\u0670\u0640]/gu, "")
    .replace(/[\u200c\u200d]/gu, " ")
    .replace(/[۰-۹٠-٩]/gu, (d) => String(d.charCodeAt(0) & 15))
    .replace(/\s+/gu, " ")
    .trim();
}
function polarity(s: string, script: Language | "fa") {
  if (script === "fa") {
    if (
      /نه تنها|نه فقط|هیچ|هرگز|به جز|مگر اینکه|بعید|احتمال کم|نشدنی نیست|نمی توان گفت|نیازی نیست|لازم نیست|نباید|شاید|ممکن است/.test(
        s,
      )
    )
      return null;
    const n = s.match(
      /(?:^|[\s،])(?:نمی|نخواه|نیست|ندار|نداشت|نکرد|نشد|نکن|نبار|نرفت|نرو|نیا|نبود|نباش|نمان|نفرست|نرس|نتوان|نپردا|نپذیر|نخرید|نبست|نخور|نخواب|نخوان|نداد|نگرف|نگفت|نریخت|نشو|نزن|نزد(?:م|ی|یم|ید|ند)?(?= |$|،)|ندید|نبین)/gu,
    );
    return n && n.length > 1 ? null : !!n;
  }
  // Leave negative pronouns to the group-quantity check. For instance,
  // 'Nobody came' does not describe a positive event.
  if (
    /\b(?:not (?:far|long|many|much|very|enough|too|always)|nicht (?:weit|lange|genug|immer|viel|sehr|zu)|not (?:only|just|until|necessarily|unlikely|impossible|without|fail)|no more than|no less than|no later|no sooner|not all|nobody|none|niemand|anything but|hardly|barely|seldom|rarely|neither|without|kein problem|nicht (?:nur|erst|alle|unbedingt|ohne)|weder|kaum|selten|ohne)\b/iu.test(
      s,
    )
  )
    return null;
  const n = s.match(
    /\b(?:no|never|not|cannot|unable to|fail(?:ed|s)? to|nicht|nichts|nie|niemals|kein(?:e|em|er|en|es)?)\b|n['’]t\b/giu,
  );
  return n && n.length > 1 ? null : !!n;
}
export function frame(text: string, lang: Language | "fa"): Frame {
  let matches = events.filter((row) =>
    row[lang === "fa" ? 1 : lang === "en" ? 2 : 3].test(text),
  );
  // A gerund or noun can describe the event that starts or ends, and
  // a review board is an actor. Do not compare the noun as a second action.
  const has = (id: string) => matches.some(([name]) => name === id);
  if (lang === "fa" && has("wait"))
    matches = matches.filter(([name]) => name !== "stay");
  if (
    has("review") &&
    ((lang === "fa" &&
      /(?:بررسی|بازبینی|ارزیابی) (?:را )?(?:آغاز|شروع|پایان|تمام)|هیئت (?:بازبینی|بررسی)/u.test(
        text,
      )) ||
      (lang === "en" &&
        /\breview (?:began|started|ended|finished|board|committee)\b|\b(?:start|begin|end|finish)(?:s|ed)? (?:the|its|our|their|his|her|my) review\b/iu.test(
          text,
        )))
  )
    matches = matches.filter(([name]) => name !== "review");
  if (lang === "de" && matches.some(([name]) => name === "arrive"))
    matches = matches.filter(([name]) => name !== "come");
  if (
    lang === "en" &&
    /\b(?:start(?:ed|s)?|began|begin|finish(?:es|ed)?) work\b/iu.test(text)
  )
    matches = matches.filter(([name]) => name !== "work");
  // A coordinated clause can contain a negation referring to the other verb.
  const compound =
    lang === "fa"
      ? / و | اما | ولی | که /u.test(text)
      : /\b(?:and|but|or|that|und|aber|oder|dass|sondern)\b/iu.test(text);
  return {
    text,
    event: matches.length === 1 ? matches[0]![0] : null,
    negative: compound ? null : polarity(text, lang),
  };
}
export type Relation = "if" | "cause" | "contrast" | "before" | "after";
type Paired = {
  relation: Relation;
  dependent: Frame;
  main: Frame;
  only: boolean;
  inverted: boolean;
};
export function splitFrame(text: string, lang: Language | "fa"): Paired | null {
  const fa = lang === "fa";
  // A short Persian time clause can interrupt the main subject and verb.
  // Align it before comparing timelines, preserving ambiguous parses.
  if (fa)
    text = text.replace(
      /^(قطار|اتوبوس|هواپیما|تاکسی|مهمان|علی|سارا) ((?:قبل|پیش|پس|بعد) از (?:این|آن) ?که (?:من|ما|او|آنها|آن ها|شما|تو) (?:ن?رفت(?:م|ی|یم|ید|ند)?|ن?آمد(?:م|ی|یم|ید|ند)?)) ?[،,]? (ن?رسید|آمد|رفت)$/u,
      "$2، $1 $3",
    );
  const marker = fa
    ? /(?:^| )((?:فقط |تنها )?(?:اگر|در صورتی که)|(?:قبل|پیش|پس|بعد) از (?:این|آن) ?که|با این که|با اینکه|با آن ?که|هرچند|گرچه|اگرچه|با وجود اینکه|از آنجا که|زیرا|چون|به دلیل اینکه)(?= )/u
    : lang === "en"
      ? // In English, "falls" can be the verb in a clause such as "if the cost falls".
        /\b(before|after|only if|if|unless|although|even though|because(?! of\b))\b/iu
      : /\b(bevor|nachdem|nur wenn|wenn|falls|obwohl|weil)\b/iu;
  const inverted =
    !fa &&
    !marker.test(text) &&
    /^(?:(?:had|were) (?:I|you|he|she|it|we|they)|(?:hätte|wäre|hätten|wären|wärst|hättest) (?:ich|du|er|sie|es|wir|ihr))\b/iu.test(
      text,
    );
  const match = marker.exec(text);
  if (!match && !inverted) return null;
  const cue = match?.[1]?.toLowerCase() ?? "";
  let head = match
    ? text.slice(0, match.index).trim().replace(/[,،]$/u, "")
    : "";
  const rest = match ? text.slice(match.index + match[0].length).trim() : text;
  const nested = marker.exec(rest);
  // Time adjuncts in a condition do not change which clause is the outcome.
  // Other nested relationships need a fuller parse, so leave those unassessed.
  if (
    nested &&
    !(
      /^(?:if|unless|only if|wenn|falls|اگر|فقط اگر)$/iu.test(cue) &&
      /^(?:before|after|bevor|nachdem|قبل |پیش |پس |بعد )/iu.test(nested[1]!) &&
      !marker.test(rest.slice(nested.index + nested[0].length))
    )
  )
    return null;
  const only =
    /^(?:فقط|تنها|only|nur) /u.test(cue) ||
    (cue === "wenn" &&
      (/\bnur(?: (?:dann|an|zu|ab|auf|mit|ein|aus|vor|statt|teil|zurück|weiter))?$/iu.test(
        head,
      ) ||
        (/\b(?:kann|könn(?:en|t)|kannst|will|wollen|werde\w*|wird|darf|dürfen|würde\w*)\b/iu.test(
          head,
        ) &&
          /\bnur \p{Ll}{2,}(?:en|ern|eln)$/u.test(head))));
  if (only && cue === "wenn") head = head.replace(/\s*nur$/iu, "").trim();
  // The comma before a German complement belongs to the same claim,
  // e.g. "Wenn …, steht fest, dass …". It does not open a third condition.
  let parts = rest
    .split(lang === "de" ? /[,،](?!\s*dass\b)/iu : /[,،]/u)
    .map((s) => s.trim());
  // Omitted comma in a draft. Require an overt clause boundary rather than
  // splitting on any verb or pronoun in a multi-verb construction.
  if (!head && parts.length === 1 && !inverted) {
    const pivot = fa
      ? /^(.{0,85}?(?:ببارد|بارید|نبارد|بیای(?:د|م|ی|یم|ند|ید)|نیای(?:د|م|ی|یم|ند|ید)|نیامد|برس(?:د|یم|ند|ی|م|ید)|نرس(?:د|یم|ند|ی|م|ید)|کن(?:م|د|یم|ند|ی|ید)|کرد(?:م|ی|یم|ید|ند)?|بود(?:م|ی|یم|ید|ند)?|باش(?:م|ی|د|یم|ید|ند))) (.{3,})$/u
      : lang === "en"
        ? /^(.{3,85}\S) ((?:i|you|he|she|it|we|they) (?:will|won't|would|can|should|could|must|can't|wouldn't|do|don't|does|doesn't|might|may) .+)$/iu
        : null;
    const found = pivot?.exec(rest);
    if (found && frame(found[1]!, lang).event) parts = [found[1]!, found[2]!];
  }
  if ((head && parts.length !== 1) || (!head && parts.length !== 2))
    return null;
  const dep = parts[0],
    main = head || parts[1];
  if (!dep || !main) return null;
  const dependent = frame(dep, lang);
  if (cue === "unless" && dependent.negative !== null)
    dependent.negative = !dependent.negative;
  return {
    relation: /^(?:قبل|پیش|before|bevor)/u.test(cue)
      ? "before"
      : /^(?:بعد|پس|after|nachdem)/u.test(cue)
        ? "after"
        : /^(?:چون|زیرا|از آنجا که|به دلیل اینکه|weil|because)$/u.test(cue)
          ? "cause"
          : /^(?:هرچند|گرچه|اگرچه|با این که|با اینکه|با آن ?که|با وجود اینکه|although|even though|obwohl)$/u.test(
                cue,
              )
            ? "contrast"
            : "if",
    dependent,
    main: frame(main, lang),
    only,
    inverted,
  };
}
