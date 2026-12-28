import type { WritingIssue } from "./writing-rules";

// "Ich bin ins Kino gegangen und einen Film gesehen": gegangen takes sein and
// gesehen takes haben. Two different helpers cannot share one place, so the
// second one has to be written.
type Support = "fa" | "de" | "en";
const have: Readonly<Record<string, string>> = {
  bin: "habe",
  bist: "hast",
  ist: "hat",
  sind: "haben",
  seid: "habt",
};
const moved =
  "(?:gegangen|gefahren|gekommen|geflogen|gelaufen|gereist|geblieben|aufgestanden|angekommen|aufgewacht|eingestiegen|ausgestiegen|umgezogen|zurückgekommen|zurückgefahren|spazieren gegangen)";
const action =
  "(?:gegessen|getrunken|gekocht|geschlafen|gearbeitet|gelernt|gelesen|gesehen|gekauft|gespielt|getroffen|besucht|geschrieben|gehört|gemacht|geputzt|telefoniert|getanzt|gesprochen|gefrühstückt|geduscht|bestellt|genommen|gefunden|gewartet|gesungen|geholt|gelacht|geredet|studiert|bezahlt|vergessen|verloren|angerufen|eingekauft|ferngesehen|aufgeräumt)";
const pattern = new RegExp(
  "(?<![\\p{L}])(bin|bist|ist|sind|seid) [^.!?,;]*" +
    moved +
    " (und) (?!(?:habe|hast|hat|haben|habt)\\b)((?:[\\p{L}\\d-]+ ){0,7})(" +
    action +
    ")(?=[.!?,;]|$)",
  "dgu",
);
const other =
  /(?:^|\s)(?:habe|hast|hat|haben|habt|bin|bist|ist|sind|seid|war|waren|hatte|hatten|wurde|wurden|und|dass|weil|ich|er|sie|wir|du|ihr|man)\s/u;
const reason = {
  en: (a: string, h: string) =>
    `${a} forms the Perfekt with haben, not with sein. Add ${h} after und.`,
  de: (a: string, h: string) =>
    `${a} bildet das Perfekt mit haben, nicht mit sein. Ergänze nach und ${h}.`,
  fa: (a: string, h: string) =>
    `${a} پرفکت را با haben می‌سازد، نه با sein. بعد از und فعل کمکی ${h} را بیاور.`,
};

export function germanSecondAuxiliary(
  text: string,
  support: Support,
): WritingIssue[] {
  const found: WritingIssue[] = [];
  if (text.length > 2400) return found;
  for (const m of text.matchAll(pattern)) {
    const [, helper, , middle, last] = m as unknown as [
      string,
      string,
      string,
      string,
      string,
    ];
    if (other.test(" " + middle)) continue;
    const start = m.indices![2]![0];
    found.push({
      start,
      end: start + 3,
      original: "und",
      replacement: "und " + have[helper]!,
      ruleId: "secondAuxiliary",
      message: reason[support](last, have[helper]!),
    });
  }
  return found;
}
