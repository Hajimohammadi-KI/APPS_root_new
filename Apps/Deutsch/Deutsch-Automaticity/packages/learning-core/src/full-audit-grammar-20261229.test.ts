import { expect,test } from "bun:test";
import {buildCorrectionFeedback} from "./correction-feedback";
// Kuratierte Stichprobe: 25 eindeutige Korrekturen, vier Hinweise, elf Kontrollen.
// Kein repraesentatives Lernerkorpus; Stil und Mehrdeutigkeit bleiben unbenotet.
const cases=[
  [
    "en",
    "I have been living here since five years.",
    "I have been living here for five years."
  ],
  [
    "en",
    "She is married with a doctor.",
    "She is married to a doctor."
  ],
  [
    "en",
    "He explained me the problem.",
    "He explained the problem to me."
  ],
  [
    "en",
    "I look forward to hear from you.",
    "I look forward to hearing from you."
  ],
  [
    "en",
    "I did not went to the meeting.",
    "I did not go to the meeting."
  ],
  [
    "en",
    "We discussed about the proposal.",
    "We discussed the proposal."
  ],
  [
    "en",
    "She suggested me to apply.",
    "She suggested that I apply."
  ],
  [
    "en",
    "I am accustomed to work under pressure.",
    null,
    "style",
    "I am accustomed to working under pressure."
  ],
  [
    "en",
    "The news are surprising.",
    "The news is surprising."
  ],
  [
    "en",
    "The police are investigating.",
    null
  ],
  [
    "en",
    "The staff are working late.",
    null
  ],
  [
    "en",
    "Each of the students have a book.",
    "Each of the students has a book."
  ],
  [
    "en",
    "I have not seen her yesterday.",
    "I did not see her yesterday."
  ],
  [
    "en",
    "I can hardly wait to see you.",
    null
  ],
  [
    "en",
    "She told that she was tired.",
    "She said that she was tired."
  ],
  [
    "en",
    "I have a good news.",
    "I have good news."
  ],
  [
    "en",
    "If I would have known, I would have called.",
    null,
    "draftHint",
    "If I had known"
  ],
  [
    "en",
    "Were I you, I would wait.",
    null
  ],
  [
    "en",
    "The book that the students read was difficult.",
    null
  ],
  [
    "en",
    "The results of the analysis shows that the model works.",
    "The results of the analysis show that the model works."
  ],
  [
    "de",
    "Ich freue mich auf dich wiederzusehen.",
    "Ich freue mich darauf, dich wiederzusehen."
  ],
  [
    "de",
    "Ich habe gestern mit meine Schwester gesprochen.",
    "Ich habe gestern mit meiner Schwester gesprochen."
  ],
  [
    "de",
    "Ich danke den Lehrer.",
    null,
    "clarify",
    "Ich danke dem Lehrer. · Ich danke den Lehrern."
  ],
  [
    "de",
    "Er hat den alten Mann geholfen.",
    "Er hat dem alten Mann geholfen."
  ],
  [
    "de",
    "Wir warten auf dem Bus.",
    "Wir warten auf den Bus."
  ],
  [
    "de",
    "Er hat mir das Buch gegeben.",
    null
  ],
  [
    "de",
    "Wegen dem schlechten Wetter bleiben wir zu Hause.",
    null
  ],
  [
    "de",
    "Ich interessiere mich für die Geschichte.",
    null
  ],
  [
    "de",
    "Nachdem er gegessen hat, er geht spazieren.",
    "Nachdem er gegessen hat, geht er spazieren."
  ],
  [
    "de",
    "Die Mutter von zwei Kindern arbeiten heute.",
    "Die Mutter von zwei Kindern arbeitet heute."
  ],
  [
    "de",
    "Meine Mutter und mein Vater arbeitet heute.",
    "Meine Mutter und mein Vater arbeiten heute."
  ],
  [
    "de",
    "Den Mann haben die Kinder gestern gesehen.",
    null
  ],
  [
    "de",
    "Der Student, dessen Mutter in Berlin wohnt, arbeitet hier.",
    null
  ],
  [
    "de",
    "Die Schüler, die im Unterricht zuhören, lernt schneller.",
    "Die Schüler, die im Unterricht zuhören, lernen schneller."
  ],
  [
    "de",
    "Die Lehrerin, die die Kinder unterrichtet, arbeiten hier.",
    "Die Lehrerin, die die Kinder unterrichtet, arbeitet hier."
  ],
  [
    "de",
    "Ich bin seit zwei Jahren hier.",
    null
  ],
  [
    "de",
    "Ich habe ein neuen Auto gekauft.",
    "Ich habe ein neues Auto gekauft."
  ],
  [
    "de",
    "Ich möchte nach dem Deutschland reisen.",
    null,
    "example",
    "Ich möchte nach Deutschland reisen."
  ],
  [
    "de",
    "Sie hat sich bei ihn bedankt.",
    "Sie hat sich bei ihm bedankt."
  ],
  [
    "de",
    "Ich habe gestern die Prüfung bestand.",
    "Ich habe gestern die Prüfung bestanden."
  ]
] as const;
for(const supportLanguage of ["en","de","fa"] as const)for(const [language,response,wanted,kind,example] of cases){
 test(supportLanguage+" "+response,()=>{
  const r=buildCorrectionFeedback({language,response,openWriting:true,verdict:"not_assessed",supportLanguage});
  expect(r.correction).toBe(wanted);
  expect(r.response).toBe(response);
  expect(r.verdict).toBe("not_assessed");
  if(kind==="draftHint")expect(r.draftHint).toContain(example);
  else if(kind){expect(r.usageNote?.kind).toBe(kind);expect(r.usageNote?.example).toBe(example);}
 });
}
