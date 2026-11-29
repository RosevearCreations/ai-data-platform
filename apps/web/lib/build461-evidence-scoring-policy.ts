import {ROLE_MATRIX} from "./build459-role-check-policy";
import {JOURNEY_APPS} from "./build458-journey-policy";
export const BUILD461_SCHEMA="rosevear.ai-data-platform.build461-evidence-quality.v1";
export const BUILD461_BASELINE="ROLE_MATRIX_V1_NINE_SCENARIOS";
export type EvidenceCheck={source_app:string;journey_key:string;actor_role:string;target_role:string;action_key:string;
 expected_access:string;observed_access:string;session_evidence:string;evidence_ref:string|null;
 captured_at:Date|string;certification:string};
export type QualityLevel="MISSING"|"UNTESTED"|"SIMULATED"|"REPORTED"|"SEPARATE_SESSION_REPORTED";
export type ScenarioResult={app:string;journey:string;actor:string;target:string;action:string;expected:string;
 level:QualityLevel;qualityScore:number;reportedMatch:boolean;hasObservation:boolean;independentlyCertified:false;
 observedAccess:string|null;sessionEvidence:string|null;evidenceRef:string|null};
function key(r:Pick<EvidenceCheck,"source_app"|"journey_key"|"actor_role"|"target_role"|"action_key">){
 return [r.source_app,r.journey_key,r.actor_role,r.target_role,r.action_key].join("|");
}
function timestamp(x:Date|string){const n=x instanceof Date?x.getTime():Date.parse(x);return Number.isFinite(n)?n:0;}
export function assessBuild461(rows:readonly EvidenceCheck[]){
 const newest=new Map<string,EvidenceCheck>();
 for(const r of rows){
  const k=key(r);
  if(!newest.has(k)||timestamp(r.captured_at)>timestamp(newest.get(k)!.captured_at))newest.set(k,r);
 }
 const scenarios:ScenarioResult[]=ROLE_MATRIX.map(s=>{
  const r=newest.get([s.app,s.journey,s.actor,s.target,s.action].join("|"));
  const match=!!r&&r.expected_access===s.expected&&r.observed_access===s.expected;
  let level:QualityLevel="MISSING",qualityScore=0;
  if(r){
   if(r.observed_access==="NOT_TESTED"||!r.evidence_ref){level="UNTESTED";qualityScore=1;}
   else if(r.session_evidence==="SIMULATED"){level="SIMULATED";qualityScore=1;}
   else if(r.session_evidence==="SEPARATE_AUTHENTICATED_SESSIONS"){level="SEPARATE_SESSION_REPORTED";qualityScore=3;}
   else {level="REPORTED";qualityScore=2;}
  }
  return {app:s.app,journey:s.journey,actor:s.actor,target:s.target,action:s.action,expected:s.expected,
   level,qualityScore,reportedMatch:match&&qualityScore>=2,hasObservation:!!r,
   independentlyCertified:false as const,observedAccess:r?.observed_access??null,
   sessionEvidence:r?.session_evidence??null,evidenceRef:r?.evidence_ref??null};
 });
 const denominator=scenarios.length;
 const observed=scenarios.filter(s=>s.hasObservation).length;
 const missing=denominator-observed;
 const reportedComplete=scenarios.filter(s=>s.reportedMatch).length;
 const failedOrMismatch=scenarios.filter(s=>s.hasObservation&&s.observedAccess!=="NOT_TESTED"&&!s.reportedMatch).length;
 const untested=scenarios.filter(s=>s.level==="UNTESTED"||s.level==="SIMULATED").length;
 const qualityPoints=scenarios.reduce((n,s)=>n+s.qualityScore,0);
 const maxQualityPoints=denominator*3;
 const applications=JOURNEY_APPS.map(app=>{
  const slice=scenarios.filter(s=>s.app===app);
  return {app,denominator:slice.length,recorded:slice.filter(s=>s.hasObservation).length,
   missing:slice.filter(s=>!s.hasObservation).length,reportedComplete:slice.filter(s=>s.reportedMatch).length};
 });
 return {baseline:BUILD461_BASELINE,denominator,observed,missing,reportedComplete,failedOrMismatch,untested,
  reportedCompletionPercent:denominator?Math.round(reportedComplete/denominator*10000)/100:null,
  qualityPoints,maxQualityPoints,qualityPercent:denominator?Math.round(qualityPoints/maxQualityPoints*10000)/100:null,
  independentlyCertified:0,certifiedCompletionPercent:null,scenarios,applications,
  assurance:"OWNER_REPORTED_NOT_INDEPENDENT_CERTIFICATION" as const};
}
