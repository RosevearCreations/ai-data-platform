import {withUserDatabase} from "./database";
import {reconcileBuild462,type ClosureSnapshot} from "./build462-source-freshness-policy";
export async function readBuild462OwnerFreshness(userId:string){
 return withUserDatabase(userId,async client=>{
  const role=await client.query<{role:string|null}>("select app.current_master_sysop_role() as role");
  if(role.rows[0]?.role!=="owner")throw new Error("build462_owner_required");
  const result=await client.query<ClosureSnapshot>(`select closure_id,mode,verified_sources,state,source_receipt_ids,observed_at
   from app.master_build432_closure_runs order by observed_at desc limit 48`);
  return {...reconcileBuild462(result.rows),ownerOnly:true,readOnly:true,
   sourceSystem:"APP_MASTER_BUILD432_CLOSURE_RUNS",sourceRowLimit:48};
 });
}
