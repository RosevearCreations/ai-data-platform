import {randomUUID} from "node:crypto";
import {withProtectedDatabase,withUserDatabase} from "./database";
import {configuredBuild476Grants,verifyBuild476Proof} from "./build476-operational-proof";
export async function admitBuild476(raw:unknown){
 const grants=configuredBuild476Grants();if(!grants.length)return {status:503,body:{error:"operational_test_grants_unavailable"}};
 const p=verifyBuild476Proof(raw,grants);if(!p)return {status:403,body:{error:"operational_proof_denied"}};
 const id=randomUUID();
 const saved=await withProtectedDatabase(client=>client.query(`insert into app.master_build476_operational_proofs(receipt_id,source_app,destination_app,tenant_digest,message_digest,correlation_digest,provider_receipt_digest,nonce,payload_digest,source_pin,broker_pin,destination_pin,payload,source_signature,broker_signature,destination_signature,issued_at,expires_at,queue_to_delivery_ms,delivery_to_ack_ms)
 select $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16,$17,$18,$19,$20
 where $18::timestamptz>clock_timestamp() on conflict do nothing returning receipt_id`,
 [id,p.sourceApp,p.destinationApp,p.tenantDigest,p.messageDigest,p.correlationDigest,p.providerReceiptDigest,p.nonce,p.payloadDigest,p.sourcePin,p.brokerPin,p.destinationPin,JSON.stringify(p.payload),p.sourceSignature,p.brokerSignature,p.destinationSignature,new Date(p.issuedAtMs),new Date(p.expiresAtMs),p.queueToDeliveryMs,p.deliveryToAckMs]));
 if(!saved.rowCount)return {status:409,body:{error:"operational_proof_duplicate_or_expired"}};
 return {status:201,body:{receiptId:id,state:"SIGNED_SYNTHETIC_TEST_PROOF_STORED",authorizesAction:false,providerIndependentlyVerified:false,operationalDeliveryCertified:false}};
}
export async function readBuild476Dashboard(userId:string){
 return withUserDatabase(userId,async client=>{
 const role=(await client.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;
 if(role!=="owner"&&role!=="operator")throw new Error("build476_sysop_required");
 const q=await client.query<{receipt_id:string;source_app:string;destination_app:string;received_at:Date;expires_at:Date;queue_to_delivery_ms:number;delivery_to_ack_ms:number}>(`select receipt_id,source_app,destination_app,received_at,expires_at,queue_to_delivery_ms,delivery_to_ack_ms from app.master_build476_operational_proofs order by received_at desc limit 100`);
 return {configuredGrants:configuredBuild476Grants().length,rows:q.rows.map(x=>({...x,received_at:x.received_at.toISOString(),expires_at:x.expires_at.toISOString()}))};
 });
}
