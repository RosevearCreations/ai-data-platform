import {withUserDatabase} from "./database";
import {BUILD461_SCHEMA,assessBuild461,type EvidenceCheck} from "./build461-evidence-scoring-policy";
export async function readBuild461OwnerEvidenceQuality(userId:string){
 return withUserDatabase(userId,async client=>{
  const role=await client.query<{role:string|null}>("select app.current_master_sysop_role() as role");
  if(role.rows[0]?.role!=="owner")throw new Error("build461_owner_required");
  // Preserve bounded source access; no insert, updates, or peer business calls.
  const result=await client.query<EvidenceCheck>(`
   select a.source_app,a.journey_key,c.actor_role,c.target_role,c.action_key,c.expected_access,
    c.observed_access,c.session_evidence,c.evidence_ref,c.captured_at,c.certification
   from app.master_build459_role_journey_checks c
   inner join app.master_build458_journey_attempts a on a.record_id=c.attempt_id
   order by c.captured_at desc,c.check_id desc limit 1000`);
  const report=assessBuild461(result.rows);
  return {schema:BUILD461_SCHEMA,build:461,asOf:new Date().toISOString(),
   ...report,observationsExamined:result.rows.length,sourceLimit:1000,
   truncatedAtLimit:result.rows.length===1000,
   evidenceClass:"OWNER_REPORT_OR_SIMULATION_ONLY",
   note:"Completion uses the nine explicitly named, stable role scenarios. Scores describe recorded evidence quality; no original peer session is independently certified."};
 });
}
