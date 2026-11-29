import assert from "node:assert/strict";
import {auditBuild463} from "../lib/build463-site12-repair-audit";
import {build452Site12Trace,type Build452Event} from "../lib/build452-site12-trace";
const now=new Date("2026-11-29T12:00:00Z");
const event=(kind:Build452Event["eventType"],version:number):Build452Event=>({
 product:"icamp",tenantId:"camp-rosevear",eventId:"repair-"+version,
 eventType:kind,siteNumber:"12",objectId:"site12",operationId:"stay-test",
 occurredAt:new Date(now.getTime()-10000+version*1000).toISOString(),
 observedAt:now.toISOString(),version,purpose:"OPERATIONS_SUMMARY",sourceReceiptId:"receipt-"+version,
 folioReference:null});
const r=auditBuild463(build452Site12Trace([
 event("camp.site.maintenance.requested",1),
 event("camp.site.maintenance.acknowledged",2),
 event("camp.site.maintenance.resolved",3)
],{now}));
assert.equal(r.reportedResolved,1);
assert.equal(r.independentlyAccepted,0);
assert.ok(r.rows[0].missing.includes("site.map.overlay"));
assert.ok(r.rows[0].missing.includes("independent.guest.confirmation"));
assert.equal(auditBuild463(build452Site12Trace([],{now})).noRepairEventObserved,true);
console.log("Build 463 free-repair source stages, map overlay hold and no fabricated acceptance: PASS");
