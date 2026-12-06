import {randomBytes,randomUUID} from "node:crypto";
import {withProtectedDatabase,withUserDatabase} from "./database";
import {BUILD481_AUDIENCE,withBuild481VerifiedCredential} from "./build481-provider-exchange";
import {recordBuild481ExchangeEvidence} from "./build481-provider-exchange-database";
import {build483ReceiverKey,verifyBuild483TrustReceipt} from "./build483-receiver-policy";
const hold=(state:string)=>({state,grantsCreated:0,operationalAck:false,customerDataIncluded:false});
export async function observeBuild483Trust(native:string|undefined,identityReceiptId:string|undefined){
 const source=process.env.VERCEL_GIT_COMMIT_SHA??"",broker=process.env.ROSEVEAR_SYSOP_EXPECTED_COMMIT_COMMS??"",spki=process.env.ROSEVEAR_BUILD483_RECEIVER_PUBLIC_SPKI;
 if(process.env.VERCEL_ENV!=="production"||process.env.ROSEVEAR_BUILD483_TRUST_PROBE_ENABLED!=="true"||!native||!identityReceiptId||!spki||!build483ReceiverKey(spki)||!(/^[a-f0-9]{40}$/).test(source)||!(/^[a-f0-9]{40}$/).test(broker))return hold("HOLD_OWNER_RECEIVER_TRUST_CONFIGURATION_REQUIRED");
 // Do not send a provider credential to a receiver whose exact release has not passed independent signed source admission.
 const admitted=await withProtectedDatabase(c=>c.query(`select 1 from app.master_build431_source_observations where sweep_id=(select sweep_id from app.master_build431_sweep_runs order by observed_at desc limit 1) and app_id='rosevear-comms-hub' and source_commit=$1 and state='ACTIVE_V12_SIGNED' and observed_at>clock_timestamp()-interval '10 minutes' limit 1`,[broker]));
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
