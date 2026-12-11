import {JOURNEY_APPS} from "./build458-journey-policy";
type App=typeof JOURNEY_APPS[number];
export const JOURNEY_STAGES={
 ICAMP:[["BOOKING","GUEST"],["ADDON_PURCHASE","GUEST"],["CONFIRMATION","GUEST"],["PAYMENT","GUEST"],["STAY_COMPLETION","STAFF"]],
 YARD_WORKERS:[["SERVICE_BOOKING","CUSTOMER"],["QUOTE_ACCEPTANCE","CUSTOMER"],["SERVICE_NOTICE","CUSTOMER"],["INVOICE_PAYMENT","CUSTOMER"],["JOB_COMPLETION","CREW"]],
 ROSIE_DAZZLERS:[["BOOKING","CUSTOMER"],["PACKAGE_PURCHASE","CUSTOMER"],["CONFIRMATION","CUSTOMER"],["DEPOSIT_PAYMENT","CUSTOMER"],["VEHICLE_HANDOVER","DETAILER"]],
 DEVIL_N_DOVE:[["ORDER_OR_COMMISSION","CUSTOMER"],["ORDER_ACCEPTANCE","CUSTOMER"],["ORDER_UPDATE","CUSTOMER"],["PAYMENT","CUSTOMER"],["ORDER_FULFILMENT","MAKER"]]
} as const;
export type JourneyRelease={sourceRevision:string;branch:string;deploymentStatus:string;freshness:string;expiresAt:string;observedAt:string};
type Attempt={source_app:string;journey_key:string;release_sha:string;role_name:string;attempt_key:string;device_class:string;device_mode:string;observed_outcome:string;evidence_ref:string|null;observed_at:string;recorded_at:string};
export function assessJourney507(attempts:readonly Attempt[],releases:Partial<Record<App,JourneyRelease|null>>,now=new Date()){
 const current=now.getTime();
 return JOURNEY_APPS.map(app=>{
  const release=releases[app];
  const valid=!!release&&release.branch==="main"&&release.deploymentStatus==="GREEN"&&release.freshness==="FRESH"&&/^[a-f0-9]{40}$/.test(release.sourceRevision)&&Date.parse(release.expiresAt)>current&&Date.parse(release.observedAt)<=current;
  const sha=valid?release.sourceRevision:null;
  const stages=JOURNEY_STAGES[app].map(([name,role])=>({key:"E2E_"+name,role}));
  const candidates=attempts.filter(a=>a.source_app===app&&a.release_sha===sha&&Date.parse(a.observed_at)>=Math.max(current-30*86400000,Date.parse(release?.observedAt??""))&&Date.parse(a.observed_at)<=current&&stages.some(s=>s.key===a.journey_key&&s.role===a.role_name));
  const runs=new Map<string,Attempt[]>();
  for(const a of candidates){const rows=runs.get(a.attempt_key)??[];rows.push(a);runs.set(a.attempt_key,rows);}
  const assessments=[...runs.entries()].map(([attemptKey,rows])=>{
   const checks=stages.map(s=>{
    const matches=rows.filter(a=>a.journey_key===s.key&&a.role_name===s.role);
    const a=matches.length===1?matches[0]:null;
    const state=matches.length>1?"AMBIGUOUS":!a?"MISSING":a.observed_outcome==="DEMONSTRATED"&&a.evidence_ref?"REPORTED_DEMONSTRATED":a.observed_outcome==="FAILED"?"FAILED":"INCOMPLETE";
    return {...s,state,observedAt:a?.observed_at??null};
   });
   const ordered=checks.every((s,i)=>s.observedAt!==null&&(i===0||Date.parse(s.observedAt)>=Date.parse(checks[i-1]?.observedAt??"")));
   return {attemptKey,checks,ordered,reportedComplete:ordered&&checks.every(s=>s.state==="REPORTED_DEMONSTRATED")};
  });
  return {app,sha,stages,assessments,reportedCompleteRuns:assessments.filter(a=>a.reportedComplete).length,independentlyCertified:false,status:!sha?"RELEASE_EVIDENCE_MISSING":assessments.some(a=>a.reportedComplete)?"REPORTED_COMPLETE_NOT_CERTIFIED":"INCOMPLETE"};
 });
}
