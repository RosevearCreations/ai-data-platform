export const BUILD468_SCHEMA="rosevear.ai-data-platform.build468-rosie-booking-parity.v1";
export const BUILD468_SOURCE_TYPES=[
 "rosie.booking.quote.presented",
 "rosie.booking.confirmed",
 "rosie.booking.slot.rejected",
 "rosie.booking.deposit.recorded"
] as const;
export type Build468SourceType=typeof BUILD468_SOURCE_TYPES[number];
export type Build468Event={
 sourceApplicationId:"rosiedazzlers";tenantId:string;companyId:string;
 serviceDate:string;slotId:string;vehicleClass:string;serviceCode:string;
 eventId:string;receiptId:string;eventType:Build468SourceType;
 sourceVersion:number;occurredAt:string;observedAt:string;
 bookingPath:"SMART"|"MANUAL";bookingId:string|null;
 priceCents:number;durationMinutes:number;depositCents:number;
 purpose:"OPERATIONS_SUMMARY";evidenceRef:string|null;
};
const id=(x:unknown):x is string=>
 typeof x==="string"&&/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/.test(x);
const money=(x:number)=>Number.isSafeInteger(x)&&x>=0&&x<=10000000;
const time=(x:string)=>typeof x==="string"&&Number.isFinite(Date.parse(x));
const sourceOrder=(a:Build468Event,b:Build468Event)=>
 a.sourceVersion-b.sourceVersion||Date.parse(a.occurredAt)-Date.parse(b.occurredAt)||
 a.eventId.localeCompare(b.eventId);
export function inspectBuild468(input:readonly Build468Event[],now=new Date()){
 const events:Build468Event[]=[];
 const seenEvents=new Map<string,string>(),seenReceipts=new Set<string>();
 let invalid=0,duplicateEvents=0,conflictingEventIds=0,conflictingReceiptIds=0;
 for(const e of input){
  if(e.sourceApplicationId!=="rosiedazzlers"||
   !id(e.tenantId)||!id(e.companyId)||!id(e.slotId)||
   !id(e.vehicleClass)||!id(e.serviceCode)||!id(e.eventId)||!id(e.receiptId)||
   !/^\d{4}-\d{2}-\d{2}$/.test(e.serviceDate)||
   Number.isNaN(Date.parse(e.serviceDate+"T12:00:00Z"))||
   !BUILD468_SOURCE_TYPES.includes(e.eventType)||
   (e.bookingPath!=="SMART"&&e.bookingPath!=="MANUAL")||
   (e.bookingId!==null&&!id(e.bookingId))||
   (e.eventType!=="rosie.booking.quote.presented"&&!id(e.bookingId))||
   e.purpose!=="OPERATIONS_SUMMARY"||
   !Number.isSafeInteger(e.sourceVersion)||e.sourceVersion<1||
   !time(e.occurredAt)||!time(e.observedAt)||
   Date.parse(e.occurredAt)>now.getTime()+120000||
   Date.parse(e.observedAt)>now.getTime()+120000||
   !money(e.priceCents)||!money(e.depositCents)||e.depositCents>e.priceCents||
   !Number.isSafeInteger(e.durationMinutes)||e.durationMinutes<1||e.durationMinutes>1440||
   (e.evidenceRef!==null&&!id(e.evidenceRef))){invalid++;continue;}
  const eventKey=e.tenantId+"|"+e.eventId;
  const fingerprint=[e.companyId,e.serviceDate,e.slotId,e.vehicleClass,e.serviceCode,
   e.eventType,e.bookingPath,e.bookingId,e.sourceVersion,e.occurredAt,e.priceCents,
   e.durationMinutes,e.depositCents,e.evidenceRef].join("|");
  if(seenEvents.has(eventKey)){
   if(seenEvents.get(eventKey)===fingerprint)duplicateEvents++;
   else conflictingEventIds++;
   continue;
  }
  if(seenReceipts.has(e.tenantId+"|"+e.receiptId)){
   conflictingReceiptIds++;continue;
  }
  seenEvents.set(eventKey,fingerprint);
  seenReceipts.add(e.tenantId+"|"+e.receiptId);
  events.push(e);
 }
 const groups=new Map<string,Build468Event[]>();
 for(const e of events){
  // A tenant and company boundary is mandatory: no cross-tenant capacity comparison.
  const key=[e.tenantId,e.companyId,e.serviceDate,e.slotId,e.vehicleClass,e.serviceCode].join("|");
  groups.set(key,[...(groups.get(key)??[]),e]);
 }
 const cases=[...groups].map(([key,rows])=>{
  const quoteByPath=new Map<"SMART"|"MANUAL",Build468Event>();
  const outcomeByBooking=new Map<string,Build468Event>();
  const depositByBooking=new Map<string,Build468Event>();
  let staleRevisionsIgnored=0;
  for(const e of [...rows].sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt))){
   const target=e.eventType==="rosie.booking.quote.presented"?quoteByPath:
    e.eventType==="rosie.booking.deposit.recorded"?depositByBooking:outcomeByBooking;
   const targetKey=e.eventType==="rosie.booking.quote.presented"?e.bookingPath:e.bookingId!;
   const prior=target.get(targetKey as never);
   if(prior&&sourceOrder(e,prior)<0){staleRevisionsIgnored++;continue;}
   // The source version wins over a delayed earlier event. A later actual
   // booking outcome also supersedes an earlier state for the same booking.
   if(e.eventType==="rosie.booking.quote.presented")
    quoteByPath.set(e.bookingPath,e);
   else if(e.eventType==="rosie.booking.deposit.recorded")
    depositByBooking.set(e.bookingId!,e);
   else outcomeByBooking.set(e.bookingId!,e);
  }
  const smart=quoteByPath.get("SMART"),manual=quoteByPath.get("MANUAL");
  const reasons:string[]=[];
  if(!smart)reasons.push("SMART_QUOTE_NOT_OBSERVED");
  if(!manual)reasons.push("MANUAL_QUOTE_NOT_OBSERVED");
  const pathsObserved=!!smart&&!!manual;
  const quotesMatch=pathsObserved&&smart.priceCents===manual.priceCents&&
   smart.durationMinutes===manual.durationMinutes&&smart.depositCents===manual.depositCents;
  if(pathsObserved&&!quotesMatch)reasons.push("PRICE_DURATION_OR_DEPOSIT_PATH_MISMATCH");
  const outcomes=[...outcomeByBooking.values()];
  const confirmed=outcomes.filter(e=>e.eventType==="rosie.booking.confirmed");
  const rejected=outcomes.filter(e=>e.eventType==="rosie.booking.slot.rejected");
  if(confirmed.length>1)reasons.push("MULTIPLE_SOURCE_CONFIRMED_BOOKINGS_SAME_SLOT");
  if(confirmed.length===0)reasons.push("NO_CONFIRMED_BOOKING_OBSERVED");
  if(rejected.length===0)reasons.push("NO_CONTESTED_LOSER_OBSERVED");
  for(const e of [...confirmed,...rejected]){
   if(!e.evidenceRef)reasons.push("BOOKING_OUTCOME_WITHOUT_SOURCE_REFERENCE");
   const quote=quoteByPath.get(e.bookingPath);
   if(!quote)reasons.push("OUTCOME_PATH_QUOTE_MISSING");
   else if(e.priceCents!==quote.priceCents||
    e.durationMinutes!==quote.durationMinutes||e.depositCents!==quote.depositCents)
    reasons.push("OUTCOME_CHANGED_QUOTED_TERMS");
  }
  for(const e of confirmed){
   const posted=depositByBooking.get(e.bookingId!);
   if(!posted)reasons.push("CONFIRMED_BOOKING_DEPOSIT_NOT_OBSERVED");
   else if(!posted.evidenceRef||posted.depositCents!==e.depositCents||
    posted.priceCents!==e.priceCents)
    reasons.push("DEPOSIT_SOURCE_AMOUNT_OR_REFERENCE_MISMATCH");
  }
  const newest=Math.max(...rows.map(e=>Date.parse(e.observedAt)));
  const ageMinutes=Math.floor((now.getTime()-newest)/60000);
  const stale=ageMinutes<0||ageMinutes>120;
  if(stale)reasons.push("SOURCE_RECEIPTS_STALE");
  const oneWinnerReported=confirmed.length===1&&rejected.length>=1&&
   new Set(outcomes.map(e=>e.bookingId)).size>=2;
  const holds=[...new Set(reasons)];
  return {caseKey:key,tenantId:rows[0].tenantId,companyId:rows[0].companyId,
   serviceDate:rows[0].serviceDate,slotId:rows[0].slotId,
   vehicleClass:rows[0].vehicleClass,serviceCode:rows[0].serviceCode,
   smartQuote:smart?{priceCents:smart.priceCents,durationMinutes:smart.durationMinutes,
    depositCents:smart.depositCents}:null,
   manualQuote:manual?{priceCents:manual.priceCents,durationMinutes:manual.durationMinutes,
    depositCents:manual.depositCents}:null,
   quotePathsObserved:pathsObserved,sourceReportedParity:quotesMatch,
   sourceReportedConfirmedCount:confirmed.length,
   sourceReportedRejectedCount:rejected.length,
   sourceReportedOneWinner:oneWinnerReported,
   sourceReportedDepositEntries:depositByBooking.size,
   sourceReceiptAgeMinutes:ageMinutes,staleSource:stale,
   olderRevisionsIgnored:staleRevisionsIgnored,
   observationStatus:holds.length?"HOLD_MISSING_CONFLICTING_OR_STALE_SOURCE":
    "SOURCE_REPORTED_PARITY_AND_ONE_WINNER",
   issues:holds,independentCustomerBookingVerified:false,
   independentLastSlotLockVerified:false,providerDepositSettlementVerified:false,
   sourceEventCount:rows.length};
 }).sort((a,b)=>a.caseKey.localeCompare(b.caseKey));
 const sourceConflicts=conflictingEventIds+conflictingReceiptIds;
 return {schema:BUILD468_SCHEMA,build:468,source:"rosiedazzlers",
  sourceEventContract:"CANDIDATE_UNTIL_ROSIE_SOURCE_OWNER_APPROVES",
  rawEventCount:input.length,acceptedUniqueEventCount:events.length,
  excludedEvents:invalid,duplicateEventsSuppressed:duplicateEvents,
  conflictingEventIds,conflictingReceiptIds,
  observationStatus:!cases.length?"NO_AUTHENTICATED_ROSIE_BOOKING_SOURCE_EVENTS":
   sourceConflicts||cases.some(c=>c.issues.length>0)?"HOLD_SOURCE_GAPS_OR_CAPACITY_RISK":
   "SOURCE_REPORTED_ONLY_NOT_INDEPENDENTLY_ACCEPTED",
  caseCount:cases.length,sourceReportedMatchingCases:cases.filter(c=>c.sourceReportedParity).length,
  sourceReportedOneWinnerCases:cases.filter(c=>c.sourceReportedOneWinner).length,
  sourceReportedDoubleBookingRisks:cases.filter(c=>c.sourceReportedConfirmedCount>1).length,
  independentlyAccepted:0,sourceSystem:"already_authenticated_hmac_webhook_receipts",
  ownerOnly:true,readOnly:true,externalBookingMutation:false,masterFinancialPosting:false,
  acceptance:"HOLD_ORIGINAL_ROSIE_CUSTOMER_BOOKING_INVENTORY_AND_PAYMENT_PROVIDER_WITNESS",
  cases,
  note:"Only signed, already-admitted receipt summaries are classified. Candidate source events, fixtures and one-winner source reports do not independently prove capacity locking, customer confirmation or deposit settlement."};
}
