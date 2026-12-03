import {withProtectedDatabase,withUserDatabase} from "./database";
import {BUILD_405_COMMUNICATION_RELATIONSHIPS} from "./master-assurance-renewal-security-comms-recertification";
import {BUILD474_PER_RELATIONSHIP_LIMIT,evaluateBuild474} from "./build474-operational-ack-policy";
import type {Build417DeliveryReceipt} from "./master-communications-delivery-sla";
import type {PoolClient} from "pg";
async function read(client:PoolClient){
 const left=BUILD_405_COMMUNICATION_RELATIONSHIPS.map(x=>x[0]),right=BUILD_405_COMMUNICATION_RELATIONSHIPS.map(x=>x[1]);
 const r=await client.query(`select q.receipt_id,q.left_app_id,q.right_app_id,q.message_id,q.correlation_id,q.queued_at,q.delivered_at,q.acknowledged_at,q.delivery_state,q.duplicate_count,q.duplicate_suppressed,q.replay_attempt_count,q.replay_outcome,q.dead_letter_id,q.transport_authenticated,q.source_identity_verified,q.target_audience_verified,q.tenant_boundary_verified,q.replay_protection_verified,q.authority_holder,q.authority_preserved,q.direct_peer_database_write,q.evidence_digest,q.observed_at,q.expires_at,q.independently_verified,q.state
 from unnest($1::text[],$2::text[]) as rel(l,r)
 cross join lateral (select * from app.master_build417_delivery_sla_receipts d where (d.left_app_id=rel.l and d.right_app_id=rel.r) or (d.left_app_id=rel.r and d.right_app_id=rel.l) order by d.observed_at desc,d.receipt_id limit $3) q`,[left,right,BUILD474_PER_RELATIONSHIP_LIMIT]);
 const mapped:Build417DeliveryReceipt[]=r.rows.map(x=>({
 receiptId:String(x.receipt_id),leftAppId:x.left_app_id,rightAppId:x.right_app_id,messageId:String(x.message_id),correlationId:String(x.correlation_id),queuedAt:x.queued_at.toISOString(),deliveredAt:x.delivered_at?.toISOString()??null,acknowledgedAt:x.acknowledged_at?.toISOString()??null,deliveryState:x.delivery_state,duplicateCount:x.duplicate_count,duplicateSuppressed:x.duplicate_suppressed===true,replayAttemptCount:x.replay_attempt_count,replayOutcome:x.replay_outcome,deadLetterId:x.dead_letter_id,transportAuthenticated:x.transport_authenticated===true,sourceIdentityVerified:x.source_identity_verified===true,targetAudienceVerified:x.target_audience_verified===true,tenantBoundaryVerified:x.tenant_boundary_verified===true,replayProtectionVerified:x.replay_protection_verified===true,authorityHolder:x.authority_holder,authorityPreserved:x.authority_preserved===true,directPeerDatabaseWrite:x.direct_peer_database_write!==false,evidenceDigest:x.evidence_digest,observedAt:x.observed_at.toISOString(),expiresAt:x.expires_at.toISOString(),independentlyVerified:x.independently_verified===true,state:x.state
 }));
 return evaluateBuild474(mapped,new Date().toISOString());
}
export async function readBuild474Dashboard(userId:string){
 return withUserDatabase(userId,async client=>{
  const role=(await client.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;
  if(role!=="owner"&&role!=="operator")throw new Error("build474_sysop_required");
  return read(client);
 });
}
export async function readBuild474Protected(){return withProtectedDatabase(read);}
