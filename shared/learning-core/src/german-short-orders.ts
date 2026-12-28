// "Zu das Fenster!" and "Aus das Licht!" are short orders. The first word
// belongs to zumachen or ausmachen, and the noun is its object. A dative
// would turn the order into the answer to another question.
export const inShortOrder = (text: string, start: number, end: number) =>
  /(?:^|[.!?…]\s+)(?:Zu|Aus|An|Auf|Ab) $/u.test(text.slice(0, start)) &&
  /^(?: \p{Ll}+)? \p{Lu}[\p{L}-]*!/u.test(text.slice(end));
