import type { Rule } from "./writing-patterns";

// Frequent, unambiguous learner errors. Every rule names a closed set of
// words and enough of the clause to exclude the valid reading that looks
// similar (an object before the verb, a relative clause, an idiom). Capture
// group one is the exact text being replaced and always ends the match, so
// everything after it belongs in a lookahead.
const table = (pairs: string): Readonly<Record<string, string>> =>
  Object.fromEntries(
    pairs.split(" ").map((pair) => pair.split(":") as [string, string]),
  );
const lookup = (forms: Readonly<Record<string, string>>) => (word: string) =>
  Object.hasOwn(forms, word) ? forms[word] : undefined;
const any = (forms: Readonly<Record<string, string>> | string) =>
  typeof forms === "string"
    ? forms.replaceAll(" ", "|")
    : Object.keys(forms).join("|");
const rx = (source: string) => new RegExp(source, "u");

const nouns =
  "model algorithm experiment result method system book car house computer problem question idea project plan paper report exam lesson student teacher friend supervisor professor colleague doctor cat dog bird animal";
const plurals = nouns
  .split(" ")
  .map((noun) => noun + "s")
  .join(" ");
const owner = "(?:The|My|Our|Your|His|Her|Their)";
const baseVerbs = "help come go stay wait work learn read write call speak";
const objectForms = table("you:you they:them he:him she:her");
const afterModal = table(
  "sings:sing finds:find helps:help gives:give gets:get says:say sees:see hears:hear reads:read buys:buy pays:pay thinks:think feels:feel starts:start opens:open keeps:keep leaves:leave brings:bring swims:swim dances:dance cooks:cook talks:talk walks:walk uses:use begins:begin",
);
const pluralVerb = table(
  "is:are was:were has:have goes:go comes:come knows:know speaks:speak writes:write",
);

export const everydayEnglish: Rule[] = [
  [
    /^The (?:results|findings|outcomes) of (?:this|the|our) (?:study|analysis|experiment|review|survey|trial) (shows|suggests|reveals|indicates|confirms|demonstrates)(?= (?:a |an |the |that |no |how |why ))/u,
    "EN_PLURAL_HEAD",
    "The plural subject comes before of. Use a plural verb even if the noun after of is singular.",
    (word) => word.slice(0, -1),
  ],
  [
    /^One of (?:my|our|your|his|her|their|the) (?:friends|colleagues|students|teachers|brothers|sisters|neighbors|neighbours) (live|work|teach|study)(?= (?:in|at|near|for) (?:the |a |an )?\p{L}+(?: \p{L}+){0,3}$)/u,
    "EN_ONE_OF_VERB",
    "The subject is one. Use the third-person singular form in the present simple.",
    lookup(table("live:lives work:works teach:teaches study:studies")),
  ],
  [
    rx(
      `^(?:I|He|She|It|We|You|They) (?:can|could|will|would|must|should|might|may) (?:not )?(${any(afterModal)})(?= |$)`,
    ),
    "EN_MODAL_BASE",
    "After a modal verb, use the base form without a third-person ending.",
    lookup(afterModal),
  ],
  [
    rx(
      `^(?:I|We|They|You) (want that (?:(?:you|they) (?:${any(baseVerbs)})|(?:he|she) (?:${any(baseVerbs)})(?:e?s)?))(?= |$)`,
    ),
    "EN_WANT_OBJECT",
    "After want, name the person and add to with the base verb: want someone to do something.",
    (phrase) => {
      const [, , person, verb] = phrase.split(" ");
      const base = verb!.replace(/^goes$/u, "go").replace(/s$/u, "");
      return `want ${objectForms[person!]} to ${base}`;
    },
  ],
  [
    // "Many a reason" is singular.
    /^There (is|was)(?= (?:many (?!an? )|several )[a-z]+(?: |$))/u,
    "EN_THERE_PLURAL",
    "Many and several introduce a plural noun, so use there are or there were.",
    lookup(pluralVerb),
  ],
  [
    // The countable legal sense does not take these predicates.
    /^The (informations are)(?= (?:very |not )?(?:useful|helpful|important|correct|wrong|clear|new|old|outdated|incomplete)$)/u,
    "EN_MASS_NOUN",
    "Information has no plural in this meaning and takes a singular verb.",
    () => "information is",
  ],
  [
    /^(?:I|We|You|They) (?:need|want|have) (?:some|more) (advices|informations|homeworks|furnitures|luggages)$/u,
    "EN_MASS_NOUN",
    "This noun has no plural in this meaning. Use it without -s.",
    (word) => word.slice(0, -1),
  ],
  [
    // "If you will wait" is a polite request. These verbs with a plain
    // future result express only the condition.
    /^If (?:I|we|they) (will (?:have|get|find|finish|pass|arrive))(?=[^,]*, (?:I|we|they|you|he|she|it) will )/u,
    "EN_IF_PRESENT",
    "In a real condition, use the simple present after if and keep will for the result.",
    (phrase) => phrase.slice(5),
  ],
  [
    /^If it (will (?:rain|snow))(?=[^,]*, (?:I|we|they|you|he|she|it) will )/u,
    "EN_IF_PRESENT",
    "In a real condition, use the simple present after if and keep will for the result.",
    (phrase) => phrase.slice(5) + "s",
  ],
  [
    /^(?:I am|(?:He|She|It) is|(?:We|You|They) are) (?:much )?(more (?:taller|smaller|bigger|larger|older|younger|faster|slower|cheaper|easier|better|worse|stronger|shorter|longer|happier))(?= than )/u,
    "EN_DOUBLE_COMPARATIVE",
    "The ending -er already marks the comparative. Do not add more.",
    (phrase) => phrase.slice(5),
  ],
  [
    rx(
      `^(?:The|My|Our|Your|His|Her|Their|This) (?:${any(nouns)}) (are|were|have)(?= )`,
    ),
    "EN_NOUN_AGREEMENT",
    "The subject is one person or thing, so the verb is singular.",
    lookup(table("are:is were:was have:has")),
  ],
  [
    rx(
      `^${owner} (?:${any(plurals)}|parents|children) (${any(pluralVerb)})(?= )`,
    ),
    "EN_NOUN_AGREEMENT",
    "The subject is plural, so the verb takes no -s and be becomes are or were.",
    lookup(pluralVerb),
  ],
  [
    // "My parents lives" could be a possessive with a missing apostrophe.
    rx(
      `^${owner} (?:${any(plurals)}|parents|children) (lives(?= (?:in \\p{Lu}\\p{L}+|here|there|together)$)|works(?= (?:in \\p{Lu}\\p{L}+|here|there|together)$)|wants(?= (?:to|a|the|some|more) ))`,
    ),
    "EN_NOUN_AGREEMENT",
    "The subject is plural, so the verb takes no -s and be becomes are or were.",
    (word) => word.slice(0, -1),
  ],
  [
    rx(`^(?:Every|Each) (${any(plurals)})(?= (?:is|was|has|needs|wants) )`),
    "EN_EVERY_SINGULAR",
    "Every and each are followed by a singular noun.",
    (word) => word.slice(0, -1),
  ],
  [
    // "Arrived to the sound of music" is a different construction.
    /^(?:I|He|She|We|You|They) (?:have |has )?(?:just |finally )?arrived (to)(?= the (?:station|airport|hotel|office|university|library|museum)(?: (?:late|early|on time|yesterday|this morning))?$)/u,
    "EN_ARRIVE_AT",
    "Use arrive at for a building or a point on a journey.",
    () => "at",
  ],
  [
    rx(
      `^(This)(?= (?:${any(plurals)}) (?:are|were|have|show|suggest|need)(?: |$))`,
    ),
    "EN_THESE",
    "Before a plural noun, this becomes these.",
    () => "These",
  ],
  [
    rx(
      `^One of (?:the|my|our|your|his|her|their|these|those) (${any(nouns)})(?= (?:is|was|has) )`,
    ),
    "EN_ONE_OF",
    "One of selects from a group, so the noun is plural.",
    (word) => word + "s",
  ],
  [
    // A finished time needs the past. "In the last year" does not match.
    /^(?:I|He|She|We|You|They) ((?:have|has) been)(?= to (?:\p{Lu}\p{L}+|the \p{Ll}+) (?:yesterday|last (?:week|month|year|summer|winter))$)/u,
    "EN_FINISHED_TIME",
    "Yesterday and last year name a finished time, so use the simple past instead of the present perfect.",
    () => "went",
  ],
  [
    /^(?:I am|(?:He|She) is|(?:We|You|They) are) (?:very |really |not )?good (in)(?= (?:math|maths|mathematics|physics|chemistry|biology|chess|tennis|football)$)/u,
    "EN_GOOD_AT",
    "Good at is the usual wording for a subject or a skill. You may also hear good in from some speakers.",
    () => "at",
  ],
  [
    // British English allows a plural verb for the members of an institution.
    // Owning a building concerns the institution as one unit.
    /^(?:The|My|Our|Your|Their) (?:university|school|company|city) (have)(?= an? (?:(?:new|big|large|small|good|modern) )?(?:library|campus|website|building|museum|park|airport|hospital|garden)$)/u,
    "EN_INSTITUTION",
    "As one institution, the subject usually takes has. British English also allows have when you think of its members.",
    () => "has",
  ],
  [
    // "People is a magazine" is valid, so only personal qualities qualify.
    /^People (is|was)(?= (?:very |so |really |not )?(?:friendly|kind|nice|happy|sad|hungry|tired|angry|busy|poor|afraid|polite|helpful)$)/u,
    "EN_PEOPLE_PLURAL",
    "People is a plural noun and takes are or were.",
    lookup(pluralVerb),
  ],
];

const haben = table("Ich:habe Er:hat Es:hat Wir:haben Du:hast");
const participleObject =
  "(?:(?:ein|das) Buch gelesen|(?:einen|den) (?:Brief|Bericht|Text) (?:geschrieben|gelesen)|(?:einen|den) Apfel gegessen|(?:einen|den) Fehler gemacht|(?:einen|den) Film gesehen|(?:Kaffee|Tee|Wasser) getrunken|Deutsch gelernt|Fußball gespielt)";
const du = table(
  "sprechst:sprichst lesst:liest esst:isst nehmst:nimmst gebst:gibst helfst:hilfst sehst:siehst fahrst:fährst schlafst:schläfst laufst:läufst treffst:triffst",
);
const er = table(
  "sprecht:spricht lest:liest nehmt:nimmt gebt:gibt seht:sieht fahrt:fährt schlaft:schläft lauft:läuft trefft:trifft",
);
const neuter =
  "Modell Ergebnis Problem Buch Kind Haus Auto Projekt Beispiel System Thema Programm";
const masculine = "Tisch Text Kurs Bericht Plan Hund Film Zug Algorithmus";
const feminine =
  "Idee Frage Lösung Antwort Methode Aufgabe Übung Wohnung Stadt Arbeit";
const predicate =
  "(?: (?:sehr |zu |nicht )?(?:gut|schlecht|neu|alt|groß|klein|wichtig|richtig|falsch|schwer|leicht|einfach|interessant|schön|klar|fertig|kaputt|lang|kurz|spannend|langweilig|teuer|billig))$";
const compared = table(
  "groß:größer klein:kleiner alt:älter jung:jünger schnell:schneller gut:besser stark:stärker schön:schöner reich:reicher",
);
const persons = "(?:ich|du|er|sie|es|wir|ihr|Sie)";
const beForms =
  "(?:Ich bin|Du bist|(?:Er|Sie|Es) ist|(?:Wir|Sie) sind|Ihr seid)";
const people = "Mann|Bruder|Vater|Lehrer|Freund|Arzt|Sohn|Chef|Nachbar";
const fearDative: Readonly<Record<string, string>> = {
  Hunde: "Hunden",
  Tiere: "Tieren",
  Fehler: "Fehlern",
  Katzen: "Katzen",
  Spinnen: "Spinnen",
  Schlangen: "Schlangen",
  Prüfungen: "Prüfungen",
  "die Prüfung": "der Prüfung",
  "die Zukunft": "der Zukunft",
  "den Hund": "dem Hund",
};
const without = table(
  "Zeit:keine Geld:kein Hunger:keinen Durst:keinen Lust:keine Angst:keine",
);

export const everydayGerman: Rule[] = [
  [
    /^(?:Ich bin|Du bist|Er ist|Sie ist|Wir sind|Ihr seid|Sie sind) (?:gestern |heute |schon |gerade )?(?:nach Hause |zur Schule |zur Arbeit |ins Kino |spazieren )?(gegangt)$/u,
    "DE_GEHEN_PARTICIPLE",
    "Das Partizip II von gehen heißt gegangen.",
    () => "gegangen",
  ],
  [
    /^(?:Ich möchte|Du möchtest|Er möchte|Sie möchte|Wir möchten|Sie möchten|Ich muss|Wir müssen) (?:heute |morgen |gerne? )?(ein)(?= (?:neuen |freien |früheren )?Termin (?:vereinbaren|buchen|absagen|verschieben|ausmachen|finden|bestätigen)$)/u,
    "DE_TERMIN_ACC",
    "Termin ist maskulin und steht hier als direktes Objekt im Akkusativ. Verwende einen.",
    () => "einen",
  ],
  [
    /^(?:Ich interessiere mich|Du interessierst dich|(?:Er|Sie) interessiert sich|Wir interessieren uns|Sie interessieren sich) (?:sehr )?für die (deutschen|englischen|französischen|italienischen|spanischen|persischen|arabischen|türkischen)(?= Sprache$)/u,
    "DE_LANGUAGE_ENDING",
    "Nach für die steht Sprache im Akkusativ Singular. Das Adjektiv endet auf -e.",
    (word) => word.slice(0, -1),
  ],
  [
    /^(?:Ich kaufe(?: mir)?|Du kaufst(?: dir)?|(?:Er|Sie) kauft(?: sich)?|Wir kaufen(?: uns)?|Sie kaufen(?: sich)?) (einen)(?= (?:neues|gebrauchtes|kleines|großes|gutes|altes|teures|günstiges) (?:Fahrrad|Auto|Buch|Handy|Haus|Geschenk|Ticket|Gerät)$)/u,
    "DE_NEUTER_ACC",
    "Bei einem sächlichen direkten Objekt lautet der Artikel ein. Das Adjektiv behält die Endung -es.",
    () => "ein",
  ],
  [
    /^Ich (?:muss|will|soll|kann|darf|möchte) (?:heute |morgen |übermorgen |jeden Tag )?(?:sehr |so |nicht )?(?:früh |spät |früher |später )?(aufstehe|aufwache|anfange|losgehe|einkaufe|abfahre|anrufe)$/u,
    "DE_MODAL_BASE",
    "Nach dem Modalverb steht der vollständige Infinitiv mit dem Präfix am Satzende.",
    (word) => word + "n",
  ],
  [
    // The following accusative or content clause excludes an inverted
    // reading such as "Die Ergebnisse der Studie zeigt eine Grafik".
    /^Die (?:Ergebnisse|Resultate|Daten|Befunde) (?:der|dieser|unserer) (?:Studie|Analyse|Untersuchung|Umfrage) (zeigt|belegt|bestätigt)(?= (?:den|einen) (?:deutlichen |klaren |signifikanten |starken )?(?:Unterschied|Zusammenhang|Effekt|Anstieg|Trend|Einfluss)$| eine (?:klare|deutliche) Tendenz$|, dass )/u,
    "DE_RESEARCH_PLURAL",
    "Das Subjekt vor dem Genitivattribut steht im Plural. Die Verbform richtet sich nach diesem Subjekt.",
    lookup(table("zeigt:zeigen belegt:belegen bestätigt:bestätigen")),
  ],
  [
    /^(?:Ich habe|Du hast|Er hat|Sie hat|Wir haben|Ihr habt|Sie haben) (?:heute |morgen |leider )?(?:keine |wenig |genug |viel )?(Zeit)(?= um (?:in Ruhe |etwas |selbst |gemeinsam )?zu (?:kochen|essen|schlafen|lernen|arbeiten|lesen|schreiben|üben|spielen|reisen)$)/u,
    "DE_UM_ZU_COMMA",
    "Trenne die Infinitivgruppe mit um … zu durch ein Komma ab.",
    () => "Zeit,",
  ],
  [
    rx(
      `^(?:Ich|Er|Es|Wir|Du) (bin|ist|sind|bist)(?= (?:gestern |heute |schon |gerade )?${participleObject}$)`,
    ),
    "DE_HAVE_PERFECT",
    "Dieses Verb mit direktem Objekt bildet das Perfekt mit haben.",
    (_, match) => haben[match[0].split(" ")[0]!],
  ],
  [
    /^(?:Ich (?:möchte|will|kann|muss)|(?:Er|Sie) (?:möchte|will|kann|muss)|Wir (?:möchten|wollen|können|müssen)|Du (?:möchtest|willst|kannst|musst)) (trinken (?:Wasser|Kaffee|Tee|Milch|Saft)|essen (?:Brot|Reis|Pizza|Fleisch|Obst)|lernen (?:Deutsch|Englisch|Mathematik)|lesen (?:ein|das) Buch|spielen (?:Fußball|Tennis|Schach|Gitarre|Klavier))$/u,
    "DE_MODAL_LAST",
    "Mit einem Modalverb steht der Infinitiv am Satzende, nach dem Objekt.",
    (phrase) => phrase.replace(/^(\S+) (.+)$/u, "$2 $1"),
  ],
  [
    rx(`^Du (${any(du)})(?= |$)`),
    "DE_VOWEL_CHANGE",
    "Dieses starke Verb wechselt mit du und er, sie, es den Stammvokal.",
    lookup(du),
  ],
  [
    rx(`^Er (${any(er)})(?= |$)`),
    "DE_VOWEL_CHANGE",
    "Dieses starke Verb wechselt mit du und er, sie, es den Stammvokal.",
    lookup(er),
  ],
  [
    // Motion verbs take the accusative here, wohnen always states a place.
    /^(?:Ich wohne|(?:Er|Sie) wohnt|(?:Wir|Sie) wohnen|Du wohnst) (?:jetzt |noch |heute )?in (ein|eine|einen|das|die|den)(?= (?:(?:kleine|große|neue)[nms]? )?(?:Wohnung|Stadt|Haus|Dorf|Zimmer|Hotel)$)/u,
    "DE_PLACE_DATIVE",
    "Wohnen nennt einen Ort. Auf die Frage „wo?“ steht nach in der Dativ.",
    (word, match) => {
      const rest = match.input!.slice(match[0].length + 1);
      // The adjective ending would also change; leave that to the learner.
      if (rest.includes(" ")) return;
      const female = /^(?:Wohnung|Stadt)$/u.test(rest);
      return word.startsWith("ein")
        ? female
          ? "einer"
          : "einem"
        : female
          ? "der"
          : "dem";
    },
  ],
  [
    rx(`^Das ist (ein)(?= (?:sehr )?[a-zäöüß]+e (?:${any(feminine)})(?: |$))`),
    "DE_NOUN_GENDER_CASE",
    "Dieses Nomen ist feminin. Der unbestimmte Artikel heißt im Nominativ eine.",
    () => "eine",
  ],
  [
    /^(?:Ich (?:sehe|kenne|suche|habe|kaufe|brauche)|Wir (?:sehen|kennen|suchen|haben|kaufen|brauchen)|Er (?:sieht|kennt|sucht|hat|kauft|braucht)) (der)(?= (?:Mann|Hund|Freund|Bruder|Lehrer|Arzt|Film|Computer|Schlüssel|Tisch|Zug|Bus|Fehler)$)/u,
    "DE_OBJECT_ACC",
    "Das direkte Objekt steht hier im Akkusativ. Der maskuline Artikel heißt den.",
    () => "den",
  ],
  [
    /^(?:Ich habe|(?:Er|Sie) hat|Wir haben|Du hast) (?:heute |leider )?(?:keine |wenig |viel |nicht viel )?Zeit (für (?:lernen|lesen|schreiben|kochen|schlafen|arbeiten|üben))$/u,
    "DE_TIME_TO",
    "Nach Zeit steht zum mit dem großgeschriebenen Infinitiv.",
    (phrase) => "zum " + phrase[4]!.toUpperCase() + phrase.slice(5),
  ],
  [
    // An object may come first ("Die Kinder kennt er"). These intransitive
    // clauses end without a second participant.
    /^(?:Die|Meine|Deine|Unsere) (?:Eltern|Kinder|Freunde|Studenten|Leute|Geschwister) (wohnt(?= (?:in \p{Lu}\p{L}+|hier|zusammen)$)|spielt(?= (?:im (?:Garten|Park|Haus|Hof)|draußen|zusammen)$)|geht(?= (?:nach Hause|zur Schule|in die Schule|ins Kino|spazieren)$)|kommt(?= (?:aus \p{Lu}\p{L}+|nach Hause|heute|morgen|später)$)|arbeitet(?= (?:in \p{Lu}\p{L}+|hier|viel|zusammen)$)|ist(?= (?:sehr )?(?:nett|müde|alt|jung|krank|hier|freundlich|glücklich)$))/u,
    "DE_PLURAL_AGREEMENT",
    "Das Subjekt steht im Plural. Das Verb steht deshalb in der dritten Person Plural.",
    lookup(
      table(
        "wohnt:wohnen spielt:spielen geht:gehen kommt:kommen arbeitet:arbeiten ist:sind",
      ),
    ),
  ],
  [
    /^(?:Ich danke|Wir danken) (dich|ihn|Sie)(?= (?:sehr|für [^,]+)$|$)/u,
    "DE_DATIVE_VERB",
    "Dieses Verb verlangt den Dativ.",
    lookup(table("dich:dir ihn:ihm Sie:Ihnen")),
  ],
  [
    /^(?:Der|Die|Das|Dein|Deine|Euer|Eure) \p{Lu}\p{L}+ (?:gefällt|gefallen|gehört|gehören|schmeckt|schmecken) (mich|dich)(?= (?:sehr|gut|nicht|sehr gut|gar nicht)$|$)/u,
    "DE_DATIVE_VERB",
    "Dieses Verb verlangt den Dativ.",
    lookup(table("mich:mir dich:dir")),
  ],
  [
    // "Er fragt mir Löcher in den Bauch" is an idiom with a second object.
    /^(?:Ich frage|(?:Er|Sie) fragt|Wir fragen|Du fragst) (mir|dir|ihm)(?=$| nach |, (?:ob|wann|wo|warum|was|wie) )/u,
    "DE_ACCUSATIVE_VERB",
    "Fragen verlangt die Person im Akkusativ.",
    lookup(table("mir:mich dir:dich ihm:ihn")),
  ],
  [
    // "Mehr groß als breit" compares two qualities and is correct.
    rx(`^${beForms} (mehr (?:${any(compared)}))(?= als ${persons}$)`),
    "DE_COMPARATIVE",
    "Der Komparativ wird mit der Endung -er gebildet, nicht mit mehr.",
    (phrase) => compared[phrase.slice(5)],
  ],
  [
    rx(
      `^${beForms} (?:viel |etwas )?(?:${[...new Set(Object.values(compared))].join("|")}) (wie)(?= ${persons}$)`,
    ),
    "DE_COMPARE_ALS",
    "Nach einem Komparativ steht in der Standardsprache als. Wie gehört zu so … wie.",
    () => "als",
  ],
  [
    // A feminine dative can open a clause ("Der Frau ist kalt"), so der is
    // only replaced before neuter nouns.
    rx(`^(Der|Die)(?= (?:${any(neuter)}) (?:ist|war)${predicate})`),
    "DE_ARTICLE_GENDER",
    "Der Artikel richtet sich nach dem Genus des Nomens. Lerne Nomen und Artikel zusammen.",
    () => "Das",
  ],
  [
    rx(`^(Das|Die)(?= (?:${any(masculine)}) (?:ist|war)${predicate})`),
    "DE_ARTICLE_GENDER",
    "Der Artikel richtet sich nach dem Genus des Nomens. Lerne Nomen und Artikel zusammen.",
    () => "Der",
  ],
  [
    rx(`^(Das)(?= (?:${any(feminine)}) (?:ist|war)${predicate})`),
    "DE_ARTICLE_GENDER",
    "Der Artikel richtet sich nach dem Genus des Nomens. Lerne Nomen und Artikel zusammen.",
    () => "Die",
  ],
  [
    rx(
      `^(?:Ich habe|(?:Er|Sie) hat|(?:Wir|Sie) haben|Du hast) (?:heute |leider |jetzt )?(nicht (?:${any(without)}))$`,
    ),
    "DE_KEIN",
    "Ein Nomen ohne Artikel wird mit kein verneint.",
    (phrase) => {
      const noun = phrase.slice(6);
      return `${without[noun]} ${noun}`;
    },
  ],
  [
    rx(
      `^(?:${beForms}|(?:Mein|Dein|Sein|Ihr|Unser) (?:Bruder|Sohn|Vater|Freund|Kind) ist|(?:Meine|Deine|Seine|Ihre|Unsere) (?:Schwester|Tochter|Mutter|Freundin) ist) (?:erst |schon |fast )?\\p{N}{1,3} (Jahre)$`,
    ),
    "DE_AGE",
    "Die vollständige Altersangabe lautet Jahre alt. In der Umgangssprache fällt alt manchmal weg.",
    () => "Jahre alt",
  ],
  [
    rx(
      `^(?:Ich habe|(?:Er|Sie) hat|(?:Wir|Sie) haben|Du hast) (?:große |keine |viel )?Angst (für (?:${Object.keys(fearDative).join("|")}))$`,
    ),
    "DE_FEAR_VOR",
    "Angst steht mit vor und dem Dativ, wenn du nennst, was dir Angst macht.",
    (phrase) => "vor " + fearDative[phrase.slice(4)],
  ],
  [
    /^(?:Ich (?=versuche )|(?:Er|Sie) (?=versucht )|(?:Wir|Sie) (?=versuchen )|Du (?=versuchst ))(versuch(?:e|t|en|st) zu (?:lernen? (?:Deutsch|Englisch)|finden? (?:Arbeit|eine Wohnung|einen Job)|lesen? (?:ein|das) Buch|spielen? (?:Fußball|Tennis|Schach|Gitarre|Klavier)|schreiben? einen (?:Brief|Text|Bericht)))$/u,
    "DE_ZU_INFINITIVE",
    "In der Infinitivgruppe steht zu mit dem Infinitiv am Ende, nach dem Objekt.",
    (phrase) => {
      const [main, , verb, ...object] = phrase.split(" ");
      return `${main}, ${object.join(" ")} zu ${verb!.replace(/n$/u, "")}n`;
    },
  ],
  [
    /^(?:Ich (?=will|möchte|glaube|denke|weiß|hoffe|finde|sage)|(?:Er|Sie) (?=will|möchte|glaubt|denkt|weiß|hofft|findet|sagt)|(?:Wir|Sie) (?=wollen|möchten|glauben|denken|wissen|hoffen|finden|sagen))(\p{Ll}+)(?= dass (?:ich|du|er|sie|es|wir|ihr|Sie|das|die|der) )/u,
    "DE_COMMA_DASS",
    "Vor einem Nebensatz mit dass steht ein Komma.",
    (word) => word + ",",
  ],
  [
    // "Teil an dem Kurs" is a possible emphatic order; only the wrong case
    // after an is corrected, together with the separated prefix.
    /^(?:Ich nehme|(?:Er|Sie) nimmt|(?:Wir|Sie) nehmen|Du nimmst) (teil an (?:den (?:Kurs|Test|Workshop|Unterricht)|das (?:Seminar|Treffen|Projekt|Spiel)|die (?:Konferenz|Prüfung|Vorlesung|Besprechung|Sitzung)))$/u,
    "DE_TEILNEHMEN",
    "Teilnehmen ist trennbar und steht mit an und dem Dativ. Der Verbteil teil kommt ans Satzende.",
    (phrase) => {
      const [, , article, noun] = phrase.split(" ");
      return `an ${article === "die" ? "der" : "dem"} ${noun} teil`;
    },
  ],
  [
    rx(
      `^(?:Ich (?:gebe|zeige|schicke|bringe)|(?:Er|Sie) (?:gibt|zeigt|schickt|bringt)|(?:Wir|Sie) (?:geben|zeigen|schicken|bringen)) (der|den)(?= (?:${people}) (?:das|den|die|ein|eine|einen) \\p{Lu}\\p{L}+$)`,
    ),
    "DE_RECIPIENT_DATIVE",
    "Die Person, die etwas bekommt, steht im Dativ. Der maskuline Artikel heißt dem.",
    () => "dem",
  ],
  [
    rx(
      `^(?:Ich helfe|(?:Er|Sie) hilft|(?:Wir|Sie) helfen|Du hilfst) (der|den)(?= (?:${people})$)`,
    ),
    "DE_DATIVE_VERB",
    "Dieses Verb verlangt den Dativ.",
    () => "dem",
  ],
  [
    /^(?:Ich antworte|(?:Er|Sie) antwortet|(?:Wir|Sie) antworten|Du antwortest) (mich|dich|ihn)(?=$| (?:nicht|sofort|später|morgen|heute|immer|nie)$)/u,
    "DE_DATIVE_VERB",
    "Dieses Verb verlangt den Dativ.",
    lookup(table("mich:mir dich:dir ihn:ihm")),
  ],
  [
    /^(?:Ich komme|(?:Er|Sie) kommt|(?:Wir|Sie|(?:Meine|Unsere) (?:Eltern|Freunde)) kommen|Du kommst) aus (d(?:er|en|as|ie)(?= (?:Iran|Irak|Libanon|Jemen|Sudan)$)|d(?:ie|em|as|en)(?= (?:Türkei|Schweiz|Ukraine|Slowakei|Mongolei)$))/u,
    "DE_COUNTRY_DATIVE",
    "Nach aus steht der Dativ: aus dem bei maskulinen und aus der bei femininen Ländernamen.",
    (_, match) =>
      /(?:Iran|Irak|Libanon|Jemen|Sudan)$/u.test(match.input!) ? "dem" : "der",
  ],
];

export const everydayPersian: Readonly<Record<string, string>> = {
  EN_PLURAL_HEAD:
    "فاعل پیش از of آمده و جمع است. در زمان حال ساده، فعل این فاعل را بدون s بنویس.",
  EN_ONE_OF_VERB:
    "در ساختار one of، فاعل اصلی one است. فعل زمان حال را برای یک نفر صرف کن.",
  DE_GEHEN_PARTICIPLE:
    "شکل سوم فعل gehen بی‌قاعده است. برای گذشتهٔ نقلی از gegangen استفاده کن.",
  DE_TERMIN_ACC:
    "واژهٔ Termin مذکر است و اینجا مفعول مستقیم است. در حالت آکوزاتیو einen بنویس.",
  DE_LANGUAGE_ENDING:
    "واژهٔ Sprache مؤنث و مفرد است. در این عبارت، صفت بعد از die با e تمام می‌شود.",
  DE_NEUTER_ACC:
    "اسم خنثی این جمله مفعول مستقیم است. حرف تعریف را ein بنویس و پسوند es صفت را نگه دار.",
  DE_RESEARCH_PLURAL:
    "فاعل جمله پیش از عبارت ملکی آمده و جمع است. فعل را با آن هماهنگ کن.",
  DE_UM_ZU_COMMA:
    "پیش از عبارت هدف که با um شروع می‌شود و مصدر با zu دارد، ویرگول بگذار.",
  EN_WANT_OBJECT:
    "بعد از want جملهٔ that نمی‌آید. اول شخص را بیاور و بعد to و شکل پایهٔ فعل را بنویس.",
  EN_THERE_PLURAL:
    "بعد از many و several اسم جمع می‌آید، پس از there are یا there were استفاده کن.",
  EN_MASS_NOUN:
    "این اسم در این معنی غیرقابل‌شمارش است. s جمع نمی‌گیرد و فعلش مفرد است.",
  EN_IF_PRESENT:
    "در شرط واقعی، بعد از if زمان حال ساده بیاور. will فقط در بخش نتیجه می‌آید.",
  EN_DOUBLE_COMPARATIVE:
    "پسوند er خودش معنی «تر» دارد. more را همراه آن نیاور.",
  EN_NOUN_AGREEMENT:
    "فعل را با مفرد یا جمع بودن فاعل هماهنگ کن: برای یک نفر یا یک چیز is، was و has، برای جمع are، were و have.",
  EN_EVERY_SINGULAR: "بعد از every و each اسم مفرد می‌آید.",
  EN_ARRIVE_AT:
    "برای رسیدن به ساختمان یا ایستگاه arrive at بگو. «به» در فارسی اینجا to نمی‌شود.",
  EN_THESE: "پیش از اسم جمع، this به these تبدیل می‌شود.",
  EN_ONE_OF: "one of یعنی یکی از چند مورد، پس اسم بعد از آن جمع است.",
  EN_FINISHED_TIME:
    "yesterday و last year زمان تمام‌شده را نشان می‌دهند، پس به‌جای حال کامل از گذشتهٔ ساده استفاده کن.",
  EN_GOOD_AT:
    "برای درس یا مهارت معمولاً good at می‌گویند. بعضی گویشوران good in را هم به کار می‌برند.",
  EN_INSTITUTION:
    "وقتی نهاد را یک واحد در نظر می‌گیری، معمولاً has می‌آید. در انگلیسی بریتانیایی اگر منظور اعضای آن باشد، have هم ممکن است.",
  EN_PEOPLE_PLURAL:
    "people جمع است، پس با are یا were می‌آید، هرچند در فارسی «مردم» گاهی فعل مفرد می‌گیرد.",
  DE_AGE:
    "شکل کامل بیان سن Jahre alt است. در گفتار غیررسمی گاهی alt حذف می‌شود.",
  DE_FEAR_VOR:
    "برای چیزی که از آن می‌ترسی Angst vor بگو. بعد از vor اینجا حالت داتیو می‌آید.",
  DE_ZU_INFINITIVE:
    "در این ساخت اول مفعول می‌آید و zu همراه مصدر در پایان می‌نشیند.",
  DE_COMMA_DASS: "پیش از جملهٔ وابسته با dass ویرگول بگذار.",
  DE_TEILNEHMEN:
    "teilnehmen جداشدنی است و با an و داتیو می‌آید. teil را به پایان جمله ببر.",
  DE_RECIPIENT_DATIVE:
    "کسی که چیزی را می‌گیرد در حالت داتیو است. حرف تعریف مذکر اینجا dem می‌شود.",
  DE_COUNTRY_DATIVE:
    "بعد از aus داتیو می‌آید: برای کشورهای مذکر aus dem و برای کشورهای مؤنث aus der.",
  DE_MODAL_LAST:
    "با فعل وجهی، فعل اصلی به شکل مصدر در پایان جمله و بعد از مفعول می‌آید.",
  DE_VOWEL_CHANGE:
    "واکهٔ ریشهٔ این فعل قوی با du و er، sie، es تغییر می‌کند. این شکل را جدا حفظ کن.",
  DE_PLACE_DATIVE:
    "wohnen مکان را نشان می‌دهد. در جواب «کجا؟» (wo) بعد از in حالت داتیو می‌آید.",
  DE_TIME_TO: "بعد از Zeit از zum استفاده کن و مصدر را با حرف بزرگ بنویس.",
  DE_PLURAL_AGREEMENT: "فاعل جمع است، پس فعل را در سوم‌شخص جمع صرف کن.",
  DE_DATIVE_VERB:
    "این فعل در آلمانی داتیو می‌گیرد، مثل mir و dir، حتی اگر در فارسی «را» به ذهن بیاید.",
  DE_ACCUSATIVE_VERB:
    "در فارسی «از کسی» می‌پرسیم، ولی fragen شخص را در حالت آکوزاتیو می‌گیرد: mich، dich، ihn.",
  DE_COMPARATIVE:
    "صفت برتر در آلمانی با پسوند er ساخته می‌شود، نه با mehr. بعضی صفت‌ها اوملاوت هم می‌گیرند.",
  DE_COMPARE_ALS:
    "بعد از صفت برتر als بیاور. wie برای برابری است: so groß wie.",
  DE_ARTICLE_GENDER:
    "حرف تعریف به جنس اسم بستگی دارد. هر اسم را همراه der، die یا das یاد بگیر.",
  DE_KEIN:
    "برای منفی کردن اسمِ بدون حرف تعریف از kein استفاده کن. پایانه‌اش به جنس اسم و حالت بستگی دارد.",
};

export const everydayExamples: Readonly<Record<string, string>> = {
  EN_PLURAL_HEAD: "The findings of this review show a clear trend.",
  EN_ONE_OF_VERB: "One of our teachers works in London.",
  DE_GEHEN_PARTICIPLE: "Wir sind nach Hause gegangen.",
  DE_TERMIN_ACC: "Ich möchte einen Termin buchen.",
  DE_LANGUAGE_ENDING: "Ich interessiere mich für die spanische Sprache.",
  DE_NEUTER_ACC: "Ich kaufe ein neues Buch.",
  DE_RESEARCH_PLURAL: "Die Ergebnisse der Untersuchung zeigen einen Effekt.",
  DE_UM_ZU_COMMA: "Wir haben Zeit, um zu üben.",
  EN_WANT_OBJECT: "She wants me to call her.",
  EN_THERE_PLURAL: "There are several reasons.",
  EN_MASS_NOUN: "The information is correct.",
  EN_IF_PRESENT: "If we finish early, we will call you.",
  EN_DOUBLE_COMPARATIVE: "This train is faster than the bus.",
  EN_NOUN_AGREEMENT: "The method is new. The methods are new.",
  EN_EVERY_SINGULAR: "Every lesson has a goal.",
  EN_ARRIVE_AT: "They arrived at the airport.",
  EN_THESE: "These books are new.",
  EN_ONE_OF: "One of my colleagues lives here.",
  EN_FINISHED_TIME: "We went to Paris last summer.",
  EN_GOOD_AT: "She is good at chess.",
  EN_INSTITUTION: "The school has a garden.",
  EN_PEOPLE_PLURAL: "People are helpful here.",
  DE_AGE: "Meine Schwester ist 12 Jahre alt.",
  DE_FEAR_VOR: "Er hat Angst vor Spinnen.",
  DE_ZU_INFINITIVE: "Wir versuchen, einen Brief zu schreiben.",
  DE_COMMA_DASS: "Ich hoffe, dass es dir gut geht.",
  DE_TEILNEHMEN: "Sie nimmt an der Konferenz teil.",
  DE_RECIPIENT_DATIVE: "Ich zeige dem Arzt den Brief.",
  DE_COUNTRY_DATIVE: "Er kommt aus dem Irak. Sie kommt aus der Schweiz.",
  DE_MODAL_LAST: "Wir wollen heute Tee trinken.",
  DE_VOWEL_CHANGE: "Du liest viel. Er fährt nach Hause.",
  DE_PLACE_DATIVE: "Sie wohnt in einem Haus.",
  DE_TIME_TO: "Ich habe Zeit zum Lesen.",
  DE_PLURAL_AGREEMENT: "Meine Freunde kommen morgen.",
  DE_DATIVE_VERB: "Der Film gefällt mir. Ich danke dir.",
  DE_ACCUSATIVE_VERB: "Ich frage dich nach dem Weg.",
  DE_COMPARATIVE: "Er ist schneller als ich.",
  DE_COMPARE_ALS: "Sie ist jünger als er. Sie ist so groß wie er.",
  DE_ARTICLE_GENDER: "Das Buch ist neu. Der Tisch ist alt.",
  DE_KEIN: "Ich habe kein Geld und keine Zeit.",
};
