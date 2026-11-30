import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {build466NorthBedTrace,type Build466Event,type Build466EventType} from "../lib/build466-yw-north-bed-trace";
const now=new Date("2026-11-30T12:00:00Z");
const stages:Build466EventType[]=[
 "yw.change_order.discovered","yw.change_order.evidence_recorded",
 "yw.change_order.reviewed","yw.change_order.customer_authorized",
 "yw.change_order.scope_applied","yw.change_order.invoice_linked"];
function event(type:Build466EventType,index:number,overrides:Partial<Build466Event>={}):Build466Event{
 return {sourceApplicationId:"yard-workers",tenantId:"tenant-a",companyId:"company-a",
 siteId:"site-a",zoneId:"zone-001",zoneName:"North bed",workOrderId:"work-order-001",
 changeOrderId:"change-001",eventId:"evt-"+index,eventType:type,sourceReceiptId:"receipt-"+index,
 sourceVersion:index,occurredAt:new Date(now.getTime()-60000+index*1000).toISOString(),
 observedAt:now.toISOString(),purpose:"OPERATIONS_SUMMARY",
 evidenceRef:"reference-"+index,...overrides};
}
const full=stages.map((s,i)=>event(s,i+1));
const r=build466NorthBedTrace(full,now);
assert.equal(r.denominator,1);
assert.equal(r.sourceReportedComplete,1);
assert.equal(r.independentlyAccepted,0);
assert.equal(r.acceptance.startsWith("HOLD"),true);
assert.equal(r.journeys[0].invoicePostingVerified,false);
assert.equal(r.journeys[0].originalBudgetMutationVerified,false);
assert.equal(r.journeys[0].fieldExecutionVerified,false);
assert.equal(build466NorthBedTrace([],now).observationStatus,"NO_AUTHENTICATED_NORTH_BED_SOURCE_EVENTS");
const partial=build466NorthBedTrace(full.slice(0,3),now);
assert.equal(partial.sourceReportedComplete,0);
assert.ok(partial.journeys[0].missingStages.includes("customer.authorization"));
const stale=build466NorthBedTrace(full.map(e=>({...e,observedAt:new Date(now.getTime()-3*3600000).toISOString()})),now);
assert.equal(stale.sourceReportedComplete,0);
assert.equal(stale.staleJourneys,1);
const denied=build466NorthBedTrace(full.concat(event("yw.change_order.customer_declined",7)),now);
assert.equal(denied.sourceReportedComplete,0);
assert.equal(denied.journeys[0].latestCustomerDecision,"SOURCE_REPORTED_DECLINED");
const invalidRef=build466NorthBedTrace(full.map(e=>e.eventType==="yw.change_order.customer_authorized"?{...e,evidenceRef:null}:e),now);
assert.equal(invalidRef.sourceReportedComplete,0);
assert.ok(invalidRef.journeys[0].missingStages.includes("customer.authorization.evidence_ref"));
const replay=build466NorthBedTrace([...full,full[0]],now);
assert.equal(replay.duplicatesSuppressed,1);
assert.equal(replay.denominator,1);
const conflicting=build466NorthBedTrace([...full,{...full[0],eventType:"yw.change_order.customer_declined"}],now);
assert.equal(conflicting.conflictingEventIds,1);
assert.equal(conflicting.observationStatus,"HOLD_PARTIAL_STALE_OR_CONFLICTING_SOURCE");
const isolated=build466NorthBedTrace([...full,event("yw.change_order.discovered",1,{tenantId:"tenant-b"})],now);
assert.equal(isolated.journeyCount,2);
const wrongZone=build466NorthBedTrace([event("yw.change_order.discovered",1,{zoneName:"South bed"})],now);
assert.equal(wrongZone.excludedEvents,1);
const outOfOrder=build466NorthBedTrace([...full,event("yw.change_order.customer_authorized",7,{sourceVersion:2})],now);
assert.ok(outOfOrder.outOfOrderIgnored>=1);
const db=readFileSync(new URL("../lib/build466-yw-north-bed-database.ts",import.meta.url),"utf8");
assert.match(db,/current_master_sysop_role/);
assert.match(db,/source_application_id='yard-workers'/);
assert.match(db,/app\.webhook_receipts/);
assert.match(db,/received_at>=now\(\)-interval '14 days'/);
assert.match(db,/limit 1000/);
assert.doesNotMatch(db,/insert into|update app\./);
const api=readFileSync(new URL("../app/api/owner-yw-north-bed-trace/route.ts",import.meta.url),"utf8");
assert.match(api,/authentication_required/);
const page=readFileSync(new URL("../app/owner-yw-north-bed-trace/page.tsx",import.meta.url),"utf8");
assert.match(page,/No user data entry is requested here/);
assert.match(page,/NOT VERIFIED/);
console.log("Build 466 North bed: source stages, order, owner scope, tenant separation, replay, stale and no false business acceptance: PASS");
