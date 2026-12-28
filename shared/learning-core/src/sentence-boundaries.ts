import type { WritingIssue } from "./writing-rules";

type Explain = (original: string) => string;
type Suggest = (
  pattern: RegExp,
  edit: Explain,
  message: string,
  fa: string,
  id: string,
) => void;

function english(suggest: Suggest) {
  suggest(
    /(?:^|[.!?]\s+|\b(?:and|but|that|because|if|when|while|although) )(i)(?= (?:am|was|have|had|can|could|will|would|must|do|did|live|go|went|work|travel|study|think|believe|know|need|want|like|love|hope|feel|agree|found|saw|met|wrote|sent|received|asked|called)\b)/gu,
    () => "I",
    "Capitalize the pronoun I, including in the middle of a sentence.",
    "ضمیر اول شخص انگلیسی را حتی در میان جمله با حرف بزرگ I بنویس.",
    "personalI",
  );
  suggest(
    /\b((the|of|from|with|for) \2|(?<=\b(?:need|needs|needed|want|wanted|wants|hope|hopes|intend|intends|plan|plans|decided|asked|have|has|had|able) )to to)(?= [a-zA-Z]+(?:[ ,.!?]|$))/gu,
    (s) => s.split(" ")[0]!,
    "This short word appears twice in the same position. Keep one copy.",
    "اینجا یک کلمه دو بار پشت سر هم آمده است. یک بار کافی است.",
    "repeatedWord",
  );
  suggest(
    /\b(an)(?= (?:European|European-style|university|united|unique|useful|usual|user|uniform|union|unit|one-off|one-time)\b)/gu,
    () => "a",
    "Use a before the consonant sound at the start of this word.",
    "این واژه با صدای همخوان آغاز می‌شود. از a استفاده کن.",
    "consonantArticle",
  );
  suggest(
    /\b(?:graduated from|enrolled at|studied at|teaches at|taught at|working at|professor at|lecturer at) (University)(?= of \p{Lu}\p{L}+(?: (?:in|on|as|and|before|after|with|where|until) |[,.;]|$))/gu,
    (s) => "the " + s,
    "Use the in this name with the form the University of …",
    "در این نام دانشگاه، پیش از University of حرف تعریف the می‌آید.",
    "universityName",
  );
  // A complete month-day-year date already uses a comma before the year.
  // Leave short years, British dates and the end of a sentence alone.
  suggest(
    /(?:^|[.!?]\s+)(?:On|By|Since|After|Before) (?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, (\d{4})(?= (?:he|she|it|I|we|they|the|a|an|his|her|their|our|my|this|that|there|\p{Lu}\p{Ll}+) )/gu,
    (s) => s + ",",
    "Close the full month-day-year date with a comma before continuing the sentence.",
    "اگر پس از تاریخ کامل به شیوهٔ آمریکایی جمله ادامه دارد، بعد از سال ویرگول بگذار.",
    "fullDateComma",
  );
  // Require two finite predicates and a new subject. A relative clause
  // or another embedded question makes the end of the opener uncertain.
  const opening =
    "(?:When|Although|While|After|Before|If|Unless|Since|Once|Because|Even though)";
  const subject = "(?:I|he|she|it|we|they)";
  const dependent =
    "(?:was|were|is|are|has|had|have|will|would|did|do|does|can|could|arrived|left|went|came|called|finished|received|returned|worked|got|started|opened|closed|moved|lost|checked|reached|sent|met|began|ended|joined|approved|submitted)";
  // A finite main clause may begin with a regular past-tense verb.
  // Keep the explicit set so a participial modifier alone cannot trigger it.
  const main =
    "(?:have|had|has|is|are|was|were|will|would|could|can|must|should|went|found|saw|sent|got|left|came|called|received|decided|asked|moved|started|began|worked|noticed|wanted|realized|realised|became|needed|took|learned|bought|made|discovered|returned|wrote|met|checked|visited|finished|learned|studied|travelled|traveled|waited|walked|stayed|played|enjoyed|joined|continued)";
  const nested =
    /\b(?:if|who|whom|which|whether|when|and|or|but|that|because|as|until|where|what|how|known|told|said|found|heard|asked|thought|reported|learned|noticed|realized|realised|discovered)\b/u;
  suggest(
    new RegExp(
      "(?:^|[.!?]\\s+)" +
        opening +
        " (?![^.!?]*[,;])" +
        "(?:I|you|he|she|we|they|it|(?:my|the|your|our|his|her|their) [a-z]+) " +
        "(?![^,;.!?]*\\b" +
        subject +
        " [^,;.!?]*\\b" +
        subject +
        " )" +
        "(" +
        dependent +
        "(?: [a-zA-Z'’-]+){0,9}?)(?= " +
        subject +
        " (?!will[.!?])" +
        main +
        "\\b)",
      "gu",
    ),
    (s) => (nested.test(s) ? s : s + ","),
    "Separate the opening dependent clause from the main clause with a comma.",
    "وقتی بند وابسته اول جمله می‌آید، پیش از شروع بند اصلی ویرگول بگذار.",
    "openingClauseComma",
  );
}

function german(suggest: Suggest) {
  suggest(
    // After an ellipsis the sentence may simply go on.
    /(?:^|(?<!\.)[.!?]\s+)(ich|wir)(?= (?:bin|sind|war|waren|habe|haben|suche|suchen|brauche|brauchen|möchte|möchten|kann|können|hoffe|hoffen|gehe|gehen|lerne|lernen|wohne|wohnen|arbeite|arbeiten|finde|finden|schreibe|schreiben|komme|kommen|mache|machen|reise|reisen|warte|warten|weiß|wissen|denke|denken|glaube|glauben|würde|würden|freue|freuen)\b)/gu,
    (s) => s[0]!.toUpperCase() + s.slice(1),
    "Am Satzanfang schreibt man das erste Wort groß.",
    "اولین واژهٔ جمله را با حرف بزرگ آغاز کن.",
    "sentenceCase",
  );
  suggest(
    /\b(?:weil|obwohl|dass|wenn|ob|aber|(?<!Es )und|denn|während|damit|bevor|nachdem) (Ich)(?= [\p{L}-]+(?: |[,.!?]|$))/gu,
    () => "ich",
    "Das Pronomen ich schreibt man im Satz klein.",
    "ضمیر ich در میان جمله با حرف کوچک آغاز می‌شود.",
    "lowercaseIch",
  );
  suggest(
    /\b[Ii]ch (weis)(?= (?:nicht|noch|schon|genau|jetzt|leider|nur|wirklich|es|das)\b|, (?:dass|ob|was|wie|wo|wer|wann|warum)\b)/gu,
    () => "weiß",
    "Die erste Person von wissen lautet ich weiß, in der Schweiz ich weiss.",
    "صورت اول شخص فعل wissen برابر ich weiß است. در سوئیس ich weiss هم درست است.",
    "wissenSpelling",
  );
  suggest(
    /(?:^|[!?]\s+)(?:(?:Wann|Wo|Warum|Wie|Wohin|Was|Wer) (?:geht|ist|sind|war|kann|können|kommt|fährt|beginnt|endet|hast|haben|möchten|möchtest|wollen|willst|kostet|machen|machst)) (?!(?:überhaupt|noch|schon|auch|heute|gestern|morgen|nicht|kein(?:e|en)?|nur|sehr|zu|leider|immer|jetzt|dann|alle|viel|viele|genug|wenig) )(?![^.!?]*, (?!wann |wie |ob |wo |warum |was |wer |welche ))[\p{L}\p{M} ,’'-]{2,130}(\.)(?=$)/gu,
    () => "?",
    "Eine direkte Frage endet mit einem Fragezeichen.",
    "پایان پرسش مستقیم علامت سؤال بگذار.",
    "directQuestionMark",
  );
}

export function sentenceBoundaries(
  text: string,
  language: "en" | "de",
  support: "en" | "de" | "fa",
) {
  const issues: WritingIssue[] = [];
  const suggest: Suggest = (pattern, edit, message, fa, ruleId) => {
    for (const match of text.matchAll(pattern)) {
      const original = match[1]!;
      const start = match.index! + match[0].length - original.length;
      const replacement = edit(original);
      if (replacement === original) continue;
      issues.push({
        start,
        end: start + original.length,
        original,
        replacement,
        ruleId,
        message: support === "fa" ? fa : message,
      });
    }
  };
  if (language === "en") english(suggest);
  else german(suggest);
  return issues;
}
