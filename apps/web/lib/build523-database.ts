import {randomUUID} from "node:crypto";
import {withUserDatabase} from "./database";
import {requestMasterGateway} from "./build500-master-ai-gateway";
import {budgetedRequest,dailyLimit} from "./build523-budget";

export function governedRequest(userId:string,input:Parameters<typeof requestMasterGateway>[0]){
  return budgetedRequest(()=>withUserDatabase(userId,async c=>{
    await c.query("select pg_advisory_xact_lock(hashtextextended($1,523))",[userId]);
    const {rows}=await c.query<{used:number}>(`select count(*)::int as used from app.inference_attempts
      where actor=$1 and requested_at>=date_trunc('day',clock_timestamp(),'UTC')`,[userId]);
    if(rows[0].used>=dailyLimit(process.env.AIDP_AI_DAILY_REQUESTS)) return null;
    const id=randomUUID();
    await c.query("insert into app.inference_attempts(attempt_id, purpose, provider) values($1,$2,$3)",[id,input.purpose,input.config.provider]);
    return id;
  }),()=>requestMasterGateway(input),(id,state)=>withUserDatabase(userId,async c=>{
    const r=await c.query("update app.inference_attempts set outcome=$1 where attempt_id=$2 and actor=$3 and outcome='reserved'",[state,id,userId]);
    if(r.rowCount!==1) throw Error("Missing reservation");
  }));
}

export function readAttempts(userId:string){
  return withUserDatabase(userId,async c=>(await c.query<{requested_at:Date;purpose:string;provider:string;outcome:string}>(`
    select requested_at,purpose,provider,outcome from app.inference_attempts
    where actor=$1 order by requested_at desc limit 100`,[userId])).rows);
}
