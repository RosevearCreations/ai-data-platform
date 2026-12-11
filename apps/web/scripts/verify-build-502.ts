import assert from "node:assert/strict";
import {previewWorkflowDraft} from "../lib/build502-workflow-preview";
const rule={workspaceId:"workspace-a",name:"Booking follow-up",sourceApplicationId:"icamp",destinationApplicationId:"rosevear-comms-hub",environment:"nonproduction",tenantId:"tenant-a",eventTypes:["booking.created"],actionKind:"prepare-shared-task",actionConfig:{title:"Contact guest",priority:"normal"}};
const sample={sourceApplicationId:"icamp",environment:"nonproduction",tenantId:"tenant-a",eventType:"booking.created"};
const ok=previewWorkflowDraft(rule,sample);
assert.equal(ok.matches,true);assert.equal(ok.intentCreated,false);assert.equal(ok.destinationExecuted,false);
for(const [field,value,reason] of [["tenantId","tenant-b","TENANT_MISMATCH"],["environment","production","ENVIRONMENT_MISMATCH"],["eventType","booking.updated","EVENT_TYPE_MISMATCH"],["sourceApplicationId","rosiedazzlers","SOURCE_MISMATCH"],["sourceApplicationId","rosevear-comms-hub","SELF_ACTION_DENIED"]]){
 const r=previewWorkflowDraft(rule,{...sample,[field!]:value});assert.equal(r.matches,false);assert.ok(r.reasons.includes(reason!));assert.equal(r.actionConfig,null);
}
assert.throws(()=>previewWorkflowDraft({...rule,eventTypes:["*"]},sample));
assert.throws(()=>previewWorkflowDraft(rule,{...sample,eventType:"*"}));
console.log("Build 502 dry-run exact event matching and no execution: PASS");
