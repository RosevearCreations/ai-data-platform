import assert from "node:assert/strict";
import {reconcileBuild520,type SourceRow} from "../lib/build520-currency-ledger";
import {outlook} from "../lib/build521-cash-outlook";
const now=Date.parse("2026-12-01T14:00:00Z");
function fixture(entryRef:string,direction:string,dueDate:string,totalMinor:number):SourceRow{
  return {source:"icamp",workspaceId:"TEST-workspace",tenantId:"TEST-tenant",environment:"nonproduction",
    eventId:entryRef,receiptId:entryRef,observedAt:new Date(now).toISOString(),
    payload:{purpose:"OPERATIONS_SUMMARY",companyId:"TEST-tenant",version:1,currency:"CAD",subtotalMinor:totalMinor,
    taxMinor:0,creditMinor:0,totalMinor,entryRef,direction,status:"open",settlementRef:null,settledMinor:0,dueDate}};
}
const rows=[fixture("TEST-1","inflow","2026-11-30",300),fixture("TEST-2","outflow","2026-11-30",500),
  fixture("TEST-3","inflow","2026-12-01",1000),fixture("TEST-4","outflow","2026-12-01",700),
  fixture("TEST-5","inflow","2026-12-30",400),fixture("TEST-6","outflow","2026-12-31",100)];
const [g]=outlook(reconcileBuild520(rows,now),now);
assert.equal(g.reserve,1200);
assert.equal(g.overdueIn,300);
assert.equal(g.later,1);
assert.equal(g.projectedChange,200);
assert.equal(g.timeline.length,2);
assert.equal(outlook(reconcileBuild520(rows,now,true),now).length,0);
assert.equal(outlook(reconcileBuild520([...rows,{...rows[0],payload:null}],now),now).length,0);
assert.equal(outlook(reconcileBuild520([...rows,{...rows[0],source:"yard-workers"}],now),now).length,2);
console.log("Build 521 synthetic TEST forecast passed");

const isolated=Array.from({length:500},(_,i)=>({...fixture("TEST-identical","outflow","2026-12-03",i+1),
 workspaceId:"TEST-"+i}));
const groups=outlook(reconcileBuild520(isolated,now),now);
assert.equal(groups.length,500);
for(const group of groups)assert.equal(group.reserve,Number(group.workspace.slice(5))+1);
