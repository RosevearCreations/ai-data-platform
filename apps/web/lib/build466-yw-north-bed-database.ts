import {withUserDatabase} from "./database";
import {build466NorthBedTrace,BUILD466_SOURCE_TYPES,
 type Build466Event,type Build466EventType} from "./build466-yw-north-bed-trace";
type SourceRow={receipt_id:string;tenant_id:string|null;event_id:string;
 event_type:string;event_occurred_at:Date;received_at:Date;event_envelope:unknown};
const safeId=(v:unknown):v is string=>
 typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/.test(v);
function parse(row:SourceRow):Build466Event|null{
 const envelope=row.event_envelope;
 if(!envelope||typeof envelope!=="object"||Array.isArray(envelope))return null;
 const data=(envelope as Record<string,unknown>).data;
 if(!data||typeof data!=="object"||Array.isArray(data))return null;
 const p=data as Record<string,unknown>;
 if(!row.tenant_id||!safeId(row.tenant_id)||!safeId(row.event_id)||!safeId(row.receipt_id)||
  p.zoneName!=="North bed"||p.purpose!=="OPERATIONS_SUMMARY"||
  !safeId(p.companyId)||!safeId(p.siteId)||!safeId(p.zoneId)||
  !safeId(p.workOrderId)||!safeId(p.changeOrderId)||
  typeof p.version!=="number"||!Number.isSafeInteger(p.version)||p.version<1||
  !BUILD466_SOURCE_TYPES.includes(row.event_type as Build466EventType))return null;
 const evidenceRef=safeId(p.evidenceRef)?p.evidenceRef:null;
 return {sourceApplicationId:"yard-workers",tenantId:row.tenant_id,
  companyId:p.companyId,siteId:p.siteId,zoneId:p.zoneId,zoneName:"North bed",
  workOrderId:p.workOrderId,changeOrderId:p.changeOrderId,
  eventId:row.event_id,eventType:row.event_type as Build466EventType,
  sourceReceiptId:row.receipt_id,sourceVersion:p.version,
  occurredAt:row.event_occurred_at.toISOString(),observedAt:row.received_at.toISOString(),
  purpose:"OPERATIONS_SUMMARY",evidenceRef};
}
export async function readBuild466NorthBedOwner(userId:string){
 return withUserDatabase(userId,async client=>{
  const role=(await client.query<{role:string|null}>(
   "select app.current_master_sysop_role() as role")).rows[0]?.role;
  if(role!=="owner")throw new Error("build466_owner_required");
  // This is the already-authenticated HMAC webhook receipt ledger, not a YW direct database.
  // Select a bounded 14-day sample; do not expose original envelopes or customer records.
  const r=await client.query<SourceRow>(`select receipt_id,tenant_id,event_id,
   event_type,event_occurred_at,received_at,event_envelope
   from app.webhook_receipts
   where source_application_id='yard-workers'
     and event_type=any($1::text[])
     and received_at>=now()-interval '14 days'
   order by received_at desc limit 1000`,[[...BUILD466_SOURCE_TYPES]]);
  const normalized=r.rows.map(parse).filter((e):e is Build466Event=>e!==null);
  return {...build466NorthBedTrace(normalized),readbackAt:new Date().toISOString(),
   rawSourceReceiptWindowCount:r.rows.length,
   sourceMappingExcluded:r.rows.length-normalized.length,
   sourceWindowDays:14,sourceLimit:1000,sourceWindowPotentiallyTruncated:r.rows.length===1000,
   sourceSystem:"existing_authenticated_webhook_receipts",ownerOnly:true,readOnly:true};
 });
}
