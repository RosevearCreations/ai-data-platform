import assert from "node:assert/strict";
import {auditBuild465} from "../lib/build465-site12-replay-integrity";
import {build452Site12Trace,type Build452Event} from "../lib/build452-site12-trace";
const now=new Date("2026-11-29T12:00:00Z");
const e=(type:Build452Event["eventType"],version:number,id:string):Build452Event=>({
 product:"icamp",tenantId:"camp-rosevear",eventId:id,eventType:type,
 siteNumber:"12",objectId:"site12",operationId:"stay-test",
 occurredAt:new Date(now.getTime()-15000+version*1000).toISOString(),
 observedAt:now.toISOString(),version,purpose:"OPERATIONS_SUMMARY",
 sourceReceiptId:"receipt-"+id,folioReference:null
});
const req=e("camp.site.maintenance.requested",1,"event-1");
const ack=e("camp.site.maintenance.acknowledged",3,"event-3");
const late=e("camp.site.maintenance.resolved",2,"event-2");
const r=auditBuild465(build452Site12Trace([req,ack,late,{...req}],{now}));
assert.equal(r.suppressedDuplicateEventIds,1);
assert.equal(r.reportedLogicalCases,1);
assert.equal(r.rows[0].authoritativeCurrentCase,"ACKNOWLEDGED");
assert.ok(r.olderVersionsIgnored>=1);
assert.equal(r.independentlyConfirmedZeroDuplicateCharges,false);
assert.equal(r.productionAcceptance,"HOLD");
const conflict=auditBuild465(build452Site12Trace([req,{...req,eventType:"camp.site.maintenance.resolved"}],{now}));
assert.equal(conflict.conflictingEventIds,1);
assert.ok(conflict.blockers.includes("CONFLICTING_EVENT_IDENTITIES"));
console.log("Build 465 duplicate, conflicting event, older-resolution and no-fabricated-ledger verification: PASS");
