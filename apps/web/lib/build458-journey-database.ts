import {randomUUID} from "node:crypto";
import {withUserDatabase} from "./database";
import {BUILD458_SCHEMA,validateBuild458,countBuild458,type JourneyInput} from "./build458-journey-policy";
type AttemptRow={record_id:string;source_app:string;journey_key:string;release_sha:string;role_name:string;
 device_class:string;device_mode:string;attempt_key:string;observed_outcome:string;provenance:string;
 evidence_ref:string|null;observed_at:Date;recorded_at:Date;verification_state:string};
async function requireOwner(userId:string,client:Parameters<Parameters<typeof withUserDatabase>[1]>[0]){
 const role=await client.query<{role:string|null}>("select app.current_master_sysop_role() as role");
 if(role.rows[0]?.role!=="owner")throw new Error("build458_owner_required");
}
const fields="record_id,source_app,journey_key,release_sha,role_name,device_class,device_mode,attempt_key,observed_outcome,provenance,evidence_ref,observed_at,recorded_at,verification_state";
export async function recordBuild458OwnerAttempt(userId:string,payload:unknown){
 const input=validateBuild458(payload);
 return withUserDatabase(userId,async client=>{
  await requireOwner(userId,client);
  const id=randomUUID();
  const r=await client.query<{record_id:string}>(`insert into app.master_build458_journey_attempts
   (record_id,source_app,journey_key,release_sha,role_name,device_class,device_mode,attempt_key,
    observed_outcome,provenance,evidence_ref,observed_at)
   values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
   on conflict(source_app,journey_key,release_sha,role_name,device_class,attempt_key) do nothing
   returning record_id`,[id,input.sourceApp,input.journeyKey,input.releaseSha,input.roleName,
    input.deviceClass,input.deviceMode,input.attemptKey,input.observedOutcome,input.provenance,
    input.evidenceRef,input.observedAt]);
  if(r.rows[0])return {schema:BUILD458_SCHEMA,recordId:r.rows[0].record_id,created:true,
   verificationState:"OWNER_REPORTED_NOT_INDEPENDENTLY_VERIFIED"};
  const original=await client.query<AttemptRow>(`select ${fields} from app.master_build458_journey_attempts
   where source_app=$1 and journey_key=$2 and release_sha=$3 and role_name=$4 and device_class=$5
    and attempt_key=$6 limit 1`,[input.sourceApp,input.journeyKey,input.releaseSha,input.roleName,input.deviceClass,input.attemptKey]);
  const x=original.rows[0];
  if(!x||x.device_mode!==input.deviceMode||x.observed_outcome!==input.observedOutcome||
   x.provenance!==input.provenance||x.evidence_ref!==input.evidenceRef||
   x.observed_at.toISOString()!==input.observedAt)throw new Error("attempt_key_conflict");
  return {schema:BUILD458_SCHEMA,recordId:x.record_id,created:false,duplicate:true,
   verificationState:"OWNER_REPORTED_NOT_INDEPENDENTLY_VERIFIED"};
 });
}
export async function readBuild458OwnerRegistry(userId:string){
 return withUserDatabase(userId,async client=>{
  await requireOwner(userId,client);
  const rows=await client.query<AttemptRow>(`select ${fields} from app.master_build458_journey_attempts
   order by recorded_at desc limit 200`);
  const attempts=rows.rows.map(r=>({...r,observed_at:r.observed_at.toISOString(),recorded_at:r.recorded_at.toISOString()}));
  return {schema:BUILD458_SCHEMA,build:458,asOf:new Date().toISOString(),attempts,
   summary:countBuild458(rows.rows),historyIsBounded:true,
   userSubmittedNotIndependentProof:true,noPeerMutations:true};
 });
}
