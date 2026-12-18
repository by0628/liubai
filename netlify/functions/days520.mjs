import { getStore } from "@netlify/blobs";
const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET,POST,DELETE,OPTIONS","Access-Control-Allow-Headers":"Content-Type,X-Author-Pass"};
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"Content-Type":"application/json",...CORS}});
export default async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:CORS});
 const store=getStore({name:"days520",consistency:"strong"});
 const path=new URL(req.url).pathname;
 const load=async()=>(await store.get("entries:v1",{type:"json"}))||[];
 try{
  if(path.endsWith("/list")&&req.method==="GET")return json({entries:(await load()).sort((a,b)=>b.ts-a.ts)});
  if(path.endsWith("/daily")&&req.method==="GET"){
   const d=(await store.get("daily:v1",{type:"json"}))||[];
   return json({entries:d.sort((a,b)=>b.ts-a.ts)});
  }
  if(path.endsWith("/daily")&&req.method==="POST"){
   const b=await req.json().catch(()=>({}));
   const text=String(b.text||"").trim().slice(0,1000);
   if(!text)return json({error:"内容是空的"},400);
   const d=(await store.get("daily:v1",{type:"json"}))||[];
   const entry={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),text,ts:Date.now()};
   d.push(entry);await store.setJSON("daily:v1",d);
   return json({entry});
  }
  if(path.endsWith("/post")&&req.method==="POST"){
   const b=await req.json().catch(()=>({}));
   const name=String(b.name||"匿名").trim().slice(0,20)||"匿名";
   const text=String(b.text||"").trim().slice(0,300);
   if(!text)return json({error:"内容是空的"},400);
   const entries=await load();
   if(entries.length>=500)return json({error:"留言满了"},429);
   const entry={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),name,text,ts:Date.now()};
   entries.push(entry);await store.setJSON("entries:v1",entries);
   return json({entry});
  }
  const del=path.match(/\/entry\/([^/]+)$/);
  if(del&&req.method==="DELETE"){
   const m=await getStore({name:"liubai",consistency:"strong"}).get("meta:v1",{type:"json"});
   if(!m||req.headers.get("X-Author-Pass")!==m.pass)return json({error:"口令不对"},401);
   await store.setJSON("entries:v1",(await load()).filter(e=>e.id!==decodeURIComponent(del[1])));
   return json({ok:true});
  }
  return json({error:"not found"},404);
 }catch(e){return json({error:String(e&&e.message||e)},500);}
};
