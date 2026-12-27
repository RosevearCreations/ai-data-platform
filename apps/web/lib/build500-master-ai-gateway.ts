import {DEFAULT_AI_SUGGESTION_MODEL} from "./ai-suggestions";
export const GATEWAY_ENDPOINT="https://ai-gateway.vercel.sh/v1/chat/completions";
const purposes={suggestFields:{maxTokens:2400,timeoutMs:25000,schemaName:"ai_data_field_suggestions"},repairExplain:{maxTokens:1500,timeoutMs:20000,schemaName:"recipe_repair_candidate_ranking"}} as const;
export type GatewayPurpose=keyof typeof purposes;
export function masterGatewayConfig(env:Record<string,string|undefined>=process.env){
 const provider=env.AIDP_AI_PROVIDER??"gateway";
 if(provider==="ollama"){
   const model=env.AIDP_OLLAMA_MODEL?.trim();
   if(env.VERCEL || env.AIDP_PRIVATE_HOST!=="true" || !model || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,99}$/.test(model) || /cloud/i.test(model)) return null;
   return {provider:"ollama" as const,model,key:""};
 }
 if(provider!=="gateway") return null;
 const key=env.AI_GATEWAY_API_KEY?.trim();
 const model=env.AI_SUGGESTION_MODEL?.trim()||DEFAULT_AI_SUGGESTION_MODEL;
 return key?{provider:"gateway" as const,key,model}:null;
}
export async function requestMasterGateway(input:{purpose:GatewayPurpose;prompt:string;schema:object;config:NonNullable<ReturnType<typeof masterGatewayConfig>>},send:typeof fetch=fetch){
 const policy=purposes[input.purpose];
 if(!Object.hasOwn(purposes,input.purpose)||!policy||(input.config.provider!=="ollama"&&!input.config.key)||!input.config.model||!input.prompt||input.prompt.length>64000)throw Error("gateway_request_invalid");
 if(input.config.provider==="ollama"){
   const result=await send("http://127.0.0.1:11434/api/chat",{
     method:"POST",headers:{"Content-Type":"application/json"},redirect:"error",cache:"no-store",
     signal:AbortSignal.timeout(policy.timeoutMs),
     body:JSON.stringify({model:input.config.model,stream:false,format:input.schema,
       messages:[{role:"user",content:input.prompt}],options:{num_predict:policy.maxTokens}})
   });
   if(!result.ok) throw Error("Local inference unavailable");
   const value=await result.json() as {done?:boolean;done_reason?:string;message?:{content?:unknown};prompt_eval_count?:unknown;eval_count?:unknown};
   const content=value?.message?.content;
   if(value?.done!==true || value.done_reason==="length" || typeof content!=="string" || !content.trim() || content.length>64000) throw Error("Invalid local inference");
   const parsed:unknown=JSON.parse(content);
   if(!parsed || typeof parsed!=="object" || Array.isArray(parsed)) throw Error("Expected local JSON object");
   const count=(n:unknown)=>typeof n==="number" && Number.isSafeInteger(n) && n>=0?n:0;
   return Response.json({choices:[{message:{content}}],usage:{prompt_tokens:count(value.prompt_eval_count),completion_tokens:count(value.eval_count)}});
 }
 return send(GATEWAY_ENDPOINT,{method:"POST",headers:{Authorization:"Bearer "+input.config.key,"Content-Type":"application/json"},body:JSON.stringify({model:input.config.model,messages:[{role:"user",content:input.prompt}],max_tokens:policy.maxTokens,response_format:{type:"json_schema",json_schema:{name:policy.schemaName,strict:true,schema:input.schema}}}),signal:AbortSignal.timeout(policy.timeoutMs),redirect:"error",cache:"no-store"});
}
