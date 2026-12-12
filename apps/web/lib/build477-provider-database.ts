import {randomUUID} from "node:crypto";
import {matchingRuntimeIdentity,type RuntimeIdentity} from "./build511-master-identity";
import {withProtectedDatabase,withUserDatabase} from "./database";
import {verifyLiveBuild477Identity} from "./build477-provider-identity";
import {configuredBuild476Grants} from "./build476-operational-proof";
export async function observeBuild477Identity(token:string|undefined,phase:"PRODUCTION_BUILD"|"PROTECTED_RUNTIME"){
 const commit=process.env.VERCEL_GIT_COMMIT_SHA??"";
 if(process.env.VERCEL_ENV!=="production"||!/^[a-f0-9]{40}$/.test(commit)||!token)return {state:"HOLD_PROVIDER_TOKEN_OR_PRODUCTION_REVISION_UNAVAILABLE"};
 const p=await verifyLiveBuild477Identity(token);
 if(!p)return {state:"HOLD_PROVIDER_SIGNATURE_OR_SCOPE_UNVERIFIED"};
 const r=await withProtectedDatabase(client=>client.query(`insert into app.master_build477_provider_identity_receipts(receipt_id,provider,app_id,project_id,environment,issuer,subject_digest,token_digest,key_digest,source_commit,phase,issued_at,expires_at)
 select $1,$2,'ai-data-platform',$3,'production',$4,$5,$6,$7,$8,$9,$10,$11 where $11::timestamptz>clock_timestamp()
 on conflict(token_digest) do nothing returning receipt_id`,[randomUUID(),p.provider,p.providerProjectId,p.issuer,p.subjectDigest,p.tokenDigest,p.keyDigest,commit,phase,new Date(p.issuedAt),new Date(p.expiresAt)]));
 const existing=phase==="PROTECTED_RUNTIME"?await withProtectedDatabase(c=>c.query<RuntimeIdentity>(`select receipt_id,token_digest,source_commit,phase,issuer,subject_digest,project_id,issued_at,expires_at,key_digest from app.master_build477_provider_identity_receipts where token_digest=$1 and expires_at>clock_timestamp()`,[p.tokenDigest])):null;
 const reused=existing?.rows.length===1&&matchingRuntimeIdentity(existing.rows[0],p,commit,phase);
 const id=phase==="PROTECTED_RUNTIME"?(reused?existing?.rows[0].receipt_id:null):r.rows[0]?.receipt_id??null;
 return {state:id?"PROVIDER_SELF_IDENTITY_OBSERVED":"TOKEN_PREVIOUSLY_OBSERVED_OR_EXPIRED",receiptId:id??null,reusedIdentity:!!id&&!r.rowCount,grantsCreated:0,receiverCertified:false};
}
export async function readBuild477Dashboard(userId:string){
 return withUserDatabase(userId,async client=>{
 const role=(await client.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;
 if(role!=="owner"&&role!=="operator")throw Error("build477_sysop_required");
 const r=await client.query<{receipt_id:string;phase:string;source_commit:string;observed_at:Date;expires_at:Date}>(`select receipt_id,phase,source_commit,observed_at,expires_at from app.master_build477_provider_identity_receipts order by observed_at desc limit 20`);
 return {configuredSyntheticTestGrants:configuredBuild476Grants().length,rows:r.rows.map(x=>({...x,observed_at:x.observed_at.toISOString(),expires_at:x.expires_at.toISOString()})),receiverCertified:false};
 });
}
