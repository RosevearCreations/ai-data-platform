import {DEFAULT_AI_SUGGESTION_MODEL} from "./ai-suggestions";
export const GATEWAY_ENDPOINT="https://ai-gateway.vercel.sh/v1/chat/completions";
const purposes={suggestFields:{maxTokens:2400,timeoutMs:25000,schemaName:"ai_data_field_suggestions"},repairExplain:{maxTokens:1500,timeoutMs:20000,schemaName:"recipe_repair_candidate_ranking"}} as const;
export type GatewayPurpose=keyof typeof purposes;
export function masterGatewayConfig(env:Record<string,string|undefined>=process.env){
 const key=env.AI_GATEWAY_API_KEY?.trim();
 const model=env.AI_SUGGESTION_MODEL?.trim()||DEFAULT_AI_SUGGESTION_MODEL;
 return key?{key,model}:null;
}
export async function requestMasterGateway(input:{purpose:GatewayPurpose;prompt:string;schema:object;config:{key:string;model:string}},send:typeof fetch=fetch){
 const policy=purposes[input.purpose];
 if(!policy||!input.config.key||!input.config.model||!input.prompt||input.prompt.length>64000)throw Error("gateway_request_invalid");
 return send(GATEWAY_ENDPOINT,{method:"POST",headers:{Authorization:"Bearer "+input.config.key,"Content-Type":"application/json"},body:JSON.stringify({model:input.config.model,messages:[{role:"user",content:input.prompt}],max_tokens:policy.maxTokens,response_format:{type:"json_schema",json_schema:{name:policy.schemaName,strict:true,schema:input.schema}}}),signal:AbortSignal.timeout(policy.timeoutMs),redirect:"error",cache:"no-store"});
}
