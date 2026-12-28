import { pluralThing } from "./counted-nouns";
import { thirdPerson } from "./english-draft-revisions";
import { ingOf } from "./english-everyday-errors";
import { englishReading } from "./english-verb-table";

// Drafts with two correct repairs. Only the writer knows which one is meant,
// so the note shows both and the text stays as it is.
export interface OpenChoice {
  readonly kind: "clarify" | "style";
  readonly example: string;
  readonly fa: string;
  readonly en: string;
  readonly de: string;
}
const an = (next: string) => (/^[aeiou]/iu.test(next) ? "an " : "a ") + next;
const person =
  "(?:mother|father|brother|sister|friend|teacher|boss|son|daughter|wife|husband|uncle|aunt|cousin|neighbour|colleague|boyfriend|girlfriend|mum|mom|dad)";
const thing =
  "(?:dog|cat|car|bike|house|flat|garden|computer|laptop|ticket|problem|question|idea|job|friend|horse|book|bag|camera|child|room|dictionary|umbrella|phone)";

export function englishOpenChoice(s: string): OpenChoice | undefined {
  // My children enjoy playing with dog: one dog, or dogs in general?
  const pet =
    /\b(?:play|plays|played|playing|walk|walks|walked|walking|live|lives|living|talk|talking|talked|go|goes|going) with (dog|cat|friend|child|horse|animal|doll|ball|toy|sister|brother|cousin|neighbour)(?=\s*(?:$|[.,;!?])| (?:and|or|in|at|on|every|because|but)\b)/iu.exec(
      s,
    )?.[1];
  if (pet)
    return {
      kind: "clarify",
      example: /^(?:sister|brother|cousin)$/u.test(pet)
        ? `with my ${pet} · with my ${pet}s`
        : `with my ${pet} · with ${pluralThing(pet) ?? pet + "s"}`,
      fa: "منظورت یکی است یا چند تا؟ اسم شمارش‌پذیر مفرد به my، the یا a نیاز دارد. اگر به‌طور کلی حرف می‌زنی، شکل جمع بیاور.",
      en: "Do you mean one or several? One countable thing needs my, the or a. In general, use the plural.",
      de: "Meinst du eins oder mehrere? Ein zählbares Nomen im Singular braucht my, the oder a. Allgemein steht der Plural.",
    };
  // "He use to play tennis": a past habit, or what he does now?
  const habit =
    /(?:^|[,;] |\b(?:and|but|because|so|that|when|then) )(I|you|we|they|he|she|it|(?:(?:my|his|her|our|their|your|the|this) )?(?:\p{Ll}+ )?\p{L}+) (uses?) to ((?!the |my |a )\p{Ll}+)(?!\p{L})/iu.exec(
      s,
    );
  if (habit) {
    const [, who, use, act] = habit as unknown as [
      string,
      string,
      string,
      string,
    ];
    const verb = englishReading(act);
    if (
      (act === "be" || !!verb?.forms.has("base")) &&
      // "sites that people use to organize": to tells what they are for.
      !/(?:^|\s)(?!(?:say|says|said|think|thinks|thought|know|knows|knew|believe|believes|remember|remembers|tell|tells|told|hear|heard|mean|means|me|him|her|us|them|you) )\p{L}+ (?:that|which) $/iu.test(
        s.slice(0, s.indexOf(who + " " + use)),
      ) &&
      !/ (?:I|you|we|they|he|she|it)$/iu.test(who) &&
      !/\b(?:do|does|did|can|could|will|would|should|must|to|not|what|which|how|tool|thing|things|word|words|app|way)$/iu.test(
        who,
      )
    ) {
      const many =
        /^(?:I|you|we|they)$/iu.test(who) ||
        (use === "use" &&
          /(?:^|\b)(?:people|children|men|women|\p{L}+[^sui]s)$/iu.test(who));
      const now =
        act === "be"
          ? `${who} ${/^I$/iu.test(who) ? "am" : many ? "are" : "is"} usually …`
          : `${who} usually ${many ? act : thirdPerson(act)} …`;
      return {
        kind: "clarify",
        example: `${who} used to ${act} … · ${now}`,
        fa: "منظورت عادتی در گذشته است یا کاری که حالا انجام می‌دهی؟ برای گذشته used to می‌آید و برای حال usually با زمان حال ساده.",
        en: "Do you mean a past habit or something that is usual now? Used to is for the past. For now, use usually with the simple present.",
        de: "Meinst du eine frühere Gewohnheit oder etwas, das jetzt üblich ist? Für früher steht used to, für heute usually mit dem Simple Present.",
      };
    }
  }
  const several = new RegExp(
    `\\b(?:they|we|people|(?:my|our|his|her|their) (?:friends|parents|neighbours|children)) (?:also |don['’]t |all )?(?:have|need|want|had|wanted|needed|bought|buy) (${thing})(?=\\s*(?:$|[.,;!?])| (?:and|or|in|at|because|but|with|for|to)\\b)`,
    "iu",
  ).exec(s)?.[1];
  if (several)
    return {
      kind: "clarify",
      example: `${an(several)} · ${pluralThing(several) ?? several + "s"}`,
      fa: "منظورت یکی است یا چند تا؟ برای یکی a یا an بیاور و برای چند تا، شکل جمع.",
      en: "Do you mean one or several? Use a or an for one, or the plural for several.",
      de: "Meinst du eins oder mehrere? Für eins steht a oder an, für mehrere der Plural.",
    };
  const these =
    /\b(these|those) (?:(?:new|old|good|big|small|other) )?(job|book|car|house|student|friend|word|question|problem|idea|city|country|game|film|song|picture|place|shop|thing|exercise|person|child)(?=\s*(?:$|[.,;!?])| (?:and|or|in|at|because|but|with|for|to|who|that|which|is|was|has)\b)/iu.exec(
      s,
    );
  if (these) {
    const near = these[1]!.toLowerCase() === "these";
    return {
      kind: "clarify",
      example: `${near ? "this" : "that"} ${these[2]} · ${near ? "these" : "those"} ${pluralThing(these[2]!) ?? these[2] + "s"}`,
      fa: "منظورت یکی است یا چند تا؟ this و that با اسم مفرد می‌آیند و these و those با اسم جمع.",
      en: "Do you mean one or several? This and that go with one thing, these and those with several.",
      de: "Meinst du eins oder mehrere? This und that stehen mit dem Singular, these und those mit dem Plural.",
    };
  }
  // I am study English: a habit, or something going on now?
  const mixed =
    /(?:^|[,;] |\b(?:and|but|because) )(I am|I'm|he is|she is|we are|they are|you are) (study|learn|work|live|read|write|play|cook|eat|drink|teach|speak|listen|go|wait|watch|drive|sleep|travel)(?![\p{L}'’-])/iu.exec(
      s,
    );
  if (mixed) {
    const [, who, verb] = mixed as unknown as [string, string, string];
    const [name] = who.replace("'m", " am").split(" ") as [string];
    const upper = /^i$/iu.test(name)
      ? "I"
      : name[0]!.toUpperCase() + name.slice(1).toLowerCase();
    const third = /^(?:he|she)$/iu.test(name);
    const base = verb.toLowerCase();
    return {
      kind: "clarify",
      example: `${upper} ${third ? (/(?:ch|sh|o)$/u.test(base) ? base + "es" : /[^aeiou]y$/u.test(base) ? base.slice(0, -1) + "ies" : base + "s") : base} … · ${upper} ${third ? "is" : upper === "I" ? "am" : "are"} ${ingOf(base)} …`,
      fa: "این کار عادت همیشگی است یا همین حالا در جریان است؟ برای عادت، فعل ساده بدون am، is یا are می‌آید. برای کارِ در جریان، بعد از آنها شکل ing می‌آید.",
      en: "Is this a habit or something going on now? For a habit, use the simple verb without am, is or are. For an action in progress, use the -ing form after it.",
      de: "Ist das eine Gewohnheit oder passiert es gerade? Für eine Gewohnheit steht das einfache Verb ohne am, is oder are. Für eine laufende Handlung folgt darauf die ing-Form.",
    };
  }
  const used =
    /(?:^|[,;] |\b(?:and|but|because|that) )(?:I|he|she|we|they|you|my \w+) used to (\p{L}+ing)(?!\p{L})/iu.exec(
      s,
    )?.[1];
  const verb = used && englishReading(used);
  if (verb && verb.forms.has("ing"))
    return {
      kind: "clarify",
      example: `I used to ${verb.verb} … · I am used to ${used} …`,
      fa: "عادتی در گذشته بود که تمام شده یا به آن عادت داری؟ برای عادت گذشته used to و فعل ساده می‌آید. برای عادت داشتن be used to و شکل ing.",
      en: "Was it a past habit, or are you accustomed to it? A past habit takes used to and the base verb. Being accustomed takes be used to and the -ing form.",
      de: "War es eine frühere Gewohnheit oder bist du es gewohnt? Für früher steht used to mit der Grundform, für gewohnt sein be used to mit der ing-Form.",
    };
  if (
    /\b(?:I|we|they|he|she) (?:really )?enjoyed(?: (?:very much|a lot|so much))?(?=\s*(?:$|[.!]))/iu.test(
      s,
    )
  )
    return {
      kind: "clarify",
      example: "I enjoyed it very much. · I enjoyed myself very much.",
      fa: "enjoy مفعول می‌خواهد. اگر از چیزی لذت بردی، it یا اسم آن را بیاور. اگر خوش گذشت، myself یا ourselves بیاور.",
      en: "Enjoy needs an object. Name the thing or use it. If you had a good time, use myself or ourselves.",
      de: "Enjoy braucht ein Objekt. Nenne die Sache oder schreibe it. Wenn du eine schöne Zeit hattest, steht myself oder ourselves.",
    };
  // From here on the draft is usual in speech, so this is a remark on style.
  const first = new RegExp(
    `^(?:Me|I) and (my ${person}|\\p{Lu}\\p{Ll}+)(?= \\p{Ll})`,
    "u",
  ).exec(s)?.[1];
  if (first)
    return {
      kind: "style",
      example: `${first[0]!.toUpperCase()}${first.slice(1)} and I …`,
      fa: "در گفتار رایج است. در نوشتهٔ معمولی اول شخص دیگر را نام می‌بری و I در آخر می‌آید.",
      en: "This is common in speech. In neutral writing, name the other person first and put I last.",
      de: "Beim Sprechen ist das üblich. Im neutralen Stil nennt man zuerst die andere Person und stellt I ans Ende.",
    };
  if (
    /\bless (?:people|students|cars|friends|books|children|tourists|problems|jobs|mistakes|hours|things|shops)\b/iu.test(
      s,
    )
  )
    return {
      kind: "style",
      example: "There are fewer people today.",
      fa: "less با اسم جمع در گفتار رایج است. در نوشتهٔ رسمی پیش از اسم جمع fewer می‌آید.",
      en: "Less with a plural noun is common in speech. In careful writing, use fewer before a plural noun.",
      de: "Less mit einem Plural hört man oft. In sorgfältigen Texten steht vor einem Plural fewer.",
    };
  if (
    /^(?:In|On|At|Near|Next to|Behind|Under) (?:my|the|our|this|your|his|her|their) (?:\p{Ll}+ )?\p{Ll}+ (?:is|are|was|were) (?:an?|many|some|a lot of|two|three|no) \p{Ll}/u.test(
      s,
    )
  )
    return {
      kind: "style",
      example: "There is a big park in my town.",
      fa: "این ترتیب درست است و لحن ادبی دارد. در متن معمولی برای گفتن اینکه چیزی وجود دارد there is یا there are می‌آید.",
      en: "This order is possible and sounds literary. In neutral English, use there is or there are to say that something exists.",
      de: "Diese Stellung ist möglich und klingt literarisch. Im neutralen Englisch steht there is oder there are, wenn es etwas gibt.",
    };
  return;
}
