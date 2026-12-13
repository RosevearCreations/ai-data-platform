import {withProtectedDatabase,withUserDatabase} from "./database";
import {discoverBuild513Deployments,evaluateBuild513,type CapabilityObservation} from "./build513-capability-discovery";
type Row={app_id:string;receipt_id:string;source_commit:string;protocol_version:string;recorded_at:Date;expires_at:Date;source_signature_verified:boolean;source_commit_verified:boolean;challenge_verified:boolean;privacy_boundary_verified:boolean;anti_replay_verified:boolean;independent_signer_pin_verified:boolean;closure_matched:boolean;metrics:unknown;source_build_label:string|null};
export async function readBuild513Dashboard(userId:string){
 await withUserDatabase(userId,async c=>{const role=(await c.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;if(role!=="owner"&&role!=="operator")throw Error("build513_operator_required");});
 const [observations,deployments]=await Promise.all([withProtectedDatabase(async c=>{
  const r=await c.query<Row>(`with latest_closure as (select source_receipt_ids from app.master_build432_closure_runs order by observed_at desc limit 1)
 select distinct on(r.app_id) r.app_id,r.receipt_id,r.source_commit,r.protocol_version,r.recorded_at,r.expires_at,r.source_signature_verified,r.source_commit_verified,r.challenge_verified,r.privacy_boundary_verified,r.anti_replay_verified,r.independent_signer_pin_verified,r.metrics,l.source_build_label,
 coalesce((lc.source_receipt_ids->r.app_id->>'verified')='true' and lc.source_receipt_ids->r.app_id->>'receiptId'=r.receipt_id::text and lc.source_receipt_ids->r.app_id->>'sourceCommit'=r.source_commit,false) as closure_matched
 from app.master_build423_sysop_telemetry_receipts r
 left join latest_closure lc on true
 left join app.master_build435_peer_release_ledger l on l.app_id=r.app_id and l.source_commit=r.source_commit
 order by r.app_id,coalesce((lc.source_receipt_ids->r.app_id->>'receiptId')=r.receipt_id::text,false) desc,r.recorded_at desc`);
  return r.rows.map((x):CapabilityObservation=>({appId:x.app_id,commit:x.source_commit,protocol:x.protocol_version,receiptId:x.receipt_id,recordedAtMs:x.recorded_at.getTime(),expiresAtMs:x.expires_at.getTime(),signatureVerified:x.source_signature_verified===true,identityVerified:x.source_commit_verified===true&&x.independent_signer_pin_verified===true,challengeVerified:x.challenge_verified===true,privacyVerified:x.privacy_boundary_verified===true,replayVerified:x.anti_replay_verified===true,closureMatched:x.closure_matched===true,metrics:x.metrics,buildLabel:x.source_build_label}));
 }),discoverBuild513Deployments()]);
 return evaluateBuild513(observations,deployments);
}
