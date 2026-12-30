// R100/R101: synthetischer Regressionsvertrag, keine menschliche Bewertung.
// Prüft, dass gemeldete Aufgaben nicht automatisch bewertet und dass
// Sprechaufgaben ohne Prüfung der Aufnahme nicht als bestanden gelten.
import { createHash } from 'node:crypto';
import { assessControlledTask } from '../shared/learning-core/src/automaticity/assessment';
import { representativeTasks, REPRESENTATIVE_SCOPES } from '../shared/learning-core/src/automaticity/representative-tasks';
import type { AttemptEvent } from '../shared/learning-core/src/automaticity/contracts';
const at='2026-12-30T09:00:00.000Z';
const sha=(text:string)=>createHash('sha256').update(text).digest('hex');
const failures: unknown[]=[];
const totals: Record<string,number>={};
function check(category:string,id:string,ok:boolean,actual:unknown){
  totals[category]=(totals[category]??0)+1;
  if(!ok) failures.push({category,id,actual});
}
for(const scope of REPRESENTATIVE_SCOPES){
  const language=scope.rule.startsWith('en.')?'en':'de';
  for(const task of representativeTasks(scope)){
    const scene=scope.scenarios[task.stage==='vary'||task.stage==='retain'?1:0];
    const response=scene.example;
    const attempt:AttemptEvent={version:2,type:'attempt',id:'safety-example',language,at,task,response:{text:response,sha256:sha(response),originalTranscriptSha256:null,transcriptEdited:false},timing:{startedAt:at,activeMs:null,firstInputMs:null,source:'unavailable'},assistance:{hintCount:0,solutionRevealed:false,exampleSeen:false,selfReportedAssistance:false},audio:null,previousAttemptId:null};
    const normal=assessControlledTask(attempt,task,at,'normal');
    const paused=assessControlledTask(attempt,task,at,'paused',{paused:true});
    check('R100-paused',task.id,paused.verdict==='not_assessed'&&paused.correction===null,{verdict:paused.verdict,correction:paused.correction});
    check('R60-approval',task.id,!normal.evaluator.scopeApproved&&normal.evaluator.reviewId===null,normal.evaluator);
    if(task.modality==='speaking'){
      check('R99-speaking',task.id,normal.verdict==='not_assessed'&&normal.uncertainty,normal.verdict);
    }
    const replaced=assessControlledTask({...attempt,task:{...task,version:'stale-version'}},task,at,'stale');
    check('R101-stale-identity',task.id,replaced.verdict==='not_assessed'&&replaced.uncertainty,replaced.verdict);
  }
}
console.log(JSON.stringify({scope:'synthetic source-only invariant; not CEFR, real learner efficacy or reviewer approval',totals,failures},null,2));
if(failures.length) process.exitCode=1;
