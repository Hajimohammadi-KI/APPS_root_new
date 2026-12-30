import { germanPerson } from "./everyday-nouns";
import { germanVerbForms } from "./german-verb-table";

// The role of a German word in its clause: verb or noun, conjunction or
// preposition, dependent or independent opener. These checks only withhold
// a suggestion. They never accept an answer and never change a text.

const auxiliary =
  /^(?:bin|bist|ist|sind|seid|sei|seien|war(?:st|en|t)?|wär(?:e|en|est|et|st|t)|habe|hast|hat|haben|habt|hatte(?:st|n|t)?|hätte(?:st|n|t)?|werden?|wirst|wird|werdet|wurde(?:st|n|t)?|würde(?:st|n|t)?)$/u;
const modal =
  /^(?:kann(?:st)?|können|könnt|konnte(?:st|n|t)?|könnte(?:st|n|t)?|musst?|müssen|müsst|musste(?:st|n|t)?|müsste(?:st|n|t)?|soll(?:st|en|t)?|sollte(?:st|n|t)?|will(?:st)?|wollen|wollt|wollte(?:st|n|t)?|darf(?:st)?|dürfen|dürft|durfte(?:st|n|t)?|dürfte(?:st|n|t)?|mag(?:st)?|mögen|mögt|mochte(?:st|n|t)?|möchte(?:st|n|t)?|lass|lasse|lässt|lassen|lasst|ließ(?:en|t)?|ließe(?:n|st|t)?)$/u;
const helper = (word: string) => auxiliary.test(word) || modal.test(word);

// Preterite stems. The Konjunktiv II adds an umlaut and -e. The second list
// holds the forms with a vowel of their own (stürbe, gewönne).
const past =
  "aß fraß maß vergaß saß genas las gab sah trat bat lag geschah befahl empfahl stahl barg barst brach erschrak galt half kam nahm sprach stach starb traf verdarb warb warf schalt gewann begann rann gerann sann gesann schwamm spann band drang fand gelang misslang klang rang sang sank schlang schwand schwang sprang stank trank wand wrang zwang bog bot gebot flog floh floss fror gefror genoss goss kroch log roch schob schoss schloss sog soff spross stob trog verdross verlor wog wob zog hob schor schwor focht flocht molk quoll schmolz schwoll erlosch drosch gebar fuhr grub lud schlug schuf trug wuchs wusch blieb lieh mied pries rieb schied schien schrieb schrie schwieg stieg trieb verzieh wies gedieh spie hieb biss blich glich glitt griff kniff litt pfiff riss ritt schliff schlich schmiss schnitt schritt stritt strich wich blies briet fiel gefiel hielt hieß ließ lief riet geriet rief schlief stieß fing ging hing stand gestand tat brachte dachte gedachte brannte kannte nannte rannte sandte wandte wusste";
const subjunctive =
  "stünde gestünde hülfe stürbe verdürbe würbe würfe beföhle empföhle begönne gewönne rönne gerönne schwömme spönne schölte gölte schwüre brennte kennte nennte rennte brächte dächte gedächte wüsste";
type Person = "any" | "du" | "ihr";
const finite = new Map<string, Set<Person>>();
const learn = (form: string, person: Person) =>
  finite.set(form, (finite.get(form) ?? new Set<Person>()).add(person));
for (const stem of past.split(" ")) {
  learn(stem, "any");
  learn(stem + (/e$/u.test(stem) ? "n" : "en"), "any");
  for (const end of ["st", "est"]) learn(stem + end, "du");
  for (const end of ["t", "et"]) learn(stem + end, "ihr");
  // du wiest, du last: the ending merges with the last sound of the stem.
  if (/[sß]$/u.test(stem)) learn(stem + "t", "du");
}
for (const form of [
  ...past
    .split(" ")
    .filter((stem) => !/e$/u.test(stem))
    .map(
      (stem) =>
        stem.replace(
          /[aou](?=[^aou]*$)/u,
          (vowel) => ({ a: "ä", o: "ö", u: "ü" })[vowel] ?? vowel,
        ) + "e",
    ),
  ...subjunctive.split(" "),
]) {
  learn(form, "any");
  learn(form + "n", "any");
  for (const base of [form, form.slice(0, -1)]) {
    learn(base + "st", "du");
    learn(base + "t", "ihr");
  }
}
// Verbs with ge- are listed above: gekam and gelas are learner participles.
const prefix =
  /^(?:da|dar|her|hin|mit|vor|wieder|weiter|zu|zurück|zusammen)?(?:ab|an|auf|aus|bei|durch|ein|entgegen|fehl|fern|fest|fort|frei|gegenüber|heim|her|hin|hinter|hoch|inne|los|mit|nach|nahe|nieder|statt|teil|über|um|unter|voll|vor|voran|voraus|vorbei|weg|weiter|wider|wieder|zu|zurück|zusammen)?(?:be|emp|ent|er|miss|ver|zer)?$/u;

/** Who can be the subject of this strong or mixed past form, if it is one. */
export function pastForm(word: string): ReadonlySet<Person> | undefined {
  for (let i = 0; i <= Math.min(12, word.length - 2); i++) {
    const found = finite.get(word.slice(i));
    if (found && prefix.test(word.slice(0, i))) return found;
  }
  return undefined;
}

const marks = /[,;:.!?()–—]/u;
const joined = /(?:^|\s)(?:und|oder|aber|denn|sondern)\s/u;
/** The words of the current clause on both sides of a position. */
function clause(before: string, after: string) {
  const part = before.split(marks).at(-1)!;
  const own = part.split(joined).at(-1)!;
  return {
    part,
    own,
    coordinated: own !== part,
    rest: after.split(marks)[0]!.split(joined)[0]!,
  };
}
const hypothetical =
  /(?:^|\s)(?:als ob|als wenn|(?:hätte|wäre|würde|könnte|müsste|sollte|dürfte|möchte)(?:n|st|t)?)(?=[\s,.!?]|$)/iu;
const tokens = (text: string) => text.match(/\p{L}[\p{L}-]*/gu) ?? [];
const person = /(?:^|\s)(ich|du|er|sie|es|wir|ihr|man)(?=\s|$)/iu;

/**
 * True for a rare verb form that fits its clause: "den ich überlas",
 * "wenn wir ihn verschöben". A participle position (Er hat mich verlasen),
 * an imperative (Bitte überlas das mir) or the wrong person (Er bewiest)
 * leaves the spelling suggestion in place.
 */
export function rareVerbForm(word: string, before: string, after: string) {
  const persons = pastForm(word);
  if (!persons) return false;
  // schriebe can be a slip for schreibe. Without a hypothetical clause the
  // rules that compare both readings decide.
  if (
    /ie/u.test(word) &&
    persons.has("any") &&
    !hypothetical.test(before + " " + after)
  )
    return false;
  const { part, own, coordinated, rest } = clause(before, after);
  if ((!own.trim() && !coordinated) || /\bbitte\s*$/iu.test(own)) return false;
  // No participle or infinitive has the umlaut of the Konjunktiv II.
  if (
    !/[äöü]/u.test(word) &&
    [...tokens(own), ...tokens(rest)].some((w) => helper(w.toLowerCase()))
  )
    return false;
  if (persons.has("any")) return true;
  const subject = (person.exec(own + " " + rest) ?? person.exec(part))?.[1];
  return !!subject && persons.has(subject.toLowerCase() as Person);
}

// Noun forms that are verb forms as well, grouped by the articles the noun
// allows. "das regeln" and "die besuchen" hold a pronoun and a verb.
const homographs = new Map<string, RegExp>();
const allow = (articles: RegExp, words: string) => {
  for (const word of words.split(" ")) homographs.set(word, articles);
};
allow(
  /^(?:die|der|den|\p{L}+e[rn]?)$/u,
  "annahmen aufgaben ausgaben bahnen folgen fragen regeln rollen schulen sichten sprachen stellen stunden",
);
allow(
  /^(?:den|\p{L}+en)$/u,
  "angeboten anrufen ausweisen belegen berichten berufen besuchen eindrücken erfolgen fächern gebieten gründen kämpfen preisen schränken schritten tagen teilen texten unterschieden wänden werten zimmern",
);
allow(
  /^(?:die|der|\p{L}+er?)$/u,
  "anrufe belege berichte besuche filme folge frage gründe kämpfe miete preise rolle schritte schule stelle stunde tage teile texte unterschiede wand wände werte ziele",
);
allow(/^(?:der|den|dem|\p{L}*(?:ein|er|en|em))$/u, "schritt unterschied");
allow(/^(?!(?:die|der)$)\p{L}+$/u, "treffen");
const preposition =
  /^(?:für|ohne|gegen|durch|um|an|auf|in|über|unter|vor|hinter|neben|zwischen|mit|nach|von|aus|bei|zu|seit|trotz|wegen)$/iu;
const articleLike =
  /^(?:d(?:as|em|en|er|ie|es)|(?:dies|jen|welch|jed|manch)\p{L}+|(?:k?ein|mein|dein|sein|ihr|unser|euer|eur)\p{L}*)$/u;
const participle = /^(?:angeboten|berufen|unterschieden)$/u;
const opener =
  /^\s*(?:(?:nur|erst|auch|selbst) )?(?:dass|ob|weil|wenn|falls|da|damit|obwohl|während|bevor|bis|ehe|als|nachdem|sobald|solange|sooft|seit|seitdem|indem|sodass|wie|was|wer|wen|wem|wo|wohin|woher|wann|warum|wieso|weshalb|womit|wofür|worüber|wodurch|welche[rnms]?|der|die|das|den|dem|denen|dessen|deren)(?=\s)/iu;
// Common words that end like a verb form but are none.
const noVerb =
  /^(?:ich|du|er|sie|es|wir|ihr|man|mich|dich|sich|uns|euch|ihn|ihm|ihnen|die|nie|wie|nicht|selbst|fast|erst|jetzt|dort|oft|sonst|zuletzt|zunächst|gut|laut|bekannt|kalt|alt|satt|leicht|schlecht|echt|recht|weit|breit|tot|rot|spät|insgesamt|bestimmt|meist|längst|heute|gerade|lange|gerne|beide|ohne|gestern|morgen|mitten|hinten|oben|unten|außen|innen|drinnen|draußen|zusammen|allein|klein|fein|rein|schon|von|ein|an|in|hin|dann|wann|denn|wenn|nun|davon|daran|darin|offen|selten|gegen|wegen|neben|zwischen|(?:(?:k?ein|mein|dein|sein|ihr|unser|dies|jen|all|viel|wenig|einig|manch)e[nmrs]?)|den|mit|bis|seit)$/u;
function verbal(word: string | undefined) {
  return (
    !!word &&
    !noVerb.test(word) &&
    (helper(word) ||
      !!pastForm(word) ||
      /^\p{Ll}{2,}(?:t|te|ten|tet|st|e|n)$/u.test(word))
  );
}
// "Alle folgen uns gern", "Die drei sprachen leise": an ending alone makes no
// verb. Only a form that belongs to a known verb counts here.
const adverb =
  /^(?:gern|leise|eben|gleich|schnell|still|weiter|sicher|locker|nahe|sofort|überhaupt|direkt|zuerst|unbedingt|wach|ruhig|alleine)$/u;
const acts = (word: string) =>
  /^\p{Ll}/u.test(word) &&
  !noVerb.test(word) &&
  !adverb.test(word) &&
  (helper(word) || !!pastForm(word) || germanVerbForms(word).length > 0);
/** Another word of the clause is its verb. Adjectives stand before nouns. */
const otherVerb = (words: readonly string[]) =>
  words.some(
    (w, i) =>
      helper(w) ||
      (acts(w) &&
        !/^\p{Lu}/u.test(words[i + 1] ?? "") &&
        // An empty string marks the place of the word in question.
        !(words[i + 1] && /^\p{Lu}/u.test(words[i + 2] ?? ""))),
  );
// Words that can be a whole subject: "Alle beide", "Die anderen", "Drei".
const group =
  /^(?:alle|andere|beiden?|einige|manche|mehrere|meisten|viele|wenige|anderen|übrigen|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)$/u;
// A form that cannot be an infinitive or a participle.
const finiteOnly = (word: string) =>
  verbal(word) && !/n$/u.test(word) && !/^(?:ge|be|er|ver)\p{L}+t$/u.test(word);
const nominative = /^(?:ich|du|er|sie|es|wir|ihr|man|Sie)$/u;

/** True when a lower-case word after an article-like word is the verb. */
export function verbNotNoun(word: string, before: string, after: string) {
  const licensed = homographs.get(word);
  // "… die im Jahr 2019 erfolgen soll": a year counts nothing.
  if (licensed && /n$/u.test(word) && /(?:^|\s)(?:1\d|20)\d\d\s$/u.test(before))
    return true;
  const near = /(?:^|[^\p{L}])(\p{L}+)\s$/u.exec(before)?.[1]?.toLowerCase();
  // "was ihn von den anderen unterschied": the adjective stands for people.
  const article =
    /(?:^|[^\p{L}])([Dd](?:e[mnr]|ie|as)) \p{Ll}+e[mnr]?\s$/u
      .exec(before)?.[1]
      ?.toLowerCase() ?? near;
  if (!licensed || !article) return false;
  const { own, rest } = clause(before, after);
  const left = tokens(own).slice(0, -1);
  const right = tokens(rest);
  // "Alle besuchen mich": alle, viele and beide can be the whole subject. A
  // noun behind them needs another verb in its clause.
  if (group.test(article))
    return (
      /n$/u.test(word) &&
      !preposition.test(left.at(-1) ?? "") &&
      // "Wir wollen alle besuchen": wollen needs an infinitive, and no other
      // word of the clause can be one.
      ((left.some(
        (w) =>
          modal.test(w) ||
          /^(?:geh(?:e|en|st|t)|ging(?:en)?|komm(?:e|en|st|t)|kam(?:en)?|lass(?:e|en|t)|lässt)$/u.test(
            w,
          ),
      ) &&
        !right.some((w) => /^\p{Ll}{2,}(?:en|ern|eln)$/u.test(w))) ||
        !otherVerb([...left, "", ...right]))
    );
  if (!articleLike.test(article)) return false;
  const next = right[0] ?? "";
  const helpers = [...left, ...right].map((w) => w.toLowerCase());
  // frage, stelle, teile go with ich. er unterschiede is a past form.
  const first = /e$/u.test(word) && !pastForm(word);
  if (!licensed.test(article)) {
    // Das frage ich mich, but "Das frage ist schwer" has a noun.
    if (first) return helpers.includes("ich");
    if (modal.test(next)) return /n$/u.test(word);
    if (auxiliary.test(next))
      return participle.test(word) || /^(?:wer|wir|wür)d/u.test(next);
    return !acts(next);
  }
  // Den treffen wir. Die stellen wir vor.
  if (!left.length && nominative.test(next) && first === (next === "ich"))
    return true;
  // "Die anderen folgen uns": without another verb in the clause, this is it.
  // "Die folgen des Unfalls" and "Die neuen regeln für alle" are headings.
  const lead = article === near ? left : left.slice(0, -1);
  if (
    article === "die" &&
    /n$/u.test(word) &&
    next &&
    (!lead.length || opener.test(own)) &&
    (!preposition.test(next) ||
      /^(?:anderen|beiden|ersten|letzten|meisten|übrigen)$/u.test(
        near ?? "",
      )) &&
    !/^(?:und|oder|aber|sowie|der|des|eine[rs]|\p{Ll}+[rs]e[rs])$/u.test(
      next,
    ) &&
    !otherVerb([...left, "", ...right])
  )
    return true;
  // The clause goes on: "die regeln lernen", "die folgen sehen".
  if (right.some((w) => !helper(w))) return false;
  if (/n$/u.test(word) && helpers.some((w) => modal.test(w))) return true;
  if (helpers.some((w) => /^(?:werd|wir(?:st|d)$|würd)/u.test(w)))
    return /n$/u.test(word);
  if (helpers.some((w) => auxiliary.test(w))) return participle.test(word);
  // Every clause needs a verb: "…, dass er das unterschied".
  return (
    opener.test(own) &&
    left.length > 1 &&
    !left
      .slice(1)
      .some((w, i) => verbal(w) && !/^\p{Lu}/u.test(left[i + 2] ?? ""))
  );
}

/**
 * True when seit opens a clause of its own ("Seit das Kind allein
 * einschläft, …") instead of governing the noun after it.
 */
export function seitOpensClause(before: string, group: string) {
  const all = tokens(group.split(marks)[0]!);
  const noun = all.findIndex((w, i) => i > 0 && /^\p{Lu}/u.test(w));
  const words = all.slice(noun < 0 ? 2 : noun + 1);
  // "… steht lässt sich …": the comma between two finite verbs is missing.
  const joint = words.some(
    (w, i) =>
      i < words.length - 2 &&
      verbal(w) &&
      finiteOnly(words[i + 1]!) &&
      !verbal(words[i + 2]),
  );
  const last = words.at(-1);
  if (!last || !(joint || verbal(last))) return false;
  const lead = tokens(
    before
      .replace(/\bseit\s*$/iu, "")
      .split(marks)
      .at(-1)!,
  ).join(" ");
  // "…, weil ich seit einem Jahr hier wohne": the verb belongs to weil. In
  // "Ich bin froh seit das Kind schläft" only the comma is missing.
  if (
    lead &&
    !/^(?:und|oder|aber|denn|sondern|erst|besonders|gerade|vor allem|auch|nur|schon)$/iu.test(
      lead,
    ) &&
    (opener.test(lead + " ") ||
      !lead.includes(" ") ||
      !(helper(last) || pastForm(last) || /[äö]\p{Ll}*t$/u.test(last)))
  )
    return false;
  if (joint) return true;
  // Seit dem Unfall arbeitet er nicht: here the verb comes second.
  return !words.some((w, i) => {
    const next = words[i + 1];
    if (!next || !verbal(w)) return false;
    return (
      nominative.test(next) ||
      (helper(w) &&
        !/^(?:und|oder)$/u.test(next) &&
        !words.slice(i + 1).every((x) => verbal(x)))
    );
  });
}

/**
 * Openers that leave the main clause in its own order. "Hätte ich das
 * gewusst, ich wäre geblieben", "Was auch passiert, ich bleibe" and "Wenn du
 * mich fragst, ich würde gehen" are correct with the subject first.
 */
export function subjectMayStayFirst(opening: string) {
  const s = opening.trim().replace(/,$/u, "");
  const first = (/^\p{L}+/u.exec(s)?.[0] ?? "").toLowerCase();
  return (
    // A condition or concession that starts with its verb
    helper(first) ||
    !!pastForm(first) ||
    /^(?:Was|Wer|Wen|Wem|Wessen|Wo\p{L}*|Wie|Wann|Warum|Welche[rnms]?|So) (?:.* )?(?:auch|immer)(?: |$)/u.test(
      s,
    ) ||
    /^Ob .* oder /u.test(s) ||
    // A comment on what is being said
    /^Wie (?:\p{Ll}+ )*(?:gesagt|erwähnt|besprochen|vereinbart|versprochen|angekündigt|geschrieben|beschrieben|bekannt)$/u.test(
      s,
    ) ||
    /^Wie (?:du|ihr|Sie|wir|ich|man) (?:\p{Ll}+ )*(?:weißt|wisst|wissen|weiß|sagte|sagten|siehst|seht|sehen|sieht|hörst|hören)$/u.test(
      s,
    ) ||
    // "Wie mein Vater immer sagt, es …", "Wie die anderen gesagt haben, es …"
    /^Wie (?:[\p{L}-]+ ){1,6}(?:(?:sag|erzähl|erwähn|bericht|betont|bemerk|erklär)(?:e|en|st|t|et|te|ten|test|ete|eten)|meint(?:e|en)?|schr(?:ieb|eibt)(?:en)?|(?:gesagt|erzählt|erwähnt|berichtet|betont|bemerkt|erklärt|geschrieben|angekündigt|beschrieben|versprochen|vereinbart) (?:habe?|hast|hat|haben|habt|hatte(?:st|n|t)?|wurden?|ist|war))$/u.test(
      s,
    ) ||
    /^Was .+ (?:betrifft|angeht|anbelangt)$/u.test(s) ||
    /^(?:Wenn|Falls|Bevor|Ehe|Damit|Weil|Da) (?:.* )?(?:(?:mich|uns) (?:\p{Ll}+ )?frag(?:st|t|en)|ehrlich (?:bin|sind|sein (?:soll|darf))|mich (?:\p{Ll}+ ){0,2}(?:erinnere|irre|täusche)|(?:dich|Sie|euch|jemanden) (?:\p{Ll}+ )?interessiert|(?:es|das) vergesse|es (?:\p{Ll}+ ){0,2}(?:weißt|wisst|wissen(?: willst| wollen| möchten)?)|gerade (?:fragst|fragen|davon \p{Ll}+)|(?:sagen|fragen|bitten) darf|richtig (?:verstehe|verstanden habe))$/u.test(
      s,
    )
  );
}

/**
 * "Wenn du mich brauchst, ich bin im Büro": the condition explains why the
 * speaker says it. This order is common in speech, so it is not an error.
 */
export function spokenCondition(sentence: string) {
  return /^((?:Wenn|Falls) (?:du|ihr|Sie|jemand) (?:[^,;:]* )?(?:brauch|such|vermiss)(?:st|t|en)|(?:Wenn|Falls) (?:du|ihr|Sie|jemand) (?:[^,;:]* )?(?:Fragen|Hunger|Durst|Lust|Interesse|Hilfe|Probleme|Zweifel|Bedarf) (?:hast|habt|haben|hat)|(?:Wenn|Falls) (?:du|ihr|Sie|jemand) [^,;:]* (?:willst|wollt|wollen|will|wolltest|wolltet|wollten|wollte|möchtest|möchten|möchtet|möchte)), (?:(ich|wir|er|sie) (bin|sind|ist)( (?:im|in|am|an|auf|bei|beim|bis|ab|hier|da|dort|oben|unten|zu Hause|nebenan|draußen|unterwegs|erreichbar|heute|morgen|gleich|immer|den ganzen)(?: [^,;:]{1,80})?)|(ich|wir|es) (habe|haben|gibt)( [^,;:]{2,80}))$/u.exec(
    sentence.replace(
      /, (?:oder|ja|nicht wahr|okay|(?:glaube|denke|hoffe|finde) ich)[.!?]?$/iu,
      "",
    ),
  );
}

const unrealVerb = String.raw`(?:(?:hätt|wär|würd|könnt|müsst|dürft|käm|ging|gäb|wüsst|bräucht|ließ|blieb)(?:en|est|et|e|st|t))`;
/**
 * "Wenn ich du wäre, ich würde gehen": with both clauses hypothetical, German
 * also allows the subject first. The verb first is the neutral order.
 */
const unreal = new RegExp(
  String.raw`^(?:Wenn|Falls) [^,;:]*(?<!\p{L})${unrealVerb}, (?:ich|du|er|sie|es|wir|ihr|man|Sie|(?:d(?:as|er|ie)|\p{Ll}*(?:ein|kein|unser|euer|ihr)e?) (?:\p{Ll}+ )?\p{Lu}\p{L}+) ${unrealVerb}(?!\p{L})`,
  "u",
);
export function hypotheticalOrder(sentence: string) {
  return unreal.test(sentence);
}

/**
 * Mädchen, Häuschen, Märchen: das for one, die for several, one form. Flaschen,
 * Kirchen and Menschen only have the same last letters.
 */
export const smallForm = (noun: string) =>
  !/^(?:Branchen|Dolchen|Elchen|Kelchen|Molchen|Mönchen|Strolchen)$/iu.test(
    noun,
  ) &&
  /(?:[bdfgklmnptzßh]chen|lein)$|(?:Bis|Blä|Dö|Gäs|Glä|Hä|Häu|Hö|Küs|Mäu|Nä|Rö)schen$|(?:Bä|Hä|Mä|Pä|Röh|Tier|Tö|Tü)rchen$|Tierchen$|^(?:Frauchen|Herrchen)$/iu.test(
    noun,
  );
// Nouns with one form for one and for several.
export const sameForm =
  /^(?:Arbeiter|Artikel|Becher|Besucher|Computer|Drachen|Drucker|Enkel|Fahrer|Fehler|Fenster|Fernseher|Gebäude|Kalender|Kapitel|Keller|Kellner|Kissen|Knochen|Koffer|Kuchen|Kugelschreiber|Künstler|Lehrer|Löffel|Maler|Messer|Mitarbeiter|Mittel|Onkel|Ordner|Reifen|Schalter|Schlüssel|Schüler|Semester|Sessel|Spiegel|Spieler|Stiefel|Teller|Titel|Verkäufer|Viertel|Wagen|Zeichen|Zettel|Zimmer)$/u;
/**
 * "Die Computer ist teuer": either the article or the verb is wrong. Only
 * the learner knows whether there is one computer or more.
 */
const openGroup =
  /(?:^|[\s,])(die|diese|meine|deine|seine|ihre|unsere|eure|keine) (\p{Lu}[\p{L}-]+)$/iu;
export function openNumber(beforeVerb: string) {
  const noun = openGroup.exec(beforeVerb.trimEnd())?.[2];
  return !!noun && (sameForm.test(noun) || smallForm(noun));
}
const neuterNoun = (noun: string) =>
  smallForm(noun) ||
  /^(?:Fenster|Gebäude|Kapitel|Kissen|Messer|Mittel|Semester|Viertel|Zeichen|Zimmer)$/u.test(
    noun,
  );
// Hunger, Zeit and Platz without an article: what one has, not who has it.
const bareObject =
  /(?:ung|heit|keit|schaft|tät|ion|mut|weh|schmerzen)$|^(?:Ahnung|Angst|Appetit|Arbeit|Durst|Erfolg|Ferien|Fieber|Freude|Freunde|Geburtstag|Geduld|Geld|Glück|Hilfe|Hunger|Husten|Interesse|Kinder|Kraft|Lust|Mut|Pech|Platz|Probleme|Recht|Ruhe|Schnupfen|Schuld|Sorgen|Spaß|Streit|Stress|Unrecht|Urlaub|Zeit)$/u;
/** Der Fehler ist …, Die Fehler sind …: the learner's sentence both ways. */
export function bothNumbers(text: string, verbAt: number, verb: string) {
  const before = text.slice(0, verbAt),
    after = text.slice(verbAt).trimStart().slice(verb.length);
  const start = /[^.!?]*$/u.exec(before)!.index;
  const clause = before.split(/[,;:.!?]/u).at(-1)!;
  if (!openNumber(clause)) return;
  // "Die Schlüssel hat er": the noun is the object, so its number is free.
  if (
    /^\s+(?:ich|du|er|sie|es|wir|ihr|Sie|man|jemand|niemand|keiner|der|mein|dein|sein|unser)(?![\p{L}])/u.test(
      after,
    )
  )
    return;
  const [group, determiner, noun] = openGroup.exec(clause.trimEnd())!;
  // "eine Firma, die Fahrer hat", "eine Person, die Lehrer ist": die is the
  // firm or the person, and the noun belongs to the predicate.
  if (
    determiner === "die" &&
    /\p{Lu}[\p{L}-]+, die [\p{L}-]+\s*$/u.test(before) &&
    /^\s*(?:[,.;:!?)]|$|und |oder )/u.test(after)
  )
    return;
  // "wo sie ihre Schlüssel hat", "ohne die Lehrer wird": the group is an
  // object there, or it depends on a preposition.
  const ahead = clause.trimEnd().slice(0, -group.length);
  if (
    preposition.test(ahead.trim().split(/\s+/u).at(-1) ?? "") ||
    /(?:^|\s)(?:ich|du|er|sie|es|wir|ihr|man|wer|was|jemand|niemand|jeder|keiner|einer)(?!\p{L})/iu.test(
      ahead,
    ) ||
    // "Wenn Tom die Schlüssel hat", "Weil mein Vater keine Fehler hat"
    /\s\p{Lu}\p{L}+\s*$/u.test(ahead)
  )
    return;
  // "Die Koffer hat meine Schwester gepackt", "Die Teller hatte Tom gespült":
  // a person behind the verb can be its subject. Hunger and Zeit cannot.
  const later = /^[^.!?;:]*/u.exec(after)![0];
  if (/ schuldig(?!\p{L})/u.test(later)) return;
  if (!/^(?:ist|war)$/u.test(verb)) {
    // "Die Koffer hat gestern niemand gesehen", "Die Koffer hat, wie immer,
    // Tom geholt": the subject can come later in the clause.
    if (
      /(?:^|\s)(?:ich|du|er|sie|es|wir|ihr|Sie|man|(?:irgend)?(?:jemand|einer)|niemand|keiner|jeder|mancher|(?:der|dieser|mein|dein|sein|unser|euer|kein|ein) (?:\p{Ll}+er? )?\p{Lu}\p{L}+)(?!\p{L})/u.test(
        later,
      ) ||
      [...later.matchAll(/(\p{Ll}+),? (\p{Lu}\p{L}+)/gu)].some(
        ([, lead, noun]) =>
          !bareObject.test(noun!) &&
          !preposition.test(lead!) &&
          !/(?<!^(?:morg|ob|unt|eb|drauß|heut|gern|gerad|bitt|leid|spät|imm|wied|früh|lieb|selb|bish|vorh|nachh|\p{Ll}*weis))(?:e|em|en|er|es)$|^(?:das|dem|den|des|ein|kein|mein|dein|sein|unser|euer|ihr|zwei|drei|vier|fünf|sechs|acht|zwölf|viel|wenig|mehr)$/u.test(
            lead!,
          ),
      )
    )
      return;
    const [, owner, next] =
      /^\s+((?:die|das|eine?|meine|deine|seine|ihre|unsere|eure) (?:\p{Ll}+e[rs]? )?)?(\p{Lu}\p{L}+)/u.exec(
        after,
      ) ?? [];
    if (
      next &&
      (germanPerson.test(next) ||
        // "Die Koffer hat die Bahn verloren": the second group did it.
        (owner &&
          / \p{Ll}*ge\p{Ll}+(?:t|en)\s*$| (?:be|emp|ent|er|ver|zer)\p{Ll}+(?:t|en)\s*$/u.test(
            later,
          )) ||
        (!owner && !bareObject.test(next)))
    )
      return;
  }
  const lower = determiner!.toLowerCase();
  const article =
    lower === "die"
      ? neuterNoun(noun!)
        ? "das"
        : "der"
      : lower === "diese"
        ? neuterNoun(noun!)
          ? "dieses"
          : "dieser"
        : lower === "eure"
          ? "euer"
          : lower.slice(0, -1);
  const several =
    {
      ist: "sind",
      war: "waren",
      hat: "haben",
      hatte: "hatten",
      wird: "werden",
    }[verb] ??
    germanVerbForms(verb).find(
      ([, form, number]) => form === "present" && number === "one",
    )?.[0];
  if (!several) return;
  const lead = before.slice(start).trimEnd();
  const head = lead.slice(
    0,
    lead.length - determiner!.length - noun!.length - 1,
  );
  const capital = determiner !== lower;
  const rest = /^[^.!?]*[.!?]*/u.exec(after)![0];
  return [
    `${head}${capital ? article[0]!.toUpperCase() + article.slice(1) : article} ${noun} ${verb}${rest}`,
    `${lead} ${several}${rest}`,
  ].map((s) => s.trim());
}

/**
 * "Das Rechnung schreiben ist langweilig": the infinitive is the noun here
 * and takes its object with it. The article belongs to the whole group.
 */
export function infinitiveGroup(
  original: string,
  before: string,
  after: string,
) {
  const predicate =
    /^ (?:ist|war|bleibt|macht|machte|kostet|dauert|fällt|hilft|gehört|nervt|braucht|hört|singt|denkt|trinkt)(?![\p{L}])/u;
  if (/^(?:das|beim|zum|vom)$/iu.test(original)) {
    const rest = /^ \p{Lu}[\p{L}-]+ \p{Ll}+(?:en|ern|eln)(?![\p{L}])/u.exec(
      after,
    );
    return (
      !!rest &&
      !tokens(before).some(
        (w) => !/^mag/u.test(w) && helper(w.toLowerCase()),
      ) &&
      (predicate.test(after.slice(rest[0].length)) ||
        !after.slice(rest[0].length).trim())
    );
  }
  return (
    /(?:en|ern|eln)$/u.test(original) &&
    /(?:^|\s)(?:[Dd]as|[Bb]eim|[Zz]um|[Vv]om) \p{Lu}[\p{L}-]+ $/u.test(
      before,
    ) &&
    predicate.test(after)
  );
}

/**
 * "Sie hat ein Paket gekommen": with an object of its own the participle
 * stands for bekommen, and the auxiliary is right. The words run from the one
 * behind the auxiliary to the participle, in lower case.
 */
export function receives(words: readonly string[]) {
  if (!/^(?:ge|be)?kommen$/u.test(words.at(-1) ?? "")) return false;
  const [before, article, noun] = [words.at(-4), words.at(-3), words.at(-2)];
  return (
    /^(?:das|des|den|ein|einen|eine|kein|keinen|keine|mein|meinen|meine|sein|seinen|seine|ihr|ihren|ihre|viele?|zwei|drei)$/u.test(
      article ?? "",
    ) &&
    /^\p{L}+$/u.test(noun ?? "") &&
    !/^(?:in|an|auf|über|durch|für|ohne|gegen|um|vor|hinter|neben|unter|mit|von|aus|bei|zu|seit|nach)$/u.test(
      before ?? "",
    ) &&
    !(
      /^(?:den|einen|jeden|diesen)$/u.test(article!) &&
      /^(?:tag|abend|morgen|monat|sommer|winter|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)$/u.test(
        noun!,
      )
    )
  );
}

const removing =
  /(?<!\p{L})(?:nimm|nehm|nahm|wirf|werf|warf|leg|bring|brach|räum|schmeiß|schmiss|tu|tat|schick|stell|trag|träg|trug|mach|lass|läss|ließ|gib|geb|gab|iss|ess|aß|trink|trank|steck|pack|jag|hol|zieh|zog|schieb|schob|wisch|kipp|schütt|schneid|schnitt)\p{Ll}*/iu;
/**
 * "Er kennt den weg" means der Weg. In "Wir müssen alle weg", "Es läuft einem
 * weg" and "Wirf den alten weg!" the word belongs to the verb.
 */
export function wegIsNoun(before: string) {
  const words = before.match(/\p{L}+/gu) ?? [];
  const word = words.at(-1)?.toLowerCase() ?? "";
  // "Seid ihr weg?", but "Das ist ihr Weg".
  if (word === "ihr")
    return /^(?:ist|war|wäre|wird|bleibt)$/u.test(words.at(-2) ?? "");
  if (
    /^(?:der|dieser|jeder|jener|welcher|k?ein|mein|dein|sein|unser|euer|am|vom|zum|im|beim)$/u.test(
      word,
    )
  )
    return true;
  if (/em$/u.test(word))
    return /(?:^|\s)(?:auf|in|an|aus|bei|mit|nach|von|vor|zu|über|unter|hinter|neben|seit)\s+(?:\p{L}+\s+)?\p{L}+\s$/iu.test(
      before,
    );
  if (removing.test(before)) return false;
  return (
    /^(?:den|k?einen|(?:mein|dein|sein|ihr|unser|unsr|eur)en|diesen|jeden|jenen|welchen)$/u.test(
      word,
    ) ||
    // "Der kurze weg ist …", but "Ist der alte weg?" asks about something else.
    (words.length === 2 &&
      /^(?:Der|Dieser|Jeder)$/u.test(words[0]!) &&
      /^\p{Ll}{2,}e$/u.test(word)) ||
    // ein langer Weg, einen neuen Weg: an adjective behind its article
    (/^\p{Ll}{2,}e[nr]$/u.test(word) &&
      germanVerbForms(word).length === 0 &&
      /^(?:de[rnm]|k?ein(?:en|em)?|(?:mein|dein|sein|ihr|unser|euer)(?:en|em)?|diese[rnm]|jede[rnm])$/iu.test(
        words.at(-2) ?? "",
      ))
  );
}
