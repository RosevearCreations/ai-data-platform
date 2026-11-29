import {BUILD_432_ALL_SOURCES} from "./master-build432-seven-source-closure";
export const BUILD462_SCHEMA="rosevear.ai-data-platform.build462-seven-source-freshness.v1";
export const BUILD462_CURRENT_WINDOW_SECONDS=900;
export const BUILD462_AGING_WINDOW_SECONDS=3600;
export type ClosureSnapshot={closure_id:string;mode:string;verified_sources:number;state:string;
 source_receipt_ids:unknown;observed_at:Date|string};
type RowState="CURRENT_SIGNED_SNAPSHOT"|"AGING_SIGNED_SNAPSHOT"|"STALE_SIGNED_SNAPSHOT"|
 "MISSING_RECEIPT"|"UNVERIFIED_SOURCE"|"MALFORMED_SOURCE_EVIDENCE"|"FUTURE_DATED_SNAPSHOT"|"NO_SNAPSHOT";
function observedTime(v:Date|string):number{
 const n=v instanceof Date?v.getTime():Date.parse(v);
 return Number.isFinite(n)?n:NaN;
}
function parsedMap(v:unknown):Record<string,unknown>|null{
 return v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:null;
}
export function reconcileBuild462(snapshots:readonly ClosureSnapshot[],now=new Date()){
 const latest=[...snapshots].sort((a,b)=>observedTime(b.observed_at)-observedTime(a.observed_at))[0];
 const ts=latest?observedTime(latest.observed_at):NaN;
 const ageSeconds=Number.isFinite(ts)?Math.floor((now.getTime()-ts)/1000):null;
 const sourceMap=parsedMap(latest?.source_receipt_ids);
 const sweepValid=!!latest&&ageSeconds!==null&&ageSeconds>=0;
 const rows=BUILD_432_ALL_SOURCES.map(appId=>{
  const raw=sourceMap?.[appId],value=parsedMap(raw);
  const verified=value?.verified===true;
  const receiptId=typeof value?.receiptId==="string"&&value.receiptId.length>0?value.receiptId:null;
  const sourceCommit=typeof value?.sourceCommit==="string"&&/^[a-f0-9]{40}$/.test(value.sourceCommit)?value.sourceCommit:null;
  const sourceDetail=typeof value?.detail==="string"?value.detail.slice(0,120):null;
  let state:RowState="NO_SNAPSHOT";
  if(latest){
   if(!sweepValid)state="FUTURE_DATED_SNAPSHOT";
   else if(!value)state="MISSING_RECEIPT";
   else if(!verified)state="UNVERIFIED_SOURCE";
   else if(!receiptId||!sourceCommit)state="MALFORMED_SOURCE_EVIDENCE";
   else if(ageSeconds<=BUILD462_CURRENT_WINDOW_SECONDS)state="CURRENT_SIGNED_SNAPSHOT";
   else if(ageSeconds<=BUILD462_AGING_WINDOW_SECONDS)state="AGING_SIGNED_SNAPSHOT";
   else state="STALE_SIGNED_SNAPSHOT";
  }
  return {appId,state,receiptId,sourceCommit,sourceDetail,
   signedInLastSnapshot:verified&&!!receiptId&&!!sourceCommit,
   freshSignedSnapshot:state==="CURRENT_SIGNED_SNAPSHOT",
   originalDeviceFieldCertified:false as const};
 });
 const historicalEverSigned=BUILD_432_ALL_SOURCES.filter(appId=>snapshots.some(s=>{
  const m=parsedMap(parsedMap(s.source_receipt_ids)?.[appId]);
  return m?.verified===true&&typeof m?.receiptId==="string"&&m.receiptId.length>0;
 })).length;
 const fresh=rows.filter(r=>r.freshSignedSnapshot).length;
 const missing=rows.filter(r=>r.state==="NO_SNAPSHOT"||r.state==="MISSING_RECEIPT").length;
 const notCurrent=rows.length-fresh;
 const sweepConsistent=latest?.verified_sources===rows.filter(r=>r.signedInLastSnapshot).length &&
  latest?.state===(fresh===7?"SEVEN_OF_SEVEN_GENUINE_SIGNED_LIVE":"SEVEN_SOURCE_CLOSURE_HOLD");
 // Consistency is assessed for the stored snapshot, not for the current freshness window.
 const snapshotSourceCount=rows.filter(r=>r.signedInLastSnapshot).length;
 const latestSweepConsistent=!!latest&&latest.verified_sources===snapshotSourceCount&&
  latest.state===(snapshotSourceCount===7?"SEVEN_OF_SEVEN_GENUINE_SIGNED_LIVE":"SEVEN_SOURCE_CLOSURE_HOLD");
 const admissionStatus=!latest?"NO_EVIDENCE":!sweepValid?"INVALID_SWEEP_TIME":
  !latestSweepConsistent?"SNAPSHOT_COUNT_MISMATCH":fresh===7?"CURRENT_SNAPSHOT_7_OF_7":"HOLD_INCOMPLETE_OR_STALE";
 return {schema:BUILD462_SCHEMA,build:462,asOf:now.toISOString(),denominator:7,
  latestSweepAt:sweepValid?new Date(ts).toISOString():null,
  lastSweepMode:latest?.mode??null,ageSeconds,snapshotsExamined:snapshots.length,
  historicalEverSigned,freshSignedSnapshots:fresh,notCurrent,missing,
  snapshotSourceCount,latestSweepConsistent,admissionStatus,rows,
  independentFieldCertified:0,currentLiveChallengePerformed:false,
  note:"Verified means previously admitted signed receipt in the last stored sweep, not an independent live challenge performed by this dashboard. Original-device field certification remains separate."};
}
