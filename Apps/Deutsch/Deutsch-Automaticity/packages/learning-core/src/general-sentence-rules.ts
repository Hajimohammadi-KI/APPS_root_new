import { intendedParticiple } from "./german-participles";
import type { WritingIssue } from "./writing-rules";

// General rules for ungraded writing. They depend on closed word classes and
// the position in the clause instead of a model sentence, so they carry over
// to new vocabulary. Whenever tense, number, gender or the clause boundary is
// open they stay silent. They never decide a score.
type Support = "en" | "de" | "fa";
type Text3 = readonly [en: string, de: string, fa: string];
const notes = {
  article: [
    "Choose a or an by the first sound of the next word.",
    "Wähle a oder an nach dem ersten Laut des folgenden Wortes.",
    "a یا an را با توجه به نخستین صدای واژهٔ بعد انتخاب کن.",
  ],
  agreement: [
    "Match the verb to the person and number of the subject.",
    "Passe das Verb an Person und Zahl des Subjekts an.",
    "فعل را با شخص و شمار فاعل هماهنگ کن.",
  ],
  base: [
    "Use the base form of the verb after do, a modal verb or to.",
    "Nach do, einem Modalverb oder to steht die Grundform des Verbs.",
    "پس از do، فعل وجهی یا to شکل سادهٔ فعل می‌آید.",
  ],
  participle: [
    "Use the past participle after have, has or had.",
    "Nach have, has oder had steht das Partizip Perfekt.",
    "پس از have، has یا had شکل سوم فعل می‌آید.",
  ],
  preposition: [
    "This adjective or verb takes a fixed preposition.",
    "Dieses Adjektiv oder Verb hat eine feste Präposition.",
    "این صفت یا فعل حرف اضافهٔ ثابتی دارد.",
  ],
  verbFinal: [
    "In this dependent clause the conjugated verb goes to the end.",
    "In diesem Nebensatz steht das konjugierte Verb am Ende.",
    "در این جملهٔ وابسته فعل صرف‌شده در پایان می‌آید.",
  ],
  suffixGender: [
    "Nouns ending in -ung, -heit, -keit, -schaft, -ion or -tät are feminine.",
    "Nomen auf -ung, -heit, -keit, -schaft, -ion oder -tät sind feminin.",
    "اسم‌های مختوم به ‎-ung، ‎-heit، ‎-keit، ‎-schaft، ‎-ion و ‎-tät مؤنث‌اند.",
  ],
} satisfies Record<string, Text3>;
type Add = (
  start: number,
  original: string,
  replacement: string,
  note: keyof typeof notes,
) => void;
const cased = (model: string, word: string) =>
  /^\p{Lu}/u.test(model) ? word[0]!.toUpperCase() + word.slice(1) : word;
const set = (s: string) => new Set(s.split(" "));

// Verbs whose base form differs from their past form ("put", "read" and
// "let" do not) and is unlikely to be read as another word in this slot.
const enBases =
  "go do have want need like love live work play help know think make take get give come see say tell ask buy eat drink sleep speak learn study teach write look feel find leave stay start stop try use watch wait walk talk listen understand remember forget believe hope enjoy prefer travel arrive cook drive bring call pay sell send sing swim run sit stand wear win meet spend agree".split(
    " ",
  );
const third = (v: string) =>
  v === "have"
    ? "has"
    : /(?:o|ch|sh|x|ss)$/u.test(v)
      ? v + "es"
      : /[^aeiou]y$/u.test(v)
        ? v.slice(0, -1) + "ies"
        : v + "s";
const toThird = new Map(enBases.map((v) => [v, third(v)]));
const toBase = new Map(enBases.map((v) => [third(v), v]));
const pastToBase = new Map(
  "went:go came:come took:take got:get gave:give made:make said:say told:tell bought:buy ate:eat drank:drink spoke:speak wrote:write knew:know thought:think brought:bring drove:drive forgot:forget sang:sing swam:swim ran:run wore:wear met:meet sent:send sold:sell taught:teach understood:understand"
    .split(" ")
    .map((p) => p.split(":") as [string, string]),
);
const participles = new Map(
  "went:gone ate:eaten wrote:written took:taken gave:given broke:broken spoke:spoken knew:known began:begun forgot:forgotten chose:chosen drank:drunk swam:swum rode:ridden drove:driven flew:flown grew:grown threw:thrown drew:drawn wore:worn fell:fallen came:come became:become ran:run did:done"
    .split(" ")
    .map((p) => p.split(":") as [string, string]),
);
// Only -ing forms that do not also name an activity after "to".
const ingToBase = new Map(
  "being:be making:make taking:take getting:get seeing:see doing:do going:go helping:help buying:buy speaking:speak leaving:leave staying:stay eating:eat telling:tell giving:give asking:ask finding:find trying:try coming:come having:have saying:say sending:send bringing:bring selling:sell"
    .split(" ")
    .map((p) => p.split(":") as [string, string]),
);
const anyBase = (w: string) => toBase.get(w) ?? pastToBase.get(w);
const singularHead =
  "(?:my|your|his|her|our|their|the) (?:mother|father|brother|sister|friend|wife|husband|son|daughter|boss|teacher|doctor|neighbour|neighbor|colleague|uncle|aunt|cousin|dog|cat|car|house|computer|phone|city|train|bus)";
const enNames =
  "(?:Tom|Mary|John|Anna|Peter|Sara|Sarah|Maria|Ali|David|Emma|Paul|Lisa|Mike|Kate|Lucy|Jack|Susan)";
// "suggest that he go" and "if she were" keep their own verb form.
const mandative =
  /\b(?:suggest|insist|recommend|demand|request|propos|requir|advis|order|ask|urg|important|essential|vital|necessary|crucial|imperative|mandatory|better|lest|whether|make|made|let|help|see|saw|watch|hear|heard)/iu;
// The course cannot tell "She help yesterday" (helped) from "She help" (helps).
const pastTime =
  /\b(?:yesterday|ago|last (?:night|week|weekend|month|year|summer|winter|spring|autumn|fall|time|\p{Lu}\p{Ll}+)|in (?:1[0-9]|20)\d\d)\b/iu;
// The time must belong to this verb, not to another clause of the sentence.
function besidePast(sentence: string, start: number, end: number) {
  const before = sentence.slice(0, start).split(/[,;:]/u).at(-1)!;
  const after = sentence
    .slice(end)
    .split(
      /[,;:]|\b(?:because|although|though|while|when|that|which|who|if|since|but|so|what|how|and)\b/u,
    )[0]!;
  return (
    pastTime.test(after) ||
    /^\s*(?:yesterday|last \p{L}+|(?:\p{L}+ ){1,3}ago|in \d{4}) /iu.test(
      before,
    ) ||
    /^\s*(?:yesterday|last \p{L}+|(?:\p{L}+ ){1,3}ago|in \d{4}), [^,]*$/iu.test(
      sentence.slice(0, start),
    )
  );
}

const soundsLikeConsonant =
  /^(?:uni(?:$|ts?$|ty|cy|cor|di(?:m|r)|f(?:i|o)|la|li|o|q|s(?!s)|v)|unanim|us(?:e|a|b|u)|ut(?:i|e|o)|eu|ew|one(?:$|-|s$|self)|once|ubi|ufo|ur(?:a|e|i|l$|o)|uk)/u;
// "an sms" and "an mp" are read letter by letter, so spelling is no guide.
const readable =
  /^(?:[b-df-hj-np-tv-z]|[bcfgkp][lr]|[dtw][rhw]|[gkw][hn]|[cprs]h|sch|s[cklmnpqtw]|s[cpt]r|spl|shr|qu|squ|thr|chr|phr|ps|wr)[aeiouy]/u;
const initialism =
  /^(?:hiv|led|lan|lcd|mba|fifa|nasa|nato|mit|rom|ram|sat|sim|faq|hr|suv|sos|mot|mep)s?$/u;
const silentH = /^(?:hour|honest|hono|heir|herb|historic|hotel|habitual)/u;
const notAfterA = set(
  "and are all any about after above against again also although always among around into onto once only other our ours out over own under until upon even ever every each either else",
);
// "bread an butter" is a different slip. Require a word that opens a phrase.
const opensPhrase =
  /(?:^|[.!?,;:]\s+|\b(?:is|was|be|been|being|are|were|isn't|wasn't|it's|that's|there's|he's|she's|i'm|you're|have|has|had|having|get|gets|got|need|needs|want|wants|buy|bought|ate|eat|eats|eating|see|saw|make|makes|made|take|takes|took|find|found|give|gave|gives|tell|told|write|wrote|read|use|used|as|in|on|at|for|with|of|to|by|from|about|without|into|like|such|what|quite|rather|many|half|becomes?|became|know|knows|knew|and|or|but|not|me|him|her|them|us|you) )$/iu;

function english(sentence: string, at: number, add: Add, numbered: boolean) {
  for (const m of sentence.matchAll(
    /(?<![\p{L}'’-])(an?) ([a-z]{3,})(?![\p{L}'’-])/dgiu,
  )) {
    const [, article, word] = m as unknown as [string, string, string];
    if (word !== word.toLowerCase()) continue;
    const before = sentence.slice(0, m.index);
    // "block A" is a label and "An" can be a name.
    if (/^A/u.test(article) && before) continue;
    if (/^an$/iu.test(article) && /^one?(?:ce)?$/u.test(word)) continue;
    const vowel = /^[aeiou]/u.test(word)
      ? !soundsLikeConsonant.test(word)
      : silentH.test(word);
    if (article.toLowerCase() === "a") {
      if (
        !vowel ||
        (/^(?:h)/u.test(word) && !/^(?:hour|honest|hono|heir)/u.test(word)) ||
        notAfterA.has(word) ||
        /\b(?:vitamin|hepatitis|group|type|grade|plan|option|letter|class|part|section)s? $/iu.test(
          before,
        )
      )
        continue;
      add(at + m.index!, article, cased(article, "an"), "article");
    } else if (
      !vowel &&
      article !== "AN" &&
      (/^u|^e|^o/u.test(word) ||
        (readable.test(word) && !initialism.test(word))) &&
      !anyBase(word) &&
      opensPhrase.test(before)
    )
      add(at + m.index!, article, cased(article, "a"), "article");
  }
  // Subject and finite verb stand next to each other at the start of a clause.
  const clause =
    "(?:^|(?<=, )|(?<=, (?:and|but|so) )|(?<=\\b(?:and|because|if|when|but|although|while|that|what|where) ))";
  const subjects = (who: string) =>
    new RegExp(
      clause + "(" + who + ") ([a-z]+(?:n['’]t)?)(?![\\p{L}'’-])",
      "dgu",
    );
  const irregular = (singular: boolean, word: string, who: string) =>
    singular
      ? (
          {
            have: "has",
            are: "is",
            "don't": "doesn't",
            "don’t": "doesn’t",
            "haven't": "hasn't",
            "aren't": "isn't",
          } as Record<string, string>
        )[word]
      : (
          {
            has: "have",
            is: who === "I" ? "am" : "are",
            was: who === "I" ? undefined : "were",
            "doesn't": "don't",
            "doesn’t": "don’t",
            "hasn't": "haven't",
          } as Record<string, string | undefined>
        )[word];
  const agree = (who: string, singular: boolean, lexical: boolean) => {
    for (const m of sentence.matchAll(subjects(who))) {
      const word = m[2]!;
      const before = sentence.slice(0, m.index);
      const after = sentence.slice(m.index! + m[0].length);
      if (/\b(?:or|nor|did|do|does) $/iu.test(before)) continue;
      // "Tom and he go" and "I think my wife and he go" share one verb. Only a
      // repeated pronoun opens a clause of its own: She has a car and she ...
      if (
        /\band $/iu.test(before) &&
        !new RegExp("(?:^|, )" + m[1]! + " [a-z'’]+ .*\\band $", "iu").test(
          before,
        )
      )
        continue;
      // "voted that he work" keeps the base form. Accept only plain reports.
      if (
        /\bthat $/iu.test(before) &&
        !/\b(?:know|knows|think|thinks|say|says|said|believe|believes|sure|told|heard|hope|hopes) that $/iu.test(
          before,
        )
      )
        continue;
      // "The teacher pay in London" is a compound noun.
      if (
        / /u.test(m[1]!) &&
        /^(?:pay|work|play|look|call|walk|talk|drink|run|stop|start|visit|study|cook|sleep|need|love|help|use|try|cost|drive|wear|win|feel|find|stand|wait|watch|travel)$/u.test(
          word,
        )
      )
        continue;
      const fixed =
        irregular(singular, word, m[1]!) ??
        (lexical &&
        !(
          singular && besidePast(sentence, m.indices![2]![0], m.indices![2]![1])
        )
          ? (singular ? toThird : toBase).get(word)
          : undefined);
      if (!fixed) continue;
      if (singular && mandative.test(before)) continue;
      // "The city live music scene" and "the computer buy" are noun phrases.
      if (
        / /u.test(m[1]!) &&
        (/^(?:buy|say|think|hope|sing|leave|swim|sell)$/u.test(word) ||
          (word === "live" &&
            !/^(?:[.!?,]|$| (?:in|with|at|near|here|there|alone|on|for|together|and|very|not)\b)/u.test(
              after,
            )))
      )
        continue;
      // "Everybody have fun" is a wish, "Everyone don't panic" an instruction.
      if (
        /^(?:every|some|no)/iu.test(m[1]!) &&
        (/^ (?:fun|an? (?:seat|look|drink|rest|break|nice|good|great|safe|lovely|wonderful))\b/u.test(
          after,
        ) ||
          /^ (?:be|worry|do|go|touch|forget|let|panic|move|look|stop|talk|say)\b/u.test(
            after,
          ))
      )
        continue;
      // "Tom don't be silly" and "Mary have a seat" can address the person.
      if (
        singular &&
        /^[A-Z]/u.test(m[1]!) &&
        !/^(?:He|She|It)$/u.test(m[1]!) &&
        (/^ (?:be|worry|do|go|touch|forget|let)\b/u.test(after) ||
          /^ a (?:seat|look|drink|rest|break|nice|good)\b/u.test(after) ||
          /!\s*$/u.test(sentence))
      )
        continue;
      // The semi-modal need has no -s: She need only ask. He need not come.
      if (
        word === "need" &&
        /^ (?:not|only|never|hardly|scarcely|but|have|be)\b/u.test(after)
      )
        continue;
      // "Vol. I has three chapters" names a part of a book.
      if (m[1] === "I" && !before && numbered) continue;
      // A missing auxiliary ("Where she go?") needs a different repair.
      if (/\?\s*$/u.test(sentence) && !/n['’]t$/u.test(word)) continue;
      const start = m.indices![2]![0];
      add(at + start, word, fixed, "agreement");
    }
  };
  agree("[Hh]e|[Ss]he", true, true);
  agree("[Ii]t", true, false);
  agree(cap(singularHead), true, true);
  agree(
    "[Ee]verybody|[Ee]veryone|[Nn]obody|[Ss]omebody|[Ss]omeone",
    true,
    false,
  );
  agree(enNames, true, false);
  agree("I|[Yy]ou|[Ww]e|[Tt]hey", false, true);

  const replace = (
    pattern: RegExp,
    fix: (word: string, m: RegExpMatchArray) => string | undefined,
    note: keyof typeof notes,
  ) => {
    for (const m of sentence.matchAll(pattern)) {
      const word = m.at(-1)!;
      const fixed = fix(word, m);
      if (fixed && fixed !== word)
        add(at + m.index! + m[0].length - word.length, word, fixed, note);
    }
  };
  replace(
    /\b(?:don['’]t|doesn['’]t|didn['’]t|(?:do|does|did) not|[Dd](?:o|oes|id) (?:I|you|he|she|it|we|they)|(?:can|could|will|would|should|must|might|may)n?['’]t|won['’]t|cannot|(?:I|[Yy]ou|[Hh]e|[Ss]he|[Ii]t|[Ww]e|[Tt]hey) (?:can|could|will|would|should|must|might|may)(?: not)?) ([a-z]+)(?![\p{L}'’-])/gu,
    (word, m) => {
      // "found" and "saw" are also base forms; "had" may start "had gone".
      if (/^(?:used|uses|found|saw)$/u.test(word)) return;
      if (
        /^(?:works|looks|calls|walks|talks|plays|drinks|stops|starts|runs)$/u.test(
          word,
        ) &&
        /^d(?:o|oes|id)\b/iu.test(m[0]) &&
        !/n['’]t|not|(?:he|she|it) /u.test(m[0])
      )
        return;
      // "Away did she went" may stand for "Away she went".
      if (
        /^did /iu.test(m[0]) &&
        /\b(?:away|out|in|up|down|off|over|back|there|here) $/iu.test(
          sentence.slice(0, m.index),
        )
      )
        return;
      // "What I do she needs to know" has no question in it.
      if (
        /^(?:do|does|did) (?:I|you|he|she|it|we|they) /iu.test(m[0]) &&
        !/(?:^|[,;:] |\b(?:what|where|when|why|who|whom|how|which)(?: (?!(?:I|you|he|she|it|we|they) )[a-z]+){0,2} |\b(?:and|but|so|never|nor|only|rarely|seldom) )$/iu.test(
          sentence.slice(0, m.index),
        )
      )
        return;
      // "must forgot" may stand for "must forget" or "must have forgotten".
      if (
        pastToBase.has(word) &&
        /\b(?:must|might|may|could|should|would)(?:n?['’]t)?(?: not)? /u.test(
          m[0],
        )
      )
        return;
      return anyBase(word);
    },
    "base",
  );
  const governs =
    "(?:want|wants|wanted|need|needs|needed|have|has|had|decided|decide|hope|hopes|trying|tried|plan|plans|planned|promised|promise|forgot|able|ready|going|(?:would|I['’]d|you['’]d|he['’]d|she['’]d|we['’]d|they['’]d) like)";
  replace(
    new RegExp("\\b" + governs + " to ([a-z]+)(?![\\p{L}'’-])", "gu"),
    (word, m) =>
      // "I am going to work" and "going to getting" are different frames.
      /^going/u.test(m[0]) && /s$/u.test(word)
        ? undefined
        : /^(?:works|calls|walks|talks|plays|drinks|runs|looks)$/u.test(word)
          ? undefined
          : (ingToBase.get(word) ?? anyBase(word)),
    "base",
  );
  replace(
    /(?:^|(?<=[,;] )|(?<=\b(?:because|and|but|if|when|so) ))(?:(?:I|[Yy]ou|[Hh]e|[Ss]he|[Ii]t|[Ww]e|[Tt]hey) (?:have|has|had|haven['’]t|hasn['’]t|hadn['’]t)|I['’]ve|[Yy]ou['’]ve|[Ww]e['’]ve|[Tt]hey['’]ve|[Hh]ave (?:you|they|we)|[Hh]as (?:he|she|it)) (?:(?:not|never|already|just|ever|always) )?([a-z]+)(?![\p{L}'’-])/gu,
    (word, m) =>
      // "They have spoke covers" and "She has broke friends" name a thing.
      /^(?:spoke|fell|broke|ran|did)$/u.test(word) &&
      !/^(?:[.!?,]|$| (?:to|with|about|in|on|at|from|down|off|into|it|him|her|them|the|my|his|their|our|your|a|an|and|but)\b)/u.test(
        sentence.slice(m.index! + m[0].length),
      )
        ? undefined
        : participles.get(word),
    "participle",
  );
  for (const [pattern, word] of [
    [
      /\bmarried (with)(?= (?:him|her|me|you|a (?:doctor|teacher|German|lawyer|nurse|man|woman)|[A-Z][a-z]+)(?:[.!?,]|$))/dgu,
      "to",
    ],
    [
      /(?<!\b(?:believe|believes|believed|interested|trust|confident|faith|interest) )\b(in)(?= (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)(?: (?:morning|afternoon|evening))?(?:[.!?,]|$| (?:we|I|he|she|they|because|but)\b))/dgu,
      "on",
    ],
  ] as const)
    for (const m of sentence.matchAll(pattern))
      add(at + m.indices![1]![0], m[1]!, word, "preposition");
}
function cap(source: string) {
  return source.replace(
    "(?:my|your|his|her|our|their|the)",
    "(?:[Mm]y|[Yy]our|[Hh]is|[Hh]er|[Oo]ur|[Tt]heir|[Tt]he)",
  );
}

const deNames =
  "(?:Tom|Maria|Anna|Peter|Paul|Lisa|Max|Sara|Sarah|Ali|David|Emma|Johannes|Thomas|Julia|Lukas|Laura|Jan|Lena)";
const plural3 = new Map(
  "haben:hat sind:ist waren:war können:kann müssen:muss wollen:will sollen:soll dürfen:darf werden:wird hatten:hatte wurden:wurde konnten:konnte mussten:musste wollten:wollte sollten:sollte möchten:möchte mögen:mag wissen:weiß"
    .split(" ")
    .map((p) => p.split(":") as [string, string]),
);
const plural1 = new Map([
  ...plural3,
  ["haben", "habe"],
  ["sind", "bin"],
  ["werden", "werde"],
]);
// After ich the regular present ends in -e. Strong preterites (gingen) and
// words that are no verbs would lead to a wrong form, so they stay as written.
const notRegular =
  /^(?:gingen|kamen|sahen|fuhren|nahmen|gaben|fanden|liefen|schrieben|sprachen|blieben|standen|saßen|lagen|aßen|tranken|halfen|trafen|hielten|ließen|riefen|trugen|zogen|flogen|verloren|begannen|schliefen|sangen|schwammen|fielen|hießen|luden|wuchsen|schlugen|warfen|starben|gewannen|vergaßen|lasen|traten|baten|boten|litten|stiegen|schwiegen|schnitten|griffen|gefielen|bekamen|\p{L}+(?:gingen|kamen|nahmen|gaben|fanden|standen|hielten|ließen|sprachen|zogen|schrieben)|eben|gegen|neben|wegen|oben|unten|hinten|innen|außen|draußen|drinnen|zusammen|gestern|sondern|morgen|einen|keinen|meinen|deinen|seinen|ihren|unseren|euren|allen|beiden|vielen|denen|diesen|jenen|trotzdem|inzwischen|wissen|sein)$/u;
const notFeminine =
  /^(?:Sprung|Schwung|Dung|Ur?sprung|Vorsprung|Absprung|Aufschwung|Umschwung|Schaft|Spion|Skorpion|Champion|Stadion|Ion|\p{L}+(?:sprung|schwung|spion|stadion))$/u;
const needsArticle =
  /^(?:\p{Lu}\p{Ll}*)?(?:[Ww]ohnung|[Zz]eitung|[Rr]echnung|[Pp]rüfung|[Ee]inladung|[Vv]orlesung|[Uu]niversität|[Ss]tation|[Bb]estellung|[Bb]uchung|[Aa]bteilung|[Ss]itzung|[Vv]eranstaltung|[Aa]usstellung|[Aa]nmeldung|[Bb]ewerbung|[Hh]eizung|[Kk]reuzung|[Ss]iedlung|[Vv]erpackung)$/u;
// "Anna haben wir getroffen": the name is the object, a plural noun or pronoun
// later in the clause may be the subject. Leave such a sentence alone.
const frontedObject = (rest: string) =>
  /^[^,.!?]*? (?:wir|sie|Sie|die|meine|deine|seine|ihre|Ihre|unsere|eure|viele|alle|beide|einige|manche|mehrere|andere|diese|zwei|drei|vier|und)(?= |[.,!?]|$)/u.test(
    rest,
  ) || /^ \p{Lu}\p{Ll}+(?:e|en|er|n|s) \p{Ll}/u.test(rest);
const finite =
  "(?:bin|bist|ist|sind|seid|war|waren|habe|hast|hat|haben|habt|hatte|hatten|kann|kannst|können|konnte|konnten|muss|musst|müssen|musste|mussten|will|willst|wollen|wollte|wollten|soll|sollst|sollen|sollte|darf|dürfen|werde|wirst|wird|werden|möchte|möchten)";
const auxiliary = new RegExp("^" + finite + "$", "u");

function german(
  sentence: string,
  at: number,
  add: Add,
  regular: (verb: string) => boolean,
) {
  const start = "(?:^|(?<=, )|(?<=, (?:und|aber|denn) ))";
  for (const m of sentence.matchAll(
    new RegExp(
      start +
        "([Ii]ch|[Mm]an|[Jj]emand|[Nn]iemand|" +
        deNames +
        ") (\\p{Ll}+)(?!\\p{L})",
      "dgu",
    ),
  )) {
    const word = m[2]!;
    const ich = /^ich$/iu.test(m[1]!);
    const known = (ich ? plural1 : plural3).get(word);
    const next =
      known ??
      (ich &&
      /[^e]en$/u.test(word) &&
      word.length > 4 &&
      !notRegular.test(word) &&
      regular(word.slice(0, -1))
        ? word.slice(0, -1)
        : // ich zweifle, ich ändere
          ich && /\p{L}{3}(?:eln|ern)$/u.test(word) && regular(word)
          ? /eln$/u.test(word)
            ? word.slice(0, -3) + "le"
            : word.slice(0, -1).replace(/r$/u, "re")
          : undefined);
    if (!next) continue;
    const rest = sentence.slice(m.index! + m[0].length);
    // "Ich tanzen? Niemals!" repeats an idea in surprise.
    if (!ich ? frontedObject(rest) : /^\s*\?/u.test(rest)) continue;
    add(at + m.indices![2]![0], word, next, "agreement");
  }
  // Only an article directly before the noun; the suffix decides the gender.
  // The case must be certain as well. A two-way preposition, a noun before a
  // possible genitive and a bare dem or einem leave more than one reading.
  for (const m of sentence.matchAll(
    /(?<![\p{L}-])([Dd]as|[Dd]em|[Ee]inen|[Ee]inem) (\p{Lu}\p{Ll}*(?:ung|heit|keit|schaft|tion|sion|tät))(?![\p{L}-])/dgu,
  )) {
    const article = m[1]!;
    const before = sentence.slice(0, m.index);
    const after = sentence.slice(m.index! + m[0].length);
    const word = /(?:^|[\s,])([\p{L}]+) $/u.exec(before)?.[1] ?? "";
    // "Wir nennen das Freiheit" and "Das kostet einen Überwindung" contain a
    // pronoun. After a verb das is an article only before a noun that cannot
    // stand alone, and never beside a verb that gives something a name.
    const bare = new RegExp("^ (?:für|um|an|nach) " + m[2]! + "\\b", "u");
    if (
      bare.test(after) ||
      (/^einen$/iu.test(article) &&
        /\b(?:kost|lehr|nenn|schimpf)\p{Ll}*\b|gekostet/u.test(sentence)) ||
      (/^das$/iu.test(article) &&
        !/^(?:mit|von|bei|nach|aus|seit|zu|für|durch|gegen|ohne|um)$/iu.test(
          word,
        ) &&
        (before
          ? !needsArticle.test(m[2]!) ||
            /(?:nenn|nann|heiß|hieß|schimpf|bedeut|find|fand|ist|war|sind|waren|wird|wurde|sei|wäre|bleib|blieb|werden|sein)\p{Ll}*(?:$| )/u.test(
              before + " " + after,
            )
          : !/^ \p{Ll}/u.test(after)))
    )
      continue;
    // After a comma dem and das usually open a relative clause.
    if (
      notFeminine.test(m[2]!) ||
      /(?:, |, \p{L}+ )$/u.test(before) ||
      (before && !word)
    )
      continue;
    const dative = /^(?:mit|von|bei|nach|aus|seit|zu)$/iu.test(word);
    const accusative = /^(?:für|durch|gegen|ohne|um)$/iu.test(word);
    if (!dative && !accusative) {
      if (
        /m$/u.test(article) ||
        (before &&
          /^\p{Lu}/u.test(word) &&
          !/^(?:Sie|Ich|Er|Wir)$/u.test(word)) ||
        /^(?:in|an|auf|vor|über|unter|hinter|neben|zwischen|wegen|trotz|während|statt|dass|ob|weil|wenn|als|wie|und|oder)$/iu.test(
          word,
        ) ||
        /^ (?:hat|haben|hatte|zeigt|zeigte|braucht|verdient|findet|erfordert|schafft|bringt)\b/u.test(
          after,
        )
      )
        continue;
    }
    const next = /^e/iu.test(article)
      ? dative
        ? "einer"
        : "eine"
      : dative
        ? "der"
        : "die";
    add(at + m.index!, article, cased(article, next), "suffixGender");
  }
  // Conjunction, pronoun, finite auxiliary, then up to six words to the end of
  // the clause. Any second finite verb or an infinitive pair leaves it alone.
  for (const m of sentence.matchAll(
    new RegExp(
      "(?:^|(?<=, ))(?:[Ww]eil|[Dd]ass|[Ww]enn|[Oo]b|[Oo]bwohl|[Dd]amit|[Ff]alls) (ich|du|er|sie|es|wir|ihr|man|Sie|" +
        deNames +
        ") (" +
        finite +
        ") ([^,.!?;:]+)(?=[,.!?]|$)",
      "dgu",
    ),
  )) {
    const rest = m[3]!.trimEnd();
    const words = rest.split(" ");
    // "Wenn du willst ruf mich an." lacks a comma after the first verb.
    if (
      !m.index &&
      !/^[Ww]eil/u.test(m[0]) &&
      sentence[m.index + m[0].length] !== ","
    )
      continue;
    if (
      words.length > 6 ||
      m[3] !== rest ||
      words.some((w) => auxiliary.test(w)) ||
      /(?:^| )(?:und|oder|aber|als|wie|dann|so|sondern)(?: |$)/u.test(rest) ||
      /(?:en|ern|eln) (?:müssen|können|wollen|dürfen|sollen|lassen|sehen|hören)$/u.test(
        rest,
      ) ||
      /(?:^| )\p{Ll}+(?:e|st|t|en) (?:ich|du|er|wir|ihr|man)(?: |$)/u.test(rest)
    )
      continue;
    // The moved verb may also have the wrong number: dass Tom waren müde.
    const agreed =
      (m[1] === "ich"
        ? plural1
        : /^(?:du|sie|es|wir|ihr|Sie)$/u.test(m[1]!)
          ? undefined
          : plural3
      )?.get(m[2]!) ?? m[2]!;
    const [from, to] = [m.indices![2]![0], m.indices![3]![0] + rest.length];
    add(at + from, sentence.slice(from, to), rest + " " + agreed, "verbFinal");
  }
}

const vehicle = /^(?:bus|tram|train|line|route|flight|metro|model)$/u;
function misreadsEnglish(
  text: string,
  before: string,
  after: string,
  { original, replacement, start }: WritingIssue,
) {
  const upTo = text.slice(0, start);
  // "I was tired... but I kept walking" goes on after the dots, and so does
  // How could he say No! when she asked?
  if (
    original !== "i" &&
    !/^i['’]/u.test(original) &&
    original.toLowerCase() === replacement.toLowerCase() &&
    (/(?:\.{2,}|…)\s*$/u.test(upTo) ||
      /\b(?:say|says|said|shout|shouts|shouted|cry|cried)\s+[“"']?\p{L}+![”"']?\s*$/u.test(
        upTo,
      ))
  )
    return true;
  // "the bus we waited for for an hour", "the person you look for for this job"
  if (
    original === "for for" &&
    (/\b(?:that|which|who|whom|what)\b/iu.test(before) ||
      /\b(?:the|a|an|this) (?:\p{L}+ ){1,3}(?:I|you|we|they|he|she) /iu.test(
        before,
      ) ||
      /^ (?:(?:an?|many|several|over|almost|about|ages|years|months|weeks|days|hours|so|too|\d+|two|three|four|five|ten) ?)/iu.test(
        after,
      ))
  )
    return true;
  // "an homework" needs some, "an moon" needs the. A alone stays wrong.
  if (
    /^an$/iu.test(original) &&
    /^a$/iu.test(replacement) &&
    /^ (?:(?:\p{Ll}+ )?(?:bread|rice|milk|butter|sugar|salt|flour|water|money|cheese|meat|music|traffic|homework|advice|information|furniture|equipment|luggage)(?=$|[,;:]| (?:for|about|on|from|to|with|is|was|in|at|today|now|here|there|yesterday|tomorrow|tonight|again|too|left|and|or|but)\b)|(?:sun|moon|sky|world|universe|earth)\b)/u.test(
      after,
    )
  )
    return true;
  // what Tom and I were supposed to do
  if (
    original === "were" &&
    replacement === "was" &&
    /\band (?:I|he|she|it) $/iu.test(before)
  )
    return true;
  // both day and night: "both" joins two nouns and counts nothing.
  if (/\bboth $/iu.test(before) && /^ and\b/u.test(after)) return true;
  // the 45 bus: a number can be a name.
  if (/\bthe \d+ $/iu.test(before) && vehicle.test(original)) return true;
  // "When you were a child, did you …?" opens with a clause, not a question.
  if (
    /^(?:I|you|he|she|it|we|they) /iu.test(original) &&
    /^(?:am|is|are|was|were|do|does|did|have|has|had|can|could|will|would|shall|should|may|might|must) /iu.test(
      replacement,
    ) &&
    /^\s*(?:When|Where|While|What|How|Why|Who|Whom|Which|Whenever)\b[^,]* $/u.test(
      before + " ",
    ) &&
    (/,/u.test(after) ||
      /\b(?:am|is|are|was|were|do|does|did|have|has|had|can|could|will|would|should) (?:I|you|he|she|it|we|they)\b/iu.test(
        after,
      ))
  )
    return true;
  // "an from aesthetic point of view": the noun is missing, not the sound.
  if (
    /^an?$/iu.test(original) &&
    /^an?$/iu.test(replacement) &&
    /^ (?:from|of|in|on|at|for|with|to|by)\b/u.test(after)
  )
    return true;
  // "What I can say is …" and "What can I say is …" are statements.
  if (
    /\.$/u.test(original) &&
    /\?$/u.test(replacement) &&
    /^\s*What (?:(?:can|could|will|would) )?(?:I|you|we|they|he|she)(?: \p{L}+){1,3} is\b/iu.test(
      before,
    )
  )
    return true;
  // something close to a cry: an adjective after the pronoun.
  if (
    original === "close" &&
    /\b(?:some|any|every|no)(?:thing|where|one|body) $/iu.test(before) &&
    /^ to\b/u.test(after)
  )
    return true;
  // "Some of my experiences as a teacher have …"
  if (
    original === "have" &&
    replacement === "has" &&
    /(?:^|[,;] )\s*(?:(?:and|but) )?(?:some|many|most|all|both|few|several|two|three) of (?:the|my|your|his|her|our|their|these|those)\b[^,;]* $/iu.test(
      before,
    )
  )
    return true;
  // "Looking after children is …", "One of the reasons people move is …"
  return (
    /^(?:is|was|has)$/u.test(original) &&
    /^(?:are|were|have)$/u.test(replacement) &&
    /(?:^|, )\s*(?:(?:and|but) )?(?:\p{L}+ing\b(?! \p{L}+s are)|one of\b|each of\b|neither of\b)[^,;]* $/iu.test(
      before,
    ) &&
    !/^\s*(?:During|According|Concerning|Regarding|Following|Something|Nothing|Anything|Everything|Evening|Morning|King|Sibling|Building|Painting|Wedding|Meeting)/iu.test(
      before,
    )
  );
}

const modalAfter =
  "(?:kann|kannst|können|könnt|konnte|konnten|könnte|könnten|muss|musst|müssen|musste|mussten|müsste|müssten|soll|sollst|sollen|sollte|sollten|will|willst|wollen|wollte|wollten|darf|darfst|dürfen|durfte|durften|dürfte|möchte|möchtest|möchten|wird|werden|würde|würden|lassen|lässt|zu lassen)";
// "Wir nehmen für einem Kurs teil" needs an, not another case after für.
export function wrongPreposition(before: string, after: string) {
  if (/\sfür $/u.test(before))
    return (
      (/\bn(?:ehm|imm|ahm)\p{L}* /u.test(before) &&
        /\bteil\s*(?:$|[,;])/u.test(after)) ||
      /\bteil(?:nehmen|genommen|zunehmen)\b/u.test(after) ||
      /(?:^|\s)träum\p{L}* (?:\p{Ll}+ ){0,3}für $/iu.test(before) ||
      /(?:^|\s)(?:beginn|begann|begonn)\p{L}* für $/iu.test(before) ||
      /(?:^|\s)(?:helf|hilf|half)\p{L}* (?:\p{Ll}+ ){1,3}für $/iu.test(
        before,
      ) ||
      (/(?:^|\s)frag\p{L}* für $/iu.test(before) &&
        /^ (?:Preis|Weg|Namen?|Uhrzeit|Adresse|Nummer|Grund)\b/u.test(after))
    );
  if (/\smit $/u.test(before))
    return /(?:^|\s)(?:freu|denk|dacht)\p{L}* (?:\p{Ll}+ ){0,3}mit $/iu.test(
      before,
    );
  return false;
}
function misreadsGerman(
  text: string,
  before: string,
  after: string,
  { original, replacement, start }: WritingIssue,
) {
  const added = /^,? ?/u.test(replacement) && replacement.includes(",");
  if (wrongPreposition(before, after)) return true;
  // "Die Kind spielen", "meine beiden Freund kommen": the noun is wrong.
  if (
    /n$/u.test(original) &&
    /t$/u.test(replacement) &&
    !intendedParticiple(original) &&
    (!replacement.startsWith("ge") || original.startsWith("ge")) &&
    /(?:^|[,;] |\b(?:und|aber|dass|weil|wenn) )\s*(?:(?:[Dd]ie|[Mm]eine|[Dd]eine|[Ss]eine|[Ii]hre|[Uu]nsere) (?:Kind|Mann|Freund|Bruder|Sohn|Haus|Buch|Auto|Vater|Hund|Tisch|Stuhl|Baum|Ball|Zug|Bild|Glas|Fahrrad|Bus|Laden|Garten|Gast|Nachbar|Student|Mensch|Junge|Kollege|Tag)|(?:(?:[Dd]ie|[Mm]eine|[Dd]eine|[Ss]eine|[Ii]hre|[Uu]nsere) )?(?:beiden?|zwei|drei|vier|fünf|sechs|viele|alle|mehrere|einige) \p{Lu}\p{L}+) $/iu.test(
      before,
    )
  )
    return true;
  const word = original.trim();
  // was man lernen muss, eine Antwort geben können: an infinitive.
  if (
    /^(?!werden|haben|worden)\p{Ll}+n$/u.test(original) &&
    /(?:t|st|e)$/u.test(replacement) &&
    !replacement.startsWith("ge" + original.slice(0, 2)) &&
    new RegExp("^ " + modalAfter + "(?![\\p{L}])", "u").test(after)
  )
    return true;
  // ich und meine Schwester haben, Wie du weißt, ich bin
  if (
    /^ (?:ich|du|er|sie|es|wir|ihr) und\b/u.test(after) &&
    /n$|^sind$/u.test(original) &&
    !/n$/u.test(replacement)
  )
    return true;
  if (
    /^(?:bin|habe)$/u.test(original) &&
    /^(?:bist|ist|sind|hast|hat|haben)$/u.test(replacement) &&
    /\bich $/iu.test(before)
  )
    return true;
  // "Wir geht´s dir?" means wie.
  if (original === "geht" && /^ ?[´\x60'’]?s\b/u.test(after)) return true;
  // A lower-case verb left behind before a new capitalised sentence.
  if (
    /[.!?]\s+$/u.test(text.slice(0, start)) &&
    /^\p{Ll}/u.test(original) &&
    /^\p{Ll}/u.test(replacement) &&
    /^ (?:Ich|Du|Er|Wir|Es)\b/u.test(after)
  )
    return true;
  // "Aber Sie hat …" may be she or formal you.
  if (
    /^(?:hat|ist|war|wird|kann|muss|will|soll)$/u.test(original) &&
    /(?:^|, )\s*(?:Aber|Und|Denn|Doch|aber|und|denn|doch) Sie $/u.test(before)
  )
    return true;
  // der Schmerz, der Sie müde macht: Sie may be the object of the clause.
  if (
    /t$/u.test(original) &&
    /n$/u.test(replacement) &&
    /, (?:der|die|das|was|wer|welche[rs]?) Sie\b[^,]*$/u.test(before)
  )
    return true;
  // "Wir wäre es mit einer Pause?" means wie.
  if (/^ es\b/u.test(after) && /^\s*Wir $/u.test(before)) return true;
  // Warum hat Sie das gestört? Wer hat Sie angerufen? Sie is the object.
  if (
    /^(?:hat|ist|war|wird|kann|muss|will|soll|hatte)$/u.test(original) &&
    /^ Sie\b/u.test(after) &&
    (/(?:^|, )\s*(?:Wer|Was|wer|was) $/u.test(before) ||
      /^ Sie (?:das|dies|es|jemand|niemand|etwas|er|sie|heute|gestern|so)(?! \p{Lu})/u.test(
        after,
      ))
  )
    return true;
  // Leg das weg! Here weg is the separated part of weglegen.
  if (
    original === "weg" &&
    /^\s*(?:$|[,;])/u.test(after) &&
    /^\s*(?!Das\b|Dies\b)\p{Lu}\p{Ll}+ /u.test(before)
  )
    return true;
  // Würdest du mich um drei anrufen? A verb at the end after a modal.
  if (
    /^\p{Ll}+n$/u.test(original) &&
    replacement === original[0]!.toUpperCase() + original.slice(1) &&
    !/\b(?:das|dem|des|beim|zum|vom|am|im|ans|fürs|ins|kein|keine|viel|mehr|zwei|mit|ohne|für|und|oder|die|der|den|eine|einen|meine|deine|seine|unsere|diese|alle|viele)\s$/iu.test(
      before,
    ) &&
    new RegExp(
      "(?:^|\\s)(?:" +
        modalAfter +
        "|würdest|würdet|wirst|solltest|könntest|dürftest)(?![\\p{L}])",
      "iu",
    ).test(before) &&
    /^\s*(?:$|,)/u.test(after)
  )
    return true;
  if (
    original === "bedanke" ||
    /\bbedank\p{Ll}* (?:\p{Ll}+ )?bei $/iu.test(before)
  )
    return true;
  // Commas that would split a particle from its conjunction.
  if (
    added &&
    /^(?:weil|wenn|da|dass|ob|obwohl|als|bevor|nachdem)$/u.test(word)
  ) {
    if (
      /(?:^|[\s(])(?:entweder|vielleicht|angeblich|ebenfalls|teils|teilweise|wohl|allem|außer|ausser|und|oder|denn|dass|da|also|weil|nur|auch|selbst|sogar|besonders|insbesondere|gerade|eben|nämlich|zumindest|wahrscheinlich|vermutlich|hauptsächlich)$/iu.test(
        before,
      ) ||
      // lange bevor, kurz nachdem
      (/^(?:bevor|nachdem|als)$/u.test(word) &&
        /\b(?:lange|kurz|noch|unmittelbar|schon|bereits|erst|gleich|direkt|Tage?|Wochen?|Monate?|Jahre?|Stunden?|Minuten?|Sekunden?)$/u.test(
          before,
        )) ||
      // ", nicht weil er muss, sondern …"
      /[,;(]\s*\p{Ll}+$/u.test(before)
    )
      return true;
  }
  if (added && word === "um") {
    // denn um das zu tun, braucht man …: the group belongs to the clause.
    if (
      /(?:^|[,\s])(?:denn|dass|weil|aber|doch|und|oder|sondern|da|der|die|das)$/iu.test(
        before,
      )
    )
      return true;
    // ihn um Rat zu fragen: um belongs to the verb, not to the zu group.
    if (
      /,\s*(?:sich|ihn|sie|es|ihm|ihr|uns|mich|dich|euch|ihnen|Ihnen|Sie|jemanden)(?: \p{Ll}+){0,2}$/u.test(
        before,
      ) ||
      /^ (?:Rat|Hilfe|Erlaubnis|Verzeihung|Entschuldigung|Auskunft|Geduld|Unterstützung|Geld|Vergebung|Aufschub) zu (?:fragen|bitten|betteln|ersuchen)/u.test(
        after,
      )
    )
      return true;
    // um ein Jahr verlängern, sich um seine Karriere bemühen
    if (
      /^ (?:(?:mindestens|etwa|rund|fast|knapp|über|circa|höchstens) )?(?:ein(?:e[nrms]?)?|zwei|drei|vier|fünf|sechs|zehn|\d+)(?: \p{Ll}+)? (?:Jahre?|Monate?|Wochen?|Tage?|Stunden?|Minuten?|Prozent|Euro|Meter|Grad|Kilo)\b/u.test(
        after,
      ) ||
      (/\bsich\b[^,]*$/u.test(before) &&
        /^ [^,]+ zu (?:bemühen|kümmern|bewerben|sorgen|handeln|drehen|streiten|scheren|reißen)\b/u.test(
          after,
        ))
    )
      return true;
  }
  // nicht wie eine Fremde fühlen
  if (
    added &&
    word === "wie" &&
    /^ (?:ein|eine|einen|einem|einer) \p{Lu}\p{L}+ (?:fühl|benehm|benimm|verhalt|verhält|behandel|aussieh|ausseh|leb|wirk|sprech|sprich|sing|arbeit)/u.test(
      after,
    )
  )
    return true;
  // Besonders gut ist der Turm bei Nacht zu sehen.
  if (
    added &&
    /^(?:ist|sind|war|waren|bleibt|bleiben)$/u.test(word) &&
    /^ (?!es\b)[^,]+ zu (?:sehen|hören|finden|spüren|merken|erkennen|verstehen|erreichen|lesen|sprechen|bemerken|beobachten|erklären)$/u.test(
      after.trimEnd(),
    )
  )
    return true;
  // Also ich habe …, Auch wenn es regnet, ich gehe raus: spoken but standard
  // openers that do not take the first position.
  if (
    /^(?:ich|du|er|sie|es|wir|ihr|Sie|man) \p{L}+$/u.test(original) &&
    original.split(" ").reverse().join(" ") === replacement &&
    (/^\s*Also,? $/u.test(before) ||
      /^\s*(?:Auch|Selbst|Sogar) wenn\b[^,]*, $/u.test(before) ||
      /^\s*(?:Egal|Gleich|Ganz gleich),? /u.test(before) ||
      // Wenn du denkst, es ist zu schwer: the object of denken.
      /(?:^|\s)(?:sag|denk|dacht|glaub|mein|find|behaupt|hoff|fürcht|fühl|schreib|erzähl|erklär|antwort|versprech|versprich|spür|weiß|wiss|merk)\p{Ll}*, $/u.test(
        before,
      ) ||
      // … haben viel gespielt, sie haben viel gelernt.
      (/, $/u.test(before) &&
        /(?:ge\p{Ll}+(?:t|en)|\p{Ll}+iert), $/u.test(before) &&
        !/^\s*(?:Wär\p{Ll}*|Hätt\p{Ll}*|Könnt\p{Ll}*|Würd\p{Ll}*|Sollt\p{Ll}*|Hab\p{Ll}*|Hat|Hast|Ist|Bist|Wenn|Weil|Als|Da|Obwohl|Nachdem|Bevor|Dass|Ob|Seit|Seitdem|Sobald|Solange|Während|Falls|Damit|Wie|Was|Wer|Wo)\b/u.test(
          before,
        )))
  )
    return true;
  // Wir haben alle verschiedene Meinungen: alle belongs to wir.
  if (
    replacement === original + "n" &&
    /^\p{Ll}/u.test(original) &&
    /^\s*(?:Wir|Sie|Ihr) \p{Ll}+ alle $/u.test(before)
  )
    return true;
  // für das Abholen, jeder Student, die beiden Seiten
  if (
    /^\p{Lu}\p{Ll}+n$/u.test(original) &&
    replacement === original[0]!.toLowerCase() + original.slice(1) &&
    /\b(?:das|beim|zum|vom|am|im|ans|fürs|dem|des) $/iu.test(before)
  )
    return true;
  if (
    /^\p{Lu}/u.test(original) &&
    (replacement === original + "en" || replacement === original + "n") &&
    /\b(?:jeder|ein|kein|mein|dein|sein|unser|ihr|dieser|welcher) $/iu.test(
      before,
    )
  )
    return true;
  if (original === "beiden" && /\bdie $/iu.test(before)) return true;
  // meiner Meinung nach die Welt: nach stands after its noun.
  if (
    /^(?:der|die|das|den|dem|des|ein|eine[mnrs]?)$/u.test(original) &&
    /\b(?:Meinung|Ansicht|Auffassung|Einschätzung|Reihe) nach $/u.test(before)
  )
    return true;
  // in drei Jahre hineinpacken
  return (
    replacement === original + "n" &&
    /\bin \p{L}+ $/iu.test(before) &&
    /\b(?:hinein|reinpack|investier)/u.test(after)
  );
}

/**
 * True when an edit rests on a reading the sentence does not have: a relative
 * clause without a pronoun ("what I can makes me happy"), an accompanying
 * person ("we got married with a friend as witness") or a fronted object.
 */
export function misreads(
  text: string,
  language: "en" | "de",
  issue: WritingIssue,
  regular: (verb: string) => boolean = () => false,
) {
  const { original, replacement, start, end } = issue;
  const before = text
    .slice(0, start)
    .split(/[.!?\n]/u)
    .at(-1)!;
  const after = text.slice(end).split(/[.!?\n]/u)[0]!;
  if (language === "de" && misreadsGerman(text, before, after, issue))
    return true;
  if (language === "en" && misreadsEnglish(text, before, after, issue))
    return true;
  if (language === "de")
    return (
      // "Er hat das Prüfung genannt" gives something a name.
      (/^das$/iu.test(original) &&
        /^die$/iu.test(replacement) &&
        /\b(?:nenn|nannt|genannt|schimpf)/u.test(before + after)) ||
      // "Liebe Julia, wir geht es dir?" means wie, not wir gehen.
      (original === "geht" && /^ es\b/u.test(after)) ||
      // "weil ich Arbeit bekommen" may only lack habe.
      (/^(?:bekommen|vergessen|erhalten|behalten|vergeben|verlassen|entlassen|verraten|erfahren|empfangen|gefallen|geraten)$/u.test(
        original,
      ) &&
        /(?:^|, )\s*(?:weil|dass|da|ob|obwohl|nachdem) ich /iu.test(before)) ||
      // "eine Frage wie diese stellen kann" and "möchte ich ihr besuchen"
      // contain a verb after a pronoun, not a noun after its article.
      (/^\p{Ll}+en$/u.test(original) &&
        replacement === original[0]!.toUpperCase() + original.slice(1) &&
        regular(original.slice(0, -2) + "t") &&
        /(?:^|\s)(?:diese|dieses|diesen|ihr|ihm|das|den|dem|die|der) $/u.test(
          before,
        ) &&
        (/^ (?:kann|können|konnte|will|wollen|wollte|muss|müssen|soll|sollen|darf|möchte|möchten)\b/u.test(
          after,
        ) ||
          (/^(?:$|,)/u.test(after) &&
            /\b(?:kann|können|will|wollen|muss|müssen|soll|sollen|sollte|sollten|möchte|möchten)\b/u.test(
              before,
            )))) ||
      (plural3.get(original) === replacement &&
        new RegExp(
          "(?:^|, )\\s*(?:[Nn]iemand|[Jj]emand|" + deNames + ") $",
          "u",
        ).test(before) &&
        frontedObject(after))
    );
  // "He works in Monday.com" names a company.
  if (original === "in" && /^ \p{L}+\.\p{L}/u.test(text.slice(end)))
    return true;
  if (original === "with" && replacement === "to")
    return (
      /\bmarried $/u.test(before) &&
      (/\b(?:we|they|and \p{L}+)(?: [a-z]+){0,3} married $/iu.test(before) ||
        !/^ (?:(?:him|her|me|you|\p{Lu}\p{Ll}+)|(?:an?|the|my|his|her) (?:\p{L}+ )?\p{L}+)(?:$|,| (?:from|who|since|in|last|and|because|but|when|for)\b)/u.test(
          after,
        ))
    );
  const relative =
    /\b(?:what|whatever|all|everything|anything|the|these|those)(?: (?!(?:and|but|because|if|when|that|so)\b)[a-z]+){0,3} (?:I|you|he|she|it|we|they) /iu;
  return (
    (toThird.get(replacement) === original &&
      /\b(?:can|could|will|would|should|must|might|may|(?:have|has|had|want|wants|need|needs) to)(?: not)? $/u.test(
        before,
      ) &&
      relative.test(before) &&
      /\b(?:I|you|he|she|it|we|they) (?:\p{L}+ ){1,3}$/iu.test(before)) ||
    (participles.get(original) === replacement &&
      /(?:^|[,;] )\s*(?:the|these|those|all) (?:[a-z]+ ){1,3}(?:I|you|he|she|it|we|they) (?:have|has|had) $/iu.test(
        before,
      ))
  );
}

/** `known` holds edits from specific rules; they win at the same position. */
export function generalSentenceIssues(
  text: string,
  language: "en" | "de",
  support: Support,
  known: readonly WritingIssue[],
  regular: (verb: string) => boolean = () => false,
): WritingIssue[] {
  if (text.length > 2400) return [];
  const result: WritingIssue[] = [];
  const add: Add = (start, original, replacement, note) => {
    const end = start + original.length;
    if (
      text.slice(start, end) !== original ||
      [...known, ...result].some((i) => i.start < end && start < i.end)
    )
      return;
    const issue = {
      start,
      end,
      original,
      replacement,
      ruleId: "general." + note,
      message: notes[note][support === "en" ? 0 : support === "de" ? 1 : 2],
    };
    if (
      !misreads(text, language, issue) &&
      (language !== "en" || !guessesPresent(text, issue))
    )
      result.push(issue);
  };
  for (const m of text.matchAll(/[^.!?\n\r]+[.!?]?/gu)) {
    const sentence = m[0].trimStart();
    const at = m.index! + m[0].length - sentence.length;
    if (sentence.length > 300) continue;
    if (language === "en")
      english(
        sentence,
        at,
        add,
        /(?:^|[^\p{L}])\p{Lu}\p{L}{0,3}\.\s*$/u.test(text.slice(0, at)),
      );
    else german(sentence, at, add, regular);
  }
  return result;
}

/** True when a present-tense -s would replace a verb beside a finished time. */
export function guessesPresent(text: string, issue: WritingIssue) {
  const { original, replacement, start, end } = issue;
  const person =
    /\b(?:he|she|(?:my|his|her|our|the) (?:mother|father|brother|sister|friend|teacher|boss|son|daughter|wife|husband)) $/iu.test(
      text.slice(0, start),
    );
  if (
    !/^[a-z]+$/u.test(original) ||
    /^(?:have|do|be)$/u.test(original) ||
    !(issue.ruleId === "EN_PRESENT_S" || toThird.has(original) || person) ||
    third(original) !== replacement
  )
    return false;
  const from =
    Math.max(
      ...[".", "!", "?", "\n"].map((mark) => text.lastIndexOf(mark, start - 1)),
    ) + 1;
  const to = text.slice(end).search(/[.!?\n]/u);
  // "She open her eyes and the first thing she saw": the story is in the past.
  if (
    person &&
    !/^(?:think|know|want|like|love|need|believe|hope|live|work)$/u.test(
      original,
    ) &&
    /\b(?:was|were|had|did|didn['’]t|saw|went|came|took|gave|told|felt|became|began|happened|died)\b/u.test(
      text.slice(from, to < 0 ? undefined : end + to),
    )
  )
    return true;
  return besidePast(
    text.slice(from, to < 0 ? undefined : end + to),
    start - from,
    end - from,
  );
}
