import {normalizeWorkflowAutomationRuleInput,normalizeWorkflowAutomationApplication,normalizeWorkflowAutomationTenant,workflowAutomationRuleMatches,workflowAutomationActionHref,type WorkflowAutomationRuleInput} from "./workflow-automation-core";
import {safeWebhookEventType} from "./webhook-gateway-core";
export function previewWorkflowDraft(ruleInput:Parameters<typeof normalizeWorkflowAutomationRuleInput>[0],sample:unknown){
 const rule=normalizeWorkflowAutomationRuleInput(ruleInput);
 if(!sample||typeof sample!=="object"||Array.isArray(sample))throw Error("workflow_preview_sample_invalid");
 const s=sample as Record<string,unknown>;
 const source=normalizeWorkflowAutomationApplication(s.sourceApplicationId,"workflow_preview_source_invalid");
 if(!source||typeof s.eventType!=="string"||!safeWebhookEventType(s.eventType)||(s.environment!=="production"&&s.environment!=="nonproduction"))throw Error("workflow_preview_sample_invalid");
 const tenant=normalizeWorkflowAutomationTenant(s.tenantId);
 const reasons:string[]=[];
 if(rule.environment!==s.environment)reasons.push("ENVIRONMENT_MISMATCH");
 if(rule.sourceApplicationId&&rule.sourceApplicationId!==source)reasons.push("SOURCE_MISMATCH");
 if(rule.destinationApplicationId===source)reasons.push("SELF_ACTION_DENIED");
 if(rule.tenantId!==null&&rule.tenantId!==tenant)reasons.push("TENANT_MISMATCH");
 if(!rule.eventTypes.includes(s.eventType))reasons.push("EVENT_TYPE_MISMATCH");
 const hypotheticalTime=new Date(0);
 const matches=workflowAutomationRuleMatches({...rule,approvedAt:hypotheticalTime},{workspaceId:rule.workspaceId,sourceApplicationId:source,environment:s.environment,tenantId:tenant,eventType:s.eventType,publishedAt:hypotheticalTime});
 return {matches,reasons,actionKind:rule.actionKind,actionConfig:matches?rule.actionConfig:null,targetHref:matches?workflowAutomationActionHref(rule.actionKind):null,simulated:true,approvalAssumedForPreviewOnly:true,publicationCreated:false,intentCreated:false,destinationExecuted:false};
}
