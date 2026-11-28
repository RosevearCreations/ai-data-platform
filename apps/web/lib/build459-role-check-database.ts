import {randomUUID} from "node:crypto";
import {withUserDatabase} from "./database";
import {BUILD459_SCHEMA,assessBuild459,parseBuild459} from "./build459-role-check-policy";
type CheckRow={check_id:string;attempt_id:string;actor_role:string;target_role:string;action_key:string;
 expected_access:string;observed_access:string;session_evidence:string;evidence_ref:string|null;
 observation_key:string;captured_at:Date;certification:string};
async function ownerOnly(client:import("pg").PoolClient){
 const role=await client.query<{role:string|null}>("select app.current_master_sysop_role() as role");
 if(role.rows[0]?.role!=="owner")throw new Error("build459_owner_required");
}
export async function recordBuild459RoleCheck(userId:string,payload:unknown){
 const v=parseBuild459(payload);
 return withUserDatabase(userId,async client=>{
  await ownerOnly(client);
  const attempt=await client.query<{record_id:string;role_name:string}>(
   "select record_id,role_name from app.master_build458_journey_attempts where record_id=$1 limit 1",[v.attemptId]);
  if(!attempt.rows[0])throw new Error("attempt_not_found");
  // Actor is the test session's declared role, bound immutably to the parent attempt.
  if(attempt.rows[0].role_name!==v.actorRole)throw new Error("attempt_actor_role_mismatch");
  const r=await client.query<{check_id:string}>(`insert into app.master_build459_role_journey_checks(
   check_id,attempt_id,actor_role,target_role,action_key,expected_access,observed_access,
   session_evidence,evidence_ref,observation_key)
   values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
   on conflict(attempt_id,action_key,actor_role,target_role,observation_key) do nothing returning check_id`,
   [randomUUID(),v.attemptId,v.actorRole,v.targetRole,v.actionKey,v.expectedAccess,v.observedAccess,
    v.sessionEvidence,v.evidenceRef,v.observationKey]);
  if(r.rows[0])return {schema:BUILD459_SCHEMA,id:r.rows[0].check_id,created:true,certification:"UNVERIFIED"};
  const original=await client.query<CheckRow>(`select * from app.master_build459_role_journey_checks
   where attempt_id=$1 and action_key=$2 and actor_role=$3 and target_role=$4 and observation_key=$5 limit 1`,
   [v.attemptId,v.actionKey,v.actorRole,v.targetRole,v.observationKey]);
  const x=original.rows[0];
  if(!x||x.expected_access!==v.expectedAccess||x.observed_access!==v.observedAccess||
   x.session_evidence!==v.sessionEvidence||x.evidence_ref!==v.evidenceRef)throw new Error("role_check_idempotency_conflict");
  return {schema:BUILD459_SCHEMA,id:x.check_id,created:false,duplicate:true,certification:"UNVERIFIED"};
 });
}
export async function readBuild459RoleChecks(userId:string){
 return withUserDatabase(userId,async client=>{
  await ownerOnly(client);
  const rows=await client.query<CheckRow &{source_app:string;journey_key:string;release_sha:string;device_class:string}>(`
   select c.*,a.source_app,a.journey_key,a.release_sha,a.device_class
   from app.master_build459_role_journey_checks c
   join app.master_build458_journey_attempts a on a.record_id=c.attempt_id
   order by c.captured_at desc limit 200`);
  return {schema:BUILD459_SCHEMA,build:459,checks:rows.rows.map(r=>({...r,captured_at:r.captured_at.toISOString()})),
   summary:assessBuild459(rows.rows),boundedHistory:true,peerBusinessRulesRemainPeerOwned:true};
 });
}
