import { makePair, type Language, type Level } from "./advanced-writing";

// Original diagnostic examples only. Per block the first five have one faulty span,
// the last five have two or more. Brackets preserve a fact, a name or the force of a claim.
// Level tags describe the intended challenge and have not been independently certified.
function group(lang: Language, level: Level, lines: string[]) {
  return lines.flatMap((line, index) => makePair(lang, level, index + 1, line));
}
export const sample = [
  // English B2: everyday explanations, reported plans and conditions.
  ...group("en", "B2", [
    "The keys that [Amir] left in the kitchen {was|were} still on the table when I got home.",
    "I look forward to {hear|hearing} how your interview in [Leeds] went.",
    "Could you tell me {where does the bus stop|where the bus stops} after [six] in the evening?",
    "We had to cancel the picnic because [neither] of us had {bringed|brought} a raincoat.",
    "The hotel was full, so [Lena] suggested {to book|booking} a room across the street.",
    "I have {knew|known} [Omar] since we {meet|met} at a conference last spring.",
    "Even though [Noor] {doesn't likes|doesn't like} heights, she agreed {climbing|to climb} the tower with me.",
    "We {didn't knew|didn't know} that the tickets for [Friday] had already been {sell|sold}.",
    "The information you sent me {were|was} useful, but I still need {an advice|some advice} about the train to [York].",
    "If the train {arrive|arrives} on time, we will {reaches|reach} the theatre before [seven].",
  ]),
  // English C1: inversion, embedded agreement, hedging and unreal past events.
  ...group("en", "C1", [
    "Only after the second inspection {the engineers realised|did the engineers realise} that the bridge in [Dover] was unsafe.",
    "The number of applications that [Maya] received this year {have|has} exceeded our initial estimate.",
    "Had we been told about the delay, we would [not] have {chose|chosen} that supplier.",
    "The proposal, along with the objections raised by [Dr Malik], {remain|remains} under review.",
    "Despite {to have|having} access to the full archive, [Eva] could not verify the date.",
    "The evidence {suggest|suggests} that the drop in sales [may] have been {cause|caused} by seasonal factors.",
    "[No] sooner had we {began|begun} the audit {when|than} the director requested a second opinion.",
    "The two agreements that [Salma] signed last year {has|have} since been {withdraw|withdrawn} by the board.",
    "I regret {have missed|having missed} the meeting, but the minutes [still] {does|do} not explain how the vote was counted.",
    "The museum closed in [2018]. By then, several of its paintings {had became|had become} too fragile to be {move|moved} safely.",
  ]),
  // English C2: reduced clauses, counterfactuals, scope and difficult dependencies.
  ...group("en", "C2", [
    "Were it [not] for the discrepancy in the ledger, the claim would have {went|gone} unchallenged.",
    "Little {the curators suspected|did the curators suspect} that the sketch attributed to [Sadiq] was a later copy.",
    "The extent to which the findings can be generalised to [other] populations {remain|remains} open to debate.",
    "The feature that distinguishes the [two] accounts, despite their apparent similarity, {are|is} the narrator's use of irony.",
    "Far from {to undermine|undermining} the witness's credibility, the omission [arguably] strengthened her case.",
    "Scarcely had the ink dried on the agreement {than|when} the [first] objections {was|were} raised.",
    "Had the clauses {been draft|been drafted} more precisely, [neither] party would have {mistook|mistaken} an option for an obligation.",
    "The reliability of the estimates, [even] when the outliers are excluded, {depend|depends} on assumptions that {has|have} yet to be tested.",
    "[Under no circumstances] {the panel should|should the panel} have {drew|drawn} conclusions from an unsigned statement.",
    "The manuscript was rediscovered in [1997]. Its opening pages, long {believe|believed} to be lost, {was|were} tucked inside the cover.",
  ]),
  // German B2: verb position, passive forms, agreement and case.
  ...group("de", "B2", [
    "Ich konnte [Lea] nicht anrufen, weil {ich hatte mein Handy vergessen|ich mein Handy vergessen hatte}.",
    "Seit [drei] Jahren wohnt meine Schwester in {eine|einer} kleinen Wohnung am Fluss.",
    "Die Unterlagen, die [Frau Koch] gestern geschickt hat, {ist|sind} bereits angekommen.",
    "Obwohl der Zug Verspätung hatte, {wir erreichten|erreichten wir} den Anschluss in [Kassel].",
    "[Nima] interessiert sich schon lange {an|für} die Geschichte dieser Stadt.",
    "Als ich gestern in [Bonn] {ankommen bin|angekommen bin}, {hat|haben} meine Freunde schon auf mich gewartet.",
    "Ich freue mich {auf|darauf}, [Anna] nächste Woche in {ihren|ihrer} neuen Wohnung zu besuchen.",
    "Wir haben [gestern] mit {die|den} Nachbarn über die Kosten {gesprecht|gesprochen}.",
    "Die Pakete {wurde|wurden} [am Montag] verschickt, aber sie sind noch {nicht ankommen|nicht angekommen}.",
    "[Falls] du morgen Zeit {hat|hast}, {du kannst|kannst du} mir beim Umzug helfen.",
  ]),
  // German C1: embedded clauses, indirect reporting, connectors and valency.
  ...group("de", "C1", [
    "Die Zahl der Anträge, die bis [Ende Mai] eingegangen sind, {haben|hat} sich verdoppelt.",
    "Die Forscherin, {dessen|deren} Vortrag wir in [Jena] gehört haben, leitet nun das Institut.",
    "[Wir] müssen klären, {ob hat der Ausschuss den Entwurf wirklich geprüft|ob der Ausschuss den Entwurf wirklich geprüft hat}.",
    "Die Redaktion veröffentlichte den Bericht, ohne die Betroffenen vorher {informieren|zu informieren}. [Zwei] von ihnen legten Widerspruch ein.",
    "Die Entscheidung hängt [auch] davon ab, wie viel Zeit uns zur Verfügung {stehen|steht}.",
    "Der Sprecher erklärte, [er] {habe die Zahlen nicht geprüft hat|habe die Zahlen nicht geprüft} und {könne dazu nichts sagen kann|könne dazu nichts sagen}.",
    "Die von [Herrn Beck] eingereichten Unterlagen {wurde|wurden} an {der|die} zuständige Behörde weitergeleitet.",
    "Je länger die Prüfung {dauern|dauert}, desto schwieriger {es wird|wird es}, den Termin im [Juni] einzuhalten.",
    "Die Sitzung fand [gestern] statt. Von den {eingeladene|eingeladenen} Gästen {ist|sind} nur vier erschienen.",
    "Falls der Antrag {abgelehnt wird werden|abgelehnt wird}, müssen wir uns [erneut] {mit die|mit den} Folgen befassen.",
  ]),
  // German C2: passive infinitives, complex nominal groups, modality and reported evidence.
  ...group("de", "C2", [
    "Die Tragweite der von [Nora] vorgebrachten Einwände {dürften|dürfte} dem Ausschuss entgangen sein.",
    "Die These, der zufolge die Preise [zwangsläufig] steigen {müsse|müssten}, lässt sich empirisch kaum stützen.",
    "Die Urkunde, [deren] Echtheit lange bezweifelt worden war, {erwiesen|erwies} sich schließlich als Fälschung.",
    "Die Frage, inwieweit die Befunde auf [andere] Regionen übertragbar sind, {bleiben|bleibt} vorerst offen.",
    "Die Akten hätten, [sofern] keine Einwände vorlagen, längst {vernichtet geworden sein|vernichtet werden} müssen.",
    "Hätte man die Frist [nicht] {versäumen|versäumt}, {hätten|hätte} der Einspruch noch berücksichtigt werden können.",
    "Die im [Jahr 2014] {verfasste|verfassten} Gutachten, auf die sich der Senat berief, {liegt|liegen} inzwischen vollständig vor.",
    "Die Autorin bestritt, von den Vorgängen {gewusst haben|gewusst zu haben}. Für ihre Behauptung {fehlte|fehlten} [jedoch] die Belege.",
    "Ungeachtet der [wiederholt] {geäußerte|geäußerten} Bedenken {hielten|hielt} das Ministerium an seinem Entwurf fest.",
    "Was die Gerichte [bislang] {übersehen hat|übersehen haben}, ist der Umstand, dass den Klägern eine Frist hätte {eingeräumt müssen werden|eingeräumt werden müssen}.",
  ]),
];
