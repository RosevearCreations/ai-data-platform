export const BUILD467_SCHEMA="rosevear.ai-data-platform.build467-field-weather-boundary.v1";
export const BUILD467_SOURCE_TYPES=[
 "yw.field.offline.queued",
 "yw.field.offline.replayed",
 "yw.field.offline.replay_rejected",
 "yw.workability.observation.recorded",
 "yw.workability.decision.recorded",
 "yw.dispatch.no_work.held",
 "yw.dispatch.no_work.released",
 "yw.field.execution.attempted"
] as const;
export type Build467EventType=typeof BUILD467_SOURCE_TYPES[number];
export type Build467WeatherDecision="workable"|"caution"|"postpone"|"reschedule"|"blocked";
export type Build467Event={
 sourceApplicationId:"yard-workers";
 tenantId:string;companyId:string;siteId:string;workOrderId:string;dispatchId:string;
 eventId:string;eventType:Build467EventType;sourceReceiptId:string;
 sourceVersion:number;occurredAt:string;observedAt:string;
 purpose:"OPERATIONS_SUMMARY";evidenceRef:string|null;
 replayKey:string|null;decisionCode:Build467WeatherDecision|null
};
const validId=(x:unknown):x is string=>
 typeof x==="string"&&/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/.test(x);
const validTime=(x:unknown):x is string=>
 typeof x==="string"&&Number.isFinite(Date.parse(x));
const WEATHER_DECISIONS=["workable","caution","postpone","reschedule","blocked"] as const;
const isDecision=(x:unknown):x is Build467WeatherDecision=>
 typeof x==="string"&&WEATHER_DECISIONS.some(code=>code===x);
const order=(a:Build467Event,b:Build467Event)=>
 a.sourceVersion-b.sourceVersion||Date.parse(a.occurredAt)-Date.parse(b.occurredAt)||
 a.eventId.localeCompare(b.eventId);
const receiptOrder=(a:Build467Event,b:Build467Event)=>
 Date.parse(a.observedAt)-Date.parse(b.observedAt)||a.eventId.localeCompare(b.eventId);
const diagnosticLabel=(x:Build467Event)=>x.eventType+"|"+(x.replayKey??"-");
const shouldHaveReplay=(x:Build467Event)=>x.eventType.startsWith("yw.field.offline.");
const mustHaveDecision=(x:Build467Event)=>x.eventType==="yw.workability.decision.recorded";
const mustNotHaveDecision=(x:Build467Event)=>!mustHaveDecision(x);
const requireProof=(x:Build467Event)=>[
 "yw.field.offline.replayed","yw.workability.observation.recorded",
 "yw.workability.decision.recorded","yw.dispatch.no_work.released"
].includes(x.eventType);
export function build467FieldWeatherBoundary(input:readonly Build467Event[],now=new Date()){
 const unique:Build467Event[]=[];
 const seenIds=new Map<string,string>();
 const seenReceipts=new Map<string,string>();
 let duplicates=0,conflicts=0,receiptConflicts=0,excluded=0,olderStageVersionsIgnored=0;
 for(const e of input){
  if(e.sourceApplicationId!=="yard-workers"||
   !validId(e.tenantId)||!validId(e.companyId)||!validId(e.siteId)||
   !validId(e.workOrderId)||!validId(e.dispatchId)||
   !validId(e.eventId)||!validId(e.sourceReceiptId)||
   !BUILD467_SOURCE_TYPES.includes(e.eventType)||
   e.purpose!=="OPERATIONS_SUMMARY"||
   !Number.isSafeInteger(e.sourceVersion)||e.sourceVersion<1||
   !validTime(e.occurredAt)||!validTime(e.observedAt)||
   Date.parse(e.occurredAt)>now.getTime()+120000||
   Date.parse(e.observedAt)>now.getTime()+120000||
   (shouldHaveReplay(e)&&!validId(e.replayKey))||
   (mustHaveDecision(e)&&!isDecision(e.decisionCode))||
   (mustNotHaveDecision(e)&&e.decisionCode!==null)||
   (e.replayKey!==null&&!validId(e.replayKey))||
   (e.evidenceRef!==null&&!validId(e.evidenceRef))){excluded++;continue;}
  const identity=e.tenantId+"|"+e.eventId;
  const receiptKey=e.tenantId+"|"+e.sourceReceiptId;
  const fingerprint=[e.companyId,e.siteId,e.workOrderId,e.dispatchId,
   e.eventType,e.sourceVersion,e.occurredAt,e.replayKey,e.decisionCode,e.evidenceRef].join("|");
  if(seenIds.has(identity)){
   if(seenIds.get(identity)===fingerprint)duplicates++;else conflicts++;
   continue;
  }
  if(seenReceipts.has(receiptKey)){
   receiptConflicts++;continue;
  }
  seenIds.set(identity,fingerprint);seenReceipts.set(receiptKey,identity);unique.push(e);
 }
 const grouped=new Map<string,Build467Event[]>();
 for(const e of unique){
  const key=[e.tenantId,e.companyId,e.siteId,e.workOrderId,e.dispatchId].join("|");
  grouped.set(key,[...(grouped.get(key)??[]),e]);
 }
 const cases=[...grouped].map(([key,events])=>{
  const latestByStage=new Map<string,Build467Event>();
  const chronological=[...events].sort(order);
  // Arrival-order replacement prevents a late, lower source version from overriding a newer state.
  for(const e of [...events].sort(receiptOrder)){
   const stage=diagnosticLabel(e);
   const existing=latestByStage.get(stage);
   if(existing&&order(e,existing)<0){olderStageVersionsIgnored++;continue;}
   latestByStage.set(stage,e);
  }
  const reduced=[...latestByStage.values()];
  const issues:string[]=[];
  const queueKeys=new Set(reduced.filter(e=>e.eventType==="yw.field.offline.queued").map(e=>e.replayKey!));
  const ackByKey=new Map<string,Build467Event>();
  for(const e of chronological.filter(e=>
   e.eventType==="yw.field.offline.replayed"||e.eventType==="yw.field.offline.replay_rejected")){
   const previous=ackByKey.get(e.replayKey!);
   if(!previous||order(e,previous)>0)ackByKey.set(e.replayKey!,e);
  }
  let pendingReplays=0,reportedReplayReceipts=0,replayRejections=0,orphanAcks=0;
  for(const replayKey of new Set([...queueKeys,...ackByKey.keys()])){
   const queued=latestByStage.get("yw.field.offline.queued|"+replayKey);
   const ack=ackByKey.get(replayKey);
   if(!queued){orphanAcks++;issues.push("ACK_WITHOUT_ORIGINAL_QUEUE");continue;}
   if(!ack){pendingReplays++;continue;}
   if(order(ack,queued)<=0){pendingReplays++;issues.push("ACK_NOT_NEWER_THAN_QUEUE");continue;}
   if(ack.eventType==="yw.field.offline.replay_rejected"){
    replayRejections++;issues.push("REPLAY_REJECTED_BY_SOURCE");
   }else if(!ack.evidenceRef){
    issues.push("REPLAY_WITHOUT_CANONICAL_RECEIPT_REFERENCE");
   }else reportedReplayReceipts++;
  }
  if(pendingReplays>0)issues.push("OFFLINE_ACTIONS_STILL_QUEUED");
  if(replayRejections>0)issues.push("SOURCE_REPLAY_REJECTIONS");
  const observations=chronological.filter(e=>e.eventType==="yw.workability.observation.recorded");
  const decisions=chronological.filter(e=>e.eventType==="yw.workability.decision.recorded");
  const observation=observations.at(-1)??null;
  const decision=decisions.at(-1)??null;
  const observationAgeMinutes=observation?Math.floor((now.getTime()-Date.parse(observation.occurredAt))/60000):null;
  const weatherEvidenceFresh=!!observation&&observationAgeMinutes!==null&&observationAgeMinutes>=0&&
   observationAgeMinutes<=24*60&&!!observation.evidenceRef;
  const decisionLinked=!!decision&&!!observation&&order(decision,observation)>0&&
   !!decision.evidenceRef&&weatherEvidenceFresh;
  let weatherState="NO_SOURCE_WEATHER_OBSERVATION";
  if(observation&&!weatherEvidenceFresh)weatherState="MISSING_OR_STALE_WEATHER_OBSERVATION";
  else if(observation&&!decisionLinked)weatherState="MISSING_OR_UNLINKED_SUPERVISOR_DECISION";
  else if(decisionLinked){
   weatherState=["postpone","reschedule","blocked"].includes(decision!.decisionCode!)
    ?"SOURCE_REPORTED_WEATHER_DELAY_OR_BLOCK"
    :"SOURCE_REPORTED_WORKABILITY_NOT_FIELD_AUTHORITY";
  }
  if(!decisionLinked)issues.push("INCOMPLETE_WEATHER_SUPERVISOR_EVIDENCE");
  const weatherDelayReported=weatherState==="SOURCE_REPORTED_WEATHER_DELAY_OR_BLOCK";
  const holds=chronological.filter(e=>e.eventType==="yw.dispatch.no_work.held");
  const releases=chronological.filter(e=>e.eventType==="yw.dispatch.no_work.released");
  const attempts=chronological.filter(e=>e.eventType==="yw.field.execution.attempted");
  const noWorkBoundaries=chronological.filter(e=>e.eventType==="yw.dispatch.no_work.held"||
   e.eventType==="yw.dispatch.no_work.released");
  const latestBoundary=noWorkBoundaries.at(-1)??null;
  const noWorkActive=latestBoundary?.eventType==="yw.dispatch.no_work.held";
  // A reported release only counts as a complete report with its original evidence reference,
  // after a hold and a fresh, dated workable/caution decision. It never grants permission.
  const releaseWithEvidence=(release:Build467Event)=>{
   const prior=holds.filter(h=>order(h,release)<0).at(-1);
   const priorDecision=decisions.filter(d=>order(d,release)<0).at(-1);
   const priorObservation=observations.filter(o=>order(o,release)<0).at(-1);
   const observationAgeMs=priorObservation?
    Date.parse(release.occurredAt)-Date.parse(priorObservation.occurredAt):NaN;
   return !!release.evidenceRef&&!!prior&&!!priorDecision&&!!priorObservation&&
    !!priorDecision.evidenceRef&&!!priorObservation.evidenceRef&&
    ["workable","caution"].includes(priorDecision.decisionCode??"")&&
    order(priorObservation,prior)>0&&order(priorDecision,priorObservation)>0&&
    Number.isFinite(observationAgeMs)&&observationAgeMs>=0&&observationAgeMs<=24*60*60000;
  };
  let unsafeAttemptReports=0;
  for(const attempt of attempts){
   const priorHold=holds.filter(h=>order(h,attempt)<0).at(-1);
   const lastWeatherBeforeAttempt=decisions.filter(d=>order(d,attempt)<0).at(-1);
   const currentWeatherBlocked=!!lastWeatherBeforeAttempt&&
    ["postpone","reschedule","blocked"].includes(lastWeatherBeforeAttempt.decisionCode??"");
   const clear=!!priorHold&&releases.some(release=>order(release,priorHold)>0&&
    order(release,attempt)<0&&releaseWithEvidence(release));
   // A later blocked supervisor weather decision re-imposes the no-work boundary
   // even if a previously recorded release had a valid source reference.
   if(currentWeatherBlocked||(priorHold&&!clear))unsafeAttemptReports++;
  }
  const lastRelease=releases.at(-1)??null;
  const latestWeatherDecision=decisions.at(-1);
  const postReleaseWeatherBlock=!!lastRelease&&!!latestWeatherDecision&&
   order(latestWeatherDecision,lastRelease)>0&&
   ["postpone","reschedule","blocked"].includes(latestWeatherDecision.decisionCode??"");
  let noWorkState="NO_NO_WORK_HOLD_EVIDENCE";
  if(noWorkActive)noWorkState="SOURCE_REPORTED_NO_WORK_HOLD";
  else if(postReleaseWeatherBlock)noWorkState="RELEASE_OVERRIDDEN_BY_WEATHER_HOLD";
  else if(latestBoundary&&lastRelease){
   noWorkState=releaseWithEvidence(lastRelease)?
    "SOURCE_REPORTED_RELEASE_NOT_INDEPENDENTLY_VERIFIED":
    "UNVERIFIED_RELEASE_EVIDENCE";
  }
  if(postReleaseWeatherBlock)issues.push("POST_RELEASE_WEATHER_BLOCK");
  if(noWorkActive)issues.push("ACTIVE_SOURCE_NO_WORK_HOLD");
  if(lastRelease&&!releaseWithEvidence(lastRelease))issues.push("RELEASE_UNLINKED_TO_FRESH_SOURCE_AUTHORITY");
  if(unsafeAttemptReports>0)issues.push("WORK_ATTEMPT_REPORTED_DURING_NO_WORK_HOLD");
  // Even after a release, an earlier violation remains visible. The Master does not authorize work.
  const lastReceipt=Math.max(...events.map(e=>Date.parse(e.observedAt)));
  const receiptAgeMinutes=Math.max(0,Math.floor((now.getTime()-lastReceipt)/60000));
  const stale=receiptAgeMinutes>120;
  if(stale)issues.push("SOURCE_RECEIPT_STALE");
  if(events.some(requireProof)&&events.some(e=>requireProof(e)&&!e.evidenceRef))
   issues.push("CANONICAL_EVIDENCE_REFERENCE_MISSING");
  const status=unsafeAttemptReports?"REPORTED_UNSAFE_ATTEMPT_HOLD":
   noWorkActive?"SOURCE_REPORTED_NO_WORK_HOLD":
   weatherDelayReported?"SOURCE_REPORTED_WEATHER_DELAY":
   issues.length?"HOLD_MISSING_OR_STALE_EVIDENCE":
   "SOURCE_REPORTED_ONLY_NOT_FIELD_CERTIFIED";
  return {caseKey:key,tenantId:events[0].tenantId,companyId:events[0].companyId,
   siteId:events[0].siteId,workOrderId:events[0].workOrderId,dispatchId:events[0].dispatchId,
   receiptAgeMinutes,stale,eventsObserved:events.length,queueCount:queueKeys.size,
   pendingReplays,reportedReplayReceipts,replayRejections,orphanAcks,
   weatherState,weatherDecision:decision?.decisionCode??null,weatherObservationAgeMinutes:observationAgeMinutes,
   weatherDelayReported,weatherEvidenceFresh,supervisorDecisionLinked:decisionLinked,
   noWorkState,noWorkActive,sourceReportedNoWorkHolds:holds.length,
   sourceReportedReleases:releases.length,unsafeAttemptReports,
   issues:[...new Set(issues)],status,
   independentWeatherVerified:false,physicalFieldWitnessVerified:false,
   originalWorkAuthorized:false,originalDispatchMutated:false,
   originalCustomerNotified:false,productionAccepted:false};
 }).sort((a,b)=>a.caseKey.localeCompare(b.caseKey));
 const unsafeAttemptReports=cases.reduce((n,c)=>n+c.unsafeAttemptReports,0);
 const activeNoWorkHolds=cases.filter(c=>c.noWorkActive).length;
 const weatherDelays=cases.filter(c=>c.weatherDelayReported).length;
 const pendingReplays=cases.reduce((n,c)=>n+c.pendingReplays,0);
 const sourceReportedReplayReceipts=cases.reduce((n,c)=>n+c.reportedReplayReceipts,0);
 const rejectedReplays=cases.reduce((n,c)=>n+c.replayRejections,0);
 return {schema:BUILD467_SCHEMA,build:467,source:"yard-workers",
  sourceEventContract:"CANDIDATE_REQUIRES_YW_SOURCE_OWNER_APPROVAL",
  rawEventCount:input.length,acceptedUniqueEventCount:unique.length,excludedEvents:excluded,
  duplicateIdsSuppressed:duplicates,conflictingEventIds:conflicts,
  conflictingReceiptIds:receiptConflicts,olderStageVersionsIgnored,
  caseCount:cases.length,denominator:cases.length,
  pendingReplays,sourceReportedReplayReceipts,rejectedReplays,
  weatherDelays,activeNoWorkHolds,unsafeAttemptReports,
  independentlyVerified:0,physicalFieldCertified:0,
  observationStatus:cases.length===0?"NO_AUTHENTICATED_FIELD_OR_WEATHER_SOURCE_EVENTS":
   conflicts||receiptConflicts||unsafeAttemptReports?"HOLD_CONFLICT_OR_UNSAFE_SOURCE_REPORT":
   activeNoWorkHolds||weatherDelays?"SOURCE_REPORTED_WEATHER_OR_NO_WORK_HOLD":
   cases.some(c=>c.issues.length)?"HOLD_INCOMPLETE_OR_STALE_REPORTS":
   "SOURCE_REPORTED_NOT_INDEPENDENTLY_CERTIFIED",
  acceptance:"HOLD_ORIGINAL_YW_FIELD_WEATHER_SAFETY_REPLAY_AND_DISPATCH_READBACK",
  liveWeatherProviderQueried:false,workAuthorizedByMaster:false,
  dispatchChangedByMaster:false,notificationsSentByMaster:false,
  customerOrFinancialDataMutated:false,cases,
  note:"This is a read-only summary of authenticated source receipts under a proposed Yard Workers event contract. Weather observations and supervisor decisions remain source records; the Master never calculates a safety release, authorizes dispatch, or certifies physical work."};
}
