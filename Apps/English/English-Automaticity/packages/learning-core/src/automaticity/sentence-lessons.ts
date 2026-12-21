import type { Language } from "./contracts";
import { linkWords } from "../connector-vocabulary";
export interface SentenceItem {
  id: string;
  term: string;
  correct: string;
  other: string;
}
export interface SentenceTopic {
  id: string;
  basic: boolean;
  title: string;
  fa: string;
  rule: string;
  ruleFa: string;
  items: SentenceItem[];
}
// @ capitalizes a sentence-initial term, # inserts it as written.
// Each exercise supplies two contrastive spans in the same context.
type Frame = [terms: string, frame: string];
function topic(
  id: string,
  title: string,
  fa: string,
  rule: string,
  ruleFa: string,
  ...frames: Frame[]
): SentenceTopic {
  const items = frames.flatMap(([terms, frame]) =>
    terms.split("|").map((term) => {
      const text = frame
        .replace("@", term[0]!.toUpperCase() + term.slice(1))
        .replace("#", term);
      const choice = /\{([^{}|]+)\|([^{}|]+)\}/u.exec(text);
      if (!choice) throw Error("Invalid sentence exercise " + id);
      return {
        id: id + "/" + term,
        term,
        correct: text.replace(choice[0], choice[1]!),
        other: text.replace(choice[0], choice[2]!),
      };
    }),
  );
  return { id, basic: id.startsWith("basic-"), title, fa, rule, ruleFa, items };
}
const { de, en } = linkWords;
function except(words: string, skip: string) {
  const excluded = new Set(skip.split("|"));
  return words
    .split("|")
    .filter((s) => !excluded.has(s))
    .join("|");
}
const finalRule = "Das finite Verb schließt hier den Nebensatz ab.";
const finalFa = "در این جملهٔ وابسته فعل صرف‌شده در پایان می‌آید.";
const frontRule =
  "Wenn die Angabe vorn steht, folgt das finite Verb. Ein ganzes Satzglied zählt als eine Position.";
const frontFa =
  "اگر این عبارت را اول بیاوری، یک جایگاه کامل را می‌گیرد. فعل صرف‌شده پس از آن و پیش از فاعل می‌آید.";
const german: SentenceTopic[] = [
  topic(
    "basic-1",
    "Wörtliche Übersetzung",
    "ترجمهٔ تحت‌اللفظی",
    "Mit Jahre alt steht sein. Mit Hunger und Durst steht haben.",
    "برای سن همراه با Jahre alt از sein استفاده کن. گرسنگی و تشنگی را با haben بگو.",
    ["Alter", "Ich {bin|habe} 25 Jahre alt."],
    ["Hunger", "Ich {habe|bin} Hunger."],
    ["Durst", "Ich {habe|bin} Durst."],
  ),
  topic(
    "basic-2",
    "Verb an zweiter Stelle",
    "جایگاه دوم فعل",
    "Eine Zeitangabe kann das ganze erste Satzglied bilden. Danach kommt das finite Verb.",
    "کل عبارت زمان یک جایگاه است. فعل صرف‌شده بلافاصله بعد از آن می‌آید.",
    ["Morgen", "Morgen {gehe ich|ich gehe} zur Schule."],
    ["Heute", "Heute {fahren wir|wir fahren} nach Berlin."],
    ["Am Montag", "Am Montag {arbeite ich|ich arbeite} zu Hause."],
  ),
  topic(
    "basic-3",
    "Das passende Verb",
    "انتخاب فعل مناسب",
    "Man trifft eine Entscheidung, stellt eine Frage und führt ein Gespräch.",
    "برای تصمیم گرفتن treffen، برای سؤال پرسیدن stellen و برای گفت‌وگو führen به کار می‌رود.",
    ["Entscheidung", "Ich {treffe|mache} eine Entscheidung."],
    ["Frage", "Wir {stellen|machen} eine Frage."],
    ["Gespräch", "Wir {führen|machen} ein Gespräch."],
  ),
  topic(
    "basic-4",
    "Fehlende Präposition",
    "حرف اضافهٔ جاافتاده",
    "Wir warten auf eine Ankunft, denken an jemanden und interessieren uns für etwas.",
    "برای منتظر بودن از auf، برای فکر کردن به کسی از an و برای علاقه داشتن از für استفاده کن.",
    ["warten", "Ich warte an der Haltestelle {auf den|den} Bus."],
    ["denken", "Ich denke {an dich.|dich.}"],
    ["sich interessieren", "Sie interessiert sich {für Musik.|Musik.}"],
  ),
  topic(
    "basic-5",
    "Sätze mit weil",
    "ترتیب فعل بعد از weil",
    "Im schriftlichen Standard schließt hier das finite Verb den Nebensatz ab, auch nach einem Infinitiv.",
    "در نوشتار معیار، فعل صرف‌شده را در پایان بندِ weil بگذار. اگر دو فعل داری، در این نمونه مصدر پیش از فعل وجهی می‌آید.",
    ["sein", "Ich bleibe zu Hause, weil ich {krank bin.|bin krank.}"],
    [
      "möchten",
      "Ich lerne Deutsch, weil ich {in Berlin arbeiten möchte.|möchte in Berlin arbeiten.}",
    ],
    [
      "müssen",
      "Ich komme später, weil ich {heute arbeiten muss.|muss heute arbeiten.}",
    ],
  ),
  topic(
    "basic-6",
    "Wissen oder kennen",
    "تفاوت wissen و kennen",
    "Eine Person kennt man. Einen Sachverhalt kann man mit wissen und einem Nebensatz ausdrücken.",
    "برای آشنایی با شخص از kennen استفاده کن. وقتی می‌دانی که چه اتفاقی افتاده یا پاسخ سؤالی چیست، wissen مناسب است.",
    ["Person", "Ich {kenne|weiß} diesen Mann persönlich."],
    ["Tatsache", "Ich {weiß,|kenne,} dass du heute kommst."],
    ["Fragewort", "Ich {weiß|kenne} nicht, wo er wohnt."],
  ),
  topic(
    "basic-7",
    "Reflexivpronomen",
    "ضمیر انعکاسی",
    "Achte auf ich … mich, du … dich, wir … uns und er oder sie … sich.",
    "ضمیر انعکاسی باید با فاعل هماهنگ باشد. برای ich از mich و برای er یا sie از sich استفاده کن.",
    ["Interesse", "Ich interessiere {mich für|für} Musik."],
    ["Vorfreude", "Sie freut {sich auf|auf} den Urlaub."],
    ["Eile", "Ich {beeile mich,|beeile,} um den Zug zu erreichen."],
  ),
  topic(
    "basic-8",
    "Modalverben",
    "جای فعل اصلی با افعال وجهی",
    "Das Modalverb wird konjugiert. Am Ende steht hier der Infinitiv ohne zu.",
    "در جملهٔ اصلی فعل وجهی صرف می‌شود و مصدر فعل اصلی بدون zu در انتها می‌آید.",
    ["müssen", "Ich muss {heute zur Schule gehen.|gehen heute zur Schule.}"],
    ["können", "Er kann {Deutsch sprechen.|spricht Deutsch.}"],
    ["wollen", "Wir wollen morgen {fahren.|gefahren.}"],
  ),
  topic(
    "basic-9",
    "Präposition und Bedeutung",
    "حرف اضافه و تفاوت معنا",
    "Vorfreude auf ein Ereignis, Freude für eine Person, Interesse an etwas, sich für etwas interessieren und auf etwas warten.",
    "برای اشتیاق به اتفاق آینده auf و برای خوشحالی به خاطر کسی für می‌آید. به تفاوت اسم Interesse و فعل sich interessieren توجه کن.",
    ["Vorfreude", "Ich freue mich {auf|für} meinen nächsten Urlaub."],
    ["Interesse", "Ich interessiere mich {für|an} Musik."],
    ["Warten", "Ich warte {auf|für} den Bus."],
  ),
  topic(
    "basic-10",
    "Natürliche Wortpaare",
    "ترکیب طبیعی واژه‌ها",
    "Bei kräftigem Regen sagt man meist stark regnen. Schwer hat hier eine andere Bedeutung.",
    "برای باران شدید در آلمانی معمولاً از stark regnen استفاده می‌کنند. در این تمرین طبیعی‌ترین بیان را انتخاب کن.",
    ["Regen", "Es regnet {stark.|schwer.}"],
    ["Heute", "Heute regnet es {stark.|schwer.}"],
    ["Gestern", "Es hat gestern {stark|schwer} geregnet."],
  ),
  topic(
    "cause",
    "Grund und Zweck",
    "علت و هدف",
    finalRule + " Weil und da nennen einen Grund. Damit nennt ein Ziel.",
    finalFa + " با weil یا da دلیل و با damit هدف را بگو.",
    [
      except(de.reason, "umso mehr als"),
      "Ich bleibe zu Hause, # ich {krank bin|bin krank}.",
    ],
    ["umso mehr als", "Das freut mich, # ich {Zeit habe|habe Zeit}."],
    [de.purpose, "Ich übe, # ich {besser werde|werde besser}."],
  ),
  topic(
    "time",
    "Zeit und Reihenfolge",
    "زمان و توالی",
    finalRule +
      " Als beschreibt hier einen einzelnen Zeitpunkt in der Vergangenheit. Wenn kann sich wiederholen.",
    finalFa +
      " برای یک رویداد مشخص در گذشته از als و برای تکرار از wenn استفاده کن.",
    ["als", "@ ich {klein war|war klein}, lebte ich in Köln."],
    [
      "wenn|sooft|so oft|während|solange",
      "@ ich {zu Hause bin|bin zu Hause}, höre ich Musik.",
    ],
    ["bevor|ehe", "@ ich {ins Bett gehe|gehe ins Bett}, lese ich."],
    ["bis|bis dass", "Ich warte, # du {wieder da bist|bist wieder da}."],
    ["nachdem", "@ ich {gegessen hatte|hatte gegessen}, ging ich ins Bett."],
    ["seit|seitdem", "@ ich {in Köln wohne|wohne in Köln}, fahre ich Rad."],
    ["sobald|sowie", "Ich melde mich, # ich {zu Hause bin|bin zu Hause}."],
  ),
  topic(
    "condition",
    "Bedingung",
    "شرط",
    finalRule +
      " Steht der Nebensatz vorn, folgt nach dem Komma das Verb des Hauptsatzes.",
    finalFa +
      " اگر جملهٔ وابسته اول باشد، بلافاصله پس از ویرگول، فعل جملهٔ اصلی می‌آید.",
    [
      "wenn|falls|sofern|sobald|solange",
      "@ du {Zeit hast|hast Zeit}, ruf mich an.",
    ],
    [
      "soweit|soviel",
      "@ ich {das beurteilen kann|kann das beurteilen}, stimmt das.",
    ],
    [
      "auch wenn|selbst wenn|sogar wenn|wenn auch",
      "Ich komme, # ich {müde bin|bin müde}.",
    ],
    ["außer wenn", "Ich komme, # ich {krank bin|bin krank}."],
    [
      "es sei denn, dass",
      "Ich bleibe hier, # du {Hilfe brauchst|brauchst Hilfe}.",
    ],
    [
      "für den Fall, dass|angenommen, dass|gesetzt den Fall, dass",
      "@ es {morgen regnet|regnet morgen}, bleiben wir hier.",
    ],
    [
      "unter der Bedingung, dass|vorausgesetzt, dass",
      "Ich helfe dir, # du {mitmachst|machst mit}.",
    ],
    [
      "je nachdem, ob",
      "Wir entscheiden später, # wir {Zeit haben|haben Zeit}.",
    ],
  ),
  topic(
    "contrast",
    "Gegensatz und Einräumung",
    "تضاد و امتیاز",
    finalRule + " Vergleiche obwohl es regnet und trotzdem gehe ich.",
    finalFa +
      " پس از obwohl فعل به انتهای بند می‌رود. اگر trotzdem آغاز جملهٔ اصلی باشد، فعل درست پس از آن می‌آید.",
    [
      "obwohl|obgleich|obschon|obzwar|wenngleich|wenn auch|auch wenn|selbst wenn|sogar wenn|ungeachtet dessen, dass",
      "Ich gehe spazieren, # {es regnet|regnet es}.",
    ],
    [
      "während|wohingegen|wogegen",
      "Ich mag Tee, # sie {Kaffee bevorzugt|bevorzugt Kaffee}.",
    ],
    [
      "statt dass|anstatt dass",
      "Er liest, # er {ins Bett geht|geht ins Bett}.",
    ],
    ["ohne dass", "Er geht, # ich {es merke|merke es}."],
    [
      "außer dass|nur dass|bloß dass",
      "Alles ist gleich, # wir {mehr Zeit haben|haben mehr Zeit}.",
    ],
  ),
  topic(
    "manner",
    "Art, Vergleich und Folge",
    "شیوه، مقایسه و نتیجه",
    finalRule + " Bei als ob steht oft ein Konjunktiv.",
    finalFa +
      " برای مقایسهٔ فرضی معمولاً در بند als ob از وجه التزامی استفاده می‌شود.",
    ["indem", "Ich lerne, # ich {laut lese|lese laut}."],
    ["dadurch, dass", "Ich lerne # ich {selbst schreibe|schreibe selbst}."],
    [
      "insofern als|insoweit als",
      "Das hilft mir, # ich {Zeit spare|spare Zeit}.",
    ],
    ["wie", "Mach es so, # ich es dir {gezeigt habe|habe gezeigt}."],
    ["als ob|als wenn|wie wenn", "Er tut so, # er {krank wäre|wäre krank}."],
    [
      "soweit|soviel",
      "@ ich {das beurteilen kann|kann das beurteilen}, ist alles in Ordnung.",
    ],
    ["sodass|so dass", "Es regnet, # wir {zu Hause bleiben|bleiben zu Hause}."],
    ["als dass", "Es ist zu kalt, # ich {schwimmen könnte|könnte schwimmen}."],
  ),
  topic(
    "embedded",
    "Inhalt und indirekte Fragen",
    "جملهٔ متممی و پرسش غیرمستقیم",
    finalRule + " Ob leitet eine indirekte Ja-Nein-Frage ein.",
    finalFa +
      " برای پرسش بله یا خیر غیرمستقیم، ob بیاور. در سؤال مستقیم جای فعل متفاوت است.",
    ["dass", "Ich weiß, # er {hier wohnt|wohnt hier}."],
    [
      "ob|wann|warum|wie|weshalb|weswegen|wieso|wie oft|mit wem",
      "Ich frage mich, # er {nach Hause kommt|kommt nach Hause}.",
    ],
    [
      "inwieweit|inwiefern",
      "Ich frage mich, # dies {hilfreich ist|ist hilfreich}.",
    ],
    ["wo|wie lange", "Ich weiß, # du {gewohnt hast|hast gewohnt}."],
    ["wohin|wie weit", "Sie fragt, # wir {gefahren sind|sind gefahren}."],
    ["woher", "Sie fragt, # wir {gekommen sind|sind gekommen}."],
    ["womit|woran", "Ich weiß, # ihr {gearbeitet habt|habt gearbeitet}."],
    ["wovon|worüber", "Sie fragt, # wir {gesprochen haben|haben gesprochen}."],
    ["wovor", "Ich weiß, # du {Angst hast|hast Angst}."],
    ["worum", "Ich weiß, # es {heute geht|geht heute}."],
    ["worauf", "Ich frage mich, # du {hier wartest|wartest hier}."],
    ["wofür|für wen|wozu", "Er fragt, # ich {das brauche|brauche das}."],
    ["wonach", "Ich weiß, # sie {lange gesucht hat|hat lange gesucht}."],
    ["worin", "Er erklärt, # der Unterschied {genau besteht|besteht genau}."],
    ["woraus", "Ich weiß, # das Haus {gebaut wurde|wurde gebaut}."],
    ["wobei", "Sie fragt, # sie {helfen kann|kann helfen}."],
    ["was|wen|wie viel", "Er fragt, # du {gesehen hast|hast gesehen}."],
    ["wem", "Sie weiß, # du {geholfen hast|hast geholfen}."],
    ["wie spät", "Er fragt, # es {jetzt ist|ist jetzt}."],
  ),
  topic(
    "coordinate",
    "Zwei Hauptsätze",
    "رابط‌های هم‌پایه",
    "Diese Wörter verbinden hier Hauptsätze, ohne das Vorfeld zu besetzen. Doch kann auch selbst im Vorfeld stehen.",
    "این رابط‌ها در این کاربرد پیش از جایگاه اول می‌آیند. فعل در جایگاه دوم جملهٔ اصلی می‌ماند. doch کاربردهای دیگری هم دارد.",
    ["und", "Ich bleibe hier # du {gehst nach Hause|nach Hause gehst}."],
    ["oder", "Wir bleiben hier # wir {gehen nach Hause|nach Hause gehen}."],
    ["aber|doch", "Ich bin müde, # ich {lerne weiter|weiter lerne}."],
    ["denn", "Ich bleibe hier, # ich {bin krank|krank bin}."],
    ["sondern", "Ich schlafe nicht, # ich {lese noch|noch lese}."],
  ),
  topic(
    "result",
    "Folge und Zweck im Vorfeld",
    "نتیجه و هدف در آغاز جمله",
    frontRule + " Damit kann auch einen Zweck im Nebensatz einleiten.",
    frontFa +
      " damit هم می‌تواند خودش در جایگاه اول باشد، هم بند وابستهٔ هدف بسازد.",
    [
      except(
        de.result,
        "andernfalls|sonst|damit|dazu|hierzu|dafür|deshalb auch",
      ),
      "Es regnet. @ {bleibe ich|ich bleibe} zu Hause.",
    ],
    [
      "damit|dazu|hierzu|dafür",
      "Wir wollen umziehen. @ {brauchen wir|wir brauchen} Geld.",
    ],
    ["deshalb auch", "@ {bleibt sie|sie bleibt} heute zu Hause."],
    [
      "andernfalls|sonst",
      "Beeil dich. @ {verpassen wir|wir verpassen} den Zug.",
    ],
  ),
  topic(
    "frontContrast",
    "Gegensatz im Vorfeld",
    "تضاد در ابتدای جمله",
    frontRule,
    frontFa,
    [
      "trotzdem|dennoch|jedoch|allerdings|gleichwohl|nichtsdestotrotz|nichtsdestoweniger",
      "Es regnet. @ {gehe ich|ich gehe} spazieren.",
    ],
    [
      "dagegen|demgegenüber|im Gegensatz dazu|im Unterschied dazu|andererseits|dafür|immerhin",
      "Die Wohnung ist klein. @ {ist sie|sie ist} sehr hell.",
    ],
    ["hingegen", "Er spart gern. @ {gebe ich|ich gebe} viel Geld aus."],
    [
      "stattdessen|vielmehr|im Gegenteil",
      "Ich schlafe nicht. @ {lese ich|ich lese} ein Buch.",
    ],
    ["einerseits", "@ {bin ich|ich bin} müde, andererseits möchte ich lesen."],
  ),
  topic(
    "addition",
    "Ergänzung und Kommentar",
    "افزودن مطلب و بیان نظر",
    frontRule + " Auch kann sich stattdessen direkt auf ein Subjekt beziehen.",
    frontFa +
      " اگر auch بخشی از فاعل باشد، کل گروه مثل auch ich یک جایگاه به شمار می‌آید.",
    [
      except(
        de.addition,
        "auch|ebenfalls|insbesondere|ebenso|zum Beispiel|beispielsweise|genauer gesagt|kurzum|zum Schluss|abschließend",
      ),
      "@ {brauchen wir|wir brauchen} mehr Zeit.",
    ],
    [
      "auch|ebenfalls|insbesondere|ebenso|zum Beispiel|beispielsweise",
      "@ in Berlin {gibt es|es gibt} viele Parks.",
    ],
    ["genauer gesagt", "@ {brauchen wir|wir brauchen} drei Tage."],
    ["kurzum", "@ {bin ich|ich bin} zufrieden."],
    ["zum Schluss|abschließend", "@ {danke ich|ich danke} euch."],
  ),
  topic(
    "frontTime",
    "Zeit, Ort und andere Satzglieder",
    "زمان، مکان و سایر عبارت‌های آغازین",
    frontRule + " Das gilt auch für ein Objekt am Satzanfang.",
    frontFa + " حتی یک مفعول چندکلمه‌ای هم می‌تواند یک جایگاه را پُر کند.",
    [
      "gestern|vorgestern|damals|früher|letzte Woche|vorher|zuvor|davor|seitdem|seither|bisher",
      "@ {habe ich|ich habe} viel gelernt.",
    ],
    [
      except(
        de.sequence,
        "gestern|vorgestern|damals|früher|letzte Woche|vorher|zuvor|davor|seitdem|seither|bisher|mit dem Bus|mit dem Zug|erst|nie|später|morgen früh|heute Morgen",
      ),
      "@ {lerne ich|ich lerne} Deutsch.",
    ],
    ["erst|später", "@ {trinke ich|ich trinke} einen Tee."],
    ["morgen früh|heute Morgen", "@ {fahre ich|ich fahre} nach Köln."],
    [
      "mit dem Bus|mit dem Zug|um acht Uhr|am Montag|am Dienstag|am Mittwoch|am Donnerstag|am Freitag|am Samstag|am Sonntag|im Sommer|im Winter",
      "@ {fahre ich|ich fahre} zur Arbeit.",
    ],
    ["nie", "@ {vergesse ich|ich vergesse} diesen Tag."],
    ["in Berlin", "@ {wohne ich|ich wohne} seit Mai."],
    ["Objekt", "Diesen Roman {lese ich|ich lese} gern."],
  ),
  topic(
    "questions",
    "Direkte Fragen",
    "پرسش مستقیم",
    "Bei einer W-Frage steht das Frageglied vorn, danach folgt das finite Verb. Ohne Fragewort kann das Verb den Satz eröffnen.",
    "بعد از عبارت پرسشی فعل صرف‌شده می‌آید. در پرسش بله یا خیر، خود فعل می‌تواند اول باشد.",
    [
      "wann|warum|wie|wieso|weshalb|weswegen|wie oft|mit wem",
      "@ {fährst du|du fährst} nach Köln?",
    ],
    ["wo", "@ {wohnst du|du wohnst} jetzt?"],
    ["wie lange", "@ {wohnst du|du wohnst} schon hier?"],
    ["wohin|wie weit", "@ {fährst du|du fährst} heute?"],
    ["woher", "@ {kommst du|du kommst} ursprünglich?"],
    ["was|wen|wie viel", "@ {siehst du|du siehst} dort?"],
    ["wem", "@ {hilfst du|du hilfst} heute?"],
    ["wie spät", "@ {ist es|es ist} jetzt?"],
    ["womit|woran", "@ {arbeitest du|du arbeitest} gerade?"],
    ["wofür|für wen", "@ {brauchst du|du brauchst} das Geld?"],
    ["worauf", "@ {wartest du|du wartest} noch?"],
    ["worüber|wovon", "@ {sprecht ihr|ihr sprecht} gerade?"],
    ["wer", "Wer {kennt die Antwort|die Antwort kennt}?"],
    ["Ja oder nein", "{Hast du|Hast ihr} heute Zeit?"],
  ),
  topic(
    "relative",
    "Relativsätze",
    "بند موصولی",
    "Das Relativpronomen bezieht sich auf ein Nomen. Eine Präposition kann davorstehen. " +
      finalRule,
    "ضمیر موصولی به اسم قبل برمی‌گردد و گاهی حرف اضافه پیش از آن می‌آید. " +
      finalFa,
    ["der", "Das ist der Mann, # {hier wohnt|wohnt hier}."],
    [
      "die|welche",
      "Das ist die Frau, # ich {gestern getroffen habe|habe gestern getroffen}.",
    ],
    ["das|welches", "Das ist das Buch, # ich {gelesen habe|habe gelesen}."],
    ["den|welchen", "Das ist der Arzt, # wir {gesucht haben|haben gesucht}."],
    ["dem|welchem", "Das ist der Mann, # ich {geholfen habe|habe geholfen}."],
    ["denen", "Das sind die Kinder, # ich {geholfen habe|habe geholfen}."],
    ["dessen", "Das ist der Mann, # Bruder hier {gewohnt hat|hat gewohnt}."],
    ["deren", "Das ist die Frau, # Bruder hier {gewohnt hat|hat gewohnt}."],
    ["mit dem", "Das ist der Zug, # wir {gefahren sind|sind gefahren}."],
    ["in der", "Das ist die Stadt, # ich {geboren wurde|wurde geboren}."],
    ["welcher", "Das ist der Bus, # nach Köln {fahren soll|soll fahren}."],
    ["was", "Alles, # ich {gelernt habe|habe gelernt}, hilft mir."],
    ["wo", "Dort, # ich {früher wohnte|wohnte früher}, gab es einen Park."],
  ),
  topic(
    "pair",
    "Zweiteilige Verbindungen",
    "رابط‌های دوتکه",
    "Je leitet den Nebensatz ein. Desto oder umso und der Komparativ stehen gemeinsam im Vorfeld. Andere Paare können auch nur Satzteile verbinden.",
    "در بخش je فعل آخر می‌آید. در بخش دوم، desto یا umso به همراه صفت مقایسه‌ای یک جایگاه است. جفت‌های دیگر می‌توانند دو جزء هم‌پایه را وصل کنند.",
    [
      "je … desto",
      "Je mehr ich übe, desto besser {spreche ich|ich spreche} Deutsch.",
    ],
    ["je … umso", "Je früher du kommst, umso mehr Zeit {haben wir|wir haben}."],
    ["entweder … oder", "Entweder {kommst du|du kommen} jetzt oder ich gehe."],
    ["weder … noch", "Weder trinke ich Tee noch {esse ich|ich esse} Kuchen."],
    [
      "sowohl … als auch",
      "Sowohl Anna als auch Lea {kommen heute|heute kommen}.",
    ],
    [
      "nicht nur … sondern auch",
      "Sie {liest|lesen} nicht nur Bücher, sondern auch Zeitungen.",
    ],
    ["zwar … aber", "Zwar {bin ich|ich bin} müde, aber ich helfe dir."],
    [
      "einerseits … andererseits",
      "Einerseits bin ich froh, andererseits {habe ich|ich habe} Angst.",
    ],
    ["mal … mal", "Mal {regnet es|es regnet}, mal scheint die Sonne."],
    [
      "teils … teils",
      "Teils {lerne ich|ich lerne} allein, teils arbeiten wir zusammen.",
    ],
  ),
  topic(
    "clusters",
    "Verbklammer und Sonderfälle",
    "فعل‌های چندبخشی و استثناها",
    "Trennbare Verben schließen sich im Nebensatz wieder zusammen. Beim Ersatzinfinitiv steht haben vor beiden Infinitiven. In uneingeleiteten Bedingungen steht das Verb vorn.",
    "فعل جداشدنی در بند وابسته به هم می‌پیوندد. در پرفکت با دو مصدر، haben پیش از آن‌ها می‌آید. در شرط بدون wenn فعل صرف‌شده جلو می‌آید.",
    ["aufstehen", "Ich frühstücke, sobald ich {aufstehe|stehe auf}."],
    ["anrufen", "Ich hoffe, dass er mich {anruft|ruft an}."],
    ["Perfekt", "Er weiß, dass ich das Buch {gelesen habe|habe gelesen}."],
    [
      "Modalverb",
      "Ich lerne, weil ich die Prüfung {bestehen will|will bestehen}.",
    ],
    [
      "Ersatzinfinitiv",
      "Ich bin müde, weil ich {habe arbeiten müssen|arbeiten müssen habe}.",
    ],
    ["ohne wenn", "{Hätte ich|Ich hätte} Zeit, würde ich kommen."],
    ["als + Konjunktiv", "Er tut so, als {wäre er|er wäre} krank."],
    ["es sei denn", "Wir gehen, es sei denn, es {regnet|regnen} stark."],
    ["um … zu", "Ich übe, um besser {zu sprechen|sprechen zu}."],
    ["ohne … zu", "Sie ging, ohne sich {zu verabschieden|verabschieden zu}."],
    ["statt … zu|anstatt … zu", "Er liest, # {zu schlafen|schlafen zu}."],
    ["zu + Präfix", "Ich versuche, früh {aufzustehen|zu aufstehen}."],
  ),
];
const normal =
  "Keep the subject before the verb. This connector alone does not cause inversion.";
const normalFa =
  "این رابط به‌تنهایی جای فعل را عوض نمی‌کند. در جملهٔ خبری، فاعل را پیش از فعل بیاور.";
const invert =
  "Move the auxiliary or be before the subject. If there is no auxiliary, use do, does or did and a base verb.";
const invertFa =
  "فعل کمکی یا be را پیش از فاعل بگذار. اگر فعل کمکی نداری، از do، does یا did و شکل سادهٔ فعل اصلی استفاده کن.";
const english: SentenceTopic[] = [
  topic(
    "basic-1",
    "Word-for-word translation",
    "ترجمهٔ تحت‌اللفظی",
    "Agree is a verb, age takes be and really can intensify like.",
    "برای موافقت خودِ agree کافی است. برای سن از be و برای تأکید روی like از really استفاده کن.",
    ["Agreement", "I {agree|am agree} with you."],
    ["Age", "I {am|have} 25 years old."],
    ["Emphasis", "I {really|very} like this book."],
  ),
  topic(
    "basic-2",
    "Indirect questions",
    "جای فعل در پرسش غیرمستقیم",
    "Keep the subject before the verb in the embedded question. Remove question-only do or does.",
    "در بخش پرسشیِ غیرمستقیم، فاعل پیش از فعل می‌آید و do یا does پرسشی حذف می‌شود.",
    ["Where he lives", "Can you tell me where {he lives?|does he live?}"],
    ["The station", "Do you know where {the station is?|is the station?}"],
    [
      "Train time",
      "I don't know when {the train leaves.|does the train leave.}",
    ],
  ),
  topic(
    "basic-3",
    "Choose the verb",
    "انتخاب فعل مناسب",
    "Make a mistake, do homework and ask a question are the usual combinations.",
    "برای اشتباه کردن make، برای انجام تکلیف do و برای پرسیدن سؤال ask به کار می‌رود.",
    ["Mistake", "I {made|did} a mistake."],
    ["Homework", "She {does|makes} her homework."],
    ["Question", "I {asked|made} a question in class."],
  ),
  topic(
    "basic-4",
    "Missing prepositions",
    "حرف اضافهٔ جاافتاده",
    "Listen to a sound or music. Wait for a person or thing.",
    "برای گوش دادن به چیزی از listen to و برای منتظر کسی یا چیزی بودن از wait for استفاده کن.",
    ["Music", "I listen {to music.|music.}"],
    ["Bus", "She is waiting {for the|the} bus."],
    ["Radio", "He listens {to the|the} radio."],
  ),
  topic(
    "basic-5",
    "Reasons with because",
    "ترتیب واژه‌ها بعد از because",
    "Use because before a clause in normal order. Use because of before a noun phrase.",
    "پس از because ترتیب عادی فاعل و فعل می‌ماند. قبل از گروه اسمی مانند the rain از because of استفاده کن.",
    ["Being sick", "I stayed home because I {was sick.|sick was.}"],
    ["Leaving early", "I left early because {I|of I} was tired."],
    ["Illness", "She stayed home because she {was ill.|ill was.}"],
  ),
  topic(
    "basic-6",
    "Know and know how to",
    "دانستن و بلد بودن",
    "Know a person or fact. Use know how to with a base verb to describe an ability.",
    "برای شناخت شخص یا دانستن واقعیت از know استفاده کن. برای بلد بودن یک مهارت از know how to و شکل سادهٔ فعل کمک بگیر.",
    ["Swimming", "I know how {to swim.|swim.}"],
    ["Playing music", "She knows how {to play|play} the piano."],
    ["A person", "I know {my|how to my} neighbors."],
  ),
  topic(
    "basic-7",
    "Reflexive pronouns",
    "ضمیر انعکاسی",
    "To say who you are, use introduce with a reflexive pronoun matching the subject.",
    "برای معرفی خودت ضمیری هماهنگ با فاعل بعد از introduce بیاور. هنگام معرفی یک نفر دیگر نام یا ضمیر او را بگو.",
    ["Classmates", "I introduced {myself to|to} my classmates."],
    ["Colleagues", "She introduced {herself to|to} her new colleagues."],
    ["Neighbors", "We introduced {ourselves to|to} our new neighbors."],
  ),
  topic(
    "basic-8",
    "Modal verbs",
    "فعل اصلی بعد از فعل وجهی",
    "Use a base verb directly after can, must or should. Do not add to or an ending.",
    "بعد از can یا must یا should فعل اصلی را به شکل ساده، بدون to و بدون پسوند بیاور.",
    ["can", "She can {speak|speaks} English."],
    ["must", "I must {go.|to go.}"],
    ["should", "He should {study|studies} more."],
  ),
  topic(
    "basic-9",
    "Prepositions and meaning",
    "حرف اضافه و تفاوت معنا",
    "Use interested in for an interest, depend on for a condition and good at for a skill.",
    "برای علاقه از in، برای وابستگی با depend از on و برای مهارت با good از at استفاده کن.",
    ["Interest", "I am interested {in|on} music."],
    ["Dependence", "It depends {on|of} the weather."],
    ["A skill", "I am good {at|in} playing chess."],
  ),
  topic(
    "basic-10",
    "Natural word pairs",
    "ترکیب طبیعی واژه‌ها",
    "Heavy rain and rain heavily are natural ways to describe intense rainfall.",
    "برای باران شدید ترکیب heavy rain طبیعی‌تر است. کنار فعل rain از قید heavily استفاده کن.",
    ["Last night", "There was {heavy|strong} rain last night."],
    ["Yesterday", "We had {heavy|strong} rain yesterday."],
    ["An adverb", "It rained {heavily|strongly} yesterday."],
  ),
  topic(
    "negative",
    "Negative openings",
    "آغاز منفی یا محدودکننده",
    invert + " This pattern is often formal.",
    invertFa + " این الگو بیشتر در زبان رسمی دیده می‌شود.",
    [
      "never|never before|never in my life",
      "@ {have I|I have} seen such a storm.",
    ],
    ["never again", "@ {will I|I will} ignore a warning."],
    [
      "rarely|seldom|hardly ever|scarcely ever",
      "@ {does she go|she goes} to the cinema.",
    ],
    [
      "not once|not for a moment|at no time|at no point|on no occasion",
      "@ {did I doubt|I doubted} you.",
    ],
    ["in no way|by no means", "@ {is this|this is} easy."],
    [
      "on no account|under no circumstances|under no condition",
      "@ {should you|you should} open this door.",
    ],
    ["nowhere else|nowhere", "@ {can you|you can} see a view like this."],
    ["not since then", "@ {have we|we have} seen her."],
  ),
  topic(
    "only",
    "Only and not until",
    "وارونگی با only و not until",
    invert + " With only before the subject, keep normal word order.",
    invertFa + " اگر only فقط خود فاعل را مشخص کند، وارونگی نداریم.",
    [
      "only then|only later|only afterwards|not until then|only after the meeting|only after that",
      "@ {did I understand|I understood} the problem.",
    ],
    [
      "only recently|only in recent years",
      "@ {have we|we have} seen real progress.",
    ],
    ["only now", "@ {do I see|I see} the difference."],
    ["only once", "@ {have I|I have} missed a train."],
    [
      "only in this way|only in this case|only with help|only by doing so|only by practising|only by practicing",
      "@ {can we|we can} improve.",
    ],
    ["only at night", "@ {does he work|he works} here."],
    ["only + subject", "Only my sister {knows|does knows} the answer."],
  ),
  topic(
    "delayed",
    "Inversion in the main clause",
    "وارونگی فقط در بند اصلی",
    "Keep the first clause in ordinary order. Invert the main clause that follows.",
    "در بند اول ترتیب عادی را نگه دار. فعل کمکی فقط در بند اصلیِ بعد از آن جلو می‌آید.",
    [
      "only when|only after|not until",
      "@ she arrived {did I understand|I understood} the problem.",
    ],
    ["only if", "@ we work together {can we|we can} finish on time."],
    ["only once", "@ the rain stopped {could we|we could} leave."],
    ["not since", "@ I left home {have I|I have} felt so free."],
    [
      "not only … but also",
      "Not only {does she speak|she speaks} English, but she also speaks German.",
    ],
  ),
  topic(
    "rapid",
    "Two events close together",
    "دو رویداد پشت‌سرهم",
    "Fronted hardly, barely and scarcely pair with when or before. No sooner pairs with than. Invert the first clause.",
    "با hardly و barely و scarcely از when یا before، و با no sooner از than استفاده کن. در این الگو فقط بند اول وارونه می‌شود.",
    [
      "hardly|barely|scarcely",
      "@ {had we|we had} arrived when it started to rain.",
    ],
    ["no sooner", "@ {had he|he had} left than the phone rang."],
    ["little", "Little {did I know|did I knew} what lay ahead."],
  ),
  topic(
    "ifless",
    "Conditions without if",
    "وارونگی شرطی بدون if",
    "In a formal conditional without if, start with should, were or had. With if, keep the subject first.",
    "اگر if را در شرط رسمی حذف کنی، should یا were یا had پیش از فاعل می‌آید. با خود if، ترتیب معمول را نگه دار.",
    ["should", "{Should you need|Should you to need} help, please call."],
    ["were", "{Were I|Were I be} you, I would stay."],
    ["were … to", "{Were we to|Were we} leave now, we would arrive early."],
    ["had", "{Had I known|Had I knew}, I would have called."],
    ["if + had", "If {I had known|had I known}, I would have called."],
    ["if + should", "If {you should|should you} need help, call me."],
    ["if + were", "If {I were|were I} you, I would stay."],
  ),
  topic(
    "agreement",
    "So, neither and nor",
    "موافقت و وارونگی",
    "Use so to agree with a positive statement and neither or nor with a negative one. Repeat the auxiliary before the new subject. A result with so keeps normal order.",
    "برای «من هم» بعد از جملهٔ مثبت از so و بعد از جملهٔ منفی از neither یا nor استفاده کن. فعل کمکی پیش از فاعل جدید است. so به معنی «پس» این اثر را ندارد.",
    ["so + auxiliary", "Lea likes tea, and so {do I|I like}."],
    ["neither|nor", "I cannot swim, and # {can she|she can}."],
    ["so", "It was late, so {we went|went we} home."],
    ["nor + clause", "He did not call, nor {did he write|he wrote}."],
  ),
  topic(
    "place",
    "Place and direction",
    "وارونگی مکانی",
    "Here or there can put an intransitive verb before a noun. With a personal pronoun, keep the pronoun before the verb. Descriptive inversion is optional in many other contexts.",
    "در ساخت‌هایی با here یا there گاهی فعل پیش از اسم قرار می‌گیرد. با ضمیر شخصی، ترتیب عادی است. بسیاری از وارونگی‌های توصیفی اختیاری‌اند.",
    ["here", "Here {comes the bus|come the bus}."],
    ["there", "There {goes the train|go the train}."],
    ["here + pronoun", "Here {he is|he are}."],
    ["away|out|in|up|down", "@ {she went|did she went}."],
    ["on the hill", "On the hill {stood a castle|did stood a castle}."],
    ["there is", "There {is a problem|are a problem}."],
    ["so … that", "So tired {was he|did he was} that he fell asleep."],
    [
      "such … that",
      "Such {was the noise|were the noise} that I could not hear.",
    ],
  ),
  topic(
    "wh",
    "Direct questions",
    "پرسش مستقیم",
    "In questions about an object or an adverbial, invert the auxiliary and subject. When the question word is itself the subject, use normal order.",
    "برای پرسیدن دربارهٔ مفعول یا قید، فعل کمکی را جلو بیاور. اگر خود واژهٔ پرسشی فاعل است، وارونگی لازم نیست.",
    ["where", "@ {does she live|she lives}?"],
    [
      "when|why|how|how often|what time",
      "@ {do you travel|you travel} to work?",
    ],
    ["what", "@ {did he buy|did he bought}?"],
    ["how long|how far", "@ {did you walk|did you walked}?"],
    ["how much", "@ {does it cost|does it costs}?"],
    ["who|whom", "@ {did you meet|did you met}?"],
    ["which", "@ train {did you take|you took}?"],
    ["who + subject", "Who {lives|does lives} here?"],
    ["yes or no", "{Can she|Does she can} swim?"],
  ),
  topic(
    "indirect",
    "Embedded questions and relatives",
    "پرسش غیرمستقیم و موصولی",
    "The inner question or relative clause keeps its own subject before the verb. The outer question can still be inverted.",
    "در پرسش غیرمستقیم یا بند موصولی، فاعل پیش از فعل می‌ماند. خود جملهٔ اصلی ممکن است پرسشی باشد.",
    ["if|whether", "I wonder # {she is|is she} ready."],
    ["where|when|why|how", "Can you tell me # {she works|does she work}?"],
    ["what", "I wonder # {he wants|does he want}."],
    ["how long", "Do you know # {he stayed|did he stay}?"],
    ["who|whom", "She asked # {we saw|did we see}."],
    ["which", "I wonder # book {she chose|did she choose}."],
    ["whose", "I know # bag {this is|is this}."],
    ["that", "This is the book # {I bought|did I buy} yesterday."],
    ["whoever", "Whoever {wins|does wins} gets the prize."],
    ["whomever", "I will invite # {you suggest|do you suggest}."],
    ["whatever|whichever", "Take # book {you prefer|do you prefer}."],
  ),
  topic(
    "normalTime",
    "Time and place clauses",
    "بند زمان و مکان",
    normal,
    normalFa,
    [
      "when|whenever|while|whilst|as long as|so long as|where|wherever",
      "@ {I work|do I work}, I need a quiet room.",
    ],
    ["before", "@ {she left|did she leave}, she called me."],
    ["after|once|as soon as", "@ {she arrived|did she arrive}, I made tea."],
    ["until|till", "I waited # {he arrived|did he arrive}."],
    ["by the time", "@ {she arrived|did she arrive}, the train had left."],
    ["since|ever since", "@ {I moved|did I move} here, I have walked to work."],
  ),
  topic(
    "reasons",
    "Reasons, purpose and contrast",
    "علت، هدف و تضاد",
    normal,
    normalFa,
    [
      "as|because|now that|given that|seeing that|considering that",
      "@ {she was|was she} tired, we stopped.",
    ],
    [
      "in that",
      "These jobs are similar # {they both require|do they both require} care.",
    ],
    ["for fear that", "He whispered # {he might|might he} wake the baby."],
    [
      "so that|in order that",
      "I spoke slowly # {she could|could she} understand.",
    ],
    [
      "although|though|even though",
      "@ {he was|was he} tired, he kept working.",
    ],
    ["whereas", "I like tea, # {she prefers|does she prefer} coffee."],
    ["as if|as though", "He acted # {he knew|did he know} me."],
    ["except that", "Everything was fine # {we were|were we} late."],
  ),
  topic(
    "conditions",
    "Conditions with a connector",
    "شرط با رابط",
    normal + " In case expresses a precaution.",
    normalFa + " برای اقدام احتیاطی از in case استفاده کن.",
    [
      "if|even if|provided|provided that|providing|providing that|assuming that|on condition that",
      "@ {you are|are you} ready, we can leave.",
    ],
    ["unless", "We will wait # {you are|are you} ready."],
    ["supposing|supposing that", "@ {it rains|does it rain}, what will we do?"],
    [
      "in case|in the event that",
      "Take an umbrella # {it rains|does it rain}.",
    ],
    ["whether", "@ {it rains|does it rain} or not, we will go."],
  ),
  topic(
    "regular",
    "Linking adverbs",
    "قیدهای ربطی",
    normal + " Commas do not change this rule.",
    normalFa + " وجود ویرگول به‌تنهایی دلیل وارونگی نیست.",
    [
      except(
        en.adverb,
        "yesterday|tomorrow|usually|sometimes|today|then|also|next|first|afterwards|afterward|eventually|later|for example|for instance|instead|otherwise|by contrast|even so|nevertheless|nonetheless|however|on the other hand|in contrast|still",
      ),
      "@, {we need|need we} more time.",
    ],
    [
      "however|nevertheless|nonetheless|still|by contrast|in contrast|on the other hand|even so",
      "It was cold. @, {we went|went we} outside.",
    ],
    ["instead", "I took a break. @ of working, {I read|read I} a book."],
    ["otherwise", "Hurry up. @, {we will|will we} miss the train."],
    [
      "first|next|then|afterwards|afterward|later|eventually|yesterday",
      "@ {we went|went we} home.",
    ],
    ["usually|sometimes|today|tomorrow", "@ {we work|work we} at home."],
    ["also|for example|for instance", "@, {we can|can we} take the train."],
  ),
  topic(
    "pairs",
    "Coordinating words and pairs",
    "رابط‌های هم‌پایه و دوتکه",
    normal + " A pair joining two nouns does not invert the clause.",
    normalFa + " وقتی رابط دوتکه فقط دو اسم را وصل می‌کند، وارونگی لازم نیست.",
    ["and|but|yet", "I was tired, # {I kept|kept I} working."],
    ["or", "We can wait, # {we can|can we} leave now."],
    ["for", "We stayed inside, # {it was|was it} raining."],
    ["both … and", "Both Sam and Mia {play|plays} tennis."],
    ["either … or", "Either you {come with us|with us come} or you stay here."],
    ["neither … nor", "Neither Sam nor Mia {is|does is} here."],
    [
      "not only … but also + noun",
      "Not only Sam but also Mia {plays|does plays} tennis.",
    ],
    [
      "the more … the more",
      "The more I practise, the more {I learn|I learning}.",
    ],
  ),
];
export const sentenceTopics = (language: Language): readonly SentenceTopic[] =>
  language === "de" ? german : english;
