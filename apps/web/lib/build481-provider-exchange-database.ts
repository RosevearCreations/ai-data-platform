import {randomUUID} from "node:crypto";
import {withProtectedDatabase,withUserDatabase} from "./database";
import {requestBuild481CredentialEvidence,type Build481CredentialEvidence} from "./build481-provider-exchange";
const hold=(state:string)=>({state,brokerEnrolled:false,receiverCertified:false,operationalAck:false});
export async function observeBuild481Exchange(native:string|undefined,identityReceiptId:string|undefined){
 const revision=process.env.VERCEL_GIT_COMMIT_SHA??"";
 if(process.env.VERCEL_ENV!=="production"||!native||!identityReceiptId||!/^[a-f0-9]{40}$/.test(revision))return hold("HOLD_SOURCE_PROVIDER_IDENTITY_UNAVAILABLE");
 const p=await requestBuild481CredentialEvidence(native);
 if(!p)return hold("HOLD_PROVIDER_EXCHANGE_OR_SIGNATURE_UNAVAILABLE");
 return recordBuild481ExchangeEvidence(p,identityReceiptId);
}
export async function recordBuild481ExchangeEvidence(p:Build481CredentialEvidence,identityReceiptId:string){
 const revision=process.env.VERCEL_GIT_COMMIT_SHA??"";
 if(process.env.VERCEL_ENV!=="production"||!/^[a-f0-9]{40}$/.test(revision))return hold("HOLD_SOURCE_PROVIDER_IDENTITY_UNAVAILABLE");
 const id=randomUUID();
 const r=await withProtectedDatabase(c=>c.query(`insert into app.master_build481_provider_exchange_receipts(receipt_id,native_identity_receipt_id,native_digest,exchange_digest,key_digest,jti_digest,source_revision,issuer,audience,issued_at,expires_at)
 select $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11 where $11::timestamptz>clock_timestamp() and exists(select 1 from app.master_build477_provider_identity_receipts where receipt_id=$2 and token_digest=$3 and source_commit=$7 and expires_at=$11 and expires_at>clock_timestamp()) on conflict do nothing returning receipt_id`,[id,identityReceiptId,p.nativeDigest,p.exchangeDigest,p.keyDigest,p.jtiDigest,revision,p.issuer,p.audience,new Date(p.issuedAt),new Date(p.expiresAt)]));
 if(!r.rowCount)return hold("HOLD_PROVIDER_EXCHANGE_CUSTODY_CONFLICT");
 const read=await withProtectedDatabase(c=>c.query<{exchange_digest:string}>("select exchange_digest from app.master_build481_provider_exchange_receipts where receipt_id=$1",[id]));
 if(read.rows.length!==1||read.rows[0].exchange_digest!==p.exchangeDigest)return hold("HOLD_PROVIDER_EXCHANGE_READBACK_MISMATCH");
 return {...hold("BROKER_AUDIENCE_PROVIDER_TOKEN_ISSUED_AND_VERIFIED"),receiptId:id};
}
export async function readBuild481Dashboard(userId:string){
 return withUserDatabase(userId,async c=>{
 const role=(await c.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;
 if(role!=="owner"&&role!=="operator")throw Error("build481_sysop_required");
 const r=await c.query<{receipt_id:string;source_revision:string;recorded_at:Date;expires_at:Date}>(`select receipt_id,source_revision,recorded_at,expires_at from app.master_build481_provider_exchange_receipts order by recorded_at desc limit 20`);
 return {rows:r.rows.map(x=>({...x,recorded_at:x.recorded_at.toISOString(),expires_at:x.expires_at.toISOString()})),brokerEnrolled:false};
 });
}
