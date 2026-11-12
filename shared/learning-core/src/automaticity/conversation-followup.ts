export type ConversationFollowupKind =
  "place" | "reason" | "question" | "detail";

/** پرسش محلی است، چیزی از پاسخ نقل نمی‌کند و ادعای درک معنایی یا نمره ندارد. */
export function conversationFollowup(
  language: "en" | "de",
  response: string,
  options: { avoidPrompt?: string } = {},
): { kind: ConversationFollowupKind; prompt: string } | null {
  const text = response.trim();
  if (!/\p{L}/u.test(text)) return null;
  const place =
    language === "en"
      ? /\bi\s+live\s+in\b/iu.test(text)
      : /\bich\s+wohne\s+in\b/iu.test(text);
  const reason =
    language === "en" ? /\bbecause\b/iu.test(text) : /\bweil\b/iu.test(text);
  const kind: ConversationFollowupKind = text.includes("?")
    ? "question"
    : place
      ? "place"
      : reason
        ? "reason"
        : "detail";
  const choose = (prompt: string) => ({
    kind,
    prompt:
      prompt === options.avoidPrompt
        ? language === "en"
          ? "Can you add a different detail about that situation?"
          : "Kannst du ein weiteres Detail zu dieser Situation ergänzen?"
        : prompt,
  });
  const reciprocal =
    language === "en"
      ? /\b(?:how|what)\s+about\s+you\b/iu.test(text)
      : /(?:und (?:du|sie)|wie ist es bei dir|und bei dir)\s*\?/iu.test(text);
  if (kind === "question" && reciprocal) {
    const seekingWork =
      language === "en"
        ? /\b(?:unemployed|out of work|looking for (?:a )?job|do not work|don['’]t work)\b/iu.test(
            text,
          )
        : /\b(?:arbeitslos|arbeitssuche|keine arbeit)\b/iu.test(text);
    if (seekingWork)
      return choose(
        language === "en"
          ? "In this practice conversation, I am exploring work options. What kind of work interests you?"
          : "In diesem Übungsgespräch bin ich auf Arbeitssuche. Welche Art von Arbeit interessiert dich?",
      );
    const work =
      language === "en"
        ? /\b(?:work|working|job|profession|teacher|student|study)\b/iu.test(
            text,
          )
        : /\b(?:arbeit(?:e|en)?|beruf|lehrerin|lehrer|studier(?:e|en)?)\b/iu.test(
            text,
          );
    if (work)
      return choose(
        language === "en"
          ? "In this practice conversation, I work with a small team. What part of your work would you like to talk about?"
          : "In diesem Übungsgespräch arbeite ich in einem kleinen Team. Welchen Teil deiner Arbeit möchtest du beschreiben?",
      );
    if (place)
      return choose(
        language === "en"
          ? "In this practice conversation, I live in a quiet town. What would you like to tell me about your neighborhood?"
          : "In diesem Übungsgespräch wohne ich in einer ruhigen Stadt. Was möchtest du über deine Umgebung erzählen?",
      );
    return choose(
      language === "en"
        ? "In this practice conversation, I enjoy learning about new places. What do you enjoy doing in your free time?"
        : "In diesem Übungsgespräch entdecke ich gern neue Orte. Was machst du gern in deiner Freizeit?",
    );
  }
  const directions =
    language === "en"
      ? /\b(?:station|bus stop|airport)\b/iu.test(text) &&
        /\b(?:where|how|way|directions)\b/iu.test(text)
      : /\b(?:bahnhof|haltestelle|flughafen)\b/iu.test(text) &&
        /\b(?:wo|wie|weg)\b/iu.test(text);
  if (kind === "question" && directions)
    return choose(
      language === "en"
        ? "Where are you starting from? Let's practise asking for directions without assuming a real route."
        : "Von wo startest du? Wir üben eine Wegfrage, ohne einen echten Weg zu erfinden.",
    );
  if (
    kind === "place" &&
    (language === "en"
      ? /\b(?:dislike|hate|do not like|don't like)\b/iu.test(text)
      : /(?:nicht gern|nicht mag|nicht gefällt|hasse)/iu.test(text))
  )
    return choose(
      language === "en"
        ? "What would make living there better for you?"
        : "Was würde das Leben dort für dich verbessern?",
    );
  const prompts = {
    en: {
      place: "What do you like about living there? Give one example.",
      reason: "Can you give a specific example of that reason?",
      question:
        "Let's practise that question. What information would someone need to answer it?",
      detail: "Could you add a specific example or a reason for what you said?",
    },
    de: {
      place: "Was gefällt dir an diesem Ort? Nenne ein Beispiel.",
      reason: "Kannst du für diesen Grund ein konkretes Beispiel nennen?",
      question:
        "Lass uns die Frage üben. Welche Informationen braucht man für eine Antwort?",
      detail:
        "Kannst du zu deiner Aussage ein konkretes Beispiel oder einen Grund ergänzen?",
    },
  } as const;
  return choose(prompts[language][kind]);
}
