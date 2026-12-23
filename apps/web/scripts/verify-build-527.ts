import assert from "node:assert/strict";
import {reconcileBuild518 as run,type SourceRow,type Summary} from "../lib/build518-rosie-bookings";
import {searchDocuments} from "../lib/build524-search";
const now=Date.parse("2026-12-12T12:00:00Z");
const p:Summary={purpose:"OPERATIONS_SUMMARY",companyId:"TEST-shop",version:1,currency:"CAD",
  subtotalMinor:10000,taxMinor:1300,creditMinor:0,totalMinor:11300,bookingId:"TEST-appointment",vehicleRef:"TEST-car",handoverRef:"TEST-release",accepted:true,status:"handed_over",startUtc:"2026-12-11T13:00:00.000Z",endUtc:"2026-12-11T20:00:00.000Z",depositMinor:2000,additionalPaidMinor:9300,refundedMinor:0,balanceMinor:0};
const r:SourceRow={workspaceId:"52700000-0000-4000-8000-000000000001",tenantId:p.companyId,environment:"nonproduction",
  eventId:"TEST-event",receiptId:"TEST-receipt",observedAt:new Date(now).toISOString(),payload:p};
const booked={...r,eventId:"TEST-reserved",receiptId:"TEST-deposit",
 payload:{...p,status:"booked",accepted:false,handoverRef:null,additionalPaidMinor:0,balanceMinor:9300}};
const released={...r,payload:{...p,version:2}};
const search=(input:SourceRow[])=>{
  const d=run(input,now);
  assert.equal(d.independentlyAccepted,0);
  return searchDocuments(d.rows.map(row=>({...row,kind:"booking",ref:row.summary.bookingId,
    source:"rosiedazzlers"})),"rosiedazzlers TEST-appointment");
};
assert.equal(search([booked]).hits[0].receipt,"TEST-deposit");
assert.equal(search([released,booked,released]).hits[0].receipt,"TEST-receipt");
assert.equal(search([booked,released]).hits[0].version,2);
assert.equal(search([{...released,tenantId:"TEST-other"}]).count,0);
assert.equal(search([booked,released,{...released,payload:{...released.payload,balanceMinor:1}}]).count,0);
