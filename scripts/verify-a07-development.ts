// Nur selbst verfasste Entwicklungsdaten, kein unabhängiger Benchmark.
// Keine Learner-Daten, Ausgaben, API-Aufrufe oder Produktionsfreigabe.
import assert from "node:assert/strict";
import { sample } from "../research/assessment-benchmark/advanced-writing-sample";
import { meaningPairs } from "../research/assessment-benchmark/paired-meaning-sample";
import { score, summarise } from "../research/assessment-benchmark/advanced-writing";
import { buildCorrectionFeedback } from "../shared/learning-core/src/correction-feedback";

// Entwicklungsuntergrenzen, nicht psychometrische Validierungswerte.
const floors = {advanced:{en:30,de:24},meaning:{en:3,de:3}} as const;
let count=0;
for(const [set,items] of [["advanced",sample],["meaning",meaningPairs]] as const) {
  for(const language of ["en","de"] as const) {
    const cases=items.filter(item=>item.language===language);
    const rows=cases.map(item=>{
      const result=buildCorrectionFeedback({
        language,response:item.text,openWriting:true,verdict:"not_assessed",supportLanguage:language,
      });
      assert.equal(result.response,item.text,item.id);
      assert.equal(result.verdict,"not_assessed",item.id);
      return score(item,result.correction?{action:"edit",replacement:result.correction}:{action:"unsure",replacement:""});
    });
    const report=summarise(rows);
    assert.equal(report.flawed,set==="advanced"?30:18);
    assert.equal(report.clean,report.flawed);
    assert.equal(report.invalid,0);
    assert.equal(report.overedit,0);
    assert.equal(report.protectedChanges,0);
    assert.ok(report.exact>=floors[set][language]);
    count+=rows.length;
    console.log(JSON.stringify({set,language,...report}));
  }
}
assert.equal(count,192);
console.log("PASS 192 authored development cases; not a CEFR or real learner quality estimate.");
