export const BUILD466_SCHEMA="rosevear.ai-data-platform.build466-yw-north-bed-trace.v1";
export const BUILD466_SOURCE_TYPES=[
 "yw.change_order.discovered",
 "yw.change_order.evidence_recorded",
 "yw.change_order.reviewed",
 "yw.change_order.customer_authorized",
 "yw.change_order.customer_declined",
 "yw.change_order.scope_applied",
 "yw.change_order.invoice_linked"
] as const;
export type Build466EventType=typeof BUILD466_SOURCE_TYPES[number];
export type Build466Event={
 sourceApplicationId:"yard-workers";tenantId:string;companyId:string;siteId:string;
 zoneId:string;zoneName:string;workOrderId:string;changeOrderId:string;
 eventId:string;eventType:Build466EventType;sourceReceiptId:string;
 sourceVersion:number;occurredAt:string;observedAt:string;
 purpose:"OPERATIONS_SUMMARY";evidenceRef:string|null
};
const stages={
 "yw.change_order.discovered":"field.discovery",
 "yw.change_order.evidence_recorded":"field.evidence",
 "yw.change_order.reviewed":"supervisor.review",
 "yw.change_order.customer_authorized":"customer.authorization",
 "yw.change_order.customer_declined":"customer.declined",
 "yw.change_order.scope_applied":"scope.applied",
 "yw.change_order.invoice_linked":"invoice.evidence"
} as const;
const required=[
 "field.discovery","field.evidence","supervisor.review",
 "customer.authorization","scope.applied","invoice.evidence"
] as const;
function validTime(v:string){return typeof v==="string"&&Number.isFinite(Date.parse(v));}
function validId(v:string){return typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/.test(v);}
function compare(a:Build466Event,b:Build466Event){
 return a.sourceVersion-b.sourceVersion||Date.parse(a.occurredAt)-Date.parse(b.occurredAt)||a.eventId.localeCompare(b.eventId);
}
export function build466NorthBedTrace(input:readonly Build466Event[],now=new Date()){
 const unique:Build466Event[]=[],seen=new Map<string,string>();
 let excluded=0,duplicates=0,conflicts=0,lateVersionsIgnored=0;
 for(const e of input){
  if(e.sourceApplicationId!=="yard-workers"||!validId(e.tenantId)||
   !validId(e.companyId)||!validId(e.siteId)||!validId(e.zoneId)||
   !validId(e.workOrderId)||!validId(e.changeOrderId)||!validId(e.eventId)||
   !validId(e.sourceReceiptId)||typeof e.zoneName!=="string"||e.zoneName.trim().toLowerCase()!=="north bed"||
   !Object.prototype.hasOwnProperty.call(stages,e.eventType)||
   e.purpose!=="OPERATIONS_SUMMARY"||
   !Number.isSafeInteger(e.sourceVersion)||e.sourceVersion<1||
   !validTime(e.occurredAt)||!validTime(e.observedAt)||
   Date.parse(e.occurredAt)>now.getTime()+120000||
   Date.parse(e.observedAt)>now.getTime()+120000){excluded++;continue;}
  const key=e.tenantId+"|"+e.eventId;
  const fingerprint=[e.companyId,e.siteId,e.zoneId,e.workOrderId,e.changeOrderId,
   e.eventType,e.sourceVersion,e.occurredAt,e.evidenceRef].join("|");
  if(seen.has(key)){if(seen.get(key)===fingerprint)duplicates++;else conflicts++;continue;}
  seen.set(key,fingerprint);unique.push(e);
 }
 const groups=new Map<string,Build466Event[]>();
 for(const e of unique){
  const k=[e.tenantId,e.companyId,e.siteId,e.zoneId,e.workOrderId,e.changeOrderId].join("|");
  groups.set(k,[...(groups.get(k)??[]),e]);
 }
 const journeys=[...groups].map(([key,events])=>{
  const byStage=new Map<string,Build466Event>();
  for(const e of [...events].sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt)||a.eventId.localeCompare(b.eventId))){
   const stage=stages[e.eventType];
   const existing=byStage.get(stage);
   if(existing&&compare(e,existing)<0){lateVersionsIgnored++;continue;}
   byStage.set(stage,e);
  }
  const decisions=["customer.authorization","customer.declined"].map(s=>byStage.get(s)).
   filter((e):e is Build466Event=>!!e).sort(compare);
  const lastDecision=decisions.at(-1);
  const declined=lastDecision?.eventType==="yw.change_order.customer_declined";
  const approval=byStage.get("customer.authorization");
  const applied=byStage.get("scope.applied");
  const invoice=byStage.get("invoice.evidence");
  const review=byStage.get("supervisor.review");
  const discovery=byStage.get("field.discovery");
  const missing:string[]=[];
  for(const stage of required)if(!byStage.has(stage))missing.push(stage);
  for(const stage of ["supervisor.review","customer.authorization","scope.applied","invoice.evidence"]){
   const e=byStage.get(stage);
   if(e&&!e.evidenceRef)missing.push(stage+".evidence_ref");
  }
  if(declined)missing.push("customer.latest_decision_declined");
  if(approval&&review&&compare(approval,review)<=0)missing.push("approval.after_review");
  if(review&&discovery&&compare(review,discovery)<=0)missing.push("review.after_discovery");
  if(applied&&(!approval||compare(applied,approval)<=0))missing.push("scope.after_authorization");
  if(invoice&&(!applied||compare(invoice,applied)<=0))missing.push("invoice.after_scope");
  const newest=Math.max(...events.map(e=>Date.parse(e.observedAt)));
  const ageMinutes=Math.floor((now.getTime()-newest)/60000);
  const stale=ageMinutes>120;
  return {journeyKey:key,tenantId:events[0].tenantId,companyId:events[0].companyId,
   siteId:events[0].siteId,zoneId:events[0].zoneId,workOrderId:events[0].workOrderId,
   changeOrderId:events[0].changeOrderId,zoneName:"North bed",
   stages:[...byStage.keys()].sort(),missingStages:missing,latestCustomerDecision:
    !lastDecision?"NOT_REPORTED":declined?"SOURCE_REPORTED_DECLINED":"SOURCE_REPORTED_AUTHORIZED",
   sourceAgeMinutes:ageMinutes,stale,sourceEventCount:events.length,
   sourceStageReadiness:declined?"HELD_DECLINED":stale?"HELD_STALE":
    missing.length?"HELD_MISSING_OR_UNORDERED":"REPORTED_STAGES_COMPLETE",
   independentCustomerApprovalVerified:false,originalBudgetMutationVerified:false,
   fieldExecutionVerified:false,invoicePostingVerified:false,productionAccepted:false};
 }).sort((a,b)=>a.journeyKey.localeCompare(b.journeyKey));
 const missingJourneys=journeys.filter(j=>j.missingStages.length>0).length;
 const staleJourneys=journeys.filter(j=>j.stale).length;
 return {schema:BUILD466_SCHEMA,build:466,source:"yard-workers",zone:"North bed",
  expectedStageCount:required.length,sourceEventContract:"CANDIDATE_UNTIL_YW_SOURCE_OWNER_APPROVES",
  rawEventCount:input.length,acceptedUniqueEventCount:unique.length,duplicatesSuppressed:duplicates,
  conflictingEventIds:conflicts,outOfOrderIgnored:lateVersionsIgnored,excludedEvents:excluded,
  journeyCount:journeys.length,missingJourneys,staleJourneys,
  sourceReportedComplete:journeys.filter(j=>j.sourceStageReadiness==="REPORTED_STAGES_COMPLETE").length,
  independentlyAccepted:0,denominator:journeys.length,
  observationStatus:journeys.length===0?"NO_AUTHENTICATED_NORTH_BED_SOURCE_EVENTS":
   conflicts||missingJourneys||staleJourneys?"HOLD_PARTIAL_STALE_OR_CONFLICTING_SOURCE":"REPORTED_STAGES_ONLY",
  acceptance:"HOLD_ORIGINAL_YW_TENANT_CUSTOMER_CREW_BUDGET_AND_INVOICE_READBACK",
  financialPostingByMaster:false,externalSourceMutated:false,journeys,
  note:"Only authenticated receipt summaries from Yard Workers are inspected. A named sample zone, unit fixtures, or source-reported stages do not establish independent customer authorization, one-time budget application, completed field work or posted invoices."};
}
