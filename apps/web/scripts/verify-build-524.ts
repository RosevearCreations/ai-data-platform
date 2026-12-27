import assert from "node:assert/strict";
import {searchDocuments} from "../lib/build524-search";
const row={source:"icamp",workspaceId:"TEST-A",tenantId:"T1",environment:"nonproduction",
  receiptId:"RC-1",eventId:"EV-1",observedAt:"2026-12-22T00:00:00Z",issues:[],summary:{version:2,secret:"hidden"},
  kind:"ledger",ref:"INV-24",state:"Open"};
const data=[row,{...row,source:"yard-workers",tenantId:"T2"},{...row,issues:["Conflict"]}];
const r=searchDocuments(data,"ICAMP inv-24");
assert.equal(r.count,1);
assert.equal(r.hits[0].receipt,"RC-1");
assert.ok(!JSON.stringify(r).includes("hidden"));
for(const q of ["icamp T2","INV","hidden","production"]) assert.equal(searchDocuments(data,q).count,0);
for(const q of ["","*","<script>","x ".repeat(9)]) assert.throws(()=>searchDocuments(data,q));
assert.equal(searchDocuments(Array(30).fill(row),"ledger").hits.length,25);

const longRef="TEST-"+"x".repeat(115);
assert.equal(searchDocuments([{...row,ref:longRef}],"icamp "+longRef).count,1);
assert.throws(()=>searchDocuments(data,longRef+"y"));
assert.equal(searchDocuments(data,Array(8).fill("icamp").join(" ")).count,1);
