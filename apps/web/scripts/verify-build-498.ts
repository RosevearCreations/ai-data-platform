import assert from "node:assert/strict";
import {planProcurement,catalogueCoverage} from "../lib/build498-procurement";
const input={onHand:20,committed:5,incoming:10,dailyDemand:4,leadDays:5,bufferDays:3,packSize:6,unitCostCents:250};
const m=planProcurement(input);assert.equal(m.available,15);assert.equal(m.target,32);assert.equal(m.order,12);assert.equal(m.estimatedCostCents,3000);assert.equal(m.leadTimeRisk,true);assert.equal(m.automaticPurchase,false);
assert.equal(planProcurement({...input,onHand:100}).order,0);assert.equal(planProcurement({...input,dailyDemand:0}).daysCover,null);assert.throws(()=>planProcurement({...input,packSize:0}));assert.throws(()=>planProcurement({...input,onHand:-1}));
const row={sourceApplicationId:"icamp",workspaceId:"w",canonicalTenantKey:"t",sourceRecordId:"r",itemKind:"product",recordedAt:new Date(0)};
const rows=catalogueCoverage([row,{...row,recordedAt:new Date(1)},{...row,canonicalTenantKey:"other"}]);assert.equal(rows.length,4);assert.equal(rows[3]?.catalogueRecords,2);assert.equal(rows[3]?.stockQuantity,null);assert.equal(rows[3]?.supplierSpend,null);
console.log("Build 498 procurement planning, tenant identity and unknown stock boundaries: PASS");
