import {withUserDatabase} from "./database";
import {BUILD460_SCHEMA,assessBuild460,type RegressionInput} from "./build460-release-regression-policy";
export async function readBuild460OwnerRegressions(userId:string){
 return withUserDatabase(userId,async client=>{
  const owner=await client.query<{role:string|null}>("select app.current_master_sysop_role() as role");
  if(owner.rows[0]?.role!=="owner")throw new Error("build460_owner_required");
  // Latest 1000 durable owner-reported observations; never infer success from deployment READY.
  const result=await client.query<RegressionInput>(`select source_app,journey_key,role_name,
   device_class,device_mode,release_sha,observed_outcome,observed_at,verification_state
   from app.master_build458_journey_attempts
   order by recorded_at desc, record_id desc limit 1000`);
  const report=assessBuild460(result.rows);
  return {schema:BUILD460_SCHEMA,build:460,asOf:new Date().toISOString(),...report,
   observedRows:result.rows.length,boundedHistory:true,
   provenance:"OWNER_SUBMITTED_UNVERIFIED",independentCustomerJourneyVerification:false,
   warning:"Comparisons are owner-reported signals only. No peer application was independently exercised or certified."};
 });
}
