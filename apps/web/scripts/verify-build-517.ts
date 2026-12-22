import assert from "node:assert/strict";
import {reconcileBuild517 as run,type SourceRow,type Summary} from "../lib/build517-dnd-orders";
const now=Date.parse("2026-12-12T12:00:00Z");
const p:Summary={purpose:"OPERATIONS_SUMMARY",companyId:"TEST-shop",version:1,currency:"CAD",
  subtotalMinor:10000,taxMinor:1300,creditMinor:0,totalMinor:11300,orderId:"TEST-order-1",sku:"TEST-DOVLIN",commissionRef:"TEST-custom",approved:true,status:"fulfilled",quantity:2,reserved:0,issued:2,onHand:4,unitMinor:5000};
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
for(const x of [{totalMinor:1},...[{"approved":false},{"reserved":1},{"issued":1},{"status":"cancelled"},{"unitMinor":90},{"status":"in_progress","issued":0}]])
  assert.equal(run([change(x)],now).exceptions,1,JSON.stringify(x));
for(const eventId of ["TEST-event","TEST-other"])
  assert.equal(run([r,{...change({taxMinor:1}),eventId}],now).exceptions,1);
assert.equal(run([{...change({version:2}),eventId:"TEST-new"},r],now).rows[0].summary.version,2);
console.log("Build 517 synthetic TEST reconciliation passed");
