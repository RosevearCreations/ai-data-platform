import assert from "node:assert/strict";
import {masterGatewayConfig,requestMasterGateway,GATEWAY_ENDPOINT} from "../lib/build500-master-ai-gateway";
async function main(){
 assert.equal(masterGatewayConfig({}),null);
 const cfg=masterGatewayConfig({AI_GATEWAY_API_KEY:"test-only",AI_SUGGESTION_MODEL:"test/model"})!;
 let calls=0;
 const mock:typeof fetch=async(url,init)=>{calls++;assert.equal(url,GATEWAY_ENDPOINT);assert.equal(init?.redirect,"error");assert.equal(init?.cache,"no-store");const body=JSON.parse(String(init?.body));assert.equal(body.model,"test/model");assert.equal(body.max_tokens,calls===1?2400:1500);assert.equal(body.response_format.json_schema.name,calls===1?"ai_data_field_suggestions":"recipe_repair_candidate_ranking");return new Response("{}",{status:200});};
 await requestMasterGateway({purpose:"suggestFields",prompt:"test",schema:{},config:cfg},mock);
 await requestMasterGateway({purpose:"repairExplain",prompt:"test",schema:{},config:cfg},mock);
 await assert.rejects(requestMasterGateway({purpose:"repairExplain",prompt:"a".repeat(64001),schema:{},config:cfg},mock));
 assert.equal(calls,2);
 console.log("Build 500 shared gateway transport, purpose limits and fixed endpoint: PASS");
}
void main().catch(e=>{console.error(e);process.exitCode=1;});
