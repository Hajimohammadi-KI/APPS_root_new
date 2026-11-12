import {
  activePracticeTasks,
  type CurriculumPack,
  type PracticeTask,
} from "../../shared/learning-core/src/automaticity/curriculum";
import {
  DE_REGIONAL_CHOICE_PROMPT,
  DE_REGIONAL_COMMON_NOTE,
  DE_REGIONAL_EXAMPLES,
  DE_REGIONAL_REPAIR_PROMPT,
} from "../../shared/learning-core/src/regional-variation";

// موقعیت‌های تألیفی جداگانه‌اند تا تمرین انتقال واقعاً ساختار همان درس را بخواهد.
// پاسخ آزاد نمرهٔ خودکار نمی‌گیرد؛ صورت قبلی برای ارجاع و تاریخچه حذف نمی‌شود.
const scenarios: Record<string, { task: string; spoken?: string }> = {
  "en.c.071": {
    task: "A report's implications became clear only after the data had been checked. Rewrite this as a formal finding that begins with ‘Only after the data had been checked’. Keep the sequence of events.",
  },
  "en.c.072": {
    task: "A small study has transparent methods, but its sample is too narrow to support a general conclusion. Combine these facts in a recommendation using a concessive clause and a relative clause; say what should be checked next.",
  },
  "en.c.073": {
    task: "Compare two past situations: Alex brought an umbrella but discovered it was unnecessary; Bea knew no umbrella was needed and left it at home. Describe each situation so it is clear who actually brought one.",
  },
  "en.c.074": {
    task: "You need a colleague to review a draft, but they may be busy. Make a tactful request using a tentative form, and add a sentence giving them a genuine choice of when to respond.",
  },
  "en.c.075": {
    task: "A survey had a small sample and a low response rate. Explain in two connected sentences why these two limitations weaken the conclusion, using a clear noun phrase to refer back to them.",
  },
  "en.c.076": {
    task: "A team postponed a report because the data were incomplete, not because the method failed. Express this contrast in one balanced sentence with parallel clauses, then explain the consequence for the reader.",
  },
  "en.c.077": {
    task: "A model was trained on multilingual data. The model performed consistently across the test sets. Combine the facts into a concise report sentence with a participial modifier; do not add a second subject.",
  },
  "en.c.078": {
    task: "A colleague points out that a proposal is expensive. You accept that point but still want the committee to consider its benefits. Make the concession with an idiomatic clause, then give one reason for further consideration.",
  },
  "en.c.079": {
    task: "The researcher met the supervisor after she had approved the report. Rewrite this ambiguous sentence in two versions: one where the researcher approved it and one where the supervisor did. Make the two meanings explicit without changing the event order.",
  },
  "en.c.080": {
    task: "A policy review found that the original plan had failed. Convey the same finding twice: first in a friendly message to a colleague, then in a formal report. Keep the evidence and meaning the same while changing the register.",
  },
  "en.c.081": {
    task: "The trial result was promising. The evidence was inconclusive. Combine the two statements with ‘however’ and punctuate the result as a formal report sentence.",
    spoken:
      "The trial result was promising, but the evidence was inconclusive. Tell a colleague both facts in one clear contrast using ‘however’; make the change of direction audible.",
  },
  "en.c.082": {
    task: "A draft says: ‘I strongly recommend you to revise the budget.’ Rewrite the recommendation naturally for a formal email without changing what is recommended, then add one reason.",
  },
  "en.c.083": {
    task: "A project needs funding to extend a library's opening hours. Write two short versions of the same facts: a request to a funding body and a neutral report sentence describing the request. Match each genre and retain the same purpose.",
  },
  "en.c.084": {
    task: "A team finished an analysis yesterday, sent a report, and plans a follow-up next week. Give a short update that distinguishes completed work from the future plan and adds one limitation or next question.",
  },
  "de.c.071": {
    task: "Ein Gemeinderat erwägt längere Öffnungszeiten. Ein Vorteil ist möglich, aber noch nicht sicher. Formuliere eine vorsichtige Einschätzung und nenne eine Information, die für die Entscheidung noch fehlt.",
  },
  "de.c.072": {
    task: "Ein Bericht enthält ein vorläufiges Ergebnis, das besonders hervorgehoben werden soll. Stelle das Ergebnis an den Anfang und füge einen eingeschobenen Hinweis ein; formuliere danach, warum noch Vorsicht nötig ist.",
  },
  "de.c.073": {
    task: "Eine kleine Studie ist transparent dokumentiert; das erleichtert die Wiederholung, obwohl die Stichprobe klein ist. Verbinde diese Informationen mit einem eingerahmten Nebensatz und erkläre anschließend die Grenze der Aussage.",
  },
  "de.c.074": {
    task: "Bei einer Abstimmung unterstützte eine Gruppe den Vorschlag, eine andere nicht. Formuliere den Gegensatz knapp, ohne das Verb unnötig zu wiederholen; ergänze, was als Nächstes geschieht.",
  },
  "de.c.075": {
    task: "Für eine Untersuchung ist nicht die Größe der Stichprobe allein entscheidend, sondern ihre Zusammensetzung. Formuliere diesen Gegensatz mit parallelen Satzteilen und begründe ihn kurz.",
  },
  "de.c.076": {
    task: "Die Forscherin informierte die Teilnehmerin, nachdem sie ausgewählt worden war. Formuliere zwei Fassungen mit unterschiedlicher Bedeutung: In einer wurde die Forscherin ausgewählt, in der anderen die Teilnehmerin. Mache jeweils eindeutig, wer ausgewählt wurde.",
  },
  "de.c.077": {
    task: "Ein Team muss einen Beschluss fassen und für seine Folgen zuständig sein. Formuliere eine kurze Ankündigung mit passenden deutschen Verbindungen für die Entscheidung und die Verantwortung.",
  },
  "de.c.078": {
    task: "Eine Bibliothek möchte für längere Öffnungszeiten eine Förderung beantragen. Formuliere dieselben Fakten einmal als höflichen Antrag und einmal als neutralen Berichtssatz. Zweck und Zeitplan sollen gleich bleiben.",
  },
  "de.c.079": {
    task: "Eine Studie wurde 2025 veröffentlicht und mehrfach zitiert. Sie bestätigt einen Effekt. Verdichte diese Informationen zu einem gut lesbaren Satz mit einem erweiterten Attribut; ergänze eine Grenze des Befunds.",
    spoken:
      "Eine Studie wurde 2025 veröffentlicht und mehrfach zitiert. Sie bestätigt einen Effekt. Fasse die Informationen in einem gut verständlichen Satz zusammen und nenne eine Grenze des Befunds.",
  },
  "de.c.080": {
    task: "Du benötigst Unterlagen von einer Kollegin bis Freitag, möchtest aber höflich bleiben. Formuliere eine Bitte mit Wahlmöglichkeit und einen kurzen Dank.",
  },
  "de.c.081": {
    task: "Eine Methode ist effizient, aber teuer. Das Team empfiehlt einen begrenzten Test statt einer sofortigen Einführung. Verbinde die drei Informationen zu einer nachvollziehbaren Empfehlung und markiere den Gegensatz.",
  },
  "de.c.082": {
    task: "In einer Besprechung nennst du zunächst Montag als Termin, korrigierst dich dann auf Dienstag. Formuliere die Selbstkorrektur klar und ergänze, wann die Beteiligten eine Bestätigung erhalten.",
  },
  "de.c.083": {
    task: "Du möchtest an einem Forschungsprojekt mitarbeiten. Formuliere dein Interesse und eine höfliche Frage nach dem weiteren Vorgehen in natürlichem Deutsch; übersetze keine feste Wendung wortwörtlich.",
  },
  "de.c.084": {
    task: "Ein Team hat gestern eine Analyse abgeschlossen und den Bericht verschickt. Nächste Woche will es offene Fragen prüfen. Gib eine kurze Aktualisierung, die Vergangenes und Geplantes eindeutig trennt.",
  },
  "de.c.135": {
    task: "Ein Beschluss wurde 2020 in einem anderen Gebäude gefasst. Du berichtest heute aus dem neuen Gebäude. Formuliere zwei Sätze, die damalige und heutige Zeit sowie die beiden Orte klar unterscheiden.",
  },
  "de.c.136": {
    task: "Eine Leiterin sprach mit einer Assistentin; danach wiederholte die Assistentin eine Messung. Formuliere den Zusammenhang so, dass eindeutig ist, wer die Messung wiederholte, und vermeide eine mehrdeutige Personenreferenz.",
  },
  "de.c.137": {
    task: "Von fünf Ergebnissen waren drei signifikant und zwei nicht. Formuliere eine Aussage, die nicht fälschlich alle fünf als nicht signifikant bezeichnet; erläutere den Unterschied kurz.",
  },
  "de.c.138": {
    task: "Die zweite Studie scheiterte. Über das Ergebnis der ersten Studie liegen keine Informationen vor. Formuliere eine Nachricht, die keine unbelegte Aussage über die erste Studie voraussetzt, und erkläre deine Wortwahl.",
  },
  "de.c.139": {
    task: "Eine Abweichung wurde mehrfach geprüft und bestätigt; sie erfordert eine neue Erklärung. Formuliere die Information einmal verdichtet und einmal in zwei leichter lesbaren Sätzen, ohne Fakten hinzuzufügen.",
  },
  "de.c.140": {
    task: "Eine Person saß gestern lange im Büro. Formuliere einen neutralen Bericht für ein Publikum in Deutschland und beschreibe anschließend, dass es regional unterschiedliche gebräuchliche Perfektformen gibt; werte eine regionale Form nicht pauschal als falsch.",
  },
  "de.c.141": {
    task: "Vorläufige Daten legen nahe, dass ein Effekt überschätzt wurde; Gewissheit besteht nicht. Formuliere eine vorsichtige Schlussfolgerung und nenne die Quelle der Einschätzung.",
  },
  "de.c.142": {
    task: "Ein Team hat Daten für einen Bericht erhoben. Beschreibe dieselbe Handlung einmal in einer persönlichen Nachricht des Teams und einmal in einem sachlichen Methodenbericht; der Handelnde soll nachvollziehbar bleiben.",
  },
  "de.c.143": {
    task: "Eine These überzeugt im Kern, obwohl mehrere Detailfragen offen sind. Formuliere einen gut lesbaren Satz ohne langen Einschub zwischen den eng zusammengehörenden Verbteilen; ergänze die wichtigste offene Frage.",
  },
  "de.c.144": {
    task: "Ein Bericht enthält den Satz: ‘Die Ergebnisse, die wir gestern präsentiert haben, überzeugt alle Beteiligten.’ Überarbeite ihn gezielt und erläutere, welche Wörter zusammenpassen müssen, ohne die Aussage zu verändern.",
  },
};

const version = "2026-11-12.4";
const suffix = ".c2-transfer-20261112";

/** Version only the generic C2 transfer exercises, preserving the old definitions. */
export function reviseC2Transfers(source: CurriculumPack): CurriculumPack {
  const pack = structuredClone(source);
  let changed = false;
  for (const unit of pack.units.filter((row) => row.level === "C2")) {
    const scenario = scenarios[unit.id];
    if (!scenario) throw new Error(`Missing C2 transfer scenario: ${unit.id}`);
    const generic = activePracticeTasks(unit).filter(
      (task) =>
        task.stage === "transfer" &&
        /^(?:You are sending a short message to a new classmate\.|Du schickst einem neuen Kursmitglied eine kurze Nachricht\.)/u.test(
          task.prompt,
        ),
    );
    for (const task of generic) {
      if (
        task.answerPolicy !== "open" ||
        task.contentReview !== "authored" ||
        !["writing", "speaking"].includes(task.modality)
      )
        throw new Error(`Unexpected C2 transfer scope: ${task.id}`);
      const spoken = task.modality === "speaking";
      const instruction =
        pack.language === "en"
          ? spoken
            ? "Say and record your response in English: "
            : "Write your response in English: "
          : spoken
            ? "Sprich deine Antwort auf Deutsch und nimm sie auf: "
            : "Schreibe deine Antwort auf Deutsch: ";
      const replacement: PracticeTask = {
        ...task,
        id: task.id + suffix,
        version,
        itemFamily: task.itemFamily + suffix,
        contextId: task.contextId + suffix,
        prompt:
          instruction +
          (spoken && scenario.spoken ? scenario.spoken : scenario.task),
        hints: [],
        solution: null,
        acceptedAnswers: [],
        sourceId: `authored-c2-transfer-${version}:${task.id}`,
      };
      if (unit.tasks.some((row) => row.id === replacement.id))
        throw new Error(`Duplicate C2 replacement: ${replacement.id}`);
      unit.tasks.push(replacement);
      unit.retiredTasks ??= [];
      for (const row of unit.retiredTasks)
        if (row.replacementTaskId === task.id)
          row.replacementTaskId = replacement.id;
      unit.retiredTasks.push({
        taskId: task.id,
        replacementTaskId: replacement.id,
        reason:
          "Use a construction-specific transfer situation; preserve the original task and learner history.",
        retiredOn: "2026-11-12",
      });
      changed = true;
    }
    if (unit.id === "de.c.140") {
      unit.commonError = DE_REGIONAL_COMMON_NOTE;
      unit.examples = [...DE_REGIONAL_EXAMPLES];
      for (const task of activePracticeTasks(unit)) {
        const choice =
          task.id === "de.c.140.retrieve.2.distinct-202611022.writing";
        const repair =
          task.id === "de.c.140.repair.content-20261101.writing" ||
          task.id === "de.c.140.repair.content-20261101.speaking";
        if (!choice && !repair) continue;
        const replacement: PracticeTask = {
          ...task,
          id: task.id + ".regional-20261112",
          version,
          itemFamily: task.itemFamily + ".regional-20261112",
          contextId: task.contextId + ".regional-20261112",
          prompt: choice
            ? DE_REGIONAL_CHOICE_PROMPT
            : task.modality === "speaking"
              ? DE_REGIONAL_REPAIR_PROMPT.replace(
                  "schreibe den ganzen Satz",
                  "sage den ganzen Satz und nimm ihn auf",
                )
              : DE_REGIONAL_REPAIR_PROMPT,
          sourceId: `authored-regional-variation-${version}:${task.id}`,
        };
        unit.tasks.push(replacement);
        unit.retiredTasks ??= [];
        for (const row of unit.retiredTasks)
          if (row.replacementTaskId === task.id)
            row.replacementTaskId = replacement.id;
        unit.retiredTasks.push({
          taskId: task.id,
          replacementTaskId: replacement.id,
          reason:
            "Disambiguate the requested form without treating regional standard German as incorrect; preserve the original task and learner history.",
          retiredOn: "2026-11-12",
        });
        changed = true;
      }
    }
  }
  if (changed && pack.version < version) pack.version = version;
  return pack;
}
