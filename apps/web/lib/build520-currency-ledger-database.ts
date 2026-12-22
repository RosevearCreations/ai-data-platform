import type {PoolClient} from "pg";
import {withUserDatabase} from "./database";
import {BUILD520_EVENT,reconcileBuild520,type SourceRow} from "./build520-currency-ledger";
type Row={source_application_id:string;workspace_id:string;tenant_id:string;environment:"production"|"nonproduction";event_id:string;receipt_id:string;received_at:Date;payload:unknown};
export async function readBuild520Owner(userId:string){
 return withUserDatabase(userId,readLedgerInTransaction);
}
export async function readLedgerInTransaction(c:PoolClient){
  const role=(await c.query<{role:string|null}>("select app.current_master_sysop_role() as role")).rows[0]?.role;if(role!=="owner")throw Error("build520_owner_required");
  const q=await c.query<Row>(`select r.source_application_id,r.workspace_id,r.tenant_id,r.environment,r.event_id,r.receipt_id,r.received_at,r.event_envelope->'data' as payload
 from app.webhook_receipts r join app.business_event_scope_reservations s on s.first_receipt_id=r.receipt_id and s.workspace_id=r.workspace_id and s.source_application_id=r.source_application_id and s.environment=r.environment and s.tenant_scope=r.tenant_id and s.event_id=r.event_id
 where r.source_application_id in ('devilndove','icamp','yard-workers','rosiedazzlers') and r.event_type=$1 and r.tenant_id is not null and r.received_at>=now()-interval '30 days'
 order by r.received_at desc,r.receipt_id limit 1001`,[BUILD520_EVENT]);
  const rows=q.rows.slice(0,1000).map((x):SourceRow=>({source:x.source_application_id,workspaceId:x.workspace_id,tenantId:x.tenant_id,environment:x.environment,eventId:x.event_id,receiptId:x.receipt_id,observedAt:x.received_at.toISOString(),payload:x.payload}));
  return reconcileBuild520(rows,Date.now(),q.rows.length>1000);
}
