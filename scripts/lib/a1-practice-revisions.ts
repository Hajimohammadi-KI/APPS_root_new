import {
  activePracticeTasks,
  type PracticeTask,
  type CurriculumPack,
} from "../../shared/learning-core/src/automaticity/curriculum";

// The lesson goal, prior exposure and answer policy are immutable. Changes to
// a prompt or sample get their own identity so existing drafts still resolve.
const version = "2026-12-25.1";
export type PracticeEdit = {
  prompt: string;
  solution?: string;
  kind?: PracticeTask["responseKind"];
  alternatives?: string[];
};
function editsFor(language: CurriculumPack["language"]) {
  const edits = new Map<string, PracticeEdit>();
  const set = (suffix: string, edit: PracticeEdit) =>
    edits.set(language + ".c." + suffix, edit);
  // Pair each spoken instruction with the same task as the writing exercise.
  // A spoken model is for review only, never an accepted transcript.
  function pair(
    unit: string,
    prompt: string,
    solution: string,
    kind: PracticeTask["responseKind"] = "correction",
    suffix = "0",
    alternatives?: string[],
  ) {
    const spoken =
      language === "de"
        ? "Sprich deine Antwort laut und nimm sie auf. "
        : "Say your answer aloud and record it. ";
    set(unit + ".repair." + suffix + ".writing", {
      prompt,
      solution,
      kind,
      ...(alternatives ? { alternatives } : {}),
    });
    set(unit + ".repair." + (suffix === "0" ? "98" : suffix) + ".speaking", {
      prompt: spoken + prompt,
      solution,
    });
  }
  // A set of noun phrases is not a sentence to imitate. Supply one complete
  // grammatical model in both modes, separate from the closed recall key.
  function vary(unit: string, sample: string) {
    for (const mode of ["writing", "speaking"]) {
      const key = unit + ".vary.pattern-20261002." + mode;
      set(key, { prompt: sample });
    }
  }
  if (language === "en") {
    vary("004", "There are three boxes by the door.");
    vary("014", "We have many apples but not much milk.");
    pair(
      "004",
      "Correct the plural and keep the number: We have two childs.",
      "We have two children.",
    );
    pair(
      "014",
      "Correct the question with much or many: How many information do you need?",
      "How much information do you need?",
    );
    // Anchor the article and preposition to a single referent or surface.
    pair(
      "003",
      "You are mentioning a car for the first time. Add the indefinite article: I have car.",
      "I have a car.",
    );
    set("003.retrieve.checks-202611014-1.writing", {
      prompt:
        "Refer to the same lamp. Complete both sentences: I bought a lamp. ___ lamp is in my bedroom. (The / A)",
    });
    set("003.retrieve.checks-202611022-0.writing", {
      prompt: "Add the indefinite article before the job: She is teacher.",
    });
    pair(
      "013",
      "The keys are on the top surface, not in a drawer. Correct the preposition: The keys are in the table.",
      "The keys are on the table.",
      "correction",
      "content-20261101",
    );
    set("013.retrieve.checks-202611022-1.writing", {
      prompt:
        "The picture hangs from a nail. Correct the preposition: The picture is in the wall.",
    });
    set("013.retrieve.checks-202611031-1.writing", {
      prompt:
        "The bag rests on top of the blanket. Complete the sentence with in or on: The bag is ___ the bed.",
    });
    return edits;
  }
  // Keep the delayed check independent of the earlier recall. Supply the
  // verb or time choices before requiring a specific form in a gap.
  set("001.retrieve.mastery-20261031-1.writing", {
    prompt:
      "Ergänze die passende Form von sein und schreibe den ganzen Satz: Du ___ heute im Büro.",
    solution: "Du bist heute im Büro.",
  });
  set("006.retrieve.3.writing", {
    prompt:
      "Ergänze haben im Präsens und schreibe die ganze Frage: ___ Sie Zeit?",
  });
  for (const [unit, body] of [
    ["001", "Ich ___ Studentin. (sein)"],
    [
      "087",
      "___ Montag beginne ich um neun Uhr. Danach mache ich eine Pause. (Am / Um)",
    ],
    ["088", "___ Freitag lerne ich um acht Uhr Deutsch. (Im / Am)"],
  ] as const) {
    const prompt =
      "Ergänze die Lücke und schreibe die vollständige Antwort auf Deutsch: " +
      body;
    const sample =
      unit === "088"
        ? { solution: "Am Freitag lerne ich um acht Uhr Deutsch." }
        : {};
    set(unit + ".retrieve.1.writing", { prompt, ...sample });
    set(unit + ".retrieve.98.speaking", {
      prompt: "Sprich deine Antwort laut und nimm sie auf. " + prompt,
      ...sample,
    });
  }
  // Echo questions and emphatic imperatives are possible utterances.
  // Ask for a transformation instead of asserting that they are ungrammatical.
  pair(
    "006",
    "Bilde eine neutrale Ja/Nein-Frage mit dem Verb am Anfang. Verwende dieselben Wörter: Du kommst morgen?",
    "Kommst du morgen?",
    "transformation",
  );
  pair(
    "085",
    "Bitte eine Person herein. Lass das betonte du weg und behalte bitte und herein: Du komm bitte herein.",
    "Komm bitte herein.",
    "transformation",
    "content-20261101",
    ["Komme bitte herein."],
  );
  pair(
    "007",
    "Ergänze den unbestimmten Artikel. Nicht richtig: Das ist Buch.",
    "Das ist ein Buch.",
  );
  pair(
    "011",
    "Verneine Auto mit der passenden Form von kein. Nicht richtig: Ich habe nicht Auto.",
    "Ich habe kein Auto.",
  );
  // Use ordinary sentences instead of scoring the capitalisation of fragments.
  pair(
    "008",
    "Korrigiere den Plural. Nicht richtig: Hier liegen zwei Buch.",
    "Hier liegen zwei Bücher.",
  );
  pair(
    "087",
    "Korrigiere die Präposition für den Wochentag. Nicht richtig: Der Kurs beginnt in Montag.",
    "Der Kurs beginnt am Montag.",
  );
  pair(
    "088",
    "Korrigiere die Präposition für den Wochentag. Nicht richtig: Wir spielen um Freitag Fußball.",
    "Wir spielen am Freitag Fußball.",
  );
  pair(
    "091",
    "Passe das Verb an man an. Nicht richtig: Hier trinken man Tee.",
    "Hier trinkt man Tee.",
  );
  pair(
    "092",
    "Ordne die Wörter nach denn. Nicht richtig: Ich lerne Deutsch, denn wohne ich in Bonn.",
    "Ich lerne Deutsch, denn ich wohne in Bonn.",
  );
  pair(
    "093",
    "Wähle viel oder viele. Nicht richtig: Wir haben viele Zeit.",
    "Wir haben viel Zeit.",
  );
  vary("008", "Im Zimmer stehen zwei Tische.");
  // Only the words of the target sentence belong in each ordering puzzle.
  for (const [unit, words, solution] of [
    ["085", "bitte / die Tür / Öffne", "Öffne bitte die Tür."],
    ["088", "der Kurs / Am Freitag / beginnt", "Am Freitag beginnt der Kurs."],
    ["089", "oft / mit dem Bus / Ich / fahre", "Ich fahre oft mit dem Bus."],
    ["091", "hier / Man / Brot / kauft", "Man kauft hier Brot."],
    [
      "092",
      "denn / es / Wir bleiben drinnen, / regnet",
      "Wir bleiben drinnen, denn es regnet.",
    ],
    ["093", "Zeit / Heute / viel / ich / habe", "Heute habe ich viel Zeit."],
    ["094", "ihn / heute / Ich / treffe", "Ich treffe ihn heute."],
  ] as const)
    set(unit + ".retrieve.2.writing", {
      prompt:
        "Ordne die Teile und schreibe einen vollständigen deutschen Satz: " +
        words +
        ".",
      solution,
    });
  // Each repair asks the learner to think before seeing a possible solution.
  // The example stays available after the attempt without being scored.
  for (const [unit, error, solution] of [
    ["085", "Gibst mir bitte den Stift.", "Gib mir bitte den Stift."],
    ["086", "Ich anrufe meine Mutter.", "Ich rufe meine Mutter an."],
    ["087", "Wir treffen uns in Dienstag.", "Wir treffen uns am Dienstag."],
    [
      "088",
      "Die Schule beginnt am acht Uhr.",
      "Die Schule beginnt um acht Uhr.",
    ],
    ["089", "Ich oft spiele Tennis.", "Ich spiele oft Tennis."],
    ["090", "Es gibt ein Park im Dorf.", "Es gibt einen Park im Dorf."],
    ["091", "Hier kann man gut schwimmt.", "Hier kann man gut schwimmen."],
    [
      "092",
      "Ich esse jetzt, denn habe ich Hunger.",
      "Ich esse jetzt, denn ich habe Hunger.",
    ],
    ["093", "Heute haben wir viele Arbeit.", "Heute haben wir viel Arbeit."],
    ["094", "Ich kenne er gut.", "Ich kenne ihn gut."],
  ] as const) {
    const prompt =
      "Korrigiere den Satz und erkläre die Änderung kurz: " + error;
    set(unit + ".repair.99.writing", { prompt, solution });
    if (unit === "090")
      set(unit + ".repair.98.speaking", {
        prompt: "Sprich deine Antwort laut und nimm sie auf. " + prompt,
        solution,
      });
  }
  // The Persian planning prompt requests exactly one sentence; keep that
  // scaffold and replace the old word lists and multi-sentence examples.
  for (const [unit, solution] of [
    ["008", "In meinem Zimmer stehen zwei Stühle."],
    ["085", "Öffnen Sie bitte das Fenster."],
    ["087", "Um acht Uhr beginnt mein Kurs."],
    ["094", "Mein Bruder wohnt hier und ich besuche ihn oft."],
  ] as const)
    set(unit + ".retrieve.4.writing", { prompt: "", solution });
  return edits;
}

// Keep historical definitions and redirect prior retirement links in one hop.
// Fail closed on changes to source, learner decisions, review or cycle bindings.
export function reviseA1Practice(source: CurriculumPack): CurriculumPack {
  return applyPracticeEdits(source, editsFor(source.language), "A1");
}

// Each pass has a stable version suffix and a disjoint set of levels. Reuse
// the same guards for higher levels without changing any issued A1 identity.
export function applyPracticeEdits(
  source: CurriculumPack,
  edits: Map<string, PracticeEdit>,
  scope: "A1" | "higher",
): CurriculumPack {
  const pack = structuredClone(source);
  const first = scope === "A1";
  const revision = first ? version : "2026-12-25.2";
  const prefix = first ? "a1" : "level";
  for (const unit of pack.units.filter((u) => (u.level === "A1") === first)) {
    for (const t of [...unit.tasks]) {
      const edit = edits.get(t.id);
      if (!edit) continue;
      edits.delete(t.id);
      const id = t.id.replace(
        /\.(writing|speaking)$/u,
        "." + prefix + "-" + revision.replace(/[-.]/gu, "") + ".$1",
      );
      const active = activePracticeTasks(unit);
      const existing = unit.tasks.find((row) => row.id === id);
      if (
        t.partition !== "practice" ||
        t.contentReview !== "authored" ||
        t.constructionAssessment ||
        t.rejectedAnswers?.length ||
        unit.learningCycle?.steps.some((s) => s.taskId === t.id) ||
        id === t.id
      )
        throw Error("Review practice source " + t.id);
      let prompt = edit.prompt || t.prompt;
      if (t.stage === "vary") {
        const lines = t.prompt.split("\n");
        if (lines.length !== 3 || !lines[1])
          throw Error("Changed practice variation " + t.id);
        lines[1] = edit.prompt;
        prompt = lines.join("\n");
      }
      const next: PracticeTask = {
        ...t,
        id,
        version: revision,
        prompt,
        sourceId: prefix + "-practice-" + revision + ":" + t.id,
        responseKind: edit.kind ?? t.responseKind,
        solution: edit.solution ?? t.solution,
        acceptedAnswers:
          t.answerPolicy === "closed" && edit.solution
            ? [edit.solution, ...(edit.alternatives ?? [])]
            : t.acceptedAnswers,
      };
      if (existing) {
        if (
          JSON.stringify(existing) !== JSON.stringify(next) ||
          !active.includes(existing) ||
          !unit.retiredTasks?.some(
            (r) => r.taskId === t.id && r.replacementTaskId === id,
          )
        )
          throw Error("Changed practice revision " + id);
        continue;
      }
      if (!active.includes(t)) throw Error("Inactive practice source " + t.id);
      unit.tasks.splice(unit.tasks.indexOf(t) + 1, 0, next);
      unit.retiredTasks ??= [];
      for (const prior of unit.retiredTasks)
        if (prior.replacementTaskId === t.id) prior.replacementTaskId = id;
      unit.retiredTasks.push({
        taskId: t.id,
        replacementTaskId: id,
        reason:
          "Clarify the " +
          unit.level +
          " goal and align the prompt and example.",
        retiredOn: "2026-12-25",
      });
    }
  }
  if (edits.size)
    throw Error("Missing practice source " + [...edits.keys()].join(", "));
  if (pack.version < revision) pack.version = revision;
  return pack;
}
