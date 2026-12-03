import {evaluateBuild472,type Build472Observation} from "./build472-heartbeat-policy";
export const BUILD475_HISTORY_LIMIT=720;
export const BUILD475_BOOT_JITTER_MS=10000;
export const BUILD475_MIN_NEW_BOOT_MS=60000;
export type Build475Relay={receiptId:string;sourceCommit:string;receivedAt:string;bootTimeMs:number|null;verified:boolean};
export function evaluateBuild475(relays:readonly Build475Relay[],heartbeats:readonly Build472Observation[],now=new Date()){
 const nowMs=now.getTime();
 const ordered=[...relays].sort((a,b)=>Date.parse(b.receivedAt)-Date.parse(a.receivedAt)||a.receiptId.localeCompare(b.receiptId));
 const valid=(x:Build475Relay)=>x.verified===true&&!!x.receiptId&&/^[a-f0-9]{40}$/.test(x.sourceCommit)&&Number.isFinite(Date.parse(x.receivedAt))&&Date.parse(x.receivedAt)<=nowMs&&x.bootTimeMs!==null&&Number.isSafeInteger(x.bootTimeMs)&&x.bootTimeMs>0&&x.bootTimeMs<=Date.parse(x.receivedAt);
 const latest=ordered[0];
 const seen=new Set<string>();const rows=ordered.filter(x=>{if(!valid(x)||seen.has(x.receiptId))return false;seen.add(x.receiptId);return true;});
 const current=rows[0];const currentBoot=current?.bootTimeMs??null;
 const age=current?Math.floor((nowMs-Date.parse(current.receivedAt))/1000):null;
 const sameSession=currentBoot===null?[]:rows.filter(x=>Math.abs(x.bootTimeMs!-currentBoot)<=BUILD475_BOOT_JITTER_MS);
 // Only a contiguous, independently admitted sequence can support a candidate transition.
 let prefix=0;for(const row of rows){if(currentBoot===null||Math.abs(row.bootTimeMs!-currentBoot)>BUILD475_BOOT_JITTER_MS)break;prefix++;}
 const prior=rows[prefix];const first=prefix?rows[prefix-1]:undefined;
 const changed=!!current&&!!prior&&!!first&&currentBoot!==null&&currentBoot-prior.bootTimeMs!>=BUILD475_MIN_NEW_BOOT_MS&&prior.bootTimeMs!<=Date.parse(prior.receivedAt)&&currentBoot>Date.parse(prior.receivedAt)&&currentBoot<=Date.parse(first.receivedAt);
 const fresh=!!latest&&valid(latest)&&age!==null&&age<=360;
 const transitionObserved=fresh&&changed&&prefix>=2;
 const state=!latest?"NO_RELAY_EVIDENCE":!valid(latest)?"INVALID_LATEST_RELAY":!fresh?"RELAY_OVERDUE":transitionObserved?"NEW_BOOT_EPOCH_OBSERVED":changed?"BOOT_EPOCH_CHANGE_UNCONFIRMED":"RELAY_CURRENT_NO_NEW_BOOT_PROVEN";
 const hb=evaluateBuild472(heartbeats,now);
 return {build:475,checkedAt:now.toISOString(),state,relayAgeSeconds:age,latestRelayAt:current?.receivedAt??null,latestReceiptId:current?.receiptId??null,relaySourceCommit:current?.sourceCommit??null,observedBootAt:currentBoot===null?null:new Date(currentBoot).toISOString(),previousObservedBootAt:changed&&prior?.bootTimeMs!=null?new Date(prior.bootTimeMs).toISOString():null,transitionObserved,firstNewEpochReceiptAt:transitionObserved?first!.receivedAt:null,matchingEpochReceipts:sameSession.length,historyExamined:ordered.length,withinCadence:hb.withinCadence,sourceCount:hb.denominator,sourceRows:hb.rows.map(r=>({appId:r.appId,state:r.state,lastObservedAt:r.lastObservedAt,observedAfterNewEpoch:transitionObserved&&r.lastObservedAt!==null&&Date.parse(r.lastObservedAt)>=Date.parse(first!.receivedAt)})),independentPreLoginWitnessVerified:false as const,serviceReadinessCertified:false as const,automaticRestartAuthorized:false as const};
}
