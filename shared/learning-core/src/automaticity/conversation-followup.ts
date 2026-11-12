export type ConversationFollowupKind =
  "place" | "reason" | "question" | "detail";

/** پرسش محلی است، چیزی از پاسخ نقل نمی‌کند و ادعای درک معنایی یا نمره ندارد. */
export function conversationFollowup(
  language: "en" | "de",
  response: string,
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
  const prompts = {
    en: {
      place: "What do you like about living there? Give one example.",
      reason: "Can you give a specific example of that reason?",
      question: "How would you answer the question you just asked?",
      detail: "Could you add a specific example or a reason for what you said?",
    },
    de: {
      place: "Was gefällt dir an diesem Ort? Nenne ein Beispiel.",
      reason: "Kannst du für diesen Grund ein konkretes Beispiel nennen?",
      question: "Wie würdest du die Frage selbst beantworten?",
      detail:
        "Kannst du zu deiner Aussage ein konkretes Beispiel oder einen Grund ergänzen?",
    },
  } as const;
  return { kind, prompt: prompts[language][kind] };
}
