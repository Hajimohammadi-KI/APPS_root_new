import { reviewFiller } from "./review-results";

// Fixed program only. Learner text and media never become JavaScript source.
// Validate the text before download so reviewers can fix missing explanations
// without having to reconstruct their answers after the files are returned.
export const saveResponse = `"use strict";
const filler = ${reviewFiller.toString()};
const form = document.querySelector("form");
const statusLine = document.querySelector("[role=status]");
const footer=statusLine.parentElement;
const viewed = new Set();
const articles = [...form.querySelectorAll("article")];
for(const article of articles){
 const details = article.querySelector("details");
 details.addEventListener("toggle",()=>{ if(details.open) viewed.add(article); });
}
const audio = form.querySelector("audio");
let played = false;
if(audio)audio.addEventListener("ended",()=>{
 const ranges=audio.played;
 const duration=Number.isFinite(audio.duration)?audio.duration:audio.currentTime;
 if(duration>0 && ranges.length===1 && ranges.start(0)<0.15 && ranges.end(0)>=duration-0.15)played=true;
});
form.addEventListener("input", (event) => {
  event.target.setCustomValidity("");
  statusLine.textContent = "";
  footer.append(statusLine);
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  for(const article of articles){
    const unusable = audio && article.querySelector("input:checked")?.value==="unusable";
    if(unusable)continue;
    if(audio&&!played){
      statusLine.textContent=form.dataset.listen;
      audio.before(statusLine);
      audio.focus();
      return;
    }
    if(!viewed.has(article)&&!article.querySelector("details").open){
      statusLine.textContent=form.dataset.read;
      article.querySelector("details").before(statusLine);
      article.querySelector("summary").focus();
      return;
    }
  }
  for (const field of form.querySelectorAll("textarea, input[type=text]")) {
    if (field.id !== "reviewer" && filler.test(field.value.replace(/[^\\p{L}\\p{N}]/gu, ""))) {
      field.setCustomValidity(document.body.dataset.required);
      field.reportValidity();
      return;
    }
  }
  const rows = articles.map(article => ({
    id: article.dataset.id,
    verdict: article.querySelector("input:checked").value,
    observation: article.querySelector("[data-observation]").value.trim(),
    next: article.querySelector("[data-next]").value.trim()
  }));
  const result = {
    format: form.dataset.format, kind: form.dataset.kind, language: form.dataset.language,
    reviewer: document.querySelector("#reviewer").value,
    qualification: document.querySelector("#qualification").value.trim(),
    independent: document.querySelector("#independent").checked,
    exposure: audio ? (rows[0].verdict==="unusable"?"unusable":"played") : "opened",
    rows
  };
  const file = new Blob([JSON.stringify(result,null,2)], {type:"application/json"});
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = [result.language,result.kind,rows[0].id.slice(0,12),result.reviewer].join("-")+".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),10000);
  footer.append(statusLine);
  statusLine.textContent = document.body.dataset.saved;
});`;

export const sheetStyle = `
* { box-sizing:border-box }
body{margin:0;background:#f3f7f8;color:#16363d;font:16px/1.58 system-ui,Tahoma,sans-serif}
main{width:min(100%,800px);margin:auto;padding:clamp(14px,4vw,36px);overflow-wrap:anywhere}
header{border-top:5px solid #00665e;padding:12px 0}
h1,h2{line-height:1.26;margin:.55em 0}
h1{font-size:clamp(1.55rem,4vw,2.1rem)}h2{font-size:1.19rem}
small{font-size:.875rem;color:#395c63}
section,article,footer{margin:16px 0;background:white;border:1px solid #cddfe1;border-radius:16px;padding:clamp(14px,3vw,24px)}
p{white-space:pre-wrap;margin:.5em 0}
label,legend,summary{font-weight:620}
summary{cursor:pointer;min-height:44px;padding:10px 0}
details{border-block:1px solid #cddfe1;margin-block:12px}
label{display:block;margin:12px 0}
audio,textarea,input[type=text]{display:block;width:100%;margin-top:8px;max-width:100%}
textarea,input[type=text]{border:1px solid #79929b;border-radius:9px;padding:10px;font:inherit;min-height:46px;color:inherit}
textarea{min-height:96px;resize:vertical}
fieldset{min-width:0;margin:16px 0 0;padding:0;border:0}
fieldset label,.attest{display:flex;align-items:center;gap:12px;padding:8px 10px;min-height:44px;border-radius:9px;background:#f2f6f7;margin:6px 0}
fieldset label:has(:checked){background:#daf4ed;box-shadow:inset 0 0 0 2px #007766}
input{accent-color:#00675e}
input:not([type=text]){flex:none;width:20px;height:20px}
button{color:white;background:#00675e;font:inherit;font-weight:bold;border:0;border-radius:10px;min-height:48px;padding:10px 16px;cursor:pointer;margin-top:12px}
:focus-visible{outline:3px solid #176aab;outline-offset:3px}
blockquote{border-inline-start:4px solid #007568;background:#edf8f6;padding:14px;margin:12px 0;white-space:pre-wrap}
@media print{body{background:white}button,audio{display:none}article{break-before:page}label,fieldset{break-inside:avoid}}
`;
