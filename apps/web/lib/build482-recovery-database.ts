import {withProtectedDatabase,withUserDatabase} from "./database";
import {classifyBuild482} from "./build482-recovery-policy";
const sql=`select d.dispatch_id,d.expires_at,a.broker_receipt_id,r.receipt_id as readback_id,
 coalesce(e.receipt_id is not null and p.source_provider_identity_receipt_id=d.provider_identity_receipt_id and p.grant_id=d.grant_id and e.native_identity_receipt_id=d.provider_identity_receipt_id and e.source_revision=p.source_revision and i.source_commit=p.source_revision and i.token_digest=e.native_digest and e.exchange_digest=p.proof_payload->>'sourceExchangeTokenDigest' and e.native_digest=p.proof_payload->>'sourceProviderTokenDigest' and p.proof_payload->>'schema'='rosevear.comms.test-enrollment-proof.v3' and e.recorded_at<=p.recorded_at and p.recorded_at<=d.recorded_at and d.recorded_at<e.expires_at and d.recorded_at<p.expires_at,false) as provider_linked
 from app.master_build478_test_dispatches d
 left join app.master_build479_enrollment_proofs p on p.receipt_id=d.enrollment_proof_id
 left join app.master_build481_provider_exchange_receipts e on e.receipt_id=p.provider_exchange_receipt_id
 left join app.master_build477_provider_identity_receipts i on i.receipt_id=d.provider_identity_receipt_id
 left join app.master_build478_test_acks a on a.dispatch_id=d.dispatch_id
 left join app.master_build480_receiver_readbacks r on r.dispatch_id=d.dispatch_id
 order by d.recorded_at desc limit 50`;
type Row={dispatch_id:string;expires_at:Date;broker_receipt_id:string|null;readback_id:string|null;provider_linked:boolean};
const classify=(rows:Row[])=>rows.map(x=>({dispatchId:x.dispatch_id,state:classifyBuild482({dispatchId:x.dispatch_id,providerLinked:x.provider_linked,ackId:x.broker_receipt_id,readbackId:x.readback_id,expiresAtMs:x.expires_at.getTime()}),ackId:x.broker_receipt_id,readbackId:x.readback_id}));
export async function readBuild482Recovery(){
 const r=await withProtectedDatabase(c=>c.query<Row>(sql));const rows=classify(r.rows);
 return {reviewed:rows.length,providerLinkedClosed:rows.filter(x=>x.state==="PROVIDER_LINKED_SIGNED_TEST_RECEIVER_READBACK_RECORDED").length,operationalCertification:false,automaticResend:false};
}
export async function readBuild482Dashboard(userId:string){
 return withUserDatabase(userId,async c=>{
 const role=(await c.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;
 if(role!=="owner"&&role!=="operator")throw Error("build482_sysop_required");
 const r=await c.query<Row>(sql);
 return {rows:classify(r.rows),enabled:process.env.VERCEL_ENV==="production"&&process.env.ROSEVEAR_BUILD482_PROVIDER_ENROLLMENT_ENABLED==="true",operationalCertification:false};
 });
}
