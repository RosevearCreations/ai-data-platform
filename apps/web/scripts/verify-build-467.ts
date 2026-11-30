import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {build467FieldWeatherBoundary,
 type Build467Event,type Build467EventType}
 from "../lib/build467-field-weather-boundary";
const now=new Date("2026-11-30T13:00:00Z");
const baseTime=Date.parse("2026-11-30T12:40:00Z");
function e(eventType:Build467EventType,version:number,more:Partial<Build467Event>={}):Build467Event{
 return {sourceApplicationId:"yard-workers",tenantId:"tenant-a",
 companyId:"company-a",siteId:"site-a",workOrderId:"work-1",dispatchId:"dispatch-1",
 eventId:"event-"+version,eventType,sourceReceiptId:"receipt-"+version,
 sourceVersion:version,
 occurredAt:new Date(baseTime+version*2000).toISOString(),
 observedAt:new Date(now.getTime()-60000+version*1000).toISOString(),
 purpose:"OPERATIONS_SUMMARY",evidenceRef:"original-"+version,
 replayKey:eventType.startsWith("yw.field.offline.")?"action-1":null,
 decisionCode:eventType==="yw.workability.decision.recorded"?"workable":null,...more};
}
const clean=[
 e("yw.field.offline.queued",1,{evidenceRef:null}),
 e("yw.field.offline.replayed",2),
 e("yw.dispatch.no_work.held",3),
 e("yw.workability.observation.recorded",4),
 e("yw.workability.decision.recorded",5),
 e("yw.dispatch.no_work.released",6),
 e("yw.field.execution.attempted",7)
];
const report=build467FieldWeatherBoundary(clean,now);
assert.equal(report.caseCount,1);
assert.equal(report.sourceReportedReplayReceipts,1);
assert.equal(report.pendingReplays,0);
assert.equal(report.unsafeAttemptReports,0);
assert.equal(report.cases[0].noWorkState,"SOURCE_REPORTED_RELEASE_NOT_INDEPENDENTLY_VERIFIED");
assert.equal(report.cases[0].weatherState,"SOURCE_REPORTED_WORKABILITY_NOT_FIELD_AUTHORITY");
assert.equal(report.independentlyVerified,0);
assert.equal(report.physicalFieldCertified,0);
assert.equal(report.workAuthorizedByMaster,false);
assert.equal(report.dispatchChangedByMaster,false);
assert.equal(report.liveWeatherProviderQueried,false);
assert.equal(report.acceptance.startsWith("HOLD"),true);
const absent=build467FieldWeatherBoundary([],now);
assert.equal(absent.caseCount,0);
assert.equal(absent.observationStatus,"NO_AUTHENTICATED_FIELD_OR_WEATHER_SOURCE_EVENTS");
assert.equal(absent.independentlyVerified,0);
const duplicate=build467FieldWeatherBoundary([...clean,clean[1]],now);
assert.equal(duplicate.duplicateIdsSuppressed,1);
assert.equal(duplicate.sourceReportedReplayReceipts,1);
const conflicting=build467FieldWeatherBoundary([...clean,{...clean[1],eventType:"yw.field.offline.replay_rejected"}],now);
assert.equal(conflicting.conflictingEventIds,1);
assert.equal(conflicting.observationStatus,"HOLD_CONFLICT_OR_UNSAFE_SOURCE_REPORT");
const receiptConflict=build467FieldWeatherBoundary([...clean,e("yw.field.offline.queued",8,{sourceReceiptId:"receipt-1"})],now);
assert.equal(receiptConflict.conflictingReceiptIds,1);
const queued=build467FieldWeatherBoundary([clean[0]],now);
assert.equal(queued.pendingReplays,1);
assert.equal(queued.sourceReportedReplayReceipts,0);
const orphan=build467FieldWeatherBoundary([clean[1]],now);
assert.equal(orphan.cases[0].orphanAcks,1);
assert.equal(orphan.sourceReportedReplayReceipts,0);
const rejected=build467FieldWeatherBoundary([clean[0],e("yw.field.offline.replay_rejected",2)],now);
assert.equal(rejected.rejectedReplays,1);
assert.equal(rejected.sourceReportedReplayReceipts,0);
const missingAckRef=build467FieldWeatherBoundary([clean[0],{...clean[1],evidenceRef:null}],now);
assert.equal(missingAckRef.sourceReportedReplayReceipts,0);
assert.ok(missingAckRef.cases[0].issues.includes("REPLAY_WITHOUT_CANONICAL_RECEIPT_REFERENCE"));
const activeHold=build467FieldWeatherBoundary(clean.filter(x=>x.sourceVersion!==6&&x.sourceVersion!==7),now);
assert.equal(activeHold.activeNoWorkHolds,1);
assert.equal(activeHold.cases[0].noWorkActive,true);
const unsafe=build467FieldWeatherBoundary(clean.filter(x=>x.sourceVersion!==6),now);
assert.equal(unsafe.unsafeAttemptReports,1);
assert.equal(unsafe.observationStatus,"HOLD_CONFLICT_OR_UNSAFE_SOURCE_REPORT");
assert.ok(unsafe.cases[0].issues.includes("WORK_ATTEMPT_REPORTED_DURING_NO_WORK_HOLD"));
const weatherDelay=build467FieldWeatherBoundary(clean.map(x=>
 x.eventType==="yw.workability.decision.recorded"?{...x,decisionCode:"postpone"}:x),now);
assert.equal(weatherDelay.weatherDelays,1);
assert.equal(weatherDelay.unsafeAttemptReports,1);
assert.equal(weatherDelay.cases[0].noWorkState,"UNVERIFIED_RELEASE_EVIDENCE");
const staleObservation=build467FieldWeatherBoundary(clean.map(x=>
 x.eventType==="yw.workability.observation.recorded"?
 {...x,occurredAt:"2026-11-28T07:00:00Z"}:x),now);
assert.equal(staleObservation.cases[0].weatherEvidenceFresh,false);
assert.equal(staleObservation.cases[0].noWorkState,"UNVERIFIED_RELEASE_EVIDENCE");
const staleSource=build467FieldWeatherBoundary(clean.map(x=>({
 ...x,observedAt:"2026-11-30T09:00:00Z"})),now);
assert.equal(staleSource.cases[0].stale,true);
assert.ok(staleSource.cases[0].issues.includes("SOURCE_RECEIPT_STALE"));
const postReleaseWeatherHold=build467FieldWeatherBoundary([
 ...clean,e("yw.workability.decision.recorded",8,{decisionCode:"blocked"}),
 e("yw.field.execution.attempted",9)],now);
assert.equal(postReleaseWeatherHold.weatherDelays,1);
assert.equal(postReleaseWeatherHold.unsafeAttemptReports,1);
assert.equal(postReleaseWeatherHold.cases[0].noWorkState,"RELEASE_OVERRIDDEN_BY_WEATHER_HOLD");
assert.ok(postReleaseWeatherHold.cases[0].issues.includes("POST_RELEASE_WEATHER_BLOCK"));
const noFreshReobservation=build467FieldWeatherBoundary([
 clean[0],clean[1],clean[3],clean[4],clean[2],clean[5],clean[6]
].map(x=>x.eventType==="yw.dispatch.no_work.held"?{...x,sourceVersion:5}:x),now);
// The release needs a post-hold workability observation; source-reported release alone cannot clear it.
assert.equal(noFreshReobservation.cases[0].noWorkState,"UNVERIFIED_RELEASE_EVIDENCE");
const wrongTenant=build467FieldWeatherBoundary([...clean,e("yw.field.offline.queued",8,{tenantId:"tenant-b"})],now);
assert.equal(wrongTenant.caseCount,2);
assert.equal(wrongTenant.sourceReportedReplayReceipts,1);
const earlierDecision=e("yw.workability.decision.recorded",9,{
 sourceVersion:2,decisionCode:"blocked",observedAt:"2026-11-30T13:00:01Z"});
const lateOld=build467FieldWeatherBoundary([...clean,earlierDecision],now);
assert.equal(lateOld.olderStageVersionsIgnored>=1,true);
assert.equal(lateOld.cases[0].weatherDecision,"workable");
const missingDecision=build467FieldWeatherBoundary(clean.filter(x=>x.sourceVersion!==5),now);
assert.equal(missingDecision.cases[0].supervisorDecisionLinked,false);
assert.equal(missingDecision.cases[0].noWorkState,"UNVERIFIED_RELEASE_EVIDENCE");
const invalid=build467FieldWeatherBoundary([
 e("yw.field.offline.replayed",1,{replayKey:null}),
 e("yw.workability.decision.recorded",2,{decisionCode:null}),
 e("yw.field.offline.queued",3,{tenantId:"other|tenant"})
],now);
assert.equal(invalid.caseCount,0);
assert.equal(invalid.excludedEvents,3);
const db=readFileSync(new URL("../lib/build467-field-weather-database.ts",import.meta.url),"utf8");
assert.match(db,/current_master_sysop_role/);
assert.match(db,/source_application_id='yard-workers'/);
assert.match(db,/from app.webhook_receipts/);
assert.match(db,/received_at>=now\(\)-interval '14 days'/);
assert.match(db,/limit 1000/);
assert.doesNotMatch(db,/insert into|update app\.|delete from/);
const api=readFileSync(new URL("../app/api/owner-field-weather-boundary/route.ts",import.meta.url),"utf8");
assert.match(api,/authentication_required/);
assert.match(api,/Cache-Control/);
const page=readFileSync(new URL("../app/owner-field-weather-boundary/page.tsx",import.meta.url),"utf8");
assert.match(page,/No test or manual data entry is currently requested/);
assert.match(page,/NOT VERIFIED/);
assert.match(page,/Not observed/);
console.log("Build 467: offline replay, duplicate/conflicting receipts, stale weather, supervisor hold, no-work boundary and owner-only readback PASS");
