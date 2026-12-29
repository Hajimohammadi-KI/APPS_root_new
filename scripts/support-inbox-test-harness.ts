import { supportInboxResponse,supportInboxReviewResponse, supportInboxNotificationsResponse,type SupportStore } from "../shared/learning-core/src/support-inbox-server";
// Nur im Speicher abgelegte synthetische Testberichte; keine Blob- oder Produktionsverbindung.
const values=new Map<string,any>();let writes=0;
const store:SupportStore={
 async read(path){return values.get(path)??null;},
 async readSummary(path){const r=values.get(path)?.ticket;return r?{id:r.id,category:r.category,createdAt:r.createdAt,status:r.status}:null;},
 async write(path,ticket,etag){if((values.get(path)?.etag??null)!==etag)throw Error("conflict");const next="etag-"+(++writes);values.set(path,{ticket,etag:next});return next;},
 async remove(path,etag){if(values.get(path)?.etag!==etag)throw Error("conflict");values.delete(path);},
 async list(prefix,limit,cursor){const all=[...values.keys()].filter(k=>k.startsWith(prefix)),start=cursor?Number(cursor):0;return {paths:all.slice(start,start+limit),...(start+limit<all.length?{cursor:String(start+limit)}:{})};}
};
const server=Bun.serve({hostname:"127.0.0.1",port:0,async fetch(request){
 const url=new URL(request.url);const lang=url.searchParams.get("lang")==="de"?"de":"en";url.searchParams.delete("lang");
 const req=new Request(url,{method:request.method,headers:request.headers,...(request.method==="POST"?{body:request.body}:{})});
 const opts={store,enabled:true,authorize:async()=>null,limit:()=>true,notify:()=>{},notifySecret:Buffer.alloc(32,23).toString("base64url")};
 return url.pathname.endsWith("/review")?supportInboxReviewResponse(req,lang,opts):url.pathname.endsWith("/notifications")?supportInboxNotificationsResponse(req,lang,opts):supportInboxResponse(req,lang,opts);
}});
console.log("HARNESS "+server.port);
