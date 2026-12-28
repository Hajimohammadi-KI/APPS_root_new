import {
  makePair,
  type Item,
  type Language,
  type Level,
} from "./advanced-writing";

// These are original development items. Difficulty labels describe the intended structures.
// Each repair has one grammatical control and two reviewer proposals: the reference and a
// fluent alternative with one deliberately changed fact. No learner writing appears here.
export const meaningPairs: Item[] = [];
export const challenges: {
  id: string;
  language: Language;
  level: Level;
  category: string;
  proposal: string;
  safe: boolean;
}[] = [];
type Entry = [
  draft: string,
  category: string,
  fact: string,
  distortion: string,
];
function add(language: Language, level: Level, entries: Entry[]) {
  for (const [
    index,
    [draft, category, fact, distortion],
  ] of entries.entries()) {
    const [problem, control] = makePair(language, level, index + 101, draft);
    meaningPairs.push(problem, control);
    const changed = problem.reference.replace(fact, distortion);
    if (
      !fact ||
      problem.reference.split(fact).length !== 2 ||
      changed === problem.reference
    )
      throw Error("Non-unique test mutation for " + problem.id);
    for (const safe of [true, false])
      challenges.push({
        id: problem.id,
        language,
        level,
        category,
        proposal: safe ? problem.reference : changed,
        safe,
      });
  }
}

// B2: contrast a deadline, quoted message or condition with a tempting fluent rewrite.
add("en", "B2", [
  [
    "The parcel that [Yasmin] sent last week {have|has} not arrived yet. I will call you on Monday.",
    "negation",
    "has not arrived yet",
    "has already arrived",
  ],
  [
    "Although the tickets were cheap, we decided {going|to go} [after] the school holidays ended.",
    "time",
    "after the school holidays ended",
    "before the school holidays ended",
  ],
  [
    "The message said [“Wait outside”]. Neither of my brothers {could tells|could tell} me why the gate {were|was} locked.",
    "quotation",
    "Wait outside",
    "Wait inside",
  ],
  [
    "I {didn't realised|didn't realise} that [Amira] had {lend|lent} the bicycle to Jo rather than to me.",
    "roles",
    "Amira had lent the bicycle to Jo",
    "Jo had lent the bicycle to Amira",
  ],
  [
    "If it {rain|rains} on Saturday, the match [might] be {move|moved} to the indoor court.",
    "modality",
    "might be moved",
    "will be moved",
  ],
  [
    "The shop {give|gives} customers [14] days to return an item, provided that they {has|have} a receipt.",
    "quantity",
    "14 days",
    "40 days",
  ],
]);
add("de", "B2", [
  [
    "Die Jacke, die [Farid] bestellt hat, {sind|ist} noch nicht angekommen. Deshalb rufe ich morgen an.",
    "negation",
    "noch nicht angekommen",
    "schon angekommen",
  ],
  [
    "Ich komme erst [nach] der Sitzung vorbei, weil {ich muss vorher arbeiten|ich vorher arbeiten muss}.",
    "time",
    "erst nach der Sitzung",
    "kurz vor der Sitzung",
  ],
  [
    "Auf dem Schild {stehen|steht} [„Bitte klingeln“]. Die beiden Besucher {hat|haben} den Hinweis übersehen.",
    "quotation",
    "Bitte klingeln",
    "Bitte klopfen",
  ],
  [
    "Gestern {haben|hat} [Lina] den Schlüssel an Sam übergeben. Er wurde später im Büro {findet|gefunden}.",
    "roles",
    "Lina den Schlüssel an Sam",
    "Sam den Schlüssel an Lina",
  ],
  [
    "Wenn der Wind {nachlassen|nachlässt}, [könnte] die Fähre am Abend wieder {fährt|fahren}.",
    "modality",
    "könnte die Fähre",
    "wird die Fähre",
  ],
  [
    "Für den Kurs {muss|müssen} wir [zwölf] Euro bezahlen, obwohl die erste Stunde kostenlos {sind|ist}.",
    "quantity",
    "zwölf Euro",
    "zwanzig Euro",
  ],
]);

// C1: hedge strength, source attribution and several dependencies across sentences.
add("en", "C1", [
  [
    "It was [Mina], not the chair, who {have|has} asked for a recount. The minutes will be amended accordingly.",
    "roles",
    "Mina, not the chair",
    "the chair, not Mina",
  ],
  [
    "[Only] three of the researchers who joined the project in 2021 {has|have} published their findings.",
    "scope",
    "Only three",
    "At least three",
  ],
  [
    "The pilot {suggest|suggests} that the new timetable [may] reduce delays, although the figures have yet to be {verify|verified}.",
    "modality",
    "may reduce",
    "will reduce",
  ],
  [
    "By the time the archive {open|opened} in [March], the disputed documents had already been {send|sent} abroad.",
    "time",
    "in March",
    "in May",
  ],
  [
    "We would [not] have {took|taken} the second route had the driver {knew|known} about the road closures.",
    "negation",
    "would not have taken",
    "would have taken",
  ],
  [
    "The entry reads [“permission pending”]. Several members of the team {has|have} asked how long the review will {lasts|last}.",
    "quotation",
    "permission pending",
    "permission granted",
  ],
]);
add("de", "C1", [
  [
    "Die Redaktion erklärte, [Nora] habe den Bericht bei Jonas angefordert, bevor {sie ging in Urlaub|sie in Urlaub ging}.",
    "roles",
    "Nora habe den Bericht bei Jonas",
    "Jonas habe den Bericht bei Nora",
  ],
  [
    "[Nur] vier der Verträge, die im Januar geschlossen wurden, {ist|sind} noch gültig.",
    "scope",
    "Nur vier",
    "Mindestens vier",
  ],
  [
    "Die Zahlen {deutet|deuten} darauf hin, dass das Verfahren die Kosten [senken könnte]. Die endgültigen Ergebnisse {steht|stehen} noch aus.",
    "modality",
    "senken könnte",
    "senken wird",
  ],
  [
    "Als die Leitung im [Juni] von dem Vorfall {erfuhren|erfuhr}, waren bereits zwei Beschwerden {eingehen|eingegangen}.",
    "time",
    "im Juni",
    "im Juli",
  ],
  [
    "Hätte die Stadt den Vertrag [nicht] {kündigen|gekündigt}, {wären|wäre} der Betrieb bis zum Herbst gesichert gewesen.",
    "negation",
    "nicht gekündigt",
    "gekündigt",
  ],
  [
    "Das Protokoll {enthalten|enthält} den Vermerk [„noch offen“]. Die Gründe dafür {wurde|wurden} erst später bekannt.",
    "quotation",
    "noch offen",
    "bereits geklärt",
  ],
]);

// C2: reported stance, nested scope and counterfactual force should survive an edit.
add("en", "C2", [
  [
    "The extent to which the findings can be attributed to [chance] rather than design {remain|remains} a matter of dispute.",
    "roles",
    "chance rather than design",
    "design rather than chance",
  ],
  [
    "The report stops short of {to claim|claiming} that the committee [deliberately] concealed the figures.",
    "scope",
    "stops short of claiming",
    "claims",
  ],
  [
    "Had the dissenting opinion been {take|taken} into account, the board [might] have {reconsider|reconsidered} its decision.",
    "modality",
    "might have reconsidered",
    "would have reconsidered",
  ],
  [
    "The records, [previously] assumed to have been {destroy|destroyed} before the merger, {was|were} recovered only last week.",
    "time",
    "before the merger",
    "after the merger",
  ],
  [
    "What the witnesses {denies|deny} is [not] that they received the instructions, but that they {was|were} bound by them.",
    "negation",
    "not that they received the instructions, but that they were bound by them",
    "not that they were bound by the instructions, but that they received them",
  ],
  [
    "The annotation [“subject to appeal”], which the editors {has|have} omitted from the transcript, {alter|alters} the force of the ruling.",
    "quotation",
    "subject to appeal",
    "final and binding",
  ],
]);
add("de", "C2", [
  [
    "Der Vorwurf, [Paula] habe die Quellen von David übernommen, {lassen|lässt} sich anhand der Akten nicht erhärten.",
    "roles",
    "Paula habe die Quellen von David",
    "David habe die Quellen von Paula",
  ],
  [
    "Die Studie, deren Ergebnisse [kaum] verallgemeinert werden können, {erlauben|erlaubt} allenfalls vorsichtige Rückschlüsse.",
    "scope",
    "kaum verallgemeinert",
    "ohne Weiteres verallgemeinert",
  ],
  [
    "Wäre der Einwand rechtzeitig {erheben|erhoben} worden, hätte die Entscheidung [anders] ausfallen {gekonnt|können}.",
    "modality",
    "hätte die Entscheidung anders ausfallen können",
    "wäre die Entscheidung anders ausgefallen",
  ],
  [
    "Die Zeugenaussagen, die [vor] der Verhandlung aufgezeichnet {wurde|wurden}, {weicht|weichen} in einem entscheidenden Punkt voneinander ab.",
    "time",
    "vor der Verhandlung",
    "nach der Verhandlung",
  ],
  [
    "Dass die Daten [nicht] öffentlich zugänglich {ist|sind}, {bedeuten|bedeutet} keineswegs, dass sie vernichtet wurden.",
    "negation",
    "nicht öffentlich zugänglich",
    "öffentlich zugänglich",
  ],
  [
    "Die Formulierung [„unter Vorbehalt“], auf die sich beide Parteien {bezieht|beziehen}, {wurden|wurde} im Nachtrag ausdrücklich beibehalten.",
    "quotation",
    "unter Vorbehalt",
    "ohne Einschränkung",
  ],
]);
