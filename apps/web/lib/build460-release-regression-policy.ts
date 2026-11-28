import {JOURNEY_APPS} from "./build458-journey-policy";

export const BUILD460_SCHEMA="rosevear.ai-data-platform.build460-release-regression.v1";
export const BUILD460_MIN_DECISIVE_ATTEMPTS=3;
export type RegressionInput={
 source_app:string;journey_key:string;role_name:string;device_class:string;device_mode:string;
 release_sha:string;observed_outcome:string;observed_at:Date|string;verification_state:string;
};
type ReportStatus="MISSING_BASELINE"|"INSUFFICIENT_EVIDENCE"|"INCOMPLETE_EVIDENCE"|"REPORTED_REGRESSION"|"REPORTED_IMPROVEMENT"|"REPORTED_NO_CHANGE";
export type ReleaseBucket={
 releaseSha:string;observedLatestAt:string;
 total:number;demonstrated:number;failed:number;partial:number;unverified:number;
 decisive:number;reportedPassRate:number|null;
};
export type Comparison={
 sourceApp:string;journeyKey:string;roleName:string;deviceClass:string;deviceMode:string;
 previous:ReleaseBucket|null;current:ReleaseBucket;status:ReportStatus;
 percentagePointChange:number|null;independentlyCertified:false;
};
function stamp(v:Date|string){const t=v instanceof Date?v.getTime():Date.parse(v);return Number.isFinite(t)?new Date(t).toISOString():"1970-01-01T00:00:00.000Z";}
function bucket(sha:string):ReleaseBucket{return {releaseSha:sha,observedLatestAt:"1970-01-01T00:00:00.000Z",total:0,demonstrated:0,failed:0,partial:0,unverified:0,decisive:0,reportedPassRate:null};}
function validRow(r:RegressionInput){
 return JOURNEY_APPS.some(a=>a===r.source_app)&&/^[A-Z0-9_]{3,80}$/.test(r.journey_key)&&
  /^[a-f0-9]{40}$/.test(r.release_sha);
}
export function assessBuild460(rows:readonly RegressionInput[]):{
 comparisons:Comparison[];coverage:{sourceApp:string;recordedContexts:number;status:"RECORDED"|"NO_OBSERVATIONS"}[];
 summary:{contexts:number;reportedRegressionSignals:number;reportedImprovementSignals:number;
  insufficientOrMissing:number;independentlyCertified:number;sampleMinimum:number;dataWindow:"LATEST_1000_RECORDED_ATTEMPTS"};
}{
 const groups=new Map<string,{sourceApp:string;journeyKey:string;roleName:string;deviceClass:string;deviceMode:string;releases:Map<string,ReleaseBucket>}>();
 for(const r of rows){
  if(!validRow(r))continue;
  const k=[r.source_app,r.journey_key,r.role_name,r.device_class,r.device_mode].join("|");
  let g=groups.get(k);
  if(!g){g={sourceApp:r.source_app,journeyKey:r.journey_key,roleName:r.role_name,
   deviceClass:r.device_class,deviceMode:r.device_mode,releases:new Map()};groups.set(k,g);}
  let b=g.releases.get(r.release_sha);
  if(!b){b=bucket(r.release_sha);g.releases.set(r.release_sha,b);}
  b.total++;
  const when=stamp(r.observed_at);if(when>b.observedLatestAt)b.observedLatestAt=when;
  if(r.observed_outcome==="DEMONSTRATED")b.demonstrated++;
  else if(r.observed_outcome==="FAILED")b.failed++;
  else if(r.observed_outcome==="PARTIAL")b.partial++;
  else b.unverified++;
 }
 const comparisons:Comparison[]=[];
 for(const g of groups.values()){
  const releases=[...g.releases.values()].sort((a,b)=>
   b.observedLatestAt.localeCompare(a.observedLatestAt)||b.releaseSha.localeCompare(a.releaseSha));
  for(const b of releases){
   b.decisive=b.demonstrated+b.failed+b.partial;
   if(b.decisive>=BUILD460_MIN_DECISIVE_ATTEMPTS&&b.unverified===0)
    b.reportedPassRate=Math.round(b.demonstrated/b.decisive*10000)/100;
  }
  const [current,previous]=releases;
  if(!current)continue;
  let status:ReportStatus="INSUFFICIENT_EVIDENCE";
  let percentagePointChange:number|null=null;
  if(!previous)status="MISSING_BASELINE";
  else if(current.unverified>0||previous.unverified>0)status="INCOMPLETE_EVIDENCE";
  else if(current.reportedPassRate!==null&&previous.reportedPassRate!==null){
   percentagePointChange=Math.round((current.reportedPassRate-previous.reportedPassRate)*100)/100;
   status=percentagePointChange<0?"REPORTED_REGRESSION":percentagePointChange>0?"REPORTED_IMPROVEMENT":"REPORTED_NO_CHANGE";
  }
  comparisons.push({sourceApp:g.sourceApp,journeyKey:g.journeyKey,roleName:g.roleName,
   deviceClass:g.deviceClass,deviceMode:g.deviceMode,previous:previous??null,current,
   status,percentagePointChange,independentlyCertified:false});
 }
 const order:Record<ReportStatus,number>={REPORTED_REGRESSION:0,INCOMPLETE_EVIDENCE:1,
  MISSING_BASELINE:2,INSUFFICIENT_EVIDENCE:3,REPORTED_IMPROVEMENT:4,REPORTED_NO_CHANGE:5};
 comparisons.sort((a,b)=>order[a.status]-order[b.status]||a.sourceApp.localeCompare(b.sourceApp)||
  a.journeyKey.localeCompare(b.journeyKey));
 const coverage=JOURNEY_APPS.map(sourceApp=>{
  const n=comparisons.filter(c=>c.sourceApp===sourceApp).length;
  return {sourceApp,recordedContexts:n,status:n>0?"RECORDED" as const:"NO_OBSERVATIONS" as const};
 });
 return {comparisons,coverage,summary:{contexts:comparisons.length,
  reportedRegressionSignals:comparisons.filter(c=>c.status==="REPORTED_REGRESSION").length,
  reportedImprovementSignals:comparisons.filter(c=>c.status==="REPORTED_IMPROVEMENT").length,
  insufficientOrMissing:comparisons.filter(c=>["MISSING_BASELINE","INSUFFICIENT_EVIDENCE","INCOMPLETE_EVIDENCE"].includes(c.status)).length,
  independentlyCertified:0,sampleMinimum:BUILD460_MIN_DECISIVE_ATTEMPTS,
  dataWindow:"LATEST_1000_RECORDED_ATTEMPTS"}};
}
