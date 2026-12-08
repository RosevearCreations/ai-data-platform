import {randomUUID} from "node:crypto";
import {withProtectedDatabase,withUserDatabase} from "./database";
import {observeBuild477Identity} from "./build477-provider-database";
import {BUILD478_TEST_ROUTE,parseBuild478Grant,build478Packet,digestBuild478Envelope,verifyBuild478Ack} from "./build478-broker-test";
import {reconcileBuild479Enrollment} from "./build479-enrollment-database";
const hold=(state:string)=>({state,operationalAck:false,liveBusinessDelivery:false});
export async function runBuild478ScopedTest(providerToken:string|undefined,existingIdentityReceiptId?:string){
 // Explicit deployment configuration is a one-use grant, not an automatic business send.
 const g=parseBuild478Grant(process.env.ROSEVEAR_BUILD478_TEST_GRANT_JSON),key=process.env.ROSEVEAR_BUILD478_SOURCE_PRIVATE_KEY,token=process.env.ROSEVEAR_BUILD478_BROKER_TEST_TOKEN;
 if(process.env.VERCEL_ENV!=="production"||process.env.ROSEVEAR_BUILD478_TEST_ROUTE!==BUILD478_TEST_ROUTE||process.env.ROSEVEAR_BUILD482_PROVIDER_ENROLLMENT_ENABLED!=="true"||!providerToken||!g||!key||!token||token.length<32||token.length>2048)return hold("HOLD_BROKER_ROUTE_OR_SCOPED_GRANT_UNAVAILABLE");
 // A receipt observed in the same protected invocation can be reused; enrollment independently verifies its revision, phase, freshness and native token digest.
 const identity=existingIdentityReceiptId?{state:"PROVIDER_SELF_IDENTITY_OBSERVED",receiptId:existingIdentityReceiptId}:await observeBuild477Identity(providerToken,"PROTECTED_RUNTIME");
 if(identity.state!=="PROVIDER_SELF_IDENTITY_OBSERVED"||!identity.receiptId)return hold("HOLD_FRESH_PROVIDER_IDENTITY_REQUIRED");
 const enrollment=await reconcileBuild479Enrollment(g,identity.receiptId,providerToken);if(!enrollment||enrollment.expiresAtMs<=Date.now())return hold("HOLD_BROKER_ENROLLMENT_PROOF_REQUIRED");
 const packet=build478Packet({...g,expiresAtMs:Math.min(g.expiresAtMs,enrollment.expiresAtMs)},key),id=randomUUID();
 // Commit reservation before the external call. Unknown outcomes are never resent automatically.
 const saved=await withProtectedDatabase(c=>c.query(`insert into app.master_build478_test_dispatches(dispatch_id,grant_id,event_id,trace_id,envelope_sha256,provider_identity_receipt_id,source_pin,receiver_pin,expires_at,enrollment_proof_id)
 select $1,$2,$3,$4,$5,$6,$7,$8,$9,$10 where $9::timestamptz>clock_timestamp() and exists(select 1 from app.master_build479_enrollment_proofs p join app.master_build481_provider_exchange_receipts e on e.receipt_id=p.provider_exchange_receipt_id and e.native_identity_receipt_id=$6 where p.receipt_id=$10 and p.grant_id=$2 and p.source_provider_identity_receipt_id=$6 and p.expires_at>clock_timestamp() and e.expires_at>clock_timestamp() and e.exchange_digest=(p.proof_payload->>'sourceExchangeTokenDigest')) and exists(select 1 from app.master_build477_provider_identity_receipts where receipt_id=$6 and expires_at>clock_timestamp()) on conflict do nothing returning dispatch_id`,[id,g.grantId,packet.envelope.eventId,packet.envelope.traceId,digestBuild478Envelope(packet),identity.receiptId,g.sourcePin,g.receiverPin,new Date(packet.envelope.expiresAt),enrollment.receiptId]));
 if(!saved.rowCount)return hold("HOLD_GRANT_ALREADY_RESERVED_OR_EXPIRED");
 try{
 const response=await fetch(BUILD478_TEST_ROUTE,{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+token},body:JSON.stringify(packet),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(8000)});
 if(response.status!==200&&response.status!==201){await response.body?.cancel();return hold("HOLD_BROKER_HTTP_"+response.status);}
 if(!response.body)return hold("HOLD_EMPTY_BROKER_RESPONSE");
 const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return hold("HOLD_BROKER_RESPONSE_TOO_LARGE");}chunks.push(value);}}finally{reader.releaseLock();}
 const raw:unknown=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks)));
 // QL535 returns an ACK wrapper; all acceptance rests on exact signed payload.
 const ack=verifyBuild478Ack(raw&&typeof raw==="object"&&"ack" in raw?raw.ack:raw,packet,g);
 if(!ack)return hold("HOLD_RECEIVER_SIGNATURE_OR_SCOPE_INVALID");
 const stored=await withProtectedDatabase(c=>c.query(`insert into app.master_build478_test_acks(dispatch_id,broker_receipt_id,ack_digest,receipt_digest,ack_signature,ack_payload)
 select $1,$2,$3,$4,$5,$6::jsonb where exists(select 1 from app.master_build478_test_dispatches where dispatch_id=$1 and expires_at>clock_timestamp()) on conflict do nothing returning dispatch_id`,[id,ack.receiptId,ack.ackDigest,ack.receiptDigest,ack.signature,JSON.stringify(ack.payload)]));
 if(!stored.rowCount)return hold("HOLD_ACK_CUSTODY_CONFLICT_OR_EXPIRED");
 const readback=await withProtectedDatabase(c=>c.query<{ack_digest:string}>("select ack_digest from app.master_build478_test_acks where dispatch_id=$1",[id]));
 if(readback.rows.length!==1||readback.rows[0].ack_digest!==ack.ackDigest)return hold("HOLD_ACK_COMMIT_READBACK_MISMATCH");
 return {...hold("SIGNED_TEST_HELD_EFFECT_ACK_RECORDED"),dispatchId:id,receiverReceiptId:ack.receiptId};
 }catch{return hold("HOLD_BROKER_NETWORK_OR_CUSTODY_UNAVAILABLE");}
}
export async function readBuild478Dashboard(userId:string){
 return withUserDatabase(userId,async c=>{
 const role=(await c.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;
 if(role!=="owner"&&role!=="operator")throw Error("build478_sysop_required");
 const r=await c.query<{dispatch_id:string;recorded_at:Date;broker_receipt_id:string|null}>(`select d.dispatch_id,d.recorded_at,a.broker_receipt_id from app.master_build478_test_dispatches d left join app.master_build478_test_acks a on a.dispatch_id=d.dispatch_id order by d.recorded_at desc limit 50`);
 return {rows:r.rows.map(x=>({...x,recorded_at:x.recorded_at.toISOString()})),configured:process.env.VERCEL_ENV==="production"&&process.env.ROSEVEAR_BUILD482_PROVIDER_ENROLLMENT_ENABLED==="true"&&process.env.ROSEVEAR_BUILD478_TEST_ROUTE===BUILD478_TEST_ROUTE&&!!parseBuild478Grant(process.env.ROSEVEAR_BUILD478_TEST_GRANT_JSON)&&!!process.env.ROSEVEAR_BUILD478_SOURCE_PRIVATE_KEY&&!!process.env.ROSEVEAR_BUILD478_BROKER_TEST_TOKEN};
 });
}
