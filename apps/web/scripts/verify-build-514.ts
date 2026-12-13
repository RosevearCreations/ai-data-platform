import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {assertBuild514Tenant,build514DatabaseDenial,isBuild514BusinessSource} from "../lib/build514-business-event";
import {withIntegrationDatabase,closeDatabasePools} from "../lib/database";
async function main(){
 for(const app of ["icamp","yard-workers","devilndove","rosiedazzlers"]){assert.equal(isBuild514BusinessSource(app),true);assert.throws(()=>assertBuild514Tenant(app,"production",null),/tenant/);assert.doesNotThrow(()=>assertBuild514Tenant(app,"production","tenant-a"));assert.doesNotThrow(()=>assertBuild514Tenant(app,"nonproduction",null));}
 assert.doesNotThrow(()=>assertBuild514Tenant("rosevear-comms-hub","production",null));
 assert.equal(build514DatabaseDenial({code:"23505",constraint:"build514_source_event_scope_unique"})?.status,409);
 assert.equal(build514DatabaseDenial({code:"23505",constraint:"some_other_constraint"}),null);
 assert.equal(build514DatabaseDenial({code:"23514",constraint:"build514_endpoint_scope_mismatch"})?.status,403);
 const sql=readFileSync(new URL("../../../db/migrations/0216_build514_business_event_scope.sql",import.meta.url),"utf8");
 assert.match(sql,/primary key\(workspace_id,source_application_id,environment,tenant_scope,event_id\)/);
 assert.match(sql,/deferrable initially deferred/);
 assert.match(sql,/force row level security/);
 assert.match(sql,/e\.tenant_id is not distinct from new\.tenant_id/);
 assert.match(sql,/security invoker/);
 assert.match(sql,/before insert on app\.webhook_receipts/);
 if(process.env.GITHUB_ACTIONS==="true"){
  try{await withIntegrationDatabase(async c=>{
   const q=await c.query<{constraint_ok:boolean;trigger_ok:boolean;rls_ok:boolean;immutable_ok:boolean}>(`select exists(select 1 from pg_constraint where conrelid='app.business_event_scope_reservations'::regclass and conname='build514_source_event_scope_unique' and contype='p') as constraint_ok,
    exists(select 1 from pg_trigger where tgrelid='app.webhook_receipts'::regclass and tgname='build514_reserve_business_event_scope' and tgenabled='O') as trigger_ok,
    exists(select 1 from pg_class where oid='app.business_event_scope_reservations'::regclass and relrowsecurity and relforcerowsecurity) as rls_ok,
    not has_table_privilege(current_user,'app.business_event_scope_reservations','UPDATE') and not has_table_privilege(current_user,'app.business_event_scope_reservations','DELETE') as immutable_ok`);
   assert.deepEqual(q.rows[0],{constraint_ok:true,trigger_ok:true,rls_ok:true,immutable_ok:true});
  });}finally{await closeDatabasePools();}
 }
 console.log("Build 514 source-scoped event reservation, tenant boundaries and replay denial checks: PASS");
}
void main().catch(e=>{console.error(e);process.exitCode=1;});
