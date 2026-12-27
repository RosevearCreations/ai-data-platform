import assert from "node:assert/strict";
import {reconcileBuild518 as run,type SourceRow,type Summary} from "../lib/build518-rosie-bookings";
const now=Date.parse("2026-12-12T12:00:00Z");
const p:Summary={purpose:"OPERATIONS_SUMMARY",companyId:"TEST-shop",version:1,currency:"CAD",
  subtotalMinor:10000,taxMinor:1300,creditMinor:0,totalMinor:11300,bookingId:"TEST-appointment",vehicleRef:"TEST-car",handoverRef:"TEST-release",accepted:true,status:"handed_over",startUtc:"2026-12-11T13:00:00.000Z",endUtc:"2026-12-11T20:00:00.000Z",depositMinor:2000,additionalPaidMinor:9300,refundedMinor:0,balanceMinor:0};
const r:SourceRow={workspaceId:"TEST-workspace",tenantId:p.companyId,environment:"nonproduction",
  eventId:"TEST-event",receiptId:"TEST-receipt",observedAt:new Date(now).toISOString(),payload:p};
const change=(patch:object)=>({...r,payload:{...p,...patch}});
assert.equal(run([r],now).sourceReportedComplete,1);
assert.equal(run([r],now).independentlyAccepted,0);
assert.equal(run([r,r],now).duplicates,1);
assert.equal(run([r],now,true).sourceReportedComplete,0);
assert.equal(run([r,{...r,workspaceId:"TEST-other"}],now).rows.length,2);
assert.equal(run([r,{...r,environment:"production"}],now).rows.length,2);
assert.equal(run([{...r,tenantId:"TEST-other"}],now).excluded,1);
assert.equal(run([r],now-1).excluded,1);
assert.equal(run([r],now+31*86400000).excluded,1);
for(const x of [{customerName:"TEST"},{version:0},{currency:["CAD"]},{totalMinor:-1},{taxMinor:1.2}])
  assert.equal(run([change(x)],now).excluded,1);
for(const x of [{totalMinor:1},...[{"accepted":false},{"handoverRef":null},{"balanceMinor":500},{"status":"cancelled"},{"refundedMinor":12000},{"endUtc":"2026-12-10T12:00:00.000Z"}]])
  assert.equal(run([change(x)],now).exceptions,1,JSON.stringify(x));
for(const eventId of ["TEST-event","TEST-other"])
  assert.equal(run([r,{...change({taxMinor:1}),eventId}],now).exceptions,1);
assert.equal(run([{...change({version:2}),eventId:"TEST-new"},r],now).rows[0].summary.version,2);
console.log("Build 518 synthetic TEST reconciliation passed");

const another={...r,eventId:"TEST-other",receiptId:"TEST-other-receipt",payload:{...p,bookingId:"TEST-next"}};
assert.equal(run([r,another],now).sourceReportedComplete,0);
assert.equal(run([another,r],now).exceptions,2);
assert.equal(run([r,{...another,workspaceId:"TEST-elsewhere"}],now).sourceReportedComplete,2);
assert.equal(run([r,{...another,environment:"production"}],now).sourceReportedComplete,2);
assert.equal(run([r,another,{...another,eventId:"TEST-fixed",receiptId:"TEST-fixed-receipt",
 payload:{...another.payload,version:2,handoverRef:"TEST-second-release"}}],now).exceptions,0);
