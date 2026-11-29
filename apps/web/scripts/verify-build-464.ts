import assert from "node:assert/strict";
import {auditBuild464} from "../lib/build464-site12-paid-addon-audit";
import {build452Site12Trace,type Build452Event} from "../lib/build452-site12-trace";
const now=new Date("2026-11-29T12:00:00Z");
const stages:Build452Event["eventType"][]=["camp.site.addon.requested","camp.site.addon.approved",
 "camp.site.addon.delivered","camp.site.payment.captured","camp.site.folio.posted"];
const input:Build452Event[]=stages.map((eventType,i)=>({product:"icamp",tenantId:"camp-rosevear",
 eventId:"addon-"+i,eventType,siteNumber:"12",objectId:"site12",operationId:"stay-addon",
 occurredAt:new Date(now.getTime()-9000+i*1000).toISOString(),observedAt:now.toISOString(),
 version:i+1,purpose:"OPERATIONS_SUMMARY",sourceReceiptId:"receipt-"+i,
 folioReference:i===4?"folio-123":null}));
const report=auditBuild464(build452Site12Trace(input,{now}));
assert.equal(report.sourceReportedComplete,1);
assert.equal(report.independentlyReconciled,0);
assert.ok(report.rows[0].missing.includes("inventory.readback"));
assert.ok(report.rows[0].missing.includes("provider_settlement_readback"));
assert.equal(report.moneyPostedByMaster,false);
assert.equal(auditBuild464(build452Site12Trace([],{now})).denominator,0);
console.log("Build 464 add-on, delivery, payment/folio source stages and mandatory inventory/settlement holds: PASS");
