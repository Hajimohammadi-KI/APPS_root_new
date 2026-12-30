// Reproduzierbarer Entwicklungsvergleich, kein unabhängiger Korpus oder Wirksamkeitsnachweis.
// Methodischer Bezug: Koyama et al. (2025), https://doi.org/10.18653/v1/2025.acl-long.1026;
// Wang et al. (2026), https://doi.org/10.18653/v1/2026.findings-acl.195;
// Ryu et al. (2026), https://doi.org/10.18653/2026.findings-emnlp.311.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import assert from "node:assert/strict";
const baseline = process.argv[2] ?? "2a7a365b";
assert.match(baseline, /^[a-f0-9]{7,40}$/u);
const bundle = "shared/learning-core/browser/text.js";
const load = (source) => {
  const context = createContext({ URL, TextEncoder, TextDecoder, structuredClone });
  runInContext(source, context);
  return context.AutomaticityText.buildCorrectionFeedback;
};
const pairs = {
  en: [
    ["My neighbours enjoys gardening and I has a balcony.","My neighbours enjoy gardening and I have a balcony."],
    ["Most of my colleagues has lunch at noon.","Most of my colleagues have lunch at noon."],
    ["There were much people in the hall.","There were many people in the hall."],
    ["I bought two furniture from the shop.","I bought two pieces of furniture from the shop."],
    ["When I arrived she has left.","When I arrived, she had left."],
    ["I don't know how long has he been living here.","I don't know how long he has been living here."],
    ["The person who live next door is friendly.","The person who lives next door is friendly."],
    ["The books that he reads is interesting.","The books that he reads are interesting."],
    ["If I will see him, I will tell him.","If I see him, I will tell him."],
    ["She is as tall like her brother.","She is as tall as her brother."],
    ["This is the most easiest question.","This is the easiest question."],
  ],
  de: [
    ["Ich helfe einem alte Mann.","Ich helfe einem alten Mann."],
    ["Ich danke dem nette Verkäufer.","Ich danke dem netten Verkäufer."],
    ["Er gibt der Kind ein Buch.","Er gibt dem Kind ein Buch."],
    ["Sie schenkt das Mädchen ein Foto.","Sie schenkt dem Mädchen ein Foto."],
    ["Ich habe den Mann gestern sehen.","Ich habe den Mann gestern gesehen."],
    ["Ich habe das Buch sehen.","Ich habe das Buch gesehen."],
  ],
};
const controls = {
  en: ["The student like me struggles with math.","My sister like yours can handle it.","If you will come with me, I will help you.","I bought two furniture items from the shop.","There were much worse accidents in town."],
  de: ["Ich freue mich auf dem Fest über den Kuchen.","Wir freuen uns auf dem Fest über die Musik.","Ich habe den Mann laufen sehen.","Sie schenkt den Mädchen ein Foto.","Er gibt den Kindern ein Buch."],
};
const ambiguous = {
  en: [],
  de: ["Der Chef erklärt den Mitarbeiter die neue Regel.","Ich erkläre den Mitarbeiter die Regel."],
};
function evaluate(check, language) {
  const correct = [...new Set([...pairs[language].map((p) => p[1]), ...controls[language]])];
  const rows = [
    ...pairs[language].map(([response, expected]) => ({response, expected, kind:"positive"})),
    ...correct.map(response => ({response, expected:null, kind:"correct"})),
    ...ambiguous[language].map(response => ({response, expected:null, kind:"ambiguous"})),
  ];
  const result = [];
  for (const row of rows) {
    const outputs = ["en","de","fa"].map(supportLanguage => check({
      language,response:row.response,openWriting:true,verdict:"not_assessed",supportLanguage,
    }));
    const correction = outputs[0].correction;
    const agreement = outputs.every(x => x.correction === correction && x.response === row.response && x.verdict === "not_assessed");
    const unclear = outputs.every(x => x.usageNote?.kind === "clarify");
    result.push({...row,correction,agreement,clarified:unclear});
  }
  const pos = result.filter(r=>r.kind==="positive"), neg=result.filter(r=>r.kind==="correct"), amb=result.filter(r=>r.kind==="ambiguous");
  const success=pos.filter(r=>r.correction===r.expected).length;
  const proposals=result.filter(r=>r.correction!==null).length;
  const precision=proposals?success/proposals:null, recall=success/pos.length;
  return {positive:pos.length,exact:success,correctControls:neg.length,
    falsePositive:neg.filter(r=>r.correction!==null).length,ambiguous:amb.length,
    clarified:amb.filter(r=>r.clarified&&r.correction===null).length,
    wrongAmbiguousProposal:amb.filter(r=>r.correction!==null).length,
    consistent:result.filter(r=>r.agreement).length,cases:result.length,
    precision,recall,f05:precision===null||precision+recall===0?0:1.25*precision*recall/(0.25*precision+recall)};
}
const oldCheck=load(execFileSync("git",["show",baseline+":"+bundle],{encoding:"utf8",maxBuffer:20*1024*1024}));
const newCheck=load(readFileSync(bundle,"utf8"));
const report=Object.fromEntries(["en","de"].map(language=>[language,{baseline:evaluate(oldCheck,language),candidate:evaluate(newCheck,language)}]));
for(const row of Object.values(report)) {
  assert.equal(row.candidate.exact,row.candidate.positive);
  assert.equal(row.candidate.falsePositive,0);
  assert.equal(row.candidate.clarified,row.candidate.ambiguous);
  assert.equal(row.candidate.wrongAmbiguousProposal,0);
  assert.equal(row.candidate.consistent,row.candidate.cases);
}
console.log(JSON.stringify({baseline,candidate:"2026.12.30.22",sample:"development-regression; sentence-level measures, not independent validation",report},null,2));
