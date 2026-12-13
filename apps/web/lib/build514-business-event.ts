import {WebhookGatewayError} from "./webhook-gateway-core";
const businessSources=new Set(["icamp","yard-workers","devilndove","rosiedazzlers"]);
export function isBuild514BusinessSource(source:string){return businessSources.has(source);}
export function assertBuild514Tenant(source:string,environment:string,tenantId:string|null){
 if(isBuild514BusinessSource(source)&&environment==="production"&&!tenantId)throw new WebhookGatewayError("webhook_business_tenant_required",403,"Production business events require an explicitly enrolled tenant.",true);
}
export function build514DatabaseDenial(error:unknown){
 if(!error||typeof error!=="object")return null;
 const e=error as {code?:string;constraint?:string};
 if(e.code==="23505"&&e.constraint==="build514_source_event_scope_unique")return new WebhookGatewayError("webhook_source_event_replay_denied",409,"Business event already reserved in this source scope.",true);
 if(e.code==="23514"&&e.constraint==="build514_business_tenant_required")return new WebhookGatewayError("webhook_business_tenant_required",403,"Production business events require an explicitly enrolled tenant.",true);
 if(e.code==="23514"&&e.constraint==="build514_endpoint_scope_mismatch")return new WebhookGatewayError("webhook_business_scope_mismatch",403,"Business endpoint scope mismatch.",true);
 return null;
}
