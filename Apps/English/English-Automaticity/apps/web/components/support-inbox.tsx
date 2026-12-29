"use client";
import {useEffect,useRef,useState} from "react";
import { feedbackCategoryLabel, type FeedbackCategory } from "@automaticity/learning-core/feedback";
type Lang = "en" | "de";
type Receipt = {id:string; token:string; status:string; reply?:string; updatedAt?:string};
const endpoint="/api/support-inbox";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
const tokenPattern=/^[A-Za-z0-9_-]{43}$/u;
const receiptKey=(lang:Lang)=>"automaticity:support-inbox:v1:"+lang;
const label=(lang:Lang,en:string,de:string)=>lang==="en"?en:de;
function readReceipts(lang:Lang):Receipt[]{
  const raw=localStorage.getItem(receiptKey(lang));
  if(!raw)return [];
  const parsed:unknown=JSON.parse(raw);
  if(!Array.isArray(parsed)||parsed.length>100||parsed.some(r=>!r||!uuid.test(r.id)||!tokenPattern.test(r.token)||typeof r.status!=="string"))throw Error("receipt_storage");
  return parsed;
}
function saveReceipt(lang:Lang,receipt:Receipt):Receipt[]{
  const previous=readReceipts(lang);
  const next=previous.filter(r=>r.id!==receipt.id);
  if(next.length>=100)throw Error("receipt_capacity");
  next.unshift(receipt);
  const bytes=JSON.stringify(next);
  localStorage.setItem(receiptKey(lang),bytes);
  if(localStorage.getItem(receiptKey(lang))!==bytes)throw Error("receipt_storage");
  return next;
}
function base64(bytes:Uint8Array){
  let binary="";for(let i=0;i<bytes.length;i+=0x4000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x4000));
  return btoa(binary);
}
async function request(path:string,body?:unknown){
  const res=await fetch(path,{cache:"no-store",credentials:"same-origin",signal:AbortSignal.timeout(20000),...(body===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})});
  const result=await res.json().catch(()=>({}));
  if(!res.ok)throw Error(String(result?.error??res.status));
  return result;
}
type Snapshot={category:FeedbackCategory;message:string;release:string;page:string;screenshot:File|null};
function same(a:Snapshot|null,b:Snapshot){return !!a&&a.category===b.category&&a.message===b.message&&a.release===b.release&&a.page===b.page&&a.screenshot===b.screenshot;}
export function SupportInboxSubmit({language,category,message,release,screenshot,processing,page}:{language:Lang; category:FeedbackCategory;message:string;release:string;screenshot:File|null;processing:boolean;page:()=>string}){
  const t=(en:string,de:string)=>label(language,en,de);
  const [available,setAvailable]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState("");
  const [receipts,setReceipts]=useState<Receipt[]>([]),[consent,setConsent]=useState<Snapshot|null>(null);
  const [confirmWithdraw,setConfirmWithdraw]=useState<string|null>(null);
  const inFlight=useRef(false);
  const pending=useRef<{snapshot:Snapshot;receipt:Receipt}|null>(null);
  const current:Snapshot={category,message:message.trim(),release,page:page(),screenshot};
  useEffect(()=>{
    try{setReceipts(readReceipts(language));}catch{setStatus(t("Saved tracking codes cannot be read. They have not been overwritten.","Gespeicherte Quittungen sind nicht lesbar und bleiben unverändert."));}
    let active=true;request(endpoint).then(x=>{if(active)setAvailable(x.available===true);}).catch(()=>{});
    return()=>{active=false;};
  },[language]);
  async function send(){
    if(inFlight.current||processing||!available||!same(consent,current)||(!current.message&&!current.screenshot))return;
    inFlight.current=true;setBusy(true);setStatus("");
    try{
      const snapshot=current;
      // Eine Quittung wird vor der Übertragung lokal gespeichert. Bei Timeout
      // kann derselbe unveränderte Bericht mit derselben ID erneut gesendet werden.
      let receipt=pending.current&&same(pending.current.snapshot,snapshot)?pending.current.receipt:null;
      if(!receipt){
        receipt={id:crypto.randomUUID(),token:base64(crypto.getRandomValues(new Uint8Array(32))).replaceAll("+","-").replaceAll("/","_").replace(/=+$/u,""),status:"pending"};
        setReceipts(saveReceipt(language,receipt));pending.current={snapshot,receipt};
      }
      const attachment=snapshot.screenshot?{mime:snapshot.screenshot.type,base64:base64(new Uint8Array(await snapshot.screenshot.arrayBuffer()))}:undefined;
      const result=await request(endpoint,{action:"create",id:receipt.id,token:receipt.token,category:snapshot.category,message:snapshot.message,page:snapshot.page,release:snapshot.release,...(attachment?{attachment}:{}),consent:true});
      if(result.id!==receipt.id)throw Error("unexpected_receipt");
      setReceipts(saveReceipt(language,{...receipt,status:"new"}));pending.current=null;setConsent(null);
      setStatus(t("Sent privately. Your report number is "+receipt.id,"Privat gesendet. Deine Vorgangsnummer: "+receipt.id));
    }catch{setStatus(t("Delivery could not be confirmed. Your report is not cleared. Check its receipt or retry the same report.","Der Versand konnte nicht bestätigt werden. Dein Bericht bleibt erhalten. Prüfe die Quittung oder versuche denselben Bericht erneut."));}
    finally{inFlight.current=false;setBusy(false);}
  }
  async function checkReceipt(r:Receipt,action:"status"|"withdraw"){
    if(inFlight.current)return;inFlight.current=true;setBusy(true);setStatus("");
    try{
      const result=await request(endpoint,{action,id:r.id,token:r.token});
      const next={...r,status:action==="withdraw"?"withdrawn":String(result.status??"new"),reply:typeof result.reply==="string"?result.reply:"",updatedAt:result.updatedAt};
      setReceipts(saveReceipt(language,next));setConfirmWithdraw(null);if(action==="withdraw"&&pending.current?.receipt.id===r.id){pending.current=null;setConsent(null);}
      if(action==="withdraw")setStatus(t("Your report was withdrawn.","Dein Bericht wurde zurückgezogen."));
    }catch{setStatus(t("Could not check the report. It may still be pending; try later.","Status konnte nicht geprüft werden. Der Bericht ist möglicherweise noch offen; versuche es später."));}
    finally{inFlight.current=false;setBusy(false);}
  }
  return <section className="grid gap-3 rounded-xl border p-3" aria-label={t("Private support inbox","Privates Support-Postfach")} data-support-inbox="">
    <h3 className="font-semibold">{t("Contact private support","Privaten Support kontaktieren")}</h3>
    {!available?<p role="status">{t("Direct delivery is not currently enabled. You can still download or share your report.","Der direkte Versand ist derzeit nicht aktiviert. Du kannst deinen Bericht dennoch speichern oder teilen.")}</p>:<>
      <p className="text-sm">{t("Only your selected message, category, app version, page path and optional image will be stored privately by the app owner. Do not include names, account details or passwords.","Nur die gewählte Nachricht, Kategorie, App-Version, der Seitenpfad und das optionale Bild werden privat gespeichert. Keine Namen, Kontodetails oder Passwörter angeben.")}</p>
      <p lang="fa" dir="rtl" className="text-sm">فقط متن و عکس انتخاب‌شده به همراه اطلاعات فنی لازم، با رضایت تو در صندوق خصوصی پشتیبانی ذخیره می‌شود. از همین بخش می‌توانی پیگیری و حذف کنی.</p>
      <label className="flex items-start gap-2"><input type="checkbox" data-support-consent="" checked={same(consent,current)} disabled={busy||processing||(!current.message&&!screenshot)} onChange={event=>setConsent(event.target.checked?current:null)} /> <span>{t("I have reviewed the selected information and agree to send it privately to support.","Ich habe die gewählten Angaben geprüft und stimme dem privaten Versand an den Support zu.")}</span></label>
      <button type="button" className="rounded-lg border px-3 py-2 font-semibold" data-support-send="" disabled={busy||processing||!same(consent,current)||(!current.message&&!screenshot)} onClick={()=>void send()}>{busy?t("Working…","Bitte warten…"):t("Send to support","An Support senden")}</button>
    </>}
    <p role="status" aria-live="polite">{status}</p>
    <details><summary>{t("My reports and replies","Meine Berichte und Antworten")}</summary>
      {!receipts.length?<p>{t("No tracking codes saved on this browser.","Auf diesem Browser sind keine Quittungen gespeichert.")}</p>:<ul className="grid gap-3">{receipts.map(r=><li key={r.id} className="grid gap-2 rounded-lg border p-2"><span className="break-all" dir="ltr">{r.id}</span><p>{t("Status: ","Status: ")}{r.status}</p>{r.reply&&<p className="whitespace-pre-wrap break-words" dir="auto">{r.reply}</p>}<div className="flex flex-wrap gap-2"><button type="button" disabled={busy||r.status==="withdrawn"} onClick={()=>void checkReceipt(r,"status")}>{t("Check reply","Antwort prüfen")}</button>{r.status!=="withdrawn"&&(confirmWithdraw===r.id?<><button type="button" disabled={busy} onClick={()=>void checkReceipt(r,"withdraw")}>{t("Confirm withdrawal","Rückzug bestätigen")}</button><button type="button" onClick={()=>setConfirmWithdraw(null)}>{t("Cancel","Abbrechen")}</button></>:<button type="button" disabled={busy} onClick={()=>setConfirmWithdraw(r.id)}>{t("Withdraw report","Bericht zurückziehen")}</button>)}</div></li>)}</ul>}
    </details>
  </section>;
}
type Ticket={id:string;category:FeedbackCategory;createdAt:string;status:string;message?:string;page?:string;release?:string;reply?:string;attachment?:{mime:string;base64:string};etag?:string};
export function SupportInboxDashboard({language}:{language:Lang}){
  const t=(en:string,de:string)=>label(language,en,de);
  const [items,setItems]=useState<Ticket[]>([]),[cursor,setCursor]=useState<string|null>(null),[ticket,setTicket]=useState<Ticket|null>(null),[status,setStatus]=useState(""),[reply,setReply]=useState(""),[state,setState]=useState("in_progress"),[busy,setBusy]=useState(false),[confirm,setConfirm]=useState(false);
  const path=endpoint+"/review";
  async function refresh(more=false){setBusy(true);try{const result=await request(more&&cursor?path+"?cursor="+encodeURIComponent(cursor):path);const next=Array.isArray(result.items)?result.items:[];setItems(previous=>more?[...previous,...next.filter((item:Ticket)=>!previous.some(old=>old.id===item.id))]:next);setCursor(typeof result.cursor==="string"?result.cursor:null);setStatus("");}catch{setStatus(t("Inbox unavailable or access denied.","Postfach nicht verfügbar oder Zugriff verweigert."));}finally{setBusy(false);}}
  async function detail(id:string){setBusy(true);setConfirm(false);try{const result=await request(path,{action:"detail",id});const item=result.item??result;setTicket(item);setReply(item.reply??"");setState(item.status==="new"?"in_progress":item.status);setStatus("");}catch{setStatus(t("Could not open report.","Bericht konnte nicht geöffnet werden."));}finally{setBusy(false);}}
  async function change(action:"update"|"delete"){
    if(!ticket||busy)return;setBusy(true);try{await request(path,{action,id:ticket.id,etag:ticket.etag,...(action==="update"?{status:state,reply}:{})});setStatus(t("Saved.","Gespeichert."));setTicket(null);setConfirm(false);await refresh(false);}catch{setStatus(t("Change not confirmed; reload the report before retrying.","Änderung nicht bestätigt; Bericht vor erneutem Versuch neu laden."));}finally{setBusy(false);}
  }
  useEffect(()=>{void refresh(false)},[]);
  const image=ticket?.attachment&&["image/png","image/jpeg"].includes(ticket.attachment.mime)?ticket.attachment:null;
  return <section className="my-4 grid gap-3 rounded-xl border p-4" data-support-inbox-dashboard=""><h2 className="font-semibold">{t("Private support inbox","Privates Support-Postfach")}</h2><button type="button" disabled={busy} onClick={()=>void refresh(false)}>{t("Refresh reports","Berichte aktualisieren")}</button><p role="status">{status}</p>
    <ul className="grid gap-2">{items.map(r=><li key={r.id}><button type="button" disabled={busy} className="break-all underline" onClick={()=>void detail(r.id)}>{feedbackCategoryLabel(language,r.category)} · {r.status} · {r.createdAt} · {r.id}</button></li>)}</ul>{cursor&&<button type="button" disabled={busy} onClick={()=>void refresh(true)}>{t("Load more","Weitere laden")}</button>}
    {ticket&&<article className="grid gap-2 rounded-xl border p-3"><h3 dir="ltr">{ticket.id}</h3><span dir="ltr">{ticket.release} · {ticket.page}</span><p className="whitespace-pre-wrap break-words" dir="auto">{ticket.message}</p>
      {image&&<><img alt={t("Learner-selected screenshot","Vom Lernenden gewählter Screenshot")} className="max-w-full rounded-lg" src={"data:"+image.mime+";base64,"+image.base64}/><a download={image.mime==="image/png"?"screenshot.png":"screenshot.jpg"} href={"data:"+image.mime+";base64,"+image.base64}>{t("Download screenshot","Screenshot herunterladen")}</a></>}
      <label>{t("Status","Status")} <select value={state} onChange={e=>setState(e.target.value)}><option value="new">{t("Received","Eingegangen")}</option><option value="in_progress">{t("Reviewing","In Prüfung")}</option><option value="resolved">{t("Resolved","Erledigt")}</option></select></label>
      <label>{t("Reply to learner","Antwort an Lernenden")}<textarea rows={4} maxLength={1500} className="w-full rounded border p-2" value={reply} onChange={e=>setReply(e.target.value)}/></label>
      <button type="button" disabled={busy} onClick={()=>void change("update")}>{t("Save reply and status","Antwort und Status speichern")}</button>
      {confirm?<><button type="button" disabled={busy} onClick={()=>void change("delete")}>{t("Confirm deletion","Löschen bestätigen")}</button><button type="button" onClick={()=>setConfirm(false)}>{t("Cancel","Abbrechen")}</button></>:<button type="button" onClick={()=>setConfirm(true)}>{t("Delete report","Bericht löschen")}</button>}
    </article>}
  </section>;
}
