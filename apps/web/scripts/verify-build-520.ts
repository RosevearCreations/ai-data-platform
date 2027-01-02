import assert from "node:assert/strict";
import {reconcileBuild520 as run,type SourceRow,type Summary} from "../lib/build520-currency-ledger";
const now=Date.parse("2026-12-12T12:00:00Z");
const p:Summary={purpose:"OPERATIONS_SUMMARY",companyId:"TEST-shop",version:1,currency:"CAD",
  subtotalMinor:10000,taxMinor:1300,creditMinor:0,totalMinor:11300,entryRef:"TEST-receivable",direction:"inflow",status:"settled",settlementRef:"TEST-payment",settledMinor:11300,dueDate:"2026-12-14"};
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
for(const x of [{totalMinor:1},...[{"settledMinor":1},{"status":"void"},{"settlementRef":null},{"status":"open"}]])
  assert.equal(run([change(x)],now).exceptions,1,JSON.stringify(x));
for(const eventId of ["TEST-event","TEST-other"])
  assert.equal(run([r,{...change({taxMinor:1}),eventId}],now).exceptions,1);
assert.equal(run([{...change({version:2}),eventId:"TEST-new"},r],now).rows[0].summary.version,2);
console.log("Build 520 synthetic TEST reconciliation passed");

const second={...r,eventId:"TEST-second",payload:{...p,entryRef:"TEST-2"}};
assert.equal(run([r,second],now).exceptions,2);
assert.equal(run([r,second],now).totals.length,0);
const debit={...second,payload:{...second.payload,direction:"outflow",settlementRef:"TEST-debit"}};
assert.equal(run([r,debit],now).totals[0].netMinor,0);
assert.equal(run([r,{...debit,payload:{...debit.payload,currency:"USD"}}],now).totals.length,2);
assert.equal(run([r,{...r,source:"icamp"}],now).totals.length,2);
assert.equal(run([change({status:"open",settledMinor:1000})],now).totals[0].outstandingMinor,10300);
assert.equal(run([r],now,true).totals.length,0);

const third={...second,eventId:"TEST-third",receiptId:"TEST-receipt3",payload:{...second.payload,entryRef:"TEST-3"}};
const shared=run([r,second,third],now);
assert.equal(shared.exceptions,3);
for(const row of shared.rows) assert.deepEqual(row.issues,["Shared settlement reference"]);
