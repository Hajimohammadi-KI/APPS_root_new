import { pluralThing } from "./counted-nouns";
import { germanPlural, nounGender } from "./german-noun-review";
import { mannerExample } from "./manner-or-quality";
import { drinksPeople } from "./person-or-thing";
import { englishOpenChoice } from "./english-open-choices";
import { numberQuestion } from "./numbered-things";
import { personWord } from "./german-subjects";
import {
  bothNumbers,
  hypotheticalOrder,
  spokenCondition,
} from "./german-word-roles";

// An optional comparison is not an edit. Choose at most one short, locally
// explainable example. No example is used by grading or the answer key.
type Support = "fa" | "en" | "de";
export interface UsageNote {
  readonly kind: "meaning" | "style" | "example" | "clarify" | "grammar";
  readonly message: string;
  readonly example: string;
}
function notes(support: Support) {
  return (
    kind: UsageNote["kind"],
    example: string,
    fa: string,
    en: string,
    de: string,
  ): UsageNote => ({
    kind,
    example,
    message: { fa, en, de }[support],
  });
}
type Note = ReturnType<typeof notes>;

function english(s: string, n: Note) {
  // Work kann auch ein Nomen sein. Die Taetigkeit als Gerundium anbieten.
  if (
    /^(?:I am|She is|He is|We are|They are) accustomed to work under pressure[.!]?$/u.test(
      s,
    )
  )
    return n(
      "style",
      s.replace("to work under pressure", "to working under pressure"),
      "اگر منظورت عادت به انجام کار تحت فشار است، بعد از to در accustomed to از فعل ing استفاده کن. work به عنوان اسم نیز ممکن است.",
      "If you mean the activity, use working after accustomed to. Work can also be a noun.",
      "Wenn du die Tätigkeit meinst, verwende working nach accustomed to. Work kann auch ein Nomen sein.",
    );
  // The text alone cannot tell us which person provided the item.
  // Show both directions without asserting that the author meant one.
  if (
    /^(?:I|We|They) borrowed (?:a|the) (?:book|laptop|pen|bike|car|tablet|phone) (?:to|from) (?:my|our|their|a) (?:sister|brother|friend|colleague|classmate|teacher|neighbor|neighbour)[.!]?$/u.test(
      s,
    )
  )
    return n(
      "meaning",
      "borrow something from someone · lend something to someone",
      "چه کسی وسیله را گرفته است؟ برای قرض گرفتن از borrow … from و برای قرض دادن از lend … to استفاده کن.",
      "Who received the item? The borrower receives it and the lender gives it temporarily.",
      "Wer bekommt den Gegenstand? Mit borrow leihst du ihn dir aus, mit lend gibst du ihn weiter.",
    );
  // A polite imperative is already valid. Offer a softer option only as style.
  const fileRequest =
    /^Please send (me|us) ((?:the|your) (?:file|report|document|link|results))\.?$/u.exec(
      s,
    );
  if (fileRequest)
    return n(
      "style",
      "Could you please send " + fileRequest[1] + " " + fileRequest[2] + "?",
      "جملهٔ تو درست است. برای لحنی ملایم‌تر می‌توانی درخواست را به شکل پرسش بیان کنی.",
      "Your request is correct. A question can sound a little softer.",
      "Deine Bitte ist korrekt. Als Frage kann sie etwas zurückhaltender klingen.",
    );
  if (
    /^(?:I (?:sit|sat|am sitting|sit down)|(?:She|He) (?:sits|sat|is sitting)|(?:They|We) (?:sat|sit|are sitting)) on (?:the|a) table[.!]?$/u.test(
      s,
    )
  )
    return n(
      "meaning",
      "on the table · on a chair · at the table",
      "کجا نشسته‌ای؟ روی میز، روی صندلی یا پشت میز؟",
      "Do you mean on top of a table, on a chair or seated at a table?",
      "Meinst du auf dem Tisch, auf einem Stuhl oder am Tisch?",
    );
  if (
    /^(?:I|She|He|They|We) (?:went|go|goes|am going|is going|are going) to (?:the|a) library[.!]?$/u.test(
      s,
    )
  )
    return n(
      "meaning",
      "to the library · to the room",
      "اولی یعنی به کتابخانه و دومی یعنی به اتاق. مقصدت کدام است؟",
      "Which destination do you mean, a library or a room?",
      "Wohin gehst du, in die Bibliothek oder ins Zimmer?",
    );
  const noun =
    /^A ((?:small|new|red|large|fresh|little) (?:book|notebook|roll|knife|chair|bag|document|letter))\.?$/u.exec(
      s,
    );
  if (noun)
    return n(
      "meaning",
      "a " + noun[1] + " · the " + noun[1],
      "برای معرفی یک چیز از a و برای اشاره به مورد مشخص از the استفاده کن.",
      "A introduces one item. The points to a specific one.",
      "A führt etwas ein. The verweist auf etwas Bestimmtes.",
    );
  const request =
    /^((?:I|We) would be grateful if you) (send|give|provide|share|confirm|tell|call|reply|check|forward) ([a-zA-Z ]{2,65})\.?$/u.exec(
      s,
    );
  if (request)
    return n(
      "style",
      request[1] + " could " + request[2] + " " + request[3] + ".",
      "برای درخواست مؤدبانه‌تر، پیش از فعل از could استفاده کن.",
      "For a softer request, try could before the verb.",
      "Mit could klingt die Bitte höflicher.",
    );
  if (
    /^(?:I|We) (?:want to|would like to) (?:continue|finish) (?:my|our|the) (?:exercise|assignment|task) or (?:continue|finish|complete) it[.?]?$/u.test(
      s,
    )
  )
    return n(
      "meaning",
      "continue the task · finish the task",
      "منظورت ادامه دادن است یا به پایان رساندن؟",
      "Do you mean to keep working or to finish?",
      "Möchtest du weitermachen oder fertig werden?",
    );
  if (
    /^(?:I|We) (?:will|would like to|want to) call (?:the|my|our) doctor\.?$/u.test(
      s,
    )
  )
    return n(
      "meaning",
      "call the doctor · call the doctor's office",
      "منظورت تماس با خود پزشک است یا با مطب؟",
      "Are you calling the doctor or the office?",
      "Willst du die Person oder die Praxis anrufen?",
    );
  if (
    /^(?:My|The) (?:certificate|document|receipt|file) is attached\.?$/u.test(s)
  )
    return n(
      "style",
      "Please find the attached document.",
      "اگر نامه رسمی است، می‌توانی به پیوست هم این‌طور اشاره کنی.",
      "This is another way to mention an attachment formally.",
      "So kannst du in einem formellen Brief auch auf die Anlage hinweisen.",
    );
}

const genitive = {
  Buch: "Buches",
  Messer: "Messers",
  Heft: "Heftes",
  Brot: "Brotes",
  Brötchen: "Brötchens",
  Gerät: "Geräts",
  Glas: "Glases",
  Auto: "Autos",
} as const;
function germanFragments(s: string, n: Note) {
  const part =
    /\b(?:die|der|das) (Klinge|Farbe|Größe|Seite|Griff|Rand|Preis|Titel|Ende) ein (?:(?:klein|groß|alt|neu|scharf|rot)e[sn] ein )?(klein|groß|alt|neu|scharf|rot)e[sn] (Messer|Buch|Heft|Brot|Brötchen|Gerät|Glas|Auto)\.?$/iu.exec(
      s,
    );
  if (part && Object.hasOwn(genitive, part[3]!)) {
    const head = part[1]![0]!.toUpperCase() + part[1]!.slice(1).toLowerCase();
    const article = /^(?:Klinge|Farbe|Größe|Seite)$/u.test(head)
      ? "die "
      : head === "Ende"
        ? "das "
        : "der ";
    const phrase =
      article +
      head +
      " eines " +
      part[2]!.toLowerCase() +
      "en " +
      genitive[part[3] as keyof typeof genitive];
    return n(
      "clarify",
      phrase,
      "اگر منظورت «بخش یا ویژگیِ یک چیز» است، این ترکیب را یک‌بار بنویس. بعد فعل را جدا انتخاب کن. برای «بررسی کردن» می‌توانی از prüfen استفاده کنی.",
      "If you mean a part or property, use this group once. Choose the verb separately. Prüfen means to check.",
      "Für einen Teil oder ein Merkmal passt diese Gruppe einmal. Wähle das Verb getrennt, etwa prüfen für eine Kontrolle.",
    );
  }
  if (
    /\b(?:[Ii]ch habe|habe ich|[Ww]ir haben|haben wir)\b/u.test(s) &&
    /(?:im|in) باشگاه(?: |$)/u.test(s) &&
    /\b(?:Analysis|Analyse|Körperanalyse)\b/iu.test(s)
  )
    return n(
      "clarify",
      "Ich habe im Fitnessstudio eine Körperanalyse gemacht.",
      "اگر باشگاه ورزشی و سنجش ترکیب بدن را می‌گویی، این نمونه را با زمان خودت کامل کن. تاریخ را خودت اضافه کن.",
      "If you mean a body composition check at a gym, add your own date to this example.",
      "Falls du eine Körperanalyse im Fitnessstudio meinst, ergänze im Beispiel dein Datum.",
    );
  if (/\p{Script=Arabic}/u.test(s)) return;
  if (/^Setze mich(?: (?:jetzt|hier|dort|hin))?[.!]?$/u.test(s))
    return n(
      "clarify",
      "Ich setze mich. · Setz dich!",
      "اگر دربارهٔ خودت خبر می‌دهی، فاعل را بیاور. اگر به کسی می‌گویی بنشیند، از شکل دوم استفاده کن.",
      "For a statement about yourself, add the subject. The second version asks someone to sit down.",
      "Für eine Aussage über dich brauchst du das Subjekt. Die zweite Form ist eine Aufforderung.",
    );
  const adj =
    /^(des|eines|keines) (klein|groß|alt|neu|scharf|rot)es(?: …)?\.?$/iu.exec(
      s,
    );
  if (adj)
    return n(
      "example",
      adj[1]!.toLowerCase() + " " + adj[2]!.toLowerCase() + "en Buches",
      "اگر مالکیت می‌گویی، صفت را با پسوند en کامل کن و اسم را اضافه کن. اینجا کتاب فقط نمونه است.",
      "For a genitive, end the adjective in -en and add the noun. Book is just an example.",
      "Im Genitiv endet das Adjektiv hier auf -en. Ergänze ein Nomen, etwa Buch.",
    );
  const neg =
    /^[Kk]ein (Messer|Buch|Heft|Brot|Brötchen|Glas|Auto) oder keines \1(?:s|es)?[?.]?$/u.exec(
      s,
    );
  if (neg)
    return n(
      "meaning",
      "kein " +
        neg[1] +
        " · keines " +
        genitive[neg[1] as keyof typeof genitive],
      "شکل اول برای فاعل یا مفعول مستقیم خنثی است. شکل دوم در حالت ملکی می‌آید و پایان اسم هم عوض می‌شود.",
      "Use the first for a neuter subject or object. In the genitive, both endings change.",
      "Die erste Form steht im Nominativ oder Akkusativ. Im Genitiv ändern sich beide Endungen.",
    );
  if (/\b(?:zur|auf die) oder\b.{0,50}\bauf (?:der|die) Toilette\b/iu.test(s))
    return n(
      "meaning",
      "Ich gehe zur Toilette. Ich gehe auf die Toilette. Ich bin auf der Toilette.",
      "دو جملهٔ اول مقصد و آخری مکان را می‌گوید. برای پرسیدن دلیل بگو Welche Form ist richtig und warum?",
      "The first two give a destination. The last gives a location. Ask Welche Form ist richtig und warum?",
      "Die ersten beiden Sätze nennen das Ziel, der letzte den Ort. Frage etwa Welche Form ist richtig und warum?",
    );
  if (/\bArtikel (?:von|der) Namen\b/u.test(s))
    return n(
      "clarify",
      "Welche Artikel haben die Nomen?",
      "اگر منظورت اسم دستوری است، از Nomen استفاده کن. Namen یعنی نام‌ها. بعد از von در جمع، den می‌آید.",
      "If you mean nouns, use Nomen. Namen means names. Von takes the dative, with den in the definite plural.",
      "Meinst du Namen oder Nomen? Nach von steht der Dativ, im bestimmten Plural mit den.",
    );
  if (
    /^[Dd]er (Messer|Buch|Heft|Brot|Brötchen) (?:hat ist|ist hat|ist) (?:neutral|sächlich|Neutrum)\.?$/u.test(
      s,
    )
  )
    return n(
      "example",
      "das " + s.split(" ")[1] + " · Das Nomen ist sächlich.",
      "برای بیان جنس این اسم در حالت مفرد از das استفاده کن. در جملهٔ دوم فقط یک فعل صرف‌شده لازم است.",
      "Use das for this neuter noun in the nominative singular. Keep just one finite verb.",
      "Im Nominativ Singular steht hier das. Im zweiten Satz reicht ein gebeugtes Verb.",
    );
  if (
    /^(?:Ein|Das|Mein) (?:\p{Ll}+ )?(?:Buch|Brot|Brötchen|Heft|Messer) (?:liege|lege) ich in die (?:Bücher|Brote|Brötchen|Hefte|Messer)\.?$/u.test(
      s,
    )
  )
    return n(
      "clarify",
      "Ich lege es in die Tüte. · Es liegt in der Tüte.",
      "اول بگو چه چیزی را کجا می‌گذاری. برای عمل از lege و برای وضعیت از liegt استفاده کن. کیسه فقط یک مقصد نمونه است.",
      "Where do you put the object? Use lege for placing and liegt for position. The bag is only an example.",
      "Wohin legst du den Gegenstand? Lege beschreibt die Handlung, liegt die Lage. Die Tüte ist nur ein Beispiel.",
    );
  const work =
    /(?:^| )(Übung|Aufgabe|Arbeit) weiter ?machen oder (?:erledigen|abschließen|beenden)\b/u.exec(
      s,
    );
  if (work)
    return n(
      "meaning",
      "mit der " + work[1] + " weitermachen · die " + work[1] + " abschließen",
      "می‌خواهی کار را ادامه بدهی یا تمامش کنی؟ مصدر weitermachen را یک‌کلمه‌ای بنویس.",
      "Do you want to continue or finish? Write weitermachen as one word.",
      "Willst du weiterarbeiten oder fertig werden? Schreibe den Infinitiv weitermachen zusammen.",
    );
}

function placesAndObjects(s: string, n: Note) {
  if (
    /^(?:Ich|Er|Sie|Wir|Du|Ihr) (?:sitz(?:e|t|en)|saß|saßen|setz(?:e|t|en|te|ten) (?:mich|dich|sich|uns|euch)) auf (?:dem|den|einem|einen) Tisch[.!]?$/u.test(
      s,
    )
  )
    return n(
      "meaning",
      s.includes("setz")
        ? "auf den Tisch · auf den Stuhl · an den Tisch"
        : "auf dem Tisch · auf dem Stuhl · am Tisch",
      "سه معنی متفاوت داری. روی میز، روی صندلی یا پشت میز. کدام را می‌خواهی؟",
      "Choose the intended place, on the table, on a chair or at the table.",
      "Wo oder wohin? Auf dem Tisch, auf einem Stuhl oder am Tisch sind verschiedene Orte.",
    );
  if (/^(?:[Ss]tuhl, [Tt]isch|[Tt]isch, [Ss]tuhl)\.?$/u.test(s))
    return n(
      "meaning",
      "der Tisch · der Stuhl",
      "هر دو اسم مذکرند. اولی میز و دومی صندلی است.",
      "Both are masculine. The first is a table, the second a chair.",
      "Beide Nomen sind maskulin. Am Tisch sitzt man meistens auf einem Stuhl.",
    );
  if (
    /^(?:Ich|Wir|Er|Sie|Du) (?:gehe|gehst|gehen|geht|ging|gingen) in die Bibliothek[.!]?$/u.test(
      s,
    )
  )
    return n(
      "meaning",
      "in die Bibliothek · ins Zimmer",
      "اولی یعنی به کتابخانه. دومی یعنی به اتاق و ins کوتاه‌شدهٔ in das است. مقصد را انتخاب کن.",
      "Which destination do you mean? Ins Zimmer is short for in das Zimmer.",
      "Was ist dein Ziel? Ins Zimmer ist die Kurzform von in das Zimmer.",
    );
  const room =
    /\b(?:lern|arbeit|spiel|sitz|wohn|bleib)(?:e|st|t|en|et) in dem (Zimmer|Büro|Haus|Garten|Park|Bad|Hotel|Kurs|Auto)[.!]?$/u.exec(
      s,
    );
  if (room)
    return n(
      "style",
      "in dem " + room[1] + " · im " + room[1],
      "برای گفتن مکان می‌توانی in dem را به im کوتاه کنی. برای تأکید روی همان جای مشخص، شکل کامل هم کاربرد دارد.",
      "Im is a contraction of in dem. Keep the longer form to emphasize a particular place.",
      "Im ist die Kurzform von in dem. Für eine Betonung passt auch die lange Form.",
    );
  const food =
    /^((?:Ein|Das|Mein) (?:\p{Ll}+ )?(?:Brötchen|Brot|Buch|Heft)) steht ((?:auf dem (?:Tisch|Teller|Brett)|in der Küche))\.?$/u.exec(
      s,
    );
  if (food)
    return n(
      "style",
      food[1] + " liegt " + food[2] + ".",
      "اگر چیزی به حالت افقی روی سطح است، liegt طبیعی‌تر است. اگر ایستاده است، steht را نگه دار.",
      "For something lying flat, try liegt. If upright, keep steht.",
      "Liegt passt zu einer flachen Lage. Steht passt zur aufrechten Position.",
    );
  const thing =
    /^Ein ((?:klein|groß|alt|neu|frisch|rot|scharf)e)s (Brötchen|Brot|Buch|Heft|Messer|Glas|Auto|Gerät)\.?$/u.exec(
      s,
    );
  if (thing)
    return n(
      "meaning",
      "ein " +
        thing[1] +
        "s " +
        thing[2] +
        " · das " +
        thing[1] +
        " " +
        thing[2],
      "وقتی چیزی را معرفی می‌کنی از ein استفاده کن. وقتی معلوم است کدام است، das را به کار ببر و پایان صفت را عوض کن.",
      "Use ein to introduce one item, das for the known one. Notice the adjective ending.",
      "Ein führt etwas ein, das bezeichnet etwas Bestimmtes. Achte auf die Adjektivendung.",
    );
  const tool =
    /\b(?:schneide|schneidet|schneiden|schreibe|schreibt|schreiben|arbeite|arbeiten) [^.,!?]{0,60}\bmit dem ((?:kleinen|großen|scharfen|neuen|alten|roten) (?:Messer|Stift|Gerät))\.?$/u.exec(
      s,
    );
  if (tool)
    return n(
      "meaning",
      "mit dem " + tool[1] + " · mit einem " + tool[1],
      "اگر وسیله مشخص است از dem استفاده کن. اگر فقط یکی از چند وسیله است، einem مناسب است.",
      "Dem refers to a particular tool. Einem introduces one of several possible tools.",
      "Dem meint ein bestimmtes Werkzeug. Einem führt eines von mehreren ein.",
    );
}

function negation(s: string, n: Note) {
  if (/\b(?:sondern|aber|nur|auch)\b/iu.test(s) || /[?]/u.test(s)) return;
  const restart =
    /\b(?:deshalb|deswegen|daher) kann ich nicht[, ]+(?:deshalb|deswegen|daher) (schneide|esse|lese|kaufe) ich nicht (das (?:Brot|Buch|Brötchen|Heft|Fleisch))\.?$/iu.exec(
      s,
    );
  if (restart) {
    const verb = restart[1]!.toLowerCase(),
      obj = restart[2];
    const inf =
      verb === "esse" ? "essen" : verb === "lese" ? "lesen" : verb + "n";
    return n(
      "clarify",
      "Ich kann " +
        obj +
        " nicht " +
        inf +
        ". · Ich " +
        verb +
        " " +
        obj +
        " nicht.",
      "منظورت «نمی‌توانم» است یا «انجام نمی‌دهم»؟ یکی را انتخاب کن و دلیل را یک بار بیاور.",
      "Do you mean you cannot do it or that you do not do it? Give the reason just once.",
      "Geht es um fehlende Möglichkeit oder um die Handlung? Nenne die Begründung nur einmal.",
    );
  }
  const modal =
    /\b(kann|können|möchte|möchten|will|wollen) (ich |wir |sie |er )?nicht (das (?:\p{Ll}+ )?(?:Messer|Buch|Heft|Brot|Handy|Brötchen|Auto)) (finden|lesen|kaufen|nehmen|sehen|essen)\.?$/u.exec(
      s,
    );
  const plain =
    /\b(schneide|esse|lese|kaufe|nehme|lege) (ich )?nicht (das (?:\p{Ll}+ )?(?:Brot|Buch|Heft|Brötchen|Messer|Handy|Fleisch))((?: auf den Tisch| in die Tasche)?)(?:\.|$)/u.exec(
      s,
    );
  const m = modal ?? plain;
  if (!m) return;
  const before = s.slice(0, m.index!) + m[1] + " " + (m[2] ?? "");
  const start = before
    .split(/[.!?,]/u)
    .at(-1)!
    .trimStart();
  if (
    !/^(?:(?:Ich|Wir|Er|Sie) \p{Ll}+ |(?:[Dd]eshalb|[Dd]eswegen|[Dd]aher|[Hh]eute|[Mm]orgen|[Jj]etzt) \p{Ll}+ (?:ich|wir|er|sie) )$/u.test(
      start,
    )
  )
    return;
  const prefix = start[0]!.toUpperCase() + start.slice(1);
  const alternative = prefix + m[3] + " nicht" + (modal ? " " : "") + m[4];
  return n(
    "meaning",
    alternative +
      ". · " +
      prefix +
      "nicht " +
      m[3] +
      (modal ? " " : "") +
      m[4] +
      ".",
    "برای منفی کردن کار، nicht را بعد از مفعول بیاور. اگر منظورت «این یکی نه، چیز دیگری» است، آن را پیش از مفعول نگه دار.",
    "Put nicht after the object to negate the action. Before the object it can contrast one thing with another.",
    "Nicht nach dem Objekt verneint die Handlung. Vor dem Objekt kann es einen Gegensatz betonen.",
  );
}

function letters(s: string, n: Note) {
  if (
    /\b(?:bilde|bilden) (?:ich|wir) (?:heute |morgen |später )?(?:die (?:Arztpraxis|Praxis|Ärztin)|den Arzt)\b[^,.]{0,40} anrufen\b/u.test(
      s,
    )
  )
    return n(
      "clarify",
      "Ich werde die Praxis anrufen. · Wir werden die Praxis anrufen.",
      "اگر دربارهٔ یک تماس در آینده حرف می‌زنی، فعل را با فاعل هماهنگ کن و anrufen را به آخر جمله ببر.",
      "If you mean a future call, match werden to the subject and place anrufen last.",
      "Für einen künftigen Anruf passe werden an das Subjekt an. Anrufen steht am Schluss.",
    );
  if (
    /\b(?:Arztpraxis die Praxis|Praxis die Arztpraxis|Praxis der Ärztin die Arztpraxis)\b[^.]{0,50}anrufen, ob\b/u.test(
      s,
    )
  )
    return n(
      "clarify",
      "Ich rufe die Praxis an, um zu fragen, ob ein Termin frei ist.",
      "مطب را فقط یک بار بگو. برای بیان هدف از um zu fragen استفاده کن. پس از ob فعل صرف‌شده را در پایان بگذار.",
      "Name the office once. Use um zu fragen for the purpose, with the finite verb last after ob.",
      "Nenne die Praxis nur einmal. Nutze um zu fragen für den Zweck. Nach ob steht das gebeugte Verb am Ende.",
    );
  if (
    /\b(?:den Arzt|die Ärztin|die Praxis der Ärztin) anrufen(?:[.,!]|$)/u.test(
      s,
    )
  )
    return n(
      "meaning",
      "den Arzt oder die Ärztin anrufen · die Arztpraxis anrufen",
      "اگر با خود پزشک تماس می‌گیری، از نام شخص استفاده کن. اگر منظورت پذیرش مطب است، بگو die Arztpraxis.",
      "For a person, name the doctor. For the office, use die Arztpraxis.",
      "Meinst du die Person oder die Praxis? Wähle das passende Objekt.",
    );
  if (
    /^Um zu fragen, ob (?:sie|Sie|wir) (?:am (?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag) |heute |morgen )?einen (?:freien|passenden|neuen|frühen|späten) Termin haben\?$/u.test(
      s,
    )
  )
    return n(
      "example",
      "Ich rufe an, um" + s.slice(2, -1) + ".",
      "اگر هدفت را توضیح می‌دهی، یک جملهٔ اصلی اضافه کن و آخرش نقطه بگذار. اگر مخاطب خودِ گیرنده است، Sie را با حرف بزرگ بنویس.",
      "For a statement of purpose add a main clause and a period. Use Sie for formal direct address.",
      "Ergänze für eine Absicht einen Hauptsatz und einen Punkt. Schreibe Sie in der höflichen Anrede groß.",
    );
  const request =
    /^Ich wäre (?:Ihnen )?dankbar, wenn Sie mir (das (?:Ergebnis|Dokument)|die (?:Ergebnisse|Unterlagen|Bestätigung|Datei)|den (?:Bericht|Nachweis)) (?:senden|schicken|zusenden|zuschicken)\.?$/u.exec(
      s,
    );
  if (request)
    return n(
      "style",
      "Ich wäre Ihnen dankbar, wenn Sie mir " +
        request[1] +
        " zusenden könnten.",
      "برای رسمی‌تر کردن درخواست، می‌توانی از Ihnen و könnten استفاده کنی.",
      "For a more formal request, try Ihnen and könnten.",
      "Mit Ihnen und könnten klingt die Bitte höflicher.",
    );
  if (
    /^(?:Aber leider|Leider) (?:habe ich|haben wir) bis jetzt kein Ergebnis (?:erhalten|bekommen)\.?$/u.test(
      s,
    )
  )
    return n(
      "style",
      s
        .replace(/^(?:Aber )?[Ll]eider /u, "Leider ")
        .replace("bis jetzt", "bisher"),
      "اگر می‌خواهی جمله کوتاه‌تر شود، به جای bis jetzt از bisher استفاده کن.",
      "Bisher is a shorter alternative to bis jetzt.",
      "Für eine kürzere Formulierung kannst du bisher statt bis jetzt nehmen.",
    );
  if (/\bein Online-Termin für (?:mich|uns) besser\.?$/u.test(s))
    return n(
      "style",
      "Ein Online-Termin wäre für " +
        (s.includes("für uns") ? "uns" : "mich") +
        " besser.",
      "برای بیان ترجیح با لحن نرم‌تر می‌توانی از wäre استفاده کنی. پیش از نام بیشتر شهرها حرف تعریف نمی‌آید. برای نام مکان‌های دیگری مثل in der Schweiz آن را نگه دار.",
      "Wäre softens a preference. Most city names take no article, but other places may need one, as in in der Schweiz.",
      "Wäre klingt zurückhaltender. Die meisten Städtenamen brauchen keinen Artikel. Bei anderen Orten kann er nötig sein, etwa in der Schweiz.",
    );
  const time =
    /^[Hh]eute bis ((?:[01]?\d|2[0-3])(?::[0-5]\d)? Uhr) oder morgen bis ((?:[01]?\d|2[0-3])(?::[0-5]\d)? Uhr)\.?$/u.exec(
      s,
    );
  if (time)
    return n(
      "example",
      "Ich habe heute bis " +
        time[1] +
        " oder morgen bis " +
        time[2] +
        " Zeit.",
      "اگر منظورت وقت آزاد خودت است، می‌توانی پاسخ کوتاه را این‌طور کامل کنی. هر دو ساعت و «یا» حفظ شده‌اند.",
      "If you mean your availability, this full sentence keeps both times and the choice between them.",
      "Falls du deine freie Zeit meinst, kannst du beide Uhrzeiten mit oder in einem Satz nennen.",
    );
  const thanks =
    /^Vielen Dank für Ihre ((?:sehr )?(?:netten|guten|freundlichen|hilfreichen|schönen) Gespräche)\.?$/u.exec(
      s,
    );
  if (thanks)
    return n(
      "style",
      "vielen Dank für die " + thanks[1] + ".",
      "بعد از سلامی که با ویرگول تمام شده، vielen را با حرف کوچک شروع کن. در جملهٔ مستقل Vielen درست است. برای خود گفت‌وگوها می‌توانی از die استفاده کنی.",
      "After a greeting with a comma use lowercase vielen. Capitalize it in a separate sentence. Die refers to the conversations themselves.",
      "Nach einer Anrede mit Komma beginnt vielen klein. Am Satzanfang steht Vielen. Die bezieht sich auf die Gespräche selbst.",
    );
  const file =
    /^(?:Mein|Meine|Unser|Unsere|Der|Die|Das) (Nachweis|Beleg|Dokument|Rechnung|Datei) ist (?:angehängt|beigefügt)\.?$/u.exec(
      s,
    );
  if (file) {
    const article = /^(?:Nachweis|Beleg)$/u.test(file[1]!)
      ? "Den"
      : file[1] === "Dokument"
        ? "Das"
        : "Die";
    return n(
      "style",
      article + " " + file[1] + " finden Sie im Anhang.",
      "اگر می‌خواهی در نامهٔ رسمی جای فایل را بگویی، این شکل هم کاربرد دارد.",
      "You can also tell the recipient where to find the attachment.",
      "In einer formellen Nachricht kannst du auch auf den Anhang verweisen.",
    );
  }
}

// A claim about the noun in general: "is important", "can buy happiness",
// "should be free". A single event (has gone, was stolen, is in the drawer)
// is about one identified sum, school or service.
const generalClaim =
  /^(?:(?:is|are|remains?)(?: not| never)?(?: (?:very|so|really|more|most|too|also|still|always|often|usually|only|just|a|an|the|one|of))*(?: \p{L}+ly)? (?:important|necessary|essential|useful|better|best|worse|worst|expensive|cheap|cheaper|free|key|vital|crucial|powerful|everything|nothing|evil|problems?|power|happiness|right|basis|way|things?|part|root|solution|valuable|helpful|reliable|convenient|clean|safe|dangerous)|should(?: not| always| also)? be(?: \p{L}+)? (?:free|cheap|cheaper|better|safer|cleaner|available|accessible|reliable|improved|affordable|compulsory|important)|(?:can|cannot|can['’]t)(?: not| never| also| only)? (?:buy|bring|make|change|solve|destroy|improve|corrupt)(?= (?!(?:the|this|that|it|my|our|your|his|her|their|an?) )\p{L})|(?:makes?|gives?|brings?|helps?|changes?) (?:people|us|you|life|everyone|children|happiness|the world)|plays? an? (?:\p{L}+ )*(?:role|part)|matters)(?![\p{L}])/iu;
// An article can identify a particular resource. Show the difference
// between a general claim and a specific one without deleting the article.
// "The rest of the money", "all the money" and "the money we raised" are
// noun groups that name their referent, so there is nothing to ask.
const askNumber = (s: string, language: "en" | "de", n: Note) => {
  const open = numberQuestion(
    s,
    language,
    language === "en" ? pluralThing : (noun) => germanPlural(noun) ?? undefined,
  );
  return open && n("clarify", open.example, open.fa, open.en, open.de);
};
function englishChoice(s: string, n: Note) {
  const number = askNumber(s, "en", n);
  if (number) return number;
  const open = englishOpenChoice(s);
  if (open) return n(open.kind, open.example, open.fa, open.en, open.de);
  if (drinksPeople(s))
    return n(
      "clarify",
      "They sell alcoholic drinks. · The group helps alcoholics.",
      "alcoholics یعنی آدم‌هایی که به الکل اعتیاد دارند. برای نوشیدنی بنویس alcoholic drinks یا alcohol.",
      "Alcoholics are people who are addicted to alcohol. For the drink, write alcoholic drinks or alcohol.",
      "Alcoholics sind alkoholabhängige Menschen. Für das Getränk schreibst du alcoholic drinks oder alcohol.",
    );
  const found =
    /(?:^|[,;:] |\b(?:that|because|and|but|so|although|though|think|believe|say|feel|agree|know) )the (public transport|money|education) (?=\p{L})/iu.exec(
      s,
    );
  const claim =
    found && generalClaim.exec(s.slice(found.index + found[0].length));
  const match =
    claim &&
    // "The public transport is cheap in Vienna" names a place.
    !/^[^,;]* (?:in|at|of|on|near|around) (?:my|our|this|that|the|\p{Lu})/u.test(
      s.slice(found.index + found[0].length + claim[0].length),
    )
      ? found
      : null;
  const object =
    /\b(?:invest|invests|invested|investing) (?:more |less |enough )?(?:money )?in the (education|public transport)[.!?]?$/iu.exec(
      s,
    );
  const head = (match ?? object)?.[1]?.toLowerCase();
  if (head) {
    const sample =
      head === "money"
        ? "Money matters. · The money we raised is for books."
        : head === "education"
          ? "Education matters. · The education I received shaped my career."
          : "Public transport saves space. · The public transport in my city is reliable.";
    return n(
      "meaning",
      sample,
      "منظورت یک مفهوم کلی است یا مورد مشخصی که خواننده می‌شناسد؟ در مثال اول اسم را بدون the آورده‌ایم. در مثال دوم معلوم است دربارهٔ کدام مورد صحبت می‌کنیم.",
      "Are you speaking in general or about something the reader can identify? In the first example the noun is general. In the second, the reader knows which one you mean.",
      "Meinst du den Begriff allgemein oder etwas Bestimmtes? Im ersten Beispiel steht das Nomen ohne the. Im zweiten ist klar, was genau gemeint ist.",
    );
  }
  // The uncountable noun work and the activity working can both
  // follow of. The second version puts the emphasis on the activity.
  if (
    /\b(?:advantages?|benefits?|disadvantages?|drawbacks?|risks?|challenges?|costs?) of work from home[.!?]?$/iu.test(
      s,
    )
  ) {
    return n(
      "style",
      "One advantage of working from home is a flexible schedule.",
      "اگر منظورت خودِ فعالیت است، پس از of می‌توانی از working استفاده کنی. واژهٔ work هم می‌تواند اسم باشد.",
      "To focus on the activity, you can use working after of. Work can also be a noun.",
      "Wenn du die Tätigkeit meinst, kannst du nach of die Form working verwenden. Work kann auch ein Nomen sein.",
    );
  }
}

// A neutral written order is an option, not proof that a phrase in the
// German Nachfeld is ungrammatical. Avoid replacing a possible emphasis.
function germanChoice(s: string, n: Note) {
  // Bei einem artikellosen Land die Zielform zeigen, ohne Text automatisch zu loeschen.
  if (
    /^(?:Ich|Du|Er|Sie|Wir|Ihr) (?:möchte|möchten|will|wollen|werde|werden|kann|können) nach dem (?:Deutschland|Frankreich|Italien|Spanien|Polen|Portugal|Japan|Kanada|Iran|Indien) (?:reisen|fahren|fliegen)[.!]?$/u.test(
      s,
    )
  )
    return n(
      "example",
      s.replace("nach dem ", "nach "),
      "نام این کشور بدون آرتیکل است. برای مقصد سفر از nach + نام کشور استفاده می‌کنیم.",
      "This country name has no article here. Use nach and the country name for the destination.",
      "Dieser Ländername steht hier ohne Artikel. Für das Reiseziel genügt nach und der Ländername.",
    );
  // Mitarbeiter kann Singular oder Plural sein; den Numerus nicht
  // erraten, sondern die beiden Dativformen anhand des Satzes erklären.
  const employeeRecipient =
    /^((?:Der Chef|Die Chefin|Der Lehrer|Die Lehrerin|Ich|Du|Er|Sie|Wir) (?:erkläre|erklärst|erklärt|erklären)) den Mitarbeiter (die (?:neue |alte )?Regel)([.!?]?)$/u.exec(
      s,
    );
  if (employeeRecipient) {
    const [, head, object, end = ""] = employeeRecipient;
    return n(
      "clarify",
      `${head} dem Mitarbeiter ${object}${end} – ${head} den Mitarbeitern ${object}${end}`,
      "منظورت یک کارمند است یا چند کارمند؟ برای گیرنده از حالت داتیو استفاده کن: dem Mitarbeiter برای مفرد و den Mitarbeitern برای جمع.",
      "Do you mean one employee or several? The recipient takes the dative: dem Mitarbeiter for one, den Mitarbeitern for several.",
      "Meinst du einen Mitarbeiter oder mehrere? Der Empfänger steht im Dativ: dem Mitarbeiter im Singular, den Mitarbeitern im Plural.",
    );
  }
  // Die Kongruenz ist eindeutig, die Zeitlesart jedoch nicht.
  const temporalRelative =
    /^(Die (?:Leute|Kinder|Männer|Frauen|Eltern|Schüler|Studenten|Mitarbeiter), die gestern )kommt(, [^.!?]+[.!?]?)$/u.exec(
      s,
    );
  if (temporalRelative) {
    const [, head, tail] = temporalRelative;
    return n(
      "clarify",
      `${head}kamen${tail} – ${head}kommen${tail}`,
      "برای روایت گذشته معمولاً از kamen استفاده کن. اگر عمداً از حال تاریخی استفاده می‌کنی، kommen درست است. فاعل جمع است.",
      "For an ordinary retrospective account use kamen (past). If you deliberately use the historical present, kommen is possible. The subject is plural.",
      "In einem gewöhnlichen Rückblick steht kamen (Präteritum). Verwendest du bewusst das historische Präsens, ist kommen möglich. Das Subjekt steht im Plural.",
    );
  }
  // Den Lehrer kann ein fehlerhafter Singular oder ein Plural ohne -n sein.
  // Den Numerus nicht raten; beide Dativformen zeigen.
  if (/^(?:Ich|Wir|Er|Sie) (?:danke|danken|dankt) den Lehrer[.!]?$/u.test(s))
    return n(
      "clarify",
      "Ich danke dem Lehrer. · Ich danke den Lehrern.",
      "منظورت یک معلم است یا چند معلم؟ فعل danken داتیو می‌گیرد. مفرد dem Lehrer و جمع den Lehrern است.",
      "Do you mean one teacher or several? Danken takes the dative: dem Lehrer for one, den Lehrern for several.",
      "Meinst du einen Lehrer oder mehrere? Danken verlangt den Dativ: dem Lehrer im Singular, den Lehrern im Plural.",
    );

  // A feminine first noun is compatible with nominative and accusative.
  // Before a plural predicate, an animate plural after it may be the subject.
  // Never infer the semantic roles from word position or rewrite the verb.
  // Beide Lesarten am konkreten Satz zeigen, ohne die Rollen festzulegen.
  const affects =
    /^(Die (?:(?:neue|alte|geplante|aktuelle|vorgeschlagene|beschlossene) )?(?:Entscheidung|Maßnahme|Regelung|Änderung|Regel)(?:, die [^,;:]{3,110},)?) betreffen ((?:viele|mehrere|zahlreiche|einige) (?:Familien|Menschen|Personen|Betriebe|Unternehmen|Kunden|Mitarbeiter|Studierende))([.!?]?)$/u.exec(
      s,
    );
  if (affects) {
    const head = affects[1]!,
      group = affects[2]!,
      punctuation = affects[3]!;
    const mark = punctuation || ".";
    const singular = head + " betrifft " + group + mark;
    const plural =
      group[0]!.toUpperCase() +
      group.slice(1) +
      " betreffen " +
      head[0]!.toLowerCase() +
      head.slice(1).replace(/,$/u, "") +
      mark;
    return n(
      "clarify",
      singular + " · " + plural,
      "فاعل کدام است؟ اگر تصمیم یا مقررات بر افراد اثر می‌گذارد، betrifft درست است. اگر گروه افراد فاعل است، betreffen درست است. هر دو احتمال را با معنی موردنظرت مقایسه کن.",
      "Which noun is the subject? If the decision or rule affects the group, use betrifft. If the group is the subject, betreffen is correct. Compare both readings with your intended meaning.",
      "Was ist das Subjekt? Wirkt die Entscheidung oder Regelung auf die Gruppe, lautet das Verb betrifft. Ist die Gruppe das Subjekt, lautet es betreffen. Vergleiche beide Lesarten mit deiner beabsichtigten Bedeutung.",
    );
  }
  const number = askNumber(s, "de", n);
  if (number) return number;
  const manner = mannerExample(s);
  if (manner)
    return n(
      "clarify",
      manner,
      "می‌خواهی بگویی کار چطور انجام شده یا خودِ اسم چه ویژگی‌ای دارد؟ برای «چطور»، واژهٔ اول قید است و پایانهٔ صرفی ندارد. برای دو ویژگی، هر دو صفت پایانه می‌گیرند.",
      "Do you mean how something was done, or what the noun is like? A word that says how has no ending. Two qualities both take an ending.",
      "Meinst du, wie etwas gemacht ist, oder wie die Sache selbst ist? Als Adverb hat das erste Wort keine Endung. Bei zwei Eigenschaften haben beide Adjektive eine Endung.",
    );
  // The article says several and the verb says one. The noun fits both.
  // Only verbs without an object: "Die Fenster putzt Tom" is correct.
  for (const m of s.matchAll(
    / (?:ist|war|hat|hatte|wird|arbeitet|bleibt|fehlt|funktioniert|gefällt|geht|glänzt|kommt|kostet|lacht|lächelt|lebt|liegt|schläft|schmeckt|sitzt|steht|wartet|weint|wohnt)(?![\p{L}])/gu,
  )) {
    const both = bothNumbers(s, m.index, m[0].trim());
    if (both)
      return n(
        "clarify",
        both.join(" · "),
        "منظورت یکی است یا چند تا؟ برای یکی، حرف تعریف و فعل مفرد بیاور و برای چند تا، die و فعل جمع.",
        "Do you mean one or several? Use a singular article and verb for one, or die and a plural verb for several.",
        "Meinst du eins oder mehrere? Für eins stehen Artikel und Verb im Singular, für mehrere die und ein Verb im Plural.",
      );
  }
  // "Heute sucht sie ein Arzt": sie looks the same as subject and object, so
  // a changed article would decide who looks for whom.
  const person =
    /(?:^|\s)(?:brauch|such)t sie ein (?:\p{Ll}+er )?(\p{Lu}\p{L}+)(?!\p{L})/u.exec(
      s,
    )?.[1];
  if (person && nounGender(person) === "m" && personWord(person))
    return n(
      "clarify",
      "Sie sucht einen Arzt. · Ein Arzt sucht sie.",
      "چه کسی دنبال چه کسی است؟ اگر «او» کننده است، حرف تعریف مذکر einen می‌شود. اگر شخص دوم کننده است، ein درست است.",
      "Who does it to whom? If sie is the subject, the masculine article becomes einen. If the other person is the subject, ein is correct.",
      "Wer tut es und wem gilt es? Ist sie das Subjekt, heißt der Artikel einen. Ist die andere Person das Subjekt, bleibt es bei ein.",
    );
  if (
    /\bzu der Arbeit (?:gehen|fahren|laufen|kommen|gehe|fahre|laufe|komme|gegangen|gefahren)(?: (?:kann|konnte|muss|musste|möchte|will|wollte|bin|ist))?[.!?]?$/u.test(
      s,
    )
  ) {
    return n(
      "style",
      "Morgen fahre ich mit dem Bus zur Arbeit.",
      "برای رفتن به محل کار، معمولاً zu و der را به صورت zur می‌نویسیم. اگر روی مورد خاصی تأکید داری، می‌توانی der را جدا بیاوری.",
      "For the usual trip to work, zu and der normally combine as zur. Keep them separate if you want to stress a particular noun.",
      "Für den üblichen Arbeitsweg ist die Kurzform „zur Arbeit“ üblich. Bei besonderer Betonung kann „zu der“ getrennt bleiben.",
    );
  }
  const information =
    /\bInformationen (?:brauche|brauchen|braucht|benötige|benötigen|benötigt|suche|suchen|sucht|erhalte|erhalten|erhält) über (?:die|den|das|eine?|einen) (?:[\p{Ll}]+ )?\p{Lu}[\p{L}-]+[.!?]?$/u.test(
      s,
    );
  const time =
    /\bZeit (?:verliere|verlierst|verliert|verlieren|spare|sparen|spart|verbringe|verbringt|verbringen) (?:im Verkehr|im Stau|auf dem Weg|am Bahnhof|im Zug)[.!?]?$/u.test(
      s,
    );
  if (
    (information || time) &&
    /\b(?:weil|obwohl|wenn|dass|damit|da|falls|ob|während|bevor)\b[^.!?;:]{3,195}[.!?]?$/u.test(
      s,
    )
  ) {
    return n(
      "style",
      information
        ? "Ich frage nach, weil ich Informationen über die Anmeldung brauche."
        : "Sie fährt früher los, damit sie im Verkehr keine Zeit verliert.",
      "در نوشتار معمول، می‌توانی این عبارت را پیش از فعل پایانیِ بند بیاوری. آوردنش پس از فعل می‌تواند برای تأکید باشد.",
      "For a neutral written sentence, you can put the phrase before the final verb of the clause. Placing it after the verb can add emphasis.",
      "Im neutralen Schreibstil kannst du die Wortgruppe vor das letzte Verb im Nebensatz setzen. Im Nachfeld kann sie eine besondere Betonung erhalten.",
    );
  }
}

// Both orders after such a condition are correct, so the note names the
// neutral one and never touches the draft. Hätte and wäre in both clauses
// form a fixed literary pattern that needs no comment.
function conditionOrder(s: string, n: Note) {
  for (const sentence of s.split(/(?<=[.!?])\s+/u)) {
    const literary =
      /^(Sollte|Könnte|Müsste|Dürfte|Würde|Hätte|Wäre|Käme|Ginge|Bliebe|Gäbe)(?:n|st|t)? [^,;:]{3,130}, (?:ich|du|er|sie|es|wir|ihr|man|Sie) (würde|könnte|müsste|sollte|dürfte|hätte|wäre|käme|ginge|bliebe|gäbe)(?:n|st|t)? /u.exec(
        sentence,
      );
    if (
      literary &&
      !(
        /^(?:Hätte|Wäre)$/u.test(literary[1]!) &&
        /^(?:hätte|wäre)$/u.test(literary[2]!)
      )
    )
      return n(
        "style",
        "Sollte es regnen, würden wir drinnen feiern.",
        "ترتیب جمله‌ات درست است و لحن ادبی یا تأکیدی دارد. در نوشتهٔ معمولی، فعل درست بعد از ویرگول می‌آید.",
        "Your word order is correct and sounds literary or emphatic. In neutral German the verb comes right after the comma.",
        "Deine Wortstellung ist richtig und klingt gehoben oder betont. Im neutralen Stil steht das Verb direkt nach dem Komma.",
      );
    if (hypotheticalOrder(sentence)) {
      // Neutrale V2-Variante aus demselben Satz, nicht aus einem fremden Beispiel.
      const neutral =
        /^((?:Wenn|Falls) [^,;:]+, )((?:ich|du|er|sie|es|wir|ihr|man|Sie)) (\p{Ll}+)( [^,;:]+)$/u.exec(
          sentence,
        );
      return n(
        "grammar",
        neutral
          ? neutral[1]! + neutral[3]! + " " + neutral[2]! + neutral[4]!
          : "Wenn ich Zeit hätte, würde ich dich besuchen.",
        "در زبان نوشتاری معیار، جملهٔ وابستهٔ wenn جایگاه اول را می‌گیرد؛ پس فعل صرف‌شده باید بلافاصله بعد از آن و پیش از فاعل بیاید. در گفتار جمله‌های جداشده می‌توانند ترتیب دیگری داشته باشند.",
        "In standard written German the dependent wenn clause occupies the first position, so the finite verb must come directly after it, before the subject. In speech, detached clauses can have another order.",
        "Im standardsprachlichen Schriftdeutsch besetzt der wenn-Satz das Vorfeld. Deshalb steht das finite Verb direkt danach vor dem Subjekt (Verbzweitstellung). In gesprochener Sprache sind abgesetzte Sätze möglich.",
      );
    }
    if (spokenCondition(sentence))
      return n(
        "style",
        "Wenn du Hilfe brauchst, ruf mich an.",
        "این ترتیب در گفتار رایج است، چون بخش wenn فقط دلیل گفتن جملهٔ دوم را نشان می‌دهد. اگر جملهٔ دوم به شرط وابسته باشد، فعل درست بعد از ویرگول می‌آید.",
        "This order is common in speech, because the wenn clause only shows why you say the second part. If the second part depends on the condition, its verb comes right after the comma.",
        "Diese Stellung ist beim Sprechen üblich, weil der wenn-Satz nur den Anlass nennt. Hängt der zweite Teil von der Bedingung ab, steht sein Verb direkt nach dem Komma.",
      );
  }
}

export function usageNote(
  draft: string,
  language: "en" | "de",
  support: Support,
): UsageNote | undefined {
  if (
    !draft ||
    draft.length > 500 ||
    /["„“”«»‹›‘\x60@<>_\u202a-\u202e\u2066-\u2069]|(?:^|\s)['’]|['’](?:\s|$)|https?:\/\/|www\.|\p{Script=Cyrillic}/iu.test(
      draft,
    ) ||
    /^(?:wrong|incorrect|nicht|falsch)\s*:/iu.test(draft)
  )
    return;
  const s = draft.trim().replace(/\s+/gu, " "),
    n = notes(support);
  // A mixed transcript may prompt a short example, never a rewrite.
  if (language === "en")
    return /\p{Script=Arabic}/u.test(s)
      ? undefined
      : (english(s, n) ?? englishChoice(s, n));
  const fragment = germanFragments(s, n);
  if (fragment || /\p{Script=Arabic}/u.test(s)) return fragment;
  // Preserve the original dative pronoun. The note illustrates the
  // difference without turning a valid loan or request into an error.
  if (
    /^Ich leihe (?:mir|dir|ihm|ihr) (?:ein Buch|einen Stift|ein Fahrrad|einen Laptop|ein Auto)\.?$/u.test(
      s,
    )
  )
    return n(
      "meaning",
      "Ich leihe mir ein Buch. · Ich leihe dir ein Buch.",
      "در جملهٔ اول من کتاب را قرض می‌گیرم. در جملهٔ دوم من آن را به تو قرض می‌دهم.",
      "In the first sentence I borrow a book. In the second I lend you a book.",
      "Im ersten Satz bekomme ich das Buch. Im zweiten bekommst du es von mir.",
    );
  const fileRequest =
    /^Schicken Sie (mir|uns) bitte (die Datei|den Bericht|das Dokument|den Link|die Ergebnisse)\.?$/u.exec(
      s,
    );
  if (fileRequest)
    return n(
      "style",
      "Könnten Sie " +
        fileRequest[1] +
        " bitte " +
        fileRequest[2] +
        " schicken?",
      "درخواستت درست است. برای لحن ملایم‌تر می‌توانی با Könnten Sie پرسش بسازی.",
      "Your request is correct. Könnten Sie makes it a little softer.",
      "Deine Bitte ist korrekt. Mit Könnten Sie klingt sie etwas zurückhaltender.",
    );

  if (/\b(?:viel|lange) geschlafen\. Es ist jetzt [\d:]+ Uhr\.?$/u.test(s))
    return n(
      "meaning",
      "viel geschlafen · lange geschlafen · Es ist schon … Uhr.",
      "برای مقدار خواب از viel و برای مدت از lange استفاده کن. فقط اگر می‌خواهی بگویی «دیگر ساعت … شده»، schon را اضافه کن.",
      "Viel describes amount and lange duration. Add schon only if you mean already.",
      "Viel beschreibt die Menge, lange die Dauer. Schon betont, wie spät es bereits ist.",
    );
  const note =
    placesAndObjects(s, n) ??
    negation(s, n) ??
    letters(s, n) ??
    conditionOrder(s, n) ??
    germanChoice(s, n);
  return note?.example === s ? undefined : note;
}
