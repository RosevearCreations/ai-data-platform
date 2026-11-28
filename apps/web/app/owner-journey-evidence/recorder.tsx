"use client";
import {useState,type FormEvent} from "react";
const apps=["ICAMP","YARD_WORKERS","ROSIE_DAZZLERS","DEVIL_N_DOVE"];
const roles=["GUEST","CUSTOMER","STAFF","DETAILER","MAKER","MANAGER","OWNER","CREW"];
const devices=["MOBILE","TABLET","DESKTOP","SERVER"];
const modes=["EMULATED","PHYSICAL","API_TEST"];
const results=["UNVERIFIED","FAILED","PARTIAL","DEMONSTRATED"];
const sources=["AUTOMATED_TEST","OWNER_WITNESS","EXTERNAL_REFERENCE"];
function field(name:string,caption:string,values:string[]){
 return <label style={{display:"grid",gap:4}} key={name}>{caption}<select name={name} required defaultValue={values[0]}>
  {values.map(v=><option value={v} key={v}>{v.replaceAll("_"," ")}</option>)}
 </select></label>;
}
export default function Recorder(){
 const [message,setMessage]=useState("");
 const [sending,setSending]=useState(false);
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setSending(true);setMessage("");
  const form=event.currentTarget;
  const values=new FormData(form);
  const evidence=String(values.get("evidenceRef")??"").trim();
  const payload={
   sourceApp:String(values.get("sourceApp")),journeyKey:String(values.get("journeyKey")).trim(),
   releaseSha:String(values.get("releaseSha")).trim(),roleName:String(values.get("roleName")),
   deviceClass:String(values.get("deviceClass")),deviceMode:String(values.get("deviceMode")),
   attemptKey:String(values.get("attemptKey")).trim(),observedOutcome:String(values.get("observedOutcome")),
   provenance:String(values.get("provenance")),evidenceRef:evidence||null,
   observedAt:new Date().toISOString()
  };
  try{
   const response=await fetch("/api/owner-journey-evidence",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),credentials:"same-origin"});
   const data:unknown=await response.json();
   const value=data&&typeof data==="object"?data as Record<string,unknown>:{};
   if(!response.ok)throw new Error(String(value.error??"entry_not_saved"));
   setMessage(value.created===false?"Duplicate attempt already recorded. No new entry was added.":"Attempt recorded as owner-reported, not independently certified. Refresh to see it.");
  }catch(error){setMessage(error instanceof Error?error.message:"Unable to record attempt");}
  finally{setSending(false);}
 }
 return <section className="b449-section">
  <h2>Record an observed journey attempt</h2>
  <p>Use test references only; do not enter names, addresses, payment details or raw credentials. An owner-entered result is an observation, not independent certification.</p>
  <form onSubmit={submit} style={{display:"grid",gap:12,maxWidth:650}}>
   {field("sourceApp","Application",apps)}
   <label>Journey key (uppercase letters, digits and underscores)<input name="journeyKey" required pattern="[A-Z0-9_]{3,80}" placeholder="SITE12_REPAIR" maxLength={80}/></label>
   <label>Exact 40-character release SHA<input name="releaseSha" required pattern="[a-f0-9]{40}" minLength={40} maxLength={40}/></label>
   {field("roleName","Test role",roles)}
   {field("deviceClass","Device",devices)}
   {field("deviceMode","How the device was tested",modes)}
   <label>Unique attempt key<input name="attemptKey" required pattern="[A-Za-z0-9_-]{8,100}" placeholder="site12_try001" minLength={8}/></label>
   {field("observedOutcome","Observed outcome",results)}
   {field("provenance","Reference type",sources)}
   <label>Evidence reference (required for demonstrated)<input name="evidenceRef" placeholder="test-run:abc12345" maxLength={200}/></label>
   <button type="submit" disabled={sending}>{sending?"Recording…":"Record evidence"}</button>
   {message?<p role="status" aria-live="polite">{message}</p>:null}
  </form>
 </section>;
}
