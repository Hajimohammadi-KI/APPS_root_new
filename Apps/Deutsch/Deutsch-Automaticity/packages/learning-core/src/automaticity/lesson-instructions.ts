import type { Language, Modality } from "./contracts";

interface InstructionView {
  text: string;
  expanded: string | null;
  meaning: boolean;
  hasExample: boolean;
}

/** Adapt only known directions. The original task still supplies the rubric,
 * definition hash, model answer and transcript history. */
function spokenDirections(prompt: string, language: Language): string {
  if (
    language === "de" &&
    /^(Sprich deine Antwort |Nimm deine (?:gesprochene )?Antwort )/u.test(
      prompt,
    )
  ) {
    return prompt
      .replace(/([.?!] )Schreibe (?=den |die |beide )/gu, "$1Sage ")
      .replace(/ und schreibe (?=den |die |beide )/gu, " und sage ");
  }
  if (
    language === "en" &&
    /^(Say your answer aloud |Say and record your response |Record your spoken response\.)/u.test(
      prompt,
    )
  ) {
    return prompt
      .replace(/([.?!] )Write (?=the |a |one |about |both |two )/gu, "$1Say ")
      .replace(/( and | then )write the full /gu, "$1say the full ")
      .replace(/([.’] )Rewrite (this |the )/gu, "$1Rephrase $2")
      .replace(". Say about a past state", ". Talk about a past state");
  }
  return prompt;
}

export function lessonInstructions(
  language: Language,
  task: { modality: Modality; prompt: string },
): InstructionView {
  const spoken = task.modality === "speaking";
  const { prompt } = task;
  const meaning =
    language === "de" &&
    !spoken &&
    prompt.includes(
      "Formuliere zuerst deine beabsichtigte Bedeutung auf Persisch.",
    );
  const directions = spoken ? spokenDirections(prompt, language) : prompt;
  const basic = {
    text: directions,
    expanded: null,
    meaning,
    hasExample: false,
  };
  const compact = (text: string, hasExample = false): InstructionView =>
    text.length < prompt.length
      ? { text, expanded: directions, meaning, hasExample }
      : basic;
  // Only fold repeated boilerplate with known boundaries. Preserve the actual example.
  const variation =
    language === "en"
      ? /^Practise “(.+)” by changing this example:\n([^\n]+)\n(?:Write|Say and record) two new versions\. In the first, change one detail, .+Give the complete sentences themselves\.$/u.exec(
          prompt,
        )
      : /^Übe „(.+)“, indem du dieses Beispiel veränderst:\n([^\n]+)\n(?:Schreibe zwei neue Fassungen|Sprich zwei neue Fassungen und nimm sie auf)\. Ändere in der ersten ein Detail, .+Formuliere die vollständigen Sätze\.$/u.exec(
          prompt,
        );
  if (variation) {
    const sample = variation[2]!;
    return compact(
      language === "en"
        ? (spoken ? "Record" : "Write") +
            " two complete versions:\n" +
            sample +
            "\nChange a different detail each time. Keep the pattern."
        : (spoken
            ? "Sprich zwei ganze Sätze und nimm sie auf"
            : "Schreibe zwei ganze Sätze") +
            ":\n" +
            sample +
            "\nÄndere jedes Mal ein anderes Detail. Behalte das Muster bei.",
      true,
    );
  }
  const transfer =
    language === "en"
      ? /^You are sending a short message to a new classmate\. Choose an event or plan from your daily life\. (?:Write|Say and record) two connected sentences using “(.+)”\. Give enough context for your classmate to understand\. Give the message itself, not a claim about your grammar ability\.$/u.exec(
          prompt,
        )
      : /^Du schickst einem neuen Kursmitglied eine kurze Nachricht\. Wähle ein Ereignis oder einen Plan aus deinem Alltag\. (?:Schreibe zwei zusammenhängende Sätze|Sprich zwei zusammenhängende Sätze und nimm sie auf)\. Verwende dabei „(.+)“\. Gib genug Kontext, damit die andere Person dich versteht\. Formuliere die Nachricht selbst, keine Aussage über dein Grammatikkönnen\.$/u.exec(
          prompt,
        );
  if (transfer)
    return compact(
      language === "en"
        ? (spoken ? "Record" : "Write") +
            " a message to a new classmate about a plan or event in your life. Use two connected sentences with “" +
            transfer[1] +
            "”."
        : (spoken
            ? "Sprich eine Nachricht für ein neues Kursmitglied und nimm sie auf."
            : "Schreibe einem neuen Kursmitglied.") +
            " Erzähle in zwei verbundenen Sätzen von einem Plan oder Erlebnis. Verwende „" +
            transfer[1] +
            "“.",
    );
  if (meaning)
    return compact(
      prompt.replace(
        " Formuliere zuerst deine beabsichtigte Bedeutung auf Persisch. Das Beispiel wird erst nach deinem ersten Versuch gezeigt.",
        "",
      ),
    );
  if (
    language === "en" &&
    prompt.includes("one or two connected English sentences using ")
  ) {
    return compact(
      prompt.replace(
        / (?:Write|Say) the sentences themselves rather than a grammar rule or a claim about your ability\. Choose your own details\.$/u,
        " Choose your own details.",
      ),
    );
  }
  return basic;
}
