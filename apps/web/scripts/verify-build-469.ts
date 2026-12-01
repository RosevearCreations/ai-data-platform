import assert from "node:assert/strict";
import {inspectBuild469,type Build469Event} from "../lib/build469-rosie-handover";
const now=new Date("2026-12-01T12:00:00Z");
const at=(n:number)=>new Date(now.getTime()-60000*n).toISOString();
const base:Build469Event={tenantId:"tenant-a",companyId:"rosie-shop",jobId:"job-1",
 eventId:"handover-1",receiptId:"receipt-handover-1",
 eventType:"rosie.job.handover.presented",sourceVersion:1,
 occurredAt:at(20),observedAt:at(19),purpose:"OPERATIONS_SUMMARY",
 evidenceRef:"signed-handover-1",grossRevenueCents:null,directCostCents:null};
const make=(eventType:Build469Event["eventType"],id:string,
 patch:Partial<Build469Event>={}):Build469Event=>({
 ...base,eventId:id,receiptId:"receipt-"+id,eventType,...patch});
const ack=make("rosie.job.handover.customer.acknowledged","ack-1",
 {occurredAt:at(18),observedAt:at(17),evidenceRef:"source-ack-1"});
const visit=make("rosie.job.return_visit.requested","return-1",
 {occurredAt:at(16),observedAt:at(15),evidenceRef:"source-return-1"});
const completed=make("rosie.job.return_visit.completed","complete-1",
 {occurredAt:at(12),observedAt:at(11)});
const finance=make("rosie.job.contribution.reported","finance-1",
 {grossRevenueCents:20000,directCostCents:7500,occurredAt:at(10),observedAt:at(9),
  evidenceRef:"source-cost-summary"});
const good=inspectBuild469([base,ack,visit,completed,finance],now);
assert.equal(good.jobCount,1);
assert.equal(good.sourceReportedCustomerAcks,1);
assert.equal(good.openReturnVisits,0);
assert.equal(good.jobs[0].sourceReportedContributionCents,12500);
assert.equal(good.jobs[0].independentCustomerAckVerified,false);
assert.equal(good.jobs[0].providerSettlementVerified,false);
assert.equal(good.independentlyAccepted,0);
assert.equal(good.observationStatus,"SOURCE_REPORTED_ONLY_NOT_INDEPENDENTLY_ACCEPTED");
assert.equal(inspectBuild469([base,ack,visit,finance],now).openReturnVisits,1);
assert.ok(inspectBuild469([base,ack,visit,finance],now).jobs[0].issues.includes("RETURN_VISIT_OPEN"));
assert.ok(inspectBuild469([base,finance],now).jobs[0].issues.includes("CUSTOMER_ACK_NOT_OBSERVED"));
const isolated=inspectBuild469([base,make("rosie.job.handover.presented","handover-2",
 {tenantId:"tenant-b"})],now);
assert.equal(isolated.jobCount,2,"tenant boundaries must never merge");
assert.equal(inspectBuild469([base,base],now).duplicateEventsSuppressed,1);
assert.equal(inspectBuild469([base,{...base,jobId:"job-other"}],now).conflictingEventIds,1);
assert.equal(inspectBuild469([base,{...ack,receiptId:base.receiptId}],now).conflictingReceiptIds,1);
assert.equal(inspectBuild469([make("rosie.job.contribution.reported","bad",
 {grossRevenueCents:-1,directCostCents:100})],now).excludedEvents,1);
assert.equal(inspectBuild469([make("rosie.job.contribution.reported","bad2",
 {grossRevenueCents:200,directCostCents:null})],now).excludedEvents,1);
assert.equal(inspectBuild469([base,make("rosie.job.contribution.reported","finance",
 {grossRevenueCents:100,directCostCents:300})],now).jobs[0].sourceReportedContributionCents,-200,
 "negative contribution is allowed only when derived from valid nonnegative source entries");
assert.ok(inspectBuild469([make("rosie.job.handover.customer.acknowledged","orphan",
 {occurredAt:at(22)})],now).jobs[0].issues.includes("ACK_WITHOUT_HANDOVER"));
assert.ok(inspectBuild469([make("rosie.job.handover.presented","stale",
 {occurredAt:at(200),observedAt:at(200)})],now).jobs[0].issues.includes("SOURCE_RECEIPTS_STALE"));
assert.equal(inspectBuild469([],now).observationStatus,"NO_AUTHENTICATED_ROSIE_JOB_EVENTS");
console.log("Build 469: owner-only Rosie handover, open-return, cost arithmetic, tenant isolation and no false independent acceptance passed");
