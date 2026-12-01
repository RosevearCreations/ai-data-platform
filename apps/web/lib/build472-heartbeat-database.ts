import {withProtectedDatabase,withUserDatabase} from "./database";
import {BUILD_432_ALL_SOURCES} from "./master-build432-seven-source-closure";
import {BUILD472_HISTORY_LIMIT,evaluateBuild472} from "./build472-heartbeat-policy";
type Row={app_id:string;receipt_id:string;source_commit:string;recorded_at:Date;verified:boolean;transport_verified:boolean};
export async function readBuild472Protected(){
 return withProtectedDatabase(async client=>{
  const r=await client.query<Row>(`select q.app_id,q.receipt_id,q.source_commit,q.recorded_at,
  (q.source_signature_verified and q.source_commit_verified and q.challenge_verified and q.anti_replay_verified and q.privacy_boundary_verified and q.independent_signer_pin_verified) as verified,
  q.transport_verified
  from unnest($1::text[]) as ids(app_id)
  cross join lateral (select * from app.master_build423_sysop_telemetry_receipts r where r.app_id=ids.app_id and r.protocol_version='1.2' order by r.recorded_at desc limit $2) q`,[[...BUILD_432_ALL_SOURCES],BUILD472_HISTORY_LIMIT]);
  return evaluateBuild472(r.rows.map(x=>({appId:x.app_id,receiptId:x.receipt_id,sourceCommit:x.source_commit,recordedAt:x.recorded_at.toISOString(),verified:x.verified===true,transportVerified:x.transport_verified===true})));
 });
}
export async function readBuild472Dashboard(userId:string){
 await withUserDatabase(userId,async client=>{
  const role=(await client.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role??null;
  if(!["owner","operator"].includes(role??""))throw new Error("build472_operator_required");
 });
 return readBuild472Protected();
}
