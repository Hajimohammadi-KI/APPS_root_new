// Wiederholung des vorab dokumentierten, gezielten .22-Audits. Keine neue Stichprobe.
// Methodenbezug S1: https://doi.org/10.18653/v1/2025.acl-long.1026; S2: https://doi.org/10.18653/v1/2026.findings-acl.195.
// Keine externen Modelle oder Korpusdaten. Synthetische Minimalpaare; keine reale Fehlerquote.
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {createContext,runInContext} from "node:vm";
import assert from "node:assert/strict";
const baseline=process.argv[2]??"5d4fb1c3";assert.match(baseline,/^[a-f0-9]{7,40}$/u);
const bundle="shared/learning-core/browser/text.js";
const load=source=>{const ctx=createContext({URL,TextEncoder,TextDecoder,structuredClone});runInContext(source,ctx);return ctx.AutomaticityText.buildCorrectionFeedback;};
const data={
  "en": {
    "pairs": [
      [
        "The children doesn't like the soup.",
        "The children don't like the soup."
      ],
      [
        "The number of students are increasing.",
        "The number of students is increasing."
      ],
      [
        "She suggested me to take a break.",
        "She suggested that I take a break."
      ],
      [
        "I look forward to meet you.",
        "I look forward to meeting you."
      ],
      [
        "He has been here since three years.",
        "He has been here for three years."
      ],
      [
        "I have seen him yesterday.",
        "I saw him yesterday."
      ],
      [
        "There is many reasons to wait.",
        "There are many reasons to wait."
      ],
      [
        "She is married with a doctor.",
        "She is married to a doctor."
      ],
      [
        "I am used to wake up early.",
        "I am used to waking up early."
      ],
      [
        "He asked me where was the station.",
        "He asked me where the station was."
      ],
      [
        "He explained me the problem.",
        "He explained the problem to me."
      ],
      [
        "One of my friends live nearby.",
        "One of my friends lives nearby."
      ],
      [
        "The information are useful.",
        "The information is useful."
      ],
      [
        "She didn't went to school.",
        "She didn't go to school."
      ],
      [
        "Despite of the rain, we went outside.",
        "Despite the rain, we went outside."
      ],
      [
        "He prevented me to leave.",
        "He prevented me from leaving."
      ],
      [
        "The teacher made us to rewrite the letter.",
        "The teacher made us rewrite the letter."
      ],
      [
        "She said me that she was tired.",
        "She told me that she was tired."
      ],
      [
        "All the students has finished.",
        "All the students have finished."
      ],
      [
        "The two boxes is heavy.",
        "The two boxes are heavy."
      ],
      [
        "He insisted to pay for dinner.",
        "He insisted on paying for dinner."
      ],
      [
        "I am interested to learning English.",
        "I am interested in learning English."
      ],
      [
        "I have been working here since five months.",
        "I have been working here for five months."
      ],
      [
        "I don't know what does she want.",
        "I don't know what she wants."
      ],
      [
        "She is more taller than her sister.",
        "She is taller than her sister."
      ],
      [
        "He enjoys to swim every morning.",
        "He enjoys swimming every morning."
      ]
    ],
    "controls": [
      "The police have arrived.",
      "A number of students are waiting.",
      "The number of students is increasing.",
      "Neither of the answers is correct.",
      "The children don't like the soup.",
      "The news is surprising.",
      "I look forward to meeting you.",
      "She is used to waking up early.",
      "One of my friends lives nearby.",
      "I have been here for three years.",
      "If you will wait here, I will get the doctor.",
      "The committee have reached their decision.",
      "The committee has reached its decision.",
      "The student in the red jacket likes music.",
      "There are a book and two pens on the desk.",
      "She made him leave.",
      "Despite the rain, we went outside.",
      "He prevented me from leaving.",
      "The teacher made us rewrite the letter.",
      "She told me that she was tired.",
      "All the students have finished.",
      "The two boxes are heavy.",
      "He insisted on paying for dinner.",
      "I am interested in learning English.",
      "I have been working here for five months.",
      "I don't know what she wants.",
      "She is taller than her sister.",
      "He enjoys swimming every morning."
    ]
  },
  "de": {
    "pairs": [
      [
        "Weil ich bin müde, gehe ich nach Hause.",
        "Weil ich müde bin, gehe ich nach Hause."
      ],
      [
        "Ich interessiere mich für dem Kurs.",
        "Ich interessiere mich für den Kurs."
      ],
      [
        "Ich fahre mit mein Bruder nach Berlin.",
        "Ich fahre mit meinem Bruder nach Berlin."
      ],
      [
        "Ich warte seit zwei Stunde.",
        "Ich warte seit zwei Stunden."
      ],
      [
        "Ich möchte heute ins Kino gehen und ich kauft eine Karte.",
        "Ich möchte heute ins Kino gehen und ich kaufe eine Karte."
      ],
      [
        "Das ist der Mann, den mir geholfen hat.",
        "Das ist der Mann, der mir geholfen hat."
      ],
      [
        "Ich habe gestern nach Hause gegangen.",
        "Ich bin gestern nach Hause gegangen."
      ],
      [
        "Ich habe ihr einen Brief geschreibt.",
        "Ich habe ihr einen Brief geschrieben."
      ],
      [
        "Ich freue mich, dass du bist hier.",
        "Ich freue mich, dass du hier bist."
      ],
      [
        "Sie hilft den alte Frau.",
        "Sie hilft der alten Frau."
      ],
      [
        "Die Kinder spielt im Garten.",
        "Die Kinder spielen im Garten."
      ],
      [
        "Wenn ich mehr Zeit hätte, ich würde reisen.",
        "Wenn ich mehr Zeit hätte, würde ich reisen.",
        "v2"
      ],
      [
        "Wir wohnen seit drei Jahr hier.",
        "Wir wohnen seit drei Jahren hier."
      ],
      [
        "Weil ich gestern den Bus verpassen habe, kam ich zu spät.",
        "Weil ich gestern den Bus verpasst habe, kam ich zu spät."
      ],
      [
        "Ich fahre nach die Türkei.",
        "Ich fahre in die Türkei."
      ],
      [
        "Er hat es mir versprocht.",
        "Er hat es mir versprochen."
      ],
      [
        "Sie gab der kleinen Kind einen Stift.",
        "Sie gab dem kleinen Kind einen Stift."
      ],
      [
        "Das ist die Frau, der gestern angekommen ist.",
        "Das ist die Frau, die gestern angekommen ist."
      ],
      [
        "Ich habe mit die nette Frau gesprochen.",
        "Ich habe mit der netten Frau gesprochen."
      ],
      [
        "Die Leute, die gestern kommt, sind müde.",
        "Die Leute, die gestern kamen, sind müde.",
        "context"
      ],
      [
        "Ich bin seit drei Jahre hier.",
        "Ich bin seit drei Jahren hier."
      ],
      [
        "Er fragt mich, ob ich habe Zeit.",
        "Er fragt mich, ob ich Zeit habe."
      ],
      [
        "Ich freue mich auf deinen nett Besuch.",
        "Ich freue mich auf deinen netten Besuch."
      ],
      [
        "Wir haben gestern Pizza geessen.",
        "Wir haben gestern Pizza gegessen."
      ]
    ],
    "controls": [
      "Den alten Mann sehen die Kinder.",
      "Dem neuen Kollegen hilft die Chefin.",
      "Gestern haben uns fünf Kinder besucht.",
      "Das ist der Mann, dem ich geholfen habe.",
      "Ich warte seit zwei Stunden.",
      "Trotz des schlechten Wetters blieben wir draußen.",
      "Ich interessiere mich für den Kurs.",
      "Ich fahre mit meinem Bruder nach Berlin.",
      "Ich freue mich auf dem Fest über den Kuchen.",
      "Am Wochenende haben wir die Kinder besucht.",
      "Er hat den Schlüssel zu Hause vergessen.",
      "Sie sagte, sie sei müde.",
      "Der Frau gegenüber stand ein Kind.",
      "Ich bin gestern nach Hause gegangen.",
      "Die Kinder spielen im Garten.",
      "Ich habe sie kommen sehen.",
      "Weil ich gestern den Bus verpasst habe, kam ich zu spät.",
      "Ich fahre in die Türkei.",
      "Er hat es mir versprochen.",
      "Sie gab dem kleinen Kind einen Stift.",
      "Das ist die Frau, die gestern angekommen ist.",
      "Ich habe mit der netten Frau gesprochen.",
      "Die Leute, die gestern kamen, sind müde.",
      "Ich bin seit drei Jahren hier.",
      "Er fragt mich, ob ich Zeit habe.",
      "Ich freue mich auf deinen netten Besuch.",
      "Ich habe die Kinder im Garten spielen sehen.",
      "Wir haben gestern Pizza gegessen."
    ]
  }
};
const langs=["en","de","fa"];
function evaluate(check,language){
 const failures=[];const rows=data[language];let exact=0,unchanged=0,clearNotes=0;
 for(const [response,wanted,kind] of rows.pairs){
  let pass=true;
  for(const supportLanguage of langs){
   const r=check({language,response,openWriting:true,verdict:"not_assessed",supportLanguage});
   const validBase=r.response===response&&r.verdict==="not_assessed";
   const correct=kind==="v2"?(r.correction===wanted || r.usageNote?.kind==="grammar"&&r.usageNote?.example===wanted)
    :kind==="context"?(r.correction===wanted || (r.usageNote?.kind==="clarify"&&JSON.stringify(r.usageNote).includes("kamen")&&(r.correction===null||r.correction==="Die Leute, die gestern kommen, sind müde.")))
    :r.correction===wanted;
   if(!validBase||!correct){pass=false;failures.push({language,response,wanted,supportLanguage,actual:r.correction,note:r.usageNote?.kind,example:r.usageNote?.example});}
  }
  if(pass){exact++;if(kind)clearNotes++;}
 }
 for(const response of rows.controls){
  let pass=true;for(const supportLanguage of langs){const r=check({language,response,openWriting:true,verdict:"not_assessed",supportLanguage});if(r.correction!==null||r.response!==response||r.verdict!=="not_assessed"){pass=false;failures.push({language,response,supportLanguage,control:true,actual:r.correction});}}
  if(pass)unchanged++;
 }
 return {cases:rows.pairs.length,passed:exact,contextAwareNotes:clearNotes,controls:rows.controls.length,unchanged,failures};
}
const oldCheck=load(execFileSync("git",["show",baseline+":"+bundle],{encoding:"utf8",maxBuffer:20*1024*1024})),newCheck=load(readFileSync(bundle,"utf8"));
const report=Object.fromEntries(["en","de"].map(language=>[language,{baseline:evaluate(oldCheck,language),candidate:evaluate(newCheck,language)}]));
console.log(JSON.stringify({baseline,candidate:"2026.12.30.23",report},null,2));
for(const r of Object.values(report)){assert.equal(r.candidate.passed,r.candidate.cases);assert.equal(r.candidate.unchanged,r.candidate.controls);}
