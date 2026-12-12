import {randomBytes,randomUUID} from "node:crypto";
import {withProtectedDatabase,withUserDatabase} from "./database";
import {BUILD481_AUDIENCE,withBuild481VerifiedCredential} from "./build481-provider-exchange";
import {recordBuild481ExchangeEvidence} from "./build481-provider-exchange-database";
import {build483ReceiverKey,verifyBuild483TrustReceipt} from "./build483-receiver-policy";
const hold=(state:string)=>({state,grantsCreated:0,operationalAck:false,customerDataIncluded:false});
export async function observeBuild483Trust(native:string|undefined,identityReceiptId:string|undefined,sweepId?:string){
 const source=process.env.VERCEL_GIT_COMMIT_SHA??"",broker=process.env.ROSEVEAR_SYSOP_EXPECTED_COMMIT_COMMS??"",spki=process.env.ROSEVEAR_BUILD483_RECEIVER_PUBLIC_SPKI;
 if(process.env.VERCEL_ENV!=="production"||process.env.ROSEVEAR_BUILD483_TRUST_PROBE_ENABLED!=="true"||!native||!identityReceiptId||!spki||!build483ReceiverKey(spki)||!(/^[a-f0-9]{40}$/).test(source)||!(/^[a-f0-9]{40}$/).test(broker))return hold("HOLD_OWNER_RECEIVER_TRUST_CONFIGURATION_REQUIRED");
 // Do not send a provider credential to a receiver whose exact release has not passed independent signed source admission.
 const admitted=await withProtectedDatabase(c=>c.query(`select 1 from app.master_build431_source_observations o join app.master_build423_sysop_telemetry_receipts r on r.receipt_id::text=o.source_receipt_id::text
 where o.sweep_id=coalesce($2::uuid,(select sweep_id from app.master_build431_sweep_runs order by observed_at desc limit 1))
 and o.app_id='rosevear-comms-hub' and o.source_commit=$1 and o.origin=$3 and o.state='ACTIVE_V12_SIGNED' and o.challenge_verified=true and o.protocol_version='1.2'
 and r.app_id=o.app_id and r.source_commit=o.source_commit and r.protocol_version='1.2' and r.challenge_sha256=o.challenge_sha256 and r.challenge_verified=true and r.source_signature_verified=true and r.source_commit_verified=true and r.independent_signer_pin_verified=true and r.privacy_boundary_verified=true and r.anti_replay_verified=true and r.expires_at>clock_timestamp()
 and exists(select 1 from app.master_build477_provider_identity_receipts i where i.receipt_id=$4 and i.source_commit=$5 and i.phase='PROTECTED_RUNTIME' and i.expires_at>clock_timestamp()) limit 1`,[broker,sweepId??null,new URL(BUILD481_AUDIENCE).origin,identityReceiptId,source]));
 if(admitted.rows.length!==1)return hold("HOLD_RECEIVER_REVISION_NOT_SIGNED_ADMITTED");
 const result=await withBuild481VerifiedCredential(native,async(p,credential)=>{
 const ex=await recordBuild481ExchangeEvidence(p,identityReceiptId);
 if(ex.state!=="BROKER_AUDIENCE_PROVIDER_TOKEN_ISSUED_AND_VERIFIED"||!("receiptId" in ex)||!ex.receiptId)return hold("HOLD_EXCHANGE_CUSTODY");
 const challenge=randomBytes(32).toString("hex"),url=new URL(BUILD481_AUDIENCE);
 url.searchParams.set("mode","trust-probe");url.searchParams.set("challenge",challenge);url.searchParams.set("source_revision",source);
 const r=await fetch(url,{method:"GET",headers:{authorization:"Bearer "+credential,accept:"application/json"},redirect:"error",cache:"no-store",signal:AbortSignal.timeout(9000)});
 if(!r.ok||!r.body){await r.body?.cancel();return hold("HOLD_RECEIVER_HTTP_"+r.status);}
 const reader=r.body.getReader(),chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return hold("HOLD_RECEIVER_RESPONSE_TOO_LARGE");}chunks.push(value);}}finally{reader.releaseLock();}
 const proof=verifyBuild483TrustReceipt(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks))),p,challenge,source,broker,spki);
 if(!proof)return hold("HOLD_RECEIVER_SIGNATURE_OR_SCOPE");
 const id=randomUUID(),saved=await withProtectedDatabase(c=>c.query(`insert into app.master_build483_receiver_trust_receipts(receipt_id,exchange_receipt_id,receiver_receipt_id,challenge,proof_digest,proof_payload,proof_signature,expires_at)
 select $1,$2,$3,$4,$5,$6::jsonb,$7,$8 where $8::timestamptz>clock_timestamp() and exists(select 1 from app.master_build481_provider_exchange_receipts where receipt_id=$2 and exchange_digest=($6::jsonb->>'exchangeDigest') and source_revision=($6::jsonb->>'sourceRevisionContext') and expires_at>clock_timestamp()) on conflict do nothing returning receipt_id`,[id,ex.receiptId,proof.receiverReceiptId,challenge,proof.proofDigest,JSON.stringify(proof.payload),proof.signature,new Date(proof.expiresAtMs)]));
 if(!saved.rowCount)return hold("HOLD_TRUST_CUSTODY_CONFLICT_OR_EXPIRED");
 const read=await withProtectedDatabase(c=>c.query<{proof_digest:string}>("select proof_digest from app.master_build483_receiver_trust_receipts where receipt_id=$1",[id]));
 if(read.rows.length!==1||read.rows[0].proof_digest!==proof.proofDigest)return hold("HOLD_TRUST_RECEIPT_READBACK_MISMATCH");
 return {...hold("SIGNED_PROVIDER_TRUST_PROBE_COMMITTED"),receiptId:id};
 });
 return result??hold("HOLD_PROVIDER_OR_RECEIVER_UNAVAILABLE");
}
export async function readBuild483Dashboard(userId:string){
 return withUserDatabase(userId,async c=>{
 const role=(await c.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;
 if(role!=="owner"&&role!=="operator")throw Error("build483_sysop_required");
 const r=await c.query<{receipt_id:string;receiver_receipt_id:string;recorded_at:Date}>(`select receipt_id,receiver_receipt_id,recorded_at from app.master_build483_receiver_trust_receipts order by recorded_at desc limit 20`);
 return {rows:r.rows.map(x=>({...x,recorded_at:x.recorded_at.toISOString()})),enabled:process.env.ROSEVEAR_BUILD483_TRUST_PROBE_ENABLED==="true"&&!!build483ReceiverKey(process.env.ROSEVEAR_BUILD483_RECEIVER_PUBLIC_SPKI),operationalCertification:false};
 });
}
