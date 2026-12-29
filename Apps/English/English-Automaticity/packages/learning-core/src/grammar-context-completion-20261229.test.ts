import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

// Unabhaengige Satzrahmen und Gegenbeispiele; freie Texte bleiben unbenotet.
const cases = [
  [
    "de",
    "Der Lehrer hat den Student geholfen.",
    "Der Lehrer hat dem Studenten geholfen."
  ],
  [
    "de",
    "Ich habe einen Kollege geholfen.",
    "Ich habe einem Kollegen geholfen."
  ],
  [
    "de",
    "Sie hat den Mann geholfen.",
    "Sie hat dem Mann geholfen."
  ],
  [
    "de",
    "Er hat mir gestern angerufen.",
    "Er hat mich gestern angerufen."
  ],
  [
    "de",
    "Ich habe ihm angerufen.",
    "Ich habe ihn angerufen."
  ],
  [
    "de",
    "Er hat mir gestern geholfen.",
    null
  ],
  [
    "de",
    "Ich habe den Studenten geholfen.",
    null
  ],
  [
    "de",
    "Ich habe den Studenten angerufen.",
    null
  ],
  [
    "de",
    "Er hat mir gestern einen Arzt angerufen.",
    null
  ],
  [
    "de",
    "Sie hat ihm gestern einen Arzt angerufen.",
    null
  ],
  [
    "de",
    "Der Lehrer hat dem Studenten geholfen.",
    null
  ],
  [
    "de",
    "Ich habe einem Kollegen geholfen.",
    null
  ],
  [
    "de",
    "Er hat mich gestern angerufen.",
    null
  ],
  [
    "de",
    "Ich habe ihn angerufen.",
    null
  ],
  [
    "de",
    "Tom haben gestern fünf Kinder eingeladen.",
    null
  ],
  [
    "de",
    "Den Lehrer haben gestern fünf Kinder eingeladen.",
    null
  ],
  [
    "en",
    "The children who live upstairs plays loudly.",
    "The children who live upstairs play loudly."
  ],
  [
    "en",
    "The woman who lives upstairs play the piano.",
    "The woman who lives upstairs plays the piano."
  ],
  [
    "en",
    "The woman with two children are waiting.",
    "The woman with two children is waiting."
  ],
  [
    "en",
    "The children who lives upstairs plays loudly.",
    "The children who live upstairs play loudly."
  ],
  [
    "en",
    "The woman who live upstairs play the piano.",
    "The woman who lives upstairs plays the piano."
  ],
  [
    "en",
    "The children who live upstairs play loudly.",
    null
  ],
  [
    "en",
    "The woman who lives upstairs plays the piano.",
    null
  ],
  [
    "en",
    "The woman with two children is waiting.",
    null
  ],
  [
    "en",
    "The woman and two children are waiting.",
    null
  ],
  [
    "en",
    "The children who live upstairs play loudly and sing.",
    null
  ],
  [
    "en",
    "The women with two children are waiting.",
    null
  ],
  [
    "en",
    "Neither of the answers is correct.",
    null
  ],
  [
    "en",
    "She has went to work and he have eaten breakfast.",
    "She has gone to work and he has eaten breakfast."
  ],
  [
    "en",
    "I have lived here since three years.",
    "I have lived here for three years."
  ],
  [
    "en",
    "My friend and I is learning English.",
    "My friend and I are learning English."
  ]
] as const;
const notes = [
  [
    "Wenn ich das gewusst hätte, ich hätte dich früher angeruft.",
    "Wenn ich das gewusst hätte, ich hätte dich früher angerufen.",
    "style",
    "Wenn ich das gewusst hätte, hätte ich dich früher angerufen.",
    "اگر این را می‌دانستم زودتر به تو تلفن می‌کردم."
  ],
  [
    "Wenn du Zeit hättest, du könntest mir helfen.",
    null,
    "style",
    "Wenn du Zeit hättest, könntest du mir helfen.",
    ""
  ],
  [
    "Die Entscheidung, die gestern getreffen wurde, betreffen viele Familien.",
    "Die Entscheidung, die gestern getroffen wurde, betreffen viele Familien.",
    "clarify",
    "Die Entscheidung, die gestern getroffen wurde, betrifft viele Familien. · Viele Familien betreffen die Entscheidung, die gestern getroffen wurde.",
    "تصمیمی که دیروز گرفته شد بر خانواده‌های زیادی اثر می‌گذارد."
  ],
  [
    "Die neue Regelung, die gestern beschlossen wurde, betreffen viele Unternehmen.",
    null,
    "clarify",
    "Die neue Regelung, die gestern beschlossen wurde, betrifft viele Unternehmen. · Viele Unternehmen betreffen die neue Regelung, die gestern beschlossen wurde.",
    ""
  ]
] as const;
for (const supportLanguage of ["de","en","fa"] as const) {
  for (const [language,response,expected] of cases) {
    test(supportLanguage + ": " + response, () => {
      const r = buildCorrectionFeedback({language,response,openWriting:true,verdict:"not_assessed",supportLanguage});
      expect(r.correction).toBe(expected);
      expect(r.response).toBe(response);
      expect(r.verdict).toBe("not_assessed");
      if(expected) {
        expect(r.points.length).toBeGreaterThan(0);
        expect(buildCorrectionFeedback({language,response:expected,openWriting:true,verdict:"not_assessed",supportLanguage}).correction).toBeNull();
      }
    });
  }
  for(const [response,expected,kind,example,intendedMeaningFa] of notes) {
    test(supportLanguage + " Hinweis: " + response, () => {
      const r=buildCorrectionFeedback({language:"de",response,openWriting:true,verdict:"not_assessed",supportLanguage,intendedMeaningFa});
      expect(r.correction).toBe(expected);
      expect(r.usageNote?.kind).toBe(kind);
      expect(r.usageNote?.example).toBe(example);
      expect(r.response).toBe(response);
      expect(r.verdict).toBe("not_assessed");
    });
  }
}
