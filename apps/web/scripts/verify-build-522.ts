import assert from "node:assert/strict";
import {masterGatewayConfig,requestMasterGateway} from "../lib/build500-master-ai-gateway";
async function verify(){
 const env={AIDP_AI_PROVIDER:"ollama",AIDP_PRIVATE_HOST:"true",AIDP_OLLAMA_MODEL:"test:1",AI_GATEWAY_API_KEY:"TEST-never-forward"};
 for(const patch of [{VERCEL:"1"},{AIDP_PRIVATE_HOST:"false"},{AIDP_OLLAMA_MODEL:"x:cloud"},{AIDP_AI_PROVIDER:"typo"}])
   assert.equal(masterGatewayConfig({...env,...patch}),null);
 const config=masterGatewayConfig(env)!;
 const input={config,purpose:"repairExplain" as const,prompt:"TEST only",schema:{type:"object"}};
 let calls=0;
 const res=await requestMasterGateway(input,async(url,o)=>{
   calls++;
   assert.equal(url,"http://127.0.0.1:11434/api/chat");
   assert.equal(o?.redirect,"error");
   assert.equal(new Headers(o?.headers).has("authorization"),false);
   const body=JSON.parse(String(o?.body));
   assert.equal(body.options.num_predict,1500);
   assert.deepEqual(body.format,input.schema);
   assert.equal(body.stream,false);
   return Response.json({done:true,message:{content:"{}"},eval_count:12});
 });
 assert.equal((await res.json()).usage.completion_tokens,12);
 for(const result of [new Response(null,{status:503}),Response.json({done:false})])
   await assert.rejects(requestMasterGateway(input,async()=>{calls++;return result;}));
 assert.equal(calls,3);
 for(const content of ["{","null","[]","false","42"])
   await assert.rejects(requestMasterGateway(input,async()=>Response.json({done:true,message:{content}})));
 await assert.rejects(requestMasterGateway(input,async()=>Response.json({done:true,done_reason:"length",message:{content:"{}"}})));
 console.log("Build 522 synthetic TEST local routing passed");
}
void verify().catch(e=>{console.error(e);process.exitCode=1;});
