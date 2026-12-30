import { intendedParticiple } from "./german-participles";
import { asksDirectly } from "./german-fronting";
import { germanVerbForms } from "./german-verb-table";
import {
  infinitiveGroup,
  openNumber,
  seitOpensClause,
  spokenCondition,
  subjectMayStayFirst,
  verbNotNoun,
  wegIsNoun,
} from "./german-word-roles";
import { englishReading, irregularVerb } from "./english-verb-table";
import { nameOrCount, openOther } from "./numbered-things";
import { wordTable } from "./word-table";
import {
  doubtfulEnglishChange,
  doubtfulGermanChange,
} from "./doubtful-changes";
import { verbsLast } from "./verbs-last";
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
  progressive: [
    "Use the -ing form after be to express an ongoing action or state.",
    "Nach be steht die -ing-Form, um eine andauernde Handlung oder einen Zustand auszudrücken.",
    "پس از فعل be برای بیان عمل یا وضعیت در حال ادامه، شکل ing فعل را به کار ببر.",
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
  "go do have want need like love live work play help know think make take get give come see say tell ask buy eat drink sleep speak learn study teach write look feel find leave stay start stop try use watch wait walk talk listen understand remember forget believe hope enjoy prefer travel arrive cook drive bring call pay sell send sing swim run sit stand wear win meet spend agree earn save ride fly climb jump clean bake begin draw paint dance hear smell taste touch mean answer phone carry hold lose rent own move return enter marry relax hate wish plan decide choose change grow become appear happen build repair fix break order invite follow fight kill die cry laugh smile disagree argue recommend promise refuse prepare practise practice increase create design develop serve share join protect check compare count add consist expect notice realize recognize worry miss fail pass borrow lend steal throw catch kick push pull turn drop pick lift press copy type download chat complain apologize celebrate collect wake wash explain describe repeat translate suffer belong contain include improve produce receive support suggest".split(
    " ",
  );
const nounToo = set(
  "save ride fly climb jump bake draw paint dance smell taste touch answer phone hold rent move return wish plan change build repair fix break order invite fight cry laugh smile promise refuse practice increase design share check count notice worry miss pass throw catch kick push pull turn drop pick lift press copy type download chat wash return support produce",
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
  "(?:my|your|his|her|our|their|the) (?:mother|father|brother|sister|friend|wife|husband|son|daughter|boss|teacher|doctor|neighbour|neighbor|colleague|uncle|aunt|cousin|grandmother|grandfather|grandma|grandpa|nurse|patient|guest|customer|child|baby|girl|boy|man|woman|lady|driver|waiter|waitress|manager|director|student|pupil|dentist|engineer|farmer|lawyer|singer|player|actor|actress|writer|artist|officer|secretary|chef|tourist|visitor|dog|cat|bird|horse|car|house|computer|phone|city|train|bus|plane|shop|school|office|hotel|restaurant|museum|library|station|bank|film|lesson|course|meeting|party|room|flat|garden|door|window)";
const enNames =
  "(?:Tom|Mary|John|Anna|Peter|Sara|Sarah|Maria|Ali|David|Emma|Paul|Lisa|Mike|Kate|Lucy|Jack|Susan)";
// "suggest that he go" and "if she were" keep their own verb form.
const mandative =
  /\b(?:suggest|insist|recommend|demand|request|propos|requir|advis|order|ask|urg|important|essential|vital|necessary|crucial|imperative|mandatory|better|lest|whether|make|made|let|help|see|saw|watch|hear|heard)/iu;
// The course cannot tell "She help yesterday" (helped) from "She help" (helps).
const pastTime =
  /\b(?:yesterday|ago|last (?:night|week|weekend|month|year|summer|winter|spring|autumn|fall|time|\p{Lu}\p{Ll}+)|in (?:1[0-9]|20)\d\d)\b/iu;
// The time must belong to this verb, not to another clause of the sentence.
/** A finite verb in what is left of this clause: "my sister dance *is* …" */
function hasFiniteVerb(after: string) {
  const clause = after.split(
    /[,;:.!?]|\b(?:and|but|or|so|because|when|while|if|before|after|although|until|who|which|where)\b/u,
  )[0]!;
  return (clause.match(/[a-z]+(?:['’][a-z]+)?/giu) ?? []).some(
    (w) =>
      /^(?:is|are|am|was|were|has|have|had|do|does|did|will|would|can|could|may|might|must|should|shall)$|['’](?:s|t|re|ve|ll|d|m)$/iu.test(
        w,
      ) ||
      (!/^(?:plays|works|walks|drinks|visits|calls|talks|videos|films|books|games|clothes|dishes|plates|cakes|tests|exercises|presents|flowers|stories|vegetables|houses|cars)$/u.test(
        w,
      ) &&
        (englishReading(w)?.forms.has("present") ||
          (englishReading(w)?.forms.has("past") &&
            !englishReading(w)!.forms.has("participle")))),
  );
}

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
  /^(?:uni(?![ghnr]|m(?!od)|d(?!i(?:m|r))|ss)|unanim|us(?:e|a|b|u)|ut(?:i|e|o)|eu|ew|one(?:$|-|s$|self|ness|sie)|once|oui|ubi|ufo|ur(?:a|e|i|l$|o)|uk|uvu)/u;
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
  /(?:^|[.!?,;:]\s+|\b(?:is|was|be|been|being|are|were|isn't|wasn't|it's|that's|there's|he's|she's|i'm|you're|have|has|had|having|get|gets|got|need|needs|want|wants|buy|bought|ate|eat|eats|eating|see|saw|watch|watches|watched|watching|visit|visits|visited|use|uses|used|send|sends|sent|call|called|play|plays|played|open|opened|cook|cooked|drink|drinks|drank|love|loves|loved|hear|heard|meet|met|make|makes|made|take|takes|took|find|found|give|gave|gives|tell|told|write|wrote|read|use|used|as|in|on|at|for|with|of|to|by|from|about|without|into|like|such|what|quite|rather|many|half|becomes?|became|know|knows|knew|and|or|but|not|me|him|her|them|us|you) )$/iu;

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
      ? wordTable({
          have: "has",
          are: "is",
          "don't": "doesn't",
          "don’t": "doesn’t",
          "haven't": "hasn't",
          "aren't": "isn't",
        })[word]
      : wordTable<string | undefined>({
          has: "have",
          is: who === "I" ? "am" : "are",
          was: who === "I" ? undefined : "were",
          "doesn't": "don't",
          "doesn’t": "don’t",
          "hasn't": "haven't",
        })[word];
  const agree = (who: string, singular: boolean, lexical: boolean) => {
    for (const m of sentence.matchAll(subjects(who))) {
      const word = m[2]!;
      const before = sentence.slice(0, m.index);
      const after = sentence.slice(m.index! + m[0].length);
      // "The student like me struggles": like kann hier eine Praeposition
      // sein. Das folgende finite Praedikat darf nicht verdoppelt werden.
      if (
        singular &&
        word === "like" &&
        hasFiniteVerb(after) &&
        /^ (?:me|you|him|her|us|them|mine|yours|his|hers|ours|theirs|the|my|your|our|their|other|many|every|all|[A-Z][a-z]+)\b/u.test(
          after,
        )
      )
        continue;
      if (/\b(?:or|nor|did|do|does) $/iu.test(before)) continue;
      // "Tom and he go" and "I think my wife and he go" share one verb. Only a
      // repeated pronoun opens a clause of its own: She has a car and she ...
      if (
        /\band $/iu.test(before) &&
        // "He is old and his wife and he are ill": the wife shares his verb.
        (joinedSubject.test(before + m[1]! + " ") ||
          !new RegExp("(?:^|, )" + m[1]! + " [a-z'’]+ .*\\band $", "iu").test(
            before,
          ))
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
      // "My mother cook dinner": with a relative as the subject at the very
      // start and no other verb behind it, cook is the verb.
      const own =
        singular &&
        !before.trim() &&
        // "The shop close at six." has no verb at all if close is none.
        ((/ /u.test(m[1]!) &&
          /^(?: [\p{L}\p{N}’'-]+){2,}\.?\s*$/u.test(after) &&
          // "The student work on display impressed me": impressed is the verb.
          !/ (?:\p{L}+ed|made|put|cut|let|set|hit|cost|lags?|left|led|(?!this\b|his\b|always\b|sometimes\b|children['’]s\b)\p{L}{2,}[^s\P{L}]s)\b/u.test(
            after,
          ) &&
          !(after.match(/[a-z]+/gu) ?? []).some((w) =>
            englishReading(w)?.forms.has("past"),
          ) &&
          !hasFiniteVerb(after)) ||
          (/^(?:my|his|her|our|your|their) (?:mother|father|mum|mom|dad|brother|sister|wife|husband|son|daughter|uncle|aunt|cousin|grandmother|grandfather|grandma|grandpa|friend|boss|teacher|neighbour|neighbor)$/iu.test(
            m[1]!,
          ) &&
            !/^ (?:me|us)\b.*!$/u.test(after) &&
            !hasFiniteVerb(after)));
      // "The teacher pay in London" is a compound noun.
      if (
        !own &&
        / /u.test(m[1]!) &&
        /^(?:pay|work|play|look|call|walk|talk|drink|run|stop|start|visit|study|cook|sleep|need|love|help|use|try|cost|drive|wear|win|feel|find|stand|wait|watch|travel)$/u.test(
          word,
        )
      )
        continue;
      // "My sister dance in a club", "the train change in Bonn": most of these
      // are nouns too. A person and a clear object show the verb.
      if (
        !own &&
        / /u.test(m[1]!) &&
        nounToo.has(word) &&
        !(
          / (?:mother|father|brother|sister|friend|wife|husband|son|daughter|boss|teacher|uncle|aunt|cousin)$/u.test(
            m[1]!,
          ) &&
          /^ (?:an?|the|my|your|his|her|its|our|their|this|that|these|those|it|them|me|us|him|every|some|many|two|three|very|a lot)\b/u.test(
            after,
          )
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
        !own &&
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
  // Independent, transparent clause frames; only edit the verb, never the
  // surrounding evidence/meaning. Avoid reading nominal "both works" as a verb.
  replace(
    /(?:^|\b(?:and|but) )both (belongs|knows|agrees|has|is)(?![\p{L}])/gu,
    (word) =>
      wordTable({
        belongs: "belong",
        knows: "know",
        agrees: "agree",
        has: "have",
        is: "are",
      })[word],
    "agreement",
  );
  replace(
    /\b(?:I|you|he|she|we|they) (?:am|is|are|was|were) (feel)(?= (?:sick|ill|better|worse|tired|well|sad|happy|unwell|cold|warm)\b)/giu,
    () => "feeling",
    "progressive",
  );
  replace(
    /\b(?:(?:I|you|we|they) (?:hope|think|believe|know)|(?:he|she|it) (?:hopes|thinks|believes|knows)) (?:I|you|we|they) ([a-z]+)(?![\p{L}])/giu,
    (word, m) =>
      !hasFiniteVerb(sentence.slice(m.index! + m[0].length))
        ? word === "replies"
          ? "reply"
          : toBase.get(word)
        : undefined,
    "agreement",
  );
  // With an overt singular subject and a parallel perfect auxiliary, the
  // second have cannot introduce a new subject.
  replace(
    /(?:^|[,;] )(?:(?:[Ss]he|[Hh]e|[Ii]t) has) (?:(?:already|just|never|often) )?[a-z]+ (?:(?!and |but |or |who |which |that |because |when |while |if )[\p{L}\p{N}'’-]+ ){0,12}and (have)(?= [a-z]+\b)/gu,
    (_, m) => {
      const following = /^ ([a-z]+)\b/u.exec(
        sentence.slice(m.index! + m[0].length),
      )?.[1];
      return following && englishReading(following)?.forms.has("participle")
        ? "has"
        : undefined;
    },
    "agreement",
  );
  // A shared perfect auxiliary governs both coordinated participles when the
  // second verb takes an overt object pronoun. Restrict it to known inflections.
  replace(
    /\b(?:I|you|he|she|it|we|they) (?:have|has|had) (?:(?:already|just|never) )?[a-z]+ (?:(?!and |but |or |who |which |that |because |when |while |if )[\p{L}\p{N}'’-]+ ){0,12}and ([a-z]+)(?= (?:it|them|him|her|us|me)\b)/giu,
    (word, m) => {
      const first =
        /\b(?:have|has|had) (?:(?:already|just|never) )?([a-z]+)/iu.exec(
          m[0],
        )?.[1];
      const firstForm = first && englishReading(first);
      if (
        !firstForm ||
        !(firstForm.forms.has("participle") || firstForm.forms.has("past"))
      )
        return;
      return irregularVerb(word)?.participle;
    },
    "participle",
  );
  replace(
    /\b(?:would|could|should|might|must|may) (?:(?:never|not|already|just) )?have ([a-z]+)(?= (?:the|a|an|my|your|his|her|our|their)\b)/gu,
    (word) =>
      wordTable({
        sign: "signed",
        approve: "approved",
        complete: "completed",
        prepare: "prepared",
        finish: "finished",
        submit: "submitted",
        send: "sent",
        write: "written",
        choose: "chosen",
        take: "taken",
        make: "made",
        give: "given",
      })[word],
    "participle",
  );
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
      // Explicit do-support cannot be followed by a regular past form.
      const reading = englishReading(word);
      if (
        /^(?:didn['’]t|did not) /iu.test(m[0]) &&
        /ed$/u.test(word) &&
        reading?.forms.has("past") &&
        !reading.forms.has("base")
      )
        return reading.verb;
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
const frontedObject = (rest: string) => {
  const clause = rest.split(/[,.!?;]/u)[0]!;
  // A fronted name is not necessarily the subject. A numeral, quantifier or
  // later bare plural is enough to make singularization unsafe.
  if (
    / (?:wir|sie|Sie|die|meine|deine|seine|ihre|Ihre|unsere|eure|viele|alle|beide|einige|manche|mehrere|andere|diese|zahlreiche|etliche|wenige|mehr|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|\d+|[\p{L}]*(?:zehn|zig|hundert|tausend)(?:e)?|Hunderte|Tausende|und)(?= |$)/u.test(
      clause,
    )
  )
    return true;
  for (const noun of clause.matchAll(/\b\p{Lu}\p{Ll}*(?:e|en|er|n|s)\b/gu)) {
    const before = clause.slice(0, noun.index);
    // Definite singular case-marked phrases and unambiguously singular
    // articles cannot supply a plural nominative. Prefer abstention elsewhere.
    if (
      /(?:^| )(?:ein|eine|einen|einem|einer|eines|der|das|dem|den|am|im|zum|zur|beim|vom)(?: \p{Ll}+(?:e|en|er|es))? $/u.test(
        before,
      )
    )
      continue;
    return true;
  }
  return false;
};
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
  // In a subordinate clause with a known singular subject and no competing
  // noun/pronoun, a bare participle followed by a plural auxiliary is unsafe.
  for (const m of sentence.matchAll(
    /\b(?:dass|ob|weil|obwohl) (?:die|eine) (?:Maßnahme|Studie|Analyse|Frage|These|Aussage|Entscheidung|Untersuchung|Anforderung|\p{Lu}\p{Ll}*(?:ung|heit|keit|schaft|tion|sion|tät)) (?:(?:nicht|noch|schon|bereits|wirklich|deutlich|tatsächlich|zunächst|zuletzt|bisher|bislang|auch|immer|nie) )*(?:ge\p{Ll}+(?:t|en)|\p{Ll}+iert) (haben|sind|waren)(?=$|[,.;!?])/dgu,
  )) {
    const fixed = plural3.get(m[1]!);
    if (fixed) add(at + m.indices![1]![0], m[1]!, fixed, "agreement");
  }
  // Only an article directly before the noun; the suffix decides the gender.
  // The case must be certain as well. A two-way preposition, a noun before a
  // possible genitive and a bare dem or einem leave more than one reading.
  for (const m of sentence.matchAll(
    /(?<![\p{L}-])([Dd]as|[Dd]em|[Ee]inen|[Ee]inem) (\p{Lu}\p{Ll}*(?:ung|heit|keit|schaft|tion|sion|tät))(?![\p{L}-])/dgu,
  )) {
    // das Holzscheit and der Stiefelschaft only have the same last letters.
    if (
      /scheit$|(?:^|Blüten|Gewehr|Lanzen|Säulen|Stiefel)schaft$/iu.test(m[2]!)
    )
      continue;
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
    // "Seit das Regierung im Amt ist": seit opens a clause with a subject.
    const clause =
      /^seit$/iu.test(word) && seitOpensClause(before, m[0] + after);
    const dative = !clause && /^(?:mit|von|bei|nach|aus|seit|zu)$/iu.test(word);
    const accusative = clause || /^(?:für|durch|gegen|ohne|um)$/iu.test(word);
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
        // A dash or a bracket ends the clause: "wenn er will – ich warte".
        ") ([^,.!?;:–—()]+)(?=[,.!?]|$)",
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
      // "…, wenn sie wollen …" breaks off before the end of the clause.
      /…|\.\.$/u.test(rest) ||
      /^\.\.|^…/u.test(sentence.slice(m.index + m[0].length)) ||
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
    const moved = verbsLast(rest, agreed);
    if (moved) add(at + from, sentence.slice(from, to), moved, "verbFinal");
  }
}

const vehicle = /^(?:bus|tram|train|line|route|flight|metro|model)$/u;
// One part of a subject such as "my brother and I".
const somebody = String.raw`(?:(?:a|an|the|my|your|his|her|our|their|this|that|these|those) (?:(?:older|younger|elder|elderly|bigger|smaller|other|best|big|good|little|new|old|own|two|three|young|youngest|oldest) )?[\p{L}'-]+|(?:(?:Mr|Mrs|Ms|Miss|Dr)\.? )?\p{Lu}[\p{L}'-]+(?: \p{Lu}[\p{L}'-]+)?|you|they|we|he|she|it)`;
const clauseLead =
  "(?:^|[,;:] |(?<!\\p{L})(?:after|although|and|as|because|before|but|how|if|or|since|so|that|though|unless|until|what|when|where|whether|while|who|why|seems?|seemed|appears?|appeared|admit|agree|assume|believed?|bet|claim|deny|doubt|fear|glad|guess|happy|hope|imagine|mean|positive|realized?|said|say|says|sorry|suppose|sure|surprised|swear|afraid|aware|certain|thinks?|thought|wish|wonder) )";
const adverbs =
  "(?: (?:all|already|also|always|both|definitely|just|never|often|probably|really|still|usually))?";
const joinedSubject = new RegExp(
  `(?:${clauseLead}(?:both )?${somebody} and (?:${somebody}|I)|(?<!\\p{L})(?:expect|feel|felt|find|forget|found|hear|heard|knew|know|knows|learned|notice|noticed|remember|saw|see|seen|tell|told|understand|understood)(?: (?:me|us|him|her|them|you))? ${somebody} and (?!(?:he|she|it|you|they|we) )(?:${somebody}|I))${adverbs} $`,
  "u",
);
const pluralVerb = /^(?:are|were|have|do|(?:are|were|have|do)n['’]t|\p{Ll}+)$/u;
const singularVerb =
  /^(?:am|is|was|has|does|(?:is|was|has|does)n['’]t|\p{Ll}+s)$/u;

function misreadsEnglish(
  text: string,
  before: string,
  after: string,
  { original, replacement, start, ruleId }: WritingIssue,
) {
  const upTo = text.slice(0, start);
  // Mehrdeutige Lesarten nicht durch eine erzwungene Korrektur festlegen.
  if (doubtfulEnglishChange(before, after, original)) return true;
  // Indefinite singular subject plus an exceptive noun phrase: "Nobody but
  // my parents has a key." The noun after but is not a new clause subject.
  if (
    (toBase.get(original) === replacement ||
      (original === "is" && replacement === "are") ||
      (original === "was" && replacement === "were") ||
      (original === "does" && replacement === "do")) &&
    /\b(?:no one|nobody|everyone|everybody|anyone|anybody|someone|somebody|everything|nothing|something|anything) (?:but|except) (?:[\p{L}'’-]+ ){1,8}$/iu.test(
      before,
    )
  )
    return true;
  // "in 5 class", "to other city": one or several? Only the writer knows.
  if (
    /^(?:enCountHead|numberPluralEn)$/u.test(ruleId) &&
    (nameOrCount("en", before, original) || openOther(before, after))
  )
    return true;
  // "He use to play tennis" means used to, never "uses to play".
  if (
    original === "use" &&
    replacement === "uses" &&
    /^ to \p{Ll}/u.test(after) &&
    !/^ to (?:the|my|a|an|his|her|their|our|your)\b/u.test(after)
  )
    return true;
  // "It seems Tom and he are late", "I'm not sure my brother and I were
  // there": two people share this plural verb.
  if (
    pluralVerb.test(original) &&
    singularVerb.test(replacement) &&
    (/^[^\p{L}]?(?:am|is|was|has|does)/u.test(replacement) ||
      replacement.startsWith(original.replace(/y$/u, ""))) &&
    joinedSubject.test(before.replace(/^\s+/u, ""))
  )
    return true;
  // "the Big Five model", "a World War 2 film": the number is part of a name.
  if (
    replacement.startsWith(original.replace(/y$/u, "")) &&
    /s$/u.test(replacement) &&
    /\s\p{Lu}\p{Ll}+ (?:\p{Lu}\p{Ll}+|\d+)(?: \p{Ll}+)? $/u.test(before)
  )
    return true;
  // "They is a pronoun", "He have is wrong English": the words are mentioned.
  if (
    (/^(?:is|are|am|be|was|were)$/u.test(original) &&
      /^\s*["“'‘]?(?:I|you|he|she|it|we|they)["”'’]? $/iu.test(before) &&
      /^ (?:an?|the) (?:\w+ )?(?:pronoun|word|letter|vowel|verb|noun|name|title)\b/u.test(
        after,
      )) ||
    /^ is (?:not )?(?:wrong|incorrect|correct|right|bad|good) (?:English|grammar)\b/u.test(
      after,
    )
  )
    return true;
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
// A second reading is as close as the suggested one, so neither is a repair.
const particleVerb: Readonly<Record<string, RegExp>> = {
  aus: /(?:^|\s)(?:seh|sieh|sah|säh)\p{L}* /iu,
  an: /(?:^|\s)(?:fang|fäng|fing|biet|bot|streb|ordn)\p{L}* /iu,
  auf: /(?:^|\s)(?:hör|geb|gib|gab|gäb|forder)\p{L}* /iu,
  vor: /(?:^|\s)(?:schlag|schläg|schlug|hab|hat|zieh|zog|nehm|nimm|nahm|geb|gib|gab)\p{L}* /iu,
  ab: /(?:^|\s)(?:lehn|rat|rät|riet|häng|hing)\p{L}* /iu,
  bei: /(?:^|\s)(?:trag|träg|trug)\p{L}* /iu,
  mit: /(?:^|\s)(?:helf|hilf|half|holf|mach)\p{L}* /iu,
};
const motion =
  /(?:^|\s)(?:ge)?(?:geh|ging|gang|fahr|fähr|fuhr|komm|kam|stell|leg|setz|häng|bring|brach|zieh|zog|steig|stieg|lauf|läuf|lief|flieg|flog|werf|warf|wirf|tret|trat|tritt)\p{L}*/iu;
function severalReadings(
  before: string,
  after: string,
  rest: string,
  original: string,
  replacement: string,
) {
  // "Was wir oft vergessen ist, dass …": the first clause has its verb already.
  if (
    /^(?:ist|war)$/u.test(original) &&
    /^\s*(?:Was|Wen|Wem|Wo|Wie|Warum) (?:ich|du|er|sie|es|wir|ihr|man|viele|die) .*\p{Ll}+(?:n|e|t) $/iu.test(
      before,
    ) &&
    /^,? (?:dass|ob|wie|was|warum|ein|die|der|das|nicht)(?!\p{L})/u.test(after)
  )
    return true;
  // "Der Grund, warum viele so denken ist, dass …"
  if (
    original === "ist" &&
    /^\s*(?:Der|Die|Das|Ein|Eine) (?:\p{Ll}+e[rs]? )?\p{Lu}\p{Ll}+, (?:warum|weshalb|wieso|dass|der|die|das|den|wie) .*\p{L} $/u.test(
      before,
    ) &&
    /^,? (?:dass|weil|die|der|das|ein|eine|nicht)(?!\p{L})/u.test(after)
  )
    return true;
  // "das Recht auf den Produkte": auf takes the accusative here, so the noun
  // is right and the article wrong.
  if (
    replacement === original + "n" &&
    /^\p{Lu}/u.test(original) &&
    ((/(?:^|\s)auf (?:den|meinen|deinen|seinen|ihren|unseren) (?:\p{Ll}+en )?$/u.test(
      before,
    ) &&
      /(?:^|\s)(?:Rechte?|Antwort|Antworten|Anspruch|Hinweis|Einfluss|Hoffnung|Reaktion|Bezug|(?:ver)?(?:wart|hoff|acht|zicht|konzentr|freu|antwort|reag|bezieh)\p{L}*) (?:\p{L}+ ){0,3}auf /iu.test(
        before,
      )) ||
      // sich um die Kinder kümmern: an, auf and für are wrong as well.
      (/(?:^|\s)(?:an|auf|für|mit|über|von|zu) (?:\p{Ll}+ ){0,2}$/u.test(
        before,
      ) &&
        /(?:^|\s)(?:ge)?kümmer/u.test(before + after)))
  )
    return true;
  // "Es sieht einfach aus ein Haus zu bauen": aus belongs to the verb.
  const particle =
    /(?:^|\s)(aus|an|auf|vor|ab|bei|mit) (?:(?:die|das|den|der|\p{Ll}{0,4}eine?n?) )?$/u.exec(
      before,
    )?.[1];
  if (
    particle &&
    particleVerb[particle]!.test(before) &&
    /^ [^,;:]*(?: zu \p{Ll}+n|\p{Ll}zu\p{Ll}+n)(?!\p{L})/u.test(after)
  )
    return true;
  // "in ein kleinen Raum": in einen, in einem? Only a verb of movement tells.
  if (
    /en$/u.test(original) &&
    replacement === original.replace(/n$/u, "s") &&
    /(?:^|\s)(?:in|an|auf|vor|hinter|neben|unter|über|zwischen) (?:k?ein|mein|dein|sein|ihr|unser) $/iu.test(
      before,
    ) &&
    !motion.test(before + after)
  )
    return true;
  // "mit Streit oder eine schlechte Stimmung": mit governs both nouns.
  if (
    /^(?:(?:k?ein|mein|dein|sein|ihr|unser)(?:e|en)?|die|der|das|den|\p{Ll}+e[srn]?)$/u.test(
      original,
    ) &&
    !/(?:em|er)$/u.test(replacement) &&
    /(?:^|\s)(?:mit|von|bei|aus|nach|seit|zu) (?:\p{Ll}+ ){0,2}\p{Lu}\p{L}+ (?:und|oder|sowie) (?:(?:k?ein|mein|dein|sein|ihr|unser)e? )?$/u.test(
      before,
    ) &&
    /^ (?:\p{Ll}+ )?\p{Lu}/u.test(after)
  )
    return true;
  // "seit dem prüfungen Ende": two nouns that belong together.
  const [, first = ""] =
    /^ (\p{L}+(?:ungen|heiten|keiten|ionen|schaften)) \p{Lu}/u.exec(after) ??
    [];
  if (first && /^(?:de[mrn]|das|ein\p{L}*)$/iu.test(original)) return true;
  // "Wir ist dein Name?" asks wie.
  if (
    /^(?:ist|war|geht|heißt|hat)$/u.test(original) &&
    /^\s*Wir $/iu.test(before) &&
    /^[^.!\n]*\?/u.test(rest)
  )
    return true;
  // "mit meine Familien": one family or several?
  if (
    /^(?:mein|dein|sein|ihr|unser|eur)e$/iu.test(original) &&
    /^ (?:\p{Ll}+ )?Familien(?!\p{L})/u.test(after)
  )
    return true;
  // "…, dass diese Aufgabe schwer sind": this one or these? alle, viele and
  // einige count several, so there the noun is wrong and not the verb.
  if (
    /^(?:sind|waren|haben|hatten|werden|wurden|können|müssen)$/u.test(
      original,
    ) &&
    /^(?:ist|war|hat|hatte|wird|wurde|kann|muss)$/u.test(replacement) &&
    /(?:^|[\s,])(?:[Dd]iese|[Aa]lle|[Vv]iele|[Ee]inige|[Mm]anche) (?:\p{Ll}+e )?\p{Lu}\p{Ll}+ (?:\p{Ll}+ ){0,5}$/u.test(
      before,
    )
  )
    return true;
  // "die dritte Jahre" counts one year; "Die erste Schritte ist": the verb
  // speaks for one step, the noun for several.
  return (
    replacement === original + "n" &&
    /e$/u.test(original) &&
    /(?:^|[,;] |(?:^|\s)(?:und|oder|dass|weil) )\s*(?:die|diese|meine|deine|seine|ihre|unsere) $/iu.test(
      before,
    ) &&
    (/^(?:zweite|dritte|vierte|fünfte|sechste|siebte|achte|neunte|zehnte)$/u.test(
      original,
    ) ||
      /^ \p{Lu}\p{L}+(?: (?:von|der|des|in|im|zur|zum|auf|für) [^,;:]*?)? (?:ist|war|hat|wird|kostet|dauert)(?!\p{L})/u.test(
        after,
      ))
  );
}
// "Während des letzten Jahres haben sie gespart, sie wollten …": während
// governs a noun here, and the first part is a main clause of its own.
function whilePhrase(before: string) {
  const m =
    /^\s*Während (?:de[srmn]|diese[srmn]|eine[srmn]|(?:mein|dein|sein|ihr|unser|eur)e[srmn]) (?:\p{Ll}+ ){0,2}\p{Lu}[\p{L}-]+ (\p{Ll}+) (?!und\b|oder\b)/u.exec(
      before,
    );
  return (
    !!m &&
    germanVerbForms(m[1]!).some((r) => r[1] === "present" || r[1] === "past")
  );
}

const sharedModal =
  /^(?=,| und| oder| sowie)(?:, (?:nicht |nur )?\p{Ll}+n)*(?:,? (?:und|oder|sowie) (?!(?:dass|weil|wenn|ob|obwohl|falls|damit|bevor|nachdem|der|die|das|was|wer|wo|wie|warum|ich|du|er|sie|es|wir|ihr|Sie|man)(?!\p{L}))[^,.!?;:]*?)? (?:kann(?:st)?|könn(?:en|t)|konnte(?:n|st|t)?|könnte(?:n|st|t)?|muss(?:t)?|müss(?:en|t)|musste(?:n|st|t)?|müsste(?:n|st|t)?|will(?:st)?|woll(?:en|t)|wollte(?:n|st|t)?|soll(?:en|st|t)?|sollte(?:n|st|t)?|darf(?:st)?|dürf(?:en|t)|durfte(?:n|st|t)?|dürfte(?:n|st|t)?|mag|mög(?:en|t)|möchte(?:n|st|t)?|werde(?:n|t)?|wirst|wird|würde(?:n|st|t)?)(?=\s*(?:[,.;:!?]|$)| (?:und|oder) )/u;

function misreadsGerman(
  text: string,
  before: string,
  after: string,
  { original, replacement, start }: WritingIssue,
) {
  // Die neue Schutzprüfung ergänzt, nicht ersetzt, die bisherigen Kontextregeln.
  if (doubtfulGermanChange(before, after, original, replacement)) return true;
  const added = /^,? ?/u.test(replacement) && replacement.includes(",");
  if (wrongPreposition(before, after)) return true;
  if (severalReadings(before, after, text.slice(start), original, replacement))
    return true;
  // "Offen gesagt, wo ist das Problem?": the verb of a direct question.
  const [moved = "", second = ""] = original.split(" ");
  if (
    second &&
    replacement.startsWith(second) &&
    replacement.endsWith(moved) &&
    asksDirectly(
      before,
      /^[^.!?\n]*\?/u.test(text.slice(start + original.length)),
    )
  )
    return true;
  // "Ich wollt' es sagen", "Ich hab's": the apostrophe stands for the ending.
  if (
    /^\p{L}+$/u.test(original) &&
    /^\p{L}+$/u.test(replacement) &&
    /^['’](?:s?(?!\p{L}))/u.test(after)
  )
    return true;
  // das Morgen (the future) and das Teil (the piece) exist beside der Morgen
  // and der Teil.
  if (
    /^(?:das|dieses|jedes|k?ein|mein|dein|sein|unser)$/iu.test(original) &&
    /^(?:de[rn]|diese[rn]|jeder|\p{L}*einen|unseren)$/iu.test(replacement) &&
    /^ (?:\p{Ll}+es? )?(?:Morgen|Teil)(?![\p{L}])/u.test(after)
  )
    return true;
  // "Du liebe Zeit!", "Ach du liebe Güte": an exclamation without a verb.
  if (
    original === "liebe" &&
    /\bdu $/iu.test(before) &&
    /^ (?:Zeit|Güte|Sonne)(?!\p{L})/u.test(after)
  )
    return true;
  // "Die Kind spielen", "meine beiden Freund kommen": the noun is wrong.
  if (
    /n$|^sind$/u.test(original) &&
    /t$/u.test(replacement) &&
    !intendedParticiple(original) &&
    (!replacement.startsWith("ge") || original.startsWith("ge")) &&
    /(?:^|[,;] |\b(?:und|aber|dass|weil|wenn) )\s*(?:(?:[Dd]ie|[Mm]eine|[Dd]eine|[Ss]eine|[Ii]hre|[Uu]nsere) (?:Kind|Mann|Freund|Bruder|Sohn|Haus|Buch|Auto|Vater|Hund|Tisch|Stuhl|Baum|Ball|Zug|Bild|Glas|Fahrrad|Bus|Laden|Garten|Gast|Nachbar|Student|Mensch|Junge|Kollege|Kunde|Polizist|Tourist|Tag)|(?:(?:[Dd]ie|[Mm]eine|[Dd]eine|[Ss]eine|[Ii]hre|[Uu]nsere) )?(?:beiden?|zwei|drei|vier|fünf|sechs|viele|alle|mehrere|einige) \p{Lu}\p{L}+) $/iu.test(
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
  // "dass man recht haben und ein Idiot sein kann", "nicht mehr denken,
  // fühlen, leben werde": the last verb governs every infinitive before it.
  if (
    /^(?:sein|tun|\p{Ll}+n)$/u.test(original) &&
    /^\p{Ll}+$/u.test(replacement) &&
    sharedModal.test(after)
  )
    return true;
  // "…, dass er lesen, schreiben und rechnen": the modal verb is missing, or
  // three verbs have the wrong form. One of them alone is no repair.
  if (
    /^\p{Ll}+n$/u.test(original) &&
    /^\p{Ll}+$/u.test(replacement) &&
    /^(?:, \p{Ll}+n)+,? (?:und|oder) \p{Ll}+n\s*(?:[.,;!?]|$)/u.test(after) &&
    /(?:^|\s)(?:dass|weil|wenn|ob|obwohl|falls|damit|bevor|nachdem)(?!\p{L})[^,;:.!?]*$/iu.test(
      before,
    )
  )
    return true;
  // "Ich fahre nach Spanien, da ist es warm": da means there, and the order is
  // right. Only "Da ist es kalt, bleibe ich hier" has da in the sense of weil.
  // seitdem can mean "since then" in the same way.
  if (
    /^(?:bin|bist|ist|sind|seid|war(?:st|en|t)?) /u.test(original) &&
    replacement.endsWith(" " + original.split(" ")[0]) &&
    (/, (?:da|seitdem) $/u.test(before) ||
      (/^\s*(?:Da|Seitdem) $/u.test(before) &&
        !/^, \p{Ll}+(?:e|st|t|en|n) /u.test(after)))
  )
    return true;
  // "Die Lage scheint schwierig und verfahren": a participle beside an
  // adjective is no noun.
  if (
    /^\p{Ll}/u.test(original) &&
    replacement === original[0]!.toUpperCase() + original.slice(1) &&
    /(?:^|\s)\p{Ll}+ (?:und|oder) $/u.test(before) &&
    /^\s*(?:[.,;!?]|$)/u.test(after) &&
    germanVerbForms(original).some(([, form]) => form === "participle")
  )
    return true;
  // "Es bin nicht schuld": bin belongs to ich, so es is as doubtful as bin.
  // Nobody is "spät" or "dunkel", so "Es bin schon spät" means ist.
  if (
    original === "bin" &&
    /(?:^|[^\p{L}])es $/iu.test(before) &&
    !/^ (?:(?:schon|sehr|so|noch|nicht|heute|jetzt|hier|dort|draußen|wirklich|ziemlich|ganz|immer|leider|wieder|zu|fast|oft|im \p{Lu}\p{Ll}+) )*(?:spät|früh|kalt|warm|heiß|kühl|dunkel|hell|windig|sonnig|neblig|bewölkt|glatt|teuer|wichtig|schade|möglich|unmöglich|nötig|schwierig|verboten|Zeit|Winter|Sommer|Herbst|Frühling|Mittag|Abend|Nacht|Mitternacht|halb|kurz|Viertel|(?:ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|\d{1,2}) Uhr)(?![\p{L}])/u.test(
      after,
    )
  )
    return true;
  // "…, / Und ich glaubt, …": lines of verse drop their endings.
  if (
    /^\p{Ll}+$/u.test(original) &&
    /^\p{Ll}+$/u.test(replacement) &&
    /[,;.!?–—-] ?\/ ?\p{L}/u.test(before + original + after)
  )
    return true;
  // "…, nun ich sage mal lieber: …": the speaker starts again.
  if (
    /^ich \p{Ll}+$/u.test(original) &&
    original.split(" ").reverse().join(" ") === replacement &&
    /\p{L}, nun $/u.test(before)
  )
    return true;
  // "Manche Frau lacht, und manche weint": manche names one woman here.
  if (
    /t$/u.test(original) &&
    /n$/u.test(replacement) &&
    /\bmanche $/iu.test(before) &&
    /\bmanche (?:\p{Ll}+e )?\p{Lu}\p{L}+ (?:\p{Ll}+t|war|wird|kann|muss|will|soll|darf|mag)(?!\p{L})/iu.test(
      before,
    )
  )
    return true;
  // "will heute billige, einfache Produkte": two adjectives and their noun.
  if (
    replacement === original + "n" &&
    /^\p{Ll}+e$/u.test(original) &&
    /^(?:,| und| oder) (?:\p{Ll}+e(?:,| und| oder) )*\p{Ll}+e \p{Lu}/u.test(
      after,
    )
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
  // Leg das weg! Wir müssen alle weg. Without an article or an adjective in
  // front of it, weg is the separated part of a verb and not der Weg.
  if (original === "weg" && replacement === "Weg" && !wegIsNoun(before))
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
    /^\s*(?:$|,|…|\.\.)/u.test(after)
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
  // Die Computer ist teuer: one or several is the learner's choice.
  if (
    /(?:t|st|war|wird|e)$/u.test(original) &&
    /(?:n|sind)$/u.test(replacement) &&
    openNumber(before)
  )
    return true;
  if (infinitiveGroup(original, before, after)) return true;
  // "mit einem Freundschaft schließen": einem stands for a person.
  if (
    original === "einem" &&
    /^ (?:Bekanntschaft|Freundschaft|Geduld|Nachsicht|Rücksicht) (?:zu |ge)?(?:hab|hat|hät|mach|nehm|nimm|nomm|schließ|schloss)/u.test(
      after,
    )
  )
    return true;
  // "was ihn von den anderen unterschied": den belongs to people here, not to
  // a noun Unterschied.
  const verb = /^ (?:\p{Ll}+e[mnr]? )?(\p{Ll}+)/u.exec(after);
  if (
    /^(?:de[mnr]|die|das)$/iu.test(original) &&
    /^(?:de[mnr]|die|das)$/iu.test(replacement) &&
    verb &&
    verbNotNoun(
      verb[1]!,
      before + original + verb[0].slice(0, -verb[1]!.length),
      after.slice(verb[0].length),
    )
  )
    return true;
  // "Heute spielen alle beide Karten": alle beide is the subject. In front of
  // a noun of its own both beide and beiden are in use.
  if (
    original === "beide" &&
    replacement === "beiden" &&
    /(?<!\p{L})alle\s$/iu.test(before)
  )
    return true;
  // Das frage ich mich. Wir wollen das regeln. A pronoun and its verb.
  if (
    /^\p{Ll}/u.test(original) &&
    replacement === original[0]!.toUpperCase() + original.slice(1) &&
    verbNotNoun(original, before, after)
  )
    return true;
  // Also ich habe …, Auch wenn es regnet, ich gehe raus: spoken but standard
  // openers that do not take the first position.
  if (
    /^(?:ich|du|er|sie|es|wir|ihr|Sie|man) \p{L}+$/u.test(original) &&
    original.split(" ").reverse().join(" ") === replacement &&
    (/^\s*Also,? $/u.test(before) ||
      (/, $/u.test(before) &&
        (subjectMayStayFirst(before) || whilePhrase(before))) ||
      spokenCondition((before + original + after).trim()) !== null ||
      /^\s*(?:Auch|Selbst|Sogar) wenn\b[^,]*, $/u.test(before) ||
      /^\s*(?:Egal|Gleich|Ganz gleich),? /u.test(before) ||
      // Wenn du das Gefühl hast, es geht nicht: what the feeling says.
      /(?:^|\s)(?:Ansicht|Befürchtung|Eindruck|Gefühl|Hoffnung|Idee|Meinung|Verdacht|Vermutung|Vorstellung|Überzeugung) (?:\p{Ll}+ )?(?:bekomm|bin|bist|entsteh|entstand|erweck|hab|hast|hat|hät|ist|krieg|sei|sind|vermittel|war|wär)\p{Ll}*(?: \p{Ll}+)?, $/u.test(
        before,
      ) ||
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
    /(?:^|[\s,])(?:wir|sie|ihr) \p{Ll}+ (?:alle|beide) $/iu.test(before)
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
// "Er kommt nicht - weil er krank ist": the dash already separates the two
// parts. A comma beside a dash, a colon or a bracket would double the mark.
const doubledMark = /(?:^|\s)[-–—]\s*,|[:;(,]\s*,|,\s*(?:[-–—](?=\s|$)|[:;)])/u;
function doublesMark(text: string, issue: WritingIssue) {
  if (!issue.replacement.includes(",")) return false;
  const left = text.slice(Math.max(0, issue.start - 4), issue.start);
  const right = text.slice(issue.end, issue.end + 4);
  return (
    doubledMark.test(left + issue.replacement + right) &&
    !doubledMark.test(left + issue.original + right)
  );
}

export function misreads(
  text: string,
  language: "en" | "de",
  issue: WritingIssue,
  regular: (verb: string) => boolean = () => false,
) {
  if (doublesMark(text, issue)) return true;
  // Freund:innen, Lehrer*innen, Student/in: one word for all of them.
  if (
    language === "de" &&
    (/^[:*_/·](?:in(?:nen)?|[rnmse])(?![\p{L}])/u.test(text.slice(issue.end)) ||
      /\p{L}[:*_/·]$/u.test(text.slice(0, issue.start)) ||
      /\p{Ll}Innen(?![\p{L}])/u.test(issue.original))
  )
    return true;
  const { original, replacement, start, end } = issue;
  // A bullet, a bracket or a quotation mark in front is no part of the sentence:
  // "a) Seid ihr weg?", "(Wir gehen alle weg)".
  const before = text
    .slice(0, start)
    .split(/[.!?\n]/u)
    .at(-1)!
    .replace(
      /^\s*(?:[-–—•*>([„“”"‚‘’«»]+\s*)*(?:(?:\p{L}|\d{1,2})\)\s*|\p{Lu}\p{L}*:\s+)?(?:[-–—•*>([„“”"‚‘’«»]+\s*)*/u,
      "",
    );
  const after = text
    .slice(end)
    .split(/[.!?\n]/u)[0]!
    // An apostrophe stays: it may stand for the ending in "Ich wollt’".
    .replace(/^[)\]“”"«»]+/u, "");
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
  // "The man run to his friends and sought help": the second verb is past.
  for (const m of text
    .slice(end, to < 0 ? undefined : end + to)
    .matchAll(/\b(?:and|then|but) (?:(?:he|she|it|they|we|I) )?([a-z]+)\b/gu)) {
    const forms = englishReading(m[1]!)?.forms;
    if (forms?.has("past") && !forms.has("base")) return true;
  }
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
