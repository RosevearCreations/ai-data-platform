import {randomUUID} from "node:crypto";
import {withProtectedDatabase,withUserDatabase} from "./database";
import type {Build478Grant} from "./build478-broker-test";
import {BUILD479_ENROLLMENT_ROUTE,build479Challenge,build479ScopeDigest,verifyBuild479Enrollment,classifyBuild479} from "./build479-enrollment-policy";
import {withBuild481VerifiedCredential} from "./build481-provider-exchange";
import {recordBuild481ExchangeEvidence} from "./build481-provider-exchange-database";
export async function reconcileBuild479Enrollment(g:Build478Grant,identityReceiptId:string,nativeToken:string){
 const source=process.env.VERCEL_GIT_COMMIT_SHA??"",broker=process.env.ROSEVEAR_SYSOP_EXPECTED_COMMIT_COMMS??"";
 if(process.env.VERCEL_ENV!=="production"||process.env.ROSEVEAR_BUILD479_ENROLLMENT_ROUTE!==BUILD479_ENROLLMENT_ROUTE||process.env.ROSEVEAR_BUILD482_PROVIDER_ENROLLMENT_ENABLED!=="true"||!nativeToken||!(/^[a-f0-9]{40}$/).test(source)||!(/^[a-f0-9]{40}$/).test(broker))return null;
 const identity=await withProtectedDatabase(c=>c.query<{token_digest:string}>(`select token_digest from app.master_build477_provider_identity_receipts where receipt_id=$1 and source_commit=$2 and phase='PROTECTED_RUNTIME' and expires_at>clock_timestamp()`,[identityReceiptId,source]));
 if(identity.rows.length!==1)return null;
 const tokenDigest=identity.rows[0].token_digest;
 return withBuild481VerifiedCredential(nativeToken,async(evidence,token)=>{
 if(evidence.nativeDigest!==tokenDigest)return null;
 const exchange=await recordBuild481ExchangeEvidence(evidence,identityReceiptId);
 if(exchange.state!=="BROKER_AUDIENCE_PROVIDER_TOKEN_ISSUED_AND_VERIFIED"||!("receiptId" in exchange)||!exchange.receiptId)return null;
 const challenge=build479Challenge();
 try{
 const url=new URL(BUILD479_ENROLLMENT_ROUTE);url.searchParams.set("grant_id",g.grantId);url.searchParams.set("challenge",challenge);url.searchParams.set("scope_digest",build479ScopeDigest(g));url.searchParams.set("source_revision",source);url.searchParams.set("source_provider_token_digest",tokenDigest);
 const res=await fetch(url,{method:"GET",headers:{authorization:"Bearer "+token,accept:"application/json"},redirect:"error",cache:"no-store",signal:AbortSignal.timeout(6000)});
 if(!res.ok||!res.body){await res.body?.cancel();return null;}
 const reader=res.body.getReader(),chunks:Uint8Array[]=[];let count=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>8192){await reader.cancel();return null;}chunks.push(value);}}finally{reader.releaseLock();}
 const p=verifyBuild479Enrollment(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks))),g,challenge,source,broker,tokenDigest,evidence.exchangeDigest);if(!p||p.expiresAtMs>Date.parse(evidence.expiresAt))return null;
 const id=randomUUID();
 const r=await withProtectedDatabase(c=>c.query(`insert into app.master_build479_enrollment_proofs(receipt_id,grant_id,challenge,scope_digest,source_revision,broker_revision,proof_digest,provider_receipt_digest,enrollment_receipt_digest,proof_payload,proof_signature,expires_at,source_provider_identity_receipt_id,provider_exchange_receipt_id)
 select $1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14 where $12::timestamptz>clock_timestamp() and exists(select 1 from app.master_build477_provider_identity_receipts where receipt_id=$13 and source_commit=$5 and expires_at>clock_timestamp()) and exists(select 1 from app.master_build481_provider_exchange_receipts where receipt_id=$14 and native_identity_receipt_id=$13 and source_revision=$5 and expires_at>clock_timestamp() and exchange_digest=($10::jsonb->>'sourceExchangeTokenDigest')) on conflict do nothing returning receipt_id`,[id,p.grantId,p.challenge,p.scopeDigest,p.sourceRevision,p.brokerRevision,p.proofDigest,p.providerReceiptDigest,p.enrollmentReceiptDigest,JSON.stringify(p.payload),p.signature,new Date(p.expiresAtMs),identityReceiptId,exchange.receiptId]));
 return r.rowCount?{receiptId:id,expiresAtMs:p.expiresAtMs}:null;
 }catch{return null;}
 });
}
export async function readBuild479Dashboard(userId:string){
 return withUserDatabase(userId,async c=>{
 const role=(await c.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;
 if(role!=="owner"&&role!=="operator")throw Error("build479_sysop_required");
 const counts=await c.query<{provider:string;preflights:string;testAcks:string;liveAcks:string}>(`select (select count(*) from app.master_build477_provider_identity_receipts where expires_at>now()) as provider,(select count(*) from app.master_build479_enrollment_proofs where expires_at>now()) as preflights,(select count(*) from app.master_build478_test_acks) as "testAcks",(select count(*) from app.master_build417_delivery_sla_receipts) as "liveAcks"`);
 const r=await c.query<{dispatch_id:string;enrollment_proof_id:string|null;broker_receipt_id:string|null;expires_at:Date}>(`select d.dispatch_id,d.enrollment_proof_id,a.broker_receipt_id,d.expires_at from app.master_build478_test_dispatches d left join app.master_build478_test_acks a on a.dispatch_id=d.dispatch_id order by d.recorded_at desc limit 50`);
 return {counts:counts.rows[0],rows:r.rows.map(x=>({id:x.dispatch_id,state:classifyBuild479({dispatchId:x.dispatch_id,enrollmentId:x.enrollment_proof_id,ackId:x.broker_receipt_id,expiresAtMs:x.expires_at.getTime()}),receiverReceipt:x.broker_receipt_id})),operationalCertification:false};
 });
}
