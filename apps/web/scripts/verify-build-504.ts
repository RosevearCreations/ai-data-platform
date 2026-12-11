import assert from "node:assert/strict";
import {buildUnifiedWorkQueue} from "../lib/build504-unified-work-queue";
const t={taskId:"same",workspaceId:"w",title:"Follow up",priority:"normal",dueAt:new Date("2026-12-10T00:00:00Z"),assigneeHint:null,canonicalTenantKey:"t",sourceApplicationId:"icamp",destinationApplicationId:"rosevear-comms-hub"};
const p={packageId:"p",workspaceId:"w",taskId:"same",title:"Review",priority:"high",reviewDecision:null,createdAt:new Date("2026-12-10"),destinationApplicationId:"rosevear-comms-hub",destinationTenantKey:"t"};
const rows=buildUnifiedWorkQueue([t,{...t,workspaceId:"other",dueAt:null}],[p,{...p,packageId:"approved",reviewDecision:"approve"}],[],new Date("2026-12-11"));
assert.equal(rows.length,3);assert.equal(rows[0]?.state,"HELD · DEADLINE PASSED");assert.equal(rows.filter(r=>r.kind==="approval").length,1);assert.equal(rows.find(r=>r.workspaceId==="other")?.state,"HELD · COMPLETION UNKNOWN");assert.equal(new Set(rows.map(r=>r.id)).size,3);
assert.deepEqual(buildUnifiedWorkQueue([],[],[]),[]);
console.log("Build 504 work queue priorities, review semantics and scoped identities: PASS");
