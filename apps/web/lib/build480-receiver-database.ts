import {randomUUID} from "node:crypto";
import {withProtectedDatabase,withUserDatabase} from "./database";
import {parseBuild478Grant} from "./build478-broker-test";
import {build479ScopeDigest} from "./build479-enrollment-policy";
import {BUILD480_READBACK_ROUTE,build480Challenge,verifyBuild480Readback,type Build480Expected} from "./build480-receiver-policy";
const hold=(state:string)=>({state,operationalAck:false,liveBusinessDelivery:false});
type Row={dispatch_id:string;grant_id:string;event_id:string;trace_id:string;envelope_sha256:string;ack_digest:string;broker_receipt_id:string;receipt_digest:string;scope_digest:string;broker_revision:string;source_revision:string;token_digest:string;receiver_pin:string;ack_recorded_at:Date;dispatch_recorded_at:Date};
export async function runBuild480Readback(){
 const g=parseBuild478Grant(process.env.ROSEVEAR_BUILD478_TEST_GRANT_JSON),token=process.env.ROSEVEAR_BUILD480_RECEIVER_READ_TOKEN;
 const revision=process.env.ROSEVEAR_SYSOP_EXPECTED_COMMIT_COMMS??"";
 if(process.env.VERCEL_ENV!=="production"||process.env.ROSEVEAR_BUILD480_RECEIVER_READ_ROUTE!==BUILD480_READBACK_ROUTE||!g||!token||token.length<32||token.length>2048||!(/^[a-f0-9]{40}$/).test(revision))return hold("HOLD_RECEIVER_READBACK_ROUTE_OR_SCOPE_UNAVAILABLE");
 const result=await withProtectedDatabase(c=>c.query<Row>(`select d.dispatch_id,d.grant_id,d.event_id,d.trace_id,d.envelope_sha256,a.ack_digest,a.broker_receipt_id,a.receipt_digest,p.scope_digest,p.broker_revision,p.source_revision,i.token_digest,d.receiver_pin,a.recorded_at as ack_recorded_at,d.recorded_at as dispatch_recorded_at
 from app.master_build478_test_dispatches d join app.master_build478_test_acks a on a.dispatch_id=d.dispatch_id
 join app.master_build479_enrollment_proofs p on p.receipt_id=d.enrollment_proof_id and p.grant_id=d.grant_id and p.source_provider_identity_receipt_id=d.provider_identity_receipt_id
 join app.master_build477_provider_identity_receipts i on i.receipt_id=d.provider_identity_receipt_id and i.source_commit=p.source_revision
 left join app.master_build480_receiver_readbacks r on r.dispatch_id=d.dispatch_id
 where d.grant_id=$1 and d.receiver_pin=$2 and p.scope_digest=$3 and p.broker_revision=$4 and r.dispatch_id is null limit 1`,[g.grantId,g.receiverPin,build479ScopeDigest(g),revision]));
 if(result.rows.length!==1)return hold("HOLD_NO_MATCHING_LINKED_TEST_ACK");
 const r=result.rows[0],x:Build480Expected={dispatchId:r.dispatch_id,grantId:r.grant_id,eventId:r.event_id,traceId:r.trace_id,envelopeDigest:r.envelope_sha256,ackDigest:r.ack_digest,receiverReceiptId:r.broker_receipt_id,receiptDigest:r.receipt_digest,scopeDigest:r.scope_digest,brokerRevision:r.broker_revision,sourceRevision:r.source_revision,providerTokenDigest:r.token_digest,receiverPin:r.receiver_pin,ackRecordedAtMs:r.ack_recorded_at.getTime(),dispatchRecordedAtMs:r.dispatch_recorded_at.getTime()};
 const challenge=build480Challenge();
 try{
 const u=new URL(BUILD480_READBACK_ROUTE);u.searchParams.set("grant_id",x.grantId);u.searchParams.set("event_id",x.eventId);u.searchParams.set("receipt_id",x.receiverReceiptId);u.searchParams.set("challenge",challenge);
 const response=await fetch(u,{method:"GET",headers:{authorization:"Bearer "+token,accept:"application/json"},redirect:"error",cache:"no-store",signal:AbortSignal.timeout(6000)});
 if(!response.ok||!response.body){await response.body?.cancel();return hold("HOLD_RECEIVER_READBACK_HTTP_"+response.status);}
 const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return hold("HOLD_RECEIVER_READBACK_TOO_LARGE");}chunks.push(value);}}finally{reader.releaseLock();}
 const proof=verifyBuild480Readback(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks))),x,g,challenge);
 if(!proof)return hold("HOLD_RECEIVER_READBACK_SIGNATURE_OR_SCOPE");
 const id=randomUUID();const stored=await withProtectedDatabase(c=>c.query(`insert into app.master_build480_receiver_readbacks(receipt_id,dispatch_id,challenge,proof_digest,proof_payload,proof_signature,expires_at)
 select $1,$2,$3,$4,$5::jsonb,$6,$7 where $7::timestamptz>clock_timestamp() on conflict do nothing returning receipt_id`,[id,x.dispatchId,challenge,proof.digest,JSON.stringify(proof.payload),proof.signature,new Date(proof.expiresAtMs)]));
 if(!stored.rowCount)return hold("HOLD_READBACK_CUSTODY_CONFLICT_OR_EXPIRED");
 const read=await withProtectedDatabase(c=>c.query<{proof_digest:string}>("select proof_digest from app.master_build480_receiver_readbacks where receipt_id=$1",[id]));
 if(read.rows.length!==1||read.rows[0].proof_digest!==proof.digest)return hold("HOLD_READBACK_COMMIT_MISMATCH");
 return {...hold("SIGNED_RECEIVER_TEST_READBACK_STORED"),receiptId:id};
 }catch{return hold("HOLD_RECEIVER_READBACK_UNAVAILABLE");}
}
export async function readBuild480Dashboard(userId:string){
 return withUserDatabase(userId,async c=>{
 const role=(await c.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;
 if(role!=="owner"&&role!=="operator")throw Error("build480_sysop_required");
 const q=await c.query<{receipt_id:string;dispatch_id:string;recorded_at:Date}>(`select receipt_id,dispatch_id,recorded_at from app.master_build480_receiver_readbacks order by recorded_at desc limit 50`);
 return {rows:q.rows.map(r=>({...r,recorded_at:r.recorded_at.toISOString()})),operationalCertification:false};
 });
}
