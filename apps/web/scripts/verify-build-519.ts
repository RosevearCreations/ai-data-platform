import assert from "node:assert/strict";
import {reconcileBuild519 as run,type SourceRow,type Summary} from "../lib/build519-stock-reconciliation";
const now=Date.parse("2026-12-12T12:00:00Z");
const p:Summary={purpose:"OPERATIONS_SUMMARY",companyId:"TEST-shop",version:1,currency:"CAD",
  subtotalMinor:10000,taxMinor:1300,creditMinor:0,totalMinor:11300,stockRef:"TEST-line",sku:"TEST-clay",locationRef:"TEST-shop",opening:15,received:20,issued:7,closing:28,reserved:2,reorderPoint:8,ordered:20,purchaseRef:"TEST-PO",supplierRef:"TEST-vendor",unitMinor:500};
const r:SourceRow={source:"devilndove",workspaceId:"TEST-workspace",tenantId:p.companyId,environment:"nonproduction",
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
for(const x of [{totalMinor:1},...[{"closing":29},{"reserved":29},{"ordered":19},{"purchaseRef":null},{"supplierRef":null},{"unitMinor":600}]])
  assert.equal(run([change(x)],now).exceptions,1,JSON.stringify(x));
for(const eventId of ["TEST-event","TEST-other"])
  assert.equal(run([r,{...change({taxMinor:1}),eventId}],now).exceptions,1);
assert.equal(run([{...change({version:2}),eventId:"TEST-new"},r],now).rows[0].summary.version,2);
console.log("Build 519 synthetic TEST reconciliation passed");
assert.equal(run([r,{...r,source:"icamp"}],now).rows.length,2);
assert.equal(run([{...r,source:"unknown"}],now).excluded,1);
assert.equal(run([change({received:15,closing:23})],now).rows[0].state,"Awaiting delivery");

const snapshot=change({ordered:0,received:0,closing:8,purchaseRef:null,supplierRef:null,
 unitMinor:0,subtotalMinor:0,taxMinor:0,totalMinor:0});
assert.equal(run([snapshot],now).rows[0].state,"No purchase order");
assert.equal(run([snapshot],now).sourceReportedComplete,0);
