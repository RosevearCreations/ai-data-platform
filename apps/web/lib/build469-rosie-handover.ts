export const BUILD469_SCHEMA="rosevear.ai-data-platform.build469-rosie-handover.v1";
export const BUILD469_TYPES=[
 "rosie.job.handover.presented",
 "rosie.job.handover.customer.acknowledged",
 "rosie.job.return_visit.requested",
 "rosie.job.return_visit.completed",
 "rosie.job.contribution.reported"
] as const;
export type Build469Type=typeof BUILD469_TYPES[number];
export type Build469Event={
 tenantId:string;companyId:string;jobId:string;eventId:string;receiptId:string;
 eventType:Build469Type;sourceVersion:number;occurredAt:string;observedAt:string;
 purpose:"OPERATIONS_SUMMARY";evidenceRef:string|null;
 grossRevenueCents:number|null;directCostCents:number|null;
};
const ident=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/.test(v);
const cents=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0&&v<=100000000;
const timestamp=(v:string)=>typeof v==="string"&&Number.isFinite(Date.parse(v));
const sortEvents=(a:Build469Event,b:Build469Event)=>
 a.sourceVersion-b.sourceVersion||Date.parse(a.occurredAt)-Date.parse(b.occurredAt)||a.eventId.localeCompare(b.eventId);
export function inspectBuild469(input:readonly Build469Event[],now=new Date()){
 const unique:Build469Event[]=[];
 const eventIds=new Map<string,string>(),receiptIds=new Set<string>();
 let invalid=0,duplicates=0,conflictingEventIds=0,conflictingReceiptIds=0;
 for(const e of input){
  const isContribution=e.eventType==="rosie.job.contribution.reported";
  if(!ident(e.tenantId)||!ident(e.companyId)||!ident(e.jobId)||
   !ident(e.eventId)||!ident(e.receiptId)||!BUILD469_TYPES.includes(e.eventType)||
   e.purpose!=="OPERATIONS_SUMMARY"||!Number.isSafeInteger(e.sourceVersion)||e.sourceVersion<1||
   !timestamp(e.occurredAt)||!timestamp(e.observedAt)||
   Date.parse(e.occurredAt)>now.getTime()+120000||Date.parse(e.observedAt)>now.getTime()+120000||
   (e.evidenceRef!==null&&!ident(e.evidenceRef))||
   (isContribution?(!cents(e.grossRevenueCents)||!cents(e.directCostCents)):
    (e.grossRevenueCents!==null||e.directCostCents!==null))){invalid++;continue;}
  const id=e.tenantId+"|"+e.eventId,receipt=e.tenantId+"|"+e.receiptId;
  const fp=JSON.stringify([e.companyId,e.jobId,e.eventType,e.sourceVersion,
   e.occurredAt,e.evidenceRef,e.grossRevenueCents,e.directCostCents]);
  const prior=eventIds.get(id);
  if(prior!==undefined){if(prior===fp)duplicates++;else conflictingEventIds++;continue;}
  if(receiptIds.has(receipt)){conflictingReceiptIds++;continue;}
  eventIds.set(id,fp);receiptIds.add(receipt);unique.push(e);
 }
 const grouped=new Map<string,Build469Event[]>();
 for(const e of unique){
  const key=[e.tenantId,e.companyId,e.jobId].join("|");
  grouped.set(key,[...(grouped.get(key)??[]),e]);
 }
 const jobs=[...grouped.entries()].map(([key,rows])=>{
  const latest=new Map<Build469Type,Build469Event>();
  let ignoredRevisions=0;
  for(const e of [...rows].sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt))){
   const prev=latest.get(e.eventType);
   if(prev&&sortEvents(e,prev)<0){ignoredRevisions++;continue;}
   latest.set(e.eventType,e);
  }
  const handover=latest.get("rosie.job.handover.presented");
  const ack=latest.get("rosie.job.handover.customer.acknowledged");
  const visitRequested=latest.get("rosie.job.return_visit.requested");
  const visitCompleted=latest.get("rosie.job.return_visit.completed");
  const contribution=latest.get("rosie.job.contribution.reported");
  const latestAt=Math.max(...rows.map(e=>Date.parse(e.observedAt)));
  const ageMinutes=Math.max(0,Math.floor((now.getTime()-latestAt)/60000));
  const issues:string[]=[];
  if(!handover)issues.push("HANDOVER_NOT_OBSERVED");
  if(!ack)issues.push("CUSTOMER_ACK_NOT_OBSERVED");
  if(ack&&!handover)issues.push("ACK_WITHOUT_HANDOVER");
  if(handover&&ack&&Date.parse(ack.occurredAt)<Date.parse(handover.occurredAt))
   issues.push("ACK_PREDATES_HANDOVER");
  if(handover&&!handover.evidenceRef)issues.push("HANDOVER_EVIDENCE_REFERENCE_MISSING");
  if(ack&&!ack.evidenceRef)issues.push("CUSTOMER_ACK_EVIDENCE_REFERENCE_MISSING");
  if(visitCompleted&&!visitRequested)issues.push("RETURN_VISIT_COMPLETED_WITHOUT_REQUEST");
  const visitOpen=!!visitRequested&&(!visitCompleted||
   Date.parse(visitCompleted.occurredAt)<Date.parse(visitRequested.occurredAt));
  if(visitOpen)issues.push("RETURN_VISIT_OPEN");
  if(visitRequested&&!visitRequested.evidenceRef)issues.push("RETURN_VISIT_REFERENCE_MISSING");
  if(!contribution)issues.push("CONTRIBUTION_SOURCE_NOT_OBSERVED");
  else if(!contribution.evidenceRef)issues.push("FINANCIAL_SOURCE_REFERENCE_MISSING");
  if(ageMinutes>120)issues.push("SOURCE_RECEIPTS_STALE");
  const gross=contribution?.grossRevenueCents??null;
  const cost=contribution?.directCostCents??null;
  return {caseKey:key,tenantId:rows[0].tenantId,companyId:rows[0].companyId,
   jobId:rows[0].jobId,sourceEventCount:rows.length,ignoredRevisions,
   handoverSourceReported:!!handover,customerAckSourceReported:!!ack,
   returnVisitRequested:!!visitRequested,returnVisitSourceReportedClosed:!!visitCompleted&&!visitOpen,
   returnVisitOpen:visitOpen,sourceReportedGrossCents:gross,sourceReportedDirectCostsCents:cost,
   sourceReportedContributionCents:gross!==null&&cost!==null?gross-cost:null,
   sourceReceiptAgeMinutes:ageMinutes,issues,observationStatus:issues.length?
    "HOLD_MISSING_OR_STALE_SOURCE":"SOURCE_REPORTED_ONLY_NOT_INDEPENDENTLY_ACCEPTED",
   independentCustomerAckVerified:false,independentReturnVisitVerified:false,
   providerSettlementVerified:false,costLedgerVerified:false};
 }).sort((a,b)=>a.caseKey.localeCompare(b.caseKey));
 const hasConflict=conflictingEventIds+conflictingReceiptIds>0;
 return {schema:BUILD469_SCHEMA,build:469,source:"rosiedazzlers",
  sourceEventContract:"CANDIDATE_UNTIL_ROSIE_SOURCE_OWNER_APPROVES",
  rawEventCount:input.length,acceptedUniqueEventCount:unique.length,excludedEvents:invalid,
  duplicateEventsSuppressed:duplicates,conflictingEventIds,conflictingReceiptIds,
  jobCount:jobs.length,openReturnVisits:jobs.filter(j=>j.returnVisitOpen).length,
  sourceReportedCustomerAcks:jobs.filter(j=>j.customerAckSourceReported).length,
  contributionCases:jobs.filter(j=>j.sourceReportedContributionCents!==null).length,
  observationStatus:!jobs.length?"NO_AUTHENTICATED_ROSIE_JOB_EVENTS":
   hasConflict||jobs.some(j=>j.issues.length>0)?"HOLD_SOURCE_GAPS_OR_RECONCILIATION":
   "SOURCE_REPORTED_ONLY_NOT_INDEPENDENTLY_ACCEPTED",
  readOnly:true,ownerOnly:true,clientPersonalDataIncluded:false,
  externalBookingMutation:false,financialLedgerMutation:false,
  independentlyAccepted:0,acceptance:"HOLD_ORIGINAL_CUSTOMER_ACK_RETURN_VISIT_AND_PAYMENT_PROVIDER_PROOF",
  jobs,note:"Signed-intake source reports alone cannot prove customer handover acknowledgement, return visit completion, cost evidence, customer payment or settled contribution. Never post profit or close visits from these observations."};
}
