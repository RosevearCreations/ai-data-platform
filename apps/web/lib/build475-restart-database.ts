import {withProtectedDatabase,withUserDatabase} from "./database";
import {BUILD475_HISTORY_LIMIT,evaluateBuild475,type Build475Relay} from "./build475-restart-policy";
import {BUILD_432_ALL_SOURCES} from "./master-build432-seven-source-closure";
import {BUILD472_HISTORY_LIMIT,type Build472Observation} from "./build472-heartbeat-policy";
type RelayRow={relay_receipt_id:string;source_commit:string;received_at:Date;observed_boot_time_ms:string|null;verified:boolean};
type HeartbeatRow={app_id:string;receipt_id:string;source_commit:string;recorded_at:Date;verified:boolean;transport_verified:boolean};
export async function readBuild475Protected(){
 return withProtectedDatabase(async client=>{
  const r=await client.query<RelayRow>(`select r.relay_receipt_id,r.source_commit,r.received_at,r.observed_boot_time_ms,
   coalesce(t.app_id='rosevear-ai-hub' and t.protocol_version='1.2' and r.source_commit=t.source_commit and r.observed_boot_time_ms=t.boot_time_ms and t.source_signature_verified and t.source_commit_verified and t.challenge_verified and t.anti_replay_verified and t.privacy_boundary_verified and t.independent_signer_pin_verified,false) as verified
   from app.master_build432_hub_relay_receipts r left join app.master_build423_sysop_telemetry_receipts t on t.receipt_id=r.telemetry_receipt_id order by r.received_at desc,r.relay_receipt_id limit $1`,[BUILD475_HISTORY_LIMIT]);
  const h=await client.query<HeartbeatRow>(`select q.app_id,q.receipt_id,q.source_commit,q.recorded_at,(q.source_signature_verified and q.source_commit_verified and q.challenge_verified and q.anti_replay_verified and q.privacy_boundary_verified and q.independent_signer_pin_verified) as verified,q.transport_verified
   from unnest($1::text[]) as ids(app_id) cross join lateral(select * from app.master_build423_sysop_telemetry_receipts t where t.app_id=ids.app_id and t.protocol_version='1.2' order by t.recorded_at desc limit $2) q`,[[...BUILD_432_ALL_SOURCES],BUILD472_HISTORY_LIMIT]);
  const relays:Build475Relay[]=r.rows.map(x=>({receiptId:x.relay_receipt_id,sourceCommit:x.source_commit,receivedAt:x.received_at.toISOString(),bootTimeMs:x.observed_boot_time_ms===null?null:Number(x.observed_boot_time_ms),verified:x.verified===true}));
  const heartbeats:Build472Observation[]=h.rows.map(x=>({appId:x.app_id,receiptId:x.receipt_id,sourceCommit:x.source_commit,recordedAt:x.recorded_at.toISOString(),verified:x.verified===true,transportVerified:x.transport_verified===true}));
  return evaluateBuild475(relays,heartbeats);
 });
}
export async function readBuild475Dashboard(userId:string){
 await withUserDatabase(userId,async client=>{
  const role=(await client.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;
  if(role!=="owner"&&role!=="operator")throw new Error("build475_sysop_required");
 });
 return readBuild475Protected();
}
