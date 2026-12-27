import assert from "node:assert/strict";
import {dailyLimit,budgetedRequest} from "../lib/build523-budget";
async function test(){
 assert.equal(dailyLimit(undefined),100);
 assert.equal(dailyLimit("50"),50);
 for(const v of ["-1","0","100000","1.5",""]) assert.equal(dailyLimit(v),0);
 const states:string[]=[];
 const finish=async(id:string,state:string)=>{assert.equal(id,"TEST");states.push(state);};
 let cancelled=0;
 const stream=(status:number)=>new Response(new ReadableStream({cancel(){cancelled++;}}),{status});
 await assert.rejects(budgetedRequest(async()=>"TEST",async()=>stream(503),async()=>{}));
 await assert.rejects(budgetedRequest(async()=>"TEST",async()=>stream(200),async()=>{throw Error();}));
 assert.equal(cancelled,2);
 let sent=0;
 const send=async()=>{sent++;return Response.json({});};
 await assert.rejects(budgetedRequest(async()=>null,send,finish));
 await assert.rejects(budgetedRequest(async()=>{throw Error();},send,finish));
 assert.equal(sent,0);
 const reserve=async()=>"TEST";
 await budgetedRequest(reserve,send,finish);
 await assert.rejects(budgetedRequest(reserve,async()=>new Response(null,{status:503}),finish));
 await assert.rejects(budgetedRequest(reserve,async()=>{throw Error();},finish));
 await assert.rejects(budgetedRequest(reserve,send,async()=>{throw Error();}));
 assert.deepEqual(states,["transport_ok","fallback","fallback"]);
 if(process.env.GITHUB_ACTIONS==="true"){
   const {authPool,closeDatabasePools}=await import("../lib/database");
   const c=await authPool.connect();
   try{
     await c.query("begin");
     assert.equal((await c.query("select current_database() as db")).rows[0].db,"ai_data_platform_test");
     await c.query("set local role ai_data_runtime");
     await c.query("select set_config('app.user_id','TEST-523-A',true)");
     const id=(await c.query("insert into app.inference_attempts(attempt_id,purpose,provider) values(gen_random_uuid(),'suggestFields','ollama') returning attempt_id")).rows[0].attempt_id;
     await c.query("select set_config('app.user_id','TEST-523-B',true)");
     assert.equal((await c.query("select * from app.inference_attempts where attempt_id=$1",[id])).rowCount,0);
     assert.equal((await c.query("update app.inference_attempts set outcome='fallback' where attempt_id=$1",[id])).rowCount,0);
     await c.query("select set_config('app.user_id','TEST-523-A',true)");
     assert.equal((await c.query("update app.inference_attempts set outcome='transport_ok' where attempt_id=$1",[id])).rowCount,1);
     assert.equal((await c.query("update app.inference_attempts set outcome='fallback' where attempt_id=$1",[id])).rowCount,0);
   }finally{
     await c.query("rollback");
     c.release();
     await closeDatabasePools();
   }
 }
 console.log("Build 523 synthetic TEST budget passed");
}
void test().catch(e=>{console.error(e);process.exitCode=1;});
