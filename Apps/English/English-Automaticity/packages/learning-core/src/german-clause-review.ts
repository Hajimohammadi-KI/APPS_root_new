import type { WritingIssue } from "./writing-rules";
import { relativeDas } from "./german-relative-das";
import { modals, verbs } from "./grammar-lexicon";

type Support = "fa" | "en" | "de";
const messages = {
  // Keep the two word-sense explanations separate from comma feedback.
  genericSubject: [
    "Das unpersönliche Pronomen man schreibt man mit einem n. Mann ist ein Nomen.",
    "ضمیر نامعین man با یک n نوشته می‌شود. Mann اسم است و به معنی مرد است.",
  ],
  reflexiveLohnen: [
    "Wenn etwas die Mühe wert ist, heißt es sich lohnen. Löhnen bedeutet bezahlen.",
    "برای بیان ارزش داشتن از sich lohnen استفاده کن. فعل löhnen به معنی پول دادن است.",
  ],
  clauseComma: [
    "Hauptsatz und Nebensatz werden durch ein Komma getrennt.",
    "جملهٔ اصلی و جملهٔ وابسته را با ویرگول از هم جدا کن.",
  ],
  contrastComma: [
    "Vor dem Gegensatz mit aber oder sondern steht ein Komma.",
    "پیش از عبارت متضاد با aber یا sondern ویرگول بگذار.",
  ],
  purposeComma: [
    "Trenne die Infinitivgruppe mit um … zu durch ein Komma ab.",
    "گروه مصدری با um … zu را با ویرگول جدا کن.",
  ],
  complementDass: [
    "Hier beginnt ein eigener Nebensatz. Die Konjunktion dass schreibt man mit zwei s.",
    "اینجا یک جملهٔ وابسته آغاز می‌شود. حرف ربط dass را با دو s بنویس.",
  ],
  articleDas: [
    "Vor diesem sächlichen Nomen steht der Artikel das mit einem s.",
    "پیش از این اسم خنثی حرف تعریف das را با یک s بنویس.",
  ],
  dependentFinite: [
    "In der Standardschriftsprache steht hier das gebeugte Verb am Ende des Nebensatzes.",
    "در آلمانی معیار نوشتاری اینجا فعل صرف‌شده در پایان جملهٔ وابسته می‌آید.",
  ],
  frontedV2: [
    "Der Nebensatz steht schon an erster Stelle. Im Hauptsatz folgt nun das gebeugte Verb.",
    "جملهٔ وابسته جایگاه اول را گرفته است. پس از آن فعل صرف‌شدهٔ جملهٔ اصلی می‌آید.",
  ],
} as const;
type RuleName = keyof typeof messages;
type Add = (
  start: number,
  end: number,
  replacement: string,
  rule: RuleName,
) => void;

// Preterite modals carry tense too. Move the original form intact.
const modalForms = new Set([
  ...modals.de.flatMap((v) => v.forms),
  ..."musste mussten musstest musstet konnte konnten konntest konntet wollte wollten wolltest wolltet durfte durften durftest durftet sollte sollten solltest solltet".split(
    " ",
  ),
]);
const finiteForms = new Set([
  ...modalForms,
  ...verbs.de.flatMap((v) => v.forms),
  // Gab closes an es gab clause even when a comparative clause follows.
  ..."gab gaben gabst gabt bin bist ist sind seid war waren warst wart wäre wären habe hast hat haben habt hatte hatten hätte hätten weiß wissen wusste wussten dachte dachten wird werden wurde wurden würde würden gäbe gibt geben gibst gebe nehme nimmst nimmt nehmen geht gehe gehen ging gingen kam kamen kommt kommst komme kommen fährt fahren fahre fährst lief läuft sieht sehe siehst mag müsste dürfte finde fand findet finden trifft treffen treffe gefällt gefallen bekomme bekommt bekommen schläft bleibt bleibe bleiben hält abfährt stattfindet anfängt beginnt endet funktioniert dauert fehlt steht liegt regnet schneit scheint braucht arbeitet arbeiten bezahlen bitte".split(
    " ",
  ),
]);
// A finite legen can govern the first clause before weil and an
// embedded question, even with no punctuation in the original text.
// Recognize reflexive requests before locating the clausal boundary.
const simpleFinite =
  /^(?:sag|frag|interessier|denk|glaub|hoff|mein|hör|fühl|mach|wohn|leb|bleib|kauf|such|plan|spar|brauch|spiel|schreib|lern|studier|ruf|versuch|komm|geh|fahr|bezahl|pass|schenk|zähl|freu|tanz|trink|liefer|informier|entscheid|kontaktier|erzähl|versteh|besuch|bestell|buch|beginn|schaff|klapp|stimm|fehl|dank|wünsch|miet|schick|antwort|arbeit|wart|meld|sitz|steh|lieg|geb|bekomm|bedeut|zeig|bitt|kenn|erreich|lauf|red|sprech|erklär|vergess|verdien|verbring|nutz|helf|versprech|gescheh|zieh|leg)(?:e|st|t|en|et|est|te|ten|test)$/u;
const finite = (word: string) =>
  finiteForms.has(word) || simpleFinite.test(word);
const subject =
  /^(?:ich|du|er|sie|es|wir|ihr|Sie|man|alles|niemand|jeder|jemand|das|der|die|ein|eine|mein|meine|dein|deine|sein|seine|ihre|unser|unsere|euer|eure|Ihr|Ihre|dieser|diese|dieses|viele|alle)\b/u;
const pronoun = /^(?:ich|du|er|sie|es|wir|ihr|Sie|man)$/u;
const reporting =
  /(?:^| )(?:glaub\p{Ll}*|hoff\p{Ll}*|weiß|wiss\p{Ll}*|wusst\p{Ll}*|denk\p{Ll}*|dacht\p{Ll}*|sag\p{Ll}*|find\p{Ll}*|mein\p{Ll}*|gehört|gesagt|gedacht|gewusst|gelesen|gesehen|erfahren|sicher|wichtig|klar|gut|schade|froh|schön|freu\p{Ll}* mich|freu\p{Ll}* uns|Leid|leid)(?: nicht| auch| sehr| schon)?$/u;
const indirect =
  /(?:^| )(?:frag\p{Ll}*|gefragt|sag\p{Ll}*|gesagt|weiß|wiss\p{Ll}*|wusst\p{Ll}*|erfahr\p{Ll}*|erklär\p{Ll}*|versteh\p{Ll}*|zeig\p{Ll}*|interessiert|verraten|erinnern|mitteilen|schreiben|erfahren|sehen|erzähl\p{Ll}*)(?: mir| mich| uns| Ihnen| dir| dich| auch| bitte| noch| leider| nicht| genau){0,4}$/iu;
// These words open the clause together with weil or wenn. A comma, where
// one is needed, stands before the pair: "und zwar weil", "und nicht weil".
const opensTogether =
  /(?:^| )(?:zwar|einerseits|andererseits|teils|teilweise|nämlich|zumindest|wenigstens|jedenfalls|hauptsächlich|kurz|lange|vor allem|(?:und|oder|aber|sondern) nicht)$/u;
const noBoundary =
  /(?:^| )(?:und|auch|oder|aber|nur|so|noch|gerade|selbst|sogar|bloß|allein|es sei denn|besonders|erst|außer|immer|egal|genau|sondern|ohne|statt|anstatt|um|einfach|als|zumal|vorausgesetzt|insbesondere|ob|je|bis|dann|sonder)$|(?:^|[,;:–—] )(?:doch|denn|jedoch|nun|allerdings|möglicherweise|vielleicht|vor allem|wahrscheinlich|zumindest)$/u;

function isPurpose(prefix: string, body: string) {
  // "um so mehr zu schätzen": um so stands before a comparative.
  if (/^(?:um )?so (?:mehr|weniger|\p{Ll}+er)(?: |$)/u.test(body)) return false;
  // One infinitive group is still open: the second um belongs to the verb,
  // as in "um uns heute um den Garten kümmern zu können".
  if (
    /(?:(?:^|, )[Uu]m|(?:^| )um (?:sich|mich|dich|uns|euch|nicht|nie|ihn|ihm|ihr|ihnen|sie|es|mir|dir|heute|morgen|dort|auch|endlich|immer)) (?!.*(?: |^)(?:\p{Ll}+)?zu)/u.test(
      prefix + " ",
    )
  )
    return false;
  if (
    /(?:^| )(?:mich|dich|sich|uns|euch)(?: |$)/u.test(prefix) &&
    /(?:^| )zu (?:kümmern|bemühen|bewerben|sorgen|drehen|streiten)$|(?:^| )(?:kümmern|bemühen|bewerben|sorgen|streiten) zu (?:können|müssen|dürfen|wollen|sollen)$/u.test(
      body,
    )
  )
    return false;
  // Behind a comma without a verb of its own, an infinitive group is
  // already open: ", seine Firma um viel Geld zu bringen".
  const own = prefix.split(/[,;:]/u).at(-1)!.trim();
  if (
    /[,;:]/u.test(prefix) &&
    !own
      .split(" ")
      .some(
        (w) =>
          /^\p{Ll}/u.test(w) &&
          !/^(?:heute|gerade|gerne|beide|alle|viele|ohne|statt|bitte)$/u.test(
            w,
          ) &&
          finite(w),
      )
  )
    return false;
  // "Lust, morgen um den See zu laufen", "Er plant, …": the main clause
  // calls for an infinitive group without um.
  if (
    /(?:^| )(?:Lust|Angst|Idee|Plan|Traum|Wunsch|verboten|erlaubt|versuch(?:e|st|t|en|te|ten)|plan(?:e|st|t|en|te|ten)|beginn(?:e|st|t|en)|begann(?:en)?|beschließ(?:e|t|en)|beschloss(?:en)?|hoff(?:e|st|t|en|te|ten)|träum(?:e|st|t|en|te|ten)|vergess(?:e|en)|vergisst|vergaß(?:en)?|versprech(?:e|en)|verspricht|versprach(?:en)?|versprochen)(?: |$)/u.test(
      prefix,
    )
  )
    return false;
  // "Du brauchst dir um Tom keine Sorgen zu machen": zu machen belongs to
  // brauchst. "Ich brauche ein Auto, um …" already has its object.
  if (
    (/(?:^| )brauch(?:e|st|t|en|te|ten)(?: |$)/u.test(prefix) &&
      !/ brauch\p{Ll}* .*\p{Lu}/u.test(prefix)) ||
    /(?:^| )(?:schein(?:e|st|t|en)|schien(?:en)?|pfleg(?:e|st|t|en|te|ten)|droh(?:e|st|t|en|te|ten))(?: |$)/u.test(
      prefix,
    ) ||
    / (?:Sorgen?|Gedanken|Mühe) zu machen$/u.test(body) ||
    // "Du brauchst dir keine Sorgen um mich zu machen": the noun governs um.
    / (?:Bemühungen|Gedanken|Kampf|Sorgen?|Streit|Trauer|Wettbewerb)$/u.test(
      prefix,
    ) ||
    // "Du hast um deine Freiheit zu kämpfen": haben … zu means must.
    (/(?:^| )(?:habe?|hast|hat|haben|habt|hatten?|hattest|hattet)(?: (?:ich|du|er|sie|es|wir|ihr|Sie|man))?(?: (?:auch|immer|jetzt|noch|nicht|nur|oft|selbst|stets))?$/iu.test(
      prefix,
    ) &&
      !/^(?:sich |mich |dich |uns |euch )?(?:\p{Ll}+)?zu/u.test(body))
  )
    return false;
  // The same preposition can express a time, an amount or govern a nominal
  // object inside another infinitive group (sich um etwas kümmern).
  if (
    /^(?:\d|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|(?:\p{Ll}*(?:zehn|zig|ßig|hundert|tausend))|elf|zwölf|halb|viertel|jeden Preis|die Hälfte|das Doppelte|Mitternacht|Mittag)(?: |$)/u.test(
      body,
    )
  )
    return false;
  if (
    /(?:^| )(?:mich|dich|sich|uns|euch)$/u.test(prefix) ||
    /(?:^| )(?:geht|ging|bitte|bittet|bitten|bewirbt|bewerbe|kümmer\p{Ll}*|handelt|gebeten|sorge\p{Ll}*)\b/u.test(
      prefix,
    )
  )
    return false;
  return /^(?:[\p{L}-]+ ){0,11}(?:zu |(?:ab|an|auf|aus|ein|mit|um|los|zu|zurück|vor|weg)zu)[a-zäöüß]{2,}(?:en|ern|eln)$/u.test(
    body,
  );
}

function relativeBoundary(prefix: string, body: string) {
  if (
    !/ (?:ein|eine|einen|mein|meine|meinen|kein|keine|keinen|der|das|die|den) (?:\p{Ll}+ )?\p{Lu}\p{Ll}+$/u.test(
      prefix,
    )
  )
    return false;
  if (
    !/^(?:(?:ich|du|er|sie|es|wir|ihr|Sie|man) |(?:in|im|am|auf|mit|bei|neben|vor|aus) (?:[a-zäöüß]+ )?\p{Lu}\p{Ll}+ |(?:nicht |sehr |zu |auch |wirklich |immer |oft |noch ){1,3}\p{Ll}+ )/u.test(
      body,
    )
  )
    return false;
  const words = body.split(" "),
    last = words.at(-1)!;
  // "ob ich auf der Liste der zu der Feier Eingeladenen stehe": the open
  // clause still needs its verb, so a second clause would need another one.
  const own = prefix.split(",").at(-1)!.trim();
  if (
    /^(?:als|bevor|bis|da|damit|dass|falls|indem|nachdem|ob|obwohl|seit|seitdem|sobald|solange|sooft|während|wann|warum|weil|wenn|wie|wo|wobei|wohin)(?= )/iu.test(
      own,
    ) &&
    !own.split(" ").slice(1).some(finite) &&
    !words.slice(0, -1).some(finite)
  )
    return false;
  return finite(last) && !/(?:en|ern|eln)$/u.test(last);
}

// Possessives such as meine and sein can look like verbs. A following
// explicit noun phrase resolves their role inside a verbal bracket.
function determinerSlot(words: string[], index: number) {
  return (
    /^(?:k?ein|mein|dein|sein|ihr|unser)(?:e|en|em|er|es)?$/u.test(
      words[index] ?? "",
    ) &&
    (/^\p{Lu}/u.test(words[index + 1] ?? "") ||
      (/^(?:neu|alt|groß|klein|gut|wichtig|interessant|lang|kurz|rot|blau|teuer|teur|günstig|eigen|nächst|letzt|schön|nett|modern|jung|liebe|passend|frei)(?:e|en|em|er|es)$/u.test(
        words[index + 1] ?? "",
      ) &&
        /^\p{Lu}/u.test(words[index + 2] ?? "")))
  );
}

// A plural finite verb can look exactly like an infinitive. Before
// treating aber as a conjunction, check whether a modal or perception verb
// still needs its infinitive. Use the current clause only. A complete
// earlier predicate ("muss arbeiten") can introduce a real contrast.
function pendingInfinitive(prefix: string, verb: string, after: string) {
  if (!/(?:en|ern|eln|tun|sein)$/u.test(verb)) return false;
  const left = prefix.slice(prefix.lastIndexOf(",") + 1).trim();
  const governor =
    /(?:^| )(?:möchte(?:st|n|t)?|mögen|mag|magst|will|willst|wollte(?:st|n|t)?|wollen|wollt|soll(?:st|t|en)?|sollte(?:st|n|t)?|muss(?:t)?|müss(?:en|t)|m(?:u|ü)sste(?:st|n|t)?|kann(?:st)?|könn(?:en|t)|k(?:o|ö)nnte(?:st|n|t)?|darf(?:st)?|dürf(?:en|t)|d(?:u|ü)rfte(?:st|n|t)?|würde(?:st|n|t)?|werde(?:t|n)?|wird|wirst|habe(?:n)?|hab(?:t)?|hast|hat|h(?:a|ä)tte(?:st|n|t)?|sieht|siehst|sehe|sehen|sah(?:en)?|höre(?:n)?|hörte(?:n)?|hört|lässt|lass(?:e|en|t)|ließ(?:en)?)\b/iu.exec(
      left,
    );
  if (!governor) {
    // A subordinator can place the only finite form at the end.
    return (
      /^(?:dass|weil|ob|wenn|als|während|damit|obwohl|sobald|was|wie|warum)\b/iu.test(
        left,
      ) &&
      !left.split(/\s+/u).some(finite) &&
      finite(after.trim().split(/\s+/u).at(-1) ?? "")
    );
  }
  const rest = left.slice(governor.index + governor[0].length).trim();
  // In habe keine Zeit, haben has a complete noun object, not a pending passive.
  if (
    // The subject follows habe after an opening time phrase.
    /^(?:(?:ich|du|er|sie|es|wir|ihr|Sie|man) )?(?:keine|viel|wenig|genug|etwas) (?:Zeit|Geld|Geduld|Erfahrung|Lust|Angst|Hoffnung)$/u.test(
      rest,
    )
  )
    return false;
  // Neither heute nor a bare object finishes a modal clause. A past
  // participle or an infinitive immediately before aber can finish it.
  if (
    /(?:^| )(?:sein|tun|haben|werden|bekommen|verlassen|verstanden|besucht|erledigt|bezahlt|erreicht|gesehen|gelesen|gehört|gedacht|[a-zäöüß-]{3,}(?:en|ern|eln)|ge[a-zäöüß-]+t)$/u.test(
      rest,
    ) &&
    !/(?:^| )(?:gestern|heute|morgen|ihnen|ihren|diesen|den|einen|dann|schon|eben|oben|unten|neben|draußen|vorhin|inzwischen|zusammen|allein|Ihnen)$/u.test(
      rest,
    )
  )
    return false;
  return true;
}

// Accept a new subject only if the previous predicate can end here.
function contrastClause(prefix: string, body: string) {
  // In "wir müssen aber die Rechnung bezahlen", aber is a particle.
  // Require a second subject and a finite predicate in second position.
  const clause =
    // A possessive can also introduce the subject of the second clause.
    /^(?:ich|du|er|sie|es|wir|ihr|Sie|man|(?:der|das|die|mein|meine|dein|deine|sein|seine|ihr|ihre|unser|unsere|euer|eure|Ihr|Ihre|ein|eine) (?:\p{Ll}+ )?\p{Lu}\p{Ll}+) (\p{Ll}+)(.*)$/u.exec(
      body,
    );
  // A spelling shared by a finite verb and an infinitive is not enough to prove a new predicate.
  if (
    !clause ||
    !finite(clause[1]!) ||
    pendingInfinitive(prefix, clause[1]!, clause[2]!)
  )
    return false;
  return Boolean(clause[2]) || !/(?:en|ern|eln)$/u.test(clause[1]!);
}

function auxiliaryFrame(verb: string, words: string[]) {
  if (
    !/^(?:habe|hast|hat|haben|habt|hatte|hattest|hatten|hattet|hätte|hätten)$/u.test(
      verb,
    )
  )
    return false;
  const phrase = words.join(" ");
  // Count an ordinary possession or an amount of time as one complement.
  // A second participle or an unbounded infinitive would change the reading.
  if (
    /^(?:(?:genug|wenig|viel|mehr|keine) Zeit (?:zum|zum gemeinsamen) (?:Spielen|Lernen|Lesen|Essen|Kochen|Arbeiten|Üben|Schlafen)|(?:einen|keinen) (?:Garten|Balkon|Parkplatz|Keller|Hof))$/u.test(
      phrase,
    )
  )
    return true;
  if (
    /^(?:(?:noch|leider|heute|jetzt|morgen) )?(?:ein|eine|einen|kein|keine|keinen) (?:Auto|Wohnung|Fahrkarte|Ticket|Schlüssel|Zug|Platz|Termin|Zeit|Frage|Problem)$/u.test(
      phrase,
    )
  )
    return true;
  // A bounded zu-complement, a fixed object or a time expression
  // can be followed by haben. Do not disturb a double infinitive.
  if (
    /^(?:(?:heute|morgen|jetzt|noch|leider) ){0,2}(?:(?:viel|wenig|einiges|nichts|etwas|mehr) zu (?:tun|besprechen|erledigen|lernen|lesen|klären|sagen)|(?:keine|wenig) Zeit mehr|Geburtstag|[Rr]echt)$/u.test(
      phrase,
    )
  )
    return true;
  const participle = words.at(-1)!;
  if (
    !/^(?:verpasst|vergessen|gearbeitet|gekauft|gesehen|bestellt|verloren|gelesen|bekommen|verstanden|geschrieben|geplant|erwartet|geschafft|gefunden|gemacht|gelernt|bezahlt|angerufen|besucht|gesagt|besprochen|abgegeben|funktioniert|gefragt)$/u.test(
      participle,
    )
  )
    return false;
  // Only short, self-contained complements. A second verb, conjunction or
  // embedded question would make the end of the verb group ambiguous.
  return (
    words.length <= 9 &&
    words.slice(0, -1).every((w, index) => {
      // "meine" and "sein" can be possessives as well as verbs.
      // Allow the adjective between a determiner and the object, but
      // never lift an intervening verb out of a second clause.
      if (
        determinerSlot(words, index) ||
        (index > 0 && determinerSlot(words, index - 1) && /^\p{Ll}/u.test(w))
      )
        return true;
      return (
        !finite(w) &&
        /^(?:heute|morgen|gestern|leider|bereits|noch|schon|nie|nicht|mehr|hier|dort|immer|wieder|oft|sehr|gut|das|der|die|dem|den|in|am|im|mit|zu|von|gar|mich|dich|ihn|mir|dir|ihm|ihnen|uns|euch|sie|es|alles|nichts|\p{Lu}\p{Ll}+)$/u.test(
          w,
        )
      );
    })
  );
}
function verbFinal(body: string) {
  // A finite form alone does not justify moving any of the other words.
  // Limit complements to identifiable adverbials, predicates and verb groups.
  const m =
    /^(?:(?:ich|du|er|sie|es|wir|ihr|Sie|man)|(?:der|die|das|mein|meine|dein|deine|unser|unsere) (?:\p{Ll}+ )?\p{Lu}\p{Ll}+) (?:heute |morgen |hier |dort |jetzt |noch |gestern )?(\p{Ll}+) (.+)$/u.exec(
      body,
    );
  if (!m) return;
  const verb = m[1]!,
    rest = m[2]!;
  if (!finite(verb) || /[,;:\d–—()]/u.test(rest)) return;
  const frame = rest.split(" ");
  const last = frame.at(-1)!;
  let final = verb;
  // A reflexive interest frame has a closed prepositional object. Do not
  // move a bare finite verb ahead of a possible second predicate.
  if (/^interessier(?:e|st|t|en)$/u.test(verb)) {
    if (
      !/^(?:mich|dich|sich|uns|euch) für (?:(?:den|einen|das|die|ein|eine|[Ii]hr(?:e|en)?|dein(?:e|en)?|diesen|dieses|diese) )?(?:(?:neue|neuen|deutsche|deutschen|angebotenen|ausgeschriebene|ausgeschriebenen|geplante|geplanten) )?\p{Lu}[\p{L}-]+$/u.test(
        rest,
      )
    )
      return;
  } else if (
    /^(?:werde|wirst|wird|werden|werdet|würde|würdest|würden|würdet)$/u.test(
      verb,
    )
  ) {
    // A temporal adverb and a final infinitive distinguish this future
    // construction from passive worden or a predicative werden.
    if (
      !/^(?:(?:nicht|doch|auch|wirklich|noch|dann|morgen|heute|bald|wieder|später|rechtzeitig|pünktlich|hier|hierher|dort|zurück|nach Hause|am Montag|nächste Woche) ){1,5}(?:kommen|ankommen|gehen|abfahren|bleiben|arbeiten|beginnen|anfangen|aufhören|teilnehmen|fahren|anrufen|helfen|zurückkommen)$/u.test(
        rest,
      )
    )
      return;
  } else if (modalForms.has(verb)) {
    if (
      !/^(?:[a-zäöüß]{2,}(?:en|ern|eln)|tun|sein)$/u.test(last) ||
      // A determiner-form homograph does not form an extra predicate.
      frame.slice(0, -1).some((w, i) => finite(w) && !determinerSlot(frame, i))
    )
      return;
  } else if (/^(?:findet|finden)$/u.test(verb) && last === "statt") {
    frame.pop();
    final = "statt" + verb;
  } else if (
    // Predicative adjectives can carry zu or sehr before a final copula.
    !(
      /^(?:ist|sind|war|waren|bin|bist|seid|wäre|wären)$/u.test(verb) &&
      /^(?:(?:nicht|noch|schon|sehr|zu|wirklich|viel|immer|etwas) ){0,3}(?:kompliziert|einfach|schwierig|unverständlich|teuer|langsam|schnell|nützlich|hilfreich|praktisch|lang|kurz|weit|nah)$/u.test(
        rest,
      )
    ) &&
    !auxiliaryFrame(verb, frame) &&
    !/^(?:(?:heute|morgen|jetzt|dort|hier|gestern|oft|wirklich|noch|nicht|sehr|immer|bereits|wieder|bald|pünktlich|später|auch|lange|allein|müde|krank|fertig|bereit|teuer|zufrieden|wichtig|gut|schlecht|richtig|falsch|viel|wenig|genug|früher|zusammen|schnell|spät|frei|glücklich|zu Hause|nach Hause|in \p{Lu}\p{Ll}+|nach \p{Lu}\p{Ll}+|am \p{Lu}\p{Ll}+|(?:eine?|keine?|mehr|viel|wenig|genug) (?:Zeit|Arbeit|Geld|Angst|Panne|Termin|Frage|Problem)|Zeit|Geld|Arbeit)(?: |$)){1,6}$/u.test(
      rest,
    )
  )
    return;
  return {
    start: body.length - rest.length - verb.length - 1,
    replacement: [...frame, final].join(" "),
  };
}

// An opening clause can have two independent errors before the main
// clause even begins. Locate a bounded complement first. In particular,
// "besuche ich meine Eltern" already starts with a verb; meine is a
// possessive here, not the next predicate. Keep the three original spans.
function initialComplement(clause: string, start: number, add: Add) {
  // Keep the conditional mood when moving hätte or wäre, including
  // a separate würde construction in the main clause.
  // An existing comma still permits the modal and V2 checks below.
  const prefix =
    /^(?:Wenn|Falls|Obwohl|Weil|Sobald|Solange|Als) ((?:ich|du|er|sie|es|wir|ihr|Sie|man) (?:habe|hast|hat|haben|habt|hatte|hatten|hätte|hättest|hätten|hättet|wäre|wärest|wären|wärt|bin|bist|ist|sind|seid|war|warst|waren|wart) (?:(?:heute|morgen|jetzt|noch|sehr|nicht|wieder) ){0,2}(?:(?:keine|viel|wenig|genug|mehr) )?(?:Zeit|Arbeit|Geld|müde|krank|fertig|bereit|frei|glücklich|zu Hause)),? (\p{Ll}+) (\p{L}+)(?= |$)/du.exec(
      clause,
    );
  if (!prefix) return false;
  const body = prefix[1]!,
    first = prefix[2]!,
    second = prefix[3]!,
    move = verbFinal(body),
    reverse = pronoun.test(first) && finite(second);
  if (!move || (!reverse && !(finite(first) && pronoun.test(second))))
    return false;
  // Do not identify a possessive as the verb of the second clause.
  if (
    reverse &&
    determinerSlot(clause.slice(prefix.indices![3]![0]).split(" "), 0)
  )
    return false;
  const [offset, boundary] = prefix.indices![1]!;
  add(
    start + offset + move.start,
    start + boundary,
    move.replacement,
    "dependentFinite",
  );
  if (clause[boundary] !== ",")
    add(start + boundary, start + boundary + 1, ", ", "clauseComma");
  if (reverse)
    add(
      start + prefix.indices![2]![0],
      start + prefix.indices![3]![1],
      second + " " + first,
      "frontedV2",
    );
  return true;
}

function fronted(clause: string, start: number, add: Add) {
  // A comma inserted during the previous attempt must not hide a
  // remaining subjunctive. Indicatives with commas have their own reader.
  if (
    /^(?:Wenn|Falls|Obwohl|Weil|Sobald|Solange|Als) (?:ich|du|er|sie|es|wir|ihr|Sie|man) (?:hätte|hättest|hätten|hättet|wäre|wärest|wären|wärt) [^,]+, /u.test(
      clause,
    )
  ) {
    initialComplement(clause, start, add);
    return;
  }
  if (
    !/^(?:Wenn|Falls|Obwohl|Weil|Sobald|Bevor|Nachdem|Solange|Als) /u.test(
      clause,
    ) ||
    clause.includes(",")
  )
    return;
  if (initialComplement(clause, start, add)) return;
  const words = [...clause.matchAll(/\p{L}+/gu)];
  if (!subject.test(clause.slice(words[1]?.index ?? 0))) return;
  for (let i = 2; i + 2 < words.length; i++) {
    const end = words[i]!,
      one = words[i + 1]!,
      two = words[i + 2]!;
    if (!finite(end[0])) continue;
    // A dash or a bracket already separates the two parts.
    if (/[^\s\p{L}]/u.test(clause.slice(end.index! + end[0].length, two.index)))
      continue;
    // Never invert a pronoun followed by a possessive noun phrase.
    if (
      determinerSlot(
        words.map((w) => w[0]),
        i + 2,
      ) &&
      pronoun.test(one[0])
    )
      continue;
    const reverse = pronoun.test(one[0]) && finite(two[0]);
    if (!reverse && !(finite(one[0]) && pronoun.test(two[0]))) continue;
    if (
      reverse &&
      /^(?:sie|ihr)$/u.test(one[0]) &&
      /^(?:zu|lassen|können|sollen|müssen|wollen)$/u.test(
        words[i + 3]?.[0] ?? "",
      )
    )
      continue;
    add(
      start + end.index!,
      start + end.index! + end[0].length,
      end[0] + ",",
      "clauseComma",
    );
    if (reverse)
      add(
        start + one.index!,
        start + two.index! + two[0].length,
        two[0] + " " + one[0],
        "frontedV2",
      );
    break;
  }
}

// A relative clause can come before the first main verb. Look for an
// explicit plural antecedent and a bounded predicate. In particular,
// exclude a second noun phrase such as "die Kinder die Straße ...".
function relativeCommas(clause: string, start: number, add: Add) {
  for (const m of clause.matchAll(
    /\b(?:[Dd]ie|[Vv]iele|[Aa]lle|[Mm]eine|[Uu]nsere|[Dd]iese) (?:[\p{Ll}]+ )?(?:Menschen|Leute|Personen|Kinder|Männer|Frauen|Eltern|Schüler|Schülerinnen|Lehrer|Lehrerinnen|Studenten|Studentinnen|Studierenden|Mitarbeiter|Mitarbeiterinnen|Freunde|Kollegen|Nachbarn)(,?) (die) ((?:(?:hier|dort|heute|morgen|jetzt|oft|noch|schon|auch|immer|zusammen|allein|nicht|gern|gerne|viel|gut|im Ausland|in \p{Lu}\p{Ll}+|zu Hause|an der Universität|in der Stadt) ){1,5}(?:arbeiten|leben|spielen|wohnen|lernen|studieren|bleiben|kommen|helfen|sind|fahren|warten|fehlen|schlafen|lesen|reisen|schreiben))(?=,|$| (?:sind|haben|brauchen|fahren|finden) )/dgu,
  )) {
    const [a, b] = m.indices![2]!;
    if (!m[1]) add(start + a - 1, start + b, ", die", "clauseComma");
    // Close only before a clear main predicate. A modal or werden can
    // still belong to the relative clause (arbeiten müssen und ...).
    const end = m.index! + m[0].length;
    if (clause[end] === " ") {
      const verb = m[3]!.split(" ").at(-1)!;
      add(start + end - verb.length, start + end, verb + ",", "clauseComma");
    }
  }
  // Indefinite pronouns take a was-relative. A second finite verb
  // distinguishes it from a question or the colloquial "noch was".
  for (const m of clause.matchAll(
    /\b(?:[Aa]lles|[Nn]ichts|[Ee]twas|[Vv]ieles|[Ww]enig)( was) (?:ich|du|er|sie|es|wir|ihr|Sie|man) ((?:[\p{L}-]+ ){0,8}\p{Ll}+)(?=,|$)/dgu,
  )) {
    if (!finite(m[2]!.split(" ").at(-1)!)) continue;
    const [a, b] = m.indices![1]!;
    add(start + a, start + b, ", was", "clauseComma");
  }
}

// Require a subject slot for man, and a reflexive frame for lohnen.
// The ordinary noun Mann and the verb löhnen (pay) remain available.
function clauseReadings(clause: string, start: number, add: Add) {
  for (const m of clause.matchAll(/\b(\p{L}+) (mann)(?= )/dgu)) {
    const prior = m[1]!.toLowerCase();
    if (
      !/^(?:wenn|weil|dass|ob|falls|obwohl|damit|kann|könnte|soll|sollte|darf|muss|möchte|hat|hätte|ist|wird|würde|hatte|sieht|findet|braucht|sagt|lernt|weiß|macht|bekommt|verliert)$/u.test(
        prior,
      )
    )
      continue;
    const [a, b] = m.indices![2]!;
    add(start + a, start + b, "man", "genericSubject");
  }
  for (const m of clause.matchAll(
    /\b(?:(löhnt)(?= sich\b)|sich (löhnt)\b)/dgu,
  )) {
    // A person who pays themself can literally use löhnen. Require an
    // impersonal subject or an inanimate antecedent for the idiom.
    if (
      !/(?:^| )(?:[Ee]s|[Dd]as|[Dd]ies|[Dd]ieses|Aufwand|Mühe|Arbeit|Reise|Projekt|Investition|Versuch|Weg|Besuch) $/u.test(
        clause.slice(0, m.index),
      )
    )
      continue;
    const [a, b] = m.indices![1] ?? m.indices![2]!;
    add(start + a, start + b, "lohnt", "reflexiveLohnen");
  }
}

function checkSentence(clause: string, start: number, add: Add) {
  // Use offsets from the original text so simultaneous fixes stay aligned.
  clauseReadings(clause, start, add);
  relativeCommas(clause, start, add);
  fronted(clause, start, add);
  for (const join of clause.matchAll(
    /([ \t]+)(dass|das|der|die|ob|wenn|weil|obwohl|sobald|falls|bevor|nachdem|während|damit|wo|was|wann|wie|warum|wohin|aber|sondern|um)(?= )/gu,
  )) {
    const left = clause.slice(0, join.index!);
    const withComma = left.endsWith(",");
    const prefix = withComma ? left.slice(0, -1) : left;
    const word = join[2]!;
    const bodyStart = join.index! + join[0].length + 1;
    const body = clause.slice(bodyStart).split(
      // Two coordinated dass clauses have different final verbs.
      /,| und (?=dass )| (?:aber|sondern|weil|wenn|obwohl|bevor|sobald|nachdem) /u,
      1,
    )[0]!;
    const before = prefix.split(" "),
      after = body.split(" ");
    // The coordinator already joins the parallel clauses, so the
    // second dass has no new comma but can still have a misplaced verb.
    // A second indirect question also shares its governor. Both verbs
    // are sentence-final, and und connects them without a new comma.
    const sharedQuestion =
      word === "ob" &&
      !withComma &&
      /\b(?:weiß|wissen|wusste|wissen möchte|fragte|frage|fragt|erklärte|verstehe|verstand)(?: mir| mich| uns| nicht| noch| genau| bitte){0,3},? (?:ob|wie|wann|wo|warum|wer) [^,;:]{2,100} (?:und|oder)$/u.test(
        prefix,
      );
    const parallel =
      sharedQuestion ||
      (word === "dass" && /\bdass [^,;]+ und$/u.test(prefix) && !withComma);
    if (!body || (noBoundary.test(prefix) && !parallel) || !before.some(finite))
      continue;
    // "auf dass er lebe" means so that he may live. Only a separated prefix
    // ("Pass auf, dass …") ends its clause here, and "Ich warte auf dass"
    // needs darauf instead of a comma.
    if (
      word === "dass" &&
      /(?:^| )auf$/u.test(prefix) &&
      !/(?:^| )(?:achte?|fällt|fiel|hör(?:e|en|t)?|pass(?:e|en|t|te|ten)?)(?: |$)/iu.test(
        prefix,
      )
    )
      continue;
    if (
      word === "dass"
        ? // "trotzdem dass" stands for obwohl in older and spoken German, and
          // "kaum dass" is one conjunction.
          /(?:^| )(?:zwar|nämlich|andererseits|teils|trotzdem|kaum|(?:und|oder|aber|sondern) nicht)$/u.test(
            prefix,
          )
        : /^(?:ob|wenn|weil|obwohl|sobald|falls|bevor|nachdem|während)$/u.test(
            word,
          ) && opensTogether.test(prefix)
    )
      continue;
    const wordAt = start + join.index! + join[1]!.length;
    // A dash, a colon or a bracket already separates the two parts.
    const separated = /[-–—:;(]$/u.test(prefix);
    const comma = (rule: RuleName) => {
      if (withComma || separated) return;
      if (word === "dass") {
        // Coalesce with DE_COMMA_DASS when it also matches.
        const token = before.at(-1)!;
        add(
          start + prefix.length - token.length,
          start + prefix.length,
          token + ",",
          rule,
        );
      } else
        add(start + join.index!, wordAt + word.length, "," + join[0], rule);
    };
    if (word === "aber" || word === "sondern") {
      if (
        // A dash already separates the contrast.
        !/[–—/-]\s*$/u.test(prefix) &&
        before.length >= 3 &&
        ((word === "sondern" &&
          // "Viele Tiere sondern Gerüche ab": here it is the verb absondern.
          !/ (?:ab|aus)$/u.test(body) &&
          /\b(?:nicht|kein(?:e|en|em|er|es)?|nie)\b/u.test(prefix)) ||
          (word === "aber" &&
            // Check both sides before inserting a comma into a learner's words.
            (contrastClause(prefix, body) ||
              // Contrast two completed predicates. An earlier aber in
              // "Das ist aber schön" is an intensifier and has no comma.
              (/\b(?:ist|sind|war|waren) (?:sehr |zu |nicht )?(?:schön|gut|neu|alt|groß|klein|günstig|teuer|praktisch|billig|wichtig|schwierig|einfach|leicht|schwer|kurz|lang|hilfreich|anstrengend|interessant|möglich|sinnvoll|richtig|nützlich)$/u.test(
                prefix,
              ) &&
                /^(?:auch )?(?:nicht |zu |sehr )?[a-zäöüß]+$/u.test(body)))))
      )
        comma("contrastComma");
      continue;
    }
    if (word === "um") {
      if (isPurpose(prefix, body)) comma("purposeComma");
      continue;
    }
    if (/^(?:der|die|das)$/u.test(word) && relativeBoundary(prefix, body)) {
      comma("clauseComma");
      continue;
    }
    if (word === "der" || word === "die") continue;
    if (
      word === "dass" &&
      !withComma &&
      /\b(?:habe|hat|haben|brauche|braucht|brauchen|kaufe|kauft|kaufen|suche|sucht|suchen|nehme|nimmt|nehmen)$/u.test(
        prefix,
      ) &&
      /^(?:Buch|Fahrrad|Auto|Formular|Kind|Ticket|Haus|Zimmer|Problem|Dokument|Paket|Geschenk|Geld|Handy|Brot|Wort)(?: |$)/u.test(
        body,
      )
    ) {
      add(wordAt, wordAt + 4, "das", "articleDas");
      continue;
    }
    if (
      // The corrected pronoun can establish a clause on the same pass.
      !subject.test(
        body.replace(/^Ich /u, "ich ").replace(/^mann /u, "man "),
      ) ||
      !after.slice(1).some(finite)
    )
      continue;
    // Während may be a preposition, and damit can refer to an instrument.
    // A noun phrase followed by an infinitive is not a second clause.
    if ((word === "während" || word === "damit") && !pronoun.test(after[0]!))
      continue;
    // After damit, ihr may be a recipient or a possessive. An infinitive
    // cannot establish a second-person plural subject on its own.
    if (
      word === "damit" &&
      after[0] === "ihr" &&
      !after.some((w) => /t$/u.test(w) && finite(w))
    )
      continue;
    if (
      /^(?:ob|wo|wann|wie|was|warum|wohin)$/u.test(word) &&
      !sharedQuestion &&
      !indirect.test(prefix)
    )
      continue;
    if (word === "das") {
      // A demonstrative can introduce another main clause. Demand a
      // complement-taking predicate and a separate subject after das.
      // Showing a result can introduce the same kind of complement as
      // reporting one. Require a clear predicate before reading das as dass.
      if (
        !reporting.test(prefix) &&
        !/\b(?:zeigt|zeigen|zeigte|zeigten|gezeigt)$/u.test(prefix)
      )
        continue;
      if (relativeDas(prefix, body)) continue;
      // "Er sagt, das alles sind nur Teile": the verb follows das alles at
      // once, so this is a main clause and das is no conjunction.
      if (
        /^(?:alles|beides|andere|hier|da|dort)$/u.test(after[0]!) &&
        after[1] &&
        finite(after[1])
      )
        continue;
      add(
        withComma || separated ? wordAt : start + join.index!,
        wordAt + word.length,
        withComma || separated ? "dass" : ", dass",
        "complementDass",
      );
      // The conjunction supplies a subject slot. The noun capitalization
      // rule can no longer rely on a preceding article at this position.
      if (body.startsWith("mann "))
        add(start + bodyStart, start + bodyStart + 4, "man", "genericSubject");
    } else if (!parallel) comma("clauseComma");
    if (
      /^(?:dass|das|ob|weil|wenn|obwohl|bevor|nachdem|falls|sobald)$/u.test(
        word,
      )
    ) {
      const move = verbFinal(body);
      if (move)
        add(
          start + bodyStart + move.start,
          start + bodyStart + body.length,
          move.replacement,
          "dependentFinite",
        );
    }
  }
}

export function germanClauseReview(
  text: string,
  support: Support,
): WritingIssue[] {
  const issues: WritingIssue[] = [];
  const add: Add = (start, end, replacement, ruleId) => {
    issues.push({
      start,
      end,
      original: text.slice(start, end),
      replacement,
      ruleId,
      message: messages[ruleId][support === "fa" ? 1 : 0],
    });
  };
  for (const m of text.matchAll(/(?:^|[.!?]\s+)([^.!?\n\r]+)/gu)) {
    const raw = m[1]!,
      clause = raw.trim();
    if (clause.length > 400 || !clause || /[:;"„“]/u.test(clause)) continue;
    checkSentence(clause, m.index! + m[0].indexOf(clause), add);
  }
  return issues;
}
