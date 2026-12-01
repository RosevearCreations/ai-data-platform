import {BUILD_432_ALL_SOURCES} from "./master-build432-seven-source-closure";
export type Build472Observation={appId:string;receiptId:string;sourceCommit:string;recordedAt:string;verified:boolean;transportVerified:boolean};
export const BUILD472_HISTORY_LIMIT=64;
export function build472ExpectedSeconds(appId:string){return appId==="rosevear-ai-hub"?360:26*3600;}
export function evaluateBuild472(observations:readonly Build472Observation[],now=new Date()){
 const nowMs=now.getTime();
 const rows=BUILD_432_ALL_SOURCES.map(appId=>{
  const threshold=build472ExpectedSeconds(appId);
  const source=observations.filter(x=>x.appId===appId).sort((a,b)=>Date.parse(b.recordedAt)-Date.parse(a.recordedAt));
  const valid=(x:Build472Observation)=>x.verified===true&&!!x.receiptId&&/^[a-f0-9]{40}$/.test(x.sourceCommit)&&Number.isFinite(Date.parse(x.recordedAt))&&Date.parse(x.recordedAt)<=nowMs;
  const distinct=new Set<string>();
  const admitted=source.filter(x=>{if(!valid(x)||distinct.has(x.receiptId))return false;distinct.add(x.receiptId);return true;});
  const latest=source[0],last=admitted[0],previous=admitted[1];
  const age=last?Math.floor((nowMs-Date.parse(last.recordedAt))/1000):null;
  const gap=last&&previous?Math.floor((Date.parse(last.recordedAt)-Date.parse(previous.recordedAt))/1000):null;
  const state=!latest?"NO_EVIDENCE":!valid(latest)?"INVALID_LATEST_EVIDENCE":age===null?"NO_EVIDENCE":age>threshold?"HEARTBEAT_OVERDUE":"WITHIN_EXPECTED_CADENCE";
  const recoveryObserved=state==="WITHIN_EXPECTED_CADENCE"&&gap!==null&&gap>threshold;
  return {appId,state,thresholdSeconds:threshold,ageSeconds:age,lastReceiptId:last?.receiptId??null,lastObservedAt:last?.recordedAt??null,sourceCommit:last?.sourceCommit??null,previousSourceCommit:previous?.sourceCommit??null,observedRevisionChange:!!last&&!!previous&&last.sourceCommit!==previous.sourceCommit,recoveryObserved,previousGapSeconds:gap,observationsExamined:source.length,transportFlag:last?.transportVerified===true,operationalAckVerified:false as const};
 });
 return {build:472,checkedAt:now.toISOString(),denominator:7,withinCadence:rows.filter(x=>x.state==="WITHIN_EXPECTED_CADENCE").length,overdue:rows.filter(x=>x.state==="HEARTBEAT_OVERDUE").length,recoveries:rows.filter(x=>x.recoveryObserved).length,rows};
}
